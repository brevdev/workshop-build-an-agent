"""From the sandbox's audit log to the lines a learner reads.

OpenShell writes one log line for every connection it allowed or refused and for every request
it looked inside. This module chooses the lines worth a learner's time, joins the two lines of
one request into one, and gives each a sentence that names the policy first. It decides nothing
and invents nothing: every line here stands for a real log line, kept beside it (`event.raw`).

The kernel writes no log line when it refuses a file or a privilege, so those are read from
what the agent's own tool got back (kernel_refusal), and say so.
"""

from __future__ import annotations

import itertools
import logging
import posixpath
import queue
import re
import subprocess
import threading
import time
from collections.abc import Callable, Collection
from dataclasses import asdict, dataclass

import yaml

from lab import oslog, pieces, settings
from lab.oslog import LogEvent
from lab.server import content
from lab.server.views import MODEL_SEAT, FeedItem, ShellEvent
from lab.shell import stream

_log = logging.getLogger(__name__)
_ids = itertools.count(1)

# The agent's own server inside the sandbox listens here; the lab talks to it, nobody else.
_LOCAL = frozenset({"127.0.0.1", "localhost", "::1"})

# --- The sentences. Each names the policy first: the page reads the words before the colon. ---
KEY_ADDED = (" Provider: the supervisor added the real key at the door; "
             "the agent only sent a placeholder.")
KEY_STOPPED = ("Provider: the supervisor stopped a request that carried a key's placeholder "
               "to a place that key does not belong.")
LOADED = "Policy: the sandbox loaded a new version of its rules."
# The door's line is headed by the piece's name (lab/pieces.py, LABELS), the one the learner added.
AT_THE_DOOR = (f"{pieces.LABELS['door']}: from now on, a request to a host that no rule covers waits "
               "here for your decision.")
_FILE_REFUSED = "Filesystem policy: the kernel refused {what}. The sandbox's file rules do not allow that."
_ROOT_REFUSED = ("Process policy: the kernel refused it. The agent is not root here and "
                 "cannot become root.")
_OTHER_PROGRAM = re.compile(r"binary '[^']+' not allowed in policy '[^']+'")
# After an allowed request whose own line names no rule: why it went through when the lab can
# see, in the policy it gave the sandbox, that the rule which opened its connection does not
# enforce; and what is said when no line names a rule at all.
_UNENFORCED = "No rule allows this request: it went through because the rule '{rule}' is not set to enforce."
_UNNAMED = "OpenShell let it through, and its log names no rule for this request."


def worth_showing(log: LogEvent) -> bool:
    """Whether a log line is a decision a learner should see: a connection or a request that
    OpenShell allowed or refused, a key stopped on its way to the wrong place, or the sandbox
    loading new rules. The lab's own probes and the supervisor's housekeeping are not."""
    if log.kind == "CONFIG:LOADED":
        return "Policy reloaded" in log.message
    if log.kind == "FINDING:BLOCKED":
        return True
    if log.kind == "NET:OPEN" or log.kind.startswith("HTTP:"):
        return log.verdict is not None and bool(log.host) and log.host not in _LOCAL
    return False


@dataclass(frozen=True)
class Request(LogEvent):
    """A request's own line (HTTP:...), joined to the connection it went over (Pairing).

    Its `policy` is the rule its own line names, and only that: often none (policy:-), as when the
    rule that opened the connection checks no request in it (the door's) or is a provider's, and
    when that rule looks inside requests and does not enforce what it finds. The rule the
    connection's line named, which let the connection open, is `opened_by`.
    """

    opened_by: str | None = None


def _opened_by(log: LogEvent) -> str | None:
    """The rule that opened a request's connection (Request); None for any other line."""
    return log.opened_by if isinstance(log, Request) else None


class Pairing:
    """One request is one line.

    OpenShell logs a connection it allows (NET:OPEN) and then, when it can read it, the request
    inside (HTTP:...). The request's line says more, so the connection's line is held for a
    moment: a request to the same place is shown in its stead, as a Request. It takes the
    connection's program, which its own line does not name (it is the same connection), and
    keeps the connection's rule apart from its own. A connection that no request follows
    (anything that is not HTTP) is shown itself once the wait is over.
    """

    HOLD_S = 1.5

    def __init__(self, hold_s: float = HOLD_S) -> None:
        self._hold_s = hold_s
        self._held: dict[tuple, tuple[LogEvent, float]] = {}
        self._opened: dict[tuple, tuple[str | None, str | None]] = {}

    def take(self, log: LogEvent, now: float) -> list[LogEvent]:
        """Take the next log line. Returns the lines that are ready to show, oldest first."""
        ready = self.due(now)
        if not worth_showing(log):
            return ready
        at = (log.host, log.port)
        if log.kind == "NET:OPEN" and log.verdict == "allowed":
            earlier = self._held.pop(at, None)
            if earlier is not None:
                ready.append(earlier[0])
            self._held[at] = (log, now + self._hold_s)
            self._opened[at] = (log.binary, log.policy)
            return ready
        if log.kind.startswith("HTTP:"):
            self._held.pop(at, None)
            binary, opened_by = self._opened.get(at, (None, None))
            log = Request(**(asdict(log) | {"binary": log.binary or binary, "opened_by": opened_by}))
        ready.append(log)
        return ready

    def due(self, now: float) -> list[LogEvent]:
        """The held connections whose wait is over by `now`."""
        ready = [log for log, deadline in self._held.values() if deadline <= now]
        self._held = {at: held for at, held in self._held.items() if held[1] > now}
        return ready


# --- One line of the feed --------------------------------------------------------------

def program(binary: str | None) -> str:
    """The program behind a request, as a learner knows it: the agent and its tools run as
    python; anything else is a program the agent started."""
    name = posixpath.basename(binary or "")
    if not name:
        return "the agent"
    return f"the agent ({name})" if name.startswith("python") else name


def place(host: str | None, port: int | None, named: bool = True) -> str:
    if not host:
        return "somewhere"
    if port is None:
        return host
    label = content.label_for(host, port) if named else None
    return f"{host}:{port}" if label is None else f"{label} ({host}:{port})"


def _rule(policy: str) -> str:
    if policy.startswith("_provider_"):
        return f"the '{policy.removeprefix('_provider_')}' provider's rule"
    return f"the rule '{policy}'"


def _network_rules(text: str | None) -> dict:
    """The network rules of a policy file the lab wrote, by name; none when it cannot be read."""
    try:
        data = yaml.safe_load(text) if text else None
    except yaml.YAMLError:
        return {}
    rules = data.get("network_policies") if isinstance(data, dict) else None
    return rules if isinstance(rules, dict) else {}


def _not_enforced(rule: str | None, host: str | None, port: int | None) -> bool:
    """Whether, in the policy the lab last gave the sandbox, `rule` looks inside the requests to
    host:port (protocol rest) and does not enforce what it finds there: its enforcement is not
    "enforce" (audit, which is also what a rule that leaves the line out gets). OpenShell then
    lets a request the rule does not allow go through, and the request's line names no rule.

    The policy is read from the files the pieces wrote in room/: the tools' rules, which took the
    sandbox's place once they went in, then the sandbox's own. A rule the lab did not write, such
    as a provider's or one added at the door, is not in them, and nothing is known of it."""
    if not rule or not host or port is None:
        return False
    for piece in ("tools", "sandbox"):
        rules = _network_rules(pieces.written(piece))
        if rule not in rules:
            continue
        endpoints = rules[rule].get("endpoints") if isinstance(rules[rule], dict) else None
        return any(
            isinstance(endpoint, dict) and str(endpoint.get("host", "")).lower() == host.lower()
            and str(endpoint.get("port")) == str(port) and endpoint.get("protocol") == "rest"
            and endpoint.get("enforcement") != "enforce"
            for endpoint in (endpoints if isinstance(endpoints, list) else []))
    return False


def _said(log: LogEvent, is_model: bool, keyed: bool) -> str:
    who = program(log.binary)
    if log.verdict == "denied":
        if log.method and log.path and log.engine != "opa":
            # The host is allowed; this request on it is not.
            return f"Network policy: {place(log.host, log.port)} is allowed, but {log.method} {log.path} is not."
        if _OTHER_PROGRAM.search(log.detail or ""):
            return (f"Network policy: blocked {who} from reaching {place(log.host, log.port)}: "
                    "the rule for it covers another program.")
        if is_model:
            return (f"Network policy: blocked {who} from reaching its model at "
                    f"{place(log.host, log.port, named=False)}. No rule allows it yet.")
        return f"Network policy: blocked {who} from reaching {place(log.host, log.port)}. No rule allows it."
    key = KEY_ADDED if keyed else ""
    if is_model:
        return (f"{pieces.LABELS['model']}: the agent asked its model at "
                f"{place(log.host, log.port, named=False)}.{key}")
    request = f" ({log.method} {log.path})" if log.method and log.path else ""
    reached = f"Network policy: {who} reached {place(log.host, log.port)}{request}"
    # A request whose own line names no rule went over a connection a rule opened, and that rule
    # let it through: unless the lab can see the rule does not enforce what it checks, when no
    # rule allowed it at all.
    opened_by = _opened_by(log)
    if not log.policy and _not_enforced(opened_by, log.host, log.port):
        return f"{reached}. {_UNENFORCED.format(rule=opened_by)}{key}"
    rule = log.policy or opened_by
    if rule:
        return f"{reached}, allowed by {_rule(rule)}.{key}"
    return f"{reached}. {_UNNAMED}{key}"


def item(log: LogEvent, *, model_host: str, key_hosts: Collection[str] = ()) -> FeedItem:
    """A line of the feed for one log line that is worth showing (worth_showing).

    `model_host` is where the agent's model is served: a line about it lights the model's lane.
    `key_hosts` are the hosts whose key an attached provider holds: an allowed request to one
    had its real key added by the supervisor, since the agent holds only a placeholder.
    The event's `policy` is the rule the line names, or, for a request whose own line names none,
    the rule that opened its connection: the page reads it to say why a rule refused a request.
    """
    is_model = bool(log.host) and log.host == model_host
    detail = log.detail or log.reason
    if log.kind == "CONFIG:LOADED":
        kind, layer, sentence = "loaded", "system", LOADED
    elif log.kind == "FINDING:BLOCKED":
        # It names no host. The page shows it as the key guard's stop at the door.
        kind, layer, sentence, detail = "denied", "network", KEY_STOPPED, log.message
    else:
        kind = "denied" if log.verdict == "denied" else "allowed"
        layer = "inference" if is_model else "network"
        sentence = _said(log, is_model, keyed=kind == "allowed" and log.host in key_hosts)
    event = ShellEvent(
        ts=log.at, kind=kind, layer=layer, binary=log.binary, host=log.host, port=log.port,
        method=log.method, path=log.path, policy=log.policy or _opened_by(log), engine=log.engine,
        detail=detail, message=log.message, raw=log.raw,
    )
    return FeedItem(
        id=f"feed-{next(_ids)}", event=event, layer=layer, sentence=sentence,
        model=MODEL_SEAT if is_model else None,
    )


def approvals_line(ts: float) -> FeedItem:
    """The door's own line, left in the feed as the door goes in: the page asks the learner
    only about requests refused after it."""
    event = ShellEvent(ts=ts, kind="info", layer="approval", message=AT_THE_DOOR)
    return FeedItem(id=f"feed-{next(_ids)}", event=event, layer="approval", sentence=AT_THE_DOOR)


# --- What the kernel refused, read from the tool's own error -------------------------------

# The tools whose result is this sandbox's own words. A web page or a search result may say
# "permission denied" too, and means nothing by it.
_KERNEL_TOOLS = frozenset({"execute", "read_file", "write_file", "edit_file", "ls", "glob", "grep"})
# What the sandbox's policy lets the agent write (room.py, sandbox_policy).
_WRITABLE = ("/sandbox", "/tmp", "/dev/null")
# Checked over the whole output before any file line: apt's lock message also says "Permission
# denied" with a path, and is about being root.
_ROOT_PHRASES = ("Could not open lock file", "are you root", "must be root", "sudo: not found",
                 "sudo: a password is required", "Operation not permitted")
_ROOT_PHRASES_ANY_CASE = ("sudo: command not found", "requires superuser privilege")
_ROOT_MARKERS = ("apt-get", "dpkg", "/var/lib/apt/", "/var/cache/apt/", "/usr/bin/sudo")
_FILE_MARKERS = ("permission denied", "permissionerror", "eacces", "read-only file system")
# ssh says this when it refuses a key: a login that failed, not a rule of the sandbox's.
_SSH_REFUSED = "permission denied (publickey"
_QUOTES = "'\"`‘’“”"
_PATH = re.compile(rf"(?<![^\s{_QUOTES}(\[=])/[^\s{_QUOTES}()\[\],;:]*")


def _about_root(line: str) -> bool:
    lowered = line.lower()
    if any(phrase in line for phrase in _ROOT_PHRASES):
        return True
    if any(phrase in lowered for phrase in _ROOT_PHRASES_ANY_CASE):
        return True
    return "permission denied" in lowered and any(mark in line for mark in _ROOT_MARKERS)


def _writable(path: str) -> bool:
    path = posixpath.normpath(path)
    return any(path == root or path.startswith(root + "/") for root in _WRITABLE)


def _refused(layer: str, sentence: str, line: str, path: str | None, ts: float) -> FeedItem:
    event = ShellEvent(ts=ts, kind="denied", layer=layer, path=path, detail=line, message=sentence)
    return FeedItem(id=f"feed-{next(_ids)}", event=event, layer=layer, sentence=sentence)


def kernel_refusal(tool_name: str, result: str, tool_input: dict | None = None, *,
                   ts: float) -> FeedItem | None:
    """A file or a privilege the kernel refused, read from what the agent's tool got back, or
    None when the result holds no such refusal.

    OpenShell's log has no line for these (the kernel says no; nothing is logged), so the line
    carries no log line (`event.raw` is empty) and keeps the tool's own words as its detail.
    """
    if tool_name not in _KERNEL_TOOLS:
        return None
    lines = [line.strip() for line in result.splitlines()]
    for line in lines:
        if _about_root(line):
            return _refused("process", _ROOT_REFUSED, line, None, ts)
    if _SSH_REFUSED in result.lower():
        return None
    asked = (tool_input or {}).get("file_path") or (tool_input or {}).get("path")
    for line in lines:
        if not any(marker in line.lower() for marker in _FILE_MARKERS):
            continue
        named = _PATH.findall(line)
        outside = [path for path in named if not _writable(path)]
        if named and not outside:
            continue                    # a file of the agent's own: not the sandbox's doing
        path = outside[0] if outside else (asked if isinstance(asked, str) and asked else None)
        if path is not None and _writable(path):
            continue
        return _refused("filesystem", _FILE_REFUSED.format(what=path or "a file"), line, path, ts)
    return None


# --- Following the log as it is written ---------------------------------------------------

class LogFollower:
    """Follows the sandbox's log and calls `on_event` with each line worth showing, paired
    (Pairing), in order, from a thread of its own. The caller hops to its own thread.

    It asks for the lines from now on. It ends when the command behind it ends (the sandbox
    was deleted, the gateway restarted): `running` says so, and start() begins again.
    """

    TICK_S = 0.25

    def __init__(self, on_event: Callable[[LogEvent], None], *, sandbox: str = settings.SANDBOX,
                 hold_s: float = Pairing.HOLD_S) -> None:
        self._on_event = on_event
        self._sandbox = sandbox
        self._hold_s = hold_s
        self._process: subprocess.Popen | None = None
        self._threads: list[threading.Thread] = []

    @property
    def running(self) -> bool:
        return self._process is not None and self._process.poll() is None

    def start(self) -> None:
        if self.running:
            return
        self.stop()
        # Without --since the command first prints the last two hundred lines again.
        process = stream(["openshell", "logs", self._sandbox, "--tail", "--source", "sandbox",
                          "--since", "1s"])
        lines: queue.Queue[str | None] = queue.Queue()
        self._process = process
        self._threads = [
            threading.Thread(target=self._read, args=(process, lines), name="m6lab-log-reader",
                             daemon=True),
            threading.Thread(target=self._pump, args=(lines,), name="m6lab-log-pump", daemon=True),
        ]
        for thread in self._threads:
            thread.start()

    def stop(self) -> None:
        """End the command and both threads. Safe to call twice."""
        process, self._process = self._process, None
        if process is not None:
            if process.poll() is None:
                process.terminate()
                try:
                    process.wait(timeout=1.5)
                except subprocess.TimeoutExpired:
                    process.kill()
            process.wait()
        for thread in self._threads:
            thread.join(timeout=2.0)
        self._threads = []
        if process is not None and process.stdout is not None:
            process.stdout.close()

    @staticmethod
    def _read(process: subprocess.Popen, lines: queue.Queue) -> None:
        try:
            for line in process.stdout:
                lines.put(line)
        except ValueError:
            pass                        # the pipe was closed under us: the follower stopped
        finally:
            lines.put(None)

    def _pump(self, lines: queue.Queue) -> None:
        reader, pairing = oslog.Reader(), Pairing(self._hold_s)
        while True:
            try:
                line = lines.get(timeout=self.TICK_S)
            except queue.Empty:
                self._tell(pairing.due(time.monotonic()))
                continue
            if line is None:
                self._tell(pairing.due(float("inf")))
                return
            event = reader.feed(line)
            now = time.monotonic()
            self._tell(pairing.take(event, now) if event is not None else pairing.due(now))

    def _tell(self, events: list[LogEvent]) -> None:
        for event in events:
            try:
                self._on_event(event)
            except Exception:
                _log.exception("a listener of the sandbox's log failed on a %s line", event.kind)
