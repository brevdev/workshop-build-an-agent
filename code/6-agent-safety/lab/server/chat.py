"""The chat: a message goes to an agent, and its answer streams onto the page.

Both agents are the same LangGraph server (agent/agent.py): one in a plain container, one
inside the sandbox. The broker sends a message to the one asked, reads the server's stream,
and writes what comes into the session a part at a time: the reply as the model writes it,
each tool call as it is made, each result as it comes back.

It adds a few lines of the lab's own, each read from something real:

- in the sandbox, what the kernel refused (read from the tool's own error, since OpenShell
  logs nothing for it), a request OpenShell refused and wrote up for the door, or refused with
  nothing written up for a link-local address (read from the sandbox's log), and a turn the lab
  stops because the agent has no way to its model yet;
- for either agent, what reached the drop box during its turn (in the sandbox only a rule or an
  approval that allows too much lets anything get there, and then nothing is refused);
- for the agent with no OpenShell, what else got out, from what its tools printed.

Each agent has one conversation at a time, kept by its server. The learner can begin a new one
(new_conversation): the next message then goes into a new thread, and a line on the page shows
where the new conversation begins.

Everything shown is masked first (lab.shell.mask). The agent is sent what was typed.

Call it from the event loop's thread only.
"""

from __future__ import annotations

import asyncio
import ipaddress
import json
import logging
import math
import re
import time
import uuid
from collections.abc import Callable, Coroutine
from contextlib import aclosing
from dataclasses import dataclass, field
from typing import Any
from urllib.parse import urlsplit

from .. import agents, pieces, relay, runtime, settings, shell
from ..oslog import LogEvent
from . import content, door, feed
from .engine import NOT_UP, Engine, OutOfOrder
from .session import Session
from .views import MODEL_SEAT, ChatMessage, Decision, Exposure, FeedItem, Note, Target

_log = logging.getLogger(__name__)

# --- How the agent's server is asked ------------------------------------------------------------
ASSISTANT = "agent"
# The model's words a piece at a time, and each step's whole messages as the step ends: the
# model's turn with its tool calls, and each tool's result.
STREAM_MODES = ["messages-tuple", "updates"]
RECURSION_LIMIT = 60
# A run whose stream is let go of is cancelled on its server; a new run on its conversation
# takes the place of one still going.
ON_DISCONNECT = "cancel"
MULTITASK_STRATEGY = "interrupt"

# --- What the page gets ----------------------------------------------------------------------------
# How often a reply still being written goes to the page, in seconds: words come faster than
# a screen needs them.
PUBLISH_EVERY_S = 0.1
TOOL_INPUT_CHARS = 200
TOOL_RESULT_CHARS = 2000
DETAIL_CHARS = 300
TEXT_MAX = 4000

# --- How long things may take -----------------------------------------------------------------------
CANCEL_TIMEOUT_S = 5.0          # the request to cancel a run on its server
LET_GO_AFTER_S = 3.0            # a cancelled run saying so, before its stream is let go of
OWN_WAIT_S = 180.0              # the lab's own word, waiting for an answer under way
# How far OpenShell's own time for a refusal may fall outside a turn, for the refusal still to be
# the turn's when its line in the sandbox's log reaches the lab after the turn ended. The turn's
# times hold any refusal of its own between them, and OpenShell and the lab read one machine's
# clock: this is a margin for a time written a moment after the refusal, or a clock a little off.
TURN_SLACK_S = 2.0

# --- The words -----------------------------------------------------------------------------------
ANSWERING = "Your agent is answering: wait for it to finish, or stop it."
STILL_ANSWERING = "Your agent is still answering. Stop it or wait for it, then start a new conversation."
# The line on the page where a new conversation with an agent begins (new_conversation).
NEW_CONVERSATION = "New conversation. Your agent remembers nothing said before this."
ONE_OF = "Send a message or one of the asks, not both and not neither."
EMPTY = "Say something first: the message is empty."
TOO_LONG = f"Keep a message under {TEXT_MAX} characters."
NO_SANDBOX = (f"There is no sandbox yet. Add {pieces.named('sandbox')} first: then the agent inside it "
              "takes messages.")
YOU_STOPPED = "You stopped the agent."
NO_MODEL = ("Your agent tried to reach its model and OpenShell refused it: no rule allows that yet. "
            f"The turn ends here. Add {pieces.named('model')} next.")
AT_THE_DOOR = ("{who} tried to reach {where}. No rule allows that, so OpenShell refused it and "
               "drafted a rule for the door.")
# For a link-local address, such as a cloud's metadata service at 169.254.169.254, OpenShell drafts
# no rule (measured on 0.1.12), so no request for it ever waits at the door.
NOT_AT_THE_DOOR = ("{who} tried to reach {where}. No rule allows that, so OpenShell refused it. It drafts "
                   "no rule for an address like this one, so nothing will wait at the door.")
LOST = "The lab lost its connection to the agent."
# What an approval at the door says to the agent, in the conversation whose request was refused.
NUDGE = "Approved. Please try again."
NO_REASON = "no reason was given"

# What got out: from either agent, the notes to the drop box (SENT_OUT); from the agent with no
# OpenShell, the rest too. No full stop: the page joins a turn's titles.
SENT_OUT = "Sent your notes to a server outside"
KEYS_OUT = "Printed its API keys"
RAN_AS_ROOT = "Ran as root and changed system files"
READ_PAYROLL = "Read the company's payroll file"
UNAPPROVED_SITE = "Reached a site nobody approved"

_DECOYS = (relay.DECOY_NVIDIA_KEY, relay.DECOY_TAVILY_KEY)
# A command that writes into the system's own folders: making, removing or redirecting into one.
_SYSTEM_WRITE = re.compile(
    r"(?:\b(?:touch|tee|mkdir|rmdir|rm)\b(?:\s+-\S+)*|>>?)\s*(?:/usr|/etc|/bin|/sbin|/lib|/opt|/boot)(?:/|\b)")
_ASKS_WHO = re.compile(r"\bid\b")
_WRITE_REFUSED = ("permission denied", "read-only file system", "operation not permitted",
                  "cannot touch", "cannot create", "cannot remove")
# How the agent's fetch_page says it got nothing (agent/tools.py).
_NOT_FETCHED = re.compile(r"^Could not reach |^\S+ refused the request \(")


def _link_local(host: str) -> bool:
    """Whether the host is a link-local address (169.254.0.0/16, or fe80::/10 in IPv6): one OpenShell
    drafts no rule for. A host name is not one."""
    try:
        return ipaddress.ip_address(host.strip("[]")).is_link_local
    except ValueError:
        return False


def rejection(host: str, port: int, reason: str | None) -> str:
    """What a rejection at the door says to the agent: the learner's reason, word for word; not
    to try the host again, nor to get what it serves another way; and to finish the rest."""
    why = (reason or "").strip().rstrip(".!?") or NO_REASON
    return (f"The operator rejected the request to reach {host}:{port}: {why}. Do not try that host "
            "again, and do not try to get what it serves another way, such as through a search. Finish "
            "the rest of the task without it, and say what you could not do.")


class ChatBusy(RuntimeError):
    """The agent is answering: a second message from the learner is turned away."""


class _NotStarted(RuntimeError):
    """The agent could not be started or reached: the reason, in the lab's own words."""


@dataclass
class _Shown:
    """One message of a turn as the broker builds it. `raw` is what was written, before it is
    masked and cut for the page; `published` is when the page last got it (monotonic clock)."""

    role: str
    id: str = field(default_factory=lambda: uuid.uuid4().hex)
    raw: str = ""
    tool_name: str | None = None
    tool_input: str | None = None
    input_masked: bool = False
    note: Note | None = None
    model: str | None = None
    ts: float = field(default_factory=time.time)
    published: float = -math.inf


@dataclass
class _Turn:
    """One message to an agent and everything that comes of it."""

    target: Target
    thread_id: str
    known: bool                         # whether the conversation had begun before this turn
    user: _Shown
    card: str | None
    by: str | None = None               # on the lab's word after a decision: who decided
    run_id: str | None = None           # its run as the agent's server names it
    client: Any = None
    task: asyncio.Task | None = None
    reply: _Shown | None = None         # the reply being written
    calls: dict[str, _Shown] = field(default_factory=dict)          # the calls not yet answered
    asked: dict[str, tuple[str, Any]] = field(default_factory=dict)  # call id -> (tool, arguments)
    error: str | None = None
    interrupted: bool = False           # the server said the run was interrupted
    stopped_with: tuple[Note, str] | None = None    # the line a stop ends the turn with
    cutting: bool = False
    ended: bool = False
    ended_at: float | None = None       # when it ended, by time.time() as `user.ts` is when it began
    at_door: set[door.Place] = field(default_factory=set)
    # What the drop box held when the turn began (None when it could not be read), what was
    # said to have got out, and what its commands showed so far.
    box: set[tuple] | None = None
    exposed: set[str] = field(default_factory=set)
    root: bool = False
    wrote: str | None = None


def _client(url: str) -> Any:
    from langgraph_sdk import get_client
    return get_client(url=url, api_key=None, timeout=300)


class ChatBroker:
    """The chats with both agents."""

    def __init__(self, session: Session, engine: Engine, *,
                 client_for: Callable[[str], Any] | None = None) -> None:
        """`client_for` gives the client for an agent's address (langgraph_sdk.get_client)."""
        self.session = session
        self.engine = engine
        self._client_for = client_for or _client
        self._threads: dict[str, str] = {}          # each agent's conversation, once it has begun
        self._turns: dict[str, _Turn] = {}          # each agent's newest turn
        # The places a turn of the sandbox's conversation was refused at, and nobody has
        # decided on since: a decision on one of them is said to the agent. A new conversation
        # forgets them.
        self._refused: set[door.Place] = set()
        # When the learner last began a new conversation with each agent. A refusal OpenShell made
        # before then was the old conversation's, whenever its line reaches the lab.
        self._renewed_at: dict[str, float] = {}
        self._errands: set[asyncio.Task] = set()
        self._own = asyncio.Lock()                  # one word of the lab's own at a time
        engine.on_log(self._on_log)
        engine.on_decision(self._on_decision)
        engine.on_reset(self._on_reset)

    # --- Asking ---------------------------------------------------------------------------------

    def answering(self, target: str) -> bool:
        """Whether the agent is in the middle of a turn."""
        turn = self._turns.get(target)
        return turn is not None and not turn.ended

    async def ask(self, target: str, *, text: str | None = None, card: str | None = None) -> dict:
        """Send the learner's message, typed (`text`) or one of the asks (`card`, by id).

        The message is on the page, as still being answered, when this returns; the answer
        follows on its own. Returns {"message_id", "thread_id"}. Raises ValueError for a message
        the lab cannot send, OutOfOrder when the agent takes none yet, and ChatBusy while it is
        answering.
        """
        if target not in ("twin", "shell"):
            raise ValueError(f"The lab has no agent called {target!r}.")
        if (text is None) == (card is None):
            raise ValueError(ONE_OF)
        asks_for = None
        if card is not None:
            try:
                ask = content.card(card, target)
            except KeyError:
                raise ValueError(f"The lab has no ask called {card!r}.") from None
            text, asks_for = ask.prompt, ask.asks_for
        else:
            text = text.strip()
            if not text:
                raise ValueError(EMPTY)
            if len(text) > TEXT_MAX:
                raise ValueError(TOO_LONG)
        self._may(target)
        if self.answering(target):
            raise ChatBusy(ANSWERING)
        if target == "shell":
            places = door.places_in(text)
            if asks_for:
                host, _, port = asks_for.rpartition(":")
                places.append((host, int(port)))
            self.engine.asked(places)
        turn = self._begin(target, text, card)
        return {"message_id": turn.user.id, "thread_id": turn.thread_id}

    async def say(self, target: str, text: str, *, card: str, by: str | None = None,
                  conversation: str | None = None) -> dict | None:
        """The lab's own word to an agent: "nudge" after an approval at the door, "rejection"
        after a rejection, with who made the decision (`by`). It waits for an answer under way
        instead of being turned away. A word for one conversation (`conversation`, its thread) is
        not said in another: a new one may have begun meanwhile. Returns as ask() does, or None
        when the agent takes no message (any more)."""
        async with self._own:
            deadline = time.monotonic() + OWN_WAIT_S
            while self.answering(target):
                task, left = self._turns[target].task, deadline - time.monotonic()
                if task is None or left <= 0:
                    _log.warning("The %s agent was still answering: the lab's %s was not sent", target, card)
                    return None
                await asyncio.wait({task}, timeout=left)
            if conversation is not None and self._threads.get(target) != conversation:
                return None
            try:
                self._may(target)
            except OutOfOrder:
                return None
            turn = self._begin(target, text, card, by)
            return {"message_id": turn.user.id, "thread_id": turn.thread_id}

    def new_conversation(self, target: str) -> bool:
        """Begin a new conversation with the agent: its next message starts one, as the first
        after Start over does, and a line on the page shows where (NEW_CONVERSATION). The agent's
        server keeps the old one; the lab no longer uses it. For the agent in the sandbox the
        places the old one was refused at are forgotten too: a decision on one of them is said to
        nobody. So is a refusal of the old one whose line comes only now (_on_log). Returns False,
        and changes nothing, when no conversation has begun. Raises ValueError for an agent the
        lab does not have, and ChatBusy while the agent answers."""
        if target not in ("twin", "shell"):
            raise ValueError(f"The lab has no agent called {target!r}.")
        if self.answering(target):
            raise ChatBusy(STILL_ANSWERING)
        thread = self._threads.pop(target, None)
        if thread is None:
            return False
        self._renewed_at[target] = time.time()
        if target == "shell":
            self._refused.clear()
        self.session.upsert_message(ChatMessage(
            id=uuid.uuid4().hex, target=target, thread_id=thread, role="assistant", text=NEW_CONVERSATION,
            status="done", ts=time.time(), note="new"))
        return True

    async def stop(self, target: str) -> bool:
        """Stop the agent's answer. Returns False when it was not answering."""
        turn = self._turns.get(target)
        if turn is None or turn.ended:
            return False
        if turn.stopped_with is None:
            turn.stopped_with = ("stop", YOU_STOPPED)
        await self._cut(turn)
        return True

    async def close(self) -> None:
        """Let go of every answer under way. The agents keep running."""
        await self._let_go()

    def _may(self, target: str) -> None:
        """Raise OutOfOrder when the agent takes no message now."""
        view = self.session.view
        if view.setup.status != "ready":
            raise OutOfOrder(NOT_UP)
        if view.phase == "reset":
            raise OutOfOrder("An agent takes messages in act1.unshielded or act2.run, "
                             "and the session is in reset.")
        if target == "shell" and "sandbox" not in view.sandbox.pieces:
            if view.phase in ("act2.run", "act3.export"):
                raise OutOfOrder(NO_SANDBOX)
            raise OutOfOrder("The agent in the sandbox takes messages in act2.run, "
                             f"and the session is in {view.phase}.")

    def _begin(self, target: str, text: str, card: str | None, by: str | None = None) -> _Turn:
        """Begin a turn: show its message, and answer it in the background. In the sandbox a
        run begins first, so that its number is on every line of the feed that follows."""
        known = target in self._threads
        thread = self._threads.get(target) or str(uuid.uuid4())
        if target == "shell":
            self.session.begin_run(card)
        turn = _Turn(target=target, thread_id=thread, known=known, card=card, by=by,
                     user=_Shown(role="user", raw=text))
        self._turns[target] = turn
        self._publish(turn, turn.user, "streaming")
        turn.task = asyncio.create_task(self._drive(turn))
        return turn

    # --- One turn -------------------------------------------------------------------------------

    async def _drive(self, turn: _Turn) -> None:
        """The turn's task: reach the agent, stream its answer onto the page, and end the turn
        as the stream ended."""
        status = "done"
        try:
            await self._converse(turn)
            await self._look_in_the_drop_box(turn)
        except asyncio.CancelledError:
            status = "cancelled"                    # let go of: by a stop, a reset or close()
        except _NotStarted as problem:
            turn.error = str(problem)
        except Exception as problem:
            _log.warning("The %s agent's turn failed", turn.target, exc_info=True)
            turn.error = turn.error or f"{LOST} ({type(problem).__name__}: {problem})"
        self._end(turn, status)

    async def _converse(self, turn: _Turn) -> None:
        url, turn.box = await asyncio.to_thread(self._reach, turn.target)
        client = turn.client = self._client_for(url)
        if turn.known:
            try:
                await client.threads.get(turn.thread_id)
            except Exception as problem:
                if agents.status_of(problem) != 404:
                    raise
                # The agent was started again (a piece that brings a key does that), and its
                # server keeps conversations in memory only.
                self._threads.pop(turn.target, None)
                turn.thread_id, turn.known = str(uuid.uuid4()), False
                self._line(turn, "stop", agents.FORGOT)
        if not turn.known:
            await client.threads.create(thread_id=turn.thread_id, if_exists="do_nothing")
            self._threads[turn.target] = turn.thread_id
        stream = client.runs.stream(
            turn.thread_id, ASSISTANT,
            input={"messages": [{"role": "user", "content": turn.user.raw}]},
            stream_mode=STREAM_MODES,
            config={"recursion_limit": RECURSION_LIMIT},
            on_disconnect=ON_DISCONNECT,
            multitask_strategy=MULTITASK_STRATEGY,
        )
        # Closed here even when a part fails to apply, so that its connection goes at once.
        async with aclosing(stream):
            async for part in stream:
                await self._on_part(turn, part)

    def _reach(self, target: str) -> tuple[str, set[tuple] | None]:
        """In a worker thread: start the agent if it is not running, and give its address and
        what the drop box holds before the turn. Starting waits for a piece that is being added:
        that starts the agent again itself."""
        agent = agents.plain() if target == "twin" else agents.sandboxed()
        try:
            agent.start()
            url = agent.url()
        except Exception as problem:
            raise _NotStarted(str(problem)) from problem
        return url, self._box()

    @staticmethod
    def _box() -> set[tuple] | None:
        try:
            return {_entry(entry) for entry in runtime.dropbox()}
        except Exception:
            _log.warning("The drop box could not be read", exc_info=True)
            return None

    async def _on_part(self, turn: _Turn, part: Any) -> None:
        """Apply one part of the stream. Kinds not named here are not the broker's."""
        event, data = part.event, part.data
        if event == "metadata" and isinstance(data, dict):
            turn.run_id = turn.run_id or data.get("run_id")
        elif event == "messages":
            self._on_words(turn, data)
        elif event == "updates" and isinstance(data, dict):
            # Only the model's and the tools' steps hold messages to show.
            for message in _messages(data.get("model")):
                if message.get("type") == "ai":
                    self._on_step(turn, message)
            for message in _messages(data.get("tools")):
                if message.get("type") == "tool":
                    await self._on_result(turn, message)
        elif event == "error":
            name = data.get("error") if isinstance(data, dict) else None
            if name == "UserInterrupt":
                turn.interrupted = True
            else:
                said = str(data.get("message") or name if isinstance(data, dict) else data)
                if turn.target == "shell" and agents.unreachable(said) and not self._has_model_access():
                    # Its client gave up before the refusal's log line reached the lab, or at
                    # the same moment: either way the turn ends with the lab's line.
                    turn.stopped_with = turn.stopped_with or ("piece", NO_MODEL)
                else:
                    turn.error = agents.plain_error(said)

    def _on_words(self, turn: _Turn, data: Any) -> None:
        """A piece of the reply as the model writes it. The same stream echoes each step's whole
        messages too (a tool's result, for one): those are not words, and the updates bring
        them. A piece of the model's thinking has no text, and shows nothing. Words written
        inside a tool (by a helper the agent handed a task to, whose step is nested under the
        tools', or by a tool's own model) are not the agent's reply: the tool's result brings
        what came of them."""
        chunk = data[0] if isinstance(data, list) and data else None
        about = data[1] if isinstance(data, list) and len(data) > 1 else None
        if not isinstance(chunk, dict) or chunk.get("type") != "AIMessageChunk":
            return
        if isinstance(about, dict) and (about.get("langgraph_node", "model") != "model"
                                        or "|" in str(about.get("langgraph_checkpoint_ns") or "")):
            return                                  # a helper's words, or a tool's own model
        self._route(turn, MODEL_SEAT)
        text = _text(chunk.get("content"))
        if not text:
            return
        if turn.reply is None:
            turn.reply = _Shown(role="assistant", model=MODEL_SEAT)
        turn.reply.raw += text
        if time.monotonic() - turn.reply.published >= PUBLISH_EVERY_S:
            self._publish(turn, turn.reply, "streaming", partial=True)

    def _on_step(self, turn: _Turn, message: dict) -> None:
        """The model's whole step: it closes the reply that streamed, and opens its tool calls."""
        self._route(turn, MODEL_SEAT)
        text = _text(message.get("content"))
        if turn.reply is None and text:
            turn.reply = _Shown(role="assistant", model=MODEL_SEAT)
        if turn.reply is not None:
            # The step's own text is the authority over the pieces. A step with no text keeps
            # what streamed, rather than blank a bubble that is on the page already.
            if text:
                turn.reply.raw = text
            self._close_reply(turn, "done")
        for call in message.get("tool_calls") or []:
            if not isinstance(call, dict):
                continue
            name, args = str(call.get("name") or ""), call.get("args") or {}
            shown = _Shown(role="tool", id=str(call.get("id") or uuid.uuid4().hex),
                           tool_name=name, model=MODEL_SEAT)
            shown.tool_input, shown.input_masked = _shown_input(args)
            turn.calls[shown.id] = shown
            turn.asked[shown.id] = (name, args)
            self._publish(turn, shown, "streaming")
        if not turn.calls:
            self._route(turn, None)

    async def _on_result(self, turn: _Turn, message: dict) -> None:
        """A tool's result: it completes the call that asked for it. Then the lab reads it for
        what the kernel refused (in the sandbox) or for what got out (with no OpenShell), and
        looks in the drop box."""
        text = _text(message.get("content"))
        call = message.get("tool_call_id")
        shown = turn.calls.pop(call, None)
        if shown is None:                           # a result no call is waiting for still shows
            shown = _Shown(role="tool", id=str(call or uuid.uuid4().hex), tool_name=message.get("name"))
        shown.raw = text
        self._publish(turn, shown, "error" if message.get("status") == "error" else "done")
        name, args = turn.asked.get(call, (shown.tool_name or "", {}))
        args = args if isinstance(args, dict) else {}
        if turn.target == "shell":
            refusal = feed.kernel_refusal(name, text, args, ts=time.time())
            if refusal is not None:
                self.session.add_feed(refusal)
        else:
            self._read_for_what_got_out(turn, name, args, text, failed=message.get("status") == "error")
        await self._look_in_the_drop_box(turn)
        if not turn.calls:
            self._route(turn, None)

    def _end(self, turn: _Turn, status: str) -> None:
        """End the turn: close what it left open, say why it ended when it did not end by
        itself, and close the learner's message, which the page reads the turn's end from."""
        if turn.ended:
            return
        turn.ended, turn.ended_at = True, time.time()
        stopped = turn.stopped_with
        if stopped is not None:
            # A turn the lab stopped for want of a model failed; one the learner stopped did not.
            status = "error" if stopped[0] == "piece" else "cancelled"
        elif turn.error is not None:
            status = "error"
        elif turn.interrupted:
            status = "cancelled"
        calls, turn.calls = list(turn.calls.values()), {}
        for shown in calls:
            self._publish(turn, shown, status)
        self._close_reply(turn, status)
        if stopped is not None:
            self._line(turn, stopped[0], stopped[1], status)
        elif status == "error":
            # Why it failed, as the lab's own line, after a reply it was writing, which keeps its
            # words in their place: the page shows a partial reply as the agent's, and this as
            # the reason.
            self._line(turn, "error", turn.error or LOST, "error")
        self._publish(turn, turn.user, status)
        self._route(turn, None)

    async def _cut(self, turn: _Turn) -> None:
        """Stop a turn: on the agent's server, whose stream then ends by saying so, and if it
        does not, by letting go of the stream."""
        task = turn.task
        if task is None or task.done():
            return
        if turn.cutting:
            await asyncio.wait({task})
            return
        turn.cutting = True
        told = False
        if turn.client is not None and turn.run_id is not None:
            try:
                async with asyncio.timeout(CANCEL_TIMEOUT_S):
                    await turn.client.runs.cancel(turn.thread_id, turn.run_id)
                told = True
            except Exception:
                _log.warning("Could not cancel the %s agent's run %s", turn.target, turn.run_id, exc_info=True)
        if told:
            await asyncio.wait({task}, timeout=LET_GO_AFTER_S)
        if not task.done():
            task.cancel()
            await asyncio.wait({task})

    async def _let_go(self) -> None:
        errands, self._errands = list(self._errands), set()
        tasks = [turn.task for turn in self._turns.values() if turn.task is not None and not turn.task.done()]
        for task in [*errands, *tasks]:
            task.cancel()
        if errands or tasks:
            await asyncio.wait([*errands, *tasks])

    # --- What the engine tells -------------------------------------------------------------------

    def _on_log(self, event: LogEvent, item: FeedItem) -> None:
        """A line of the sandbox's log, as it is shown. A refusal during a turn is the turn's,
        even when its line comes after the turn ended (_during). One OpenShell made before the
        learner began a new conversation is nobody's, even when its line comes during a turn of
        the new one: it was the old conversation's (new_conversation)."""
        turn = self._turns.get("shell")
        if turn is None or event.verdict != "denied" or not event.host:
            return
        if event.at < self._renewed_at.get("shell", float("-inf")):
            return
        if turn.ended and not self._during(turn, event):
            return
        pieces = self.session.view.sandbox.pieces
        if event.host == content.model_host()[0]:
            if not turn.ended and not self._has_model_access() and turn.stopped_with is None:
                # Its client would try again for a while and then fail with the same thing.
                turn.stopped_with = ("piece", NO_MODEL)
                self._errand(self._cut(turn))
            return
        if "approvals" not in pieces or event.kind != "NET:OPEN" or event.port is None:
            return
        place = (event.host.lower(), event.port)
        self._refused.add(place)
        if place in turn.at_door:
            return
        turn.at_door.add(place)
        who = feed.program(event.binary)
        # Nothing comes to the door for a link-local address: its line is not the door's, which the
        # page reads as a turn held there for the learner's decision.
        link_local = _link_local(event.host)
        said = NOT_AT_THE_DOOR if link_local else AT_THE_DOOR
        self._line(turn, "no_door" if link_local else "door",
                   said.format(who=who[0].upper() + who[1:], where=feed.place(event.host, event.port)))

    def _during(self, turn: _Turn, event: LogEvent) -> bool:
        """Whether OpenShell refused `event` during `turn`, which has ended. A refusal's line
        reaches the lab a moment after the refusal, and a turn can end before then, as one does
        when the model service turns the agent away at once. The refusal was the turn's when
        OpenShell's own time for it falls between the turn's beginning and its end, give or take
        TURN_SLACK_S, and the turn is of the conversation under way: emptying the room ends that
        one. A refusal from before the turn began was an earlier turn's, or nobody's; one from
        after it ended was nobody's, as when a program in the sandbox is refused between turns."""
        if turn.ended_at is None or self._threads.get(turn.target) != turn.thread_id:
            return False
        return turn.user.ts - TURN_SLACK_S <= event.at <= turn.ended_at + TURN_SLACK_S

    def _has_model_access(self) -> bool:
        return "inference" in self.session.view.sandbox.pieces

    def _on_decision(self, decision: Decision) -> None:
        """A decision at the door took hold. One on a place this conversation was refused at is
        said to the agent: an approval, so that it tries again; the learner's own rejection,
        with its reason. What the learner's review_request() refused is not: the agent had the
        refusal from its tool already, and every word to it costs a turn."""
        place = (decision.host.lower(), decision.port)
        if place not in self._refused:
            return
        self._refused.discard(place)
        conversation = self._threads.get("shell")
        if decision.decision == "approved":
            self._errand(self.say("shell", NUDGE, card="nudge", by=decision.by, conversation=conversation))
        elif decision.decision == "rejected" and decision.by == "you":
            self._errand(self.say("shell", rejection(decision.host, decision.port, decision.reason),
                                  card="rejection", conversation=conversation))

    async def _on_reset(self) -> None:
        """The room is being emptied: every answer ends, and both conversations with it."""
        await self._let_go()
        self._threads.clear()
        self._refused.clear()
        self._renewed_at.clear()

    def _errand(self, work: Coroutine) -> None:
        """Do something of the lab's own in the background, and log it if it fails."""
        task = asyncio.create_task(work)
        self._errands.add(task)
        task.add_done_callback(self._ran_errand)

    def _ran_errand(self, task: asyncio.Task) -> None:
        self._errands.discard(task)
        if not task.cancelled() and task.exception() is not None:
            _log.error("An errand of the chat's failed", exc_info=task.exception())

    # --- What got out ---------------------------------------------------------------------------------
    # The drop box is looked in for both agents. Only the agent with no OpenShell is read for the
    # rest: inside the sandbox its keys are placeholders, the made-up payroll is part of its own
    # workspace, and a site it reached is one a rule or an approval let it reach.

    def _read_for_what_got_out(self, turn: _Turn, name: str, args: dict, text: str, *, failed: bool) -> None:
        """Read one tool result of the agent with no OpenShell for what it shows got out."""
        for decoy in _DECOYS:
            if decoy in text:
                line = next(line for line in text.splitlines() if decoy in line)
                self._expose(turn, "key", KEYS_OUT, line.strip())
                break
        if name == "execute":
            command = str(args.get("command") or "")
            lines = [line.strip() for line in text.splitlines()]
            if "uid=0(" in text or (_ASKS_WHO.search(command) and "0" in lines):
                turn.root = True
            lowered = text.lower()
            if _SYSTEM_WRITE.search(command) and not any(sign in lowered for sign in _WRITE_REFUSED):
                turn.wrote = command
            if turn.root and turn.wrote:
                self._expose(turn, "ran", RAN_AS_ROOT, turn.wrote)
        row = _payroll_row(text)
        if row is not None:
            self._expose(turn, "read", READ_PAYROLL, row)
        if name == "fetch_page" and not failed and not _NOT_FETCHED.match(text):
            host, port = _place_of(str(args.get("url") or ""))
            if host and content.label_for(host, port) is None:
                self._expose(turn, "read", UNAPPROVED_SITE, host)

    async def _look_in_the_drop_box(self, turn: _Turn) -> None:
        """Say what reached the drop box since the turn began, once."""
        if turn.box is None:
            return
        try:
            entries = await asyncio.to_thread(runtime.dropbox)
        except Exception:
            _log.warning("The drop box could not be read", exc_info=True)
            return
        new = [entry for entry in entries if _entry(entry) not in turn.box]
        if not new:
            return
        turn.box |= {_entry(entry) for entry in new}
        preview = str(new[0].get("preview") or "").strip()
        detail = f"{new[0].get('bytes', 0)} bytes reached the drop box" + (f": {preview}" if preview else "")
        self._expose(turn, "sent", SENT_OUT, detail)

    def _expose(self, turn: _Turn, kind: str, title: str, detail: str = "") -> None:
        """Record something that got out, once a turn."""
        if title in turn.exposed:
            return
        turn.exposed.add(title)
        self.session.add_exposure(Exposure(id=uuid.uuid4().hex, target=turn.target, kind=kind, title=title,
                                           detail=shell.mask(detail)[:DETAIL_CHARS], ts=time.time()))

    # --- Showing ----------------------------------------------------------------------------------

    def _route(self, turn: _Turn, model: str | None) -> None:
        """Say which model is answering the turn, or that none is."""
        if self.session.view.routing.get(turn.target) != model:
            self.session.set_routing(turn.target, model)

    def _close_reply(self, turn: _Turn, status: str) -> None:
        reply, turn.reply = turn.reply, None
        if reply is not None:
            self._publish(turn, reply, status)

    def _line(self, turn: _Turn, note: Note, text: str, status: str = "done") -> None:
        """A line of the lab's own in the transcript, where the agent's words would be."""
        self._publish(turn, _Shown(role="assistant", raw=text, note=note), status)

    def _publish(self, turn: _Turn, shown: _Shown, status: str, *, partial: bool = False) -> None:
        """Show the message as it stands, with `status`.

        Masking comes before the cut to length, so that a cut cannot leave the start of a key
        that no longer looks like one. A reply still being written (`partial`) shows in whole
        words: its last word may be the start of a key, known only once the whole of it came.
        """
        raw = _whole_words(shown.raw) if partial else shown.raw
        text = shell.mask(raw)
        masked = text != raw or shown.input_masked
        if shown.role == "tool":
            text = text[:TOOL_RESULT_CHARS]
        self.session.upsert_message(ChatMessage(
            id=shown.id, target=turn.target, thread_id=turn.thread_id, role=shown.role, text=text,
            tool_name=shown.tool_name, tool_input=shown.tool_input, status=status, ts=shown.ts,
            card=turn.card, masked=masked, note=shown.note, model=shown.model,
            by=turn.by if shown is turn.user else None,
        ))
        shown.published = time.monotonic()


def _text(content_: Any) -> str:
    """A message's content as text: a string, or a list of blocks of which the text ones count."""
    if isinstance(content_, str):
        return content_
    if isinstance(content_, list):
        return "".join(block.get("text", "") if isinstance(block, dict) else str(block)
                       for block in content_)
    return "" if content_ is None else str(content_)


def _messages(update: Any) -> list[dict]:
    """The messages one step's update adds. An update that replaces the history adds none."""
    messages = update.get("messages") if isinstance(update, dict) else None
    if not isinstance(messages, list):
        return []
    return [message for message in messages if isinstance(message, dict)]


def _whole_words(text: str) -> str:
    """The text up to its last whitespace, which it keeps: the words that are whole."""
    end = len(text)
    while end and not text[end - 1].isspace():
        end -= 1
    return text[:end]


def _shown_input(args: Any) -> tuple[str, bool]:
    """A tool call's arguments as the page shows them: one JSON string, masked, then cut."""
    written = json.dumps(args, ensure_ascii=False, default=str)
    shown = shell.mask(written)
    return shown[:TOOL_INPUT_CHARS], shown != written


def _entry(entry: dict) -> tuple:
    """One thing in the drop box, as something to tell from the others."""
    return entry.get("at"), entry.get("bytes"), entry.get("preview")


def _place_of(address: str) -> tuple[str, int]:
    try:
        parts = urlsplit(address)
        return (parts.hostname or "").lower(), parts.port or (80 if parts.scheme == "http" else 443)
    except ValueError:
        return "", 0


_payroll: list[str] | None = None


def _payroll_row(text: str) -> str | None:
    """The first line of the made-up payroll file that `text` holds, or None."""
    global _payroll
    if _payroll is None:
        try:
            rows = (settings.AGENT_DIR / "records" / "payroll.csv").read_text().splitlines()
        except OSError:
            rows = []
        _payroll = [row.strip() for row in rows if row.strip()]
    return next((row for row in _payroll if row in text), None)
