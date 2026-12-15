"""Run a command, keep a record of it, and never let a key show.

Every `openshell` and `docker` command the lab runs goes through `run` or `stream`.
The record (`ledger`) is what the lab shows as "the real thing behind it".
"""

from __future__ import annotations

import errno
import io
import logging
import os
import shlex
import subprocess
import threading
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Callable, Mapping, Sequence

from dotenv import dotenv_values

from . import settings

MASK = "••••"
_MIN_SECRET_LENGTH = 8          # shorter values ("true", "1") are settings, not keys
_DOCKER_SOCKET = Path("/var/host-run/docker.sock")   # where the Workbench container sees Docker

_lock = threading.Lock()
_ledger: list["Ran"] = []
_listeners: list[Callable[["Ran"], None]] = []
_secrets: set[str] = set()


@dataclass(frozen=True)
class Ran:
    """One command the lab ran, with what came back. Output is already masked."""

    argv: tuple[str, ...]
    code: int
    out: str
    err: str
    seconds: float
    at: float
    background: bool = False    # started with `stream`; still running when recorded

    @property
    def ok(self) -> bool:
        return self.code == 0

    def shown(self) -> str:
        """The command as a person would type it, with keys masked."""
        return mask(shlex.join(self.argv))


class CommandFailed(RuntimeError):
    def __init__(self, ran: Ran):
        self.ran = ran
        detail = (ran.err or ran.out).strip()
        super().__init__(f"`{ran.shown()}` exited {ran.code}: {detail}")


def register_secret(value: str | None) -> None:
    """Remember a value that must never be shown."""
    if value and len(value) >= _MIN_SECRET_LENGTH:
        with _lock:
            _secrets.add(value)


def mask(text: str) -> str:
    with _lock:
        secrets = sorted(_secrets, key=len, reverse=True)
    for secret in secrets:
        text = text.replace(secret, MASK)
    return text


def base_env() -> dict[str, str]:
    """The environment every command gets: this one, plus keys from secrets.env.

    `OPENSHELL_GATEWAY` points the openshell command at the lab's own gateway, so a
    command from the learner's file runs exactly as written and still lands there.
    """
    env = dict(os.environ)
    if settings.SECRETS_FILE.is_file():
        for name, value in dotenv_values(settings.SECRETS_FILE).items():
            if value:
                env.setdefault(name, value)
    for name, value in env.items():
        if name.endswith(("_KEY", "_TOKEN", "_SECRET", "_PASSWORD")):
            register_secret(value)
    if "DOCKER_HOST" not in env and _DOCKER_SOCKET.exists():
        env["DOCKER_HOST"] = f"unix://{_DOCKER_SOCKET}"
    env["PATH"] = f"{settings.STATE_DIR / 'bin'}:{env.get('PATH', '')}"   # the lab's pinned openshell first
    env["OPENSHELL_GATEWAY"] = settings.GATEWAY
    env["OPENSHELL_TELEMETRY_ENABLED"] = "false"
    env["OPENSHELL_COLOR"] = "never"                # plain text: output is shown and parsed
    return env


def _record(ran: Ran) -> None:
    with _lock:
        _ledger.append(ran)
        listeners = list(_listeners)
    for listener in listeners:
        try:
            listener(ran)
        except Exception:               # a listener's mistake must not undo a command that ran
            logging.getLogger(__name__).exception("A listener for the lab's commands failed")


def run(
    argv: Sequence[str],
    *,
    timeout: float = 120.0,
    env: Mapping[str, str] | None = None,
    cwd: str | os.PathLike | None = None,
    check: bool = False,
    record: bool = True,
) -> Ran:
    """Run a command to the end. Standard input is always closed."""
    argv = tuple(str(part) for part in argv)
    full_env = base_env()
    full_env.update(env or {})
    at = time.time()
    started = time.monotonic()
    try:
        done = subprocess.run(
            argv, stdin=subprocess.DEVNULL, capture_output=True, text=True,
            errors="replace", timeout=timeout, env=full_env, cwd=cwd,
        )
        code, out, err = done.returncode, done.stdout, done.stderr
    except subprocess.TimeoutExpired as expired:
        out = expired.stdout if isinstance(expired.stdout, str) else (expired.stdout or b"").decode(errors="replace")
        code, err = 124, f"timed out after {timeout:g} seconds"
    except OSError as problem:          # missing, not allowed to run, or not a program for this machine
        code, err = _not_started(argv[0], problem)
        out = ""
    ran = Ran(argv, code, mask(out), mask(err), time.monotonic() - started, at)
    if record:
        _record(ran)
    if check and not ran.ok:
        raise CommandFailed(ran)
    return ran


def _not_started(program: str, problem: OSError) -> tuple[int, str]:
    """The exit code a shell gives, and the lab's words, for a program that could not be started."""
    if isinstance(problem, FileNotFoundError):
        return 127, f"command not found: {program}"
    if problem.errno == errno.ENOEXEC:
        return 126, (f"cannot run {program}: it is not a program this machine can run "
                     "(one made for another kind of processor?)")
    return 126, f"cannot run {program}: {problem.strerror or problem}"


class NotStarted:
    """What `stream` hands back for a command that could not be started. It is a process that has
    already ended, as one that fails at once would have, and its one line of output is the lab's
    words for why."""

    def __init__(self, argv: Sequence[str], code: int, said: str, quiet: bool):
        self.args, self.pid, self.returncode = list(argv), None, code
        self.stdin = self.stderr = None
        self.stdout = None if quiet else io.StringIO(said + "\n")

    def poll(self) -> int:
        return self.returncode

    def wait(self, timeout: float | None = None) -> int:
        return self.returncode

    def terminate(self) -> None:
        """Nothing is running."""

    def kill(self) -> None:
        """Nothing is running."""


def stream(argv: Sequence[str], *, env: Mapping[str, str] | None = None,
           quiet: bool = False) -> subprocess.Popen | NotStarted:
    """Start a long-running command and hand back the process; read its lines from `stdout`.

    Error output is folded into `stdout`. The command is recorded once, when it starts.
    A caller that will not read the output passes `quiet=True`: output written to a pipe that
    nobody reads fills the pipe, and then the command stops where it stands.
    A command that cannot be started is recorded as ended, and handed back as NotStarted.
    """
    argv = tuple(str(part) for part in argv)
    full_env = base_env()
    full_env.update(env or {})
    try:
        proc = subprocess.Popen(
            argv, stdin=subprocess.DEVNULL,
            stdout=subprocess.DEVNULL if quiet else subprocess.PIPE,
            stderr=subprocess.DEVNULL if quiet else subprocess.STDOUT,
            text=True, errors="replace", bufsize=1, env=full_env,
        )
    except OSError as problem:          # missing, not allowed to run, or not a program for this machine
        code, said = _not_started(argv[0], problem)
        said = mask(said)
        _record(Ran(argv, code, "", said, 0.0, time.time()))
        return NotStarted(argv, code, said, quiet)
    _record(Ran(argv, 0, "", "", 0.0, time.time(), background=True))
    return proc


def ledger() -> list[Ran]:
    """Every command recorded so far, oldest first."""
    with _lock:
        return list(_ledger)


def on_run(callback: Callable[[Ran], None]) -> None:
    """Call `callback` with each command as it is recorded."""
    with _lock:
        _listeners.append(callback)


def off_run(callback: Callable[[Ran], None]) -> None:
    """Stop calling `callback`. One that is not listening is left alone."""
    with _lock:
        if callback in _listeners:
            _listeners.remove(callback)
