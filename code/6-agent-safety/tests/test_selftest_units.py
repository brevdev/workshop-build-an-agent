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
