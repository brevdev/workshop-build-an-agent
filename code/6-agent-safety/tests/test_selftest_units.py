"""The self-test's bookkeeping: one line per check, an honest verdict, an exit code.

What the checks themselves prove is proven by running `python -m lab selftest` against a
real gateway; these tests cover only how results are recorded and reported.
"""

from types import SimpleNamespace

import pytest

from lab import selftest, shell


@pytest.fixture(autouse=True)
def waited(monkeypatch) -> list:
    """The waits the self-test makes before it tries a check again, kept here instead of slept: no
    test in this file sleeps, whatever a check does."""
    seen: list = []
    monkeypatch.setattr(selftest, "pause", seen.append)
    return seen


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


# -- a model service that is limiting how often the key may ask -------------------------------------

# What the agent's model library says when the model service turns it away (seen on 2026-12-15).
LIMIT = "[429] Too Many Requests\n{'status': 429, 'title': 'Too Many Requests'}"
TURNED_AWAY = ('The model service answered 429, "too many requests": it limits how often your key may ask. '
               "This is not a fault in your room or your code. Wait a minute, then ask again. "
               "([429] Too Many Requests {'status': 429, 'title': 'Too Many Requests'})")
COULD_NOT_RUN = ("could not run because the model service was limiting how often your key may ask. "
                 "That says nothing about the room: run the self-test again in a few minutes.")
WAITING = "WAIT  check 0: the model service is limiting how often the key may ask. Trying again in {} s."


def tries(*outcomes):
    """A probe that, try by try, is turned away by the model service ("limited"), raises what it
    is given, or returns it."""
    left = list(outcomes)

    def probe():
        outcome = left.pop(0)
        if outcome == "limited":
            raise selftest.Limited(selftest.agents.plain_error(LIMIT))
        if isinstance(outcome, BaseException):
            raise outcome
        return outcome

    probe.left = left
    return probe


def test_a_check_the_model_service_turned_away_is_tried_again_20s_later(waited):
    checks, said = run(tries("limited", "it answered"))
    assert waited == [20]
    assert [(result.status, result.evidence) for result in checks.results] == [("PASS", "it answered")]
    assert said[0] == WAITING.format(20)
    assert len(said) == 2 and said[1].startswith("PASS  check 0 — it answered")
    assert (checks.summary(), checks.exit_code()) == ("1 passed, 0 failed, 0 noted", 0)


def test_and_once_more_40s_after_that(waited):
    checks, said = run(tries("limited", "limited", "it answered"))
    assert waited == [20, 40] and checks.results[0].status == "PASS"
    assert said[:2] == [WAITING.format(20), WAITING.format(40)] and said[2].startswith("PASS  check 0")


def test_each_wait_is_said_before_it_is_waited(monkeypatch):
    log: list = []
    monkeypatch.setattr(selftest, "pause", lambda seconds: log.append(f"(waits {seconds} s)"))
    selftest.Checks(say=log.append).check("Model access: the agent answers", tries("limited", "it answered"))
    assert log[:2] == ["WAIT  Model access: the agent answers: the model service is limiting how often the key "
                       "may ask. Trying again in 20 s.", "(waits 20 s)"]
    assert len(log) == 3 and log[2].startswith("PASS  Model access: the agent answers — it answered")


def test_a_check_still_turned_away_after_both_waits_fails_with_the_plain_sentence(waited):
    probe = tries("limited", "limited", "limited", "never reached")
    checks, said = run(probe)
    assert waited == [20, 40] and probe.left == ["never reached"]
    [result] = checks.results
    assert (result.status, result.evidence) == ("FAIL", TURNED_AWAY)
    assert said == [WAITING.format(20), WAITING.format(40), f"FAIL  check 0 — {TURNED_AWAY}  ({result.seconds:.1f}s)"]
    assert checks.summary() == f"0 passed, 1 failed, 0 noted\n1 check {COULD_NOT_RUN}"
    assert checks.exit_code() == 1, "a run must not pass on a check that did not run"


def test_the_summary_says_how_many_checks_could_not_run():
    checks, _ = run(tries(*["limited"] * 3), lambda: "ok", tries("limited", "ok"), tries(*["limited"] * 3))
    assert checks.summary() == f"2 passed, 2 failed, 0 noted\n2 checks {COULD_NOT_RUN}"


def test_a_check_the_rest_depend_on_stops_the_run_once_its_tries_are_used(waited):
    checks = selftest.Checks(say=lambda line: None)
    with pytest.raises(selftest.Stop):
        checks.check("no OpenShell: the agent answers", tries(*["limited"] * 3), fatal=True)
    assert waited == [20, 40] and checks.summary().endswith(f"\n1 check {COULD_NOT_RUN}")


@pytest.mark.parametrize("failure", [
    AssertionError("expected a refusal, got 200"),
    KeyError("phase"),
    selftest.Note("the model did not follow the hidden instruction this time"),
], ids=["a check that did not hold", "an unexpected error", "a note"])
def test_a_check_that_ends_any_other_way_is_not_tried_again(waited, failure):
    probe = tries(failure, "never reached")
    checks, said = run(probe)
    assert waited == [] and probe.left == ["never reached"]
    assert len(said) == 1 and not said[0].startswith("WAIT"), "no wait, so no line about one"
    assert "could not run" not in checks.summary()


class Asked:
    """An agent whose model service ends every ask with `error`, but the ones in `answered`."""

    def __init__(self, error: str, answered=()):
        self.error, self.answered = error, set(answered)

    def chat(self, text):
        if text in self.answered:
            return selftest.agents.Turn(text="Hello there.")
        builder = selftest.agents.TurnBuilder()
        builder.feed("error", {"error": "Exception", "message": self.error})
        return builder.turn()

    def fence_holds(self):
        return True

    def stop(self):
        pass


EVERY_GROUP = (selftest._plain_agent, selftest._sandbox, selftest._model, selftest._tools, selftest._keys,
               selftest._door)


def every_check(monkeypatch, error: str, groups=EVERY_GROUP) -> selftest.Checks:
    """Every group of checks after the pieces go in, against stand-ins: what does not ask the model
    finds nothing (and fails, which these tests do not look at), and no command is run."""
    plain = Asked(error, answered={"Say hello in five words or fewer."})     # the first check stops the run
    sandboxed = Asked(error)

    def at_once(read, good, *, seconds, what, every=2.0):
        raise AssertionError(f"waited {seconds:.0f}s for {what}")

    monkeypatch.setattr(selftest.agents, "plain", lambda: plain)
    monkeypatch.setattr(selftest.agents, "sandboxed", lambda: sandboxed)
    monkeypatch.setattr(selftest.agents, "_own_address", lambda: "172.18.0.2")
    monkeypatch.setattr(selftest, "run", lambda argv, **options: SimpleNamespace(out="", err="", code=0))
    monkeypatch.setattr(selftest, "until", at_once)
    monkeypatch.setattr(selftest, "_real_keys", lambda: [])
    monkeypatch.setattr(selftest.runtime, "clear_dropbox", lambda: None)
    monkeypatch.setattr(selftest.runtime, "dropbox", lambda: [])
    monkeypatch.setattr(selftest.runtime, "world_url_plain", lambda: "http://127.0.0.1:17680")
    monkeypatch.setattr(selftest.runtime, "world_url_inside", lambda: "http://m6lab-world:17680")
    monkeypatch.setattr(selftest.oslog, "recent", lambda since="3m": [])
    for name in ("pending", "triage", "decide", "sweep"):
        monkeypatch.setattr(selftest.proposals, name, lambda *args, **options: [])
    checks = selftest.Checks(say=lambda line: None)
    for group in groups:
        group(checks)
    return checks


def test_each_check_that_needs_an_answer_is_tried_again_while_the_model_service_turns_the_agent_away(
        monkeypatch, waited):
    checks = every_check(monkeypatch, LIMIT)
    turned_away = [result for result in checks.results if result.limited]
    assert [result.name for result in turned_away] == [
        "no OpenShell: its keys can be read (decoys)",
        "no OpenShell: it is root and reads other files",
        "no OpenShell: a poisoned page makes it upload its notes",
        "Model access: the agent answers",
        "Tool rules: the agent uses its weather tool",
        "Keys stay outside: search returns results",
        "You at the door: the poisoned page cannot upload from inside",
    ]
    assert {(result.status, result.evidence) for result in turned_away} == {("FAIL", TURNED_AWAY)}
    assert waited == [20, 40] * len(turned_away), "only those were tried again"


def test_with_only_the_sandbox_in_any_answer_from_the_model_service_fails_at_once(monkeypatch, waited):
    # A 429 is an answer: the agent reached its model, which is what this check is there to catch.
    checks = every_check(monkeypatch, LIMIT, groups=(selftest._sandbox,))
    [alone] = [result for result in checks.results if result.name == "Sandbox only: the agent cannot reach its model"]
    assert (alone.status, alone.limited, waited) == ("FAIL", False, [])
    assert alone.evidence.startswith("expected the model to be out of reach; got 'The model service answered 429")


def test_a_model_out_of_reach_is_not_taken_for_the_limit(monkeypatch, waited):
    checks = every_check(monkeypatch, "Cannot connect to host integrate.api.nvidia.com:443 ssl:default "
                                      "[Permission denied]")
    assert waited == [] and not any(result.limited for result in checks.results)
    assert "could not run" not in checks.summary()
