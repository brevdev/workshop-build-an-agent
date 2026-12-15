"""The event log behind the page's stream: numbered, kept, and replayable.

One bus serves the lab's one session. It keeps the newest events in memory, so that a stream that
drops can resume after the last event it saw, which the browser sends back as `Last-Event-ID`.
"""

import asyncio
import json
import logging
import time
from collections import deque
from collections.abc import AsyncIterator, Callable

from pydantic import BaseModel
from pydantic_core import to_jsonable_python

_log = logging.getLogger(__name__)

# SSE comment lines, which the browser reads past. The first ends the greeting a stream opens with
# (after SSE_RETRY), so that its response begins at once, and the second goes now and then, so that
# an idle connection stays open.
SSE_CONNECTED = ": connected\n\n"
SSE_KEEPALIVE = ": keepalive\n\n"
# How soon, in milliseconds, a browser whose event stream dropped connects again, which a stream
# sets with its `retry` field: sooner than the browser's own wait, Firefox's 5 s among them, and
# than the 5 s after which the page shows that the connection is lost.
SSE_RETRY_MS = 2000
SSE_RETRY = f"retry: {SSE_RETRY_MS}\n\n"

# The types of the events that the session publishes (lab/server/session.py). The page subscribes
# to each type by name (client/src/api/stream.ts), so an event of a type it does not list never
# reaches the screen. The first sixteen are the names the page was written against; the last two
# are the workshop's: `setup`, the lab coming up step by step, and `command`, each real command as
# it finishes (the technical view lists them).
EVENT_TYPES = (
    "snapshot",
    "phase",
    "selection",
    "twin",
    "risks",
    "sandbox",
    "feed",
    "pending",
    "decision",
    "run",
    "chat",
    "routing",
    "exposure",
    "export",
    "free_text",
    "notice",
    "setup",
    "command",
)


class ServerEvent(BaseModel):
    """One event of the stream: `type` says what changed, `data` says how."""

    seq: int
    type: str
    ts: float
    data: dict


class ReplayGap(Exception):
    """The events a subscriber asked to resume after are no longer kept: it needs a snapshot."""


def encode_sse(event: ServerEvent) -> str:
    """The event as one Server-Sent Events frame, with its number as the `id` the browser echoes.

    The data is one line of JSON: a raw newline would end the field, and the JSON encoder escapes
    every newline inside a string.
    """
    return f"id: {event.seq}\nevent: {event.type}\ndata: {json.dumps(event.data)}\n\n"


class EventBus:
    """Ordered events with replay.

    Call it from the event loop's thread only. `keep` is how many
    of the newest events stay available for replay.
    """

    def __init__(self, keep: int = 5000) -> None:
        self._events: deque[ServerEvent] = deque(maxlen=keep)
        self._last_seq = 0
        # Subscribers wait here for the next event. A condition is notified under its lock, which
        # a plain function cannot take, so publish starts a short task to do it (see _wake).
        self._arrived = asyncio.Condition()
        self._parked = 0
        self._waker: asyncio.Task[None] | None = None
        # Who hears each event as it is published (listen).
        self._listeners: list[Callable[[ServerEvent], None]] = []

    @property
    def last_seq(self) -> int:
        """The number of the last event published, which a reset does not change. 0 before any."""
        return self._last_seq

    def publish(self, type: str, data: dict | BaseModel) -> ServerEvent:
        """Number an event, keep it, and wake the subscribers that are waiting for one.

        The data is stored as plain JSON values: it cannot change after it is published, and it
        cannot fail to encode later, in the stream. A payload that cannot be made JSON raises
        here, and nothing is published.
        """
        event = ServerEvent(
            seq=self._last_seq + 1, type=type, ts=time.time(), data=to_jsonable_python(data)
        )
        self._last_seq = event.seq
        self._events.append(event)
        if self._parked:
            self._wake()
        for listener in self._listeners:
            try:
                listener(event)
            except Exception:
                _log.exception("a listener of the bus failed on a %s event", event.type)
        return event

    def listen(self, listener: Callable[[ServerEvent], None]) -> None:
        """Call `listener` with each event from now on, as it is published and before publish
        returns: whoever published it has made its change already, so the listener finds the
        session as the event left it. A listener must not wait, and one that raises is logged
        and skipped: the event is published all the same, and the others still hear it."""
        self._listeners.append(listener)

    def since(self, seq: int) -> list[ServerEvent] | None:
        """The events after `seq`, oldest first. None when they cannot be replayed from `seq`.

        That is a gap: events after `seq` were dropped, so a client that holds `seq` cannot be
        brought up to date from the log and needs a fresh snapshot. It is also what a `seq` that
        this bus never issued gets, such as an id from before the server restarted.
        """
        oldest = self._events[0].seq if self._events else self._last_seq + 1
        if seq < oldest - 1 or seq > self._last_seq:
            return None
        newer: list[ServerEvent] = []
        # The newest events are at the right, and a caught-up subscriber wants only those.
        for event in reversed(self._events):
            if event.seq <= seq:
                break
            newer.append(event)
        newer.reverse()
        return newer

    async def subscribe(self, after: int = 0) -> AsyncIterator[ServerEvent]:
        """Every event after `after`: the kept ones first, then each new one as it is published.

        It never ends by itself: the caller breaks out of the loop or cancels it. It raises
        ReplayGap when the events after `after` are gone, at the start, or later when the caller
        was too slow and events it had not read were dropped.
        """
        cursor = after
        while True:
            events = self.since(cursor)
            if events is None:
                raise ReplayGap(f"cannot replay the events after {cursor}")
            for event in events:
                yield event
                cursor = event.seq
            # Nothing is yielded under the lock, so a slow caller never holds up the others.
            async with self._arrived:
                while self._last_seq <= cursor:
                    self._parked += 1
                    try:
                        await self._arrived.wait()
                    finally:
                        self._parked -= 1

    def reset(self) -> None:
        """Forget the kept events but not the count.

        Numbers keep rising across a reset of the lab, and the old events are gone, so a page
        that missed any of them finds a gap and takes a snapshot, not a replay of the room that
        was just taken down.
        """
        self._events.clear()

    def _wake(self) -> None:
        # One task wakes every waiting subscriber, however many events arrive before it runs: each
        # subscriber reads all the new events when it wakes. The reference keeps the task alive.
        if self._waker is None or self._waker.done():
            self._waker = asyncio.get_running_loop().create_task(self._notify())

    async def _notify(self) -> None:
        async with self._arrived:
            self._arrived.notify_all()
