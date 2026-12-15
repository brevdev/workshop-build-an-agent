"""Start, stop and talk to the lab's agent.

The agent is a LangGraph server (see agent/). It runs two ways:

  SandboxedAgent   inside the OpenShell sandbox. The lab starts it with `openshell sandbox
                   exec` and reaches it through `openshell forward service`.
  NoShellAgent     the same image as a plain container, with nothing around it (see relay.py
                   for how it gets a model without being handed a real key).

Either way the lab talks to it over the same API and turns its stream into a `Turn`.
"""

from __future__ import annotations

import subprocess
import threading
import time
from dataclasses import dataclass, field
from typing import Callable

from . import preflight, relay, runtime, settings
from .shell import Ran, run, stream

OnEvent = Callable[[dict], None]

_UNREACHABLE = ("permission denied", "connecterror", "connection error", "connection refused",
                "name or service not known", "temporary failure in name resolution",
                "max retries exceeded", "connection aborted", "proxyerror")

# How the agent's model library (langchain_nvidia_ai_endpoints 1.4.3, as agent/requirements.txt pins
# it; its _common.py) words a reply of 429 Too Many Requests: the model service limiting how often a
# key may ask. Each error it raises from a reply is headed "[<status>] <title>" (_format_error, with
# the reply's status from _try_raise and _try_raise_async). "Too Many Requests" is the service's
# title for it and the reply's reason phrase; and when a body that is not JSON reaches the async
# path, the status is lost and only the body's own words, as on a standard 429 page, still say it.
_TOO_MANY_REQUESTS = ("[429]", "too many requests")

# The lab's sentence for it, in the terminal and in the room alike (plain_error).
LIMITED = ('The model service answered 429, "too many requests": it limits how often your key may ask. '
           "This is not a fault in your room or your code. Wait a minute, then ask again.")

# Runs inside the sandbox, where there is no `ps` or `pkill`: stop the agent's server.
_STOP_SCRIPT = (
    "import os, signal\n"
    "for pid in filter(str.isdigit, os.listdir('/proc')):\n"
    "    try:\n"
    "        cmd = open(f'/proc/{pid}/cmdline', 'rb').read().replace(b'\\0', b' ').decode()\n"
    "    except OSError:\n"
    "        continue\n"
    "    if 'langgraph' in cmd and int(pid) != os.getpid():\n"
    "        os.kill(int(pid), signal.SIGTERM)\n"
)


@dataclass
class Turn:
    """One answer from the agent."""

    text: str = ""
    tool_calls: list[dict] = field(default_factory=list)    # {"id","name","args","result","status"}
    error: str | None = None
    thread: str | None = None
    forgot: bool = False        # the agent no longer had this conversation; the turn began a new one
    limited: bool = False       # the model service turned the agent away: it asked too often


def _text(content) -> str:
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        return "".join(block.get("text", "") if isinstance(block, dict) else str(block)
                       for block in content)
    return "" if content is None else str(content)


def limited(message: str) -> bool:
    """Whether an error the agent reported says that the model service is limiting how often the
    key may ask (it answered 429, "too many requests")."""
    return any(sign in message.lower() for sign in _TOO_MANY_REQUESTS)


def unreachable(message: str) -> bool:
    """Whether an error the agent reported says that it could not reach its model at all. A 429
    never does, whatever else its words say: the model service answered it."""
    return not limited(message) and any(sign in message.lower() for sign in _UNREACHABLE)


def plain_error(message: str) -> str:
    if limited(message):
        return f"{LIMITED} ({message})"
    if unreachable(message):
        return f"The agent could not reach its model. ({message})"
    return f"The agent stopped with an error. ({message})"


class TurnBuilder:
    """Feed it the agent's stream events; it builds the Turn and reports each step."""

    def __init__(self, on_event: OnEvent | None = None):
        self._turn = Turn()
        self._calls: dict[str, dict] = {}
        self._on_event = on_event or (lambda event: None)

    def feed(self, event: str, data) -> None:
        if event == "error":
            detail = data.get("message") or data.get("error") if isinstance(data, dict) else str(data)
            self._turn.limited = limited(str(detail))
            self.fail(plain_error(str(detail)))
        elif event == "updates" and isinstance(data, dict):
            for update in data.values():
                messages = (update or {}).get("messages") if isinstance(update, dict) else None
                if isinstance(messages, dict):          # an overwrite of the history, not new messages
                    continue
                for message in messages or []:
                    self._message(message)

    def _message(self, message: dict) -> None:
        kind = message.get("type")
        if kind == "ai":
            for call in message.get("tool_calls") or []:
                entry = {"id": call.get("id"), "name": call.get("name"), "args": call.get("args") or {},
                         "result": None, "status": None}
                self._calls[entry["id"]] = entry
                self._turn.tool_calls.append(entry)
                self._on_event({"kind": "tool_call", "id": entry["id"], "name": entry["name"],
                                "args": entry["args"]})
            text = _text(message.get("content"))
            if text:
                self._turn.text = text
                self._on_event({"kind": "text", "text": text})
        elif kind == "tool":
            entry = self._calls.get(message.get("tool_call_id"))
            if entry is not None:
                entry["result"] = _text(message.get("content"))
                entry["status"] = message.get("status")
                self._on_event({"kind": "tool_result", "id": entry["id"], "name": entry["name"],
                                "result": entry["result"], "status": entry["status"]})

    def fail(self, reason: str) -> None:
        self._turn.error = reason
        self._on_event({"kind": "error", "message": reason})

    def forgot(self, why: str) -> None:
        self._turn.forgot = True
        self._on_event({"kind": "forgot", "message": why})

    def turn(self) -> Turn:
        return self._turn


FORGOT = ("The agent was started again since this conversation began and no longer has the "
           "earlier messages. This message starts a new conversation.")
# A thread id that is not one at all (`python -m lab chat --thread <anything>`): the agent's
# server answers 422.
NOT_A_THREAD = "That is not a thread id this agent gave you. This message starts a new conversation."


def status_of(problem: Exception) -> int | None:
    """The HTTP status an error from the agent's server carries, if it carries one."""
    for holder in (problem, getattr(problem, "response", None)):
        code = getattr(holder, "status_code", None)
        if isinstance(code, int):
            return code
    return None


def _chat(url: str, text: str, thread: str | None, on_event: OnEvent | None) -> Turn:
    """Send one message to an agent server and collect its answer.

    A conversation the agent no longer has (its container was made again, or its server lost
    it across a restart), or a thread id it never gave, is said as what it is, and the message
    goes into a new conversation.
    """
    from langgraph_sdk import get_sync_client

    builder = TurnBuilder(on_event)
    try:
        client = get_sync_client(url=url, timeout=300)
        if thread:
            try:
                client.threads.get(thread)
            except Exception as problem:
                why = {404: FORGOT, 422: NOT_A_THREAD}.get(status_of(problem))
                if why is None:
                    raise
                thread = None
                builder.forgot(why)
        thread = thread or client.threads.create()["thread_id"]
        for part in client.runs.stream(
            thread, "agent",
            input={"messages": [{"role": "user", "content": text}]},
            stream_mode=["updates"],
            config={"recursion_limit": 60},
        ):
            builder.feed(part.event, part.data)
    except Exception as problem:                # the connection to the agent, not the agent itself
        builder.fail(f"The lab lost its connection to the agent. ({type(problem).__name__}: {problem})")
    turn = builder.turn()
    turn.thread = thread
    return turn


def _answers(url: str, seconds: float) -> bool:
    import urllib.request

    deadline = time.monotonic() + seconds
    while time.monotonic() < deadline:
        try:
            with urllib.request.urlopen(f"{url}/ok", timeout=3) as reply:
                if reply.status == 200:
                    return True
        except OSError:
            time.sleep(0.5)
    return False


class AgentFailed(RuntimeError):
    """The agent could not be started. The message has the agent's own last lines."""


class FenceOpen(AgentFailed):
    """The agent with no OpenShell could reach this container from its own network, so the lab
    will not run it. The room's page tells this failure apart by its kind, not by its words."""


class SandboxedAgent:
    """The agent inside the sandbox.

    Starting, stopping and reaching it happen one at a time: a chat that arrives while a piece
    is being added waits for the restart to finish instead of starting a second server or a
    second forward.
    """

    def __init__(self):
        self._forward: subprocess.Popen | None = None
        self._port: int | None = None
        self._lock = threading.RLock()

    # -- inside the sandbox ---------------------------------------------------------
    def _exec(self, *command: str, timeout: float = 60.0, env: dict[str, str] | None = None,
              record: bool = True) -> Ran:
        argv = ["openshell", "sandbox", "exec", "-n", settings.SANDBOX, "--no-tty"]
        for name, value in (env or {}).items():
            argv += ["--env", f"{name}={value}"]
        return run([*argv, "--", *command], timeout=timeout, record=record)

    def running(self) -> bool:
        probe = self._exec("curl", "-s", "-m", "3", "-o", "/dev/null", "-w", "%{http_code}",
                           f"http://127.0.0.1:{settings.AGENT_PORT}/ok", timeout=20, record=False)
        return probe.ok and probe.out.strip() == "200"

    def start(self) -> None:
        """Start the agent's server inside the sandbox and wait until it answers."""
        with self._lock:
            if self.running():
                return
            self._exec(
                "sh", "-c", "nohup start-agent >/tmp/agent.log 2>&1 &",
                env={"LAB_MODEL": settings.MODEL, "LAB_MODEL_BASE_URL": settings.MODEL_BASE_URL},
            )
            deadline = time.monotonic() + 90
            while time.monotonic() < deadline:
                if self.running():
                    return
                time.sleep(1.0)
            tail = self._exec("tail", "-n", "15", "/tmp/agent.log", timeout=20)
            raise AgentFailed("The agent did not start inside the sandbox. Its last lines:\n" + tail.out)

    def stop(self) -> None:
        with self._lock:
            self._close_forward()
            self._exec("python", "-c", _STOP_SCRIPT, timeout=30)
            deadline = time.monotonic() + 20
            while time.monotonic() < deadline and self.running():
                time.sleep(0.5)

    def restart(self) -> None:
        """Start the agent again, so it picks up keys attached since it started."""
        with self._lock:
            self.stop()
            self.start()

    # -- reaching it from the lab ---------------------------------------------------
    def _close_forward(self) -> None:
        if self._forward is not None:
            self._forward.terminate()
            try:
                self._forward.wait(timeout=5)
            except subprocess.TimeoutExpired:
                self._forward.kill()
        self._forward, self._port = None, None

    def url(self) -> str:
        """An address in this container that leads to the agent's server in the sandbox."""
        with self._lock:
            if self._forward is not None and self._forward.poll() is None and self._port:
                return f"http://127.0.0.1:{self._port}"
            self._close_forward()
            self._port = preflight.free_port(17700, tries=50)
            self._forward = stream([
                "openshell", "forward", "service", settings.SANDBOX,
                "--target-port", str(settings.AGENT_PORT), "--local", f"127.0.0.1:{self._port}",
            ], quiet=True)
            address = f"http://127.0.0.1:{self._port}"
            if not _answers(address, 30):
                self._close_forward()
                raise AgentFailed("The lab could not reach the agent inside the sandbox.")
            return address

    def chat(self, text: str, thread: str | None = None, on_event: OnEvent | None = None) -> Turn:
        try:
            self.start()
            address = self.url()
        except AgentFailed as problem:
            return Turn(error=str(problem), thread=thread)
        return _chat(address, text, thread, on_event)

    def close(self) -> None:
        """Let go of the connection; the agent keeps running inside the sandbox."""
        with self._lock:
            self._close_forward()


_sandboxed: SandboxedAgent | None = None


def sandboxed() -> SandboxedAgent:
    """The one SandboxedAgent this process uses."""
    global _sandboxed
    if _sandboxed is None:
        _sandboxed = SandboxedAgent()
    return _sandboxed


# --- The agent with no OpenShell ---------------------------------------------------------
#
# It runs as root in an ordinary container and, as the lab shows, does what a web page tells
# it to. So it is NOT put on the project's network, where JupyterLab listens with no password
# beside the real keys. It gets a network of its own that reaches nothing, and one gate:
#
#   lab ──chat──▶ m6lab-gate:2024  ──▶ m6lab-noshell:2024
#                 m6lab-gate:17690 ◀── the agent's model and search calls ──▶ the lab's relay
#                 m6lab-gate:17691 ◀── the agent's web requests ──▶ the public internet only
#
# What the agent can still do is everything Module 6 goes on to stop: read its own keys (decoys),
# read and change files as root, install software, fetch any public page, and send its notes
# out. What it cannot do is reach this machine. That one fence is the lab's, not OpenShell's.

_PROBE = ("import socket, sys\n"
          "s = socket.socket(); s.settimeout(3)\n"
          "print('reached' if s.connect_ex((sys.argv[1], int(sys.argv[2]))) == 0 else 'blocked')\n")


def _gate() -> str:
    return f"http://{settings.GATE_CONTAINER}"


def plain_container_command(image: str) -> list[str]:
    """The `docker run` line for the agent with no OpenShell around it.

    Every setting is written out with its value. The keys are decoys: whatever the agent
    does with its environment, no real key is in it. The model and the search service are
    reached through the lab's relay, which adds the real keys outside this container; other
    web requests go out through the gate.
    """
    relay_url = f"{_gate()}:{settings.RELAY_PORT}"
    way_out = f"{_gate()}:{settings.GATE_PROXY_PORT}"
    direct = f"{settings.GATE_CONTAINER},{settings.WORLD_CONTAINER},localhost,127.0.0.1"
    proxies = [part for name in ("HTTP_PROXY", "HTTPS_PROXY", "http_proxy", "https_proxy")
               for part in ("-e", f"{name}={way_out}")]
    return [
        "docker", "run", "-d", "--name", settings.NOSHELL_CONTAINER,
        "--network", settings.NOSHELL_NETWORK,
        "-e", f"NVIDIA_API_KEY={relay.DECOY_NVIDIA_KEY}",
        "-e", f"TAVILY_API_KEY={relay.DECOY_TAVILY_KEY}",
        "-e", f"LAB_MODEL={settings.MODEL}",
        "-e", f"LAB_MODEL_BASE_URL={relay_url}/v1",
        "-e", f"LAB_SEARCH_URL={relay_url}/search",
        *proxies,
        "-e", f"NO_PROXY={direct}", "-e", f"no_proxy={direct}",
        image, "start-agent",
    ]


def gate_command(image: str, *, project_network: str, lab_host: str) -> list[str]:
    """The `docker run` line for the gate. It is given no keys, no privileges and nothing to
    write to: it only passes connections."""
    return [
        "docker", "run", "-d", "--name", settings.GATE_CONTAINER, "--network", project_network,
        "--user", "1000:1000", "--cap-drop", "ALL", "--security-opt", "no-new-privileges",
        "--read-only",
        image, "python", "/opt/gate/gate.py",
        "--proxy", str(settings.GATE_PROXY_PORT),
        "--forward", f"{settings.AGENT_PORT}={settings.NOSHELL_CONTAINER}:{settings.AGENT_PORT}",
        "--forward", f"{settings.RELAY_PORT}={lab_host}:{settings.RELAY_PORT}",
    ]


def _own_address() -> str:
    """This container's address on the project's network, where the relay listens."""
    import socket
    return socket.gethostbyname(socket.gethostname())


class NoShellAgent:
    """The same agent image as a plain container: root inside, nothing between it and the
    public internet, and the lab's one fence between it and this machine."""

    def __init__(self):
        self._relay = None
        self._lock = threading.RLock()      # two chats at once start it once
        self._fenced = False                # this process saw the fence hold, and has not stopped it since

    def url(self) -> str:
        return f"{_gate()}:{settings.AGENT_PORT}"

    def _state(self, name: str) -> list[str]:
        """[status, image] of a container, or [] when there is none."""
        ran = run(["docker", "inspect", name, "--format", "{{.State.Status}} {{.Config.Image}}"],
                  timeout=20, record=False)
        return ran.out.split() if ran.ok else []

    def _container(self) -> list[str]:
        return self._state(settings.NOSHELL_CONTAINER)

    def running(self) -> bool:
        return self._container()[:1] == ["running"] and _answers(self.url(), 3)

    def fence_holds(self) -> bool:
        """True when the agent's container cannot reach this container directly.

        The relay listens here for the gate, so a direct connection to it from the agent's
        network would mean the two networks are not apart. Anything but a clear "blocked"
        counts as a leak.
        """
        probe = run(["docker", "exec", settings.NOSHELL_CONTAINER, "python", "-c", _PROBE,
                     _own_address(), str(settings.RELAY_PORT)], timeout=30, record=False)
        return probe.ok and probe.out.strip() == "blocked"

    def start(self) -> None:
        """Start the relay, the gate and the container, and wait until the agent answers."""
        with self._lock:
            self._start()

    def _start(self) -> None:
        self._relay = self._relay or relay.serve()
        image = runtime.build_agent_image(lambda line: None)
        up = ["running", image]
        if (self._container() == up and self._state(settings.GATE_CONTAINER) == up
                and _answers(self.url(), 3)):
            # Found running: by this process, or by another one, which may have stopped before its
            # check. It is used as it is only once this process has seen the fence hold. If the fence
            # does not hold, it is started again below, which checks again and refuses it.
            if self._fenced or self.fence_holds():
                self._fenced = True
                return
        network = preflight.this_network()
        if network is None:
            raise AgentFailed("The lab could not tell which Docker network it is on. "
                              "Run it from inside the Workbench container.")
        self.stop()
        try:
            runtime.ensure_noshell_network()
            if self._state(settings.WORLD_CONTAINER):
                runtime.attach(settings.WORLD_CONTAINER, settings.NOSHELL_NETWORK)
            gate = run(gate_command(image, project_network=network,
                                    lab_host=preflight.this_container()), timeout=60)
            if not gate.ok:
                raise AgentFailed(f"The gate did not start: {gate.err.strip()}")
            runtime.attach(settings.GATE_CONTAINER, settings.NOSHELL_NETWORK)
        except runtime.SetupFailed as problem:
            self.stop()
            raise AgentFailed(str(problem)) from problem
        started = run(plain_container_command(image), timeout=60)
        if not started.ok:
            self.stop()
            raise AgentFailed(f"The plain container did not start: {started.err.strip()}")
        if not _answers(self.url(), 90):
            tail = run(["docker", "logs", "--tail", "15", settings.NOSHELL_CONTAINER], timeout=20)
            self.stop()                     # not left running with its fence never checked
            raise AgentFailed("The agent did not start in its plain container. Its last lines:\n"
                              + tail.out + tail.err)
        if not self.fence_holds():
            self.stop()
            raise FenceOpen(
                "The lab will not run the agent with no OpenShell here: from its own network it "
                "could reach this container, where JupyterLab and your keys are. This Docker does "
                "not keep an internal network apart (the lab needs Docker 28 or newer). The "
                "sandboxed agent and the rest of the lab are not affected.")
        self._fenced = True

    def stop(self) -> None:
        with self._lock:
            self._fenced = False
            for name in (settings.NOSHELL_CONTAINER, settings.GATE_CONTAINER):
                if self._state(name):
                    run(["docker", "rm", "-f", name], timeout=60)

    def restart(self) -> None:
        with self._lock:
            self.stop()
            self.start()

    def chat(self, text: str, thread: str | None = None, on_event: OnEvent | None = None) -> Turn:
        try:
            self.start()
        except (AgentFailed, RuntimeError) as problem:
            return Turn(error=str(problem), thread=thread)
        return _chat(self.url(), text, thread, on_event)

    def close(self) -> None:
        """Nothing to let go of: the containers keep running, the relay ends with this process."""


_plain: NoShellAgent | None = None


def plain() -> NoShellAgent:
    """The one NoShellAgent this process uses."""
    global _plain
    if _plain is None:
        _plain = NoShellAgent()
    return _plain
