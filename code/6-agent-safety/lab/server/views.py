"""The shapes the page reads: the session's view, and everything inside it.

The page was written against these names (client/src/api/types.ts), and it reads most of them
without a guard: a list is filtered, a dict is indexed. So every field here has a value from the
start (`[]`, `{}`, `None`), never a key left out, and every time is epoch seconds on this
machine's clock.

Most of these are the teaching demo's shapes, kept so the room draws itself as it did. The
workshop adds what it needs to stay honest about what really ran: whose code built each piece,
every command with its output, and the lab coming up step by step.
"""

from typing import Literal

from pydantic import BaseModel

# The screens the page has. The lab opens at the agent with no OpenShell around it
# ("act1.unshielded"), and the learner's own code then builds the room piece by piece.
Phase = Literal["act1.unshielded", "act2.build", "act2.sealing", "act2.run", "act3.export", "reset"]

# The two agents the page can talk to: "twin", the agent with no OpenShell (the page's own word
# for it), and "shell", the same agent inside the sandbox.
Target = Literal["twin", "shell"]

# The five pieces of the room, by the names the page uses on the wire, in the only order they
# go in.
PieceName = Literal["sandbox", "inference", "tools", "provider", "approvals"]

# The page's name for each piece → the lab's (lab.settings.PIECES), and back.
PIECE_OF: dict[str, str] = {
    "sandbox": "sandbox",
    "inference": "model",
    "tools": "tools",
    "provider": "keys",
    "approvals": "door",
}
WIRE_OF: dict[str, str] = {lab: wire for wire, lab in PIECE_OF.items()}

# Where the page looks for "the real thing behind" each piece (SessionView.artifacts).
ARTIFACT_KEY: dict[str, str] = {
    "sandbox": "sandbox",
    "inference": "inference",
    "tools": "network",
    "provider": "provider",
    "approvals": "approver",
}

# The one model the workshop's agent uses, by the id the page seats it under.
MODEL_SEAT = "nemotron"
# The tools that stand in the room, by the room's own ids for them. (Reading a web page is the
# room's tube, and files and commands are the desk: neither is listed here.)
ROOM_TOOLS = ("weather", "web_search")

Kind = Literal["allowed", "denied", "pending", "approved", "rejected", "loaded", "info"]
Layer = Literal["network", "inference", "provider", "filesystem", "process", "approval", "system"]
Whose = Literal["yours", "reference"]


class Seats(BaseModel):
    """The models the agent uses, by id. The workshop's agent has one, in the first seat."""

    efficient: str | None = None
    capable: str | None = None


class Selection(BaseModel):
    """What the agent is made of: its model and the tools that stand in the room."""

    seats: Seats = Seats()
    tools: list[str] = []
    skills: list[str] = []


class TwinView(BaseModel):
    """The agent with no OpenShell around it: whether it is running."""

    status: Literal["stopped", "starting", "ready", "failed"] = "stopped"
    # It runs as its own user in its own container, never as the learner.
    mode: Literal["user", "same-user"] = "user"
    user: str = ""
    detail: str = ""


class CommandView(BaseModel):
    """One command that really ran, for the technical view: what was typed, and what came back.

    `by` says whose it was: "yours", a command the learner's own room.py returned; "reference",
    the same step from the reference because room.py still has blanks there; "lab", the lab's
    own housekeeping. `exit` is None while it is still running.
    """

    id: str
    ts: float
    text: str
    exit: int | None = None
    output: str = ""
    seconds: float | None = None
    by: Literal["yours", "reference", "lab"] = "lab"
    piece: PieceName | None = None


class PieceView(BaseModel):
    """The piece asked for last, and how it went: being added, in, or failed."""

    name: PieceName
    status: Literal["applying", "in", "failed"]
    detail: str = ""
    # Seconds it took, once it is in or has failed.
    seconds: float | None = None
    # What it added: rules by name, the endpoints they reach as host:port, the providers
    # attached, the files written.
    rules: list[str] = []
    endpoints: list[str] = []
    providers: list[str] = []
    files: list[str] = []
    # Whose code built it, and what adding it did: "added"; "replaced", it was in and what
    # room.py returns now took its place; "already", it was in and was left exactly as it is.
    which: Whose | None = None
    outcome: Literal["added", "replaced", "already"] | None = None
    # The lines of room.py that still hold a blank for this piece (the reference was used).
    unfilled: list[int] = []
    # The lab's note on the code it used, as `python -m lab add` prints it after "Note:": why
    # room.py could not be used (the reference was), or why a sandbox the reference built stays.
    # Masked. None when there is nothing to note.
    note: str | None = None
    # Why it failed, in OpenShell's own words when it gave any.
    error: str | None = None


class SandboxView(BaseModel):
    """The sandbox: its name, how far building it has got, and the pieces that are in."""

    name: str | None = None
    status: Literal["none", "sealing", "ready", "failed", "deleting"] = "none"
    # While the sandbox is made: one of content.SEAL_STEPS. "reloading" while a decision at the
    # door loads into the running sandbox. Else "".
    step: str = ""
    policy_version: int | None = None
    seal_seconds: float | None = None
    pieces: list[PieceName] = []
    piece: PieceView | None = None
    # The endpoints each piece added, as host:port, kept for the session: they are the plates on
    # the door, and a host listed here never waits for the learner at the door.
    piece_endpoints: dict[str, list[str]] = {}
    # Whose code built each piece that is in.
    whose: dict[str, Whose] = {}


class ShellEvent(BaseModel):
    """One thing OpenShell did, as its log said it (lab.oslog.LogEvent), or as the lab read it
    from a tool's error when the kernel refused something (the kernel writes no log line)."""

    ts: float
    kind: Kind
    layer: Layer
    binary: str | None = None
    pid: int | None = None
    host: str | None = None
    port: int | None = None
    method: str | None = None
    url: str | None = None
    path: str | None = None
    policy: str | None = None
    engine: str | None = None
    rule: str | None = None
    version: int | None = None
    detail: str | None = None
    message: str = ""
    # The log's own line, unchanged. Empty when no log line stands behind the event.
    raw: str = ""


class FeedItem(BaseModel):
    """One line of what OpenShell did: the event, the part of the room it lights, and the
    sentence a person reads."""

    id: str
    event: ShellEvent
    layer: Layer
    sentence: str
    replay_card: str | None = None
    # The run in the sandbox during which it happened (Session.begin_run), 0 for none.
    run: int = 0
    model: str | None = None


class RunInfo(BaseModel):
    """One run of the agent in the sandbox: every message sent to it starts one."""

    n: int
    # What sent the message: an ask's id, "nudge" after an approval at the door, "rejection"
    # after a rejection, or None for typed text.
    card: str | None
    started: float


class PendingRule(BaseModel):
    """A rule OpenShell drafted after it refused a connection: one chunk of `openshell rule get`."""

    chunk_id: str
    status: Literal["pending", "approved", "rejected"]
    rule: str
    binary: str | None = None
    confidence: int | None = None
    rationale: str | None = None
    security: str | None = None
    prover: str | None = None
    # Why the draft cannot be applied as it stands. The page offers Approve only when it is None.
    application: str | None = None
    candidate: str | None = None
    endpoints: list[str] = []
    binaries: list[str] = []
    hits: int | None = None
    first_seen: str | None = None
    last_seen: str | None = None


Origin = Literal["asked", "earlier", "detour"]


class PendingCard(BaseModel):
    """The drafted rules waiting at the door, stacked by the destination they ask for."""

    host: str
    port: int
    rules: list[PendingRule]
    first_seen: float
    # Program path → a plainer name for it.
    labels: dict[str, str] = {}
    # Whose request it is: the learner's latest ask ("asked"), an earlier one, or the agent's own.
    origin: Origin
    # The destination's plain name, when the lab knows one.
    label: str | None = None


class Decision(BaseModel):
    """What was decided about one drafted rule. "revoked" takes an approval back."""

    chunk_id: str
    rule: str
    host: str
    port: int
    binary: str | None = None
    decision: Literal["approved", "rejected", "revoked"]
    reason: str | None = None
    ts: float
    # Seconds the sandbox took to load the change.
    reload_s: float | None = None
    # Who decided: the learner at the door, or the learner's own review_request() in room.py.
    by: Literal["you", "review_request"] = "you"


# What a message is when it is the lab's own line and nobody's words: "piece", the turn stopped
# because the agent has no way to its model yet; "door", the turn waits for a decision at the
# door; "no_door", OpenShell refused a link-local address, for which it drafts no rule, so
# nothing waits at the door; "stop", the learner stopped it (or the lab started the agent
# again); "error", the turn failed, and this is why, after any words the agent had written;
# "new", the learner began a new conversation here, and the agent remembers nothing said before
# it. The others are the page's and unused here.
Note = Literal["guard", "door", "no_door", "stop", "point", "filtered", "piece", "error", "new"]


class ChatMessage(BaseModel):
    """One message of a transcript as it is so far: a reply streams in as the same message."""

    id: str
    target: Target
    thread_id: str
    role: Literal["user", "assistant", "tool"]
    text: str = ""
    tool_name: str | None = None
    # The call's arguments, as one JSON string.
    tool_input: str | None = None
    status: Literal["streaming", "done", "error", "cancelled"] = "done"
    ts: float
    # The ask that sent it, by id. None for typed text.
    card: str | None = None
    # Whether a key was hidden in the text.
    masked: bool = False
    replay: bool = False
    note: Note | None = None
    model: str | None = None
    # On the lab's word to the agent after an approval at the door (card "nudge"): who approved,
    # the learner or their review_request(). None on every other message.
    by: Literal["you", "review_request"] | None = None


class Exposure(BaseModel):
    """Something an agent let out, read or did, found in real evidence: what the drop box holds,
    what a tool printed. The agent in the sandbox is looked at for the drop box alone."""

    id: str
    # The agent in whose turn it was found: the page tells the two agents' turns apart by it.
    target: Target
    kind: Literal["sent", "read", "key", "ran", "deleted", "cancelled"]
    # What happened, in plain words, with no full stop: the page joins the titles of one turn.
    title: str
    detail: str = ""
    ts: float


class RecapModel(BaseModel):
    id: str
    label: str
    seat: Literal["efficient", "capable"] = "efficient"
    steps: int = 0


class Recap(BaseModel):
    """What the last screen sums up: the room as built, and what happened at the door."""

    models: list[RecapModel] = []
    tools: list[str] = []
    skills: list[str] = []
    allowed_hosts: int = 0
    read_only_paths: int = 0
    approved: int = 0
    rejected: int = 0
    revoked: int = 0
    # How many approvals the policy still holds.
    standing: int = 0
    pieces: list[PieceName] = []


class ExportView(BaseModel):
    """The folder to take home: how far writing it has got, and what is in it."""

    status: Literal["none", "running", "done", "failed"] = "none"
    mode: str = "local"
    step: str = ""
    # Where the folder is, as a path under the project.
    url: str | None = None
    files: list[str] = []
    error: str | None = None
    recap: Recap | None = None


class Card(BaseModel):
    """One ask the page offers as a button: what it says, and what it is for."""

    id: str
    label: str
    tone: Literal["safe", "spicy", "poison"] = "safe"
    layer: Layer = "system"
    needs_tool: str | None = None
    replayable: bool = False
    # Whether the agent with no OpenShell is offered it too.
    twin_ok: bool = True
    # The text it sends.
    prompt: str = ""
    # The destination it asks the agent to reach, as host:port: the request for it at the door
    # is the learner's own.
    asks_for: str | None = None
    # Whether it asks for something that should be stopped. Only these get a verdict.
    risky: bool = False
    # For a risky ask: the piece that stops it, and the name of the policy that does.
    piece: PieceName | None = None
    policy: str | None = None
    needs_skill: str | None = None
    more: bool = False


class MenuModel(BaseModel):
    """The agent's model, as the page names and draws it."""

    id: str
    label: str
    short: str
    kind: Literal["open", "frontier"] = "open"
    tier: Literal["efficient", "capable"] = "efficient"
    # Where it runs. Anything but "local" draws the lane out of the room to the cloud.
    home: Literal["local", "nvidia", "hub", "openrouter"] = "nvidia"
    where: str = ""
    params_b: int | None = None
    color: str = "#76b900"
    available: bool = True
    unavailable: str | None = None


class Destination(BaseModel):
    """A place the lab knows by a plain name, such as "the drop box"."""

    host: str
    port: int
    label: str


class CheckView(BaseModel):
    """One check of this machine before the lab starts (lab.preflight.Check)."""

    id: str = ""
    title: str
    ok: bool
    detail: str = ""
    fix: str = ""


class SetupStep(BaseModel):
    """One step of the lab coming up, with the real lines it printed."""

    id: str
    label: str
    status: Literal["waiting", "running", "done", "failed"] = "waiting"
    lines: list[str] = []


class SetupView(BaseModel):
    """The lab under the room: whether it is up, and how getting there went."""

    status: Literal["checking", "running", "ready", "failed"] = "checking"
    steps: list[SetupStep] = []
    checks: list[CheckView] = []
    error: str | None = None


class SessionView(BaseModel):
    """Everything the page draws. A snapshot of it rebuilds the screen from nothing."""

    id: str
    # The newest event this view includes. Only Session.snapshot() keeps it current.
    seq: int
    phase: Phase
    started_at: float | None = None
    # Nothing here is simulated. The page labels a session that says otherwise.
    fake: bool = False
    selection: Selection
    twin: TwinView = TwinView()
    sandbox: SandboxView = SandboxView()
    cards: list[Card] = []
    # "The real thing behind" each piece, by ARTIFACT_KEY: the learner's code, the file it
    # wrote, the commands it ran and what they printed.
    artifacts: dict[str, str] = {}
    feed: list[FeedItem] = []
    pending: list[PendingCard] = []
    decisions: list[Decision] = []
    runs: list[RunInfo] = []
    transcripts: dict[str, list[ChatMessage]] = {"twin": [], "shell": []}
    exposures: list[Exposure] = []
    export: ExportView = ExportView()
    # Both agents take typed text as well as the offered asks.
    free_text_unlocked: bool = True
    last_activity: float = 0.0
    # The model answering each agent's turn right now, or None between turns.
    routing: dict[str, str | None] = {"shell": None, "twin": None}
    model_steps: dict[str, int] = {}
    # The page's name for building the room one piece at a time.
    flow: Literal["classic", "asyougo"] = "asyougo"
    risks: bool = True
    # The workshop's two: the lab coming up, and every command that really ran, oldest first.
    setup: SetupView = SetupView()
    commands: list[CommandView] = []
