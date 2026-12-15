"""A stand-in for everything outside the lab's server: Docker, OpenShell and the two agents.

It holds in memory what the real things would hold (is the gateway up, which pieces are in,
what waits at the door) and answers the lab's own functions from it, so the engine can be
tested without starting anything. What the real things do is proven elsewhere: by the lab's
self-test, and by the server's check against a real gateway.
"""

from __future__ import annotations

import asyncio
import time

from lab import agents, exercises, oslog, pieces, preflight, proposals, runtime, settings, shell
from lab.pieces import Added
from lab.proposals import Triaged
from lab.server import behind, content, feed
from lab.server.bus import EventBus
from lab.server.engine import Engine
from lab.server.session import Session
from lab.shell import Ran

MODEL_PROFILE = """\
# Written by the lab from model_profile(): the reference (room.answers.py).
id: nemotron
endpoints:
- host: integrate.api.nvidia.com
  port: 443
"""
TOOLS_POLICY = """\
# Written by the lab from tools_policy(): your code in room.py.
network_policies:
  weather:
    endpoints:
    - host: api.open-meteo.com
      port: 443
    - host: geocoding-api.open-meteo.com
      port: 443
  articles:
    endpoints:
    - host: host.openshell.internal
      port: 17680
"""
SEARCH_PROFILE = """\
id: tavily
endpoints:
- host: api.tavily.com
  port: 443
"""
SANDBOX_POLICY = "version: 1\nfilesystem_policy:\n  read_only:\n  - /usr\n"
TEXTS = {"sandbox": SANDBOX_POLICY, "model": MODEL_PROFILE, "tools": TOOLS_POLICY, "keys": SEARCH_PROFILE}

# What each piece's commands look like, and the parts pieces.add() says it is on after them.
COMMANDS = {
    "sandbox": [["openshell", "sandbox", "create", "--name", "my-agent", "--policy",
                 "room/1-sandbox-policy.yaml", "--detach", "--", "sleep", "infinity"]],
    "model": [["openshell", "profile", "import", "room/2-model-profile.yaml"],
              ["openshell", "provider", "create", "--name", "nemotron", "--credential", "NVIDIA_API_KEY"],
              ["openshell", "sandbox", "provider", "attach", "my-agent", "nemotron", "--wait"]],
    "tools": [["openshell", "policy", "set", "my-agent", "--policy", "room/3-policy-with-tools.yaml", "--wait"]],
    "keys": [["openshell", "profile", "import", "room/4-search-profile.yaml"],
             ["openshell", "sandbox", "provider", "attach", "my-agent", "tavily", "--wait"]],
}
SETTLE = {"sandbox": ["ready", "agent"], "model": ["key", "agent"], "tools": [], "keys": ["key", "agent"]}
START_AGENT = ("openshell", "sandbox", "exec", "-n", "my-agent", "--no-tty", "--", "sh", "-c",
               "nohup start-agent >/tmp/agent.log 2>&1 &")


def loaded(policy_hash: str) -> oslog.LogEvent:
    """The line the sandbox logs once it has loaded the policy with that hash."""
    return oslog.parse_line(
        "[1797312111.245] [sandbox] [OCSF ] [ocsf] CONFIG:LOADED [INFO] Policy reloaded successfully "
        f"[policy_hash:{policy_hash}] [hash:{policy_hash}]")


def a_proposal(host: str, port: int = 443, status: str = "pending", chunk: str | None = None,
               binary: str = "/usr/local/bin/python3.12", **more) -> dict:
    return {
        "chunk_id": chunk or f"{host}-{port}", "status": status, "rule": f"allow_{host}_{port}",
        "binary": binary, "host": host, "port": port, "l7": False, "access": None,
        "prover": "no new findings", "findings": [], "rationale": f"Allow {host}:{port}.",
        "confidence": 65, "hits": 1,
    } | more


class Follower:
    """In place of feed.LogFollower: remembers who listens, and whether it was started."""

    def __init__(self, on_event, **options) -> None:
        self.on_event = on_event
        self.started = self.stopped = 0
        self.running = False

    def start(self) -> None:
        if not self.running:
            self.started += 1
        self.running = True

    def stop(self) -> None:
        if self.running:
            self.stopped += 1
        self.running = False


class Twin:
    """In place of agents.plain(): the agent with no OpenShell."""

    def __init__(self, lab: "StandIn") -> None:
        self._lab = lab

    def running(self) -> bool:
        return self._lab.twin

    def start(self) -> None:
        self._lab.calls.append("twin.start")
        failure = self._lab.twin_fails
        if failure:
            raise failure if isinstance(failure, Exception) else agents.AgentFailed(failure)
        self._lab.twin = True

    def url(self) -> str:
        return "http://m6lab-gate:2024"


class Sandboxed:
    """In place of agents.sandboxed(): the agent inside the sandbox."""

    def __init__(self, lab: "StandIn") -> None:
        self._lab = lab

    def close(self) -> None:
        self._lab.calls.append("sandboxed.close")

    def start(self) -> None:
        self._lab.calls.append("sandboxed.start")

    def url(self) -> str:
        self._lab.calls.append("sandboxed.url")
        if self._lab.unreachable:
            raise agents.AgentFailed(self._lab.unreachable)
        return "http://127.0.0.1:17700"


class StandIn:
    def __init__(self) -> None:
        self.gateway = "absent"                 # absent, stopped, connected, unreachable
        self.world = False
        self.agent_image: str | None = None
        self.twin = False
        self.present: list[str] = []            # the lab's names of the pieces that are in
        self.notes: dict[str, str] = {}         # piece -> whose code put it in
        self.texts: dict[str, str] = {}         # piece -> the YAML it wrote
        self.version: int | None = None
        self.listed: list[dict] = []            # every proposal, whatever was answered
        self.review: dict[str, str] = {}        # chunk id -> what review_request() says of it
        self.checks = [
            preflight.Check("docker", True, "Docker Engine 28 or newer", "Docker Engine 29.2.1."),
            preflight.Check("keys.nvidia", True, "NVIDIA_API_KEY is set", "Found."),
        ]
        self.up_fails_at: str | None = None
        self.twin_fails: str | Exception | None = None     # its words, or the failure itself
        self.readings: list[dict] = []          # answers status() gives first, one each
        self.calls: list = []
        self.followers: list[Follower] = []
        # room.py, as the tests arrange it
        self.sources: dict[str, str] = {}       # piece -> whose code runs now (default: reference)
        self.unfilled: dict[str, list[int]] = {}
        self.room_notes: dict[str, str] = {}    # piece -> why room.py could not be used (Added.note)
        self.fails: dict[str, str] = {}         # piece -> what its last command fails with
        self.raises: dict[str, str] = {}        # piece -> what its own function fails with
        self.changed: set[str] = set()          # pieces whose code returns something new
        self.door_fails: str | None = None      # what the door's command fails with
        self.review_errors: dict[str, str] = {}  # chunk id -> why review_request() could not be used
        self.reloads = True                     # whether the sandbox says when it loaded a policy
        self.exits: set[str] = set()            # pieces whose code calls exit()
        self.unreachable: str | None = None     # why the agent in the sandbox cannot be reached
        self.empty_listings = 0                 # listings of the door that fail first, and say nothing
        self.late_load = False                  # an earlier change is loaded while an answer is given

    # -- what the tests arrange ----------------------------------------------------------

    def all_up(self) -> "StandIn":
        self.gateway, self.world, self.agent_image, self.twin = "connected", True, "m6lab-agent:abc", True
        return self

    def with_pieces(self, *whose: tuple[str, str]) -> "StandIn":
        """The pieces that are in, each with whose code put it there."""
        self.present = [piece for piece, _ in whose]
        self.notes = dict(whose)
        self.texts = {piece: TEXTS[piece] for piece in self.present if piece in TEXTS}
        self.version = len(self.present)
        return self

    # -- what the lab's functions answer -----------------------------------------------------

    def status(self, record: bool = True) -> dict:
        self.calls.append(("status", record))
        if self.readings:
            return self.readings.pop(0)
        return self.reading()

    def reading(self, **changed) -> dict:
        return {
            "cli": "0.1.12", "gateway": self.gateway, "port": 17670, "tls": True,
            "sandbox": settings.SANDBOX if self.gateway == "connected" and "sandbox" in self.present else None,
            "agent_image": self.agent_image, "world": self.world,
        } | changed

    def run_preflight(self, record: bool = True) -> list[preflight.Check]:
        self.calls.append("preflight")
        shell._record(Ran(("docker", "version", "--format", "{{.Server.Version}}"), 0, "29.2.1\n", "", 0.1, time.time()))
        return list(self.checks)

    def up(self, log=print, on_step=None, checks=None) -> None:
        self.calls.append("up")
        for step in runtime.STEPS:
            on_step(step)
            if step == self.up_fails_at:
                raise runtime.SetupFailed(f"Could not finish the {step} step: no route to host")
            log(f"{step}: done")
            if step == "images":
                shell._record(Ran(("docker", "pull", settings.GATEWAY_IMAGE), 0, "Pulled\n", "", 2.0, time.time()))
        self.gateway, self.world, self.agent_image = "connected", True, "m6lab-agent:abc"

    def pieces_in(self) -> list[str]:
        return list(self.present) if self.gateway == "connected" else []

    def record(self, piece: str, sandbox: str | None = None) -> dict | None:
        which = self.notes.get(piece)
        return {"sandbox": "sb-1", "which": which, "fingerprint": "f"} if which else None

    def triage(self, waiting: list[dict] | None = None) -> list[Triaged]:
        waiting = [p for p in self.listed if p["status"] == "pending"] if waiting is None else waiting
        self.calls.append(("triage", tuple(proposal["chunk_id"] for proposal in waiting)))
        which = self.sources.get("door", "reference")
        return [Triaged(proposal, self.review.get(proposal["chunk_id"], "ask"), which,
                        self.review_errors.get(proposal["chunk_id"]))
                for proposal in waiting]

    def load(self, piece: str) -> exercises.Source:
        return exercises.Source(None, self.sources.get(piece, "reference"),
                                list(self.unfilled.get(piece, [])))

    def lab_command(self, *argv: str) -> None:
        """A command of the lab's own: recorded, and nobody's exercise."""
        shell._record(Ran(tuple(argv), 0, "", "", 0.1, time.time()))

    def add(self, piece: str, on_command=None, on_step=None) -> Added:
        """In place of pieces.add(), with its rules for what is left alone and what is replaced."""
        self.calls.append(("add", piece))
        index = settings.PIECES.index(piece)
        if index and settings.PIECES[index - 1] not in self.present:
            raise pieces.OutOfOrder(pieces.out_of_order(settings.PIECES[index - 1], piece))
        if piece in self.exits:
            raise SystemExit(3)
        which = self.sources.get(piece, "reference")
        added = Added(piece, which, ok=True, unfilled=list(self.unfilled.get(piece, [])),
                      note=self.room_notes.get(piece))
        is_in = piece in self.present
        if piece == "door":
            if is_in:
                if self.notes.get("door") != which:     # room.py changed: its code answers now
                    self.notes["door"] = which
                    added.replaced = True
                else:
                    added.already = True
                return added
            self.lab_command("openshell", "rule", "clear", settings.SANDBOX)
            self.listed = [p for p in self.listed if p["status"] != "pending"]
            self.present.append("door")
            self.notes["door"] = which
            return added
        added.artifact, added.yaml = settings.ROOM_DIR / pieces.FILES[piece], TEXTS[piece]
        if piece in self.raises:
            added.ok, added.error = False, self.raises[piece]
            return added
        if is_in:
            if piece == "sandbox" and piece in self.changed:
                added.ok = False
                added.error = pieces.CHANGED
                return added
            if which == "reference" or piece == "sandbox" or (
                    piece not in self.changed and self.notes.get(piece) == "yours"):
                added.already, added.which = True, self.notes.get(piece, "unknown")
                return added
        if on_step:
            on_step("commands")
        for argv in COMMANDS[piece]:
            failed = piece in self.fails and argv is COMMANDS[piece][-1]
            ran = Ran(tuple(argv), 1 if failed else 0, "" if failed else "done\n",
                      f"{self.fails[piece]}\n" if failed else "", 0.2, time.time())
            shell._record(ran)
            added.ran.append(ran)
            if on_command:
                on_command(ran)
            if failed:
                added.ok, added.error = False, self.fails[piece]
                return added
        for step in SETTLE[piece]:
            if on_step:
                on_step(step)
        if piece == "sandbox":
            self.lab_command(*START_AGENT)
        if not is_in:
            self.present.append(piece)
        self.notes[piece], self.texts[piece] = which, TEXTS[piece]
        self.version = (self.version or 0) + 1
        self.changed.discard(piece)
        added.replaced = is_in
        return added

    def _answer(self, chunk_id: str, decision: str, reason: str) -> Added:
        """`openshell rule approve|reject`, with OpenShell 0.1.12's rule for what may follow what."""
        which = self.sources.get("door", "reference")
        done = Added("door", which, ok=True, unfilled=list(self.unfilled.get("door", [])))
        proposal = next((p for p in self.listed if p["chunk_id"] == chunk_id), None)
        argv = ["openshell", "rule", decision, settings.SANDBOX, "--chunk-id", chunk_id]
        if decision == "reject":
            argv += ["--reason", reason]
        may_follow = {"approve": ("pending", "rejected"), "reject": ("pending", "approved")}[decision]
        problem = self.door_fails
        if problem is None and proposal is None:
            problem = "chunk not found"
        if problem is None and proposal["status"] not in may_follow:
            problem = (f"chunk status is '{proposal['status']}', expected '{may_follow[0]}' or "
                       f"'{may_follow[1]}'")
        said = "approved" if decision == "approve" else "rejected"
        ran = Ran(tuple(argv), 1 if problem else 0, "" if problem else f"OK Chunk {said}.\n",
                  f"Error: {problem}\n" if problem else "", 0.3, time.time())
        shell._record(ran)
        done.ran.append(ran)
        if problem:
            done.ok, done.error = False, f"Error: {problem}"
            return done
        was, proposal["status"] = proposal["status"], said
        if said == "approved" or was == "approved":     # a rule went into the policy, or left it
            if self.late_load and self.followers:
                self.followers[-1].on_event(loaded(self.policy_hash()))
            self.version = (self.version or 0) + 1
            if self.reloads and self.followers:
                self.followers[-1].on_event(loaded(self.policy_hash()))
        return done

    def policy_hash(self) -> str | None:
        return None if self.version is None else f"{self.version:064x}"

    def decide(self, chunk_id: str, decision: str, reason: str = "") -> Added:
        self.calls.append(("decide", chunk_id, decision, reason))
        return self._answer(chunk_id, decision, reason)

    def revoke(self, chunk_id: str, reason: str = "") -> Added:
        self.calls.append(("revoke", chunk_id, reason))
        return self._answer(chunk_id, "reject", reason or proposals.TAKEN_BACK)

    def all_listed(self, sandbox: str = settings.SANDBOX) -> list[dict]:
        if self.empty_listings:
            self.empty_listings -= 1
            return []
        return [dict(proposal) for proposal in self.listed]

    def reset(self, log=print) -> None:
        self.calls.append("reset")
        self.present, self.notes, self.texts, self.listed, self.version = [], {}, {}, [], None

    def _follower(self, on_event, **options) -> Follower:
        follower = Follower(on_event, **options)
        self.followers.append(follower)
        return follower

    def install(self, monkeypatch) -> "StandIn":
        twin, sandboxed = Twin(self), Sandboxed(self)
        monkeypatch.setattr(runtime, "status", self.status)
        monkeypatch.setattr(runtime, "up", self.up)
        monkeypatch.setattr(preflight, "run_preflight", self.run_preflight)
        monkeypatch.setattr(pieces, "pieces_in", self.pieces_in)
        monkeypatch.setattr(pieces, "record", self.record)
        monkeypatch.setattr(pieces, "sandbox_id", lambda: "sb-1" if "sandbox" in self.pieces_in() else None)
        monkeypatch.setattr(pieces, "written", lambda piece: self.texts.get(piece))
        monkeypatch.setattr(pieces, "policy_version", lambda: self.version)
        monkeypatch.setattr(pieces, "policy_hash", self.policy_hash)
        monkeypatch.setattr(proposals, "listed", self.all_listed)
        monkeypatch.setattr(proposals, "triage", self.triage)
        monkeypatch.setattr(proposals, "decide", self.decide)
        monkeypatch.setattr(proposals, "revoke", self.revoke)
        monkeypatch.setattr(pieces, "add", self.add)
        monkeypatch.setattr(pieces, "reset", self.reset)
        monkeypatch.setattr(exercises, "load", self.load)
        monkeypatch.setattr(runtime, "clear_dropbox", lambda: self.calls.append("clear_dropbox"))
        monkeypatch.setattr(agents, "plain", lambda: twin)
        monkeypatch.setattr(agents, "sandboxed", lambda: sandboxed)
        monkeypatch.setattr(feed, "LogFollower", self._follower)
        return self


class Page:
    """An engine with its session, and every event it published."""

    def __init__(self, **options) -> None:
        self.bus = EventBus()
        self.session = Session(self.bus, cards=content.cards, artifacts=behind.starting)
        self.engine = Engine(self.session, self.bus, **{"recheck_s": 0, "door_s": 3600, **options})
        self.events = []
        self.bus.listen(self.events.append)

    @property
    def view(self):
        return self.session.view

    def of(self, kind: str) -> list[dict]:
        return [event.data for event in self.events if event.type == kind]

    def forget(self) -> None:
        self.events.clear()

    def story(self) -> list[str]:
        """The events in order, each as a few words: enough to check what came before what."""
        told = []
        for event in self.events:
            data = event.data
            if event.type == "phase":
                told.append(f"phase {data['phase']}")
            elif event.type == "sandbox":
                piece = data.get("piece") or {}
                told.append(f"sandbox {data['status']} step={data['step']} "
                            f"piece={piece.get('name', '-')}:{piece.get('status', '-')}")
            elif event.type == "pending":
                told.append(f"pending {len(data['cards'])}")
            elif event.type == "decision":
                told.append(f"decision {data['decision']}")
            elif event.type == "export":
                told.append(f"export {data['status']}")
            elif event.type in ("snapshot", "notice"):
                told.append(event.type)
        return told

    def commands(self) -> list[dict]:
        """Each command as it stands now: a command is shown again when more is known of it."""
        latest: dict[str, dict] = {}
        for command in self.of("command"):
            latest[command["id"]] = command
        return list(latest.values())


def in_order(story: list[str], wanted: list[str]) -> bool:
    """Whether `wanted` appear in `story` in that order, with anything in between."""
    rest = iter(story)
    return all(any(told == want for told in rest) for want in wanted)


async def settle() -> None:
    """Let what worker threads handed to the loop run."""
    for _ in range(5):
        await asyncio.sleep(0)
