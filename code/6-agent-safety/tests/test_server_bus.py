"""The lab server's event bus: numbering, replay, waiting subscribers, and the SSE wire format.

Nothing here needs a server or a gateway. The async tests wait on the bus itself, so each one
bounds its wait with `asyncio.wait_for`, and a hang fails instead of stalling the suite.
"""

import asyncio
import re
from contextlib import aclosing
from pathlib import Path

import pytest
from pydantic import BaseModel

from lab.server.bus import (
    EVENT_TYPES,
    SSE_CONNECTED,
    SSE_KEEPALIVE,
    EventBus,
    ReplayGap,
    ServerEvent,
    encode_sse,
)
from lab.server.session import COMMANDS_KEEP, FEED_KEEP

# The source of the lab's page, which the cross-checks below read.
CLIENT_SRC = Path(__file__).resolve().parents[1] / "client" / "src"


class Point(BaseModel):
    x: int
    y: int


async def take(bus: EventBus, count: int, after: int = 0) -> list[int]:
    """The sequence numbers of the next `count` events after `after`."""
    got = []
    async with aclosing(bus.subscribe(after=after)) as events:
        async for event in events:
            got.append(event.seq)
            if len(got) == count:
                return got


# Numbering and replay.


def test_publish_numbers_from_one_and_since_replays():
    bus = EventBus()
    a = bus.publish("phase", {"phase": "idle"})
    b = bus.publish("notice", {"text": "x"})
    assert (a.seq, b.seq, bus.last_seq) == (1, 2, 2)
    assert [e.seq for e in bus.since(0)] == [1, 2] and bus.since(1) == [b] and bus.since(2) == []


def test_since_reports_a_gap_when_events_were_dropped():
    bus = EventBus(keep=2)
    for i in range(3):
        bus.publish("n", {"i": i})
    assert bus.since(0) is None and [e.seq for e in bus.since(1)] == [2, 3]


def test_since_reports_a_gap_for_a_sequence_from_an_earlier_run():
    # A browser that outlives a server restart holds an id this bus never issued. Replaying
    # nothing would leave it waiting for numbers it already holds, so it needs a snapshot instead.
    bus = EventBus()
    bus.publish("a", {})
    assert bus.since(1) == [] and bus.since(2) is None


def test_reset_drops_the_kept_events_but_not_the_count():
    bus = EventBus()
    bus.publish("a", {})
    bus.publish("b", {})
    bus.reset()
    assert bus.last_seq == 2 and bus.since(0) is None and bus.since(2) == []
    c = bus.publish("c", {})
    assert c.seq == 3 and bus.since(2) == [c]


def test_publish_stores_plain_json_that_the_caller_cannot_change_later():
    bus = EventBus()
    payload = {"points": [Point(x=1, y=2)], "tags": ["a"]}
    from_model = bus.publish("m", Point(x=3, y=4))
    from_dict = bus.publish("d", payload)
    payload["tags"].append("b")
    assert from_model.data == {"x": 3, "y": 4}
    assert from_dict.data == {"points": [{"x": 1, "y": 2}], "tags": ["a"]}


def test_a_payload_that_cannot_be_encoded_publishes_nothing():
    bus = EventBus()
    with pytest.raises(ValueError):
        bus.publish("bad", {"x": object()})
    assert bus.last_seq == 0 and bus.since(0) == []


# Subscribers.


@pytest.mark.anyio
async def test_subscribe_replays_then_streams():
    bus = EventBus()
    bus.publish("a", {})
    got = []

    async def reader():
        async for e in bus.subscribe(after=0):
            got.append(e.seq)
            if len(got) == 2:
                break

    task = asyncio.create_task(reader())
    await asyncio.sleep(0)
    bus.publish("b", {})
    await asyncio.wait_for(task, 1)
    assert got == [1, 2]


@pytest.mark.anyio
async def test_subscribe_raises_replay_gap_when_the_events_are_gone():
    bus = EventBus(keep=1)
    bus.publish("a", {})
    bus.publish("b", {})
    with pytest.raises(ReplayGap):
        await anext(bus.subscribe(after=0))


@pytest.mark.anyio
async def test_a_subscriber_that_falls_behind_the_kept_events_gets_a_gap():
    bus = EventBus(keep=2)
    bus.publish("n", {})
    events = bus.subscribe(after=0)
    assert (await anext(events)).seq == 1
    for _ in range(3):
        bus.publish("n", {})  # 2, 3 and 4: event 2 is dropped before this subscriber read it
    with pytest.raises(ReplayGap):
        await anext(events)


@pytest.mark.anyio
async def test_every_waiting_subscriber_gets_every_event_in_order():
    bus = EventBus()
    first = asyncio.create_task(take(bus, 3))
    second = asyncio.create_task(take(bus, 3))
    await asyncio.sleep(0)  # both are now waiting for the first event
    for _ in range(3):
        bus.publish("n", {})
    assert await asyncio.wait_for(asyncio.gather(first, second), 1) == [[1, 2, 3], [1, 2, 3]]


@pytest.mark.anyio
async def test_a_subscriber_wakes_again_for_each_event_published_after_it_waits():
    bus = EventBus()
    reader = asyncio.create_task(take(bus, 3))
    for _ in range(3):
        await asyncio.sleep(0)  # the reader catches up and waits again
        await asyncio.sleep(0)
        bus.publish("n", {})
    assert await asyncio.wait_for(reader, 1) == [1, 2, 3]


@pytest.mark.anyio
async def test_a_subscriber_resumes_after_an_id_and_gets_only_later_events():
    bus = EventBus()
    for _ in range(3):
        bus.publish("n", {})
    reader = asyncio.create_task(take(bus, 2, after=2))
    await asyncio.sleep(0)
    bus.publish("n", {})
    assert await asyncio.wait_for(reader, 1) == [3, 4]


@pytest.mark.anyio
async def test_a_cancelled_subscriber_does_not_disturb_the_others():
    bus = EventBus()
    gone = asyncio.create_task(take(bus, 1))
    stays = asyncio.create_task(take(bus, 1))
    await asyncio.sleep(0)
    gone.cancel()
    await asyncio.gather(gone, return_exceptions=True)
    bus.publish("n", {})
    assert await asyncio.wait_for(stays, 1) == [1]


@pytest.mark.anyio
async def test_a_reset_does_not_end_a_subscriber_that_is_waiting():
    # The lab is reset with the page still open: it must get the snapshot that follows.
    bus = EventBus()
    bus.publish("old", {})
    reader = asyncio.create_task(take(bus, 2))
    await asyncio.sleep(0)  # it has event 1 and waits for the next
    bus.reset()
    bus.publish("new", {})
    assert await asyncio.wait_for(reader, 1) == [1, 2]


# The wire format.


def test_encode_sse():
    event = ServerEvent(seq=3, type="phase", ts=1.0, data={"phase": "idle"})
    assert encode_sse(event) == 'id: 3\nevent: phase\ndata: {"phase": "idle"}\n\n'


def test_encode_sse_keeps_the_data_on_one_line():
    # A newline inside the data would end the field and start a new, malformed one.
    event = ServerEvent(seq=4, type="chat", ts=1.0, data={"text": "a\nb\r\nc \u2022"})
    assert encode_sse(event) == 'id: 4\nevent: chat\ndata: {"text": "a\\nb\\r\\nc \\u2022"}\n\n'


def test_the_keepalive_is_an_sse_comment():
    assert SSE_KEEPALIVE == ": keepalive\n\n"


def test_the_greeting_is_an_sse_comment():
    # Every stream opens with it, and a browser dispatches no event for a comment.
    assert SSE_CONNECTED == ": connected\n\n"


def test_the_bus_names_the_demo_page_events_and_the_two_the_workshop_adds():
    # The page subscribes to each type by name (client/src/api/stream.ts): the next test checks
    # that the two lists agree. `setup` carries the lab coming up; `command` carries each real
    # command as it finishes.
    assert EVENT_TYPES[:16] == (
        "snapshot", "phase", "selection", "twin", "risks", "sandbox", "feed", "pending",
        "decision", "run", "chat", "routing", "exposure", "export", "free_text", "notice",
    )
    assert EVENT_TYPES[16:] == ("setup", "command")


def test_the_page_listens_for_every_event_type_the_bus_publishes_and_no_other():
    # A browser drops an event of a type that the page added no listener for, so a type missing
    # from the page's list never reaches the screen; one the bus does not publish is never heard.
    source = (CLIENT_SRC / "api" / "stream.ts").read_text()
    listed = re.search(r"^(?:export )?const EVENT_TYPES = \[(.*?)\]", source,
                       re.MULTILINE | re.DOTALL)
    assert listed, "client/src/api/stream.ts no longer lists its EVENT_TYPES"
    assert tuple(re.findall(r"""['"]([^'"]+)['"]""", listed.group(1))) == EVENT_TYPES


def _client_number(path: str, name: str) -> int:
    """A number the page's source sets as `export const NAME = <digits>;`."""
    source = (CLIENT_SRC / path).read_text()
    found = re.search(rf"^export const {name} = (\d+);", source, re.MULTILINE)
    assert found, f"client/src/{path} no longer sets {name}"
    return int(found.group(1))


def test_the_page_keeps_as_many_feed_lines_and_commands_as_the_session():
    # The page starts from a snapshot and applies each event after it (client/src/state/session.ts).
    # Both sides drop the oldest feed lines and commands past the same count, or the page and a
    # fresh snapshot would show two different rooms.
    assert _client_number("state/session.ts", "FEED_CAP") == FEED_KEEP
    assert _client_number("state/session.ts", "COMMANDS_CAP") == COMMANDS_KEEP


# Listeners, which hear each event as it is published.


def test_a_listener_hears_each_event_as_it_is_published():
    bus = EventBus()
    heard = []
    bus.listen(heard.append)
    first = bus.publish("phase", {"phase": "idle"})
    second = bus.publish("notice", {"text": "x"})
    assert heard == [first, second]


def test_a_listener_that_raises_stops_neither_the_publish_nor_the_other_listeners(caplog):
    # A fault in one listener must never reach the page: the event is kept and numbered, and
    # the listeners after the broken one still hear it.
    bus = EventBus()
    heard = []

    def broken(event):
        raise RuntimeError("no")

    bus.listen(broken)
    bus.listen(heard.append)
    event = bus.publish("phase", {"phase": "idle"})
    assert bus.since(0) == [event] and heard == [event]
    assert "a listener of the bus failed" in caplog.text
