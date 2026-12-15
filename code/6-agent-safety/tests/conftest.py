"""Make the module directory importable, so tests can `import lab`, and keep every test away from
the real lab on this machine.

A lab may be up here while the tests run, and a test that forgets one of its stand-ins must fail,
not reach it (task 24A review M1, task 24B review B-M2). So, by default, for every test and for
anything a test leaves running:
- The lab's state folder and the openshell command's settings are folders of the tests' own.
  `M6LAB_STATE_DIR` and `XDG_CONFIG_HOME` point at a temporary folder before `lab.settings` is first
  imported, and each test gets fresh ones.
- The machine's own docker, openshell and curl are refused, in this process and in the processes it
  starts. In this process every program starts through subprocess.Popen, which asks first. The
  processes it starts find stand-ins that refuse first on their PATH.
- A refused command fails its test, and names the command, even when the code under test caught the
  refusal.
- A test's own stand-in for one of them, a program in its temporary folder, runs as before.

A test that must run one of them for real, and only to read, names the commands it may run:
`@pytest.mark.real_commands("docker version", "docker ps")`.
"""

import inspect
import os
import shlex
import shutil
import subprocess
import sys
import tempfile
import threading
from pathlib import Path

MODULE_DIR = Path(__file__).resolve().parents[1]
if str(MODULE_DIR) not in sys.path:
    sys.path.insert(0, str(MODULE_DIR))

import pytest  # noqa: E402

REFUSED = frozenset({"docker", "openshell", "curl"})

# This run's own folder. It is left in place, so a process a test left running still finds the
# stand-ins that refuse.
_HERE = Path(tempfile.mkdtemp(prefix="m6lab-tests-"))
_REFUSING = _HERE / "refusing"              # a stand-in for each of the three, first on every PATH
_ASKED = _HERE / "refused.log"              # what the processes the tests started asked them for
_REFUSING.mkdir()
_ASKED.touch()
for _name in sorted(REFUSED):
    (_REFUSING / _name).write_text(f"""#!/bin/sh
# In the Module 6 tests the machine's own {_name} is not run (tests/conftest.py).
shown={_name}; n=0
for word in "$@"; do
    n=$((n + 1)); if [ $n -gt 4 ]; then shown="$shown ..."; break; fi
    case $word in *=*) word="${{word%%=*}}=..." ;; esac
    shown="$shown $word"
done
echo "$shown" >> '{_ASKED}'
echo "tests/conftest.py refused the machine's own {_name} in a test: $shown" >&2
exit 126
""")
    (_REFUSING / _name).chmod(0o755)

os.environ["M6LAB_STATE_DIR"] = str(_HERE / "state")
os.environ["XDG_CONFIG_HOME"] = str(_HERE / "settings")
os.environ["PATH"] = f"{_REFUSING}{os.pathsep}{os.environ.get('PATH', os.defpath)}"

from lab import settings  # noqa: E402

if settings.STATE_DIR != _HERE / "state":
    raise RuntimeError(f"lab.settings was imported before tests/conftest.py could point it at a folder of the "
                       f"tests' own (its STATE_DIR is {settings.STATE_DIR}), so no test was run.")


class RealCommandRefused(AssertionError):
    """A test asked for the machine's own docker, openshell or curl."""


def _words(args, shell: bool) -> list[str]:
    if isinstance(args, (str, bytes, os.PathLike)):
        text = os.fsdecode(args)
        if not shell:
            return [text]
        try:
            return shlex.split(text)
        except ValueError:
            return text.split()
    return [os.fsdecode(word) if isinstance(word, (bytes, os.PathLike)) else str(word) for word in args]


def _search_path(env) -> str:
    if env is None:
        return os.environ.get("PATH", os.defpath)
    for name in ("PATH", b"PATH"):
        if name in env:
            return os.fsdecode(env[name])
    return os.defpath


def _where(word: str, env, cwd) -> str | None:
    """The program `word` starts, as subprocess finds it, or None when there is none."""
    if os.sep in word:
        path = os.path.join(os.fsdecode(cwd) if cwd else os.getcwd(), word)
        return os.path.realpath(path) if os.path.isfile(path) else None
    found = shutil.which(word, path=_search_path(env))
    return os.path.realpath(found) if found else None


def _within(path: str, folder: str) -> bool:
    return path == folder or path.startswith(folder.rstrip(os.sep) + os.sep)


def _shown(command: list[str]) -> str:
    """The command as a refusal names it: its first words, and no value of any setting."""
    words = [word.split("=", 1)[0] + "=..." if "=" in word else word for word in command[:5]]
    shown = shlex.join(words) + (" ..." if len(command) > 5 else "")
    masking = sys.modules.get("lab.shell")
    return masking.mask(shown) if masking else shown


class _Commands:
    """Which of the machine's docker, openshell and curl may run now: during a test, the commands
    its real_commands mark names; at any other time, none. Every program this process starts, in
    whatever thread, is checked here first."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._named: tuple[tuple[str, ...], ...] = ()
        self._own: str | None = None        # pytest's temporary folder, where a test's stand-ins are
        self._refused: list[str] = []

    def begin(self, named: tuple[tuple[str, ...], ...], own: str) -> None:
        with self._lock:
            self._named, self._own = named, own

    def end(self) -> list[str]:
        """End a test's turn. Returns what was refused since the last call."""
        with self._lock:
            refused, self._refused, self._named = self._refused, [], ()
        return refused

    def check(self, args, called: dict) -> None:
        shell = bool(called.get("shell"))
        words = _words(args, shell)
        if shell:
            started = [(at, word) for at, word in enumerate(words) if os.path.basename(word) in REFUSED]
        else:
            started = [(0, os.fsdecode(called.get("executable") or words[0]))] if words else []
        for at, word in started:
            where = _where(word, called.get("env"), called.get("cwd"))
            if where is None or REFUSED.isdisjoint({os.path.basename(word), os.path.basename(where)}):
                continue                        # nothing there to start, or not one of the three
            name = os.path.basename(word) if os.path.basename(word) in REFUSED else os.path.basename(where)
            command = [name, *words[at + 1:]]
            refusing = _within(where, str(_REFUSING))
            with self._lock:
                if not refusing and self._own and _within(where, self._own):
                    continue                    # the test's own stand-in
                if not refusing and any(tuple(command[:len(named)]) == named for named in self._named):
                    continue                    # it only reads, and the test named it
                shown = _shown(command)
                self._refused.append(shown)
            raise RealCommandRefused(
                f"A test asked for the machine's own `{shown}`. The tests never run docker, openshell or "
                "curl for real (tests/conftest.py): stand in for it, or, if the test only reads, mark the "
                f"test with @pytest.mark.real_commands(\"{' '.join(command[:2])}\").")


_COMMANDS = _Commands()
_Popen = subprocess.Popen
_SIGNATURE = inspect.signature(_Popen.__init__)


class _CheckedPopen(_Popen):
    """subprocess.Popen, through which subprocess.run, asyncio's subprocesses and the lab's own run
    and stream start every program. It asks _COMMANDS first."""

    def __init__(self, *args, **kwargs):
        try:
            called = _SIGNATURE.bind(self, *args, **kwargs).arguments
        except TypeError:
            called = None                       # Popen itself says what is wrong with the call
        if called is not None and "args" in called:
            _COMMANDS.check(called["args"], called)
        super().__init__(*args, **kwargs)


subprocess.Popen = _CheckedPopen                # left in place after the tests, for anything still running


def pytest_configure(config):
    config.addinivalue_line(
        "markers",
        "real_commands(*commands): this test may run these commands of the machine's own docker, openshell "
        "or curl, each named by its first words (\"docker version\"). Only for commands that read.")


@pytest.fixture
def anyio_backend():
    """The server's async tests run on asyncio (through anyio's pytest plugin, which is installed
    with the workshop's own packages): mark one with `pytest.mark.anyio`."""
    return "asyncio"


@pytest.fixture(autouse=True)
def _own_openshell_settings(tmp_path_factory, monkeypatch):
    """Give every test a settings folder of its own for the openshell command.

    Taking the lab down, and registering its gateway again, removes what the command knows of
    the lab's gateway from that folder (lab.runtime.down, lab.runtime._register). Without this
    a test of either removes the real one, and a lab that is up loses its way to its gateway.
    """
    monkeypatch.setenv("XDG_CONFIG_HOME", str(tmp_path_factory.mktemp("openshell-settings")))


@pytest.fixture(autouse=True)
def _safe_by_default(request, tmp_path_factory, monkeypatch):
    """A state folder of the test's own, and none of the machine's docker, openshell or curl unless
    the test's real_commands mark names the command."""
    left = _COMMANDS.end()
    if left:
        pytest.fail(f"Something an earlier test left running asked for the machine's own {'; '.join(left)}, "
                    "and was refused.", pytrace=False)
    state = tmp_path_factory.mktemp("lab") / "state"
    monkeypatch.setattr(settings, "STATE_DIR", state)
    monkeypatch.setenv("M6LAB_STATE_DIR", str(state))
    mark = request.node.get_closest_marker("real_commands")
    if mark:
        # The processes it starts find the machine's programs. This one still runs only the commands named.
        monkeypatch.setenv("PATH", os.pathsep.join(
            folder for folder in os.environ["PATH"].split(os.pathsep) if folder != str(_REFUSING)))
    _COMMANDS.begin(tuple(tuple(command.split()) for command in (mark.args if mark else ())),
                    os.path.realpath(tmp_path_factory.getbasetemp()))
    asked_before = _ASKED.stat().st_size
    yield
    refused = _COMMANDS.end()
    with _ASKED.open() as asked:
        asked.seek(asked_before)
        refused += [f"{line.strip()} (in a process the test started)" for line in asked if line.strip()]
    if refused:
        pytest.fail(f"This test asked for the machine's own {'; '.join(refused)}, and was refused. The tests "
                    "never run docker, openshell or curl for real (tests/conftest.py): stand in for the "
                    "command, or, if the test only reads, mark it with @pytest.mark.real_commands.",
                    pytrace=False)
