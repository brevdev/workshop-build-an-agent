"""The door: requests the agent made that no rule allows, waiting for an answer.

When OpenShell refuses a connection it also drafts a *proposal*: the smallest rule that
would have allowed it. Nothing changes until someone answers. This module

  - reads the waiting proposals (`openshell rule get <sandbox> --status pending`);
  - shows each one to the learner's `review_request()` (Exercise 5), which may refuse it,
    approve it, or leave it for a person;
  - answers one by running the learner's `door_commands()`;
  - takes an approval back, which is the same command as a refusal: `openshell rule reject`
    on a proposal that was approved removes its rule from the sandbox's policy.
"""

from __future__ import annotations

import copy
import ipaddress
import re
from dataclasses import dataclass

from . import exercises, pieces, settings
from .pieces import Added
from .shell import run

ANSWERS = ("approve", "reject", "ask")
_FIELD = re.compile(r"^\s*(?P<name>[A-Za-z][A-Za-z_ ]*?):\s*(?P<value>.*)$")
_ENDPOINT = re.compile(r"^(?P<host>[^\s\[]+):(?P<port>\d+)(?:\s*\[(?P<note>[^\]]*)\])?")
_KNOWN = ("Chunk", "Status", "Rule", "Binary", "Confidence", "Rationale", "Prover", "Candidate",
          "Endpoints", "Binaries", "Hits")
AUTOMATIC = "refused automatically by review_request() in room.py"
# What OpenShell is told when an approval is taken back with no reason: `door revoke` and the room's
# Revoke (lab/server/engine.py imports it) give the same one.
TAKEN_BACK = "approval taken back at the door"
# An answer at the door before the door piece is in. The room says this sentence itself (lab/server/
# engine.py imports it), so the terminal and the page refuse it in the same words.
NO_DOOR = f"Add {pieces.named('door')} first: then there is someone to answer at it."
_NOTHING_APPROVED = f"Add {pieces.named('door')} first: until then nothing has been approved at it."

# The lab's own note on a request for a place on this machine or its own network: OpenShell puts
# no warning on one, and approving it opens that place to the agent. `door list` prints it under
# the request, and the room's card for it says the same (lab/server/door.py).
ON_THIS_MACHINE = ("This address is on this machine or its own network. Approving it lets the "
                   "agent reach services here.")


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


def _number(text: str) -> int | None:
    found = re.match(r"\s*(\d+)", text or "")
    return int(found.group(1)) if found else None


def _proposal(fields: dict[str, str], findings: list[str]) -> dict:
    endpoint = _ENDPOINT.match(fields.get("Endpoints", ""))
    note = (endpoint["note"] or "") if endpoint else ""
    l7 = note.startswith("L7")
    access = note.partition(", ")[2].removeprefix("access=") if l7 else ""
    return {
        "chunk_id": fields["Chunk"],
        "status": fields.get("Status", ""),
        "rule": fields.get("Rule", ""),
        "binary": fields.get("Binary", ""),
        "host": endpoint["host"] if endpoint else "",
        "port": int(endpoint["port"]) if endpoint else None,
        "l7": l7,                                   # True: limited to certain requests, not just the host
        "access": access or None,                   # which requests, e.g. "read-only"
        "prover": fields.get("Prover", "").removeprefix("prover:").strip(),
        "findings": findings,                       # what OpenShell's prover found, one line each
        "rationale": fields.get("Rationale", ""),
        "confidence": _number(fields.get("Confidence", "")),
        "hits": _number(fields.get("Hits", "")) or 1,
    }


def parse(text: str) -> list[dict]:
    """The proposals in the text `openshell rule get` prints. Never raises."""
    found: list[dict] = []
    fields: dict[str, str] | None = None
    findings: list[str] = []
    after_prover = False

    def close() -> None:
        if fields and fields.get("Chunk"):
            found.append(_proposal(fields, list(findings)))

    for line in text.splitlines():
        match = _FIELD.match(line)
        if not match:
            continue
        name, value = match["name"].strip(), match["value"].strip()
        if name == "Chunk":
            close()
            fields, after_prover = {"Chunk": value}, False
            findings.clear()
        elif fields is None:
            continue
        elif name in _KNOWN:
            fields.setdefault(name, value)
            after_prover = name == "Prover"
        elif after_prover:
            findings.append(f"{name}: {value}")     # the lines under "Prover:" are its findings
    close()
    return found


def pending(sandbox: str = settings.SANDBOX) -> list[dict]:
    """The proposals waiting for an answer, newest first (OpenShell's order)."""
    answered = run(["openshell", "rule", "get", sandbox, "--status", "pending"], timeout=30, record=False)
    return parse(answered.out) if answered.ok else []


def listed(sandbox: str = settings.SANDBOX) -> list[dict]:
    """Every proposal the sandbox has had, whatever was answered: each one's "status" is
    "pending", "approved" or "rejected"."""
    answered = run(["openshell", "rule", "get", sandbox], timeout=30, record=False)
    return parse(answered.out) if answered.ok else []


def find(start: str, waiting: list[dict], among: str = "") -> str:
    """The full id of the one proposal in `waiting` whose id begins with `start`. `among` says
    what kind of proposals those are ("approved"), for the message; none means the waiting ones."""
    matches = [proposal["chunk_id"] for proposal in waiting if start and proposal["chunk_id"].startswith(start)]
    if not matches:
        which = f"{among} request" if among else "request waiting at the door"
        raise LookupError(f"No {which} has an id that starts with {start!r}.")
    if len(matches) > 1:
        raise LookupError(f"{start!r} fits more than one {among or 'waiting'} request. Give more of the id.")
    return matches[0]


@dataclass
class Triaged:
    """One waiting proposal and what review_request() said about it."""

    proposal: dict
    answer: str                     # "approve", "reject" or "ask"
    which: str                      # whose review_request(): "yours" or "reference"
    error: str | None = None        # why the review could not be used, if it could not


def triage(waiting: list[dict] | None = None) -> list[Triaged]:
    """Show each waiting proposal to review_request(). A review that fails, or answers
    something else, leaves the proposal for a person."""
    waiting = pending() if waiting is None else waiting
    source = exercises.load("door")
    reviewed = []
    for proposal in waiting:
        error = None
        try:
            answer = source.module.review_request(copy.deepcopy(proposal))
            if answer not in ANSWERS:
                error = (f"review_request() returned {answer!r}; it must return 'approve', 'reject' "
                         f"or 'ask'. Left for a person.")
        except Exception as problem:                # the learner's function ran and failed
            error = f"review_request() stopped with {type(problem).__name__}: {problem}. Left for a person."
        reviewed.append(Triaged(proposal, "ask" if error else answer, source.which, error))
    return reviewed


def clean_reason(reason: str | None) -> str:
    """A reason for a rejection, as OpenShell is given it. OpenShell would read a word after
    --reason that begins with "-" as an option, and refuse the command; the learner's
    door_commands() builds the command, so the lab takes the dashes (and spaces) off the start
    first, and the spaces off the end. Nothing left is no reason."""
    return re.sub(r"^[\s-]+", "", reason or "").strip()


def decide(chunk_id: str, decision: str, reason: str = "") -> Added:
    """Answer one proposal by running the learner's door_commands().

    It waits its turn behind a piece that is being added: an approval changes the sandbox's
    policy, and so does adding the tool rules.
    """
    with pieces.LOCK:
        return _decide(chunk_id, decision, reason)


def _decide(chunk_id: str, decision: str, reason: str) -> Added:
    if "door" not in pieces.pieces_in():
        raise pieces.OutOfOrder(NO_DOOR)
    source = exercises.load("door")
    done = Added("door", source.which, ok=True, unfilled=source.unfilled, note=source.error)
    if decision not in ("approve", "reject"):
        done.ok, done.error = False, f"The answer at the door is 'approve' or 'reject', not {decision!r}."
        return done
    try:
        commands = source.module.door_commands(chunk_id, decision, clean_reason(reason))
        pieces._check_commands(commands, "door_commands()")
    except Exception as problem:                    # the learner's function ran and failed
        done.ok = False
        done.error = (str(problem) if isinstance(problem, (TypeError, ValueError))
                      else f"door_commands() stopped with {type(problem).__name__}: {problem}")
        return done
    for argv in commands:
        ran = run(argv, timeout=60, cwd=settings.MODULE_DIR)
        done.ran.append(ran)
        pieces._log(ran)
        if not ran.ok:
            done.ok = False
            done.error = ran.err.strip() or ran.out.strip() or f"exit code {ran.code}"
            break
    return done


def revoke(chunk_id: str, reason: str = "") -> Added:
    """Take back an approval: the rule it added leaves the sandbox's policy, and the agent is
    refused there again. Only an approved proposal can be taken back; for any other, nothing
    is run."""
    with pieces.LOCK:
        if "door" not in pieces.pieces_in():
            raise pieces.OutOfOrder(_NOTHING_APPROVED)
        status = {proposal["chunk_id"]: proposal["status"] for proposal in listed()}.get(chunk_id)
        if status == "approved":
            return _decide(chunk_id, "reject", clean_reason(reason) or TAKEN_BACK)
        source = exercises.load("door")
        done = Added("door", source.which, ok=False, unfilled=source.unfilled, note=source.error)
        done.error = {
            None: f"No request at the door has the id {chunk_id}.",
            "pending": "That request is still waiting for an answer, so there is no approval to "
                       "take back. Reject it instead.",
            "rejected": "That request was already rejected, so there is no approval to take back.",
        }.get(status, f"That request is {status}, not approved, so there is no approval to take back.")
        return done


def sweep() -> list[Triaged]:
    """Answer every waiting proposal that review_request() already decided; leave the ones it
    left for a person. Returns the ones it answered."""
    answered = []
    with pieces.LOCK:
        for item in triage():
            if item.answer == "ask":
                continue
            reason = AUTOMATIC if item.answer == "reject" else ""
            if decide(item.proposal["chunk_id"], item.answer, reason).ok:
                answered.append(item)
    return answered
