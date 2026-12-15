"""The engine's first half: bringing the lab up from its page, and reading back what is really
running. Docker, OpenShell and the agents are a stand-in here (tests/standin.py)."""

import asyncio
import json
import sys
import threading
import time
from pathlib import Path

import pytest
from standin import Page, StandIn, a_proposal, settle

from lab import agents, oslog, preflight, shell
from lab.shell import Ran

pytestmark = pytest.mark.anyio

FIXTURES = Path(__file__).parent / "fixtures"
STEPS = [
    ("preflight", "Check this machine"),
    ("cli", "Get the openshell command"),
    ("images", "Get OpenShell's images"),
    ("gateway", "Start the gateway"),
    ("agent-image", "Build the agent's image"),
    ("world", "Start the outside world"),
    ("agent", "Start your agent, with no OpenShell yet"),
]


@pytest.fixture
def lab(monkeypatch):
    return StandIn().install(monkeypatch)


@pytest.fixture
async def page(lab):
    page = Page()
    yield page
    await page.engine.stop()


def step(page: Page, step_id: str):
    return next(step for step in page.view.setup.steps if step.id == step_id)


# -- setting the lab up ---------------------------------------------------------------------

async def test_setup_goes_through_every_step_in_order_and_ends_ready(page, lab):
    await page.engine.setup()
    setup = page.view.setup
    assert (setup.status, setup.error) == ("ready", None)
    assert [(s.id, s.label, s.status) for s in setup.steps] == [(i, label, "done") for i, label in STEPS]
    # Each step was seen waiting, then running, then done, and only one ran at a time.
    seen: dict[str, list[str]] = {step_id: [] for step_id, _ in STEPS}
    for published in page.of("setup"):
        running = [s["id"] for s in published["steps"] if s["status"] == "running"]
        assert len(running) <= 1
        for s in published["steps"]:
            if seen[s["id"]][-1:] != [s["status"]]:
                seen[s["id"]].append(s["status"])
    assert all(history == ["waiting", "running", "done"] for history in seen.values()), seen
    assert lab.calls.count("up") == 1 and lab.calls.count("twin.start") == 1
    assert page.view.twin.status == "ready"
    assert page.engine.busy is None


async def test_each_step_keeps_the_lines_the_lab_printed_and_the_commands_it_ran(page, lab):
    await page.engine.setup()
    assert step(page, "images").lines == [
        "images: done", "$ docker pull quay.io/ai-openshell/gateway:0.1.12"]
    assert step(page, "gateway").lines == ["gateway: done"]
    assert step(page, "preflight").lines == [
        "$ docker version --format '{{.Server.Version}}'", "preflight: done"]
    assert [check.model_dump() for check in page.view.setup.checks] == [
        {"id": "docker", "title": "Docker Engine 28 or newer", "ok": True,
         "detail": "Docker Engine 29.2.1.", "fix": ""},
        {"id": "keys.nvidia", "title": "NVIDIA_API_KEY is set", "ok": True, "detail": "Found.", "fix": ""},
    ]


async def test_a_machine_that_fails_a_check_stops_setup_there_with_the_fix(page, lab):
    lab.checks.append(preflight.Check(
        "kernel", False, "Linux 6.2 or newer", "This machine runs Linux 5.15.",
        "Use a machine with a newer kernel."))
    await page.engine.setup()
    setup = page.view.setup
    assert setup.status == "failed"
    assert "Linux 6.2 or newer" in setup.error
    [failed] = [check for check in setup.checks if not check.ok]
    assert (failed.title, failed.detail, failed.fix) == (
        "Linux 6.2 or newer", "This machine runs Linux 5.15.", "Use a machine with a newer kernel.")
    assert [s.status for s in setup.steps] == ["failed"] + ["waiting"] * 6
    assert "up" not in lab.calls and "twin.start" not in lab.calls, "nothing runs after a failed check"
    assert page.engine.busy is None


async def test_a_step_that_fails_says_why_and_setup_can_be_run_again(page, lab):
    lab.up_fails_at = "gateway"
    await page.engine.setup()
    setup = page.view.setup
    assert setup.status == "failed"
    assert setup.error == "Could not finish the gateway step: no route to host"
    assert [s.status for s in setup.steps] == ["done", "done", "done", "failed", "waiting", "waiting", "waiting"]
    assert "twin.start" not in lab.calls
    lab.up_fails_at = None
    await page.engine.setup()
    assert page.view.setup.status == "ready" and page.view.setup.error is None
    assert [s.status for s in page.view.setup.steps] == ["done"] * 7


async def test_an_agent_that_does_not_start_fails_the_last_step_and_says_why(page, lab):
    lab.twin_fails = "The agent did not start in its plain container. Its last lines:\nboom"
    await page.engine.setup()
    assert page.view.setup.status == "failed"
    assert [s.status for s in page.view.setup.steps] == ["done"] * 6 + ["failed"]
    assert page.view.twin.status == "failed"
    assert "did not start in its plain container" in page.view.twin.detail
    assert "did not start in its plain container" in page.view.setup.error


# lab/agents.py's words when this Docker keeps no internal network apart (NoShellAgent._start).
FENCE_OPEN_IN_AGENTS = (
    "The lab will not run the agent with no OpenShell here: from its own network it could reach "
    "this container, where JupyterLab and your keys are. This Docker does not keep an internal "
    "network apart (the lab needs Docker 28 or newer). The sandboxed agent and the rest of the lab "
    "are not affected.")
# What the page says instead: setup stops there, why, and what still works.
FENCE_OPEN_ON_THE_PAGE = (
    "Setup stops here: the lab will not run the agent with no OpenShell on this machine. From its "
    "own network that agent could reach this container, where JupyterLab and your keys are. The "
    "lab needs Docker 28 or newer, with an internal network that is kept apart. You can still "
    "build the room from a terminal: `python -m lab add sandbox`.")


async def test_an_agent_the_lab_will_not_run_here_stops_setup_and_says_what_still_works(page, lab):
    lab.twin_fails = agents.FenceOpen(FENCE_OPEN_IN_AGENTS)
    await page.engine.setup()
    setup = page.view.setup
    assert setup.status == "failed"
    assert [s.status for s in setup.steps] == ["done"] * 6 + ["failed"]
    assert page.view.twin.status == "failed"
    assert setup.error == FENCE_OPEN_ON_THE_PAGE
    assert page.view.twin.detail == FENCE_OPEN_ON_THE_PAGE
    # The page is set up no further, so nothing it is sent says that the rest of the lab goes on.
    published = json.dumps([event.data for event in page.events], default=str)
    assert "not affected" not in published
    assert "rest of the lab" not in published


async def test_the_page_tells_that_failure_by_its_kind_not_by_its_words(page, lab):
    """Only agents.FenceOpen stops setup with the page's own words: any other failure of the agent
    is said as it is, even in the same words."""
    lab.twin_fails = agents.AgentFailed(FENCE_OPEN_IN_AGENTS)
    await page.engine.setup()
    assert page.view.setup.status == "failed"
    assert page.view.setup.error == FENCE_OPEN_IN_AGENTS


async def test_two_setups_at_once_set_the_lab_up_once(page, lab):
    await asyncio.gather(page.engine.setup(), page.engine.setup())
    assert lab.calls.count("up") == 1
    assert page.view.setup.status == "ready"


async def test_the_page_can_see_that_the_lab_is_busy_while_it_is_set_up(page, lab, monkeypatch):
    seen = []
    real_up = lab.up

    def slow_up(log=print, on_step=None, checks=None):
        seen.append(page.engine.busy)
        real_up(log, on_step, checks)

    monkeypatch.setattr("lab.runtime.up", slow_up)
    await page.engine.setup()
    assert seen == ["The lab is being set up"]


# -- every command that really ran -------------------------------------------------------------

async def test_a_command_the_lab_ran_reaches_the_page_with_keys_masked(page, lab, monkeypatch):
    secret = "nvapi-0123456789abcdefSECRET"
    monkeypatch.setattr(shell, "_secrets", {*shell._secrets, secret})
    await page.engine.start(setup=False)
    page.forget()
    shell._record(Ran(("openshell", "provider", "create", "--credential", secret), 1,
                      f"made with {secret}\n", "Error: provider already exists\n", 1.5, 1797300000.0))
    await settle()
    [command] = page.of("command")
    assert secret not in json.dumps(command)
    assert command["text"] == f"openshell provider create --credential {shell.MASK}"
    assert command["output"] == f"made with {shell.MASK}\nError: provider already exists\n"
    assert (command["by"], command["exit"], command["seconds"], command["ts"], command["piece"]) == (
        "lab", 1, 1.5, 1797300000.0, None)
    assert page.view.commands[-1].id == command["id"]


async def test_a_command_that_is_still_running_has_no_exit_code_yet(page, lab):
    await page.engine.start(setup=False)
    page.forget()
    shell._record(Ran(("openshell", "logs", "my-agent", "--tail"), 0, "", "", 0.0, 1797300000.0,
                      background=True))
    await settle()
    [command] = page.of("command")
    assert command["exit"] is None and command["seconds"] is None


async def test_a_very_long_output_is_cut_in_the_middle_and_says_so(page, lab):
    await page.engine.start(setup=False)
    page.forget()
    lines = "".join(f"line {n}\n" for n in range(3000))
    shell._record(Ran(("docker", "build", "."), 0, lines, "", 60.0, 1797300000.0))
    await settle()
    output = page.of("command")[0]["output"]
    assert len(output) < 9000
    assert output.startswith("line 0\n") and output.endswith("line 2999\n")
    assert "lines left out" in output


async def test_an_engine_that_was_stopped_hears_no_more_commands(page, lab):
    await page.engine.start(setup=False)
    await page.engine.stop()
    page.forget()
    shell._record(Ran(("docker", "ps"), 0, "", "", 0.1, 1797300000.0))
    await settle()
    assert page.of("command") == []


# -- reading the real world back ------------------------------------------------------------------

async def test_restore_reads_three_pieces_and_whose_code_built_each(page, lab):
    lab.all_up().with_pieces(("sandbox", "yours"), ("model", "reference"), ("tools", "yours"))
    await page.engine.restore()
    view = page.view
    assert view.phase == "act2.run"
    assert view.setup.status == "ready"
    assert [s.status for s in view.setup.steps] == ["done"] * 7
    assert view.twin.status == "ready"
    sandbox = view.sandbox
    assert (sandbox.name, sandbox.status, sandbox.step, sandbox.policy_version) == ("my-agent", "ready", "", 3)
    assert sandbox.pieces == ["sandbox", "inference", "tools"]
    assert sandbox.whose == {"sandbox": "yours", "inference": "reference", "tools": "yours"}
    assert sandbox.piece_endpoints == {
        "inference": ["integrate.api.nvidia.com:443"],
        "tools": ["api.open-meteo.com:443", "geocoding-api.open-meteo.com:443",
                  "host.openshell.internal:17680"],
    }
    assert ("status", True) not in lab.calls, "a look is not a command anyone ran"
    assert page.of("command") == []


async def test_restore_puts_the_file_behind_each_piece_that_is_in(page, lab):
    lab.all_up().with_pieces(("sandbox", "yours"), ("model", "reference"))
    await page.engine.restore()
    artifacts = page.view.artifacts
    assert artifacts["inference"].startswith("# The reference (room.answers.py) built this piece")
    assert "room/2-model-profile.yaml" in artifacts["inference"]
    assert "host: integrate.api.nvidia.com" in artifacts["inference"]
    assert artifacts["sandbox"].startswith("# YOUR code (room.py, Exercise 1) built this piece")
    assert artifacts["network"] == "# Not added yet. Exercise 3 of room.py builds this."
    assert artifacts["approver"] == "# Not added yet. Exercise 5 of room.py builds this."


async def test_restore_follows_the_sandboxs_log_once_there_is_a_sandbox(page, lab):
    lab.all_up()
    await page.engine.restore()
    assert lab.followers == [] or not lab.followers[0].running
    lab.with_pieces(("sandbox", "reference"))
    await page.engine.restore()
    await page.engine.restore()
    assert [follower.started for follower in lab.followers] == [1]


async def test_restore_with_no_gateway_is_not_ready_and_shows_no_sandbox(page, lab):
    lab.twin = True
    await page.engine.restore()
    assert page.view.setup.status != "ready"
    assert page.view.phase == "act1.unshielded"
    assert page.view.sandbox.name is None and page.view.sandbox.pieces == []
    assert lab.followers == []


async def test_restore_shows_what_waits_at_the_door_and_what_was_approved(page, lab):
    lab.all_up().with_pieces(("sandbox", "yours"), ("model", "yours"), ("tools", "yours"),
                             ("keys", "yours"), ("door", "yours"))
    lab.listed = [
        a_proposal("example.org", chunk="waits"),
        a_proposal("example.com", status="approved", chunk="stands"),
        a_proposal("example.net", status="rejected", chunk="refused"),
    ]
    await page.engine.restore()
    assert [(card.host, card.port, card.rules[0].chunk_id) for card in page.view.pending] == [
        ("example.org", 443, "waits")]
    assert [(d.chunk_id, d.host, d.port, d.decision) for d in page.view.decisions] == [
        ("stands", "example.com", 443, "approved")]
    await page.engine.restore()
    assert len(page.view.decisions) == 1, "reading again does not approve it again"


async def test_starting_with_nothing_up_sets_the_lab_up_without_being_asked(page, lab):
    await page.engine.start()
    await page.engine.idle()
    assert page.view.setup.status == "ready" and lab.calls.count("up") == 1
    assert page.view.twin.status == "ready"


async def test_starting_with_everything_up_sets_nothing_up_again(page, lab):
    lab.all_up()
    await page.engine.start()
    await page.engine.idle()
    assert page.view.setup.status == "ready"
    assert "up" not in lab.calls and "twin.start" not in lab.calls


# -- the watch ---------------------------------------------------------------------------------------

async def test_the_watch_says_nothing_while_nothing_changes(page, lab):
    lab.all_up().with_pieces(("sandbox", "yours"), ("model", "yours"))
    await page.engine.restore()
    page.forget()
    await page.engine.watch_once()
    await page.engine.watch_once()
    assert page.events == []


async def test_the_watch_notices_a_sandbox_that_is_gone(page, lab):
    lab.all_up().with_pieces(("sandbox", "yours"), ("model", "yours"))
    await page.engine.restore()
    page.forget()
    lab.present = []
    await page.engine.watch_once()
    assert page.view.phase == "act1.unshielded"
    assert [(p["phase"], p["from"]) for p in page.of("phase")] == [("act1.unshielded", "act2.run")]
    sandbox = page.view.sandbox
    assert (sandbox.name, sandbox.status, sandbox.pieces, sandbox.whose, sandbox.piece_endpoints) == (
        None, "none", [], {}, {})
    [notice] = page.of("notice")
    assert notice["level"] == "warn"
    assert notice["text"] == ("The sandbox is gone: it was deleted outside this page. The room is empty "
                              'again. Add "Sandbox" to build it again.')
    assert page.view.setup.status == "ready", "the lab under the room is still up"
    assert not lab.followers[0].running
    assert page.view.artifacts["sandbox"] == "# Not added yet. Exercise 1 of room.py builds this."
    page.forget()
    await page.engine.watch_once()
    assert page.events == [], "it is said once"


async def test_the_watch_notices_a_gateway_that_is_gone(page, lab):
    lab.all_up().with_pieces(("sandbox", "yours"))
    await page.engine.restore()
    page.forget()
    lab.gateway = "absent"
    await page.engine.watch_once()
    assert page.view.setup.status == "failed"
    assert "gateway" in page.view.setup.error
    assert page.view.sandbox.name is None and page.view.phase == "act1.unshielded"
    [notice] = page.of("notice")
    assert notice["level"] == "warn" and "gateway" in notice["text"]


async def test_one_bad_reading_is_checked_again_before_anything_is_said(page, lab):
    lab.all_up().with_pieces(("sandbox", "yours"))
    await page.engine.restore()
    page.forget()
    lab.readings = [lab.reading(gateway="unreachable", sandbox=None)]
    await page.engine.watch_once()
    assert page.events == []
    assert page.view.setup.status == "ready" and page.view.phase == "act2.run"


async def test_the_watch_picks_up_a_piece_added_from_a_terminal(page, lab):
    lab.all_up().with_pieces(("sandbox", "yours"))
    await page.engine.restore()
    page.forget()
    lab.with_pieces(("sandbox", "yours"), ("model", "yours"))
    await page.engine.watch_once()
    assert page.view.sandbox.pieces == ["sandbox", "inference"]
    assert page.view.sandbox.whose == {"sandbox": "yours", "inference": "yours"}
    assert page.of("notice") == []
    assert page.view.artifacts["inference"].startswith("# YOUR code (room.py, Exercise 2)")


async def test_the_watch_keeps_out_of_the_way_while_the_lab_is_busy(page, lab):
    lab.all_up().with_pieces(("sandbox", "yours"))
    await page.engine.restore()
    page.forget()
    lab.calls.clear()
    lab.present = []
    page.engine.busy = "Model access is being added: wait for it"
    await page.engine.watch_once()
    assert page.events == [] and lab.calls == []


# -- the sandbox's log -------------------------------------------------------------------------------

async def test_a_line_of_the_sandboxs_log_becomes_a_line_of_the_feed(page, lab):
    lab.all_up().with_pieces(("sandbox", "yours"), ("model", "yours"))
    await page.engine.restore()
    page.forget()
    heard = []
    page.engine.on_log(lambda event, item: heard.append((event.host, item.sentence)))
    denied = next(event for line in (FIXTURES / "log_lines_server.txt").read_text().splitlines()
                  if (event := oslog.parse_line(line)) is not None and event.verdict == "denied"
                  and event.host)
    # The follower calls from a thread of its own.
    thread = threading.Thread(target=lab.followers[0].on_event, args=(denied,))
    thread.start()
    thread.join()
    await settle()
    [line] = page.of("feed")
    assert line["event"]["kind"] == "denied" and line["event"]["host"] == denied.host
    assert line["event"]["raw"] == denied.raw
    assert heard == [(denied.host, line["sentence"])]


async def test_a_request_with_a_key_added_says_so_once_that_piece_is_in(page, lab):
    lab.all_up().with_pieces(("sandbox", "yours"), ("model", "yours"))
    await page.engine.restore()
    page.forget()
    allowed = oslog.parse_line(
        "[1797307586.592] [sandbox] [OCSF ] [ocsf] HTTP:POST [INFO] ALLOWED POST "
        "https://integrate.api.nvidia.com/v1/chat/completions [policy:_provider_nemotron engine:l7] "
        "[http_event_kind:decision request_sequence:1]")
    lab.followers[0].on_event(allowed)
    await settle()
    [line] = page.of("feed")
    assert "Provider: the supervisor added the real key at the door" in line["sentence"]
    assert line["layer"] == "inference"


# -- code that tries to end the server -----------------------------------------------------------------

async def test_code_that_calls_exit_in_a_worker_does_not_end_the_server(page, lab):
    with pytest.raises(RuntimeError, match=r"called exit\(3\)"):
        await page.engine._call(sys.exit, 3)
    assert await page.engine._call(time.monotonic) > 0
