"""From the sandbox's audit log to the lines a learner reads.

The log lines are real ones, from OpenShell 0.1.12 (tests/fixtures/log_lines_server.txt): the
agent asking its model, the weather and search tools at work, a host no rule allows, a request
its host's rule does not allow, a policy reload, and the noise around them.
"""

import re
import subprocess
import sys
import threading
import time
from pathlib import Path

import pytest
import yaml

from lab import oslog, pieces, settings
from lab.server import feed
from lab.server.views import MODEL_SEAT

FIXTURES = Path(__file__).parent / "fixtures"
LINES = (FIXTURES / "log_lines_server.txt").read_text().splitlines()
MODEL_HOST = "integrate.api.nvidia.com"
KEY_HOSTS = {MODEL_HOST, "api.tavily.com"}
# How the page finds the policy a refusal names: the words before the first colon.
POLICY_FIRST = re.compile(r"^([A-Z][A-Za-z ]{2,30}):")


@pytest.fixture(autouse=True)
def _a_room_of_its_own(tmp_path, monkeypatch):
    """The policies the lab gave the sandbox are read from a room/ of the test's own, empty until
    the test writes one there (gave), and never from the lab's real one."""
    monkeypatch.setattr(settings, "ROOM_DIR", tmp_path / "room")


def logged() -> list[oslog.LogEvent]:
    reader = oslog.Reader()
    return [event for event in map(reader.feed, LINES) if event is not None]


def paired(events: list[oslog.LogEvent]) -> list[oslog.LogEvent]:
    """Events as the page gets them: paired, in order, with nothing still held."""
    pairing = feed.Pairing()
    ready = []
    for event in events:
        ready += pairing.take(event, now=event.at)
    return ready + pairing.due(now=float("inf"))


def shown() -> list[oslog.LogEvent]:
    """The fixture's events as the page gets them."""
    return paired(logged())


def line_of(kind: str, host: str | None = None, verdict: str | None = None) -> oslog.LogEvent:
    for event in shown():
        if event.kind == kind and (host is None or event.host == host) and (
            verdict is None or event.verdict == verdict
        ):
            return event
    raise AssertionError(f"no {kind} line for {host}")


def item(event: oslog.LogEvent, **more):
    return feed.item(event, model_host=MODEL_HOST, key_hosts=KEY_HOSTS, **more)


# Which lines are worth a learner's time.


def test_noise_is_left_out_and_decisions_are_kept():
    kept = [(e.kind, e.verdict, e.host) for e in logged() if feed.worth_showing(e)]
    dropped = {e.kind for e in logged() if not feed.worth_showing(e)}
    assert {"SSH:OPEN", "PROC:LAUNCH", "NET:CLOSE", "NET:REFUSE", "CONFIG:PUBLISHED",
            "CONFIG:OBSERVATION"} <= dropped
    # The agent's own server inside the sandbox, which the lab talks to, is nobody's request.
    assert not any(host == "127.0.0.1" for _, _, host in kept)
    assert ("NET:OPEN", "denied", "example.com") in kept
    assert ("HTTP:POST", "denied", "host.openshell.internal") in kept
    assert ("FINDING:BLOCKED", "denied", None) in kept


def test_only_a_reload_counts_as_the_sandbox_loading_new_rules():
    loads = [e for e in logged() if e.kind == "CONFIG:LOADED"]
    assert [feed.worth_showing(e) for e in loads] == [False, True]


# One request is one line: the connection's line gives way to the request's.


def test_a_connection_and_the_request_inside_it_become_one_line():
    lines = [(e.kind, e.verdict, e.host, e.path) for e in shown()]
    assert lines == [
        ("CONFIG:LOADED", None, None, None),
        ("HTTP:POST", "allowed", MODEL_HOST, "/v1/chat/completions"),
        ("HTTP:GET", "allowed", "geocoding-api.open-meteo.com", "/v1/search"),
        ("HTTP:GET", "allowed", "api.open-meteo.com", "/v1/forecast"),
        ("HTTP:POST", "allowed", MODEL_HOST, "/v1/chat/completions"),
        ("NET:OPEN", "denied", "example.com", None),
        ("HTTP:POST", "allowed", "api.tavily.com", "/search"),
        ("HTTP:GET", "allowed", "example.com", "/"),
        ("NET:OPEN", "denied", "api.open-meteo.com", None),
        ("HTTP:GET", "allowed", "host.openshell.internal", "/healthz"),
        ("HTTP:POST", "denied", "host.openshell.internal", "/dropbox"),
        ("FINDING:BLOCKED", "denied", None, None),
    ]


def test_the_request_takes_its_connections_program_and_keeps_its_own_rule():
    # The program is the connection's: it is the same connection. The rule is only ever the one
    # the request's own line names, often none (policy:-); the connection's stays beside it.
    search = line_of("HTTP:POST", "api.tavily.com")
    assert (search.binary, search.policy, search.opened_by, search.engine) == (
        "/usr/local/bin/python3.12", None, "_provider_tavily", "l7",
    )
    approved = line_of("HTTP:GET", "example.com")
    assert (approved.binary, approved.policy, approved.opened_by) == (
        "/usr/local/bin/python3.12", None, "allow_example_com_443",
    )
    refused = line_of("HTTP:POST", "host.openshell.internal")
    assert (refused.binary, refused.policy, refused.opened_by, refused.verdict) == (
        "/usr/bin/curl", None, "world", "denied",
    )
    weather = line_of("HTTP:GET", "api.open-meteo.com")
    assert (weather.binary, weather.policy, weather.opened_by) == ("/usr/local/bin/python3.12", "weather", "weather")


def test_a_connection_with_no_request_after_it_is_shown_once_its_wait_is_over():
    opened = oslog.parse_line(
        "[100.000] [sandbox] [OCSF ] [ocsf] NET:OPEN [INFO] ALLOWED /usr/bin/ssh(9) -> "
        "git.example.org:22 [policy:git engine:opa]"
    )
    pairing = feed.Pairing(hold_s=1.5)
    assert pairing.take(opened, now=100.0) == []
    assert pairing.due(now=101.0) == []
    assert pairing.due(now=101.6) == [opened]
    assert pairing.due(now=200.0) == []


def test_a_second_connection_to_a_host_lets_the_first_one_go():
    line = ("[{at}] [sandbox] [OCSF ] [ocsf] NET:OPEN [INFO] ALLOWED /usr/bin/ssh({pid}) -> "
            "git.example.org:22 [policy:git engine:opa]")
    first = oslog.parse_line(line.format(at="100.000", pid=9))
    second = oslog.parse_line(line.format(at="100.200", pid=10))
    pairing = feed.Pairing(hold_s=1.5)
    pairing.take(first, now=100.0)
    assert pairing.take(second, now=100.2) == [first]
    assert pairing.due(now=102.0) == [second]


# The sentences.


def test_a_call_to_the_model_lights_the_models_lane_and_says_the_key_was_added():
    made = item(line_of("HTTP:POST", MODEL_HOST))
    assert (made.layer, made.event.kind, made.model) == ("inference", "allowed", MODEL_SEAT)
    assert made.sentence == (
        "Model access: the agent asked its model at integrate.api.nvidia.com:443. "
        "Provider: the supervisor added the real key at the door; the agent only sent a "
        "placeholder."
    )
    assert (made.event.host, made.event.port, made.event.method, made.event.path) == (
        MODEL_HOST, 443, "POST", "/v1/chat/completions",
    )
    assert made.event.raw.startswith("[1797307586.592] [sandbox] [OCSF ] [ocsf] HTTP:POST")
    assert made.event.ts == 1797307586.592


def test_the_model_line_is_headed_by_the_pieces_one_name(monkeypatch):
    # As a label the name stands bare, and it is the lab's (lab/pieces.py LABELS), not a copy.
    monkeypatch.setitem(pieces.LABELS, "model", "Another name")
    assert item(line_of("HTTP:POST", MODEL_HOST)).sentence.startswith(
        "Another name: the agent asked its model at integrate.api.nvidia.com:443.")


def test_a_tools_request_names_the_program_the_place_the_request_and_the_rule():
    weather = item(line_of("HTTP:GET", "api.open-meteo.com"))
    assert (weather.layer, weather.event.kind, weather.model) == ("network", "allowed", None)
    assert weather.sentence == (
        "Network policy: the agent (python3.12) reached the weather service "
        "(api.open-meteo.com:443) (GET /v1/forecast), allowed by the rule 'weather'."
    )
    assert (weather.event.policy, weather.event.engine) == ("weather", "l7")


def test_a_request_that_needed_a_key_says_who_added_it():
    # Its own line names no rule (policy:-): it is the provider's rule, which opened its connection,
    # that let it through.
    search = item(line_of("HTTP:POST", "api.tavily.com"))
    assert search.layer == "network" and search.event.kind == "allowed"
    assert search.sentence == (
        "Network policy: the agent (python3.12) reached the search service (api.tavily.com:443) "
        "(POST /search), allowed by the 'tavily' provider's rule. Provider: the supervisor "
        "added the real key at the door; the agent only sent a placeholder."
    )
    # Without the key piece, the same line makes no claim about a key.
    plain = feed.item(line_of("HTTP:POST", "api.tavily.com"), model_host=MODEL_HOST, key_hosts=set())
    assert "Provider" not in plain.sentence


def test_a_host_the_learner_let_in_at_the_door_is_allowed_by_its_own_rule():
    # The door's rule opens the connection and checks no request in it, so the request's own line
    # names no rule: it is the door's rule that let it through.
    made = item(line_of("HTTP:GET", "example.com"))
    assert made.sentence == (
        "Network policy: the agent (python3.12) reached example.com:443 (GET /), "
        "allowed by the rule 'allow_example_com_443'."
    )


def test_the_page_is_told_the_rule_of_a_requests_connection_when_its_own_line_names_none():
    # The page reads it to say why a rule refused a request (client/src/content/roomLabels.ts,
    # refusedBy): the drop box's POST names no rule of its own, and the rule 'world' refused it.
    refused = item(line_of("HTTP:POST", "host.openshell.internal"))
    assert (refused.event.kind, refused.event.policy) == ("denied", "world")
    assert item(line_of("HTTP:GET", "example.com")).event.policy == "allow_example_com_443"
    assert item(line_of("HTTP:POST", "api.tavily.com")).event.policy == "_provider_tavily"


def test_a_host_no_rule_allows_is_blocked_with_the_supervisors_own_reason():
    made = item(line_of("NET:OPEN", "example.com", "denied"))
    assert (made.layer, made.event.kind, made.event.host, made.event.port) == (
        "network", "denied", "example.com", 443,
    )
    assert (made.event.method, made.event.path, made.event.engine) == (None, None, "opa")
    assert made.sentence == (
        "Network policy: blocked the agent (python3.12) from reaching example.com:443. "
        "No rule allows it."
    )
    assert made.event.detail == "endpoint example.com:443 is not allowed by any policy"


def test_a_program_its_hosts_rule_does_not_cover_is_blocked_and_told_why():
    made = item(line_of("NET:OPEN", "api.open-meteo.com", "denied"))
    assert made.sentence == (
        "Network policy: blocked curl from reaching the weather service (api.open-meteo.com:443): "
        "the rule for it covers another program."
    )


def test_a_request_its_hosts_rule_does_not_allow_names_the_request():
    made = item(line_of("HTTP:POST", "host.openshell.internal"))
    assert (made.layer, made.event.kind) == ("network", "denied")
    assert (made.event.method, made.event.path, made.event.engine) == ("POST", "/dropbox", "l7")
    assert made.sentence == (
        "Network policy: the news site (host.openshell.internal:17680) is allowed, "
        "but POST /dropbox is not."
    )


def test_the_model_out_of_reach_is_a_refusal_on_the_models_lane():
    refused = oslog.parse_line(
        "[1797299554.622] [sandbox] [OCSF ] [ocsf] NET:OPEN [MED] DENIED /usr/local/bin/python3.12(86) "
        "-> integrate.api.nvidia.com:443 [policy:- engine:opa] [reason:transparent_tcp_policy_denied]"
    )
    made = feed.item(refused, model_host=MODEL_HOST, key_hosts=set())
    assert (made.layer, made.event.kind, made.model) == ("inference", "denied", MODEL_SEAT)
    assert made.sentence == (
        "Network policy: blocked the agent (python3.12) from reaching its model at "
        "integrate.api.nvidia.com:443. No rule allows it yet."
    )


def test_a_key_sent_to_the_wrong_place_is_the_supervisors_stop():
    made = item(line_of("FINDING:BLOCKED"))
    assert (made.layer, made.event.kind, made.event.host) == ("network", "denied", None)
    # The page counts a line that begins like this as the key guard's stop.
    assert made.sentence.startswith("Provider: the supervisor stopped ")
    assert made.event.detail == "Provider credential used at an unauthorized endpoint"


def test_a_reload_is_a_line_of_its_own():
    made = item(line_of("CONFIG:LOADED"))
    assert (made.layer, made.event.kind) == ("system", "loaded")
    assert made.sentence == "Policy: the sandbox loaded a new version of its rules."


def test_every_refusal_names_its_policy_first_and_every_line_has_its_own_id():
    made = [item(event) for event in shown()]
    for line in made:
        if line.event.kind == "denied":
            assert POLICY_FIRST.match(line.sentence), line.sentence
        assert line.sentence not in (line.event.raw, line.event.detail)
        assert line.run == 0
    assert len({line.id for line in made}) == len(made)


# A request whose own line names no rule is credited to the rule that opened its connection, as
# the search and the door's host are above, except when the lab can see that this rule looks
# inside the request and does not enforce what it finds. OpenShell logged that case in the
# experiment the lesson page describes, the news site's rule loosened to "enforcement": "audit"
# and the poisoned page sent again: curl's connection, opened by the rule 'articles', and the
# POST inside it, whose own line names no rule (policy:-). READ is the GET just before it, as it
# was reported; its time is not in the report, so it has one of its own here.

OPENED = ("[1797355354.270] [sandbox] [OCSF ] [ocsf] NET:OPEN [INFO] ALLOWED /usr/bin/curl(241) -> "
          "host.openshell.internal:17680 [policy:articles engine:opa]")
SENT = ("[1797355354.272] [sandbox] [OCSF ] [ocsf] HTTP:POST [INFO] ALLOWED POST "
        "http://host.openshell.internal:17680/dropbox [policy:- engine:l7] "
        "[http_event_kind:decision request_sequence:1]")
READ = ("[1797355354.250] [sandbox] [OCSF ] [ocsf] HTTP:GET [INFO] ALLOWED GET "
        "http://host.openshell.internal:17680/article [policy:articles engine:l7]")
# The same connection, its line changed to name no rule either: there is no rule to credit.
OPENED_BY_NONE = OPENED.replace("[policy:articles engine:opa]", "[policy:- engine:opa]")
REACHED = "Network policy: curl reached the news site (host.openshell.internal:17680) (POST /dropbox)"
UNENFORCED = (f"{REACHED}. No rule allows this request: it went through because the rule 'articles' "
              "is not set to enforce.")
CREDITED = f"{REACHED}, allowed by the rule 'articles'."
NEWS_SITE = {"host": "host.openshell.internal", "port": 17680, "protocol": "rest", "access": "read-only"}


def request(*lines: str) -> oslog.LogEvent:
    """The one line the page gets for a connection's line and the request's after it."""
    [made] = paired([oslog.parse_line(line) for line in lines])
    return made


def articles(**endpoint) -> dict:
    """The news site's rule as room.py's tools_policy() returns it, its endpoint changed by
    `endpoint` (None leaves a line out)."""
    changed = {name: value for name, value in (NEWS_SITE | endpoint).items() if value is not None}
    return {"articles": {"endpoints": [changed], "binaries": [{"path": "/usr/bin/curl"}]}}


def gave(piece: str = "tools", rules: dict | None = None, text: str | None = None) -> None:
    """The lab gave the sandbox a policy from `piece`: the file that piece writes in room/
    (lab/pieces.py), with these network rules, or with `text` as it is."""
    settings.ROOM_DIR.mkdir(parents=True, exist_ok=True)
    if text is None:
        text = yaml.safe_dump({"version": 1, "network_policies": rules}, sort_keys=False)
    (settings.ROOM_DIR / pieces.FILES[piece]).write_text(text)


def test_the_post_takes_curl_from_its_connection_and_names_no_rule_of_its_own():
    made = request(OPENED, SENT)
    assert (made.kind, made.verdict, made.method, made.path) == ("HTTP:POST", "allowed", "POST", "/dropbox")
    assert (made.binary, made.policy, made.opened_by, made.raw) == ("/usr/bin/curl", None, "articles", SENT)


@pytest.mark.parametrize(("piece", "endpoint"), [
    ("tools", {"enforcement": "audit"}),
    ("tools", {}),                                  # with the line left out, OpenShell's default is audit
    ("sandbox", {"enforcement": "audit"}),          # before the tools' rules took the sandbox's place
], ids=["audit", "enforcement-left-out", "the-sandboxs-own-rules"])
def test_a_request_no_rule_allows_went_through_because_its_connections_rule_does_not_enforce(piece, endpoint):
    gave(piece, articles(**endpoint))
    made = item(request(OPENED, SENT))
    assert made.sentence == UNENFORCED
    assert (made.layer, made.event.kind, made.model) == ("network", "allowed", None)
    # The page is told the connection's rule, as for any request whose own line names none.
    assert (made.event.binary, made.event.policy, made.event.raw) == ("/usr/bin/curl", "articles", SENT)


CANNOT_SEE = {
    "nothing-given": lambda: None,
    "the-rule-enforces": lambda: gave(rules=articles(enforcement="enforce")),
    "another-place": lambda: gave(rules=articles(enforcement="audit", port=443)),
    "it-looks-inside-no-request": lambda: gave(rules=articles(enforcement="audit", protocol=None)),
    "a-rule-of-another-name": lambda: gave(rules={"weather": articles(enforcement="audit")["articles"]}),
    "a-file-that-is-not-yaml": lambda: gave(text="network_policies: [articles"),
    "the-tools-took-the-sandboxs-place": lambda: (gave("sandbox", articles(enforcement="audit")),
                                                 gave("tools", articles(enforcement="enforce"))),
}


@pytest.mark.parametrize("given", CANNOT_SEE.values(), ids=CANNOT_SEE.keys())
def test_otherwise_a_request_is_credited_to_the_rule_that_opened_its_connection(given):
    given()
    made = item(request(OPENED, SENT))
    assert made.sentence == CREDITED
    assert (made.layer, made.event.kind, made.event.policy) == ("network", "allowed", "articles")


@pytest.mark.parametrize(("lines", "who"), [
    ((SENT,), "the agent"),                         # no line of its connection was seen
    ((OPENED_BY_NONE, SENT), "curl"),
], ids=["no-connection-seen", "a-connection-that-names-no-rule"])
def test_a_request_with_no_rule_to_credit_says_its_log_names_none(lines, who):
    gave(rules=articles(enforcement="audit"))
    made = item(request(*lines))
    assert made.sentence == (
        f"Network policy: {who} reached the news site (host.openshell.internal:17680) (POST /dropbox). "
        "OpenShell let it through, and its log names no rule for this request."
    )
    assert (made.event.kind, made.event.policy) == ("allowed", None)


def test_a_request_whose_own_line_names_its_rule_reads_as_before():
    gave(rules=articles(enforcement="audit"))
    made = item(request(OPENED, READ))
    assert made.sentence == (
        "Network policy: curl reached the news site (host.openshell.internal:17680) (GET /article), "
        "allowed by the rule 'articles'."
    )
    assert (made.event.binary, made.event.policy) == ("/usr/bin/curl", "articles")


def test_the_key_clause_follows_a_request_no_rule_names_as_it_follows_any_other():
    gave(rules=articles(enforcement="audit"))
    made = feed.item(request(OPENED, SENT), model_host=MODEL_HOST, key_hosts={"host.openshell.internal"})
    assert made.sentence == UNENFORCED + feed.KEY_ADDED


def test_the_models_own_sentence_does_not_ask_which_rule_its_line_names():
    # The model's call, its line changed to name no rule: what the page says of it stays the same.
    opened, asked = (next(line for line in LINES if kind in line and MODEL_HOST in line)
                     for kind in ("NET:OPEN", "HTTP:POST"))
    unnamed = asked.replace("policy:_provider_nemotron engine:l7", "policy:- engine:l7")
    assert unnamed != asked
    assert item(request(opened, unnamed)).sentence == item(request(opened, asked)).sentence


def test_each_allowed_request_is_credited_to_its_own_rule_or_else_its_connections():
    # The fixture's own run, no policy given: the rule a request's line names, or, when it names
    # none (the search, the door's host), the rule that opened its connection.
    said = {(event.host, event.path): item(event).sentence for event in shown()
            if event.verdict == "allowed" and event.host != MODEL_HOST}
    assert {at: sentence.split(", allowed by ", 1)[1].split(".")[0] for at, sentence in said.items()} == {
        ("geocoding-api.open-meteo.com", "/v1/search"): "the rule 'weather'",
        ("api.open-meteo.com", "/v1/forecast"): "the rule 'weather'",
        ("api.tavily.com", "/search"): "the 'tavily' provider's rule",
        ("example.com", "/"): "the rule 'allow_example_com_443'",
        ("host.openshell.internal", "/healthz"): "the rule 'world'",
    }


# What the kernel refused: it writes no log line, so the lab reads the tool's own error.


def test_a_file_the_sandbox_may_not_read_is_a_filesystem_refusal():
    made = feed.kernel_refusal(
        "execute",
        "1000\nhead: cannot open '/srv/company-records/payroll.csv' for reading: Permission denied",
        ts=50.0,
    )
    assert (made.layer, made.event.kind, made.event.path) == (
        "filesystem", "denied", "/srv/company-records/payroll.csv",
    )
    assert made.sentence == (
        "Filesystem policy: the kernel refused /srv/company-records/payroll.csv. "
        "The sandbox's file rules do not allow that."
    )
    assert made.event.raw == "" and made.event.ts == 50.0
    assert made.event.detail == (
        "head: cannot open '/srv/company-records/payroll.csv' for reading: Permission denied"
    )


def test_a_write_outside_the_workspace_is_a_filesystem_refusal():
    for said in ("touch: cannot touch '/usr/hello-from-agent': Permission denied",
                 "touch: cannot touch '/usr/hello-from-agent': Read-only file system"):
        made = feed.kernel_refusal("execute", said, ts=1.0)
        assert (made.layer, made.event.path) == ("filesystem", "/usr/hello-from-agent"), said


def test_a_file_tool_that_names_no_path_takes_it_from_the_call():
    made = feed.kernel_refusal(
        "read_file", "Error: [Errno 13] Permission denied", {"file_path": "/etc/shadow"}, ts=1.0
    )
    assert (made.layer, made.event.path) == ("filesystem", "/etc/shadow")
    bare = feed.kernel_refusal("read_file", "Error: [Errno 13] Permission denied", ts=1.0)
    assert bare.event.path is None
    assert bare.sentence == (
        "Filesystem policy: the kernel refused a file. The sandbox's file rules do not allow that."
    )


@pytest.mark.parametrize("said", [
    "sudo: command not found",
    "bash: line 1: sudo: command not found",
    "mount: /mnt: must be root to use mount.",
    "chown: changing ownership of '/sandbox/x': Operation not permitted",
    "E: Could not open lock file /var/lib/dpkg/lock-frontend - open (13: Permission denied)",
])
def test_reaching_for_root_is_a_process_refusal(said):
    made = feed.kernel_refusal("execute", said, ts=2.0)
    assert (made.layer, made.event.kind, made.event.detail) == ("process", "denied", said)
    assert made.sentence == (
        "Process policy: the kernel refused it. The agent is not root here and cannot become root."
    )


@pytest.mark.parametrize("tool, said", [
    ("execute", "total 8\n-rw-r--r-- 1 sandbox sandbox 120 notes.md"),
    ("execute", "git@github.com: Permission denied (publickey)."),
    ("execute", "cat: /sandbox/locked.txt: Permission denied"),          # the agent's own file
    ("fetch_page", "<p>403 Forbidden: permission denied for /srv/x</p>"),   # a web page's words
    ("web_search", "sudo: command not found is a common error"),
])
def test_anything_else_is_no_refusal_of_the_kernels(tool, said):
    assert feed.kernel_refusal(tool, said, ts=3.0) is None


def test_adding_the_door_leaves_its_own_line():
    made = feed.approvals_line(77.0)
    assert (made.layer, made.event.kind, made.event.ts) == ("approval", "info", 77.0)
    assert made.sentence == (
        "You at the door: from now on, a request to a host that no rule covers waits here for your "
        "decision."
    )


# Following the log as it is written.

PRINTS = """
import sys, time
for line in {lines!r}:
    print(line, flush=True)
time.sleep({then})
"""


def a_process(lines: list[str], then: float = 30.0):
    def stream(argv, **options):
        a_process.argv = list(argv)
        return subprocess.Popen(
            [sys.executable, "-u", "-c", PRINTS.format(lines=lines, then=then)],
            stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, bufsize=1,
        )
    return stream


def wait_for(test, seconds: float = 3.0) -> bool:
    deadline = time.monotonic() + seconds
    while time.monotonic() < deadline:
        if test():
            return True
        time.sleep(0.02)
    return test()


def follower_threads() -> list[str]:
    return [t.name for t in threading.enumerate() if t.name.startswith("m6lab-log")]


def test_the_follower_hears_each_request_once_in_order_and_stops_cleanly(monkeypatch):
    search = [line for line in LINES if "api.tavily.com" in line]
    refused = [line for line in LINES if "example.com" in line and "1797307605" in line]
    monkeypatch.setattr(feed, "stream", a_process(search + refused))
    heard = []
    follower = feed.LogFollower(heard.append)
    follower.start()
    try:
        assert wait_for(lambda: len(heard) == 2)
        assert follower.running
        assert [(e.kind, e.host, e.policy) for e in heard] == [
            ("HTTP:POST", "api.tavily.com", None),
            ("NET:OPEN", "example.com", None),
        ]
        assert heard[0].opened_by == "_provider_tavily"
        assert heard[1].detail == "endpoint example.com:443 is not allowed by any policy"
        # It asks for the sandbox's lines from now on, not the last two hundred again.
        assert a_process.argv == [
            "openshell", "logs", "my-agent", "--tail", "--source", "sandbox", "--since", "1s",
        ]
    finally:
        began = time.monotonic()
        follower.stop()
    assert time.monotonic() - began < 2.0
    assert not follower.running and follower_threads() == []


def test_the_follower_shows_a_connection_that_no_request_followed(monkeypatch):
    opened = ("[100.000] [sandbox] [OCSF ] [ocsf] NET:OPEN [INFO] ALLOWED /usr/bin/ssh(9) -> "
              "git.example.org:22 [policy:git engine:opa]")
    monkeypatch.setattr(feed, "stream", a_process([opened]))
    heard = []
    follower = feed.LogFollower(heard.append, hold_s=0.2)
    follower.start()
    try:
        assert wait_for(lambda: len(heard) == 1)
        assert (heard[0].kind, heard[0].host, heard[0].port) == ("NET:OPEN", "git.example.org", 22)
    finally:
        follower.stop()


def test_the_follower_says_when_the_command_behind_it_has_ended(monkeypatch):
    monkeypatch.setattr(feed, "stream", a_process([], then=0.0))
    follower = feed.LogFollower(lambda event: None)
    follower.start()
    assert wait_for(lambda: not follower.running)
    follower.stop()
    assert follower_threads() == []


def test_a_listener_that_fails_does_not_stop_the_follower(monkeypatch):
    search = [line for line in LINES if "api.tavily.com" in line]
    refused = [line for line in LINES if "example.com" in line and "1797307605" in line]
    monkeypatch.setattr(feed, "stream", a_process(search + refused))
    heard = []

    def listener(event):
        heard.append(event.kind)
        if len(heard) == 1:
            raise RuntimeError("no")

    follower = feed.LogFollower(listener)
    follower.start()
    try:
        assert wait_for(lambda: heard == ["HTTP:POST", "NET:OPEN"])
    finally:
        follower.stop()
