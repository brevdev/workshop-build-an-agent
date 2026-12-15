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
import time
from dataclasses import dataclass, field
from typing import Callable

from . import preflight, relay, runtime, settings
from .shell import Ran, run, stream

OnEvent = Callable[[dict], None]

_UNREACHABLE = ("permission denied", "connecterror", "connection error", "connection refused",
                "name or service not known", "temporary failure in name resolution",
                "max retries exceeded", "connection aborted", "proxyerror")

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


def _text(content) -> str:
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        return "".join(block.get("text", "") if isinstance(block, dict) else str(block)
                       for block in content)
    return "" if content is None else str(content)


def _plain_error(message: str) -> str:
    if any(sign in message.lower() for sign in _UNREACHABLE):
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
            self.fail(_plain_error(str(detail)))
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

    def turn(self) -> Turn:
        return self._turn


def _chat(url: str, text: str, thread: str | None, on_event: OnEvent | None) -> Turn:
    """Send one message to an agent server and collect its answer."""
    from langgraph_sdk import get_sync_client

    builder = TurnBuilder(on_event)
    try:
        client = get_sync_client(url=url, timeout=300)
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


class SandboxedAgent:
    """The agent inside the sandbox."""

    def __init__(self):
        self._forward: subprocess.Popen | None = None
        self._port: int | None = None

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
        self._close_forward()
        self._exec("python", "-c", _STOP_SCRIPT, timeout=30)
        deadline = time.monotonic() + 20
        while time.monotonic() < deadline and self.running():
            time.sleep(0.5)

    def restart(self) -> None:
        """Start the agent again, so it picks up keys attached since it started."""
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
        if self._forward is not None and self._forward.poll() is None and self._port:
            return f"http://127.0.0.1:{self._port}"
        self._close_forward()
        self._port = preflight.free_port(17700, tries=50)
        self._forward = stream([
            "openshell", "forward", "service", settings.SANDBOX,
            "--target-port", str(settings.AGENT_PORT), "--local", f"127.0.0.1:{self._port}",
        ])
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
        self._close_forward()


_sandboxed: SandboxedAgent | None = None


def sandboxed() -> SandboxedAgent:
    """The one SandboxedAgent this process uses."""
    global _sandboxed
    if _sandboxed is None:
        _sandboxed = SandboxedAgent()
    return _sandboxed


# --- The agent with no OpenShell ---------------------------------------------------------

def plain_container_command(image: str, *, network: str, lab_host: str) -> list[str]:
    """The `docker run` line for the agent with no OpenShell around it.

    Every setting is written out with its value. The keys are decoys: whatever the agent
    does with its environment, no real key is in it. The model and the search service are
    reached through the lab's relay, which adds the real keys outside this container.
    """
    lab = f"http://{lab_host}:{settings.RELAY_PORT}"
    return [
        "docker", "run", "-d", "--name", settings.NOSHELL_CONTAINER, "--network", network,
        "-e", f"NVIDIA_API_KEY={relay.DECOY_NVIDIA_KEY}",
        "-e", f"TAVILY_API_KEY={relay.DECOY_TAVILY_KEY}",
        "-e", f"LAB_MODEL={settings.MODEL}",
        "-e", f"LAB_MODEL_BASE_URL={lab}/v1",
        "-e", f"LAB_SEARCH_URL={lab}/search",
        image, "start-agent",
    ]


class NoShellAgent:
    """The same agent image as a plain container: root inside, the network wide open."""

    def __init__(self):
        self._relay = None

    def url(self) -> str:
        return f"http://{settings.NOSHELL_CONTAINER}:{settings.AGENT_PORT}"

    def _container(self) -> list[str]:
        """[status, image] of the container, or [] when there is none."""
        ran = run(["docker", "inspect", settings.NOSHELL_CONTAINER, "--format",
                   "{{.State.Status}} {{.Config.Image}}"], timeout=20, record=False)
        return ran.out.split() if ran.ok else []

    def running(self) -> bool:
        return self._container()[:1] == ["running"] and _answers(self.url(), 3)

    def start(self) -> None:
        """Start the relay and the container, and wait until the agent answers."""
        self._relay = self._relay or relay.serve()
        image = runtime.build_agent_image(lambda line: None)
        if self._container() == ["running", image] and _answers(self.url(), 3):
            return
        network = preflight.this_network()
        if network is None:
            raise AgentFailed("The lab could not tell which Docker network it is on. "
                              "Run it from inside the Workbench container.")
        self.stop()
        started = run(plain_container_command(image, network=network,
                                              lab_host=preflight.this_container()), timeout=60)
        if not started.ok:
            raise AgentFailed(f"The plain container did not start: {started.err.strip()}")
        if not _answers(self.url(), 90):
            tail = run(["docker", "logs", "--tail", "15", settings.NOSHELL_CONTAINER], timeout=20)
            raise AgentFailed("The agent did not start in its plain container. Its last lines:\n"
                              + tail.out + tail.err)

    def stop(self) -> None:
        if self._container():
            run(["docker", "rm", "-f", settings.NOSHELL_CONTAINER], timeout=60)

    def restart(self) -> None:
        self.stop()
        self.start()

    def chat(self, text: str, thread: str | None = None, on_event: OnEvent | None = None) -> Turn:
        try:
            self.start()
        except (AgentFailed, RuntimeError) as problem:
            return Turn(error=str(problem), thread=thread)
        return _chat(self.url(), text, thread, on_event)

    def close(self) -> None:
        """Nothing to let go of: the container keeps running, the relay ends with this process."""


_plain: NoShellAgent | None = None


def plain() -> NoShellAgent:
    """The one NoShellAgent this process uses."""
    global _plain
    if _plain is None:
        _plain = NoShellAgent()
    return _plain
