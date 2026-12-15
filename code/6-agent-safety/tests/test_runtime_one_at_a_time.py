"""One setup at a time on a machine: `up` and `down` hold one lock across every lab page, terminal
and thread, and whoever finds it held says so once, then waits its turn.

The lock is the real one (flock, on a file in a state folder of the test's own), and the other
terminal is a real process of its own. Docker, OpenShell and the work of each step are stood in for.
The real lab may be up on this machine while these run, so no call of `up` or `down` that a test
starts may outlive the test: see Guard.
"""

import asyncio
import contextlib
import os
import select
import subprocess
import sys
import threading
import time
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


class Over(Exception):
    """The test is over."""


class Call:
    """A call of `up` or `down` (or of something that makes them) in a thread of its own. What it
    raised is kept, not lost."""

    def __init__(self, name: str, work, kwargs: dict) -> None:
        self.ended: dict = {}
        self.thread = threading.Thread(target=self._run, args=(work, kwargs), name=name, daemon=True)

    def _run(self, work, kwargs: dict) -> None:
        try:
            work(**kwargs)
            self.ended["finished"] = True
        except BaseException as problem:            # the test says what it was
            self.ended["raised"] = problem

    def join(self, seconds: float = 10.0) -> dict:
        self.thread.join(seconds)
        return self.ended


class Guard:
    """Keeps every call a test starts in a thread inside that test.

    When a test ends, its stand-ins for Docker, OpenShell and the state folder are put back, and
    behind them is the real lab on this machine. A call that went on into `up` or `down` after that
    would set up, or take down, the real lab. So before then, whoever still waits for the lock stops
    waiting (its next pause raises Over, and it never goes on into `up` or `down`), a part that is
    held up gives way, and every thread is joined. The guard is also the clock the lock's wait reads.
    """

    def __init__(self) -> None:
        self.over = threading.Event()
        self.calls: list[Call] = []

    def monotonic(self) -> float:
        return time.monotonic()

    def sleep(self, seconds: float) -> None:
        if self.over.wait(seconds):
            raise Over()

    def start(self, name: str, work, **kwargs) -> Call:
        call = Call(name, work, kwargs)
        self.calls.append(call)
        call.thread.start()
        return call

    def until(self, event: threading.Event, seconds: float = 10.0) -> None:
        """Hold a part up until `event`; it gives way when the test is over."""
        deadline = time.monotonic() + seconds
        while not event.wait(0.01):
            if self.over.is_set():
                raise Over()
            assert time.monotonic() < deadline, f"not within {seconds} seconds"

    def end(self) -> None:
        self.over.set()
        for call in self.calls:
            call.thread.join(10)
        alive = [call.thread.name for call in self.calls if call.thread.is_alive()]
        if alive:
            # It could still go on into `up` or `down` once the real lab is behind the stand-ins.
            # Nothing else stops it in time; stop this whole test run instead.
            sys.stderr.write(f"\n{__name__}: a call outlived its test ({', '.join(alive)}); stopping the "
                             "tests now, before it could reach the real lab.\n")
            sys.stderr.flush()
            os._exit(70)


@pytest.fixture(autouse=True)
def guard(monkeypatch):
    """Set up before, and ended after, every other fixture of the test except monkeypatch: so every
    thread is joined while the stand-ins are still in place."""
    keeper = Guard()
    monkeypatch.setattr(runtime, "time", keeper)
    monkeypatch.setattr(runtime, "LOOK_AGAIN_EVERY", 0.01)     # a test waits only as long as it must
    yield keeper
    keeper.end()


@pytest.fixture
def state(tmp_path, monkeypatch):
    """A state folder of the test's own, not made yet: as on a machine the lab has never run on."""
    monkeypatch.setattr(settings, "STATE_DIR", tmp_path / "state")
    monkeypatch.setenv("PATH", "/usr/bin:/bin")       # no openshell command of the real lab's
    return tmp_path / "state"


@pytest.fixture
def terminal(state, guard):
    started: list[Terminal] = []

    def start() -> Terminal:
        started.append(Terminal(state))
        return started[-1]

    yield start
    # Whoever still waits for the lock stops before the lock is free, so it cannot take the lock and go
    # on into `up` or `down`, even if the guard did not start it (an engine's worker thread, say).
    guard.over.set()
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


def _until(happened, seconds: float = 10.0) -> None:
    deadline = time.monotonic() + seconds
    while not happened():
        assert time.monotonic() < deadline, f"not within {seconds} seconds"
        time.sleep(0.01)


# -- two at once: the second waits its turn, says so once, then runs as usual -----------------

def test_a_second_setup_waits_for_the_first_and_says_so_once(state, monkeypatch, guard):
    did: list[str] = []
    at_work, done = threading.Event(), threading.Event()

    def during(part):
        if threading.current_thread().name == "first" and part == "_ensure_images":
            at_work.set()
            guard.until(done)

    _parts_of_up(monkeypatch, did, during)
    said: dict[str, list[str]] = {"first": [], "second": []}
    first = guard.start("first", runtime.up, log=said["first"].append, checks=[])
    assert at_work.wait(10)
    second = guard.start("second", runtime.up, log=said["second"].append, checks=[])
    _until(lambda: said["second"])
    time.sleep(0.3)                                 # it goes on waiting, and says nothing more
    assert said["second"] == [WAITING]
    assert did == _by("first")[:2], "the second does nothing while the first is at work"
    done.set()
    assert first.join() == {"finished": True} and second.join() == {"finished": True}
    assert WAITING not in said["first"] and said["second"].count(WAITING) == 1
    assert did == _by("first") + _by("second"), "one after the other, never in between"


def test_a_page_waits_for_a_terminal_that_is_setting_the_lab_up_then_goes_on(state, monkeypatch, terminal,
                                                                             guard):
    did: list[str] = []
    said: list[str] = []
    _parts_of_up(monkeypatch, did)
    other = terminal()
    page = guard.start("page", runtime.up, log=said.append, checks=[])
    _until(lambda: said)
    time.sleep(0.3)
    assert said == [WAITING] and did == []
    other.finish()
    assert page.join() == {"finished": True}
    assert said.count(WAITING) == 1 and did == _by("page")


def test_taking_the_lab_down_waits_its_turn_too(state, monkeypatch, terminal, guard):
    ran = _docker(monkeypatch)
    said: list[str] = []
    other = terminal()
    page = guard.start("page", runtime.down, log=said.append)
    _until(lambda: said)
    time.sleep(0.3)
    assert said == [WAITING] and ran == [], "not one command while the other is at work"
    other.finish()
    assert page.join() == {"finished": True}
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
def test_the_thread_that_held_the_lock_waits_its_turn_next_time(state, monkeypatch, terminal, guard,
                                                                first_time):
    """The page sets the lab up from a worker thread, and uses the same thread for the next setup."""
    _parts_of_up(monkeypatch, [])
    if first_time == "failed":
        monkeypatch.setattr(runtime, "ensure_cli", _no_cli)
    before: list[str] = []
    said: list[str] = []
    between, again = threading.Event(), threading.Event()

    def worker():
        try:
            runtime.up(log=lambda line: None, checks=[])
            before.append("finished")
        except runtime.SetupFailed:
            before.append("failed")
        between.set()
        guard.until(again)
        runtime.up(log=said.append, checks=[])

    page = guard.start("page", worker)
    assert between.wait(10) and before == [first_time]
    terminal()
    monkeypatch.setattr(runtime, "WAITING_AT_MOST", 0)
    again.set()
    ended = page.join()
    assert isinstance(ended.get("raised"), runtime.SetupFailed), ended
    assert str(ended["raised"]) == TOO_LONG and said == [WAITING]


def test_a_terminal_that_died_while_setting_the_lab_up_holds_no_one_up(state, monkeypatch, terminal, guard):
    did: list[str] = []
    said: list[str] = []
    _parts_of_up(monkeypatch, did)
    other = terminal()
    page = guard.start("page", runtime.up, log=said.append, checks=[])
    _until(lambda: said)
    other.die()
    assert page.join() == {"finished": True}
    assert said.count(WAITING) == 1 and did == _by("page")
    said.clear()                                    # what it left behind makes no one wait
    runtime.up(log=said.append, checks=[])
    assert WAITING not in said


class _Clock:
    """The time the wait reads: each pause between looks moves it on, at once."""

    def __init__(self, guard: Guard) -> None:
        self.guard = guard
        self.started = self.now = 5000.0

    def monotonic(self) -> float:
        return self.now

    def sleep(self, seconds: float) -> None:
        assert seconds > 0, "a pause between looks"
        if self.guard.over.is_set():
            raise Over()
        self.now += seconds
        assert self.waited < 16 * 60, "still waiting after 16 minutes"

    @property
    def waited(self) -> float:
        return self.now - self.started


def test_a_wait_of_more_than_15_minutes_ends_and_says_why(state, monkeypatch, terminal, guard):
    did: list[str] = []
    said: list[str] = []
    _parts_of_up(monkeypatch, did)
    clock = _Clock(guard)
    monkeypatch.setattr(runtime, "time", clock)
    terminal()                                      # at work, and it never finishes
    ended = guard.start("page", runtime.up, log=said.append, checks=[]).join()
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
async def test_the_page_shows_the_wait_under_the_step_it_is_on(state, monkeypatch, terminal, guard):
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
    setting_up = asyncio.ensure_future(page.engine.setup())
    try:
        await _until_on_the_page(lambda: WAITING in getattr(_step(page, "preflight"), "lines", []))
        assert _step(page, "preflight").status == "running"
        other.finish()
        await asyncio.wait_for(asyncio.shield(setting_up), 10)
        assert page.view.setup.status == "ready", page.view.setup.error
        assert _step(page, "preflight").lines.count(WAITING) == 1
    finally:
        # The page's own worker thread runs `up`: it must be done before this test is.
        guard.over.set()
        with contextlib.suppress(Exception):
            await asyncio.wait_for(setting_up, 10)
        other.close()
        await page.engine.stop()
