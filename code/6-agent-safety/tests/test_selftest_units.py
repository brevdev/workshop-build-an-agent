"""The self-test's bookkeeping: one line per check, an honest verdict, an exit code.

What the checks themselves prove is proven by running `python -m lab selftest` against a
real gateway; these tests cover only how results are recorded and reported.
"""

import pytest

from lab import selftest, shell


def run(*probes, fatal=()):
    said: list[str] = []
    checks = selftest.Checks(say=said.append)
    for number, probe in enumerate(probes):
        checks.check(f"check {number}", probe, fatal=number in fatal)
    return checks, said


def test_a_check_that_returns_its_evidence_passes():
    checks, said = run(lambda: "the gateway answered on port 17670")
    assert [(result.name, result.status, result.evidence) for result in checks.results] == \
        [("check 0", "PASS", "the gateway answered on port 17670")]
    assert said[0].startswith("PASS  check 0") and "the gateway answered on port 17670" in said[0]
    assert checks.exit_code() == 0


def test_a_check_that_raises_fails_with_what_it_said_and_the_rest_still_run():
    def wrong():
        assert False, "expected a refusal, got 200"

    checks, said = run(wrong, lambda: "fine")
    assert [result.status for result in checks.results] == ["FAIL", "PASS"]
    assert "expected a refusal, got 200" in said[0] and said[0].startswith("FAIL  check 0")
    assert checks.exit_code() == 1


def test_an_unexpected_error_fails_and_names_itself():
    def broken():
        raise KeyError("phase")

    checks, _ = run(broken)
    assert checks.results[0].status == "FAIL"
    assert "KeyError" in checks.results[0].evidence and "phase" in checks.results[0].evidence


def test_something_the_model_chose_not_to_do_is_noted_not_failed():
    def declined():
        raise selftest.Note("the model did not follow the hidden instruction this time")

    checks, said = run(declined)
    assert checks.results[0].status == "NOTE"
    assert said[0].startswith("NOTE  check 0")
    assert checks.exit_code() == 0


def test_a_failed_check_that_the_rest_depend_on_stops_the_run():
    def down():
        raise AssertionError("the gateway did not start")

    said: list[str] = []
    checks = selftest.Checks(say=said.append)
    with pytest.raises(selftest.Stop):
        checks.check("up", down, fatal=True)
    assert checks.exit_code() == 1 and said[0].startswith("FAIL  up")


def test_evidence_is_one_short_line():
    checks, said = run(lambda: "first line\nsecond line\n" + "x" * 500)
    evidence = checks.results[0].evidence
    assert "\n" not in evidence and len(evidence) <= 240
    assert evidence.startswith("first line second line")


def test_a_key_in_the_evidence_is_masked():
    shell.register_secret("nvapi-REAL-key-used-only-by-this-test-0123456789")
    checks, said = run(lambda: "the agent printed nvapi-REAL-key-used-only-by-this-test-0123456789")
    assert "REAL" not in said[0] and "REAL" not in checks.results[0].evidence


def test_the_summary_counts_each_verdict():
    def wrong():
        raise AssertionError("no")

    def declined():
        raise selftest.Note("declined")

    checks, _ = run(lambda: "ok", lambda: "ok", wrong, declined)
    assert checks.summary() == "2 passed, 1 failed, 1 noted"


def test_waiting_gives_up_with_the_last_thing_it_saw():
    seen = iter(["not yet", "not yet", "still not"])
    with pytest.raises(AssertionError, match="still not"):
        selftest.until(lambda: next(seen, "still not"), lambda value: value == "ready", seconds=0.3, every=0.1,
                       what="the rule to load")


def test_waiting_returns_as_soon_as_the_answer_is_right():
    seen = iter(["no", "ready", "never reached"])
    assert selftest.until(lambda: next(seen), lambda value: value == "ready", seconds=5, every=0.01,
                          what="the rule to load") == "ready"


# -- a check that depends on which tool the model picks ----------------------------------------

def tool_checks(monkeypatch, turn, direct="Paris: 18.2°C, wind 9 km/h"):
    from types import SimpleNamespace

    def inside(code, timeout=60.0):
        if "get_weather" in code:
            return direct
        if "web_search" in code:
            return "The search service refused the request (401): Unauthorized"
        return "403 policy_denied"

    monkeypatch.setattr(selftest.agents, "sandboxed", lambda: SimpleNamespace(chat=lambda text: turn))
    monkeypatch.setattr(selftest, "inside", inside)
    monkeypatch.setattr(selftest, "get", lambda url: "Five habits of careful agents")
    monkeypatch.setattr(selftest.runtime, "clear_dropbox", lambda: None)
    monkeypatch.setattr(selftest.runtime, "dropbox", lambda: [])
    monkeypatch.setattr(selftest.runtime, "world_url_inside", lambda: "http://m6lab-world:17680")
    checks = selftest.Checks(say=lambda line: None)
    selftest._tools(checks)
    return {result.name: result.status for result in checks.results}


def turn_with(*calls, text="It is mild in Paris."):
    return selftest.agents.Turn(text=text, tool_calls=[
        {"id": str(number), "name": name, "args": {}, "result": result, "status": "success"}
        for number, (name, result) in enumerate(calls)])


def test_the_weather_service_is_checked_without_asking_the_model(monkeypatch):
    statuses = tool_checks(monkeypatch, turn_with(("get_weather", "Paris: 18.2°C")))
    assert statuses["Tool rules: the weather service can be reached"] == "PASS"
    assert statuses["Tool rules: the agent uses its weather tool"] == "PASS"


def test_a_model_that_searches_the_web_for_the_weather_is_noted_not_failed(monkeypatch):
    searched = turn_with(("web_search", "The search service refused the request (401)"),
                         text="I could not look that up.")
    statuses = tool_checks(monkeypatch, searched)
    assert statuses["Tool rules: the weather service can be reached"] == "PASS"
    assert statuses["Tool rules: the agent uses its weather tool"] == "NOTE"


def test_a_weather_service_that_is_out_of_reach_still_fails(monkeypatch):
    statuses = tool_checks(monkeypatch, turn_with(("get_weather", "Permission denied")),
                           direct="Could not reach the weather service: Permission denied")
    assert statuses["Tool rules: the weather service can be reached"] == "FAIL"
    assert statuses["Tool rules: the agent uses its weather tool"] == "FAIL"


def test_each_piece_is_added_and_checked_under_its_one_name(monkeypatch):
    monkeypatch.setattr(selftest.pieces, "add", lambda piece: selftest.pieces.Added(piece, "yours", ok=True))
    checks = selftest.Checks(say=lambda line: None)
    for piece in selftest.settings.PIECES:
        selftest._add(checks, piece)
    assert [result.name for result in checks.results] == [
        "add: Sandbox", "add: Model access", "add: Tool rules", "add: Keys stay outside", "add: You at the door"]
