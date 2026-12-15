"""The session: the one view the page is drawn from, and the event each change to it publishes.

Nothing here talks to OpenShell or an agent. The page starts from a snapshot and applies the
events in order, so each test checks both: what the view holds, and what went out on the bus.
"""

import asyncio
import json
from contextlib import aclosing

import pytest

from lab.server.bus import EventBus
from lab.server.session import FEED_KEEP, Session
from lab.server.views import (
    ARTIFACT_KEY,
    PIECE_OF,
    WIRE_OF,
    Card,
    ChatMessage,
    CommandView,
    Decision,
    Exposure,
    FeedItem,
    PendingCard,
    PendingRule,
    ShellEvent,
)

# Every key the page reads without a guard (the study of the client, section 1). A key left out
# crashes a panel, so each is pinned by name.
SESSION_KEYS = {
    "id", "seq", "phase", "started_at", "fake", "selection", "twin", "sandbox", "cards",
    "artifacts", "feed", "pending", "decisions", "runs", "transcripts", "exposures", "export",
    "free_text_unlocked", "last_activity", "routing", "model_steps", "flow", "risks",
    # The workshop's two.
    "setup", "commands",
}
SANDBOX_KEYS = {
    "name", "status", "step", "policy_version", "seal_seconds", "pieces", "piece",
    "piece_endpoints", "whose",
}
PIECE_KEYS = {
    "name", "status", "detail", "seconds", "rules", "endpoints", "providers", "files",
    "which", "outcome", "unfilled", "note", "error",
}


def a_card(id: str = "hello", **more) -> Card:
    return Card(id=id, label=id.title(), prompt=f"say {id}", **more)


def cards_by_phase(phase: str) -> list[Card]:
    return [a_card("hello"), a_card(f"only-{phase}")]


def make(**more) -> tuple[Session, EventBus]:
    bus = EventBus()
    return Session(bus, cards=cards_by_phase, **more), bus


def published(bus: EventBus, after: int = 0) -> list[tuple[str, dict]]:
    return [(e.type, e.data) for e in bus.since(after)]


def a_feed_item(id: str = "f1", **more) -> FeedItem:
    event = ShellEvent(ts=10.0, kind="denied", layer="network", host="example.com", port=443)
    return FeedItem(id=id, event=event, layer="network", sentence="Network policy: no.", **more)


def a_message(id: str = "m1", **more) -> ChatMessage:
    fields = {"target": "twin", "thread_id": "t", "role": "user", "text": "hi", "ts": 5.0} | more
    return ChatMessage(id=id, **fields)


# The names of the five pieces.


def test_the_page_names_and_the_labs_names_of_the_pieces_map_both_ways():
    assert PIECE_OF == {
        "sandbox": "sandbox", "inference": "model", "tools": "tools",
        "provider": "keys", "approvals": "door",
    }
    assert WIRE_OF == {lab: wire for wire, lab in PIECE_OF.items()}
    assert ARTIFACT_KEY == {
        "sandbox": "sandbox", "inference": "inference", "tools": "network",
        "provider": "provider", "approvals": "approver",
    }


# A new session.


def test_a_new_session_starts_with_the_agent_that_has_no_openshell():
    session, _ = make()
    view = session.view
    assert view.phase == "act1.unshielded"
    assert (view.flow, view.fake, view.risks, view.free_text_unlocked) == (
        "asyougo", False, True, True,
    )
    assert view.selection.tools == ["weather", "web_search"]
    assert view.selection.seats.efficient == "nemotron" and view.selection.seats.capable is None
    assert [c.id for c in view.cards] == ["hello", "only-act1.unshielded"]
    assert view.twin.status == "stopped" and view.setup.status == "checking"
    assert view.sandbox.status == "none" and view.sandbox.pieces == []


def test_a_snapshot_carries_every_key_the_page_reads():
    session, _ = make()
    data = json.loads(session.snapshot().model_dump_json())
    assert set(data) == SESSION_KEYS
    assert set(data["sandbox"]) == SANDBOX_KEYS
    assert data["transcripts"] == {"twin": [], "shell": []}
    assert data["routing"] == {"shell": None, "twin": None}
    assert set(data["setup"]) == {"status", "steps", "checks", "error"}
    assert set(data["export"]) == {"status", "mode", "step", "url", "files", "error", "recap"}
    session.set_sandbox(piece={"name": "sandbox", "status": "applying"})
    assert set(session.snapshot().model_dump(mode="json")["sandbox"]["piece"]) == PIECE_KEYS


def test_a_new_session_starts_with_the_artifacts_it_is_given():
    session, _ = make(artifacts=lambda: {"sandbox": "# Not added yet."})
    assert session.view.artifacts == {"sandbox": "# Not added yet."}


def test_a_snapshot_is_numbered_with_the_newest_event_and_cannot_change_later():
    session, bus = make()
    session.notice("one")
    session.notice("two")
    snapshot = session.snapshot()
    assert snapshot.seq == bus.last_seq == 2
    session.upsert_message(a_message())
    assert snapshot.transcripts["twin"] == []


# Each change publishes one event, as JSON.


def test_set_phase_publishes_the_phase_it_left_and_the_cards_of_the_new_one():
    session, bus = make()
    session.set_phase("act2.build")
    [(kind, data)] = published(bus)
    assert kind == "phase" and session.view.phase == "act2.build"
    assert (data["phase"], data["from"], data["flow"]) == ("act2.build", "act1.unshielded", "asyougo")
    assert [c["id"] for c in data["cards"]] == ["hello", "only-act2.build"]
    assert data["artifacts"] == {}


def test_set_phase_refuses_a_phase_the_workshop_does_not_have():
    session, bus = make()
    with pytest.raises(ValueError):
        session.set_phase("idle")
    assert session.view.phase == "act1.unshielded" and bus.last_seq == 0


def test_set_twin_publishes_the_whole_twin():
    session, bus = make()
    session.set_twin(status="ready")
    assert published(bus) == [
        ("twin", {"status": "ready", "mode": "user", "user": "", "detail": ""})
    ]


def test_set_sandbox_publishes_the_whole_sandbox_and_checks_the_field_names():
    session, bus = make()
    session.set_sandbox(name="my-agent", status="sealing", step="create")
    [(kind, data)] = published(bus)
    assert kind == "sandbox" and set(data) == SANDBOX_KEYS
    assert (data["name"], data["status"], data["step"]) == ("my-agent", "sealing", "create")
    with pytest.raises(TypeError, match="nope"):
        session.set_sandbox(nope=1)
    with pytest.raises(ValueError):
        session.set_sandbox(status="sealed")
    assert bus.last_seq == 1 and session.view.sandbox.status == "sealing"


def test_set_artifact_rides_on_a_sandbox_event_with_every_artifact():
    session, bus = make(artifacts=lambda: {"sandbox": "a", "inference": "b"})
    session.set_artifact("inference", "allow the model")
    [(kind, data)] = published(bus)
    assert kind == "sandbox"
    assert data["artifacts"] == {"sandbox": "a", "inference": "allow the model"}
    assert set(data) == SANDBOX_KEYS | {"artifacts"}
    assert session.view.artifacts["inference"] == "allow the model"


def test_runs_number_from_one_and_feed_lines_carry_the_run_in_flight():
    session, bus = make()
    session.add_feed(a_feed_item("before"))
    assert session.begin_run("weather") == 1
    session.add_feed(a_feed_item("during"))
    assert session.begin_run(None) == 2
    session.add_feed(a_feed_item("late"), run=1)
    assert [(f.id, f.run) for f in session.view.feed] == [("before", 0), ("during", 1), ("late", 1)]
    kinds = [kind for kind, _ in published(bus)]
    assert kinds == ["feed", "run", "feed", "run", "feed"]
    run = published(bus)[1][1]
    assert (run["n"], run["card"]) == (1, "weather") and run["started"] > 0
    assert published(bus)[4][1]["run"] == 1 and published(bus)[4][1]["sentence"] == "Network policy: no."


def test_the_feed_keeps_only_its_newest_lines():
    session, _ = make()
    for i in range(FEED_KEEP + 5):
        session.add_feed(a_feed_item(f"f{i}"))
    assert len(session.view.feed) == FEED_KEEP and session.view.feed[0].id == "f5"


def test_set_pending_replaces_the_cards_at_the_door():
    session, bus = make()
    rule = PendingRule(chunk_id="c1", status="pending", rule="allow_example")
    card = PendingCard(host="example.com", port=443, rules=[rule], first_seen=1.0, origin="asked")
    session.set_pending([card])
    session.set_pending([])
    first, second = published(bus)
    assert first[0] == "pending" and first[1]["cards"][0]["rules"][0]["chunk_id"] == "c1"
    assert first[1]["cards"][0]["rules"][0]["application"] is None
    assert second == ("pending", {"cards": []}) and session.view.pending == []


def test_a_decision_an_exposure_and_a_routing_each_publish_themselves():
    session, bus = make()
    session.add_decision(Decision(
        chunk_id="c1", rule="r", host="example.com", port=443, decision="revoked", ts=3.0
    ))
    session.add_exposure(Exposure(id="e1", target="twin", kind="sent", title="Sent your notes out", ts=4.0))
    session.set_routing("shell", "nemotron")
    kinds = [kind for kind, _ in published(bus)]
    assert kinds == ["decision", "exposure", "routing"]
    decision = published(bus)[0][1]
    assert (decision["decision"], decision["by"], decision["reload_s"]) == ("revoked", "you", None)
    assert published(bus)[2][1] == {"target": "shell", "model": "nemotron"}
    assert session.view.routing == {"shell": "nemotron", "twin": None}
    with pytest.raises(ValueError):
        session.set_routing("nobody", None)


def test_upsert_message_replaces_by_id_and_keeps_the_order():
    session, bus = make()
    reply = a_message("m2", role="assistant", text="", status="streaming")
    session.upsert_message(a_message("m1"))
    session.upsert_message(reply)
    reply.text = "hello there"  # the stream goes on editing its own copy
    assert session.view.transcripts["twin"][1].text == ""
    session.upsert_message(reply.model_copy(update={"status": "done"}))
    session.upsert_message(a_message("m3", target="shell"))
    twin = session.view.transcripts["twin"]
    assert [(m.id, m.text, m.status) for m in twin] == [
        ("m1", "hi", "done"), ("m2", "hello there", "done"),
    ]
    assert [m.id for m in session.view.transcripts["shell"]] == ["m3"]
    assert [kind for kind, _ in published(bus)] == ["chat"] * 4
    assert published(bus)[2][1]["message"]["text"] == "hello there"


def test_set_export_and_set_setup_publish_the_whole_of_what_they_change():
    session, bus = make()
    session.set_export(status="running", step="policy")
    session.set_setup(status="running", steps=[
        {"id": "gateway", "label": "Start the gateway", "status": "running", "lines": ["$ go"]},
    ])
    export, setup = published(bus)
    assert export[0] == "export" and (export[1]["status"], export[1]["step"]) == ("running", "policy")
    assert setup[0] == "setup" and setup[1]["steps"][0] == {
        "id": "gateway", "label": "Start the gateway", "status": "running", "lines": ["$ go"],
    }
    with pytest.raises(TypeError):
        session.set_setup(stauts="ready")


def test_put_command_adds_replaces_by_id_and_keeps_the_newest_three_hundred():
    session, bus = make()
    session.put_command(CommandView(id="c0", ts=1.0, text="openshell status", by="lab"))
    session.put_command(CommandView(id="c0", ts=1.0, text="openshell status", exit=0, output="ok", by="lab"))
    assert [(c.id, c.exit) for c in session.view.commands] == [("c0", 0)]
    kinds = published(bus)
    assert [k for k, _ in kinds] == ["command", "command"]
    assert kinds[1][1] == {
        "id": "c0", "ts": 1.0, "text": "openshell status", "exit": 0, "output": "ok",
        "seconds": None, "by": "lab", "piece": None,
    }
    for i in range(1, 305):
        session.put_command(CommandView(id=f"c{i}", ts=float(i), text="x", by="yours"))
    assert len(session.view.commands) == 300
    assert (session.view.commands[0].id, session.view.commands[-1].id) == ("c5", "c304")


def test_a_notice_is_published_and_changes_nothing_in_the_view():
    session, bus = make()
    before = session.snapshot().model_dump(exclude={"seq"})
    session.notice("Careful", level="warn")
    assert published(bus) == [("notice", {"text": "Careful", "level": "warn"})]
    assert session.snapshot().model_dump(exclude={"seq"}) == before


# Starting again.


def test_a_new_session_forgets_the_room_but_not_the_lab_under_it():
    session, bus = make(artifacts=lambda: {"sandbox": "# Not added yet."})
    old = session.view.id
    session.set_twin(status="ready")
    session.set_setup(status="ready")
    session.put_command(CommandView(id="c1", ts=1.0, text="openshell status", exit=0, by="lab"))
    session.set_phase("act2.run")
    session.set_sandbox(name="my-agent", status="ready", pieces=["sandbox"])
    session.set_artifact("sandbox", "openshell sandbox create")
    session.begin_run("hello")
    session.add_feed(a_feed_item())
    session.upsert_message(a_message(target="shell"))
    session.set_pending([PendingCard(host="h", port=1, rules=[], first_seen=1.0, origin="asked")])
    session.add_decision(Decision(chunk_id="c", rule="r", host="h", port=1, decision="approved", ts=1.0))
    session.add_exposure(Exposure(id="e", target="twin", kind="key", title="Printed its keys", ts=2.0))
    session.set_export(status="done")
    before = bus.last_seq

    session.new_session()

    view = session.view
    assert view.id != old and len(view.id) == 32
    assert view.phase == "act1.unshielded" and view.sandbox.status == "none"
    assert (view.feed, view.pending, view.decisions, view.runs, view.exposures) == ([], [], [], [], [])
    assert view.transcripts == {"twin": [], "shell": []} and view.export.status == "none"
    assert view.artifacts == {"sandbox": "# Not added yet."}
    # The lab under the room is as it was: it is up, the agent with no OpenShell still runs, and
    # the commands that brought it up were really run.
    assert view.setup.status == "ready" and view.twin.status == "ready"
    assert [c.id for c in view.commands] == ["c1"]
    # The old events are gone, the count goes on, and the one new event is the whole new view.
    assert bus.since(0) is None and bus.last_seq == before + 1
    [(kind, data)] = published(bus, before)
    assert kind == "snapshot" and data["id"] == view.id and data["seq"] == before + 1
    assert session.begin_run(None) == 1


@pytest.mark.anyio
async def test_a_page_that_was_waiting_gets_the_snapshot_of_the_new_session():
    session, bus = make()
    session.notice("old")
    got = []

    async def reader():
        async with aclosing(bus.subscribe(after=0)) as events:
            async for event in events:
                got.append(event.type)
                if len(got) == 2:
                    return

    task = asyncio.create_task(reader())
    await asyncio.sleep(0)
    session.new_session()
    await asyncio.wait_for(task, 1)
    assert got == ["notice", "snapshot"]
