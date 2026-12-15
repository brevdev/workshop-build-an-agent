"""One setup at a time on a machine: `up` and `down` hold one lock across every lab page, terminal
and thread, and whoever finds it held says so once, then waits its turn.

The lock is the real one (flock, on a file in a state folder of the test's own), and the other
terminal is a real process of its own. Docker, OpenShell and the work of each step are stood in for.
"""

import asyncio
import os
import select
import subprocess
import sys
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import pytest

from lab import preflight, runtime, settings
from lab.shell import Ran

MODULE_DIR = Path(__file__).resolve().parents[1]
WAITING = ("Another OpenShell Lab page or terminal is setting the lab up or taking it down. "
           "This one waits for it to finish.")
TOO_LONG = ("Another OpenShell Lab page or terminal has been setting the lab up for more than 15 minutes. "
            "Look at it, or stop it, then try again.")
GONE = "The lab's gateway, sandbox and containers are gone"
PARTS = ("ensure_cli", "_ensure_images", "build_agent_image", "start_world")

# Another terminal on this machine, pointed at the test's state folder. "hold": it is setting the
# lab up, as far as the lock goes, until a line on its input says it is done, or it is killed.
# "look": could it start this moment, without waiting?
TERMINAL = """
import sys
from lab import runtime, settings
mode, folder = sys.argv[1:]
assert str(settings.STATE_DIR) == folder, f"not the test's own state folder: {settings.STATE_DIR}"
if mode == "hold":
    with runtime.one_at_a_time(log=print):
        print("holding", flush=True)
        sys.stdin.readline()
else:
    runtime.WAITING_AT_MOST = 0
    try:
        with runtime.one_at_a_time(log=lambda line: None):
            print("free")
    except runtime.SetupFailed:
        print("held")
"""


def _pointed_at(state: Path) -> dict[str, str]:
    return {**os.environ, "M6LAB_STATE_DIR": str(state)}


class Terminal:
    """Another terminal, setting the lab up: it holds the lab's lock until it is done, or dies."""

    def __init__(self, state: Path) -> None:
        self.process = subprocess.Popen([sys.executable, "-c", TERMINAL, "hold", str(state)],
                                        cwd=MODULE_DIR, env=_pointed_at(state), text=True,
                                        stdin=subprocess.PIPE, stdout=subprocess.PIPE)
        ready, _, _ = select.select([self.process.stdout], [], [], 30)
        first = self.process.stdout.readline().strip() if ready else "nothing within 30 seconds"
        assert first == "holding", first

    def finish(self) -> None:
        self.process.stdin.write("done\n")
        self.process.stdin.flush()
        assert self.process.wait(10) == 0

    def die(self) -> None:
        self.process.kill()                     # SIGKILL: nothing of its own runs to let go of the lock
        self.process.wait(10)

    def close(self) -> None:
        if self.process.poll() is None:
            self.die()
        self.process.stdin.close()
        self.process.stdout.close()


def _look(state: Path) -> str:
    """Whether another terminal could set the lab up this moment: "free" or "held"."""
    looked = subprocess.run([sys.executable, "-c", TERMINAL, "look", str(state)], cwd=MODULE_DIR,
                            env=_pointed_at(state), capture_output=True, text=True, timeout=60)
    assert looked.returncode == 0, looked.stderr
    return looked.stdout.strip()


@pytest.fixture
def state(tmp_path, monkeypatch):
    """A state folder of the test's own, not made yet: as on a machine the lab has never run on."""
    monkeypatch.setattr(settings, "STATE_DIR", tmp_path / "state")
    monkeypatch.setenv("PATH", "/usr/bin:/bin")       # no openshell command of the real lab's
    return tmp_path / "state"


@pytest.fixture(autouse=True)
def _look_often(monkeypatch):
    """Whoever waits looks again every hundredth of a second, so a test waits only as long as it must."""
    monkeypatch.setattr(runtime, "LOOK_AGAIN_EVERY", 0.01)


@pytest.fixture
def terminal(state):
    started: list[Terminal] = []

    def start() -> Terminal:
        started.append(Terminal(state))
        return started[-1]

    yield start
    for other in started:
        other.close()


def _parts_of_up(monkeypatch, did: list[str], during=None) -> None:
    """Stand in for the work of each step of `up`. Each part notes which thread reached it, then
    runs `during(part)`, if given, for as long as that takes."""
    def part(name):
        def reached(*args, **kwargs):
            did.append(f"{threading.current_thread().name}: {name}")
            if during:
                during(name)
        return reached

    for name in PARTS:
        monkeypatch.setattr(runtime, name, part(name))
    monkeypatch.setattr(runtime, "_volume_path", lambda: "/data")
    monkeypatch.setattr(preflight, "this_network", lambda record=False: "workbench")
    monkeypatch.setattr(runtime, "_ensure_gateway_container", lambda data, network, tls, log: 17670)
    monkeypatch.setattr(runtime, "_register", lambda port, tls, data, log: None)
    monkeypatch.setattr(runtime, "_wait_until_connected", lambda seconds=60.0: True)


def _by(name: str) -> list[str]:
    return [f"{name}: {part}" for part in PARTS]


def _docker(monkeypatch) -> list[list[str]]:
    """Stand in for Docker and OpenShell as `down` sees them, with none of the lab's containers
    there. Returns the list of every command `down` runs."""
    ran: list[list[str]] = []

    def run(argv, **options):
        argv = [str(part) for part in argv]
        ran.append(argv)
        return Ran(tuple(argv), 1 if argv[:2] == ["docker", "inspect"] else 0, "", "", 0.0, 0.0)

    monkeypatch.setattr(runtime, "run", run)
    monkeypatch.setattr(runtime, "osh", lambda *a, **k: Ran(("openshell",), 0, "", "", 0.0, 0.0))
    monkeypatch.setattr(runtime, "registered", lambda: None)
    return ran


def _in_background(name: str, work, **kwargs) -> tuple[threading.Thread, dict]:
    """Run `work` in a thread named `name`. What it raised is kept, not lost."""
    outcome: dict = {}

    def run() -> None:
        try:
            work(**kwargs)
            outcome["finished"] = True
        except BaseException as problem:            # the test says what it was
            outcome["raised"] = problem

    thread = threading.Thread(target=run, name=name, daemon=True)
    thread.start()
    return thread, outcome


def _until(happened, seconds: float = 10.0) -> None:
    deadline = time.monotonic() + seconds
    while not happened():
        assert time.monotonic() < deadline, f"not within {seconds} seconds"
        time.sleep(0.01)


# -- two at once: the second waits its turn, says so once, then runs as usual -----------------

def test_a_second_setup_waits_for_the_first_and_says_so_once(state, monkeypatch):
    did: list[str] = []
    at_work, done = threading.Event(), threading.Event()

    def during(part):
        if threading.current_thread().name == "first" and part == "_ensure_images":
            at_work.set()
            assert done.wait(10)

    _parts_of_up(monkeypatch, did, during)
    said: dict[str, list[str]] = {"first": [], "second": []}
    first, first_ended = _in_background("first", runtime.up, log=said["first"].append, checks=[])
    assert at_work.wait(10)
    second, second_ended = _in_background("second", runtime.up, log=said["second"].append, checks=[])
    _until(lambda: said["second"])
    time.sleep(0.3)                                 # it goes on waiting, and says nothing more
    assert said["second"] == [WAITING]
    assert did == _by("first")[:2], "the second does nothing while the first is at work"
    done.set()
    first.join(10)
    second.join(10)
    assert first_ended == {"finished": True} and second_ended == {"finished": True}
    assert WAITING not in said["first"] and said["second"].count(WAITING) == 1
    assert did == _by("first") + _by("second"), "one after the other, never in between"


def test_a_page_waits_for_a_terminal_that_is_setting_the_lab_up_then_goes_on(state, monkeypatch, terminal):
    did: list[str] = []
    said: list[str] = []
    _parts_of_up(monkeypatch, did)
    other = terminal()
    page, ended = _in_background("page", runtime.up, log=said.append, checks=[])
    _until(lambda: said)
    time.sleep(0.3)
    assert said == [WAITING] and did == []
    other.finish()
    page.join(10)
    assert ended == {"finished": True}
    assert said.count(WAITING) == 1 and did == _by("page")


def test_taking_the_lab_down_waits_its_turn_too(state, monkeypatch, terminal):
    ran = _docker(monkeypatch)
    said: list[str] = []
    other = terminal()
    page, ended = _in_background("page", runtime.down, log=said.append)
    _until(lambda: said)
    time.sleep(0.3)
    assert said == [WAITING] and ran == [], "not one command while the other is at work"
    other.finish()
    page.join(10)
    assert ended == {"finished": True}
    assert ran and said.count(WAITING) == 1 and said[-1] == GONE


# -- the lock is let go of, however its holder ends ---------------------------------------------

def _no_cli(log=None):
    raise runtime.SetupFailed("Could not download the openshell command")


def test_a_setup_that_fails_lets_go_of_the_lock(state, monkeypatch):
    _parts_of_up(monkeypatch, [])
    monkeypatch.setattr(runtime, "ensure_cli", _no_cli)
    with pytest.raises(runtime.SetupFailed, match="Could not download"):
        runtime.up(log=lambda line: None, checks=[])
    assert _look(state) == "free", "another terminal can set the lab up at once"


@pytest.mark.parametrize("first_time", ["finished", "failed"])
def test_the_thread_that_held_the_lock_waits_its_turn_next_time(state, monkeypatch, terminal, first_time):
    """The page sets the lab up from a worker thread that it uses again for the next setup."""
    _parts_of_up(monkeypatch, [])
    if first_time == "failed":
        monkeypatch.setattr(runtime, "ensure_cli", _no_cli)
    worker = ThreadPoolExecutor(max_workers=1)
    try:
        before = worker.submit(runtime.up, log=lambda line: None, checks=[]).exception(10)
        assert (before is None) == (first_time == "finished")
        terminal()
        monkeypatch.setattr(runtime, "WAITING_AT_MOST", 0)
        said: list[str] = []
        with pytest.raises(runtime.SetupFailed) as caught:
            worker.submit(runtime.up, log=said.append, checks=[]).result(10)
        assert said == [WAITING] and str(caught.value) == TOO_LONG
    finally:
        worker.shutdown(wait=False)


def test_a_terminal_that_died_while_setting_the_lab_up_holds_no_one_up(state, monkeypatch, terminal):
    did: list[str] = []
    said: list[str] = []
    _parts_of_up(monkeypatch, did)
    other = terminal()
    page, ended = _in_background("page", runtime.up, log=said.append, checks=[])
    _until(lambda: said)
    other.die()
    page.join(10)
    assert ended == {"finished": True}
    assert said.count(WAITING) == 1 and did == _by("page")
    said.clear()                                    # what it left behind makes no one wait
    runtime.up(log=said.append, checks=[])
    assert WAITING not in said


class _Clock:
    """The time the wait reads: each pause between looks moves it on, at once."""

    def __init__(self) -> None:
        self.started = self.now = 5000.0

    def monotonic(self) -> float:
        return self.now

    def sleep(self, seconds: float) -> None:
        assert seconds > 0, "a pause between looks"
        self.now += seconds
        assert self.waited < 16 * 60, "still waiting after 16 minutes"

    @property
    def waited(self) -> float:
        return self.now - self.started


def test_a_wait_of_more_than_15_minutes_ends_and_says_why(state, monkeypatch, terminal):
    did: list[str] = []
    said: list[str] = []
    _parts_of_up(monkeypatch, did)
    clock = _Clock()
    monkeypatch.setattr(runtime, "time", clock)
    terminal()                                      # at work, and it never finishes
    page, ended = _in_background("page", runtime.up, log=said.append, checks=[])
    page.join(10)
    assert isinstance(ended.get("raised"), runtime.SetupFailed), ended
    assert str(ended["raised"]) == TOO_LONG
    assert 15 * 60 <= clock.waited < 15 * 60 + 1
    assert said == [WAITING] and did == []


# -- one process, one call after another, or one inside another ---------------------------------

def test_one_process_takes_the_lab_down_and_sets_it_up_again_and_again(state, monkeypatch):
    """As the self-test does (`up`, then `down`), and as `python -m lab down` does on a machine the
    lab never ran on: there is no state folder yet, and it is made for the lock."""
    _parts_of_up(monkeypatch, [])
    _docker(monkeypatch)
    said: list[str] = []
    assert not state.exists()
    runtime.down(log=said.append)
    runtime.up(log=said.append, checks=[])
    runtime.up(log=said.append, checks=[])
    runtime.down(log=said.append)
    assert WAITING not in said and said.count(GONE) == 2
    assert _look(state) == "free"


def test_down_called_from_inside_up_goes_straight_in_and_up_keeps_the_lock(state, monkeypatch):
    monkeypatch.setattr(runtime, "WAITING_AT_MOST", 2)    # had it waited for itself, it would end here
    _docker(monkeypatch)
    said: list[str] = []
    looked: list[str] = []

    def during(part):
        if part == "_ensure_images":                  # up, calling something that calls down, twice
            runtime.down(log=said.append)
            looked.append(_look(state))
            runtime.down(log=said.append)

    _parts_of_up(monkeypatch, [], during)
    runtime.up(log=said.append, checks=[])
    assert WAITING not in said and said.count(GONE) == 2
    assert looked == ["held"], "up still holds the lock after the down inside it"
    assert _look(state) == "free"


def test_up_called_from_inside_down_goes_straight_in(state, monkeypatch):
    monkeypatch.setattr(runtime, "WAITING_AT_MOST", 2)
    _docker(monkeypatch)
    did: list[str] = []
    said: list[str] = []
    _parts_of_up(monkeypatch, did)
    monkeypatch.setattr(runtime, "remove_noshell_network", lambda: runtime.up(log=said.append, checks=[]))
    runtime.down(log=said.append)
    assert WAITING not in said and said[-1] == GONE
    assert did == _by(threading.current_thread().name)


# -- the lab's page shows the wait the way it shows every line of a step ---------------------

def _step(page, step_id: str):
    """A step of setup as the page shows it (None before setup has begun)."""
    return next((step for step in page.view.setup.steps if step.id == step_id), None)


async def _until_on_the_page(happened, seconds: float = 10.0) -> None:
    deadline = time.monotonic() + seconds
    while not happened():
        assert time.monotonic() < deadline, f"not within {seconds} seconds"
        await asyncio.sleep(0.01)


@pytest.mark.anyio
async def test_the_page_shows_the_wait_under_the_step_it_is_on(state, monkeypatch, terminal):
    from standin import Page, StandIn

    real_up = runtime.up
    lab = StandIn().install(monkeypatch)
    monkeypatch.setattr(runtime, "up", real_up)            # the real `up`, with its work stood in for

    def made(part):
        if part == "start_world":                           # what the real work would have made
            lab.gateway, lab.world, lab.agent_image = "connected", True, "m6lab-agent:abc"

    _parts_of_up(monkeypatch, [], made)
    other = terminal()
    page = Page()
    try:
        setting_up = asyncio.ensure_future(page.engine.setup())
        await _until_on_the_page(lambda: WAITING in getattr(_step(page, "preflight"), "lines", []))
        assert _step(page, "preflight").status == "running"
        other.finish()
        await asyncio.wait_for(setting_up, 10)
        assert page.view.setup.status == "ready", page.view.setup.error
        assert _step(page, "preflight").lines.count(WAITING) == 1
    finally:
        other.close()
        await page.engine.stop()
