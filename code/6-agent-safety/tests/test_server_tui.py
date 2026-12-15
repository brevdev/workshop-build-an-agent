"""The real `openshell term`, read only: the keys a viewer may press, the terminal's life in
tmux, what the server reads off its screen, and how it takes the terminal to the lab's sandbox.

Most tests give the host a stand-in for tmux (FakeTmux), which keeps a session and a pane and
records every command, with a stand-in for `openshell term` in the pane (StandInTui): a few of
the real terminal's screens, with its words, that change on the keys as the real one's do, and
that note any key that would change, open or quit something there. The real terminal's own
screens, captured from OpenShell 0.1.12 on the lab's gateway, are read in
test_the_screens_of_the_real_terminal_are_read_as_they_are. One test runs real tmux, with a
stand-in program in the terminal's place.
"""

import asyncio
import json
import os
import random
import re
import shutil
import subprocess
import uuid
from contextlib import aclosing
from pathlib import Path

import httpx
import pytest
from fastapi import FastAPI

from lab import shell
from lab.server import tui

pytestmark = pytest.mark.anyio

MODULE = Path(__file__).resolve().parents[1]
FIXTURES = MODULE / "tests" / "fixtures" / "tui"
TUI_JS = (MODULE / "client" / "src" / "technical" / "tui" / "tui.js").read_text(encoding="utf-8")
SOCKET = "m6lab-tui-test"
ROWS = tui.ROWS
# The keys of the terminal that change, open, type or quit something somewhere in it, as `tmux
# send-keys` names them: none may ever reach it from a viewer.
NEVER = {"Enter", "C-c", "q", "c", "d", "u", "a", "x", "A", "s", "w", ":", "h", "Left", "Right"}
NEVER |= {"y", "Y", "v", "BSpace", "Space", "n", "o", "j", "k", "i", "e", "/"}


# -- the stand-in for `openshell term` ------------------------------------------------------------

# The bar at the bottom of the real terminal's screens, by where the focus is, cut at its width
# as the real one is (tests/fixtures/tui, OpenShell 0.1.12).
BARS = {
    "gateways": " [Tab] Switch Panel  [j/k] Navigate  [Enter] Select  |  [:] Command  [q] Quit",
    "providers": " [Tab] Switch Panel  [h/l] Switch Tab  [j/k] Navigate  [Enter] Detail  [c/u/d] "
                 "Create/Update/Delete  [w] Workspace",
    "settings": " [Tab] Switch Panel  [h/l] Switch Tab  [j/k] Navigate  [Enter] Edit  [d] Delete  |  [:] "
                "Command  [q] Quit",
    "sandboxes": " [Tab] Switch Panel  [j/k] Navigate  [Enter] Select  [c] Create Sandbox  [w] Workspace  "
                 "|  [:] Command  [q] Quit",
    "policy": " [h] Switch Tab  [j/k] Scroll  [g/G] Top/Bottom  [s] Shell  [l] Logs  [r] Rules  [d] "
              "Delete  |  [Esc] Back  [q] Quit",
    "logs": " [j/k] Navigate  [Enter] Detail  [g/G] Top/Bottom  [f] Autoscroll  [s] Source: all  [y] "
            "Copy  [Y] Copy All  [v] Sele",
    "rules": " [j/k] Navigate  [Enter] Detail  [a] Approve  [x] Reject  [A] Approve All  [p] Policy  "
             "[l] Logs  |  [Esc] Back  [q]",
}
TITLE = " >_ OpenShell v0.1.12 | Current Gateway: m6lab [user] (Healthy) | Workspace: default | "


def box(title: str, content: list[str], height: int) -> list[str]:
    """A bordered panel of the screen, as wide as the terminal."""
    width = tui.COLS
    top = f"┌ {title} "
    lines = [top + "─" * (width - 1 - len(top)) + "┐"]
    for line in (content + [""] * height)[: height - 2]:
        lines.append("│" + f" {line}".ljust(width - 2)[: width - 2] + "│")
    return [*lines, "└" + "─" * (width - 2) + "┘"]


class StandInTui:
    """The real terminal's screens and its moves between them, for the keys the server presses
    and the ones a viewer may: the splash, which goes after `splash_looks` captures or a key; the
    dashboard with the focus on a panel; and a sandbox's screen with its policy, logs or rules.
    `listed` gives the sandboxes its list shows. Any other key, and Enter anywhere but on the
    list of sandboxes, is noted in `unsafe`: there the real one would change, open or quit
    something. With `strange` set it shows a screen the server has never seen."""

    def __init__(self, listed, splash_looks: int = 2) -> None:
        self.listed = listed
        self.splash_looks = splash_looks
        self.view = "splash"
        self.focus = "gateways"
        self.selected = 0
        self.sandbox = None
        self.pane = "policy"
        self.strange = False
        self.keys: list[str] = []
        self.places: list[tuple[str, str]] = []
        self.unsafe: list[tuple[str, str, str]] = []

    def screen(self) -> list[str]:
        if self.strange:
            return (["", "  Update available: press any key to install"] + [""] * ROWS)[:ROWS]
        if self.view == "splash":
            self.splash_looks -= 1
            if self.splash_looks < 0:
                self.view = "dashboard"
        if self.view == "splash":
            return (["", "  ║               Shells Wide Shut.              ║"] + [""] * ROWS)[:ROWS]
        if self.view == "dashboard":
            names = self.listed()
            rows = [
                ("▌ " if self.focus == "sandboxes" and i == self.selected else "  ")
                + f"{name}  2 pending  Ready"
                for i, name in enumerate(names)
            ]
            sandboxes = ["  NAME          STATUS", "", *rows] if names else [" No sandboxes."]
            screen = [TITLE + "Dashboard"]
            screen += box("Gateways", ["  NAME", "", ">* m6lab   local"], 10)
            screen += box("Providers | Global Settings", ["  NAME", "", "  nemotron"], 9)
            screen += box("Sandboxes ─ m6lab", sandboxes, ROWS - 22)
            return [*screen, BARS[self.focus], ""]
        pane = {"policy": "Policy | Settings", "logs": f"Logs: {self.sandbox}",
                "rules": "Network Rules  2 pending "}[self.pane]
        screen = [f"{TITLE}Sandbox: {self.sandbox}"]
        screen += box(f"Sandbox: {self.sandbox}  2 pending ", [f" Name: {self.sandbox}"], 9)
        screen += box(pane, ["version: 1"], ROWS - 12)
        return [*screen, BARS[self.pane], ""]

    def key(self, args: list[str]) -> None:
        key = args[-1]
        self.keys.append(key)
        if self.strange:
            self.unsafe.append(("strange", "", key))
            return
        if self.view == "splash":
            self.view = "dashboard"
            return
        where = self.focus if self.view == "dashboard" else self.pane
        self.places.append((self.view, where))
        moves = self._dashboard if self.view == "dashboard" else self._sandbox
        if not moves(key):
            self.unsafe.append((self.view, where, key))

    def _dashboard(self, key: str) -> bool:
        names = self.listed()
        order = ["gateways", "providers", "sandboxes"]
        panel = "providers" if self.focus == "settings" else self.focus
        if key == "Tab":
            self.focus = order[(order.index(panel) + 1) % 3]
        elif key == "BTab":
            self.focus = order[(order.index(panel) - 1) % 3]
        elif key in ("Down", "Up") and self.focus == "sandboxes":
            step = 1 if key == "Down" else -1
            if 0 <= self.selected + step < len(names):
                self.selected += step
            else:
                self.focus = "gateways" if key == "Down" else "providers"
        elif key == "Enter":
            if self.focus != "sandboxes" or not names:
                return False
            self.view, self.sandbox, self.pane = "sandbox", names[self.selected], "policy"
        elif key == "Escape" and self.focus == "sandboxes":
            self.focus = "providers"
        elif key == "l" and self.focus in ("providers", "settings"):
            self.focus = "settings" if self.focus == "providers" else "providers"
        elif key not in ("Up", "Down", "PPage", "NPage", "Escape", "p", "r", "l", "g", "G", "f"):
            return False
        return True

    def _sandbox(self, key: str) -> bool:
        if key == "Escape":
            if self.pane == "policy":
                self.view, self.focus = "dashboard", "sandboxes"
            else:
                self.pane = "policy"
        elif key in ("l", "r", "p"):
            self.pane = {"l": "logs", "r": "rules", "p": "policy"}[key]
        elif key not in ("Up", "Down", "PPage", "NPage", "Tab", "BTab", "g", "G", "f"):
            return False
        return True


class FakeTmux:
    """tmux, as the host runs it (`run`, in place of subprocess.run): one server on the socket,
    one session, one pane, which holds a StandInTui made by `make` for each start of the
    terminal. `calls` is every command line given, after tmux's own flags, and `envs` each
    one's environment. exit() ends the terminal with a status, as its process exiting would."""

    def __init__(self, make) -> None:
        self.make = make
        self.calls: list[list[str]] = []
        self.envs: list[dict] = []
        self.server = False
        self.session = False
        self.options: dict[str, str] = {}
        self.dead = False
        self.status = ""
        self.pid = 4000
        self.command = ""
        self.size: tuple[str, str] | None = None
        self.tui: StandInTui | None = None

    def __call__(self, argv, **kwargs):
        assert argv[:6] == ["tmux", "-u", "-L", SOCKET, "-f", "/dev/null"], argv
        assert kwargs.get("stdin") is subprocess.DEVNULL, "tmux was given the server's own input"
        args = argv[6:]
        self.calls.append(args)
        self.envs.append(kwargs.get("env"))
        out = []
        commands, command = [], []
        for arg in args:
            if arg == ";":
                commands.append(command)
                command = []
            else:
                command.append(arg)
        commands.append(command)
        for command in commands:
            name = command[0]
            if name == "kill-server":
                if not self.server:
                    return self._failed(argv, "no server running on /tmp/tmux-1000/" + SOCKET)
                self.server = self.session = False
            elif name == "start-server":
                self.server = True
            elif name == "set-option":
                # tmux 3.4's server exits when window-size is set before it has a session.
                if command[2] == "window-size" and not self.session:
                    return self._failed(argv, "server exited unexpectedly")
                self.options[command[2]] = command[3]
            elif name == "new-session":
                assert self.server
                self.session, self.command = True, command[-1]
                self.size = (command[command.index("-x") + 1], command[command.index("-y") + 1])
                self._run_tui()
            elif name == "respawn-pane":
                self.command = command[-1]
                self._run_tui()
            elif not self.session:
                return self._failed(argv, "no server running on /tmp/tmux-1000/" + SOCKET)
            elif name == "display-message":
                out.append(f"{int(self.dead)}\t{self.pid}\t{self.status}\t\n")
            elif name == "capture-pane":
                lines = self.tui.screen()
                if self.dead:
                    lines = [*lines[:-1], f"Pane is dead (status {self.status})"]
                out.append("\n".join(lines) + "\n")
            elif name == "send-keys":
                assert command[1:3] == ["-t", "tui"] and not self.dead
                self.tui.key(command[3:])
            else:
                raise AssertionError(f"tmux {name} was not foreseen")
        return subprocess.CompletedProcess(argv, 0, "".join(out), "")

    def _run_tui(self) -> None:
        self.dead, self.status, self.pid = False, "", self.pid + 1
        self.tui = self.make()

    def _failed(self, argv, why: str):
        return subprocess.CompletedProcess(argv, 1, "", why + "\n")

    def exit(self, status: int) -> None:
        self.dead, self.status = True, str(status)

    def named(self, name: str) -> list[list[str]]:
        """The commands given so far whose name is `name`."""
        return [call for call in self.calls if name in call]


# -- fixtures ------------------------------------------------------------------------------------------

ENVIRON = {"PATH": "/usr/bin", "HOME": "/home/workbench", "LANG": "en_US.UTF-8", "OPENSHELL_GATEWAY": "m6lab"}


@pytest.fixture
def quick(monkeypatch):
    """The host's waits, for people and for the real terminal's pace, made short."""
    monkeypatch.setattr(tui, "LOOK_EVERY_S", 0.01)
    monkeypatch.setattr(tui, "KEY_GAP_S", 0.0)
    monkeypatch.setattr(tui, "SHOWS_WITHIN_S", 0.3)
    monkeypatch.setattr(tui, "TRY_AGAIN_S", 0.01)
    monkeypatch.setattr(tui, "KEEPALIVE_S", 0.05)
    monkeypatch.setattr(tui, "RESTART_AFTER_S", (0.05, 0.05, 0.05, 0.05))


@pytest.fixture
def listed():
    """The sandboxes the stand-in's list shows, which a test may change."""
    return []


@pytest.fixture
def room():
    """The lab's sandbox as the session has it: {"sandbox": its name, or None}."""
    return {"sandbox": None}


@pytest.fixture
def tmux(listed):
    return FakeTmux(lambda: StandInTui(lambda: list(listed)))


@pytest.fixture
async def host(tmux, room, quick):
    host = tui.TuiHost(lambda: room["sandbox"], run=tmux, found=lambda program: True,
                       environ=ENVIRON, socket=SOCKET)
    yield host
    await host.stop()


@pytest.fixture
def web(host):
    """An app with the terminal's routes alone, as the lab's app mounts them."""
    web = FastAPI()
    web.state.tui = host
    web.state.closing = asyncio.Event()
    web.include_router(tui.router)
    return web


@pytest.fixture
async def client(web):
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=web), base_url="http://lab") as client:
        yield client


# -- helpers --------------------------------------------------------------------------------------------

class Screens:
    """One viewer of the screen: the frames of GET /api/tui/screen, read from the route's own
    stream (the test client would wait for the stream's end before giving any of it)."""

    def __init__(self, host: tui.TuiHost, closing: asyncio.Event | None = None) -> None:
        self._stream = tui.screens(host, closing or asyncio.Event())
        self.greeting: list[str] = []

    async def __aenter__(self) -> "Screens":
        self.greeting = [await anext(self._stream), await anext(self._stream)]
        return self

    async def __aexit__(self, *exc) -> None:
        await self._stream.aclose()

    async def until(self, wanted, timeout: float = 5.0) -> dict:
        """The first screen for which wanted(screen) holds, within `timeout` seconds."""
        last = None
        async with asyncio.timeout(timeout):
            async for chunk in self._stream:
                if not chunk.startswith("event: screen\n"):
                    continue
                last = json.loads(chunk.split("\ndata: ", 1)[1])
                if wanted(last):
                    return last
        raise AssertionError(f"the stream ended; the last: {last and (last['view'], last['place'], last['note'])}")

    async def first(self) -> dict:
        return await self.until(lambda frame: True)


async def until(predicate, timeout: float = 5.0) -> None:
    async with asyncio.timeout(timeout):
        while not predicate():
            await asyncio.sleep(0.005)


# -- a container without tmux ----------------------------------------------------------------------------

async def test_a_container_without_tmux_says_so_and_starts_nothing(tmux, room, quick):
    host = tui.TuiHost(lambda: room["sandbox"], run=tmux, found=lambda program: program != "tmux",
                       environ=ENVIRON, socket=SOCKET)
    web = FastAPI()
    web.state.tui = host
    web.include_router(tui.router)
    said = ("The terminal view needs tmux, which this container does not have yet. Rebuild the project's "
            "container to get it; everything else in the lab works without it.")
    assert host.unavailable() == said == tui.NO_TMUX
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=web), base_url="http://lab") as client:
        status = (await client.get("/api/tui")).json()
        assert (status["available"], status["reason"], status["state"], status["pid"]) == (False, said, "off", None)
        for answer in (await client.get("/api/tui/screen"),
                       await client.post("/api/tui/key", json={"key": "down"}),
                       await client.post("/api/tui/home")):
            assert (answer.status_code, answer.json()) == (409, {"detail": said})
    assert tmux.calls == []


async def test_a_lab_with_no_openshell_command_yet_says_so(tmux, room):
    host = tui.TuiHost(lambda: room["sandbox"], run=tmux, found=lambda program: program != "openshell",
                       environ=ENVIRON, socket=SOCKET)
    assert host.unavailable() == ("The terminal view needs the openshell command, which the lab installs "
                                  "when it is set up. Set the lab up first.")
    with pytest.raises(tui.TuiUnavailable):
        await host.look()
    assert tmux.calls == []


def test_the_command_is_looked_for_where_the_lab_keeps_its_own(tmp_path, room):
    # The lab installs its pinned openshell in a folder of its own, first on the PATH it gives
    # every command: that PATH, not the server's, says whether the command is there.
    (tmp_path / "openshell").write_text("#!/bin/sh\n")
    (tmp_path / "openshell").chmod(0o755)
    (tmp_path / "tmux").write_text("#!/bin/sh\n")
    (tmp_path / "tmux").chmod(0o755)
    there = tui.TuiHost(lambda: None, environ={"PATH": str(tmp_path)}, socket=SOCKET)
    nowhere = tui.TuiHost(lambda: None, environ={"PATH": str(tmp_path / "empty")}, socket=SOCKET)
    assert there.unavailable() is None and nowhere.unavailable() == tui.NO_TMUX


# -- the keys ----------------------------------------------------------------------------------------------

def test_a_viewer_may_press_navigation_keys_only():
    assert tui.KEYS == {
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
    # Each is one key, and none of them changes, opens, types or quits anything in the terminal.
    for args in tui.KEYS.values():
        assert len(args) == 1 or args[0] == "-l" and len(args) == 2
        assert args[-1] not in NEVER


@pytest.mark.parametrize(
    "key",
    ["enter", "q", "ctrl-c", "c", "d", "u", "a", "A", "x", "s", "w", ":", "h", "left", "right"]
    + ["y", "v", "Enter", "UP", "Down", "", "p", "l", "r", "Escape", "down; q"],
)
async def test_any_other_key_is_refused_and_never_reaches_the_terminal(host, client, tmux, key):
    async with Screens(host) as screens:
        await screens.first()
        answer = await client.post("/api/tui/key", json={"key": key})
        assert answer.status_code == 422 and "is not a key the terminal takes" in answer.json()["detail"]
        with pytest.raises(KeyError):
            await host.press(key)
    assert tmux.named("send-keys") == [] and tmux.tui.unsafe == []


async def test_a_viewers_key_reaches_the_terminal_as_tmux_names_it(host, client, tmux):
    async with Screens(host) as screens:
        await screens.first()
        for key in ("down", "esc", "policy", "shift-tab"):
            assert (await client.post("/api/tui/key", json={"key": key})).json() == {"key": key}
    sent = [call[3:] for call in tmux.named("send-keys")]
    assert sent == [["Down"], ["Escape"], ["-l", "p"], ["BTab"]]


async def test_no_key_a_viewer_may_press_changes_anything_wherever_the_terminal_is(host, tmux, listed, room):
    # A walk of the viewer's keys, in an order fixed by a seed, back to the sandbox every 20
    # keys, through every place that the keys and the server's own moves lead to: the stand-in
    # notes any key that would change, open or quit something where it lands.
    listed.append("my-agent")
    room["sandbox"] = "my-agent"
    walk = random.Random(116)
    async with Screens(host) as screens:
        await screens.until(lambda frame: frame["view"] == "sandbox")
        for step in range(400):
            if step % 20 == 0:
                await host.home()
            await host.press(walk.choice(list(tui.KEYS)))
    assert tmux.tui.unsafe == []
    assert set(tmux.tui.places) == {
        ("dashboard", "gateways"),
        ("dashboard", "providers"),
        ("dashboard", "settings"),
        ("dashboard", "sandboxes"),
        ("sandbox", "policy"),
        ("sandbox", "logs"),
        ("sandbox", "rules"),
    }


# -- the terminal's life -------------------------------------------------------------------------------------

async def test_the_first_viewer_starts_the_terminal_and_a_second_shares_it(host, client, tmux):
    assert (await client.get("/api/tui")).json()["state"] == "off" and tmux.calls == []
    async with Screens(host) as one:
        assert one.greeting == ["retry: 2000\n\n", ": connected\n\n"]
        first = await one.first()
        async with Screens(host) as two:
            second = await two.first()
            assert (await client.get("/api/tui")).json()["viewers"] == 2
    # One tmux, one session, one terminal: both viewers got its screen, from one process.
    assert len(tmux.named("new-session")) == 1 and len(tmux.named("respawn-pane")) == 0
    assert first["pid"] == second["pid"] == tmux.pid
    assert len(first["lines"]) == ROWS and (first["cols"], first["rows"]) == (tui.COLS, ROWS)
    await until(lambda: host.viewers == 0)


async def test_the_terminal_is_openshell_term_at_its_size(host, client, tmux):
    async with Screens(host) as screens:
        await screens.first()
    status = (await client.get("/api/tui")).json()
    assert tmux.command == "exec openshell term --theme dark" and status["command"] == "openshell term --theme dark"
    assert tmux.size == (str(tui.COLS), str(ROWS)) == ("116", "42")
    assert tmux.options == {"remain-on-exit": "on", "status": "off", "window-size": "manual"}
    assert status["keys"] == list(tui.KEYS) and (status["cols"], status["rows"]) == (116, 42)


async def test_the_terminal_gets_none_of_the_labs_keys(tmux, room, quick):
    environ = {
        "PATH": "/nvwb-shared-volume/m6lab/bin:/usr/bin",
        "HOME": "/home/workbench",
        "USER": "workbench",
        "LANG": "en_US.UTF-8",
        "XDG_CONFIG_HOME": "/home/workbench/.config",
        "OPENSHELL_GATEWAY": "m6lab",
        "OPENSHELL_TELEMETRY_ENABLED": "false",
        "OPENSHELL_COLOR": "never",
        "NVIDIA_API_KEY": "nvapi-secret",
        "TAVILY_API_KEY": "tvly-secret",
        "LANGSMITH_API_KEY": "lsv2-secret",
        "DOCKER_HOST": "unix:///var/host-run/docker.sock",
        "TMUX": "/tmp/tmux-1000/default,1,0",
    }
    host = tui.TuiHost(lambda: room["sandbox"], run=tmux, found=lambda program: True,
                       environ=environ, socket=SOCKET)
    assert host._env() == {
        "PATH": "/nvwb-shared-volume/m6lab/bin:/usr/bin",
        "HOME": "/home/workbench",
        "USER": "workbench",
        "LANG": "en_US.UTF-8",
        "LC_ALL": "en_US.UTF-8",
        "XDG_CONFIG_HOME": "/home/workbench/.config",
        "OPENSHELL_GATEWAY": "m6lab",
        "OPENSHELL_TELEMETRY_ENABLED": "false",
        # The lab's setting for the output it reads. The real terminal keeps its colors with it.
        "OPENSHELL_COLOR": "never",
        "SHELL": "/bin/sh",
    }
    async with Screens(host) as screens:
        await screens.first()
    await host.stop()
    assert tmux.envs and all(env == host._env() for env in tmux.envs)
    bare = tui.TuiHost(lambda: None, run=tmux, found=lambda program: True, environ={"PATH": "/usr/bin"},
                       socket=SOCKET)
    assert bare._env()["LANG"] == "C.UTF-8"


def test_by_default_the_terminal_gets_the_labs_own_environment_without_its_keys(monkeypatch):
    monkeypatch.setenv("NVIDIA_API_KEY", "nvapi-standin-not-a-key")
    env = tui.TuiHost(lambda: None, socket=SOCKET)._env()
    assert env["OPENSHELL_GATEWAY"] == "m6lab" and "/bin" in env["PATH"]
    assert not [name for name in env if name.endswith(("_KEY", "_TOKEN", "_SECRET", "_PASSWORD"))]
    assert "nvapi-standin-not-a-key" not in env.values()


async def test_a_terminal_that_exits_says_so_and_is_started_again(host, client, tmux, monkeypatch):
    monkeypatch.setattr(tui, "RESTART_AFTER_S", (0.5, 0.5, 0.5, 0.5))
    async with Screens(host) as screens:
        first = await screens.first()
        tmux.exit(1)
        exited = await screens.until(lambda frame: frame["state"] == "exited")
        assert exited["note"].startswith("The terminal exited (status 1); it starts again in")
        assert exited["lines"][-1] == "Pane is dead (status 1)"
        # Meanwhile a key is refused, and so is the way home; neither reaches anything.
        assert (await client.post("/api/tui/key", json={"key": "down"})).status_code == 502
        home = await client.post("/api/tui/home")
        assert (home.status_code, home.json()) == (502, {"detail": exited["note"]})
        again = await screens.until(lambda frame: frame["state"] == "running")
    assert len(tmux.named("respawn-pane")) == 1 and len(tmux.named("new-session")) == 1
    assert again["pid"] == first["pid"] + 1 and again["note"] == ""
    assert tmux.named("send-keys") == []


async def test_a_terminal_that_keeps_exiting_waits_longer_each_time(host, tmux, monkeypatch):
    monkeypatch.setattr(tui, "RESTART_AFTER_S", (0.02, 0.03, 0.04, 0.05))
    notes = []
    async with Screens(host) as screens:
        await screens.first()
        for _ in range(4):
            tmux.exit(1)
            notes.append((await screens.until(lambda frame: frame["state"] == "exited"))["note"])
            await screens.until(lambda frame: frame["state"] == "running")
        # One that ran well before it exited waits the shortest time again.
        monkeypatch.setattr(tui, "RAN_WELL_S", 0.0)
        tmux.exit(1)
        notes.append((await screens.until(lambda frame: frame["state"] == "exited"))["note"])
    waits = [note.rsplit(" in ", 1)[1] for note in notes]
    assert waits == ["0.03 s", "0.04 s", "0.05 s", "0.05 s", "0.02 s"]


async def test_with_nobody_watching_the_screen_is_not_looked_at(host, tmux):
    async with Screens(host) as screens:
        await screens.first()
    await asyncio.sleep(0.05)
    looks = len(tmux.calls)
    await asyncio.sleep(0.1)
    assert len(tmux.calls) == looks and host.viewers == 0


async def test_a_screen_is_always_the_terminals_size(host, tmux):
    async with Screens(host) as screens:
        await screens.first()
        tmux.tui.screen = lambda: ["short"]
        short = await screens.until(lambda frame: frame["lines"][0] == "short")
        tmux.tui.screen = lambda: ["long"] * (ROWS + 5)
        long = await screens.until(lambda frame: frame["lines"][0] == "long")
    assert short["lines"] == ["short"] + [""] * (ROWS - 1) and long["lines"] == ["long"] * ROWS


async def test_stopping_clears_a_terminal_that_a_killed_server_left_on_the_socket(tmux, room, quick):
    tmux.server = tmux.session = True           # what a server that was killed leaves running
    host = tui.TuiHost(lambda: room["sandbox"], run=tmux, found=lambda program: True,
                       environ=ENVIRON, socket=SOCKET)
    await host.stop()                            # this one never started a terminal of its own
    assert tmux.calls == [["kill-server"]] and not tmux.server


async def test_stopping_where_there_is_no_tmux_runs_none(tmux, room, quick):
    host = tui.TuiHost(lambda: room["sandbox"], run=tmux, found=lambda program: False,
                       environ=ENVIRON, socket=SOCKET)
    await host.stop()
    assert tmux.calls == []


async def test_stopping_leaves_no_tmux_behind_and_ends_every_viewers_stream(host, tmux):
    async with Screens(host) as screens:
        await screens.first()
        await host.stop()
        with pytest.raises(AssertionError, match="the stream ended"):
            await screens.until(lambda frame: False)
    # The last start came before the last kill-server, which left no tmux behind.
    starts = [i for i, call in enumerate(tmux.calls) if call[0] == "start-server"]
    kills = [i for i, call in enumerate(tmux.calls) if call == ["kill-server"]]
    assert starts and kills[-1] > starts[-1] and not tmux.server
    assert host.state == "off" and host.unavailable() == tui.STOPPED


async def test_a_viewers_stream_ends_when_the_server_is_closing(host, tmux):
    closing = asyncio.Event()
    async with Screens(host, closing) as screens:
        await screens.first()
        closing.set()
        with pytest.raises(AssertionError, match="the stream ended"):
            await screens.until(lambda frame: False)


async def test_a_quiet_stream_is_kept_open_with_a_comment(host, tmux):
    stream = tui.screens(host, asyncio.Event())
    async with aclosing(stream):
        chunks = [await anext(stream) for _ in range(3)]
        async with asyncio.timeout(5):
            while not (chunk := await anext(stream)).startswith(":"):
                chunks.append(chunk)
    assert chunk == ": keepalive\n\n"


async def test_a_server_that_starts_again_clears_what_its_last_process_left(host, tmux):
    # A tmux server on this server's socket, as a process that was killed would leave it.
    tmux.server = tmux.session = True
    tmux.tui = StandInTui(list)
    async with Screens(host) as screens:
        await screens.first()
    assert tmux.calls[0] == ["kill-server"] and tmux.calls[1][0] == "start-server"


async def test_a_tmux_that_fails_is_said_beside_the_screen(host, tmux, monkeypatch):
    async with Screens(host) as screens:
        await screens.first()
        broken = tmux.__call__

        def fails(argv, **kwargs):
            if "capture-pane" in argv:
                return subprocess.CompletedProcess(argv, 1, "", "can't find pane: tui\n")
            return broken(argv, **kwargs)

        host._run = fails
        said = await screens.until(lambda frame: frame["note"] != "")
        # Once tmux answers again, the note goes.
        host._run = broken
        await screens.until(lambda frame: frame["note"] == "")
    assert said["note"] == "The terminal could not be shown: tmux capture-pane failed: can't find pane: tui"


# -- a key is never shown ----------------------------------------------------------------------------------

# Made up for these tests and registered as a key, as the lab registers the real ones: never a real key.
MADE_UP = "nvapi-standin-tui-not-a-real-key"


async def test_a_failure_with_a_key_in_its_text_reaches_the_page_masked(host, client, tmux):
    shell.register_secret(MADE_UP)
    async with Screens(host) as screens:
        await screens.first()
        works = tmux.__call__

        def fails(argv, **kwargs):
            if "send-keys" in argv or "capture-pane" in argv:
                return subprocess.CompletedProcess(argv, 1, "", f"lost the pane near {MADE_UP}\n")
            return works(argv, **kwargs)

        host._run = fails
        pressed = await client.post("/api/tui/key", json={"key": "down"})
        noted = await screens.until(lambda frame: frame["note"] != "")
        status = (await client.get("/api/tui")).json()
        host._run = works
    assert (pressed.status_code, pressed.json()) == (
        502, {"detail": f"The terminal: tmux send-keys failed: lost the pane near {shell.MASK}"})
    shown = f"The terminal could not be shown: tmux capture-pane failed: lost the pane near {shell.MASK}"
    assert noted["note"] == status["note"] == shown


async def test_a_key_on_the_terminals_screen_is_masked(host, tmux):
    shell.register_secret(MADE_UP)
    async with Screens(host) as screens:
        await screens.first()
        tmux.tui.screen = lambda: [f"token {MADE_UP} here"]
        shown = await screens.until(lambda frame: frame["lines"][0].startswith("token "))
    assert shown["lines"][0] == f"token {shell.MASK} here"


async def test_a_refusal_that_echoes_the_request_or_says_why_the_terminal_is_off_is_masked(host, client, monkeypatch):
    shell.register_secret(MADE_UP)
    refused = await client.post("/api/tui/key", json={"key": MADE_UP})
    assert refused.status_code == 422 and refused.json()["detail"].startswith(f"'{shell.MASK}' is not a key")
    monkeypatch.setattr(host, "unavailable", lambda: f"The terminal cannot run here: {MADE_UP}")
    off = await client.get("/api/tui/screen")
    status = (await client.get("/api/tui")).json()
    assert (off.status_code, off.json()) == (409, {"detail": f"The terminal cannot run here: {shell.MASK}"})
    assert status["reason"] == f"The terminal cannot run here: {shell.MASK}"


# -- taking the terminal to the lab's sandbox --------------------------------------------------------------------

async def test_the_terminal_is_taken_to_the_sandbox_once_there_is_one(host, client, tmux, listed, room):
    async with Screens(host) as screens:
        # Before any sandbox, the terminal shows its splash, then the dashboard.
        assert (await screens.first())["view"] == "splash"
        await screens.until(lambda frame: frame["view"] == "dashboard")
        listed.extend(["older-one", "other-two", "my-agent"])
        room["sandbox"] = "my-agent"
        shown = await screens.until(lambda frame: frame["view"] == "sandbox")
    assert (shown["sandbox"], shown["place"]) == ("my-agent", "policy")
    assert (await client.get("/api/tui")).json()["sandbox"] == "my-agent"
    # Tab to the list, Down to the sandbox, then Enter, once, on it.
    assert tmux.tui.keys == ["Tab", "Tab", "Down", "Down", "Enter"]
    assert tmux.tui.unsafe == []


async def test_enter_is_never_pressed_on_a_list_that_does_not_show_the_sandbox(host, client, tmux, listed, room):
    listed.append("another-one")
    room["sandbox"] = "my-agent"
    async with Screens(host) as screens:
        await screens.until(lambda frame: frame["place"] == "sandboxes")
        answer = await client.post("/api/tui/home")
    assert answer.status_code == 409 and answer.json() == {
        "detail": "The terminal: the dashboard does not list my-agent"}
    assert "Enter" not in tmux.tui.keys and tmux.tui.unsafe == []


async def test_home_takes_the_terminal_back_to_the_sandbox_from_wherever_a_viewer_left_it(host, client, tmux,
                                                                                         listed, room):
    listed.append("my-agent")
    room["sandbox"] = "my-agent"
    async with Screens(host) as screens:
        await screens.until(lambda frame: frame["view"] == "sandbox")
        for key in ("logs", "esc", "esc", "tab", "down"):
            await client.post("/api/tui/key", json={"key": key})
        assert tmux.tui.view == "dashboard" and tmux.tui.focus != "sandboxes"
        answer = await client.post("/api/tui/home")
        assert answer.json() == {"view": "sandbox", "sandbox": "my-agent"}
    assert tmux.tui.keys.count("Enter") == 2 and tmux.tui.unsafe == []


async def test_home_takes_the_terminal_there_past_its_splash_with_nobody_watching(host, client, tmux, listed, room):
    listed.append("my-agent")
    room["sandbox"] = "my-agent"
    tmux.make = lambda: StandInTui(lambda: list(listed), splash_looks=10**6)
    answer = await client.post("/api/tui/home")
    assert answer.json() == {"view": "sandbox", "sandbox": "my-agent"}
    # The splash goes with a key; then Tab to the list, and Enter on the sandbox.
    assert tmux.tui.keys == ["Escape", "Tab", "Tab", "Enter"] and tmux.tui.unsafe == []
    assert (await client.get("/api/tui")).json()["sandbox"] == "my-agent"


async def test_home_presses_nothing_when_the_terminal_is_at_the_sandbox_already(host, client, tmux, listed, room):
    listed.append("my-agent")
    room["sandbox"] = "my-agent"
    async with Screens(host) as screens:
        await screens.until(lambda frame: frame["view"] == "sandbox")
        await client.post("/api/tui/key", json={"key": "logs"})
        pressed = list(tmux.tui.keys)
        answer = await client.post("/api/tui/home")
    assert answer.json() == {"view": "sandbox", "sandbox": "my-agent"} and tmux.tui.keys == pressed


async def test_a_sandbox_the_list_shows_only_later_is_gone_to_then(host, tmux, listed, room):
    room["sandbox"] = "my-agent"
    async with Screens(host) as screens:
        await screens.until(lambda frame: frame["place"] == "sandboxes")
        looks = len(tmux.named("capture-pane"))
        await until(lambda: len(tmux.named("capture-pane")) > looks + 5)
        assert "Enter" not in tmux.tui.keys
        listed.append("my-agent")
        shown = await screens.until(lambda frame: frame["view"] == "sandbox")
    assert shown["sandbox"] == "my-agent" and tmux.tui.keys.count("Enter") == 1 and tmux.tui.unsafe == []


async def test_enter_is_not_pressed_when_the_list_changes_under_the_keys(host, client, tmux, room):
    room["sandbox"] = "my-agent"

    def listed():
        # Another sandbox is made while the server walks down the list.
        walked = "Down" in tmux.tui.keys
        return ["older-one", "newer-two", "my-agent"] if walked else ["older-one", "my-agent"]

    tmux.make = lambda: StandInTui(listed, splash_looks=0)
    answer = await client.post("/api/tui/home")
    assert (answer.status_code, answer.json()) == (
        502, {"detail": "The terminal: my-agent could not be selected in the dashboard's list"})
    assert "Enter" not in tmux.tui.keys and tmux.tui.unsafe == []


async def test_enter_is_not_pressed_when_the_list_does_not_take_the_focus(host, client, tmux, listed, room):
    listed.append("my-agent")
    room["sandbox"] = "my-agent"
    stuck = StandInTui(lambda: list(listed), splash_looks=0)
    stuck._dashboard = lambda key: True  # a dashboard whose focus no key moves
    tmux.make = lambda: stuck
    answer = await client.post("/api/tui/home")
    assert (answer.status_code, answer.json()) == (
        502, {"detail": "The terminal: the dashboard's list of sandboxes did not take the focus"})
    assert stuck.keys == ["Tab", "Tab", "Tab"] and stuck.unsafe == []


async def test_a_terminal_that_starts_again_is_taken_to_the_sandbox_again(host, tmux, listed, room):
    listed.append("my-agent")
    room["sandbox"] = "my-agent"
    async with Screens(host) as screens:
        await screens.until(lambda frame: frame["view"] == "sandbox")
        # Its process exits, and it is started again in its pane.
        tmux.exit(1)
        await screens.until(lambda frame: frame["state"] == "exited")
        await screens.until(lambda frame: frame["state"] == "running" and frame["view"] == "sandbox")
        # Its tmux server goes, and a new one is started.
        tmux.server = tmux.session = False
        await screens.until(lambda frame: frame["view"] != "sandbox")
        await screens.until(lambda frame: frame["state"] == "running" and frame["view"] == "sandbox")
    assert len(tmux.named("new-session")) == 2 and len(tmux.named("respawn-pane")) == 1
    assert tmux.tui.keys.count("Enter") == 1 and tmux.tui.unsafe == []


async def test_after_a_reset_the_terminal_goes_back_to_the_dashboard(host, client, tmux, listed, room):
    listed.append("my-agent")
    room["sandbox"] = "my-agent"
    async with Screens(host) as screens:
        await screens.until(lambda frame: frame["view"] == "sandbox")
        room["sandbox"] = None
        listed.clear()
        back = await screens.until(lambda frame: frame["view"] == "dashboard")
    assert back["sandbox"] is None and tmux.tui.unsafe == []
    assert (await client.get("/api/tui")).json()["sandbox"] is None


async def test_no_key_is_pressed_on_a_screen_the_server_does_not_know(host, client, tmux, listed, room):
    listed.append("my-agent")
    async with Screens(host) as screens:
        await screens.until(lambda frame: frame["view"] == "dashboard")
        tmux.tui.strange = True
        await screens.until(lambda frame: frame["view"] == "other")
        room["sandbox"] = "my-agent"
        answer = await client.post("/api/tui/home")
    assert answer.status_code == 502
    assert answer.json() == {"detail": "The terminal: it shows a screen that the lab does not know "
                                       "(it may still be starting)"}
    assert tmux.tui.keys == [] and tmux.tui.unsafe == []


# -- the page and the server agree --------------------------------------------------------------------------------

def test_every_route_and_key_the_page_uses_is_one_the_server_has():
    served = {route.path for route in tui.router.routes}
    assert served == {"/api/tui", "/api/tui/screen", "/api/tui/key", "/api/tui/home"}
    used = {"/" + path for path in re.findall(r"'/?(api/tui[a-z/]*)'", TUI_JS)}
    assert used == served
    keyboard = re.search(r"var KEYBOARD = \{(.*?)\};", TUI_JS, re.S).group(1)
    buttons = re.search(r"var BUTTONS = \[(.*?)\n  \];", TUI_JS, re.S).group(1)
    sent = set(re.findall(r": '([a-z-]+)'", keyboard)) | {"shift-tab"}
    sent |= set(re.findall(r"\['([a-z-]+)',", buttons)) - {"home"}
    assert sent and sent <= set(tui.KEYS)


# -- the screen, as the server reads it -----------------------------------------------------------------------------

def plain_fixture(name: str) -> list[str]:
    """A captured screen's lines as text, without their escape codes."""
    lines = (FIXTURES / f"{name}.ansi").read_text(encoding="utf-8").split("\n")[: tui.ROWS]
    return [tui.plain(line) for line in lines]


def test_the_screens_of_the_real_terminal_are_read_as_they_are():
    # Screens of OpenShell 0.1.12's terminal at its size here, COLS x ROWS, captured with `tmux
    # capture-pane -p -e` on the lab's own gateway, colors and all, with my-agent in the list
    # and two requests waiting at its door.
    read = {
        path.stem: tui.read_screen(path.read_text(encoding="utf-8").split("\n")[: tui.ROWS])
        for path in FIXTURES.glob("*.ansi")
    }
    assert len(read) == 8
    assert read["splash"] == tui.Seen("splash")
    gateways = read["dashboard-gateways"]
    assert (gateways.view, gateways.place) == ("dashboard", "gateways")
    assert gateways.rows == (("my-agent", False),) and gateways.selected is None
    assert read["dashboard-providers"].place == "providers"
    assert read["dashboard-settings"].place == "settings"
    sandboxes = read["dashboard-sandboxes"]
    assert (sandboxes.place, sandboxes.rows, sandboxes.selected) == ("sandboxes", (("my-agent", True),), "my-agent")
    for pane in ("policy", "logs", "rules"):
        seen = read[f"sandbox-{pane}"]
        assert (seen.view, seen.place, seen.sandbox) == ("sandbox", pane, "my-agent"), pane
    # The requests waiting at the door are in the titles the screens are told apart by.
    assert any(line.startswith("┌ Sandbox: my-agent  2 pending ") for line in plain_fixture("sandbox-policy"))
    assert any(line.startswith("┌ Network Rules  2 pending ") for line in plain_fixture("sandbox-rules"))


def test_a_screen_cut_off_or_of_another_kind_is_not_taken_for_one_the_server_knows():
    assert tui.read_screen([]) == tui.Seen("other")
    assert tui.read_screen(plain_fixture("dashboard-sandboxes")[:15]) == tui.Seen("other")
    assert tui.read_screen(["┌ Sandboxes ─ m6lab ─┐", "│ ▌ my-agent  Ready │", "└──┘"]) == tui.Seen("other")


def test_at_its_size_the_real_terminals_title_bar_shows_the_gateway_and_the_sandbox_whole():
    names = [path.stem for path in FIXTURES.glob("*.ansi") if path.stem != "splash"]
    assert len(names) == 7
    for name in names:
        lines = plain_fixture(name)
        assert len(lines) == tui.ROWS and max(len(line) for line in lines) <= tui.COLS, name
        title = lines[0].rstrip()
        assert " | Current Gateway: m6lab " in title and " | Workspace: default | " in title, name
        if name.startswith("dashboard"):
            assert title.endswith(" | Dashboard"), name
        else:
            assert title.endswith(" | Sandbox: my-agent"), name


def test_at_its_size_the_real_terminal_shows_a_sandboxs_details_whole():
    for pane in ("policy", "logs", "rules"):
        lines = plain_fixture(f"sandbox-{pane}")
        top = next(i for i, line in enumerate(lines) if line.startswith("┌ Sandbox: "))
        bottom = next(i for i in range(top + 1, len(lines)) if lines[i].startswith("└"))
        details = [line.strip("│ ").split(":")[0] for line in lines[top + 1 : bottom]]
        assert details[:7] == ["Name", "Image", "Restart", "Labels", "Annotations", "Providers", "Notes"]


# -- real tmux, with a stand-in for the terminal ---------------------------------------------------------------------

# A program in the terminal's place that reads its terminal raw and writes each read's bytes on
# a line of its own, at the top of the alternate screen as a full-screen program does.
ECHO = """import os, sys, termios, tty
fd = sys.stdin.fileno()
tty.setraw(fd)
sys.stdout.write("\\x1b[?1049h\\x1b[H\\x1b[1m\\x1b[38;2;118;185;0mstand-in\\x1b[0m\\r\\n")
sys.stdout.flush()
while True:
    sys.stdout.write("read %r\\r\\n" % os.read(fd, 64))
    sys.stdout.flush()
"""


@pytest.mark.skipif(shutil.which("tmux") is None, reason="tmux is not installed here")
async def test_with_real_tmux_the_terminal_starts_once_takes_keys_starts_again_and_stops(tmp_path, monkeypatch, quick):
    # The stand-in is run where `openshell` would be, with the server's arguments, which it
    # ignores. A socket of its own, in the test's own folder, keeps the test off the terminal
    # of a lab running here and leaves nothing behind.
    monkeypatch.setattr(tui, "KEY_GAP_S", 0.15)
    (tmp_path / "echo.py").write_text(ECHO)
    standin = tmp_path / "openshell"
    standin.write_text(f"#!/bin/sh\nexec python3 {tmp_path / 'echo.py'}\n")
    standin.chmod(0o755)
    socket = f"m6lab-tui-test-{uuid.uuid4().hex[:8]}"
    environ = {"PATH": f"{tmp_path}:{Path(shutil.which('tmux')).parent}:/usr/bin:/bin", "HOME": str(tmp_path),
               "TMUX_TMPDIR": str(tmp_path)}
    host = tui.TuiHost(lambda: None, environ=environ, socket=socket)
    try:
        async with Screens(host) as screens:
            shown = await screens.until(lambda frame: "stand-in" in frame["lines"][0], timeout=15)
            assert len(shown["lines"]) == tui.ROWS and "\x1b[" in shown["lines"][0]
            for key in ("up", "shift-tab", "esc", "policy"):
                await host.press(key)
            with pytest.raises(KeyError):
                await host.press("q")
            keys = await screens.until(lambda frame: "read b'p'" in "\n".join(frame["lines"]), timeout=15)
            reads = [line for line in map(tui.plain, keys["lines"]) if line.startswith("read ")]
            assert reads == ["read b'\\x1b[A'", "read b'\\x1b[Z'", "read b'\\x1b'", "read b'p'"]
            # The program exits: its pane stays, says so, and the terminal starts again.
            pid = shown["pid"]
            subprocess.run(["kill", str(pid)], check=True)
            await screens.until(lambda frame: frame["state"] == "exited", timeout=15)
            again = await screens.until(lambda frame: frame["state"] == "running", timeout=15)
            assert again["pid"] != pid
    finally:
        await host.stop()
    # The host stopped, and so did tmux and the terminal. tmux says that no server answers in
    # one of three ways, by how far its exit has got.
    left = subprocess.run(["tmux", "-L", socket, "ls"], capture_output=True, text=True,
                          env={**os.environ, "TMUX_TMPDIR": str(tmp_path)})
    gone = ("no server running", "error connecting", "server exited unexpectedly")
    assert left.returncode != 0 and any(said in left.stderr for said in gone), left.stderr
