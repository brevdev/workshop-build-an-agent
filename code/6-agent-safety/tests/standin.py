"""A stand-in for everything outside the lab's server: Docker, OpenShell and the two agents.

It holds in memory what the real things would hold (is the gateway up, which pieces are in,
what waits at the door) and answers the lab's own functions from it, so the engine can be
tested without starting anything. What the real things do is proven elsewhere: by the lab's
self-test, and by the server's check against a real gateway.
"""

from __future__ import annotations

import time

from lab import agents, pieces, preflight, proposals, runtime, settings, shell
from lab.proposals import Triaged
from lab.server import feed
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
        if self._lab.twin_fails:
            raise agents.AgentFailed(self._lab.twin_fails)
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
        self.twin_fails: str | None = None
        self.readings: list[dict] = []          # answers status() gives first, one each
        self.calls: list = []
        self.followers: list[Follower] = []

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
        return [Triaged(proposal, self.review.get(proposal["chunk_id"], "ask"), "reference")
                for proposal in waiting]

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
        monkeypatch.setattr(proposals, "listed", lambda sandbox=settings.SANDBOX: [dict(p) for p in self.listed])
        monkeypatch.setattr(proposals, "triage", self.triage)
        monkeypatch.setattr(agents, "plain", lambda: twin)
        monkeypatch.setattr(agents, "sandboxed", lambda: sandboxed)
        monkeypatch.setattr(feed, "LogFollower", self._follower)
        return self
