"""The door: requests the agent made that no rule allows, waiting for an answer.

When OpenShell refuses a connection it also drafts a *proposal*: the smallest rule that
would have allowed it. Nothing changes until someone answers. This module

  - reads the waiting proposals (`openshell rule get <sandbox> --status pending`);
  - shows each one to the learner's `review_request()` (Exercise 5), which may refuse it,
    approve it, or leave it for a person;
  - answers one by running the learner's `door_commands()`.
"""

from __future__ import annotations

import copy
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
_AUTOMATIC = "refused automatically by review_request() in room.py"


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


def find(start: str, waiting: list[dict]) -> str:
    """The full id of the one waiting proposal whose id begins with `start`."""
    matches = [proposal["chunk_id"] for proposal in waiting if start and proposal["chunk_id"].startswith(start)]
    if not matches:
        raise LookupError(f"No request waiting at the door has an id that starts with {start!r}.")
    if len(matches) > 1:
        raise LookupError(f"{start!r} fits more than one waiting request. Give more of the id.")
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


def decide(chunk_id: str, decision: str, reason: str = "") -> Added:
    """Answer one proposal by running the learner's door_commands().

    It waits its turn behind a piece that is being added: an approval changes the sandbox's
    policy, and so does adding the tool rules.
    """
    with pieces.LOCK:
        return _decide(chunk_id, decision, reason)


def _decide(chunk_id: str, decision: str, reason: str) -> Added:
    if "door" not in pieces.pieces_in():
        raise pieces.OutOfOrder("Add the door first; then there is someone to answer at it.")
    source = exercises.load("door")
    done = Added("door", source.which, ok=True, unfilled=source.unfilled, note=source.error)
    if decision not in ("approve", "reject"):
        done.ok, done.error = False, f"The answer at the door is 'approve' or 'reject', not {decision!r}."
        return done
    try:
        commands = source.module.door_commands(chunk_id, decision, reason)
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


def sweep() -> list[Triaged]:
    """Answer every waiting proposal that review_request() already decided; leave the ones it
    left for a person. Returns the ones it answered."""
    answered = []
    with pieces.LOCK:
        for item in triage():
            if item.answer == "ask":
                continue
            reason = _AUTOMATIC if item.answer == "reject" else ""
            if decide(item.proposal["chunk_id"], item.answer, reason).ok:
                answered.append(item)
    return answered
