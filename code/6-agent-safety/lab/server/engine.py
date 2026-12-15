"""The engine: what the lab's page can ask for, done with the lab's own code.

Nothing here pretends. Setup runs `lab.runtime.up`; a piece goes in through `lab.pieces.add`,
which runs the learner's own functions; and what the page shows of the sandbox is read back
from Docker and OpenShell, never remembered. So a server that is started again (the launcher
ends the tile's process when its tab closes) shows the room exactly as it stands.

Threads. The session and the bus belong to the event loop's thread. The lab's own code blocks:
it runs commands and waits for them. So it runs in worker threads (`_call`), and whatever
those threads have to tell the page comes back to the loop (`_later`), in order.
"""

from __future__ import annotations

import asyncio
import inspect
import itertools
import logging
import time
from collections import OrderedDict
from collections.abc import Callable, Iterable
from contextlib import asynccontextmanager, contextmanager, suppress
from dataclasses import dataclass, field

from .. import agents, exercises, pieces, preflight, proposals, runtime, settings, shell
from ..oslog import LogEvent
from ..pieces import Added
from ..proposals import NO_DOOR, TAKEN_BACK, Triaged
from ..shell import Ran
from . import behind, content, door, feed, takehome
from .bus import EventBus
from .session import Session
from .views import (
    PIECE_OF,
    WIRE_OF,
    CheckView,
    CommandView,
    Decision,
    ExportView,
    FeedItem,
    PendingCard,
    PendingRule,
    PieceView,
    SetupStep,
)

_log = logging.getLogger(__name__)

SETUP_STEPS = (
    ("preflight", "Check this machine"),
    ("cli", "Get the openshell command"),
    ("images", "Get OpenShell's images"),
    ("gateway", "Start the gateway"),
    ("agent-image", "Build the agent's image"),
    ("world", "Start the outside world"),
    ("agent", "Start your agent, with no OpenShell yet"),
)
BUSY_SETUP = "The lab is being set up"
BUSY_DOOR = "An answer at the door is being loaded"
BUSY_EXPORT = "An export is running already"
BUSY_RESET = "The room is being emptied"
NOT_UP = "The lab is not set up yet. Wait for its setup to finish, or set it up again."
AGAIN = " Set the lab up again to bring it back."
# lab/agents.py will not run the agent with no OpenShell where its network is not kept apart from
# this container: it raises agents.FenceOpen. Its words end by saying the rest of the lab goes on,
# which is true at a terminal. On the page setup stops there, so the page says this instead.
FENCE_OPEN = ("Setup stops here: the lab will not run the agent with no OpenShell on this machine. "
              "From its own network that agent could reach this container, where JupyterLab and "
              "your keys are. The lab needs Docker 28 or newer, with an internal network that is "
              "kept apart. You can still build the room from a terminal: `python -m lab add sandbox`.")
# A piece is named by the lab's one name for it, in quotes inside a sentence (lab/pieces.py,
# named()), as the terminal names it; "the sandbox", "the door" and "the agent" are the things
# themselves.
SANDBOX_GONE = ("The sandbox is gone: it was deleted outside this page. The room is empty again. "
                f"Add {pieces.named('sandbox')} to build it again.")

# What is going on while a piece goes in, by the part pieces.add() says it is on.
READING = "Running the code in room.py"
SEALING = {
    "commands": "Creating the sandbox",
    "ready": "Waiting for the sandbox to be ready",
    "agent": "Starting the agent inside the sandbox",
    "chat": "Checking that the agent answers",
}
ADDING = {
    "commands": "Running the commands room.py returned",
    "key": "Waiting for the key to reach the sandbox",
    "agent": "Starting the agent again, so it picks the key up",
}
NOT_THERE = ("The commands ran without an error, but the lab cannot find the piece in the sandbox "
             "afterwards.")
NOT_REACHED = (f"The {pieces.named('sandbox')} piece is in, but the lab could not reach the agent "
               "in the sandbox yet: ")
SANDBOX_IN = f"The {pieces.named('sandbox')} piece is in already."

# The door. An answer before the door piece is in is refused with lab/proposals.py's NO_DOOR, the
# terminal's sentence itself, and an approval taken back is given its TAKEN_BACK reason.
NOT_WAITING = "That request is no longer waiting at the door."
TOO_LONG = "Say why in a few words, 200 characters at most."
REASON_MAX = 200
NO_REASON = "rejected at the door"                  # what OpenShell is told when no reason is given
TAKEN_BACK_TOO = "approval for this place was taken back at the door"
NOT_LOADED = ("The sandbox did not say that it loaded the change within {seconds:g} seconds. It "
              "may still be loading it: if the agent is refused there again, ask again in a moment.")
DOOR_KEEP = 40                              # commands kept for the text behind the door
LOADS_KEEP = 20                             # of the sandbox's own lines that say it loaded a policy

OUTPUT_HEAD, OUTPUT_TAIL = 2000, 5000       # characters of a long output kept at each end
STEP_LINES = 400                            # lines kept for one step of setup
RECENT = 128                                # commands whose ids are remembered, to change them

LogListener = Callable[[LogEvent, FeedItem], None]


class Busy(RuntimeError):
    """The lab is in the middle of something else. The message says what."""


class Gone(LookupError):
    """What was asked about is not there: a request that no longer waits, an approval that
    does not stand."""


class PieceFailed(RuntimeError):
    """A piece could not be added, or an answer at the door could not be given. `error` is why,
    in OpenShell's own words when it gave any."""

    def __init__(self, piece: str, error: str) -> None:
        name = pieces.named(PIECE_OF[piece]) if piece in PIECE_OF else f'"{piece}"'   # the lab's name
        super().__init__(f"The {name} piece failed: {error}")
        self.piece, self.error = piece, error


class DoorFailed(PieceFailed):
    """An answer at the door (an approval, a rejection, or an approval taken back) could not be
    given. The door is still in: the sentence says the answer failed, not the piece."""

    def __init__(self, error: str) -> None:
        super().__init__("approvals", error)
        self.args = (f"The answer at the door failed: {error}",)


OutOfOrder = pieces.OutOfOrder


@dataclass
class Found:
    """What is really there, read in one go from Docker, OpenShell and the lab's notes."""

    status: dict
    present: list[str] = field(default_factory=list)       # the lab's names of the pieces in
    whose: dict[str, str] = field(default_factory=dict)    # the page's piece name -> whose code
    texts: dict[str, str | None] = field(default_factory=dict)     # lab piece -> the file it wrote
    version: int | None = None
    twin: bool = False

    @property
    def missing(self) -> str | None:
        """What of the lab under the room is not there, in a sentence; None when all of it is."""
        if self.status.get("gateway") != "connected":
            return "The lab's OpenShell gateway is not running."
        if not self.status.get("world"):
            return "The lab's outside-world server is not running."
        if not self.status.get("agent_image"):
            return "The agent's image is not on this machine."
        return None


def _cut(text: str) -> str:
    """A long output with its middle left out, at line ends, and a line that says so."""
    if len(text) <= OUTPUT_HEAD + OUTPUT_TAIL:
        return text
    head_end = text.rfind("\n", 0, OUTPUT_HEAD) + 1 or OUTPUT_HEAD
    tail_start = text.find("\n", len(text) - OUTPUT_TAIL) + 1 or len(text) - OUTPUT_TAIL
    left_out = text.count("\n", head_end, tail_start)
    return f"{text[:head_end]}… {left_out} lines left out …\n{text[tail_start:]}"


def _first_sentence(text: str) -> str:
    line = text.strip().split("\n", 1)[0]
    end = line.find(". ")
    return line if end < 0 else line[:end + 1]


def _note(added: Added) -> str | None:
    """The lab's note on the code it used for a piece (Added.note), masked for the page."""
    return shell.mask(added.note) if added.note else None


def _place(proposal: dict) -> door.Place:
    return (proposal["host"].lower(), proposal["port"])


def approved_places(decisions) -> list[tuple[str, int]]:
    """The places whose approval stands, read from the decisions as the page reads them
    (client/src/state/decisions.ts): a revoke takes a place off, an approval puts it back."""
    standing: list[tuple[str, int]] = []
    for decision in decisions:
        place = (decision.host, decision.port)
        if decision.decision == "approved" and place not in standing:
            standing.append(place)
        elif decision.decision == "revoked" and place in standing:
            standing.remove(place)
    return standing


class Engine:
    def __init__(self, session: Session, bus: EventBus, *, watch_s: float = 15.0,
                 recheck_s: float = 2.0, door_s: float = 2.0, reload_s: float = 30.0) -> None:
        """`watch_s`: seconds between looks at what is really running. `recheck_s`: how long
        before a look that found something gone is taken again. `door_s`: seconds between looks
        at the door. `reload_s`: how long to wait for the sandbox to say it loaded a change."""
        self.session = session
        self.bus = bus
        # What the lab is in the middle of, in words; None when it is free. One change to the
        # lab at a time: while this is set the watch keeps out of the way.
        self.busy: str | None = None
        self._watch_s = watch_s
        self._recheck_s = recheck_s
        self._door_s = door_s
        self._reload_s = reload_s
        self._loop: asyncio.AbstractEventLoop | None = None
        self._hooked = False
        self._setting_up = False
        self._step: str | None = None               # the step of setup that is running
        self._setup_task: asyncio.Task | None = None
        self._watch_task: asyncio.Task | None = None
        self._follower: feed.LogFollower | None = None
        self._log_listeners: list[LogListener] = []
        self._numbers = itertools.count(1)
        self._recent: OrderedDict[int, tuple[Ran, str]] = OrderedDict()
        # What the text behind each piece was made from, so it is made again only on a change.
        self._behind: dict[str, tuple] = {}
        self._door = door.Door()
        # The places the learner's own messages named, for whose request a card is.
        self._asked: dict[door.Place, str] = {}
        self._door_task: asyncio.Task | None = None
        # One look at the door, or one answer at it, at a time.
        self._at_door = asyncio.Lock()
        # Each refused request, with how often it had been tried when it was refused. OpenShell
        # drafts no new rule when the agent tries a refused place again: it only counts the try.
        self._said_no: dict[str, int] = {}
        # Whose code answers at the door, and the commands of its answers so far.
        self._door_source: tuple[str | None, list[int], str | None] | None = None
        self._door_ran: list[Ran] = []
        self._door_answers = 0
        self._noticed: set[str] = set()             # problems at the door that were said already
        # The lines in which the sandbox said it loaded a policy, since the last change to its
        # rules began; and an event set at each.
        self._loads: list[str] = []
        self._loaded = asyncio.Event()
        self._decision_listeners: list[Callable] = []
        self._reset_listeners: list[Callable] = []

    # --- Starting and stopping ----------------------------------------------------------

    async def start(self, *, setup: bool = True) -> None:
        """Read what is really there, set the lab up if anything is missing (in the background:
        the page shows it coming up), and begin to watch."""
        self._hook()
        await self.restore()
        if setup and self.session.view.setup.status != "ready":
            self._setup_task = asyncio.create_task(self.setup())
        self._watch_task = asyncio.create_task(self._watch())

    async def idle(self) -> None:
        """Wait for the setup that start() began, if it began one."""
        if self._setup_task is not None:
            await asyncio.shield(self._setup_task)

    async def stop(self) -> None:
        tasks = (self._watch_task, self._setup_task, self._door_task)
        self._watch_task = self._setup_task = self._door_task = None
        for task in tasks:
            if task is not None and not task.done():
                task.cancel()
                with suppress(asyncio.CancelledError):
                    await task
        if self._hooked:
            shell.off_run(self._ran)
            self._hooked = False
        if self._follower is not None:
            await asyncio.to_thread(self._follower.stop)
        await asyncio.to_thread(agents.sandboxed().close)

    def _hook(self) -> None:
        """Hear every command the lab records, from now on."""
        self._loop = asyncio.get_running_loop()
        if not self._hooked:
            shell.on_run(self._ran)
            self._hooked = True

    # --- Between the loop and the worker threads -----------------------------------------

    async def _call(self, fn: Callable, *args, **kwargs):
        """Run the lab's blocking code in a worker thread and wait for it.

        Code from room.py may call exit(). In a worker that would travel up into the server's
        loop and end the server, so here it becomes an ordinary error.
        """
        self._hook()

        def guarded():
            try:
                return fn(*args, **kwargs)
            except SystemExit as stop:
                raise RuntimeError(
                    f"The code called exit({stop.code!r}), which would stop the lab's server. "
                    "Take the exit() call out of room.py.") from None

        return await asyncio.to_thread(guarded)

    def _free(self) -> None:
        """Raise Busy if the lab is in the middle of something."""
        if self.busy:
            raise Busy(f"{self.busy}: wait for it to finish.")

    @contextmanager
    def _doing(self, what: str):
        """One change to the lab at a time. Nothing waits in line: a second one is told what
        the first is, and can be asked for again."""
        self._free()
        self.busy = what
        try:
            yield
        finally:
            self.busy = None

    def _needs_lab(self) -> None:
        if self.session.view.setup.status != "ready":
            raise OutOfOrder(NOT_UP)

    async def _tell(self, listeners: Iterable[Callable], *args) -> None:
        """Call each listener, waiting for the ones that are coroutines. One that fails is
        logged, and the others are still told."""
        for listener in list(listeners):
            try:
                result = listener(*args)
                if inspect.isawaitable(result):
                    await result
            except Exception:
                _log.exception("A listener of the lab's engine failed")

    def _later(self, fn: Callable, *args) -> None:
        """From any thread: run `fn` on the loop, after everything handed over before it."""
        loop = self._loop
        if loop is None or loop.is_closed():
            return
        try:
            loop.call_soon_threadsafe(fn, *args)
        except RuntimeError:                    # the loop closed under us: the server is ending
            pass

    # --- Every command that really ran ----------------------------------------------------

    def _ran(self, ran: Ran) -> None:
        """lab.shell's listener, called from whichever thread ran the command."""
        self._later(self._command, ran, "lab", None)

    def _command(self, ran: Ran, by: str, piece: str | None) -> None:
        """Show a command on the page, or show it again as whose it turned out to be."""
        known = self._recent.get(id(ran))
        first = known is None
        if first:
            known = (ran, f"cmd-{next(self._numbers)}")
            self._recent[id(ran)] = known           # holding `ran` keeps its id() its own
            while len(self._recent) > RECENT:
                self._recent.popitem(last=False)
        text = ran.shown()
        self.session.put_command(CommandView(
            id=known[1], ts=ran.at, text=text,
            exit=None if ran.background else ran.code,
            output=_cut(shell.mask(ran.out + ran.err)),
            seconds=None if ran.background else round(ran.seconds, 2),
            by=by, piece=piece,
        ))
        if first and self._setting_up and self._step:
            said = [f"$ {text}"]
            if not ran.ok:
                said += [f"    {line}" for line in (ran.err or ran.out).strip().splitlines()[-3:]]
            self._lines(said)

    # --- Setting the lab up ---------------------------------------------------------------

    async def setup(self) -> None:
        """Bring the lab up, step by step, with the real lines it prints. One at a time: a call
        while it runs returns at once."""
        if self._setting_up:
            return
        self._free()
        self._hook()
        self._setting_up, self.busy = True, BUSY_SETUP
        try:
            await self._set_up()
        finally:
            self._setting_up, self.busy, self._step = False, None, None

    async def _set_up(self) -> None:
        steps = [SetupStep(id=step_id, label=label) for step_id, label in SETUP_STEPS]
        self.session.set_setup(status="running", steps=steps, checks=[], error=None)
        try:
            self._begin("preflight")
            checks = await self._call(preflight.run_preflight)
            self.session.set_setup(checks=[
                CheckView(id=check.id, title=check.title, ok=check.ok, detail=check.detail,
                          fix="" if check.ok else check.fix) for check in checks])
            failed = [check.title for check in checks if not check.ok]
            if failed:
                raise runtime.SetupFailed(
                    f"This machine is not ready for the lab: {'; '.join(failed)}. "
                    "Each check that failed says how to fix it.")
            await self._call(runtime.up, self._line_from_thread, self._step_from_thread, checks)
            self._begin("agent")
            self.session.set_twin(status="starting", detail="")
            try:
                await self._call(agents.plain().start)
            except Exception as problem:
                fenced = isinstance(problem, agents.FenceOpen)
                self.session.set_twin(status="failed",
                                      detail=shell.mask(FENCE_OPEN if fenced else str(problem)))
                if fenced:
                    raise agents.AgentFailed(FENCE_OPEN) from problem
                raise
            found = await self._call(self._read)
            if found.missing or not found.twin:
                raise runtime.SetupFailed(
                    (found.missing or "The agent with no OpenShell is not running.")
                    + " Setup finished without an error, but it is not there.")
        except Exception as problem:            # whatever went wrong, the page says it and waits
            if not isinstance(problem, (runtime.SetupFailed, agents.AgentFailed, shell.CommandFailed)):
                _log.exception("Setting the lab up failed")
            self._close_step("failed")
            self.session.set_setup(status="failed", error=shell.mask(str(problem)))
            return
        self._close_step("done")
        self._setting_up = False
        await self._apply(found)

    def _begin(self, step_id: str) -> None:
        """A step of setup begins; the one that was running is done."""
        steps = self.session.view.setup.steps
        if any(step.id == step_id and step.status == "running" for step in steps):
            return
        self._step = step_id
        self.session.set_setup(steps=[
            step.model_copy(update={"status": "running" if step.id == step_id
                                    else "done" if step.status == "running" else step.status})
            for step in steps])

    def _close_step(self, status: str) -> None:
        self._step = None
        steps = self.session.view.setup.steps
        if any(step.status == "running" for step in steps):
            self.session.set_setup(steps=[
                step.model_copy(update={"status": status}) if step.status == "running" else step
                for step in steps])

    def _lines(self, lines: list[str]) -> None:
        """Add lines to the step that is running."""
        if not lines or self._step is None:
            return
        self.session.set_setup(steps=[
            step.model_copy(update={"lines": [*step.lines, *lines][-STEP_LINES:]})
            if step.id == self._step else step
            for step in self.session.view.setup.steps])

    def _line_from_thread(self, line: str) -> None:
        self._later(self._lines, shell.mask(str(line)).splitlines())

    def _step_from_thread(self, step_id: str) -> None:
        self._later(self._begin, step_id)

    # --- Reading the real world back --------------------------------------------------------

    async def restore(self) -> None:
        """Make the view say what is really there. It reads; it never remembers."""
        found = await self._call(self._read)
        await self._apply(found)
        if "door" in found.present:
            await self._door_look()

    def _read(self) -> Found:
        """Blocking: ask Docker, OpenShell and the lab's notes what is there."""
        status = runtime.status(record=False)
        found = Found(status, twin=agents.plain().running())
        if status.get("gateway") != "connected":
            return found
        found.present = pieces.pieces_in()
        if not found.present:
            return found
        sandbox = pieces.sandbox_id()
        for piece in found.present:
            noted = pieces.record(piece, sandbox) or {}
            if noted.get("which") in ("yours", "reference"):
                found.whose[WIRE_OF[piece]] = noted["which"]
            found.texts[piece] = pieces.written(piece)
        found.version = pieces.policy_version()
        return found

    async def _apply(self, found: Found, notify: bool = False, extra: dict | None = None) -> None:
        """Change the view to match what was found, publishing only what differs. With
        `notify`, something that has gone since the last look is also said in a notice.
        `extra` are fields of the sandbox's view to set in the same event (the piece that was
        just added), if the sandbox is there."""
        view = self.session.view
        if not self._setting_up:
            if found.missing is None and found.twin and view.setup.status != "ready":
                known = [step.id for step in view.setup.steps] == [step_id for step_id, _ in SETUP_STEPS]
                steps = view.setup.steps if known else [
                    SetupStep(id=step_id, label=label) for step_id, label in SETUP_STEPS]
                self.session.set_setup(status="ready", error=None, steps=[
                    step.model_copy(update={"status": "done"}) for step in steps])
            elif found.missing is not None and view.setup.status == "ready":
                self.session.set_setup(status="failed", error=found.missing + AGAIN)
                if notify:
                    self.session.notice(found.missing + AGAIN, "warn")
            if found.twin and view.twin.status != "ready":
                self.session.set_twin(status="ready", detail="")
            elif not found.twin and view.twin.status == "ready":
                self.session.set_twin(status="stopped", detail="")
        if "sandbox" in found.present:
            self._show_sandbox(found, extra)
        elif view.sandbox.pieces:
            await self._show_no_sandbox(found, notify)

    def _set_sandbox(self, **fields) -> None:
        current = self.session.view.sandbox
        if any(getattr(current, name) != value for name, value in fields.items()):
            self.session.set_sandbox(**fields)

    def _put_behind(self, piece: str, made_from: tuple, text: Callable[[], str]) -> None:
        """Set the text behind a piece, unless it was already made from the same things."""
        if self._behind.get(piece) != made_from:
            self._behind[piece] = made_from
            self.session.set_artifact(behind.key(piece), text())

    def _show_sandbox(self, found: Found, extra: dict | None = None) -> None:
        view = self.session.view
        fields = {
            "name": settings.SANDBOX, "status": "ready",
            "pieces": [WIRE_OF[piece] for piece in found.present], "whose": found.whose,
            "piece_endpoints": content.piece_endpoints(found.texts), "policy_version": found.version,
        }
        if not view.sandbox.pieces:             # it appeared: nothing of a sandbox before it is left
            fields |= {"step": "", "piece": None}
        self._set_sandbox(**(fields | (extra or {})))
        for piece in settings.PIECES:
            which, text = found.whose.get(WIRE_OF[piece]), found.texts.get(piece)
            made_from = self._behind.get(piece, ())
            if piece not in found.present:
                # What was tried and failed stays to be read, until the piece is tried again.
                if made_from != ("failed",):
                    self._put_behind(piece, (), lambda piece=piece: behind.not_added(piece))
            elif piece == "door":
                self._put_door_behind(which)
            elif made_from[:2] != (which, text):
                # Not the text made when the piece was added from this page: that one has the
                # commands too, and stands until whose code or the file changes.
                self._put_behind(piece, (which, text),
                                 lambda piece=piece, which=which, text=text: behind.standing(piece, which, text))
        if view.phase in ("act1.unshielded", "act2.build"):
            self.session.set_phase("act2.run")
        if "door" not in found.present:
            self._end_door()
        elif self._door_task is None or self._door_task.done():
            self._door_task = asyncio.create_task(self._watch_door())
        if self._follower is None:
            self._follower = feed.LogFollower(self._heard)
        if not self._follower.running:
            self._follower.start()

    async def _show_no_sandbox(self, found: Found, notify: bool) -> None:
        """The sandbox that was there is gone: the room is empty again."""
        view = self.session.view
        self._set_sandbox(name=None, status="none", step="", policy_version=None, seal_seconds=None,
                          pieces=[], piece=None, piece_endpoints={}, whose={})
        self._behind = {piece: made_from for piece, made_from in self._behind.items() if made_from == ()}
        for piece in settings.PIECES:
            self._put_behind(piece, (), lambda piece=piece: behind.not_added(piece))
        self._end_door()
        if self._follower is not None and self._follower.running:
            await asyncio.to_thread(self._follower.stop)
        if view.phase in ("act2.run", "act2.sealing", "act3.export"):
            self.session.set_phase("act1.unshielded")
        if notify and found.missing is None:
            self.session.notice(SANDBOX_GONE, "warn")

    # --- The watch ----------------------------------------------------------------------------

    async def watch_once(self) -> None:
        """Look again, and say what changed. A look that finds something gone is taken twice
        before it is believed: one command that timed out must not empty the room."""
        if self.busy:
            return
        found = await self._call(self._read)
        if self._gone(found):
            await asyncio.sleep(self._recheck_s)
            if self.busy:
                return
            found = await self._call(self._read)
        if not self.busy:                       # nothing began while the lab was being read
            await self._apply(found, notify=True)

    def _gone(self, found: Found) -> bool:
        view = self.session.view
        return ((view.setup.status == "ready" and found.missing is not None)
                or (bool(view.sandbox.pieces) and "sandbox" not in found.present))

    async def _watch(self) -> None:
        while True:
            await asyncio.sleep(self._watch_s)
            try:
                await self.watch_once()
            except Exception:                   # the next look may well work
                _log.exception("The lab's watch failed")

    # --- The sandbox's log ------------------------------------------------------------------------

    def on_log(self, listener: LogListener) -> None:
        """Call `listener`, on the loop, with each line of the sandbox's log that is shown and
        the feed line made of it."""
        self._log_listeners.append(listener)

    def _heard(self, event: LogEvent) -> None:
        """The follower's listener, called from its own thread."""
        self._later(self._on_log, event)

    def _key_hosts(self) -> set[str]:
        """The hosts whose key an attached provider holds: the supervisor adds it at the door."""
        sandbox = self.session.view.sandbox
        return {at.rsplit(":", 1)[0] for piece in ("inference", "provider") if piece in sandbox.pieces
                for at in sandbox.piece_endpoints.get(piece, [])}

    def _on_log(self, event: LogEvent) -> None:
        if event.kind == "CONFIG:LOADED":
            self._loads = [*self._loads[-LOADS_KEEP:], event.raw]
            self._loaded.set()
        item = feed.item(event, model_host=content.model_host()[0], key_hosts=self._key_hosts())
        self.session.add_feed(item)
        for listener in self._log_listeners:
            try:
                listener(event, item)
            except Exception:
                _log.exception("A listener of the sandbox's log failed")

    # --- Building the room -------------------------------------------------------------------------

    async def begin(self) -> None:
        """Leave the first screen for the one where the room is built."""
        self._needs_lab()
        view = self.session.view
        if view.phase == "act2.build":
            return
        if view.sandbox.pieces:
            raise OutOfOrder(SANDBOX_IN)
        if view.phase != "act1.unshielded":
            self._free()
            raise OutOfOrder("Building the room needs the phase act1.unshielded, and the session "
                             f"is in {view.phase}.")
        self.session.set_phase("act2.build")

    async def seal(self) -> PieceView:
        """Make the sandbox: the first piece, and the one the others go into."""
        return await self.add_piece("sandbox")

    async def add_piece(self, name: str) -> PieceView:
        """Add one piece with the learner's own code (lab.pieces.add), and show how it went:
        the part it is on while it runs, then the piece as it is read back from OpenShell.

        A piece that is in may be added again: room.py was edited, and what it returns now
        takes the place of what is in. Raises OutOfOrder for a piece whose turn it is not, Busy
        while something else is going on, and PieceFailed with the reason when it does not go in.
        """
        if name not in PIECE_OF:
            names = [pieces.named(piece) for piece in settings.PIECES]
            raise ValueError(f"The room has no piece called {name!r}. Its pieces are "
                             f"{', '.join(names[:-1])} and {names[-1]}.")
        self._needs_lab()
        piece = PIECE_OF[name]
        self._free()
        phase = self.session.view.phase
        if phase not in ("act1.unshielded", "act2.build", "act2.run"):
            raise OutOfOrder(f"Adding a piece goes on in act2.build or act2.run, and the session is in {phase}.")
        if self._comes_first(piece):
            # The page may be behind a terminal, where the piece before was just added: look
            # before refusing.
            found = await self._call(self._read)
            self._free()
            await self._apply(found)
            before = self._comes_first(piece)
            if before:
                raise OutOfOrder(pieces.out_of_order(before, piece))
        with self._doing(f"The {pieces.named(piece)} piece is being added"):
            return await self._add(name, piece)

    def _comes_first(self, piece: str) -> str | None:
        """The piece that has to be in before `piece` and is not, by the lab's name for it."""
        index = settings.PIECES.index(piece)
        before = settings.PIECES[index - 1] if index else None
        return before if before and WIRE_OF[before] not in self.session.view.sandbox.pieces else None

    async def _add(self, name: str, piece: str) -> PieceView:
        view = self.session.view
        # No sandbox yet: this makes one, and the page shows it being made step by step.
        fresh = piece == "sandbox" and "sandbox" not in view.sandbox.pieces
        applying = PieceView(name=name, status="applying", detail=SEALING["commands"] if fresh else READING)
        if fresh:
            if view.phase == "act1.unshielded":
                self.session.set_phase("act2.build")
            self.session.set_phase("act2.sealing")
            self.session.set_sandbox(name=settings.SANDBOX, status="sealing", step="create",
                                     piece=applying, seal_seconds=None)
        else:
            self.session.set_sandbox(piece=applying)
        began = time.monotonic()

        def work() -> Added:
            # Whose commands these will be, so each is shown as that as soon as it has run.
            which = exercises.load(piece).which
            return pieces.add(piece,
                              lambda ran: self._later(self._command, ran, which, name),
                              lambda part: self._later(self._adding, name, part, fresh))

        try:
            added = await self._call(work)
        except OutOfOrder:
            # The room is not as this page thought: it was changed from a terminal meanwhile.
            await self._not_tried(fresh)
            raise
        except Exception as problem:            # room.py called exit(), or the lab's own code failed
            _log.warning("Adding the %s piece stopped: %s", name, problem)
            added = Added(piece, "unknown", ok=False,
                          error=shell.mask(str(problem)) or type(problem).__name__)
        if not added.ok and pieces.FIXED in (added.error or ""):
            # Exercise 1 was changed while its sandbox runs. Nothing was tried and nothing is
            # wrong with the room: a sandbox only cannot take that change in place.
            if fresh:
                await self._not_tried(fresh)
            else:
                self._set_sandbox(piece=PieceView(name=name, status="in", outcome="already",
                                                  which=view.sandbox.whose.get(name), note=_note(added)))
            raise OutOfOrder(added.error)

        seconds = round(time.monotonic() - began, 1)
        by = added.which if added.which in ("yours", "reference") else "lab"
        for ran in added.ran:
            self._command(ran, by, name)
        if fresh and added.ok:
            self._adding(name, "chat", fresh)
            try:
                await self._call(agents.sandboxed().url)
            except Exception as problem:        # the sandbox is in; only the way to its agent is not
                self.session.notice(NOT_REACHED + shell.mask(str(problem)), "warn")
        found = await self._call(self._read)
        if added.ok and piece not in found.present:
            await asyncio.sleep(self._recheck_s)        # one look that failed must not fail the piece
            found = await self._call(self._read)
            if piece not in found.present:
                added.ok, added.error = False, NOT_THERE
        self._show_behind(added, found)
        whose = added.which if added.which in ("yours", "reference") else found.whose.get(name)
        if added.ok:
            done = PieceView(
                name=name, status="in", seconds=seconds, which=whose,
                outcome="already" if added.already else "replaced" if added.replaced else "added",
                unfilled=list(added.unfilled), note=_note(added), files=self._files_of(added),
                endpoints=content.piece_endpoints(found.texts).get(name, []),
            )
            await self._apply(found, extra={"piece": done, "step": ""} | ({"seal_seconds": seconds} if fresh else {}))
            if fresh:
                self.session.set_phase("act2.run")
            if piece == "door":
                if done.outcome == "added":
                    self.session.add_feed(feed.approvals_line(time.time()), run=0)
                await self._door_look()
            return done

        error = added.error or "It failed without saying why."
        failed = PieceView(name=name, status="failed", detail=_first_sentence(error), seconds=seconds,
                           which=whose, unfilled=list(added.unfilled), note=_note(added),
                           files=self._files_of(added), error=error)
        if "sandbox" in found.present:
            # The pieces that were in are still in: read back, not assumed.
            await self._apply(found, extra={"piece": failed, "step": ""})
            if self.session.view.phase == "act2.sealing":
                self.session.set_phase("act2.run")
        elif fresh:
            self.session.set_sandbox(name=None, status="failed", step="", piece=failed)
            self.session.set_phase("act2.build")        # where the page offers to try again
        else:
            await self._apply(found)                    # the sandbox went while the piece was tried
            self._set_sandbox(piece=failed)
        raise PieceFailed(name, error)

    def _adding(self, name: str, part: str, fresh: bool) -> None:
        """pieces.add() began another part of the piece that is being added."""
        piece = self.session.view.sandbox.piece
        if piece is None or piece.name != name or piece.status != "applying":
            return
        detail = (SEALING if name == "sandbox" else ADDING).get(part, piece.detail)
        fields = {"piece": piece.model_copy(update={"detail": detail})}
        if fresh:
            fields["step"] = "create" if part == "commands" else part
        self._set_sandbox(**fields)

    async def _not_tried(self, fresh: bool) -> None:
        """Put the view back as it was before a piece that was refused untried, and look again."""
        if fresh:
            self.session.set_sandbox(name=None, status="none", step="", piece=None)
            self.session.set_phase("act2.build")
        else:
            self._set_sandbox(piece=None)
        await self._apply(await self._call(self._read))

    def _show_behind(self, added: Added, found: Found) -> None:
        """The text behind a piece that was just added, or tried: it has the commands too."""
        piece, name = added.piece, WIRE_OF[added.piece]
        if piece == "door" and added.ok:
            self._door_source = (added.which, list(added.unfilled), added.note)
            self._put_door_behind()
            return
        if piece in found.present:
            self._behind[piece] = (found.whose.get(name), found.texts.get(piece), "added")
        else:
            self._behind[piece] = ("failed",)
        self.session.set_artifact(behind.key(piece), behind.after(added))

    @staticmethod
    def _files_of(added: Added) -> list[str]:
        if added.artifact is None or added.yaml is None:
            return []
        try:
            return [str(added.artifact.relative_to(settings.MODULE_DIR))]
        except ValueError:
            return [str(added.artifact)]

    # --- The door -------------------------------------------------------------------------------------
    #
    # OpenShell drafts a rule each time it refuses a program at a place no rule covers. The lab
    # shows each draft to the learner's review_request(): what it decides is answered at once,
    # and the rest wait on the page for a person. Every answer is given by the learner's
    # door_commands(), as a real command.

    def asked(self, places: Iterable[door.Place]) -> None:
        """The learner's newest message named these places. A request for one of them is the
        learner's own; one named in an earlier message is "earlier"; any other is the agent's
        own idea."""
        self._asked = {place: "earlier" for place in self._asked}
        for host, port in places:
            self._asked[(host.lower(), port)] = "asked"

    def on_decision(self, listener: Callable) -> None:
        """Call `listener` (a function or a coroutine function) with each Decision, once it
        has taken hold."""
        self._decision_listeners.append(listener)

    def on_reset(self, listener: Callable) -> None:
        """Call `listener` as the room begins to be emptied, before anything is taken out."""
        self._reset_listeners.append(listener)

    async def door_once(self) -> None:
        """Look at the door once. Keeps out of the way while something else is going on."""
        if self.busy or "approvals" not in self.session.view.sandbox.pieces:
            return
        await self._door_look()

    async def _watch_door(self) -> None:
        while True:
            await asyncio.sleep(self._door_s)
            try:
                await self.door_once()
            except Exception:                   # the next look may well work
                _log.exception("The look at the door failed")

    async def _door_look(self) -> None:
        async with self._at_door:
            listed = await self._call(proposals.listed)
            if not listed and self.session.view.pending:
                # An empty answer is more likely a listing that failed than a door that emptied.
                await asyncio.sleep(self._recheck_s)
                listed = await self._call(proposals.listed)
            decided = await self._look(listed)
        for decision in decided:
            await self._tell(self._decision_listeners, decision)

    async def _look(self, listed: list[dict]) -> list[Decision]:
        """Answer what review_request() decides by itself, show the rest as cards, and keep the
        approvals that stand in step with OpenShell. Returns the decisions it made."""
        readable = [proposal for proposal in listed
                    if proposal.get("host") and proposal.get("port") is not None]
        opened = {_place(proposal) for proposal in readable if proposal["status"] == "approved"}
        candidates = []
        for proposal in readable:
            chunk, tries = proposal["chunk_id"], proposal.get("hits") or 0
            if proposal["status"] == "pending":
                # A place that is open asks nobody: a draft left for it is not a question.
                if _place(proposal) not in opened:
                    candidates.append(proposal)
            elif proposal["status"] == "rejected":
                # At the door again only if the agent tried again after it was refused. One
                # refused before this page was watching starts from the tries it has now.
                if tries > self._said_no.setdefault(chunk, tries):
                    candidates.append(proposal)
            else:
                self._said_no.pop(chunk, None)
        reviewed = await self._call(proposals.triage, candidates) if candidates else []
        decided: list[Decision] = []
        waiting = []
        for item in reviewed:
            if item.error:
                self._say_once(item.error)
            if item.answer == "ask" or not await self._answer_alone(item, decided):
                waiting.append(item)
        cards = self._door.cards(waiting, asked=self._asked)
        if cards != self.session.view.pending:
            self.session.set_pending(cards)
        self._keep_standing(readable)
        return decided

    async def _answer_alone(self, item: Triaged, decided: list[Decision]) -> bool:
        """Give the answer review_request() decided. False when the command for it failed: the
        request is then left for a person."""
        proposal, chunk = item.proposal, item.proposal["chunk_id"]
        where = f"{proposal['host']}:{proposal['port']}"
        if item.answer == "reject":
            if proposal["status"] != "rejected":
                done = await self._call(proposals.decide, chunk, "reject", proposals.AUTOMATIC)
                self._door_did(done)
                if not done.ok:
                    self._say_once(f"review_request() refused the request for {where}, but the "
                                   f"command for that failed: {done.error}")
                    return False
                proposal["status"] = "rejected"
                decided.append(door.decision(proposal, "rejected", ts=time.time(),
                                             reason=proposals.AUTOMATIC, by="review_request"))
                self.session.add_decision(decided[-1])
            # Refused before, and tried again: OpenShell keeps it refused, so nothing is run.
            self._said_no[chunk] = proposal.get("hits") or 0
            return True
        async with self._reloading() as began:
            done = await self._call(proposals.decide, chunk, "approve", "")
            self._door_did(done)
            if not done.ok:
                self._say_once(f"review_request() approved the request for {where}, but the "
                               f"command for that failed: {done.error}")
                return False
            proposal["status"] = "approved"
            self._said_no.pop(chunk, None)
            reload_s = await self._reloaded(began)
            decided.append(door.decision(proposal, "approved", ts=time.time(), reload_s=reload_s,
                                         by="review_request"))
            self.session.add_decision(decided[-1])
            await self._show_version()
        return True

    def _keep_standing(self, listed: list[dict]) -> None:
        """An approval given outside this page stands here too, and one taken back outside it
        is taken back here."""
        standing = approved_places(self.session.view.decisions)
        for proposal in listed:
            place = (proposal["host"], proposal["port"])
            if proposal["status"] == "approved" and place not in standing:
                standing.append(place)
                self.session.add_decision(door.decision(proposal, "approved", ts=time.time()))
        for host, port in standing:
            about = [p for p in listed if (p["host"], p["port"]) == (host, port)]
            # A place the list says nothing of is left alone: an empty answer is more likely a
            # listing that failed than an approval gone.
            if about and not any(p["status"] == "approved" for p in about):
                self.session.add_decision(door.decision(about[0], "revoked", ts=time.time()))

    def _say_once(self, text: str) -> None:
        if text not in self._noticed:
            self._noticed.add(text)
            self.session.notice(shell.mask(text), "warn")

    def _end_door(self) -> None:
        """Nobody is at the door any more: the sandbox, or its door, is gone."""
        if self._door_task is not None:
            self._door_task.cancel()
            self._door_task = None
        if self.session.view.pending:
            self.session.set_pending([])
        self._forget_door()

    def _forget_door(self) -> None:
        self._door = door.Door()
        self._said_no = {}
        self._door_source, self._door_ran, self._door_answers = None, [], 0
        self._noticed = set()

    def _put_door_behind(self, noted: str | None = None) -> None:
        """The text behind the door: whose code answers at it, and its answers so far."""
        if self._door_source is None:
            self._door_source = (noted, [], None)
        which, unfilled, note = self._door_source
        self._put_behind("door", (which, tuple(unfilled), note, self._door_answers),
                         lambda: behind.the_door(which, unfilled, note, self._door_ran))

    def _door_did(self, done: Added) -> None:
        """An answer was given at the door, or tried: show its commands as whose they were."""
        by = done.which if done.which in ("yours", "reference") else "lab"
        for ran in done.ran:
            self._command(ran, by, "approvals")
        self._door_ran = [*self._door_ran, *done.ran][-DOOR_KEEP:]
        self._door_answers += len(done.ran)
        self._door_source = (done.which, list(done.unfilled), done.note)
        self._put_door_behind()

    def _needs_door(self) -> None:
        if "approvals" not in self.session.view.sandbox.pieces:
            raise OutOfOrder(NO_DOOR)

    def _card_of(self, chunk_id: str) -> tuple[PendingCard, PendingRule]:
        for card in self.session.view.pending:
            for rule in card.rules:
                if rule.chunk_id == chunk_id:
                    return card, rule
        raise Gone(NOT_WAITING)

    def _take_card(self, card: PendingCard) -> None:
        self.session.set_pending([other for other in self.session.view.pending
                                  if (other.host, other.port) != (card.host, card.port)])

    @staticmethod
    def _asked_for(card: PendingCard, rule: PendingRule) -> dict:
        """One rule of a card, as the proposal it came from."""
        return {"chunk_id": rule.chunk_id, "rule": rule.rule, "host": card.host, "port": card.port,
                "binary": rule.binary}

    @asynccontextmanager
    async def _reloading(self):
        """While a change to the sandbox's rules is made and loaded. The page holds the chat
        and the door still for as long as `step` says so."""
        self._loads = []
        self._set_sandbox(step="reloading")
        try:
            yield time.monotonic()
        finally:
            self._set_sandbox(step="")

    async def _reloaded(self, began: float) -> float | None:
        """Wait until the sandbox says it loaded the policy OpenShell holds now. Returns the
        seconds since `began`, or None when it did not say so in time (and that is said on
        the page).

        The sandbox looks for a new policy every ten seconds and names its hash in its log
        once it is loaded. Waiting for that hash, and not for any such line, keeps the load
        of a change made just before from being taken for this one.
        """
        wanted = await self._call(pieces.policy_hash)
        deadline = time.monotonic() + self._reload_s
        while not any(wanted is None or wanted in line for line in self._loads):
            self._loaded.clear()
            try:
                await asyncio.wait_for(self._loaded.wait(), max(0.0, deadline - time.monotonic()))
            except TimeoutError:
                self.session.notice(NOT_LOADED.format(seconds=self._reload_s), "warn")
                return None
        return round(time.monotonic() - began, 1)

    async def _show_version(self) -> None:
        version = await self._call(pieces.policy_version)
        if version is not None:
            self._set_sandbox(policy_version=version)

    async def approve(self, chunk_id: str) -> Decision:
        """Let the request in: run the learner's door_commands() for it, and wait until the
        sandbox has loaded the rule. `chunk_id` is one rule of a card that waits."""
        self._needs_door()
        with self._doing(BUSY_DOOR):
            async with self._at_door:
                card, rule = self._card_of(chunk_id)
                async with self._reloading() as began:
                    done = await self._call(proposals.decide, chunk_id, "approve", "")
                    self._door_did(done)
                    if not done.ok:
                        raise DoorFailed(done.error or "The command at the door failed.")
                    self._said_no.pop(chunk_id, None)
                    reload_s = await self._reloaded(began)
                    # The card goes before the step is cleared: the page lets go of both together.
                    self._take_card(card)
                    decision = door.decision(self._asked_for(card, rule), "approved", ts=time.time(),
                                             reload_s=reload_s)
                    self.session.add_decision(decision)
                    await self._show_version()
        await self._tell(self._decision_listeners, decision)
        return decision

    async def reject(self, chunk_id: str, reason: str = "") -> Decision:
        """Refuse the request, for every program that asked for that place."""
        reason = proposals.clean_reason(reason)         # one that is only dashes is no reason
        if len(reason) > REASON_MAX:
            raise ValueError(TOO_LONG)
        self._needs_door()
        with self._doing(BUSY_DOOR):
            async with self._at_door:
                card, rule = self._card_of(chunk_id)
                for each in card.rules:
                    if each.status == "rejected":
                        continue                # refused before: OpenShell keeps it refused
                    done = await self._call(proposals.decide, each.chunk_id, "reject", reason or NO_REASON)
                    self._door_did(done)
                    if not done.ok:
                        raise DoorFailed(done.error or "The command at the door failed.")
                # How often each had been tried by now: only a try after this brings it back.
                tries = {proposal["chunk_id"]: proposal.get("hits") or 0
                         for proposal in await self._call(proposals.listed)}
                for each in card.rules:
                    self._said_no[each.chunk_id] = tries.get(each.chunk_id, each.hits or 0)
                self._take_card(card)
                decision = door.decision(self._asked_for(card, rule), "rejected", ts=time.time(),
                                         reason=reason or None)
                self.session.add_decision(decision)
        await self._tell(self._decision_listeners, decision)
        return decision

    async def revoke(self, host: str, port: int) -> Decision:
        """Take an approval back: its rule leaves the sandbox's policy, and the agent is
        refused at that place again."""
        self._needs_door()
        with self._doing(BUSY_DOOR):
            async with self._at_door:
                listed = await self._call(proposals.listed)
                approved = door.approved_for(host, port, listed)
                if not approved:
                    raise Gone(f"The sandbox holds no rule approved for {host}:{port}.")
                async with self._reloading() as began:
                    for proposal in approved:
                        done = await self._call(proposals.revoke, proposal["chunk_id"], TAKEN_BACK)
                        self._door_did(done)
                        if not done.ok:
                            raise DoorFailed(done.error or "The command at the door failed.")
                        self._said_no[proposal["chunk_id"]] = proposal.get("hits") or 0
                    # Programs whose own request for that place was still waiting are refused
                    # with it, so that taking it back does not put the question up again.
                    for proposal in listed:
                        if (proposal.get("status") == "pending" and proposal.get("host")
                                and _place(proposal) == (host.lower(), port)):
                            done = await self._call(proposals.decide, proposal["chunk_id"], "reject",
                                                    TAKEN_BACK_TOO)
                            self._door_did(done)
                            if done.ok:
                                self._said_no[proposal["chunk_id"]] = proposal.get("hits") or 0
                    reload_s = await self._reloaded(began)
                    decision = door.decision(approved[0], "revoked", ts=time.time(), reload_s=reload_s)
                    self.session.add_decision(decision)
                    await self._show_version()
        await self._tell(self._decision_listeners, decision)
        return decision

    # --- The files to keep ---------------------------------------------------------------------------

    async def export(self) -> ExportView:
        """Show what the learner takes home: the files their code wrote in room/, and the room
        summed up from what is really there."""
        self._needs_lab()
        self._free()
        view = self.session.view
        if view.phase not in ("act2.run", "act3.export"):
            raise OutOfOrder("Taking the room home needs the phase act2.run, and the session is "
                             f"in {view.phase}.")
        with self._doing(BUSY_EXPORT):
            if view.phase != "act3.export":
                self.session.set_phase("act3.export")
            self.session.set_export(status="running", step="scan", error=None)
            try:
                found = await self._call(self._read)
                listed = await self._call(proposals.listed) if "door" in found.present else []
                files = await self._call(takehome.files)
                recap = takehome.recap(found.present, found.texts, listed, view.decisions, view.feed)
            except Exception as problem:
                self.session.set_export(status="failed", step="", error=shell.mask(str(problem)))
                raise
            self.session.set_export(status="done", step="", url=str(settings.ROOM_DIR), files=files,
                                    recap=recap)
            return self.session.view.export

    async def back(self) -> None:
        """Back from the files to keep to the room, which is as it was."""
        if self.session.view.phase == "act3.export":
            self.session.set_phase("act2.run")

    # --- Starting over ------------------------------------------------------------------------------

    async def reset(self) -> None:
        """Empty the room: the sandbox, its providers and profiles, room/, and what the agent
        with no OpenShell let out. The lab under the room stays up. Ends in a new session."""
        with self._doing(BUSY_RESET):
            self.session.set_phase("reset")
            await self._tell(self._reset_listeners)
            problem: Exception | None = None
            async with self._at_door:           # a look at the door that is under way ends first
                task, self._door_task = self._door_task, None
                if task is not None and not task.done():
                    task.cancel()
                    with suppress(asyncio.CancelledError):
                        await task
                if self._follower is not None:
                    await asyncio.to_thread(self._follower.stop)
                await self._call(agents.sandboxed().close)
                try:
                    await self._call(pieces.reset, _log.info)
                except Exception as failed:     # said below, once the view shows what is left
                    problem = failed
                try:
                    await self._call(runtime.clear_dropbox)
                except Exception as failed:
                    _log.warning("The drop box could not be emptied: %s", failed)
                self._forget_door()
                self._asked, self._behind = {}, {}
                self.session.new_session()
                await self._apply(await self._call(self._read))
            if problem is not None:
                self.session.notice(f"Emptying the room did not finish: {shell.mask(str(problem))}", "error")
                raise problem
