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
    with pytest.raises(agents.AgentFailed) as failed:
        plain(docker).start()
    assert "will not run" in str(failed.value)
    assert ["m6lab-noshell"] in docker.removed() and ["m6lab-gate"] in docker.removed()
