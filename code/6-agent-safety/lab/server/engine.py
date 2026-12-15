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
import itertools
import logging
import time
from collections import OrderedDict
from collections.abc import Callable
from contextlib import suppress
from dataclasses import dataclass, field

from .. import agents, pieces, preflight, proposals, runtime, settings, shell
from ..oslog import LogEvent
from ..proposals import Triaged
from ..shell import Ran
from . import behind, content, door, feed
from .bus import EventBus
from .session import Session
from .views import WIRE_OF, CheckView, CommandView, FeedItem, SetupStep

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
AGAIN = " Set the lab up again to bring it back."
SANDBOX_GONE = ("The sandbox is gone: it was deleted outside this page. The room is empty again. "
                "Add the sandbox to build it again.")

OUTPUT_HEAD, OUTPUT_TAIL = 2000, 5000       # characters of a long output kept at each end
STEP_LINES = 400                            # lines kept for one step of setup
RECENT = 128                                # commands whose ids are remembered, to change them

LogListener = Callable[[LogEvent, FeedItem], None]


class Busy(RuntimeError):
    """The lab is in the middle of something else. The message says what."""


@dataclass
class Found:
    """What is really there, read in one go from Docker, OpenShell and the lab's notes."""

    status: dict
    present: list[str] = field(default_factory=list)       # the lab's names of the pieces in
    whose: dict[str, str] = field(default_factory=dict)    # the page's piece name -> whose code
    texts: dict[str, str | None] = field(default_factory=dict)     # lab piece -> the file it wrote
    version: int | None = None
    listed: list[dict] = field(default_factory=list)       # every proposal at the door
    waiting: list[Triaged] = field(default_factory=list)   # the ones not answered yet, reviewed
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
                 recheck_s: float = 2.0) -> None:
        self.session = session
        self.bus = bus
        # What the lab is in the middle of, in words; None when it is free. One change to the
        # lab at a time: while this is set the watch keeps out of the way.
        self.busy: str | None = None
        self._watch_s = watch_s
        self._recheck_s = recheck_s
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
        for task in (self._watch_task, self._setup_task):
            if task is not None and not task.done():
                task.cancel()
                with suppress(asyncio.CancelledError):
                    await task
        self._watch_task = self._setup_task = None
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
        if self.busy:
            raise Busy(f"{self.busy}. Wait for it to finish.")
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
                self.session.set_twin(status="failed", detail=shell.mask(str(problem)))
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
        await self._apply(await self._call(self._read))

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
        if "door" in found.present:
            found.listed = proposals.listed()
            found.waiting = proposals.triage(
                [proposal for proposal in found.listed if proposal["status"] == "pending"])
        return found

    async def _apply(self, found: Found, notify: bool = False) -> None:
        """Change the view to match what was found, publishing only what differs. With
        `notify`, something that has gone since the last look is also said in a notice."""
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
            self._show_sandbox(found)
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

    def _show_sandbox(self, found: Found) -> None:
        view = self.session.view
        appeared = not view.sandbox.pieces
        self._set_sandbox(
            name=settings.SANDBOX, status="ready", pieces=[WIRE_OF[piece] for piece in found.present],
            whose=found.whose, piece_endpoints=content.piece_endpoints(found.texts),
            policy_version=found.version, **({"step": "", "piece": None} if appeared else {}))
        for piece in settings.PIECES:
            which, text = found.whose.get(WIRE_OF[piece]), found.texts.get(piece)
            if piece not in found.present:
                self._put_behind(piece, (), lambda piece=piece: behind.not_added(piece))
            elif self._behind.get(piece, ())[:2] != (which, text):
                # Not the text made when the piece was added from this page: that one has the
                # commands too, and stands until whose code or the file changes.
                self._put_behind(piece, (which, text),
                                 lambda piece=piece, which=which, text=text: behind.standing(piece, which, text))
        if view.phase in ("act1.unshielded", "act2.build"):
            self.session.set_phase("act2.run")
        if "door" in found.present:
            self._show_door(found)
        elif view.pending:
            self.session.set_pending([])
        if self._follower is None:
            self._follower = feed.LogFollower(self._heard)
        if not self._follower.running:
            self._follower.start()

    def _show_door(self, found: Found) -> None:
        """The requests still waiting for a person, and the approvals that stand."""
        view = self.session.view
        cards = self._door.cards([item for item in found.waiting if item.answer == "ask"],
                                 asked=self._asked)
        if cards != view.pending:
            self.session.set_pending(cards)
        standing = approved_places(view.decisions)
        for proposal in found.listed:
            place = (proposal["host"], proposal["port"])
            if proposal["status"] == "approved" and place not in standing:
                standing.append(place)
                self.session.add_decision(door.decision(proposal, "approved", ts=time.time()))
        for host, port in standing:
            about = [p for p in found.listed if (p["host"], p["port"]) == (host, port)]
            # Taken back outside this page. A place the list says nothing of is left alone:
            # an empty answer is more likely a listing that failed than an approval gone.
            if about and not any(p["status"] == "approved" for p in about):
                self.session.add_decision(door.decision(about[0], "revoked", ts=time.time()))

    async def _show_no_sandbox(self, found: Found, notify: bool) -> None:
        """The sandbox that was there is gone: the room is empty again."""
        view = self.session.view
        self._set_sandbox(name=None, status="none", step="", policy_version=None, seal_seconds=None,
                          pieces=[], piece=None, piece_endpoints={}, whose={})
        for piece in settings.PIECES:
            self._put_behind(piece, (), lambda piece=piece: behind.not_added(piece))
        if view.pending:
            self.session.set_pending([])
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
        """The hosts whose key an attached provider holds: the Supervisor adds it at the door."""
        sandbox = self.session.view.sandbox
        return {at.rsplit(":", 1)[0] for piece in ("inference", "provider") if piece in sandbox.pieces
                for at in sandbox.piece_endpoints.get(piece, [])}

    def _on_log(self, event: LogEvent) -> None:
        item = feed.item(event, model_host=content.model_host()[0], key_hosts=self._key_hosts())
        self.session.add_feed(item)
        for listener in self._log_listeners:
            try:
                listener(event, item)
            except Exception:
                _log.exception("A listener of the sandbox's log failed")
