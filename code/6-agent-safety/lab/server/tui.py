"""The real `openshell term`, read only, for the page's technical view.

The server runs one `openshell term` for every viewer, on the lab's own gateway, in a tmux
session of its own. tmux keeps the terminal's whole screen, so a viewer that comes in late, or
comes back, gets all of it at once, and the server can read the screen as text before it presses
a key of its own. A viewer gets the screen from GET /api/tui/screen, an event stream of whole
screens with their colors as ANSI escape codes, as `tmux capture-pane -e` writes them
(client/src/technical/tui/tui.js draws them), and presses keys with POST /api/tui/key, which
takes only the navigation keys of KEYS: none of them creates, deletes, approves, edits, types
or quits anything, wherever in the terminal it is pressed.

The one key that opens things, Enter, only the server presses, to take the terminal to the
lab's sandbox (TuiHost.take_to): on POST /api/tui/home, and when the lab's sandbox changes. It
presses it only once the screen shows the dashboard's list of sandboxes, with the focus on it
and the lab's sandbox selected, so it never lands on a gateway, a provider or a setting.

The terminal starts with its first viewer, starts again when it exits, and stops with the
server. Where tmux is not installed it is not available, and the routes say so (409): nothing
stands in for its screen.

Ported from the teaching demo this lab's page comes from (client/VENDORED.md), where it ran
against OpenShell 0.0.116; the screens it reads here are 0.1.12's (tests/fixtures/tui).
"""

import asyncio
import contextlib
import json
import logging
import re
import shlex
import shutil
import subprocess
import time
from collections.abc import AsyncIterator, Callable
from dataclasses import dataclass
from typing import Any, Literal

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from .. import shell
from .bus import SSE_CONNECTED, SSE_KEEPALIVE, SSE_RETRY

_log = logging.getLogger(__name__)

# The terminal's size, in characters, which every viewer shares, as measured with each screen
# the server reaches (tests/fixtures/tui). 116 columns hold the whole title bar, the gateway,
# the workspace and the sandbox's name with it (` >_ OpenShell v0.1.12 | Current Gateway: m6lab
# [user] (Healthy) | Workspace: default | Sandbox: my-agent`), which 80 cut short. 42 rows keep
# a sandbox's details whole and leave the policy, logs and rules 29 lines. The page's dock
# draws it small, and its large view at 13 px with 16 px rows.
COLS = 116
ROWS = 42
# Seconds between two looks at the screen while someone watches it.
LOOK_EVERY_S = 0.25
# Seconds after a key before the screen is looked at, and between two keys: the terminal reads
# its input every 50 ms, and two keys in one read can merge (Esc and a letter read as Alt and
# the letter).
KEY_GAP_S = 0.12
# Seconds the server waits for the screen to show what a key of its own leads to.
SHOWS_WITHIN_S = 3.0
# Seconds between two tries to take the terminal to a sandbox that its list does not show yet:
# the terminal lists the sandboxes again every 2 s.
TRY_AGAIN_S = 1.0
# Seconds before a terminal that exited starts again: longer each time it exits soon after its
# start, so that a gateway that is down is not asked every second.
RESTART_AFTER_S = (2.0, 5.0, 15.0, 30.0)
# Seconds a terminal runs for before its exit counts as a first one again.
RAN_WELL_S = 60.0
# Seconds a tmux command may take.
TMUX_TIMEOUT_S = 5.0
# Seconds an event stream may stay quiet before it sends a comment, which keeps it open.
KEEPALIVE_S = 15.0
# The tmux session that holds the terminal, on a socket of this server's own (TuiHost.socket),
# and the options of its tmux server: the pane stays when the terminal exits, so that its last
# words show until it starts again, and no status line, so that the pane is the whole window,
# both set before the session starts; then the window keeps its size whoever attaches to it,
# set once the session is there (tmux 3.4's server exits when window-size is set before it has
# a session).
SESSION = "tui"
_TMUX_OPTIONS = (("remain-on-exit", "on"), ("status", "off"))
_TMUX_SESSION_OPTIONS = (("window-size", "manual"),)

# The keys a viewer may press, by the names the browser sends, each as `tmux send-keys` takes it.
# None of them creates, deletes, approves, edits, types or quits anything, wherever it is
# pressed, and none opens a place where another of them would (read from OpenShell 0.0.116's
# crates/openshell-tui/src/app.rs for the demo, and walked on 0.1.12's real terminal for this
# lab): Up and Down move in a list or scroll, past a dashboard panel's end to the next panel;
# Tab and Shift-Tab change the dashboard's panel; Esc goes back (from the logs or the rules to the
# policy, from a sandbox to the dashboard, from the sandbox list to the providers); p, r and l show
# a sandbox's policy, rules and logs (in the providers panel, l shows the global settings, which
# only Enter or d would change); g and G go to the top and the bottom, and f follows the logs.
#
# Left out, with what they do there: Enter (a gateway switch; a provider's detail; a global or a
# sandbox setting's editor, whose next Enters set it), q and Ctrl-C (quit), c (create), d
# (delete), u (update), a, x and A (approve, reject or revoke, approve all), s (in a sandbox, a
# shell inside it), w (another workspace), : (a command line), h, Left and Right (in a sandbox,
# its settings, which Enter edits), y and Y (copy), v (select), and any text.
KEYS: dict[str, tuple[str, ...]] = {
    "up": ("Up",),
    "down": ("Down",),
    "pageup": ("PPage",),
    "pagedown": ("NPage",),
    "tab": ("Tab",),
    "shift-tab": ("BTab",),
    "esc": ("Escape",),
    "policy": ("-l", "p"),
    "rules": ("-l", "r"),
    "logs": ("-l", "l"),
    "top": ("-l", "g"),
    "bottom": ("-l", "G"),
    "follow": ("-l", "f"),
}
# The keys the server presses itself, in TuiHost.take_to: the viewer's, and Enter.
_OWN_KEYS: dict[str, tuple[str, ...]] = {**KEYS, "enter": ("Enter",)}

NO_TMUX = (
    "The terminal view needs tmux, which this container does not have yet. Rebuild the project's "
    "container to get it; everything else in the lab works without it."
)
NO_OPENSHELL = (
    "The terminal view needs the openshell command, which the lab installs when it is set up. "
    "Set the lab up first."
)
STOPPED = "The terminal view is not available: the lab's server is stopping."
# The command in the terminal's pane. The lab's gateway is named in its environment
# (OPENSHELL_GATEWAY), as for every command the lab runs.
COMMAND = ("openshell", "term", "--theme", "dark")

# The variables of the lab's environment (lab.shell.base_env) that tmux and the terminal get,
# besides OpenShell's own (OPENSHELL_*): where to find the lab's own openshell, where the
# command keeps its gateways and their certificates, the user and the locale. The rest stays
# out, the keys of secrets.env among it: the terminal needs none of them. (The lab's
# OPENSHELL_COLOR=never, set for the output it reads, leaves the terminal its colors.)
_KEPT = (
    "PATH",
    "HOME",
    "USER",
    "LOGNAME",
    "LANG",
    "LC_ALL",
    "LC_CTYPE",
    "XDG_CONFIG_HOME",
    "XDG_RUNTIME_DIR",
    "TMUX_TMPDIR",
)


class TuiUnavailable(Exception):
    """The terminal does not run here. The message says why, in plain words."""


class TuiError(Exception):
    """tmux or the terminal did not do what was asked. The message says what, on one line."""


class NotListed(TuiError):
    """The dashboard does not list the sandbox the terminal was to be taken to, not yet."""


# The screen, as the server reads it.

# A control sequence, and an operating system command, of the escape codes in a captured line.
_CSI = re.compile(r"\x1b\[[0-?]*[ -/]*[@-~]")
_OSC = re.compile(r"\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)")
# The title of a sandbox's screen, which names it.
_SANDBOX_TITLE = re.compile(r"^┌ Sandbox: (\S+) ")
# A sandbox's name, a DNS label, as the list shows it. The list's header, NAME, is none.
_NAME = re.compile(r"[a-z0-9](?:[-a-z0-9]*[a-z0-9])?")

View = Literal["splash", "dashboard", "sandbox", "other"]


@dataclass(frozen=True)
class Seen:
    """What the screen shows: the splash, the dashboard or a sandbox's screen (`view`), and where
    in it (`place`): on the dashboard, the panel with the focus (gateways, providers, settings, the
    providers panel's global settings, or sandboxes); on a sandbox's screen, which names it
    (`sandbox`), the pane (policy, settings, logs or rules). `rows` is the dashboard's list of
    sandboxes, each name with whether it is the selected one, which the list marks only while it
    has the focus."""

    view: View
    place: str | None = None
    sandbox: str | None = None
    rows: tuple[tuple[str, bool], ...] = ()

    @property
    def selected(self) -> str | None:
        """The name of the sandbox selected in the dashboard's list, if it marks one."""
        return next((name for name, chosen in self.rows if chosen), None)


def plain(line: str) -> str:
    """A captured line as text, without its escape codes."""
    return _CSI.sub("", _OSC.sub("", line))


def read_screen(lines: list[str]) -> Seen:
    """What the screen shows, from its lines as tmux captures them, escape codes and all.

    The terminal names its screens in their borders and its keys in the bar at the bottom, which
    says what each key does where the focus is (crates/openshell-tui/src/ui/mod.rs,
    draw_nav_bar): that is where the focus is read from. A screen of another kind, or one cut
    off, is `other`.
    """
    text = [plain(line) for line in lines]
    bar = "\n".join(text[-3:])
    if any("Shells Wide Shut." in line for line in text):
        return Seen("splash")
    for line in text:
        title = _SANDBOX_TITLE.match(line)
        if title is not None:
            return Seen("sandbox", place=_pane(text, bar), sandbox=title.group(1))
    starts = ("┌ Gateways ", "┌ Sandboxes ")
    if all(any(line.startswith(start) for line in text) for start in starts):
        return Seen("dashboard", place=_panel(bar), rows=_sandbox_rows(text))
    return Seen("other")


def _pane(text: list[str], bar: str) -> str | None:
    """The pane of a sandbox's screen: its logs, its rules, or its policy (or settings) tab."""
    if any(line.startswith("┌ Logs: ") for line in text):
        return "logs"
    if any(line.startswith("┌ Network Rules ") for line in text):
        return "rules"
    if any(line.startswith("┌ Policy | Settings ") for line in text):
        return "settings" if "[Enter] Edit" in bar else "policy"
    return None


def _panel(bar: str) -> str | None:
    """The dashboard's panel with the focus, from the keys its bar names."""
    if "[c] Create Sandbox" in bar:
        return "sandboxes"
    if "[h/l] Switch Tab" in bar:
        return "settings" if "[Enter] Edit" in bar else "providers"
    if "[Enter] Select" in bar:
        return "gateways"
    return None


def _sandbox_rows(text: list[str]) -> tuple[tuple[str, bool], ...]:
    """The dashboard's list of sandboxes, from its box: inside the border and its one space of
    padding, a row's name cell begins with the selection mark and a space, or two spaces."""
    rows: list[tuple[str, bool]] = []
    inside = False
    for line in text:
        if line.startswith("┌ Sandboxes "):
            inside = True
            continue
        if not inside:
            continue
        if line.startswith("└"):
            break
        cell = line[1:]
        if cell.startswith(" ▌ "):
            chosen = True
        elif cell.startswith("   "):
            chosen = False
        else:
            continue
        name = cell[3:].split(" ", 1)[0]
        if _NAME.fullmatch(name):
            rows.append((name, chosen))
    return tuple(rows)


# The terminal's host.


class TuiHost:
    """The one `openshell term` of this server, in tmux, and its viewers.

    `sandbox` gives the name of the lab's sandbox while there is one (being made, or ready),
    else None: the terminal is taken there. `run` runs a command as subprocess.run does, and
    `found` says whether a program can be run (by default: whether it is on the PATH the
    terminal gets, where the lab's own openshell comes first). `environ` is the environment to
    reduce for tmux (by default the lab's, lab.shell.base_env). `socket` names the tmux server's
    socket: a server that starts again finds what its last process left there.

    Call it from the event loop's thread only.
    """

    def __init__(
        self,
        sandbox: Callable[[], str | None],
        *,
        run: Callable[..., subprocess.CompletedProcess] = subprocess.run,
        found: Callable[[str], bool] | None = None,
        environ: dict[str, str] | None = None,
        socket: str = "m6lab-tui",
    ) -> None:
        self._sandbox = sandbox
        self._run = run
        self._found = found if found is not None else self._on_path
        self._environ = None if environ is None else dict(environ)
        self._reduced: dict[str, str] | None = None
        self.socket = socket
        self.command = list(COMMAND)
        # Held while keys go in, so that a viewer's key never lands in the middle of take_to.
        self._keys = asyncio.Lock()
        # Held while the terminal starts, starts again, or stops.
        self._life = asyncio.Lock()
        self.state: Literal["off", "starting", "running", "exited"] = "off"
        # What the viewers are told beside the screen: why the terminal is not running, why the
        # last look at it failed, or why it could not be taken to the lab's sandbox (_shown_note).
        self.note = ""
        self._failed: str | None = None
        self._lost = ""
        self.pid: int | None = None
        self._started = False
        self._started_at = 0.0
        self._quick_exits = 0
        self._restart_at: float | None = None
        self._closed = False
        # The lab's sandbox (or None for none) that the terminal was last taken to, and when to
        # try again to take it to one its list did not show. _NEVER until the first time.
        self._taken_to: str | None | object = _NEVER
        self._next_try = 0.0
        # The last screen, and the waiters for the next one.
        self._seq = 0
        self._frame: dict[str, Any] | None = None
        self._next: asyncio.Future[None] | None = None
        self.viewers = 0
        self._looker: asyncio.Task[None] | None = None
        self._look_now = asyncio.Event()

    # Whether the terminal can run here, and what the status route says.

    def unavailable(self) -> str | None:
        """Why the terminal cannot run here, in plain words, or None when it can."""
        if self._closed:
            return STOPPED
        if not self._found("tmux"):
            return NO_TMUX
        if not self._found(self.command[0]):
            return NO_OPENSHELL
        return None

    def _on_path(self, program: str) -> bool:
        return shutil.which(program, path=self._env().get("PATH")) is not None

    def status(self) -> dict[str, Any]:
        """What GET /api/tui answers: whether the terminal runs here and why not, how it is, its
        size, the keys a viewer may press, the command it runs, its process, its viewers, and
        the lab's sandbox it was last taken to."""
        reason = self.unavailable()
        return {
            "available": reason is None,
            "reason": None if reason is None else shell.mask(reason),
            "state": self.state,
            "note": self._shown_note(),
            "cols": COLS,
            "rows": ROWS,
            "keys": list(KEYS),
            "command": shlex.join(self.command),
            "pid": self.pid,
            "viewers": self.viewers,
            "sandbox": None if self._taken_to is _NEVER else self._taken_to,
        }

    # tmux.

    def _tmux(self, *args: str) -> list[str]:
        """The command line of `tmux <args>` on this server's socket. `-f /dev/null` keeps the
        user's tmux settings out of a server it starts, and `-u` keeps its output UTF-8."""
        return ["tmux", "-u", "-L", self.socket, "-f", "/dev/null", *args]

    def _env(self) -> dict[str, str]:
        """The environment of tmux, and so of the terminal: _KEPT and OpenShell's own variables,
        in a UTF-8 locale, with a plain shell to start the terminal with. Made once: a tmux
        command runs four times a second while someone watches."""
        if self._reduced is not None:
            return dict(self._reduced)
        environ = shell.base_env() if self._environ is None else self._environ
        env = {
            name: value
            for name, value in environ.items()
            if name in _KEPT or name.startswith("OPENSHELL_")
        }
        locale = next(
            (
                value
                for value in (env.get("LC_ALL"), env.get("LC_CTYPE"), env.get("LANG"))
                if value and "UTF" in value.upper()
            ),
            "C.UTF-8",
        )
        env.update(LANG=locale, LC_ALL=locale, SHELL="/bin/sh")
        self._reduced = env
        return dict(env)

    async def _tmux_run(self, *args: str, check: bool = True) -> subprocess.CompletedProcess[str]:
        """Run `tmux <args>` off the event loop. Raises TuiError when tmux cannot be run, takes
        too long, or (with `check`) fails."""
        argv = self._tmux(*args)
        try:
            done = await asyncio.to_thread(
                self._run,
                argv,
                capture_output=True,
                encoding="utf-8",
                errors="replace",
                stdin=subprocess.DEVNULL,
                timeout=TMUX_TIMEOUT_S,
                check=False,
                env=self._env(),
            )
        except subprocess.TimeoutExpired as error:
            raise TuiError(f"tmux {args[0]} took more than {TMUX_TIMEOUT_S:g} s") from error
        except OSError as error:
            raise TuiError(f"tmux {args[0]} could not run: {error.strerror or error}") from error
        if check and done.returncode != 0:
            why = (done.stderr or done.stdout or "").strip().splitlines()
            raise TuiError(f"tmux {args[0]} failed: {why[-1] if why else done.returncode}")
        return done

    def _shell_command(self) -> str:
        """What tmux runs in the terminal's pane: `openshell term`, in place of the shell."""
        return "exec " + shlex.join(self.command)

    # The terminal's life.

    async def ensure_running(self) -> None:
        """Start the terminal when it is not running, or start it again once the wait after its
        exit is over. Raises TuiUnavailable where it cannot run, and TuiError when tmux fails."""
        reason = self.unavailable()
        if reason is not None:
            raise TuiUnavailable(reason)
        async with self._life:
            if self._closed:
                raise TuiUnavailable(STOPPED)
            pane = await self._pane() if self._started else None
            if pane is None:
                await self._start()
                return
            dead, pid, status = pane
            self.pid = pid
            if not dead:
                if self.state != "running":
                    self.state, self.note = "running", ""
                return
            await self._after_exit(status)

    async def _start(self) -> None:
        """Start tmux and the terminal in it, at its size, with _TMUX_OPTIONS and then
        _TMUX_SESSION_OPTIONS. A tmux server that an earlier process of this server left on the
        socket goes first."""
        await self._tmux_run("kill-server", check=False)
        args = ["start-server"]
        for option, value in _TMUX_OPTIONS:
            args += [";", "set-option", "-g", option, value]
        size = ["-x", str(COLS), "-y", str(ROWS)]
        args += [";", "new-session", "-d", "-s", SESSION, *size, self._shell_command()]
        for option, value in _TMUX_SESSION_OPTIONS:
            args += [";", "set-option", "-g", option, value]
        await self._tmux_run(*args)
        self._started, self._started_at = True, time.monotonic()
        self.state, self.note, self.pid = "starting", "", None
        # A new terminal begins on its splash: it is taken to the lab's sandbox again.
        self._taken_to = _NEVER
        pane = await self._pane()
        if pane is not None:
            self.pid = pane[1]

    async def _pane(self) -> tuple[bool, int | None, str] | None:
        """Whether the terminal's pane is dead, its process, and how it exited (its status, or
        the signal that ended it), or None when there is no tmux session."""
        done = await self._tmux_run(
            "display-message",
            "-p",
            "-t",
            SESSION,
            "#{pane_dead}\t#{pane_pid}\t#{pane_dead_status}\t#{pane_dead_signal}",
            check=False,
        )
        if done.returncode != 0:
            return None
        dead, pid, status, signal = (done.stdout.rstrip("\n").split("\t") + [""] * 4)[:4]
        how = f"status {status}" if status else f"signal {signal}" if signal else "status unknown"
        return dead == "1", int(pid) if pid.isdigit() else None, how

    async def _after_exit(self, status: str) -> None:
        """A terminal that exited: say so, and start it again once its wait is over. One that
        ran for RAN_WELL_S waits the shortest time; one that exits soon after each start, longer."""
        now = time.monotonic()
        if self._restart_at is None:
            quick = now - self._started_at < RAN_WELL_S
            self._quick_exits = self._quick_exits + 1 if quick else 0
            wait = RESTART_AFTER_S[min(self._quick_exits, len(RESTART_AFTER_S) - 1)]
            self._restart_at = now + wait
            self.state = "exited"
            self.note = f"The terminal exited ({status}); it starts again in {wait:g} s"
            _log.warning("openshell term exited (%s)", status)
        if now < self._restart_at:
            return
        await self._tmux_run("respawn-pane", "-k", "-t", SESSION, self._shell_command())
        self._restart_at, self._started_at = None, now
        self.state, self.note = "starting", ""
        self._taken_to = _NEVER
        pane = await self._pane()
        self.pid = pane[1] if pane is not None else None

    async def stop(self) -> None:
        """Stop the terminal and tmux, for good: the server is stopping. Every viewer's stream
        ends."""
        self._closed = True
        looker, self._looker = self._looker, None
        if looker is not None:
            looker.cancel()
            await asyncio.wait([looker])
        async with self._life:
            if self._found("tmux"):
                # Whatever is on the lab's socket goes: this server's own terminal, or one that
                # an earlier server left there when it was killed.
                with contextlib.suppress(TuiError):
                    await self._tmux_run("kill-server", check=False)
            self._started = False
            self.state, self.pid = "off", None
        self._wake()

    # The screen.

    async def _capture(self) -> list[str]:
        """The screen's lines, ROWS of them, with their colors as escape codes."""
        done = await self._tmux_run("capture-pane", "-p", "-e", "-t", SESSION)
        lines = done.stdout.split("\n")
        if lines and lines[-1] == "":
            lines.pop()
        return (lines + [""] * ROWS)[:ROWS]

    async def _read(self) -> tuple[list[str], Seen]:
        lines = await self._capture()
        return lines, read_screen(lines)

    async def look(self) -> None:
        """Look at the screen once: start the terminal if it is not running, take it to the
        lab's sandbox when that changed, and publish the screen if it changed. The terminal is
        taken nowhere until it shows its dashboard or a sandbox: before its first screen it
        shows nothing, then its splash."""
        await self.ensure_running()
        lines, seen = await self._read()
        if self.state == "running" and seen.view in ("dashboard", "sandbox"):
            wanted = self._wanted()
            if wanted != self._taken_to and time.monotonic() >= self._next_try:
                async with self._keys:
                    await self._follow(wanted)
                lines, seen = await self._read()
        self._publish(lines, seen)

    async def _follow(self, wanted: str | None) -> None:
        """Take the terminal to the lab's sandbox, or to the dashboard when there is none, once:
        a list that does not show the sandbox yet is looked at again in TRY_AGAIN_S, and a screen
        that is not what a step expects is left as it is, with a note."""
        try:
            await self.take_to(wanted)
        except NotListed:
            self._next_try = time.monotonic() + TRY_AGAIN_S
            return
        except TuiError as error:
            self._lost = f"The terminal could not be taken to {wanted or 'the dashboard'}: {error}"
            _log.warning("%s", self._lost)
        else:
            self._lost = ""
        self._taken_to = wanted

    def _wanted(self) -> str | None:
        """The lab's sandbox while it is being made or is ready, else None."""
        return self._sandbox() or None

    def _shown_note(self) -> str:
        """The note beside the screen: the first of why the terminal is not running, why the
        last look at it failed, and why it could not be taken to the lab's sandbox. It can hold
        what tmux said, so it is masked, as everything the page is sent."""
        if self.note:
            return shell.mask(self.note)
        if self._failed:
            return shell.mask(f"The terminal could not be shown: {self._failed}")
        return shell.mask(self._lost)

    def _publish(self, lines: list[str], seen: Seen) -> None:
        """Make this the screen every viewer gets, unless it is the one they have. Its lines are
        what tmux captured, so they are masked as well (after read_screen has read them)."""
        frame = {
            "cols": COLS,
            "rows": ROWS,
            "lines": [shell.mask(line) for line in lines],
            "state": self.state,
            "note": self._shown_note(),
            "view": seen.view,
            "place": seen.place,
            "sandbox": seen.sandbox,
            "pid": self.pid,
        }
        if self._frame is not None and {**self._frame, "seq": None} == {**frame, "seq": None}:
            return
        self._seq += 1
        self._frame = {"seq": self._seq, **frame}
        self._wake()

    def _wake(self) -> None:
        waiting, self._next = self._next, None
        if waiting is not None and not waiting.done():
            waiting.set_result(None)

    async def next_screen(self, after: int, timeout: float) -> dict[str, Any] | None:
        """The screen after the one numbered `after`: the newest at once when it is newer, else
        the next to come, or None after `timeout` seconds without one, or when the terminal
        stops."""
        frame = self._frame
        if frame is not None and frame["seq"] != after:
            return frame
        if self._closed:
            return None
        if self._next is None:
            self._next = asyncio.get_running_loop().create_future()
        with contextlib.suppress(TimeoutError):
            await asyncio.wait_for(asyncio.shield(self._next), timeout)
        frame = self._frame
        return frame if frame is not None and frame["seq"] != after else None

    @contextlib.contextmanager
    def watching(self):
        """While the block runs, one more viewer watches, and the screen is looked at."""
        self.viewers += 1
        if self._looker is None or self._looker.done():
            self._looker = asyncio.get_running_loop().create_task(self._look_on(), name="tui")
        try:
            yield
        finally:
            self.viewers -= 1

    async def _look_on(self) -> None:
        """Look at the screen every LOOK_EVERY_S, or at once after a key, while anyone watches.
        A look that fails says why in the note, and is logged once until one works again."""
        while self.viewers > 0 and not self._closed:
            try:
                await self.look()
                self._failed = None
            except TuiUnavailable:
                return
            except TuiError as error:
                why = str(error)
                if why != self._failed:
                    _log.warning("The terminal could not be looked at: %s", why)
                self._failed = why
                self._publish(self._frame["lines"] if self._frame else [""] * ROWS, Seen("other"))
            self._look_now.clear()
            with contextlib.suppress(TimeoutError):
                await asyncio.wait_for(self._look_now.wait(), LOOK_EVERY_S)

    # Keys.

    async def press(self, key: str) -> None:
        """Press a viewer's key. Raises KeyError for a key that is not one of KEYS, before
        anything else; TuiUnavailable where the terminal cannot run; TuiError when it is not
        running or tmux fails."""
        args = KEYS[key]
        await self.ensure_running()
        if self.state == "exited":
            raise TuiError(self.note or "The terminal is not running")
        async with self._keys:
            await self._send(args)
        self._look_now.set()

    async def home(self) -> Seen:
        """Take the terminal to the lab's sandbox, or to the dashboard when the lab has none
        (take_to). Raises as take_to and ensure_running do."""
        await self.ensure_running()
        if self.state == "exited":
            raise TuiError(self.note or "The terminal is not running")
        wanted = self._wanted()
        async with self._keys:
            seen = await self.take_to(wanted)
        self._taken_to, self._lost = wanted, ""
        self._look_now.set()
        return seen

    async def _send(self, args: tuple[str, ...]) -> None:
        await self._tmux_run("send-keys", "-t", SESSION, *args)
        await asyncio.sleep(KEY_GAP_S)

    async def _key_then(self, key: str, shown: Callable[[Seen], bool]) -> Seen:
        """Press one of _OWN_KEYS, and wait up to SHOWS_WITHIN_S for the screen to show what
        `shown` asks, publishing each screen it looks at. Returns what it shows then, whether or
        not it does."""
        await self._send(_OWN_KEYS[key])
        deadline = time.monotonic() + SHOWS_WITHIN_S
        while True:
            lines, seen = await self._read()
            self._publish(lines, seen)
            if shown(seen) or time.monotonic() >= deadline:
                return seen
            await asyncio.sleep(KEY_GAP_S)

    async def take_to(self, sandbox: str | None) -> Seen:
        """Take the terminal to the sandbox's screen, or to the dashboard when `sandbox` is
        None, and return what it shows. The caller holds the keys' lock.

        The screen is read before every key: Esc from a sandbox's screen until the dashboard
        shows (from its logs or rules, two), Tab until the dashboard's list of sandboxes has the
        focus, Up or Down until the sandbox is the selected one, and only then Enter. A screen
        that the server does not know gets no key at all. Raises NotListed when the list does not
        show the sandbox, and TuiError when the screen is not what a step expects, after which no
        other key is pressed.
        """
        _, seen = await self._read()
        for _ in range(3):
            if seen.view == "splash":
                seen = await self._key_then("esc", lambda now: now.view != "splash")
                continue
            if seen.view == "sandbox" and sandbox is not None and seen.sandbox == sandbox:
                return seen
            if seen.view != "sandbox":
                break
            before = seen
            seen = await self._key_then("esc", lambda now, before=before: now != before)
        if seen.view == "other":
            raise TuiError(
                "it shows a screen that the lab does not know (it may still be starting)"
            )
        if seen.view != "dashboard":
            raise TuiError(f"it shows its {seen.view} screen, not the dashboard")
        if sandbox is None:
            return seen
        for _ in range(3):
            if seen.place == "sandboxes":
                break
            before = seen
            seen = await self._key_then("tab", lambda now, before=before: now.place != before.place)
        if seen.view != "dashboard" or seen.place != "sandboxes":
            raise TuiError("the dashboard's list of sandboxes did not take the focus")
        names = [name for name, _ in seen.rows]
        if sandbox not in names:
            raise NotListed(f"the dashboard does not list {sandbox}")
        chosen = names.index(seen.selected) if seen.selected in names else 0
        step = "down" if names.index(sandbox) > chosen else "up"
        for _ in range(abs(names.index(sandbox) - chosen)):
            before = seen
            seen = await self._key_then(step, lambda now, before=before: now.rows != before.rows)
        if seen.view != "dashboard" or seen.place != "sandboxes" or seen.selected != sandbox:
            raise TuiError(f"{sandbox} could not be selected in the dashboard's list")
        seen = await self._key_then("enter", lambda now: now.view == "sandbox")
        if seen.view != "sandbox" or seen.sandbox != sandbox:
            raise TuiError(f"Enter on {sandbox} did not open its screen")
        return seen


_NEVER = object()


# The routes. The lab's app mounts them, keeps the host as `app.state.tui`, sets
# `app.state.closing` when it is told to stop, and stops the host as it shuts down.

router = APIRouter(prefix="/api/tui")


class KeyRequest(BaseModel):
    key: str


def _host(request: Request) -> TuiHost:
    return request.app.state.tui


def _refusal(error: Exception) -> HTTPException:
    """The answer to a request that the terminal cannot serve: 409 where it does not run, or
    for a sandbox its list does not show, and 502 when tmux or the terminal fails it. What
    tmux said is in it, so it is masked."""
    if isinstance(error, TuiUnavailable):
        return HTTPException(status_code=409, detail=shell.mask(str(error)))
    said = str(error)
    if not said.startswith("The terminal"):
        said = f"The terminal: {said}"
    status = 409 if isinstance(error, NotListed) else 502
    return HTTPException(status_code=status, detail=shell.mask(said))


@router.get("")
async def tui_status(request: Request) -> dict:
    """Whether the terminal runs here, and why not; its state, size, keys, command and viewers."""
    return _host(request).status()


@router.get("/screen")
async def tui_screen(request: Request) -> StreamingResponse:
    """The terminal's screen as Server-Sent Events, for as long as the browser watches: a `screen`
    event with the whole screen now, and another each time it changes. The first viewer starts
    the terminal. Where it cannot run, 409 with the reason."""
    host = _host(request)
    reason = host.unavailable()
    if reason is not None:
        raise HTTPException(status_code=409, detail=shell.mask(reason))
    return StreamingResponse(
        screens(host, getattr(request.app.state, "closing", None)),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


async def screens(host: TuiHost, closing: asyncio.Event | None = None) -> AsyncIterator[str]:
    """The SSE frames for one viewer: a greeting, then each screen, with a comment after
    KEEPALIVE_S of quiet. It ends when the browser goes, when `closing` is set (a server waits
    for its open streams before it stops, so they are told first) or when the terminal stops."""
    yield SSE_RETRY
    yield SSE_CONNECTED
    told = closing if closing is not None else asyncio.Event()
    stopping = asyncio.ensure_future(told.wait())
    waiting: asyncio.Future[dict[str, Any] | None] | None = None
    try:
        with host.watching():
            seq = 0
            while True:
                waiting = asyncio.ensure_future(host.next_screen(seq, KEEPALIVE_S))
                done, _ = await asyncio.wait(
                    {waiting, stopping}, return_when=asyncio.FIRST_COMPLETED
                )
                if waiting not in done:
                    return
                frame, waiting = waiting.result(), None
                if frame is None:
                    if host.unavailable() is not None:
                        return
                    yield SSE_KEEPALIVE
                    continue
                seq = frame["seq"]
                yield f"event: screen\nid: {seq}\ndata: {json.dumps(frame)}\n\n"
    finally:
        stopping.cancel()
        if waiting is not None:
            waiting.cancel()


@router.post("/key")
async def tui_key(body: KeyRequest, request: Request) -> dict:
    """Press one of the navigation keys of KEYS. Any other is refused (422) and never reaches
    the terminal."""
    if body.key not in KEYS:
        said = f"{body.key!r} is not a key the terminal takes here; it takes {', '.join(KEYS)}"
        raise HTTPException(status_code=422, detail=shell.mask(said))
    try:
        await _host(request).press(body.key)
    except (TuiUnavailable, TuiError) as error:
        raise _refusal(error) from error
    return {"key": body.key}


@router.post("/home")
async def tui_home(request: Request) -> dict:
    """Take the terminal to the lab's sandbox, or to the dashboard when there is none."""
    try:
        seen = await _host(request).home()
    except (TuiUnavailable, TuiError) as error:
        raise _refusal(error) from error
    return {"view": seen.view, "sandbox": seen.sandbox}
