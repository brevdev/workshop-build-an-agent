"""The lab's app: each route of the page's API, the event stream, the page itself, and the command
that serves them.

The lab underneath is a stand-in (tests/standin.py) behind the real engine. The relay to the
agents and the terminal are stand-ins of their own, which the routes only pass on to; each has
its own tests (test_server_chat.py, test_server_tui.py).

The event stream is read from the route's own generator: the test clients hold a streamed answer
until it ends, and this one ends only when the server stops.
"""

import asyncio
import json
import logging
import os
import signal

import httpx
import pytest
import uvicorn
from standin import Page, StandIn, a_proposal

from lab import __main__ as cli
from lab import settings, shell
from lab.server import __main__ as serving
from lab.server import app as lab_app
from lab.server import tui
from lab.server.bus import SSE_CONNECTED, SSE_KEEPALIVE, SSE_RETRY
from lab.server.chat import ANSWERING, ChatBroker, ChatBusy
from lab.server.engine import Engine, OutOfOrder

pytestmark = pytest.mark.anyio

ORDER = ["sandbox", "inference", "tools", "provider", "approvals"]


class Broker:
    """The relay to the agents, as the routes use it."""

    def __init__(self) -> None:
        self.asked: list[tuple] = []
        self.stopped: list[str] = []
        self.renewed: list[str] = []
        self.closed = False
        self.fails: Exception | None = None

    async def ask(self, target: str, *, text: str | None = None, card: str | None = None) -> dict:
        if self.fails is not None:
            raise self.fails
        self.asked.append((target, text, card))
        return {"message_id": f"m-{len(self.asked)}", "thread_id": "t-1"}

    async def stop(self, target: str) -> bool:
        self.stopped.append(target)
        return target == "shell"

    def new_conversation(self, target: str) -> bool:
        if self.fails is not None:
            raise self.fails
        self.renewed.append(target)
        return target == "shell"

    async def close(self) -> None:
        self.closed = True


def no_tmux(argv, **kwargs):
    raise AssertionError(f"tmux was run: {argv}")


@pytest.fixture
def lab(monkeypatch):
    return StandIn().install(monkeypatch).all_up()


@pytest.fixture
def page(lab):
    return Page()


@pytest.fixture
def broker():
    return Broker()


@pytest.fixture
def terminal():
    """A terminal in a container with no tmux: its routes are there, and say so."""
    return tui.TuiHost(lambda: None, run=no_tmux, found=lambda program: False,
                       environ={"PATH": "/usr/bin"}, socket="m6lab-tui-app-test")


@pytest.fixture
def site(tmp_path):
    return tmp_path / "site"


@pytest.fixture
async def web(page, broker, terminal, site):
    web = lab_app.create_app(engine=page.engine, site=site, broker=broker, terminal=terminal)
    async with web.router.lifespan_context(web):
        await web.state.starting
        page.forget()
        yield web


@pytest.fixture
async def client(web):
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=web), base_url="http://lab") as client:
        yield client


class Stream:
    """One page's event stream: the frames of GET /api/events, from the route's own generator."""

    def __init__(self, web, last_event_id: str | None = None) -> None:
        engine = web.state.engine
        self._frames = lab_app.event_stream(engine.session, engine.bus, web.state.closing, last_event_id)

    async def __aenter__(self) -> "Stream":
        return self

    async def __aexit__(self, *exc) -> None:
        await self._frames.aclose()

    async def frame(self, timeout: float = 2.0) -> str:
        async with asyncio.timeout(timeout):
            return await anext(self._frames)

    async def greeted(self) -> "Stream":
        assert [await self.frame(), await self.frame()] == [SSE_RETRY, SSE_CONNECTED]
        return self

    async def event(self) -> tuple[int, str, dict]:
        """The next event, past any comment: its number, its type and its data."""
        while (frame := await self.frame()).startswith(":"):
            pass
        number, kind, data = frame.rstrip("\n").split("\n")
        assert number.startswith("id: ") and kind.startswith("event: ") and data.startswith("data: ")
        return int(number[4:]), kind[7:], json.loads(data[6:])


async def room(client, upto: str = "approvals") -> None:
    """Build the room over the API, up to and including the piece `upto`."""
    assert (await client.post("/api/act2/begin")).status_code == 200
    assert (await client.post("/api/act2/seal")).status_code == 200
    for piece in ORDER[1:ORDER.index(upto) + 1]:
        added = await client.post("/api/act2/piece", json={"piece": piece})
        assert added.status_code == 200, added.text


# -- what the page reads at its start -----------------------------------------------------------------------

async def test_config_and_content_are_what_the_page_reads_at_its_start(client):
    config = (await client.get("/api/config")).json()
    assert set(config) == {"models", "tools", "skills", "providers", "ports", "twin", "export_mode", "fake",
                           "idle_reset_s", "destinations"}
    assert config["fake"] is False and [model["id"] for model in config["models"]] == ["nemotron"]
    content = (await client.get("/api/content")).json()
    assert set(content) == {"blocks", "items", "suggested_order", "risky"}
    assert content["suggested_order"] == ORDER


async def test_the_session_can_be_read_whole(client, page):
    view = (await client.get("/api/session")).json()
    assert (view["id"], view["seq"]) == (page.view.id, page.bus.last_seq)
    assert (view["phase"], view["setup"]["status"], view["twin"]["status"]) == ("act1.unshielded", "ready", "ready")


# -- the event stream -------------------------------------------------------------------------------------------

async def test_a_new_stream_greets_then_sends_the_whole_session_then_each_event(web, page):
    async with Stream(web) as stream:
        await stream.greeted()
        number, kind, data = await stream.event()
        assert (number, kind) == (page.bus.last_seq, "snapshot")
        assert (data["id"], data["seq"], data["setup"]["status"]) == (page.view.id, number, "ready")
        page.session.notice("The lab says hello.")
        assert await stream.event() == (number + 1, "notice", {"text": "The lab says hello.", "level": "info"})


async def test_a_stream_that_comes_back_gets_only_what_it_missed(web, page):
    page.session.notice("one")
    held = page.bus.last_seq
    page.session.notice("two")
    async with Stream(web, str(held)) as stream:
        await stream.greeted()
        assert await stream.event() == (held + 1, "notice", {"text": "two", "level": "info"})
        page.session.notice("three")
        assert (await stream.event())[2]["text"] == "three"


@pytest.mark.parametrize("held", ["0", "999999", "abc", "-3", ""])
async def test_a_stream_with_a_number_the_server_cannot_vouch_for_gets_the_whole_session(web, page, held):
    page.session.notice("one")
    async with Stream(web, held) as stream:
        await stream.greeted()
        number, kind, _ = await stream.event()
        assert (number, kind) == (page.bus.last_seq, "snapshot")


async def test_a_stream_that_falls_behind_what_is_kept_gets_the_whole_session_again(web, page):
    async with Stream(web) as stream:
        await stream.greeted()
        number, _, _ = await stream.event()
        # A reset forgets the events of the room that was taken down.
        page.session.notice("lost")
        page.bus.reset()
        page.session.notice("kept")
        assert (await stream.event())[:2] == (number + 2, "snapshot")
        page.session.notice("next")
        assert await stream.event() == (number + 3, "notice", {"text": "next", "level": "info"})


async def test_a_quiet_stream_is_kept_open_with_a_comment(web, monkeypatch):
    monkeypatch.setattr(lab_app, "KEEPALIVE_S", 0.02)
    async with Stream(web) as stream:
        await stream.greeted()
        await stream.frame()
        assert await stream.frame() == SSE_KEEPALIVE


async def test_a_stream_ends_when_the_server_is_told_to_stop(web):
    async with Stream(web) as stream:
        await stream.greeted()
        await stream.frame()
        web.state.closing.set()
        with pytest.raises(StopAsyncIteration):
            await stream.frame()


async def test_the_stream_is_served_as_events_and_a_stopping_server_sends_none(web, client):
    web.state.closing.set()
    answer = await client.get("/api/events", headers={"Last-Event-ID": "3"})
    assert answer.status_code == 200 and answer.headers["content-type"].startswith("text/event-stream")
    assert answer.headers["cache-control"] == "no-cache" and answer.text == ""


# -- building the room ------------------------------------------------------------------------------------------

async def test_the_room_is_built_piece_by_piece(client, page):
    begun = await client.post("/api/act2/begin")                 # with no body at all
    assert (begun.status_code, begun.json()) == (200, {"phase": "act2.build"})
    # The page's first version sent the pieces to seal with; the body is read past.
    sealed = await client.post("/api/act2/seal", json={"blocks": ORDER})
    piece = sealed.json()
    assert sealed.status_code == 200
    assert (piece["name"], piece["status"], piece["which"], piece["outcome"]) == ("sandbox", "in", "reference", "added")
    added = await client.post("/api/act2/piece", json={"piece": "inference"})
    assert added.status_code == 200 and (added.json()["name"], added.json()["status"]) == ("inference", "in")
    assert page.view.sandbox.pieces == ["sandbox", "inference"] and page.view.phase == "act2.run"


async def test_a_piece_says_why_room_py_could_not_be_used_and_the_session_keeps_it(client, lab):
    await room(client, "tools")
    mistake = ("room.py has a mistake on line 172: closing parenthesis ')' does not match opening "
               "parenthesis '{' on line 165")
    lab.room_notes["tools"] = mistake
    again = await client.post("/api/act2/piece", json={"piece": "tools"})
    assert again.status_code == 200
    assert (again.json()["outcome"], again.json()["which"], again.json()["note"]) == ("already", "reference", mistake)
    assert (await client.get("/api/session")).json()["sandbox"]["piece"]["note"] == mistake
    del lab.room_notes["tools"]
    plain = await client.post("/api/act2/piece", json={"piece": "tools"})
    assert "note" in plain.json() and plain.json()["note"] is None


async def test_a_piece_the_room_does_not_have_is_refused_in_a_sentence(client):
    answer = await client.post("/api/act2/piece", json={"piece": "roof"})
    assert answer.status_code == 422
    assert answer.json()["detail"] == ("The room has no piece called 'roof'. Its pieces are \"Sandbox\", "
                                       "\"Model access\", \"Tool rules\", \"Keys stay outside\" and \"You at the door\".")


async def test_a_request_of_the_wrong_shape_is_refused_in_one_line(client):
    missing = await client.post("/api/act2/piece", json={})
    assert (missing.status_code, missing.json()) == (422, {"detail": "piece: Field required"})
    broken = await client.post("/api/act2/piece", content="{not json", headers={"Content-Type": "application/json"})
    assert broken.status_code == 422 and isinstance(broken.json()["detail"], str) and broken.json()["detail"]
    nothing = await client.post("/api/act2/piece")
    assert nothing.status_code == 422 and isinstance(nothing.json()["detail"], str)
    odd = await client.post("/api/approvals/revoke", json={"host": "example.com", "port": "the front"})
    assert odd.status_code == 422 and odd.json()["detail"].startswith("port: ")


async def test_a_piece_out_of_turn_is_refused_for_now(client):
    early = await client.post("/api/act2/piece", json={"piece": "tools"})
    assert early.status_code == 409
    assert early.json()["detail"].startswith("Add ") and " first, then " in early.json()["detail"]


async def test_a_change_while_the_lab_is_busy_is_refused_for_now(client, page):
    page.engine.busy = 'The "Tool rules" piece is being added'
    busy = await client.post("/api/act2/piece", json={"piece": "inference"})
    assert (busy.status_code, busy.json()) == (
        409, {"detail": 'The "Tool rules" piece is being added: wait for it to finish.'})
    page.engine.busy = None


async def test_a_piece_that_fails_says_why_and_can_be_added_again(client, page, lab):
    await room(client, "inference")
    lab.fails["tools"] = "Error: policy is not valid: unknown field 'endpoint'."
    failed = await client.post("/api/act2/piece", json={"piece": "tools"})
    assert failed.status_code == 502
    assert failed.json()["detail"].startswith('The "Tool rules" piece failed: Error: policy is not valid')
    assert (page.view.sandbox.piece.name, page.view.sandbox.piece.status) == ("tools", "failed")
    del lab.fails["tools"]
    assert (await client.post("/api/act2/piece", json={"piece": "tools"})).status_code == 200


# -- the door -----------------------------------------------------------------------------------------------------

async def test_the_door_is_answered(client, page, lab):
    await room(client)
    lab.listed = [a_proposal("example.com", chunk="c1"), a_proposal("example.org", chunk="c2")]
    await page.engine.door_once()
    approved = await client.post("/api/rules/c1/approve")
    decision = approved.json()
    assert approved.status_code == 200
    assert (decision["chunk_id"], decision["decision"], decision["host"], decision["port"], decision["by"]) == (
        "c1", "approved", "example.com", 443, "you")
    rejected = await client.post("/api/rules/c2/reject", json={"reason": "not a site I know"})
    assert (rejected.json()["decision"], rejected.json()["reason"]) == ("rejected", "not a site I know")
    revoked = await client.post("/api/approvals/revoke", json={"host": "example.com", "port": 443})
    assert (revoked.status_code, revoked.json()["decision"]) == (200, "revoked")


async def test_a_rejection_needs_no_reason_and_takes_a_short_one(client, page, lab):
    await room(client)
    lab.listed = [a_proposal("example.com", chunk="c1")]
    await page.engine.door_once()
    long = await client.post("/api/rules/c1/reject", json={"reason": "x" * 201})
    assert (long.status_code, long.json()) == (422, {"detail": "Say why in a few words, 200 characters at most."})
    bare = await client.post("/api/rules/c1/reject")
    assert (bare.status_code, bare.json()["decision"]) == (200, "rejected")


async def test_what_no_longer_waits_at_the_door_is_gone(client):
    await room(client)
    gone = await client.post("/api/rules/nope/approve")
    assert (gone.status_code, gone.json()) == (404, {"detail": "That request is no longer waiting at the door."})
    nothing = await client.post("/api/approvals/revoke", json={"host": "example.com", "port": 443})
    assert (nothing.status_code, nothing.json()) == (
        404, {"detail": "The sandbox holds no rule approved for example.com:443."})


async def test_the_door_cannot_be_answered_before_it_is_in(client):
    await room(client, "sandbox")
    early = await client.post("/api/rules/c1/approve")
    assert (early.status_code, early.json()) == (
        409, {"detail": 'Add "You at the door" first: then there is someone to answer at it.'})


# -- talking to the agents ------------------------------------------------------------------------------------

async def test_a_message_is_taken_at_once_and_its_answer_follows_on_the_stream(client, broker):
    typed = await client.post("/api/chat", json={"target": "twin", "text": "What's the weather in Paris?"})
    assert (typed.status_code, typed.json()) == (202, {"message_id": "m-1", "thread_id": "t-1"})
    asked = await client.post("/api/chat", json={"target": "shell", "card": "weather"})
    assert (asked.status_code, asked.json()["message_id"]) == (202, "m-2")
    assert broker.asked == [("twin", "What's the weather in Paris?", None), ("shell", None, "weather")]


@pytest.mark.parametrize("problem, status", [
    (ChatBusy(ANSWERING), 409),
    (OutOfOrder('There is no sandbox yet. Add "Sandbox" first: then the agent inside it takes messages.'), 409),
    (ValueError("Say something first: the message is empty."), 422),
])
async def test_a_message_the_agent_cannot_take_is_refused_with_why(client, broker, problem, status):
    broker.fails = problem
    answer = await client.post("/api/chat", json={"target": "shell", "text": "hello"})
    assert (answer.status_code, answer.json()) == (status, {"detail": str(problem)})


async def test_stop_says_whether_an_answer_was_under_way(client, broker):
    assert (await client.post("/api/chat/stop", json={"target": "shell"})).json() == {"stopped": True}
    assert (await client.post("/api/chat/stop", json={"target": "twin"})).json() == {"stopped": False}
    assert broker.stopped == ["shell", "twin"]


async def test_a_new_conversation_says_whether_one_began(client, broker):
    began = await client.post("/api/chat/new", json={"target": "shell"})
    assert (began.status_code, began.json()) == (200, {"started": True})
    none = await client.post("/api/chat/new", json={"target": "twin"})
    assert (none.status_code, none.json()) == (200, {"started": False})
    assert broker.renewed == ["shell", "twin"]


@pytest.mark.parametrize("problem, status", [
    (ChatBusy("Your agent is still answering. Stop it or wait for it, then start a new conversation."), 409),
    (ValueError("The lab has no agent called 'bob'."), 422),
])
async def test_a_new_conversation_the_lab_cannot_begin_is_refused_with_why(client, broker, problem, status):
    broker.fails = problem
    answer = await client.post("/api/chat/new", json={"target": "shell"})
    assert (answer.status_code, answer.json()) == (status, {"detail": str(problem)})


# -- the files to keep, and starting over ------------------------------------------------------------------------

async def test_the_room_is_taken_home_and_come_back_to(client, page, tmp_path, monkeypatch):
    monkeypatch.setattr(settings, "MODULE_DIR", tmp_path)
    monkeypatch.setattr(settings, "ROOM_DIR", tmp_path / "room")
    (tmp_path / "room").mkdir()
    (tmp_path / "room" / "1-sandbox-policy.yaml").write_text("x\n")
    early = await client.post("/api/act3/export")
    assert early.status_code == 409 and "needs the phase act2.run" in early.json()["detail"]
    await room(client, "sandbox")
    out = await client.post("/api/act3/export")
    assert (out.status_code, out.json()) == (200, {"phase": "act3.export"})
    assert (page.view.export.status, page.view.export.files) == ("done", ["room/1-sandbox-policy.yaml"])
    back = await client.post("/api/act3/back")
    assert (back.status_code, back.json()) == (200, {"phase": "act2.run"})


async def test_reset_empties_the_room_into_a_new_session(client, page, lab):
    await room(client, "sandbox")
    was = page.view.id
    done = await client.post("/api/reset")
    assert (done.status_code, done.json()) == (200, {"phase": "act1.unshielded"})
    assert page.view.id != was and page.view.sandbox.pieces == [] and "reset" in lab.calls


# -- setting the lab up again -----------------------------------------------------------------------------------

async def test_setting_the_lab_up_again_is_begun_and_not_waited_for(client, web, page, lab):
    lab.calls.clear()
    begun_times = []
    real = page.engine.setup

    async def counted():
        begun_times.append(1)
        await real()

    page.engine.setup = counted
    begun = await client.post("/api/setup")
    assert (begun.status_code, begun.json()) == (202, {"status": "running"})
    assert page.engine.busy == "The lab is being set up"
    # Asked for again while it runs: it is the same one.
    again = await client.post("/api/setup")
    assert (again.status_code, again.json()) == (202, {"status": "running"})
    await asyncio.gather(*web.state.background)
    assert lab.calls.count("up") == 1 and page.view.setup.status == "ready" and page.engine.busy is None
    assert len(begun_times) == 1 and web.state.background == set()


async def test_a_setup_that_breaks_in_the_background_is_in_the_servers_log(client, web, page, caplog):
    async def breaks():
        raise RuntimeError("the disk is full")

    page.engine.setup = breaks
    with caplog.at_level(logging.ERROR, logger="lab.server.app"):
        assert (await client.post("/api/setup")).status_code == 202
        await asyncio.gather(*web.state.background, return_exceptions=True)
        await asyncio.sleep(0)
    [record] = [record for record in caplog.records if record.name == "lab.server.app"]
    assert record.getMessage() == "Setting the lab up failed" and record.exc_info[0] is RuntimeError


async def test_the_lab_is_not_set_up_again_in_the_middle_of_something_else(client, page, lab):
    lab.calls.clear()
    page.engine.busy = 'The "Tool rules" piece is being added'
    answer = await client.post("/api/setup")
    assert (answer.status_code, answer.json()) == (
        409, {"detail": 'The "Tool rules" piece is being added: wait for it to finish.'})
    page.engine.busy = None
    assert "up" not in lab.calls


# -- a mistake of the server's own -------------------------------------------------------------------------------

async def test_a_mistake_of_the_servers_own_is_said_in_a_sentence_and_the_server_goes_on(client, page, caplog):
    shell.register_secret("nvapi-standin-not-a-real-key")

    async def boom():
        raise RuntimeError("boom with nvapi-standin-not-a-real-key in it")

    real, page.engine.begin = page.engine.begin, boom
    with caplog.at_level(logging.ERROR, logger="lab.server.app"):
        answer = await client.post("/api/act2/begin")
    assert answer.status_code == 500
    said = answer.json()["detail"]
    assert said.startswith("Something went wrong inside the lab's server: boom with ")
    assert "nvapi-standin" not in said and shell.MASK in said
    assert [record.exc_info[0] for record in caplog.records if record.name == "lab.server.app"] == [RuntimeError]
    page.engine.begin = real
    assert (await client.post("/api/act2/begin")).json() == {"phase": "act2.build"}


async def test_a_mistake_with_no_words_still_gets_a_sentence(client, page):
    async def boom():
        raise KeyError

    page.engine.begin = boom
    answer = await client.post("/api/act2/begin")
    assert (answer.status_code, answer.json()) == (
        500, {"detail": "Something went wrong inside the lab's server: KeyError. Try again."})


# -- the page ---------------------------------------------------------------------------------------------------

async def test_the_built_page_is_served_with_its_files(client, site):
    (site / "assets").mkdir(parents=True)
    (site / "index.html").write_text("<!doctype html><title>OpenShell Lab</title>")
    (site / "assets" / "app-1a2b.js").write_text("console.log('the room')")
    (site.parent / "secret.txt").write_text("not the page's")
    home = await client.get("/")
    assert home.status_code == 200 and home.text == "<!doctype html><title>OpenShell Lab</title>"
    assert home.headers["content-type"].startswith("text/html") and home.headers["cache-control"] == "no-cache"
    named = await client.get("/index.html")
    assert (named.text, named.headers["cache-control"]) == (home.text, "no-cache")
    script = await client.get("/assets/app-1a2b.js")
    assert script.status_code == 200 and script.text == "console.log('the room')"
    assert "javascript" in script.headers["content-type"]
    for path in ("/assets/nope.js", "/../secret.txt", "/assets/../../secret.txt", "/%2e%2e/secret.txt", "/assets"):
        missing = await client.get(path)
        assert missing.status_code == 404 and "not the page's" not in missing.text, path


async def test_with_no_built_page_the_tile_says_how_to_build_it(client, site):
    home = await client.get("/")
    assert home.status_code == 200 and home.headers["content-type"].startswith("text/html")
    assert "has not been built" in home.text and "npm ci" in home.text and "npm run build" in home.text
    assert str(site) in home.text
    assert (await client.get("/index.html")).text == home.text
    # The API is there all the same.
    assert (await client.get("/api/config")).status_code == 200


async def test_an_address_the_api_does_not_have_is_said_so(client, site):
    site.mkdir()
    (site / "index.html").write_text("the page")
    for path in ("/api/nope", "/api", "/api/act2/begin"):
        answer = await client.get(path)
        assert answer.status_code == 404 and answer.json() == {"detail": f"The lab has nothing at {path}."}, path
    for path in ("/api/act2/nope", "/api/config", "/"):
        answer = await client.post(path)
        assert (answer.status_code, answer.json()) == (405, {"detail": f"The lab does not take POST at {path}."}), path


async def test_the_terminals_routes_are_the_apps(client):
    status = (await client.get("/api/tui")).json()
    assert (status["available"], status["reason"]) == (False, tui.NO_TMUX)
    home = await client.post("/api/tui/home")
    assert (home.status_code, home.json()) == (409, {"detail": tui.NO_TMUX})


# -- starting and stopping -------------------------------------------------------------------------------------

async def test_the_app_reads_the_lab_as_it_starts_and_lets_go_of_everything_as_it_stops(page, broker, terminal, site):
    web = lab_app.create_app(engine=page.engine, site=site, broker=broker, terminal=terminal)
    assert page.view.setup.status == "checking"
    async with web.router.lifespan_context(web):
        await web.state.starting
        assert page.view.setup.status == "ready" and page.engine._watch_task is not None
        assert not web.state.closing.is_set()
    assert web.state.closing.is_set() and broker.closed
    assert terminal.unavailable() == tui.STOPPED and page.engine._watch_task is None


async def test_the_app_serves_before_the_lab_has_been_read(page, lab, broker, terminal, site):
    reading = asyncio.Event()
    real = page.engine.restore

    async def slow():
        await reading.wait()
        await real()

    page.engine.restore = slow
    web = lab_app.create_app(engine=page.engine, site=site, broker=broker, terminal=terminal)
    async with web.router.lifespan_context(web):
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=web), base_url="http://lab") as client:
            assert (await client.get("/api/session")).json()["setup"]["status"] == "checking"
        reading.set()
        await web.state.starting
        assert page.view.setup.status == "ready"


async def test_a_lab_that_cannot_be_read_at_the_start_says_so(page, broker, terminal, site, caplog):
    async def unreadable():
        raise OSError("docker: command not found")

    page.engine.restore = unreadable
    web = lab_app.create_app(engine=page.engine, site=site, broker=broker, terminal=terminal)
    with caplog.at_level(logging.ERROR, logger="lab.server.app"):
        async with web.router.lifespan_context(web):
            await web.state.starting
            setup = page.view.setup
            assert setup.status == "failed"
            assert setup.error == ("The lab could not be read: docker: command not found. "
                                   "Set the lab up again to bring it back.")
    assert len([record for record in caplog.records if record.name == "lab.server.app"]) == 1


async def test_a_server_stopped_while_it_still_reads_the_lab_stops_cleanly(page, broker, terminal, site):
    async def never():
        await asyncio.Event().wait()

    page.engine.restore = never
    web = lab_app.create_app(engine=page.engine, site=site, broker=broker, terminal=terminal)
    async with web.router.lifespan_context(web):
        await asyncio.sleep(0)
    assert web.state.starting.cancelled() and broker.closed


def test_by_default_the_app_is_the_real_lab_with_its_relay_and_its_terminal(site):
    web = lab_app.create_app(site=site)
    engine = web.state.engine
    assert isinstance(engine, Engine) and isinstance(web.state.broker, ChatBroker)
    assert web.state.broker.session is engine.session
    terminal = web.state.tui
    assert isinstance(terminal, tui.TuiHost) and terminal.socket == "m6lab-tui"
    # The terminal is taken to the sandbox while it is being made and once it is there.
    assert terminal._wanted() is None
    for status, wanted in (("sealing", "my-agent"), ("ready", "my-agent"), ("failed", None), ("deleting", None)):
        engine.session.set_sandbox(name="my-agent", status=status)
        assert terminal._wanted() == wanted, status
    engine.session.set_sandbox(name=None, status="ready")
    assert terminal._wanted() is None


def test_the_page_is_looked_for_in_the_modules_own_folder():
    assert lab_app.SITE == settings.MODULE_DIR / "client" / "site"


async def test_a_lab_server_says_which_one_it_is_with_the_token_it_made(client, web, page, broker, terminal, site):
    answer = await client.get("/api/server")
    assert answer.status_code == 200 and answer.json() == {"token": web.state.token}
    another = lab_app.create_app(engine=page.engine, site=site, broker=broker, terminal=terminal)
    assert len(web.state.token) >= 32 and another.state.token != web.state.token


# -- the command that serves it --------------------------------------------------------------------------------

class Served(Exception):
    """Raised in the server's place, with what it was given."""


def recorded_server() -> dict | None:
    """The lab's server as the lab's folder records it (lab/server/handover.py)."""
    path = settings.STATE_DIR / "server.json"
    return json.loads(path.read_text()) if path.exists() else None


@pytest.fixture
def serve(monkeypatch, tmp_path):
    """main(), with a server that only notes what it was asked to serve."""
    asked = {}

    def run(self):
        asked.update(host=self.config.host, port=self.config.port, app=self.config.app,
                     access_log=self.config.access_log, recorded=recorded_server())

    monkeypatch.setattr(serving._Server, "run", run)
    # The tests' own logging stays as it is, and nothing is written to the real lab's folder.
    monkeypatch.setattr(serving, "_log", lambda: asked.update(logged=True))
    monkeypatch.setattr(settings, "STATE_DIR", tmp_path / "state")
    monkeypatch.delenv("M6LAB_ALLOW_REMOTE", raising=False)
    return asked


def test_the_server_listens_on_this_machine_alone(serve):
    assert serving.main(["--port", "8123"]) == 0
    assert (serve["host"], serve["port"], serve["access_log"]) == ("127.0.0.1", 8123, False)
    assert isinstance(serve["app"].state.engine, Engine) and serve["logged"]
    # While it ran, the lab's folder named it as the lab's server; once it returned, no more.
    assert serve["recorded"] == {"pid": os.getpid(), "port": 8123, "token": serve["app"].state.token,
                                 "host": "127.0.0.1"}
    assert recorded_server() is None


def test_any_other_address_is_refused_unless_it_is_asked_for_by_name(serve, capsys, monkeypatch):
    assert serving.main(["--port", "8123", "--host", "0.0.0.0"]) == 2
    assert serve == {}
    said = capsys.readouterr().err
    assert "0.0.0.0" in said and "M6LAB_ALLOW_REMOTE=1" in said and "127.0.0.1" in said
    monkeypatch.setenv("M6LAB_ALLOW_REMOTE", "1")
    assert serving.main(["--port", "8123", "--host", "0.0.0.0"]) == 0
    assert (serve["host"], serve["port"]) == ("0.0.0.0", 8123)


@pytest.mark.parametrize("host", ["127.0.0.1", "localhost", "::1"])
def test_this_machines_own_names_need_no_asking(serve, host):
    assert serving.main(["--port", "8123", "--host", host]) == 0 and serve["host"] == host


def test_the_labs_own_command_serves_it_too(serve):
    assert cli.main(["serve", "--port", "8124"]) == 0
    assert (serve["host"], serve["port"]) == ("127.0.0.1", 8124)


async def test_a_server_asked_to_stop_tells_the_open_streams_first(page, broker, terminal, site):
    web = lab_app.create_app(engine=page.engine, site=site, broker=broker, terminal=terminal)
    server = serving._Server(uvicorn.Config(web, host="127.0.0.1", port=0))
    server.handle_exit(signal.SIGTERM, None)
    assert server.should_exit
    await asyncio.sleep(0)
    assert web.state.closing.is_set()


def test_the_servers_log_goes_to_the_labs_folder_with_every_key_masked(tmp_path, monkeypatch):
    monkeypatch.setattr(settings, "STATE_DIR", tmp_path / "state")
    shell.register_secret("nvapi-standin-not-a-real-key")
    handlers = serving._handlers()
    assert [type(handler).__name__ for handler in handlers] == ["StreamHandler", "RotatingFileHandler"]
    log = logging.Logger("lab.test")
    log.addHandler(handlers[1])
    try:
        raise RuntimeError("refused with nvapi-standin-not-a-real-key in the request")
    except RuntimeError:
        log.exception("The agent was asked with nvapi-standin-not-a-real-key")
    handlers[1].close()
    written = (tmp_path / "state" / "server.log").read_text()
    # In the message, in the error, and in the line of code the traceback quotes.
    assert "nvapi-standin" not in written and written.count(shell.MASK) == 3
    assert "ERROR lab.test: The agent was asked with" in written and "RuntimeError: refused with" in written


def test_a_labs_folder_that_cannot_be_written_leaves_the_log_on_the_terminal(tmp_path, monkeypatch):
    (tmp_path / "taken").write_text("a file where the folder would be")
    monkeypatch.setattr(settings, "STATE_DIR", tmp_path / "taken" / "state")
    assert [type(handler).__name__ for handler in serving._handlers()] == ["StreamHandler"]


def test_the_log_is_about_the_lab_and_not_each_request_it_relays(tmp_path, monkeypatch):
    monkeypatch.setattr(settings, "STATE_DIR", tmp_path)
    asked = {}
    monkeypatch.setattr(logging, "basicConfig", lambda **options: asked.update(options))
    for name in ("httpx", "httpcore"):
        monkeypatch.setattr(logging.getLogger(name), "level", logging.NOTSET)
    serving._log()
    assert (asked["level"], asked["force"]) == (logging.INFO, True)
    assert [type(handler).__name__ for handler in asked["handlers"]] == ["StreamHandler", "RotatingFileHandler"]
    assert all(isinstance(handler.formatter, serving._Masked) for handler in asked["handlers"])
    # One line for each request to an agent or to the model would bury the rest.
    assert [logging.getLogger(name).level for name in ("httpx", "httpcore")] == [logging.WARNING] * 2
    for handler in asked["handlers"]:
        handler.close()
