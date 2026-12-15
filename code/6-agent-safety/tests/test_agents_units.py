"""Turning the agent's stream into a turn: what it said, which tools it used, what went wrong."""

import json
from pathlib import Path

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

def test_the_plain_container_is_handed_decoy_keys_and_the_relay_address():
    from lab import relay

    argv = agents.plain_container_command("m6lab-agent:abc123", network="workbench",
                                          lab_host="project-build-an-agent")
    assert argv[:3] == ["docker", "run", "-d"]
    assert argv[-2:] == ["m6lab-agent:abc123", "start-agent"]
    settings_given = {argv[i + 1] for i, word in enumerate(argv) if word == "-e"}
    assert f"NVIDIA_API_KEY={relay.DECOY_NVIDIA_KEY}" in settings_given
    assert f"TAVILY_API_KEY={relay.DECOY_TAVILY_KEY}" in settings_given
    assert "LAB_MODEL_BASE_URL=http://project-build-an-agent:17690/v1" in settings_given
    assert "LAB_SEARCH_URL=http://project-build-an-agent:17690/search" in settings_given
    assert argv[argv.index("--network") + 1] == "workbench"
    assert argv[argv.index("--name") + 1] == "m6lab-noshell"


def test_every_setting_of_the_plain_container_is_spelled_out_so_none_is_inherited(monkeypatch):
    monkeypatch.setenv("NVIDIA_API_KEY", "nvapi-REAL-key-used-only-by-this-test-0123456789")
    monkeypatch.setenv("TAVILY_API_KEY", "tvly-REAL-key-used-only-by-this-test-0123456789")
    argv = agents.plain_container_command("m6lab-agent:abc123", network="workbench", lab_host="lab")
    assert "REAL" not in " ".join(argv)
    # `-e NAME` with no value would copy the lab's own value into the container.
    assert all("=" in argv[i + 1] for i, word in enumerate(argv) if word in ("-e", "--env"))
    assert "--env-file" not in argv
