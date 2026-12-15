"""The session: the view the page draws, and the changes to it.

One Session holds everything the page shows. Each method that changes it publishes what changed
on the bus, in one event, so a page that starts from a snapshot and applies the events in order
shows what snapshot() would. Nothing here talks to OpenShell or to an agent: the code that does
(lab.server.engine, lab.server.chat) calls these methods with what it found.

Call it from the event loop's thread only.
"""

import time
import uuid
from collections.abc import Callable
from typing import Any, Literal, get_args

from pydantic import BaseModel

from lab.server.bus import EventBus
from lab.server.views import (
    MODEL_SEAT,
    ROOM_TOOLS,
    Card,
    ChatMessage,
    CommandView,
    Decision,
    Exposure,
    FeedItem,
    PendingCard,
    Phase,
    RunInfo,
    Seats,
    Selection,
    SessionView,
)

# How many feed lines and commands are kept, newest last. The page keeps the same number of
# feed lines (client/src/state/session.ts), so a snapshot and the events agree.
FEED_KEEP = 1000
COMMANDS_KEEP = 300

_PHASES = frozenset(get_args(Phase))


def _changed[M: BaseModel](model: M, fields: dict[str, Any]) -> M:
    """A copy of the model with some fields changed, checked like any new model.

    A change goes through validation so that a misspelled field, or a value the page's types do
    not allow, fails at the call that made it, not later in the stream.
    """
    unknown = fields.keys() - type(model).model_fields.keys()
    if unknown:
        raise TypeError(f"{type(model).__name__} has no field {min(unknown)!r}")
    return type(model).model_validate({**dict(model), **fields})


class Session:
    """The lab's one session, as the page sees it."""

    view: SessionView

    def __init__(
        self,
        bus: EventBus,
        *,
        cards: Callable[[Phase], list[Card]],
        artifacts: Callable[[], dict[str, str]] = dict,
    ) -> None:
        """`cards` gives the asks to offer in a phase; `artifacts` gives what stands behind each
        piece when a session begins (before the learner has added anything)."""
        self._bus = bus
        self._cards = cards
        self._artifacts = artifacts
        self.view = self._new_view()

    def snapshot(self) -> SessionView:
        """A copy of the view, numbered with the newest event on the bus.

        It is the one to send and to read from: it cannot change under the reader, and unlike
        `view.seq` its seq is always current.
        """
        return self._numbered(self._bus.last_seq)

    # --- The screen the page is on -------------------------------------------------

    def set_phase(self, to: Phase) -> None:
        """Move to another screen. Publishes `phase` with the phase it left and the asks of the
        new one. Raises ValueError for a phase the workshop does not have: nothing changes."""
        if to not in _PHASES:
            raise ValueError(f"the lab has no phase {to!r}")
        left = self.view.phase
        self.view.phase = to
        self.view.cards = self._cards(to)
        self._bus.publish(
            "phase",
            {
                "phase": to,
                "from": left,
                "flow": self.view.flow,
                "cards": self.view.cards,
                "artifacts": self.view.artifacts,
            },
        )

    def set_twin(self, **fields: Any) -> None:
        """Change fields of the agent with no OpenShell. Publishes the whole `twin`."""
        self.view.twin = _changed(self.view.twin, fields)
        self._bus.publish("twin", self.view.twin)

    # --- The sandbox and its pieces ------------------------------------------------

    def set_sandbox(self, **fields: Any) -> None:
        """Change fields of the sandbox's view. Publishes the whole `sandbox`."""
        self.view.sandbox = _changed(self.view.sandbox, fields)
        self._bus.publish("sandbox", self.view.sandbox)

    def set_artifact(self, key: str, text: str) -> None:
        """Set "the real thing behind" one piece (views.ARTIFACT_KEY). It rides on a `sandbox`
        event, which carries every artifact: the page replaces them all at once."""
        self.view.artifacts = {**self.view.artifacts, key: text}
        data = self.view.sandbox.model_dump(mode="json")
        data["artifacts"] = self.view.artifacts
        self._bus.publish("sandbox", data)

    # --- What happens in the sandbox ------------------------------------------------

    def begin_run(self, card: str | None) -> int:
        """A run of the agent in the sandbox begins, its message sent by `card`: an ask's id,
        "nudge" or "rejection" after a decision at the door, or None for typed text. Publishes
        `run`.

        Returns its number: 1 for the session's first, one more for each after. Every feed line
        from now on carries that number until the next run begins.
        """
        run = RunInfo(n=len(self.view.runs) + 1, card=card, started=time.time())
        self.view.runs.append(run)
        self._bus.publish("run", run)
        return run.n

    def set_routing(self, target: str, model: str | None) -> None:
        """Say which model is answering the turn under way of the agent on `target`, or None
        once no turn is. Publishes `routing`."""
        if target not in self.view.routing:
            raise ValueError(f"no agent {target!r}")
        self.view.routing = {**self.view.routing, target: model}
        self._bus.publish("routing", {"target": target, "model": model})

    def add_feed(self, item: FeedItem, run: int | None = None) -> None:
        """Add a line to the feed, stamped with the run in flight, or with `run` when the caller
        knows better whose request the line was (0 for nobody's). Publishes `feed`."""
        current = self.view.runs[-1].n if self.view.runs else 0
        item = item.model_copy(update={"run": current if run is None else run})
        self.view.feed.append(item)
        del self.view.feed[:-FEED_KEEP]
        self._bus.publish("feed", item)

    def set_pending(self, cards: list[PendingCard]) -> None:
        """Replace the requests waiting at the door. Publishes the whole list, so one that is
        gone goes."""
        self.view.pending = list(cards)
        self._bus.publish("pending", {"cards": self.view.pending})

    def add_decision(self, d: Decision) -> None:
        """Record a decision at the door. Publishes `decision`."""
        self.view.decisions.append(d)
        self._bus.publish("decision", d)

    # --- The chats ------------------------------------------------------------------

    def upsert_message(self, m: ChatMessage) -> None:
        """Replace the message with this id in its transcript, or add it. Publishes `chat`.

        The session keeps its own copy: a stream goes on editing the message it writes into.
        """
        message = m.model_copy()
        transcript = self.view.transcripts[message.target]
        for i, existing in enumerate(transcript):
            if existing.id == message.id:
                transcript[i] = message
                break
        else:
            transcript.append(message)
        self._bus.publish("chat", {"message": message})

    def add_exposure(self, e: Exposure) -> None:
        """Record something the agent with no OpenShell let out. Publishes `exposure`."""
        self.view.exposures.append(e)
        self._bus.publish("exposure", e)

    # --- The folder to take home, the lab under the room, the commands -----------------

    def set_export(self, **fields: Any) -> None:
        """Change fields of the take-home's view. Publishes the whole `export`."""
        self.view.export = _changed(self.view.export, fields)
        self._bus.publish("export", self.view.export)

    def set_setup(self, **fields: Any) -> None:
        """Change fields of the lab's coming up. Publishes the whole `setup`."""
        self.view.setup = _changed(self.view.setup, fields)
        self._bus.publish("setup", self.view.setup)

    def put_command(self, c: CommandView) -> None:
        """Add a command that really ran, or replace the one with its id (a command is shown
        while it runs, then again with what it printed). Publishes `command`."""
        command = c.model_copy()
        for i, existing in enumerate(self.view.commands):
            if existing.id == command.id:
                self.view.commands[i] = command
                break
        else:
            self.view.commands.append(command)
            del self.view.commands[:-COMMANDS_KEEP]
        self._bus.publish("command", command)

    def notice(self, text: str, level: Literal["info", "warn", "error"] = "info") -> None:
        """Tell the page something that is not part of the view. Publishes `notice`."""
        self._bus.publish("notice", {"text": text, "level": level})

    # --- Starting again ----------------------------------------------------------------

    def new_session(self) -> None:
        """Start over with an empty room: a new id, nothing said, nothing built.

        The lab under the room is as it was, so what the view says of it stays: that it is up
        (`setup`), that the agent with no OpenShell runs (`twin`), and the commands that really
        ran. The events kept for replay are dropped, and the whole new view goes out as a
        `snapshot`: a page that was following gets it next, and one that missed anything finds
        a gap and asks for it.
        """
        kept = self.view
        self._bus.reset()
        self.view = self._new_view().model_copy(
            update={"setup": kept.setup, "twin": kept.twin, "commands": kept.commands}
        )
        # The snapshot is the next event, so the view in it is numbered as that event.
        self._bus.publish("snapshot", self._numbered(self._bus.last_seq + 1))

    def _numbered(self, seq: int) -> SessionView:
        return self.view.model_copy(update={"seq": seq}, deep=True)

    def _new_view(self) -> SessionView:
        phase: Phase = "act1.unshielded"
        return SessionView(
            id=uuid.uuid4().hex,
            seq=self._bus.last_seq,
            phase=phase,
            started_at=time.time(),
            selection=Selection(seats=Seats(efficient=MODEL_SEAT), tools=list(ROOM_TOOLS)),
            cards=self._cards(phase),
            artifacts=dict(self._artifacts()),
            transcripts={"twin": [], "shell": []},
            routing={"shell": None, "twin": None},
            last_activity=time.time(),
        )
