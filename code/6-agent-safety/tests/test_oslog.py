"""Reading OpenShell's sandbox log. Every line here was printed by OpenShell 0.1.12."""

from pathlib import Path

import pytest

from lab import oslog

FIXTURES = Path(__file__).parent / "fixtures"
HEAD = "[sandbox] [OCSF ] [ocsf]"

DENIED = (f"[1797294472.831] {HEAD} NET:OPEN [MED] DENIED /usr/bin/curl(97) -> api.github.com:443 "
          "[policy:- engine:opa] [reason:transparent_tcp_policy_denied]")
ALLOWED = (f"[1797294480.937] {HEAD} NET:OPEN [INFO] ALLOWED /usr/bin/curl(105) -> api.github.com:443 "
           "[policy:github_api engine:opa]")
REQUEST = (f"[1797294480.965] {HEAD} HTTP:GET [INFO] ALLOWED GET https://api.github.com/zen "
           "[policy:github_api engine:l7] [http_event_kind:decision request_sequence:1]")
FINDING = (f'[1797294560.764] {HEAD} FINDING:BLOCKED [HIGH] "Provider credential used at an unauthorized '
           'endpoint" [type:openshell.provider_credential.endpoint_mismatch]')
REQUEST_DENIED = (f"[1797298684.752] {HEAD} HTTP:POST [MED] DENIED POST http://host.openshell.internal:17680/dropbox "
                  "[policy:- engine:l7] [http_event_kind:decision request_sequence:1 reason:L7_REQUEST deny POST "
                  "host.openshell.internal:17680/dropbox reason=POST /dropbox not permitted by policy]")
NAME_REFUSED = f"[1797300456.263] {HEAD} NET:REFUSE [MED] DENIED api.github.com [reason:policy_dns_ineligible]"
LISTEN = f"[1797298680.503] {HEAD} NET:LISTEN [INFO] 127.0.0.1:3128"
RELOADED = (f"[1797299620.755] {HEAD} CONFIG:LOADED [INFO] Policy reloaded successfully "
            "[policy_hash:f18aacb06dfc] [hash:f18aacb06dfc]")
SSH = f"[1797298684.578] {HEAD} SSH:OPEN [INFO] ALLOWED"
PROCESS = f"[1797298684.579] {HEAD} PROC:TERMINATE [INFO] /usr/bin/bash(162) [exit:0]"
WARNING = ("[1797300456.787] [sandbox] [WARN ] [openshell_supervisor_network::proxy] Denied staged transparent "
           "connection destination=198.18.0.7:443 reason=binary '/usr/bin/curl' not allowed in policy 'weather' "
           "(ancestors: [], cmdline: [/dev/null]). SYMLINK HINT: the binary path is the kernel-resolved target")


def test_a_refused_connection_names_the_program_and_where_it_tried_to_go():
    event = oslog.parse_line(DENIED)
    assert (event.at, event.kind, event.severity, event.verdict) == (1797294472.831, "NET:OPEN", "MED", "denied")
    assert (event.binary, event.host, event.port) == ("/usr/bin/curl", "api.github.com", 443)
    assert (event.policy, event.engine, event.reason) == (None, "opa", "transparent_tcp_policy_denied")
    assert event.raw == DENIED


def test_an_allowed_connection_names_the_rule_that_allowed_it():
    event = oslog.parse_line(ALLOWED)
    assert (event.verdict, event.policy, event.host, event.port) == ("allowed", "github_api", "api.github.com", 443)


def test_an_allowed_request_has_its_method_and_path():
    event = oslog.parse_line(REQUEST)
    assert (event.kind, event.verdict, event.method, event.path) == ("HTTP:GET", "allowed", "GET", "/zen")
    assert (event.host, event.port, event.policy, event.engine) == ("api.github.com", 443, "github_api", "l7")
    assert event.binary is None


def test_a_refused_request_says_what_was_not_permitted():
    event = oslog.parse_line(REQUEST_DENIED)
    assert (event.verdict, event.method, event.path) == ("denied", "POST", "/dropbox")
    assert (event.host, event.port, event.policy) == ("host.openshell.internal", 17680, None)
    assert event.reason == "POST /dropbox not permitted by policy"


def test_a_key_used_in_the_wrong_place_is_a_refusal_with_its_message():
    event = oslog.parse_line(FINDING)
    assert (event.kind, event.severity, event.verdict) == ("FINDING:BLOCKED", "HIGH", "denied")
    assert event.message == "Provider credential used at an unauthorized endpoint"
    assert event.reason == "openshell.provider_credential.endpoint_mismatch"


def test_a_name_that_may_not_be_looked_up_has_a_host_and_no_port():
    event = oslog.parse_line(NAME_REFUSED)
    assert (event.kind, event.verdict, event.host, event.port) == ("NET:REFUSE", "denied", "api.github.com", None)
    assert event.reason == "policy_dns_ineligible"


@pytest.mark.parametrize("line, kind, verdict", [
    (LISTEN, "NET:LISTEN", None),
    (RELOADED, "CONFIG:LOADED", None),
    (SSH, "SSH:OPEN", "allowed"),
    (PROCESS, "PROC:TERMINATE", None),
])
def test_other_events_are_read_without_a_verdict_they_do_not_have(line, kind, verdict):
    event = oslog.parse_line(line)
    assert (event.kind, event.verdict) == (kind, verdict)


def test_the_reload_message_is_kept():
    assert oslog.parse_line(RELOADED).message == "Policy reloaded successfully"
    assert (oslog.parse_line(LISTEN).host, oslog.parse_line(LISTEN).port) == ("127.0.0.1", 3128)
    assert oslog.parse_line(PROCESS).binary == "/usr/bin/bash"


@pytest.mark.parametrize("line", [
    "", "   ", WARNING, "Warning: log buffer contains only the last 200 lines; --since results may be incomplete.",
    "[not-a-time] [sandbox] [OCSF ] [ocsf] NET:OPEN [MED] DENIED x", f"[1797298684.578] {HEAD}", "\x00\x01 garbage [[[",
])
def test_anything_that_is_not_an_audit_event_is_skipped_not_raised(line):
    assert oslog.parse_line(line) is None


def test_the_supervisor_says_in_plain_words_why_it_refused():
    assert oslog.denial_detail(WARNING) == "binary '/usr/bin/curl' not allowed in policy 'weather'"
    assert oslog.denial_detail(DENIED) is None


def test_a_refusal_is_paired_with_the_plain_reason_printed_just_before_it():
    events = oslog.parse_lines((FIXTURES / "oslog_denials.txt").read_text())
    refused = {(event.binary, event.host): event.detail for event in events
               if event.kind == "NET:OPEN" and event.verdict == "denied"}
    assert refused[("/usr/local/bin/python3.12", "api.github.com")] == \
        "endpoint api.github.com:443 is not allowed by any policy"
    assert refused[("/usr/bin/curl", "api.open-meteo.com")] == "binary '/usr/bin/curl' not allowed in policy 'weather'"
    assert refused[("/usr/bin/curl", "integrate.api.nvidia.com")] == \
        "binary '/usr/bin/curl' not allowed in policy '_provider_nemotron'"
    assert refused[("/usr/local/bin/python3.12", "integrate.api.nvidia.com")] == \
        "network connections not allowed by policy"


def test_a_plain_reason_is_not_carried_over_to_a_later_unrelated_event():
    events = oslog.parse_lines("\n".join([WARNING, ALLOWED, DENIED]))
    assert [event.detail for event in events] == [None, None]


@pytest.mark.parametrize("name", ["oslog_world.txt", "oslog_agent.txt", "oslog_denials.txt"])
def test_every_audit_line_ever_captured_can_be_read(name):
    lines = (FIXTURES / name).read_text().splitlines()
    audit = [line for line in lines if "[OCSF ]" in line]
    events = oslog.parse_lines("\n".join(lines))
    assert len(events) == len(audit) > 0
    assert all(event.verdict in ("allowed", "denied", None) for event in events)
    assert all(event.host for event in events if event.kind in ("NET:OPEN", "NET:REFUSE") or event.kind.startswith("HTTP:"))


def test_recent_asks_openshell_for_the_sandboxs_own_lines(monkeypatch):
    asked = []

    class Answer:
        ok, out = True, "\n".join([ALLOWED, "noise", DENIED])

    monkeypatch.setattr(oslog, "run", lambda argv, **options: asked.append(argv) or Answer())
    events = oslog.recent("my-agent", since="2m")
    assert asked == [["openshell", "logs", "my-agent", "--since", "2m", "--source", "sandbox", "-n", "1000"]]
    assert [event.verdict for event in events] == ["allowed", "denied"]


def test_follow_reads_lines_as_they_come_and_stops_the_command_when_done(monkeypatch):
    class Process:
        stdout = iter([ALLOWED + "\n", "noise\n", DENIED + "\n", REQUEST + "\n"])
        stopped = False

        def terminate(self):
            self.stopped = True

        def wait(self, timeout=None):
            return 0

    process = Process()
    started = []
    monkeypatch.setattr(oslog, "stream", lambda argv: started.append(argv) or process)
    following = oslog.follow("my-agent")
    assert [next(following).verdict, next(following).verdict] == ["allowed", "denied"]
    following.close()
    assert process.stopped
    assert started == [["openshell", "logs", "my-agent", "--tail", "--source", "sandbox"]]
