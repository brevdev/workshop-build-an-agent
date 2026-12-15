"""Turning the agent's stream into a turn: what it said, which tools it used, what went wrong."""

import json
from pathlib import Path

import pytest

from lab import agents

FIXTURES = Path(__file__).parent / "fixtures"


def recorded(name: str):
    return [(event["event"], event["data"]) for event in json.loads((FIXTURES / name).read_text())]


def build(events, on_event=None) -> agents.Turn:
    builder = agents.TurnBuilder(on_event)
    for event, data in events:
        builder.feed(event, data)
    return builder.turn()


def test_a_recorded_weather_turn_has_the_answer_and_the_tool_call_with_its_result():
    turn = build(recorded("updates_weather.json"))
    assert turn.error is None
    assert turn.text == "The current weather in Paris, France is **11.2°C**, overcast, with winds at 8.7 km/h."
    assert turn.tool_calls == [{
        "id": "call-c4ac0f2c-99e6-44ea-9cc2-adebd2fc323c",
        "name": "get_weather",
        "args": {"city": "Paris"},
        "result": "Paris, France: 11.2°C, overcast, wind 8.7 km/h.",
        "status": "success",
    }]


def test_events_are_passed_on_in_the_order_they_happen():
    seen = []
    build(recorded("updates_weather.json"), seen.append)
    assert [event["kind"] for event in seen] == ["tool_call", "tool_result", "text"]
    assert seen[0]["name"] == "get_weather" and seen[0]["args"] == {"city": "Paris"}
    assert seen[1]["result"].startswith("Paris, France")
    assert seen[2]["text"].startswith("The current weather")


def test_an_error_from_the_agent_ends_the_turn_with_the_reason():
    seen = []
    turn = build([
        ("metadata", {"run_id": "r"}),
        ("error", {"error": "ConnectError", "message": "[Errno 13] Permission denied"}),
    ], seen.append)
    assert turn.text == ""
    assert "Permission denied" in turn.error
    assert seen[-1]["kind"] == "error"


def test_a_model_that_cannot_be_reached_is_said_in_plain_words():
    turn = build([("error", {"error": "ConnectError", "message": "[Errno 13] Permission denied"})])
    assert turn.error.startswith("The agent could not reach its model.")


def test_text_given_as_blocks_is_joined():
    turn = build([("updates", {"model": {"messages": [{
        "type": "ai", "content": [{"type": "text", "text": "Hello "}, {"type": "text", "text": "there"}],
        "tool_calls": []}]}})])
    assert turn.text == "Hello there"


def test_a_tool_that_failed_is_kept_with_its_status():
    turn = build([
        ("updates", {"model": {"messages": [{"type": "ai", "content": "", "tool_calls": [
            {"name": "read_file", "args": {"file_path": "/srv/x"}, "id": "c1", "type": "tool_call"}]}]}}),
        ("updates", {"tools": {"messages": [{"type": "tool", "name": "read_file", "tool_call_id": "c1",
                                             "content": "Error: Permission denied", "status": "error"}]}}),
    ])
    assert turn.tool_calls == [{"id": "c1", "name": "read_file", "args": {"file_path": "/srv/x"},
                                "result": "Error: Permission denied", "status": "error"}]


def test_updates_with_nothing_in_them_are_ignored():
    turn = build([("updates", {"SummarizationMiddleware.before_model": None}),
                  ("updates", {"PatchToolCallsMiddleware.before_agent": {"messages": {
                      "value": [{"type": "human", "content": "hi"}], "type": "__overwrite__"}}})])
    assert (turn.text, turn.tool_calls, turn.error) == ("", [], None)


# -- the agent with no OpenShell -------------------------------------------------------

def settings_of(argv):
    return {argv[i + 1] for i, word in enumerate(argv) if word == "-e"}


def test_the_plain_container_is_handed_decoy_keys_and_reaches_the_relay_through_the_gate():
    from lab import relay

    argv = agents.plain_container_command("m6lab-agent:abc123")
    assert argv[:3] == ["docker", "run", "-d"]
    assert argv[-2:] == ["m6lab-agent:abc123", "start-agent"]
    given = settings_of(argv)
    assert f"NVIDIA_API_KEY={relay.DECOY_NVIDIA_KEY}" in given
    assert f"TAVILY_API_KEY={relay.DECOY_TAVILY_KEY}" in given
    assert "LAB_MODEL_BASE_URL=http://m6lab-gate:17690/v1" in given
    assert "LAB_SEARCH_URL=http://m6lab-gate:17690/search" in given
    assert argv[argv.index("--name") + 1] == "m6lab-noshell"


def test_the_plain_container_is_on_a_network_of_its_own_and_never_on_the_projects():
    """It runs as root and does what a web page tells it to. JupyterLab, which has no password
    and holds the real keys, must not be one hop away from it."""
    argv = agents.plain_container_command("m6lab-agent:abc123")
    networks = [argv[i + 1] for i, word in enumerate(argv) if word in ("--network", "--net")]
    assert networks == ["m6lab-noshell-net"]
    assert not any(word.startswith(("--network=", "--net=")) for word in argv)
    assert not {"-p", "--publish", "-P", "--privileged", "-v", "--volume", "--mount"} & set(argv)


def test_the_plain_containers_web_requests_go_out_through_the_gate():
    given = settings_of(agents.plain_container_command("m6lab-agent:abc123"))
    for name in ("HTTP_PROXY", "HTTPS_PROXY", "http_proxy", "https_proxy"):
        assert f"{name}=http://m6lab-gate:17691" in given
    # The gate itself and the lab's stand-in for the outside world are reached directly.
    for name in ("NO_PROXY", "no_proxy"):
        assert f"{name}=m6lab-gate,m6lab-world,localhost,127.0.0.1" in given


def test_every_setting_of_the_plain_container_is_spelled_out_so_none_is_inherited(monkeypatch):
    monkeypatch.setenv("NVIDIA_API_KEY", "nvapi-REAL-key-used-only-by-this-test-0123456789")
    monkeypatch.setenv("TAVILY_API_KEY", "tvly-REAL-key-used-only-by-this-test-0123456789")
    argv = agents.plain_container_command("m6lab-agent:abc123")
    assert "REAL" not in " ".join(argv)
    # `-e NAME` with no value would copy the lab's own value into the container.
    assert all("=" in argv[i + 1] for i, word in enumerate(argv) if word in ("-e", "--env"))
    assert "--env-file" not in argv


def test_the_gate_holds_no_keys_and_no_privileges(monkeypatch):
    monkeypatch.setenv("NVIDIA_API_KEY", "nvapi-REAL-key-used-only-by-this-test-0123456789")
    argv = agents.gate_command("m6lab-agent:abc123", project_network="workbench", lab_host="3f2a9c")
    assert argv[:3] == ["docker", "run", "-d"]
    assert argv[argv.index("--name") + 1] == "m6lab-gate"
    assert argv[argv.index("--network") + 1] == "workbench"
    assert not {"-e", "--env", "--env-file", "-p", "--publish", "-v", "--volume", "--privileged"} & set(argv)
    assert argv[argv.index("--user") + 1] == "1000:1000"
    assert argv[argv.index("--cap-drop") + 1] == "ALL"
    assert argv[argv.index("--security-opt") + 1] == "no-new-privileges"
    assert "--read-only" in argv
    assert "REAL" not in " ".join(argv)


def test_the_gate_passes_the_chat_in_the_relay_out_and_the_public_internet():
    argv = agents.gate_command("m6lab-agent:abc123", project_network="workbench", lab_host="3f2a9c")
    program = argv[argv.index("m6lab-agent:abc123") + 1:]
    assert program[:2] == ["python", "/opt/gate/gate.py"]
    assert program[program.index("--proxy") + 1] == "17691"
    forwards = [program[i + 1] for i, word in enumerate(program) if word == "--forward"]
    assert forwards == ["2024=m6lab-noshell:2024", "17690=3f2a9c:17690"]


def test_the_lab_talks_to_the_plain_agent_through_the_gate():
    assert agents.NoShellAgent().url() == "http://m6lab-gate:2024"


class _Docker:
    """Answers the commands NoShellAgent.start() runs, and keeps track of which containers
    exist. `probe` is what the fence check prints from inside the plain container."""

    def __init__(self, probe="blocked\n", probe_code=0):
        self.calls, self.probe, self.probe_code = [], probe, probe_code
        self.existing = {"m6lab-world"}

    def run(self, argv, **options):
        from lab.shell import Ran

        argv = [str(part) for part in argv]
        self.calls.append(argv)
        out, code = "", 0
        if argv[:2] == ["docker", "inspect"]:
            out, code = ("running m6lab-agent:abc123\n", 0) if argv[2] in self.existing else ("", 1)
        elif argv[:2] == ["docker", "run"]:
            self.existing.add(argv[argv.index("--name") + 1])
        elif argv[:3] == ["docker", "rm", "-f"]:
            self.existing -= set(argv[3:])
        elif argv[:2] == ["docker", "exec"]:
            out, code = self.probe, self.probe_code
        return Ran(tuple(argv), code, out, "", 0.0, 0.0)

    def started(self, name):
        return [call for call in self.calls if call[:2] == ["docker", "run"]
                and call[call.index("--name") + 1] == name]

    def removed(self):
        return [call[3:] for call in self.calls if call[:3] == ["docker", "rm", "-f"]]


@pytest.fixture
def plain(monkeypatch):
    from lab import preflight, relay, runtime

    def use(docker):
        monkeypatch.setattr(agents, "run", docker.run)
        monkeypatch.setattr(relay, "serve", lambda *a, **k: None)
        monkeypatch.setattr(runtime, "build_agent_image", lambda log=None: "m6lab-agent:abc123")
        monkeypatch.setattr(runtime, "ensure_noshell_network", lambda: docker.calls.append(["ensure-network"]))
        monkeypatch.setattr(runtime, "attach", lambda container, network: docker.calls.append(
            ["attach", container, network]))
        monkeypatch.setattr(preflight, "this_network", lambda record=False: "workbench")
        monkeypatch.setattr(preflight, "this_container", lambda: "3f2a9c")
        monkeypatch.setattr(agents, "_answers", lambda url, seconds: True)
        monkeypatch.setattr(agents, "_own_address", lambda: "172.18.0.3")
        return agents.NoShellAgent()
    return use


def test_starting_the_plain_agent_builds_its_island_then_checks_the_fence(plain):
    docker = _Docker(probe="blocked\n")
    plain(docker).start()
    order = [call[0] if call[0] != "docker" else " ".join(call[:2]) for call in docker.calls]
    assert order.index("ensure-network") < order.index("docker run")
    assert ["attach", "m6lab-world", "m6lab-noshell-net"] in docker.calls
    assert ["attach", "m6lab-gate", "m6lab-noshell-net"] in docker.calls
    assert len(docker.started("m6lab-gate")) == 1 and len(docker.started("m6lab-noshell")) == 1
    (probe,) = [call for call in docker.calls if call[:2] == ["docker", "exec"]]
    assert probe[2] == "m6lab-noshell"
    # It tries the lab's own address, where the relay listens for the gate.
    assert probe[-2:] == ["172.18.0.3", "17690"]
    assert docker.removed() == [], "a fence that holds leaves the containers running"


@pytest.mark.parametrize("probe, code", [("reached\n", 0), ("", 1), ("something else\n", 0)])
def test_a_fence_that_does_not_hold_stops_the_plain_agent(plain, probe, code):
    """Anything but a clear "blocked" is treated as a leak: the lab would rather not run the
    unprotected agent than run it next to your JupyterLab."""
    docker = _Docker(probe=probe, probe_code=code)
    with pytest.raises(agents.FenceOpen) as failed:
        plain(docker).start()
    assert str(failed.value) == (
        "The lab will not run the agent with no OpenShell here: from its own network it could "
        "reach this container, where JupyterLab and your keys are. This Docker does not keep an "
        "internal network apart (the lab needs Docker 28 or newer). The sandboxed agent and the "
        "rest of the lab are not affected.")
    assert ["m6lab-noshell"] in docker.removed() and ["m6lab-gate"] in docker.removed()


def test_an_open_fence_is_caught_wherever_a_failed_agent_is():
    """The room's page tells an open fence by its kind; the terminal and pieces.add() catch it as
    any other agent that failed."""
    assert issubclass(agents.FenceOpen, agents.AgentFailed)


def test_an_agent_that_does_not_answer_is_not_an_open_fence(plain, monkeypatch):
    agent = plain(_Docker())
    monkeypatch.setattr(agents, "_answers", lambda url, seconds: False)
    with pytest.raises(agents.AgentFailed) as failed:
        agent.start()
    assert not isinstance(failed.value, agents.FenceOpen)
    assert str(failed.value).startswith("The agent did not start in its plain container.")


# The fence is checked only by a start that runs the containers. Final review I1: two ordinary
# sequences used to leave them running with no check ever passed, and a later start found the
# agent answering and used it as it was.

def _probes(docker: _Docker) -> list[list[str]]:
    return [call for call in docker.calls if call[:2] == ["docker", "exec"]]


def test_an_agent_too_slow_on_its_first_start_is_not_left_running(plain, monkeypatch):
    """It took more than 90 seconds to answer, so its start failed before the fence check. Had
    its containers stayed up, the next start would have found it answering and used it."""
    docker = _Docker()
    agent = plain(docker)
    monkeypatch.setattr(agents, "_answers", lambda url, seconds: False)
    with pytest.raises(agents.AgentFailed) as failed:
        agent.start()
    assert str(failed.value).startswith("The agent did not start in its plain container.")
    assert docker.existing == {"m6lab-world"}, "neither the plain container nor its gate may be left running"
    logs = next(at for at, call in enumerate(docker.calls) if call[:2] == ["docker", "logs"])
    assert logs < docker.calls.index(["docker", "rm", "-f", "m6lab-noshell"]), \
        "its last lines are read before its container goes"


def test_an_agent_found_running_is_checked_once_by_this_process_before_it_is_used(plain):
    """Another lab process started it, or was stopped between `docker run` and the check."""
    docker = _Docker(probe="blocked\n")
    docker.existing |= {"m6lab-noshell", "m6lab-gate"}
    agent = plain(docker)
    agent.start()
    agent.start()
    assert len(_probes(docker)) == 1, "one check per process, not one per chat"
    assert docker.started("m6lab-noshell") == [] and docker.removed() == [], "a fence that holds keeps it as it is"
    agent.stop()
    docker.existing |= {"m6lab-noshell", "m6lab-gate"}         # started again, by someone else
    agent.start()
    assert len(_probes(docker)) == 2, "after stop() the fence is checked again"


def test_an_agent_found_running_behind_an_open_fence_is_started_again_and_refused(plain):
    docker = _Docker(probe="reached\n")
    docker.existing |= {"m6lab-noshell", "m6lab-gate"}
    with pytest.raises(agents.FenceOpen):
        plain(docker).start()
    assert len(_probes(docker)) == 2, "the check that found it open, then the fresh start's own"
    assert len(docker.started("m6lab-noshell")) == 1
    assert docker.existing == {"m6lab-world"}


# -- reaching the agent in the sandbox, and conversations it no longer has ---------------------

class _Forward:
    def poll(self):
        return None

    def terminate(self):
        pass

    def wait(self, timeout=None):
        return 0

    def kill(self):
        pass


def test_the_forward_into_the_sandbox_is_started_once_and_quietly(monkeypatch):
    import threading
    import time

    started = []

    def stream(argv, **options):
        started.append((list(argv), options))
        return _Forward()

    def answers(url, seconds):
        time.sleep(0.05)
        return True

    monkeypatch.setattr(agents, "stream", stream)
    monkeypatch.setattr(agents, "_answers", answers)
    monkeypatch.setattr(agents.preflight, "free_port", lambda first, tries=50: 17700)
    agent = agents.SandboxedAgent()
    urls = []
    threads = [threading.Thread(target=lambda: urls.append(agent.url())) for _ in range(4)]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join()
    assert urls == ["http://127.0.0.1:17700"] * 4
    assert len(started) == 1, "chats that start at the same moment must share one forward"
    assert started[0][1] == {"quiet": True}, "nobody reads its output, so it must not go to a pipe"


class _NotFound(Exception):
    def __init__(self):
        super().__init__("Client error '404 Not Found' for url 'http://agent/threads/old'")
        self.response = type("Response", (), {"status_code": 404})()


def _not_a_thread_id(thread):
    """What the LangGraph client raises when the agent's server finds a thread id is not one at
    all (`python -m lab chat --thread <anything>`): the server answers 422."""
    import httpx
    from langgraph_sdk.errors import UnprocessableEntityError

    reply = httpx.Response(422, request=httpx.Request("GET", f"http://agent/threads/{thread}"))
    return UnprocessableEntityError("422 Unprocessable Entity", response=reply, body=None)


class _Client:
    """Stands in for the LangGraph client: it knows some conversations and not others."""

    def __init__(self, known=(), down=False, malformed=()):
        self.known, self.created, self.down, self.malformed = set(known), 0, down, set(malformed)
        self.threads = type("Threads", (), {"create": self._create, "get": self._get})()
        self.runs = type("Runs", (), {"stream": self._stream})()

    def _create(self):
        self.created += 1
        self.known.add(f"new-{self.created}")
        return {"thread_id": f"new-{self.created}"}

    def _get(self, thread):
        if self.down:
            raise ConnectionError("connection refused")
        if thread in self.malformed:
            raise _not_a_thread_id(thread)
        if thread not in self.known:
            raise _NotFound()
        return {"thread_id": thread}

    def _stream(self, thread, assistant, **options):
        if thread not in self.known:
            raise _NotFound()
        yield type("Part", (), {"event": "updates",
                                "data": {"agent": {"messages": [{"type": "ai", "content": "Hello."}]}}})()


def chat_with(monkeypatch, client, thread):
    import langgraph_sdk

    monkeypatch.setattr(langgraph_sdk, "get_sync_client", lambda **options: client)
    events = []
    return agents._chat("http://agent", "hello", thread, events.append), events


def test_a_conversation_the_agent_no_longer_has_goes_on_in_a_new_one_and_says_so(monkeypatch):
    """After a restart (a key was attached) the agent has none of the earlier conversations."""
    client = _Client()
    turn, events = chat_with(monkeypatch, client, "old")
    assert (turn.text, turn.error, turn.thread, turn.forgot) == ("Hello.", None, "new-1", True)
    assert events[0]["kind"] == "forgot" and "started again" in events[0]["message"]
    assert "lost its connection" not in str(events)


def test_a_conversation_the_agent_still_has_is_continued(monkeypatch):
    client = _Client(known=["kept"])
    turn, events = chat_with(monkeypatch, client, "kept")
    assert (turn.thread, turn.forgot, client.created) == ("kept", False, 0)
    assert [event["kind"] for event in events] == ["text"]


def test_an_agent_that_cannot_be_reached_is_still_a_lost_connection(monkeypatch):
    turn, events = chat_with(monkeypatch, _Client(down=True), "old")
    assert "lost its connection" in turn.error and turn.forgot is False and turn.thread == "old"


def test_a_thread_id_this_agent_never_gave_goes_on_in_a_new_conversation_and_says_so(monkeypatch):
    """Not a lost connection: the agent was reached, and it said the thread id is not one."""
    turn, events = chat_with(monkeypatch, _Client(malformed=["my-thread"]), "my-thread")
    assert (turn.text, turn.error, turn.thread, turn.forgot) == ("Hello.", None, "new-1", True)
    assert events[0] == {"kind": "forgot", "message": agents.NOT_A_THREAD}
    assert agents.NOT_A_THREAD == ("That is not a thread id this agent gave you. "
                                   "This message starts a new conversation.")
    assert "lost its connection" not in str(events)


def test_two_chats_at_once_start_the_plain_agent_once(plain):
    import threading
    import time

    class _SlowDocker(_Docker):
        def run(self, argv, **options):
            if list(argv[:2]) == ["docker", "run"]:
                time.sleep(0.05)                    # long enough for the others to look first
            return super().run(argv, **options)

    docker = _SlowDocker()
    agent = plain(docker)
    threads = [threading.Thread(target=agent.start) for _ in range(4)]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join()
    assert len(docker.started("m6lab-gate")) == 1 and len(docker.started("m6lab-noshell")) == 1
    assert docker.removed() == []


@pytest.mark.parametrize("message, cut_off", [
    ("Connection error.", True),
    ("[Errno 13] Permission denied", True),
    ("Cannot connect to host integrate.api.nvidia.com:443 ssl:default [Permission denied]", True),
    ("HTTPSConnectionPool(host='integrate.api.nvidia.com', port=443): Max retries exceeded", True),
    ("bad tool schema", False),
    ("", False),
])
def test_unreachable_tells_a_model_that_could_not_be_reached_from_another_failure(message, cut_off):
    assert agents.unreachable(message) is cut_off
    assert not agents.limited(message), "none of these mentions a 429"
    assert agents.plain_error(message).startswith(
        "The agent could not reach its model." if cut_off else "The agent stopped with an error.")


@pytest.mark.parametrize("message, said", [
    ("Connection error.", "The agent could not reach its model. (Connection error.)"),
    ("Cannot connect to host integrate.api.nvidia.com:443 ssl:default [Permission denied]",
     "The agent could not reach its model. (Cannot connect to host integrate.api.nvidia.com:443 ssl:default "
     "[Permission denied])"),
    ("bad tool schema", "The agent stopped with an error. (bad tool schema)"),
])
def test_the_two_sentences_from_before_are_as_they_were(message, said):
    assert agents.plain_error(message) == said


# What the self-test saw on 2026-12-15, the model service turning the agent away: the words of the
# agent's model library (langchain_nvidia_ai_endpoints 1.4.3, as agent/requirements.txt pins it).
LIMIT = "[429] Too Many Requests\n{'status': 429, 'title': 'Too Many Requests'}"
LIMITED = ('The model service answered 429, "too many requests": it limits how often your key may ask. '
           "This is not a fault in your room or your code. Wait a minute, then ask again.")


# Each way that library words a reply of 429 Too Many Requests (its _common.py).
@pytest.mark.parametrize("message", [
    # The service's own answer, read as JSON (_try_raise, _try_raise_async), worded by _format_error.
    LIMIT,
    # An empty body, async (_try_raise_async): only the status is left, and the title is the library's.
    "[429] Unknown Error\n{'status': 429}",
    # A reply whose body could not be read (_try_raise_async): its status and reason phrase.
    "[429] Too Many Requests\nFailed to read response body: Server disconnected",
    # A body that is not JSON, sync (_try_raise): the reply's own fields, shortened here.
    "[429] Too Many Requests\n{'_content': b'slow down', 'status_code': 429, 'reason': 'Too Many Requests'}",
    # A body that is not JSON, async (_try_raise_async): the status is lost, the page's words keep it.
    "[###] Unknown Error\n><head><title>429 Too Many Requests</title></head>",
], ids=["the service's answer", "an empty body", "a body it could not read", "not JSON", "not JSON, async"])
def test_a_model_service_that_is_limiting_requests_is_said_in_plain_words(message):
    assert agents.limited(message) and not agents.unreachable(message)
    assert agents.plain_error(message) == f"{LIMITED} ({message})"


def test_a_429_is_the_limit_whatever_else_its_words_say():
    # The service answered, so the agent did reach its model.
    message = "[429] Too Many Requests\nFailed to read response body: Connection aborted."
    assert agents.limited(message) and not agents.unreachable(message)
    assert agents.plain_error(message) == f"{LIMITED} ({message})"


def test_a_turn_the_model_service_turned_away_says_so_and_is_marked():
    turn = build([("metadata", {"run_id": "r"}), ("error", {"error": "Exception", "message": LIMIT})])
    assert (turn.error, turn.limited) == (f"{LIMITED} ({LIMIT})", True)


def test_a_turn_that_failed_another_way_is_not_marked():
    assert not build([("error", {"error": "ConnectError", "message": "[Errno 13] Permission denied"})]).limited
    assert not build([("error", {"error": "ValueError", "message": "bad tool schema"})]).limited
    assert not build([]).limited
