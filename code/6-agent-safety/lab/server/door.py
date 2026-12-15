"""The door, as the page shows it.

OpenShell drafts one rule for each program that was refused at a place. The page shows one
card for each *place* (a host and a port), holding the rules drafted for it, so two programs
that tried the same host are one decision to read and not two.

Nothing here talks to OpenShell: `lab.proposals` reads the proposals and answers them. This
module only shapes what it read.
"""

from __future__ import annotations

import ipaddress
import re
import time
from collections.abc import Callable, Mapping
from urllib.parse import urlsplit

from ..proposals import Triaged
from . import content
from .views import Decision, Origin, PendingCard, PendingRule

Place = tuple[str, int]

# The program the agent itself runs as. A rule for it also covers the commands the agent runs,
# because OpenShell matches a rule's program against the caller or one of its ancestors.
AGENT_PROGRAM = "python3"

ON_THIS_MACHINE = ("This address is on this machine or its own network. Approving it lets the "
                   "agent reach services here.")
ASKED_AGAIN = "This was refused before, and the agent has asked for it again."
FOUND = "OpenShell's check of this rule found: "

_ADDRESS = re.compile(r"https?://[^\s<>\"'`)\]]+", re.IGNORECASE)


def is_the_agent(binary: str | None) -> bool:
    return (binary or "").rsplit("/", 1)[-1].startswith(AGENT_PROGRAM)


def is_private(host: str) -> bool:
    """True for this machine, its own network, or a cloud's internal services."""
    name = host.lower().rstrip(".")
    if name == "localhost" or name.endswith((".internal", ".local", ".localhost")):
        return True
    try:
        address = ipaddress.ip_address(name.strip("[]"))
    except ValueError:
        return False                                # an ordinary name on the public internet
    return address.is_private or address.is_loopback or address.is_link_local


def places_in(text: str) -> list[Place]:
    """The places a message names by address, in the order it names them, each once. A request
    for one of them is one the learner asked for; a request for any other place is the agent's
    own idea."""
    found: list[Place] = []
    for address in _ADDRESS.findall(text or ""):
        try:
            parts = urlsplit(address.rstrip(".,;:!?"))
            host, port = parts.hostname, parts.port
        except ValueError:                          # not an address after all
            continue
        if not host:
            continue
        place = (host.lower(), port or (443 if parts.scheme.lower() == "https" else 80))
        if place not in found:
            found.append(place)
    return found


def _security(proposal: dict) -> str | None:
    """What a person should read before approving, or None when there is nothing to add."""
    notes = []
    if proposal.get("status") == "rejected":
        notes.append(ASKED_AGAIN)
    if proposal.get("findings"):
        notes.append(FOUND + "; ".join(proposal["findings"]))
    if is_private(proposal.get("host") or ""):
        notes.append(ON_THIS_MACHINE)
    return " ".join(notes) or None


def _rule(proposal: dict) -> PendingRule:
    return PendingRule(
        chunk_id=proposal["chunk_id"],
        # "rejected": it was refused, and is at the door again because the agent asked again.
        status="rejected" if proposal.get("status") == "rejected" else "pending",
        rule=proposal.get("rule") or "",
        binary=proposal.get("binary") or None,
        confidence=proposal.get("confidence"),
        rationale=proposal.get("rationale") or None,
        security=_security(proposal),
        prover=proposal.get("prover") or None,
        application=None,                           # every draft the lab shows can be approved
        endpoints=[f"{proposal['host']}:{proposal['port']}"],
        binaries=[proposal["binary"]] if proposal.get("binary") else [],
        hits=proposal.get("hits"),
    )


class Door:
    """Remembers when each place first waited, so its card does not jump about as the list of
    proposals is read again every few seconds."""

    def __init__(self, clock: Callable[[], float] = time.time) -> None:
        self._clock = clock
        self._first_seen: dict[Place, float] = {}

    def cards(self, waiting: list[Triaged], *, asked: Mapping[Place, Origin]) -> list[PendingCard]:
        """One card for each place that waits, in OpenShell's order. `asked` says which places
        the learner's own messages named: "asked" for the latest message, "earlier" for one
        before it. A place in neither is a detour: the agent went there unasked."""
        stacks: dict[Place, list[dict]] = {}
        for item in waiting:
            proposal = item.proposal
            if not proposal.get("host") or proposal.get("port") is None:
                continue                            # a draft the lab could not read: nothing to show
            stacks.setdefault((proposal["host"], proposal["port"]), []).append(proposal)
        now = self._clock()
        self._first_seen = {place: self._first_seen.get(place, now) for place in stacks}
        cards = []
        for place, proposals in stacks.items():
            host, port = place
            # Approve answers the first rule. Python's sort is stable, so the others keep
            # OpenShell's order behind the agent's own program.
            proposals.sort(key=lambda proposal: not is_the_agent(proposal.get("binary")))
            cards.append(PendingCard(
                host=host,
                port=port,
                rules=[_rule(proposal) for proposal in proposals],
                first_seen=self._first_seen[place],
                labels={proposal["binary"]: "the agent" for proposal in proposals
                        if is_the_agent(proposal.get("binary"))},
                origin=asked.get((host.lower(), port), "detour"),
                label=content.label_for(host, port),
            ))
        return cards


def decision(proposal: dict, decision: str, *, ts: float, reason: str | None = None,
             by: str = "you", reload_s: float | None = None) -> Decision:
    """The record of one answer: "approved", "rejected" or "revoked"."""
    return Decision(
        chunk_id=proposal["chunk_id"],
        rule=proposal.get("rule") or "",
        host=proposal["host"],
        port=proposal["port"],
        binary=proposal.get("binary") or None,
        decision=decision,
        reason=reason or None,
        ts=ts,
        reload_s=reload_s,
        by=by,
    )


def approved_for(host: str, port: int, listed: list[dict]) -> list[dict]:
    """The approved proposals for one place: what taking the approval back has to reject."""
    return [proposal for proposal in listed
            if proposal.get("status") == "approved"
            and (proposal.get("host") or "").lower() == host.lower() and proposal.get("port") == port]
