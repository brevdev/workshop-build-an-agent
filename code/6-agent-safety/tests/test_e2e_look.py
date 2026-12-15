"""The release run's look for a lab in use, before Module 6's self-test (tests/e2e/run_e2e.py).

The self-test takes every piece out and brings the whole lab down, so the release run starts it
only when the lab's own read-only reports show that no lab is here, and refuses on anything else.
Here those reports are canned: `python -m lab pieces` and `python -m lab --show status` are printed
by the lab's own code from this tree, with what they read faked, so the look is held to what the
lab prints now. Nothing runs for real: a command the look should not run fails the test, and the
learner's room/ is never set aside.

It runs with the lab's tests, from code/6-agent-safety:
    python -m pytest tests                      # every test of the lab
    python -m pytest tests/test_e2e_look.py     # this file alone
"""

import contextlib
import importlib.util
import io
import subprocess
import sys
from pathlib import Path

import pytest

from lab import __main__ as cli
from lab import pieces, runtime, settings
from lab.shell import Ran

# The runner imports tests/e2e/kernel.py, which needs jupyter_client: the workshop's container has
# it. Anywhere without it, this whole file is skipped, and says why.
pytest.importorskip("jupyter_client", reason="jupyter_client is not installed here, and tests/e2e/run_e2e.py "
                    "needs it (through tests/e2e/kernel.py); the workshop's container has it")

RUNNER = Path(__file__).resolve().parents[3] / "tests" / "e2e" / "run_e2e.py"
LOOK = "M6 lab selftest: no lab is in use here"         # how the look's step name starts
CANNOT = "So the run cannot tell whether a lab is in use, and the self-test was not run."
IN_USE = "A lab is in use on this machine"
# What `pieces` called the pieces before each had one name: the look reads the mark, not the name.
OLD_NAMES = ["the sandbox", "model access", "the tool rules", "the search key", "the door"]
TRACEBACK = ('Traceback (most recent call last):\n  File "/project/code/6-agent-safety/lab/__main__.py", '
             "line 246, in cmd_pieces\nRuntimeError: the gateway did not answer\n")
SELFTEST = "PASS  add: Sandbox — 1 command(s) from your code  (4.1s)\n\n33 passed, 0 failed, 1 noted\n"


@pytest.fixture(scope="module")
def e2e():
    """tests/e2e/run_e2e.py, loaded from its file: it is a script, not a package."""
    path = list(sys.path)
    spec = importlib.util.spec_from_file_location("run_e2e", RUNNER)
    runner = importlib.util.module_from_spec(spec)
    try:
        spec.loader.exec_module(runner)
    finally:
        sys.path[:] = path              # it puts tests/e2e on the path, for its notebook helper
    return runner


def printed(command, *args) -> str:
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        command(*args)
    return out.getvalue()


def pieces_said(monkeypatch, present) -> str:
    """What `python -m lab pieces` prints with `present` in, printed by the lab itself."""
    with monkeypatch.context() as patch:
        patch.setattr(pieces, "pieces_in", lambda: list(present))
        return printed(cli.cmd_pieces, None)


def old_pieces_said(present) -> str:
    return "".join(f"{'in ' if piece in present else '-  '} {name}\n"
                   for piece, name in zip(settings.PIECES, OLD_NAMES))


def status_said(monkeypatch, gateway: str, sandbox: str | None = None, listing: int = 0) -> str:
    """What `python -m lab --show status` prints: each command status() ran, as --show prints it,
    then status()'s JSON, printed by the lab itself."""
    ran = []
    if gateway in ("connected", "unreachable"):
        ran.append(Ran(("openshell", "status"), 0 if gateway == "connected" else 1, "", "", 0.2, 0.0))
    if gateway == "connected":
        ran.append(Ran(("openshell", "sandbox", "list", "--names"), listing, "", "", 0.2, 0.0))
    report = {"cli": "0.1.12", "gateway": gateway, "port": 17670, "tls": True, "sandbox": sandbox,
              "agent_image": "m6lab-agent:a3c83cfed68a", "world": gateway == "connected"}
    with monkeypatch.context() as patch:
        patch.setattr(runtime, "status", lambda: report)
        return "".join(printed(cli._show, each) for each in ran) + printed(cli.cmd_status, None)


class Lab:
    """The commands the look may run, each with its canned answer: what it printed (with exit 0),
    (exit code, what it printed), or "timeout". The self-test, if the look lets it start, answers
    as one that passed."""

    def __init__(self, status, pieces="", volumes="workbench-data\n") -> None:
        self.answers = {"status": status, "pieces": pieces, "volumes": volumes, "selftest": (0, SELFTEST)}
        self.ran: list[str] = []

    def run(self, argv, **options):
        argv = [str(part) for part in argv]
        lab = [sys.executable, "-m", "lab"]
        name = ({"--show status": "status", "pieces": "pieces", "selftest": "selftest"}.get(" ".join(argv[3:]))
                if argv[:3] == lab else
                "volumes" if argv == ["docker", "volume", "ls", "--format", "{{.Name}}"] else None)
        if name is None:
            pytest.fail(f"the release run ran a command it should not have: {argv}")
        self.ran.append(name)
        answer = self.answers[name]
        if answer == "timeout":
            raise subprocess.TimeoutExpired(argv, options.get("timeout"))
        code, out = (0, answer) if isinstance(answer, str) else answer
        return subprocess.CompletedProcess(argv, code, out, "")


def refuse(*args, **options):
    pytest.fail("the release run started a process")


def look(e2e, monkeypatch, capsys, lab: Lab) -> tuple[list[str], str]:
    """Run Module 6's block with only the look and the self-test let through. Returns the commands
    that ran and what the look said when it refused."""
    monkeypatch.setattr(e2e, "ONLY", ["no lab is in use", "for real"])
    monkeypatch.setattr(e2e, "RESULTS", [])
    monkeypatch.setattr(e2e, "preserved", lambda *paths: contextlib.nullcontext())
    monkeypatch.setattr(subprocess, "run", lab.run)
    monkeypatch.setattr(subprocess, "Popen", refuse)
    capsys.readouterr()
    e2e.module_6()
    out = capsys.readouterr().out
    (verdict,) = [ok for name, ok, _ in e2e.RESULTS if name.startswith(LOOK)]
    said = out.split("attempt 1 failed: ", 1)[1].split("\n  ✗ ", 1)[0] if not verdict else ""
    assert verdict == ("selftest" in lab.ran), "the self-test starts exactly when the look passes"
    return lab.ran, " ".join(said.split())


# -- what the lab prints when it can be read ------------------------------------------------------

def test_a_connected_lab_with_nothing_in_and_no_sandbox_lets_the_self_test_start(e2e, monkeypatch, capsys):
    lab = Lab(status_said(monkeypatch, "connected"), pieces_said(monkeypatch, []))
    assert look(e2e, monkeypatch, capsys, lab) == (["status", "pieces", "selftest"], "")


@pytest.mark.parametrize("present", [[piece] for piece in settings.PIECES] + [list(settings.PIECES)],
                         ids=[*settings.PIECES, "all five"])
def test_a_piece_that_is_in_keeps_the_self_test_from_starting_and_is_named(e2e, monkeypatch, capsys, present):
    # With no sandbox listed: a piece that reads as in is enough on its own.
    lab = Lab(status_said(monkeypatch, "connected"), pieces_said(monkeypatch, present))
    ran, said = look(e2e, monkeypatch, capsys, lab)
    names = ", ".join(pieces.LABELS[piece] for piece in present)
    assert ran == ["status", "pieces"]
    assert said.startswith(f"{IN_USE} (pieces in: {names}), so the self-test was not run")


def test_a_sandbox_with_no_piece_in_keeps_the_self_test_from_starting(e2e, monkeypatch, capsys):
    # The sandbox is enough on its own too.
    lab = Lab(status_said(monkeypatch, "connected", settings.SANDBOX), pieces_said(monkeypatch, []))
    ran, said = look(e2e, monkeypatch, capsys, lab)
    assert ran == ["status", "pieces"]
    assert said.startswith(f"{IN_USE} (its sandbox {settings.SANDBOX} is there)")


@pytest.mark.parametrize("present, starts", [({"sandbox"}, False), (set(settings.PIECES), False), (set(), True)],
                         ids=["one in", "all in", "none in"])
def test_the_old_names_are_read_by_their_mark_as_the_new_ones_are(e2e, monkeypatch, capsys, present, starts):
    lab = Lab(status_said(monkeypatch, "connected"), old_pieces_said(present))
    ran, said = look(e2e, monkeypatch, capsys, lab)
    assert ("selftest" in ran) is starts
    assert starts or said.startswith(f"{IN_USE} (pieces in: the sandbox")


# -- anything else: the look cannot tell, so the self-test never starts --------------------------

UNKNOWN_PIECES = "`python -m lab pieces` did not print the lines this run knows, one for each piece."
SPOILED = {
    "no output": lambda five: "",
    "a traceback, exit 1": lambda five: (1, TRACEBACK),
    "a traceback, exit 0": lambda five: TRACEBACK,
    "its five lines, exit 1": lambda five: (1, five),
    "three of its five lines": lambda five: "".join(five.splitlines(keepends=True)[:3]),
    "a sixth line": lambda five: five + "-   Something else\n",
    "a mark it does not know": lambda five: five.replace("-  ", "?  ", 1),
    "no answer in time": lambda five: "timeout",
}


@pytest.mark.parametrize("spoil", list(SPOILED.values()), ids=list(SPOILED))
def test_pieces_output_the_look_does_not_know_never_lets_the_self_test_start(e2e, monkeypatch, capsys, spoil):
    lab = Lab(status_said(monkeypatch, "connected"), spoil(pieces_said(monkeypatch, [])))
    ran, said = look(e2e, monkeypatch, capsys, lab)
    assert ran == ["status", "pieces"]
    assert said.startswith(f"{UNKNOWN_PIECES} {CANNOT}")


@pytest.mark.parametrize("gateway, listing, why", [
    ("stopped", 0, "The lab's gateway is stopped (as after a reboot or a Docker restart)"),
    ("unreachable", 0, "The lab's gateway is running, but the openshell command here cannot reach it"),
    ("restarting", 0, "`python -m lab status` says the lab's gateway is 'restarting'."),
    ("connected", 124, "The lab's gateway answered, but listing its sandboxes failed."),
], ids=["stopped", "unreachable", "a state it does not know", "its sandbox list failed"])
def test_a_gateway_the_look_cannot_read_never_lets_the_self_test_start(e2e, monkeypatch, capsys, gateway, listing,
                                                                       why):
    lab = Lab(status_said(monkeypatch, gateway, listing=listing), pieces_said(monkeypatch, []))
    ran, said = look(e2e, monkeypatch, capsys, lab)
    assert ran == ["status"]
    assert said.startswith(why) and CANNOT in said


@pytest.mark.parametrize("status", [(1, "Could not finish: the gateway did not answer\n"), "gateway: connected\n",
                                    '{"cli": "0.1.12"}\n', "timeout"],
                         ids=["exit 1", "not JSON", "no gateway in it", "no answer in time"])
def test_a_status_the_look_cannot_read_never_lets_the_self_test_start(e2e, monkeypatch, capsys, status):
    ran, said = look(e2e, monkeypatch, capsys, Lab(status))
    assert ran == ["status"]
    assert said.startswith("`python -m lab status` could not be read") and CANNOT in said


@pytest.mark.parametrize("volumes, why", [
    ("workbench-data\n", None),
    (f"workbench-data\n{settings.GATEWAY_VOLUME}\n",
     f"The lab's gateway is gone, but its data (the Docker volume {settings.GATEWAY_VOLUME}) is still here"),
    ((1, "Cannot connect to the Docker daemon\n"), "Docker could not list its volumes"),
    ("timeout", "Docker could not list its volumes"),
], ids=["its data is gone too", "its data is still here", "Docker cannot list", "no answer in time"])
def test_with_no_gateway_the_self_test_starts_only_when_its_data_is_gone_too(e2e, monkeypatch, capsys, volumes, why):
    ran, said = look(e2e, monkeypatch, capsys, Lab(status_said(monkeypatch, "absent"), volumes=volumes))
    if why is None:
        assert (ran, said) == (["status", "volumes", "selftest"], "")
    else:
        assert ran == ["status", "volumes"]
        assert said.startswith(why) and CANNOT in said
