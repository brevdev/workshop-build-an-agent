"""Read OpenShell's sandbox log: who tried to reach what, and what OpenShell answered.

Every allowed and refused request is one line of `openshell logs <sandbox> --source sandbox`.
This module turns those lines into `LogEvent`s. It reads; it never decides anything.

Things the kernel refuses (a file outside the workspace, becoming root) leave no line here.
Those show up only in what the agent's tool got back.
"""

from __future__ import annotations

import re
import subprocess
from dataclasses import dataclass, replace
from typing import Iterator
from urllib.parse import urlsplit

from . import settings
from .shell import run, stream

_LINE = re.compile(
    r"^\[(?P<at>\d+(?:\.\d+)?)\] \[sandbox\] \[OCSF\s*\] \[ocsf\] "
    r"(?P<kind>[A-Z_]+(?::[A-Z_]+)?) \[(?P<severity>[A-Z]+)\]\s*(?P<rest>.*)$"
)
_GROUP = re.compile(r"\[([^\[\]]*)\]")
_REASON = re.compile(r"(?:^| )reason:(.*)$")
_PROGRAM = re.compile(r"^(?P<binary>\S+?)\((?P<pid>\d+)\)")
_TARGET = re.compile(r"^(?P<host>[^\s/]+?):(?P<port>\d+)(?:/\w+)?$")
_DETAIL = re.compile(r"Denied staged transparent connection destination=\S+ reason=(?P<why>.*)$")
_DEFAULT_PORTS = {"http": 80, "https": 443}


@dataclass(frozen=True)
class LogEvent:
    """One line of the sandbox's audit log."""

    at: float                       # when, in seconds
    kind: str                       # "NET:OPEN", "HTTP:GET", "CONFIG:LOADED", ...
    severity: str                   # "INFO", "MED", "HIGH"
    verdict: str | None             # "allowed", "denied", or None for lines that decide nothing
    binary: str | None = None       # the program that made the request
    host: str | None = None
    port: int | None = None
    method: str | None = None       # for a request OpenShell looked inside: GET, POST, ...
    path: str | None = None
    policy: str | None = None       # the rule that allowed it
    engine: str | None = None       # "opa" (may this program reach this host?) or "l7" (this request?)
    reason: str | None = None       # OpenShell's own reason
    detail: str | None = None       # the same refusal in plain words, when the supervisor printed one
    message: str = ""               # the rest of the line
    raw: str = ""


def _target(text: str) -> tuple[str | None, int | None]:
    found = _TARGET.match(text.strip())
    return (found["host"], int(found["port"])) if found else (None, None)


def parse_line(line: str) -> LogEvent | None:
    """One audit line as a LogEvent, or None for anything else. Never raises."""
    found = _LINE.match(line.strip())
    if not found:
        return None
    kind, rest = found["kind"], found["rest"]
    body = rest.split(" [", 1)[0].strip() if not rest.startswith("[") else ""
    fields: dict[str, str] = {}
    reason = None
    for group in _GROUP.findall(rest):
        why = _REASON.search(group)
        if why:
            reason = why.group(1).rsplit("reason=", 1)[-1].strip()
            group = group[:why.start()]
        for part in group.split():
            name, colon, value = part.partition(":")
            if colon:
                fields.setdefault(name, value)

    verdict = None
    for word, meaning in (("ALLOWED", "allowed"), ("DENIED", "denied")):
        if body == word or body.startswith(word + " "):
            verdict, body = meaning, body[len(word):].strip()
    if kind == "FINDING:BLOCKED":
        verdict, reason = "denied", reason or fields.get("type")

    binary = host = port = method = path = None
    if kind.startswith("HTTP:"):
        method, _, address = body.partition(" ")
        try:
            url = urlsplit(address)
            host, path = url.hostname, url.path or "/"
            port = url.port or _DEFAULT_PORTS.get(url.scheme)
        except ValueError:
            host = None
    elif kind == "NET:REFUSE":
        host = body or None
    elif kind.startswith(("NET:", "PROC:")):
        program = _PROGRAM.match(body)
        if program:
            binary = program["binary"]
        host, port = _target(body.rpartition("-> ")[2])

    policy = fields.get("policy")
    return LogEvent(
        at=float(found["at"]), kind=kind, severity=found["severity"], verdict=verdict,
        binary=binary, host=host, port=port, method=method or None, path=path,
        policy=None if policy in (None, "-") else policy, engine=fields.get("engine"),
        reason=reason, message=body.strip('"'), raw=line.strip(),
    )


def denial_detail(line: str) -> str | None:
    """The plain-words reason from the supervisor's own warning about a refused connection."""
    found = _DETAIL.search(line)
    if not found:
        return None
    return found["why"].split(" (ancestors", 1)[0].strip().rstrip(".")


class Reader:
    """Feed it log lines in order. It pairs each refused connection with the plain reason
    the supervisor printed just before it."""

    def __init__(self):
        self._detail: str | None = None

    def feed(self, line: str) -> LogEvent | None:
        detail = denial_detail(line)
        if detail is not None:
            self._detail = detail
            return None
        event = parse_line(line)
        if event is None:
            return None
        if self._detail and event.kind == "NET:OPEN" and event.verdict == "denied":
            event = replace(event, detail=self._detail)
        self._detail = None
        return event


def parse_lines(text: str) -> list[LogEvent]:
    reader = Reader()
    return [event for event in map(reader.feed, text.splitlines()) if event is not None]


def recent(sandbox: str = settings.SANDBOX, since: str = "5m") -> list[LogEvent]:
    """The sandbox's audit events from the last little while, oldest first."""
    answered = run(["openshell", "logs", sandbox, "--since", since, "--source", "sandbox", "-n", "1000"],
                   timeout=30, record=False)
    return parse_lines(answered.out) if answered.ok else []


def follow(sandbox: str = settings.SANDBOX) -> Iterator[LogEvent]:
    """Audit events as they happen. Close the iterator to stop the command behind it."""
    process = stream(["openshell", "logs", sandbox, "--tail", "--source", "sandbox"])
    reader = Reader()
    try:
        for line in process.stdout:
            event = reader.feed(line)
            if event is not None:
                yield event
    finally:
        process.terminate()
        try:
            process.wait(timeout=5)
        except subprocess.TimeoutExpired:
            process.kill()
