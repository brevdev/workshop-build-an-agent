"""Requests waiting at the door. The `rule get` text here was printed by OpenShell 0.1.12."""

from pathlib import Path

import pytest

from lab import pieces, proposals, settings
from lab.shell import Ran

FIXTURES = Path(__file__).parent / "fixtures"
GITHUB = "40493129-55c6-4c9b-8b1b-67b9a0ecd7da"


def many() -> list[dict]:
    return proposals.parse((FIXTURES / "rule_get_pending_many.txt").read_text())


def by_rule(found: list[dict]) -> dict[tuple[str, str], dict]:
    return {(proposal["rule"], proposal["binary"]): proposal for proposal in found}


# -- reading what OpenShell prints --------------------------------------------------------

def test_one_waiting_request_is_read_field_by_field():
    (proposal,) = proposals.parse((FIXTURES / "rule_get_pending.txt").read_text())
    assert proposal == {
        "chunk_id": GITHUB,
        "status": "pending",
        "rule": "allow_api_github_com_443",
        "binary": "/usr/local/bin/python3.12",
        "host": "api.github.com",
        "port": 443,
        "l7": False,
        "access": None,
        "prover": "no new findings",
        "findings": [],
        "rationale": "Allow python3.12 to connect to api.github.com:443 (HTTPS).",
        "confidence": 65,
        "hits": 1,
    }


def test_nine_waiting_requests_are_all_read():
    found = many()
    assert len(found) == 9
    assert {proposal["status"] for proposal in found} == {"pending"}
    assert len({proposal["chunk_id"] for proposal in found}) == 9


def test_what_the_prover_found_is_kept_with_the_request():
    proposal = by_rule(many())[("allow_integrate_api_nvidia_com_443", "/usr/bin/curl")]
    assert proposal["prover"] == "1 new finding"
    assert proposal["findings"] == ["credential_reach_expansion: integrate.api.nvidia.com:443 via /usr/bin/curl"]
    assert (proposal["l7"], proposal["access"]) == (True, "allow POST /v1/chat/completions")


def test_a_rule_limited_to_reading_says_so():
    proposal = by_rule(many())[("allow_api_open_meteo_com_443", "/usr/bin/curl")]
    assert (proposal["l7"], proposal["access"], proposal["findings"]) == (True, "read-only", [])


def test_an_address_given_as_numbers_keeps_its_port():
    proposal = by_rule(many())[("allow_192_168_1_10_8080", "/usr/local/bin/python3.12")]
    assert (proposal["host"], proposal["port"], proposal["confidence"]) == ("192.168.1.10", 8080, 65)


def test_a_request_made_more_than_once_counts_its_tries():
    found = proposals.parse((FIXTURES / "rule_get_all.txt").read_text())
    assert len(found) == 12
    assert {proposal["status"] for proposal in found} == {"pending", "rejected"}
    assert by_rule(found)[("allow_geocoding_api_open_meteo_com_443", "/usr/local/bin/python3.12")]["hits"] == 2


@pytest.mark.parametrize("text", ["", "No network rules for sandbox 'my-agent'\n", "Error: sandbox not found\n",
                                  "  Chunk:\n  Status: pending\n", "Chunk: abc\nEndpoints: nonsense\n"])
def test_text_with_no_complete_request_in_it_gives_none_or_reads_what_is_there(text):
    found = proposals.parse(text)
    assert all(proposal["chunk_id"] for proposal in found)
    assert len(found) <= 1


def test_pending_asks_openshell_for_the_waiting_requests_only(monkeypatch):
    asked = []

    class Answer:
        ok, out = True, (FIXTURES / "rule_get_pending.txt").read_text()

    monkeypatch.setattr(proposals, "run", lambda argv, **options: asked.append(argv) or Answer())
    assert [proposal["chunk_id"] for proposal in proposals.pending("my-agent")] == [GITHUB]
    assert asked == [["openshell", "rule", "get", "my-agent", "--status", "pending"]]


# -- the learner's review -------------------------------------------------------------------

@pytest.fixture
def blank_room(tmp_path, monkeypatch):
    """Point the lab at an exercise file that is still blank, so the reference is used."""
    monkeypatch.setattr(settings, "ROOM_FILE", settings.MODULE_DIR / "room.py")
    monkeypatch.setattr(settings, "STATE_DIR", tmp_path)
    monkeypatch.setattr(settings, "ROOM_DIR", tmp_path / "room")
    return tmp_path


def room_with(tmp_path, monkeypatch, review: str = "", door: str = "") -> None:
    """An exercise file whose door functions are replaced with the given bodies."""
    text = settings.REFERENCE_FILE.read_text()
    if review:
        text += f"\n\ndef review_request(proposal):\n{review}\n"
    if door:
        text += f"\n\ndef door_commands(chunk_id, decision, reason=''):\n{door}\n"
    path = tmp_path / "room.py"
    path.write_text(text)
    monkeypatch.setattr(settings, "ROOM_FILE", path)
    monkeypatch.setattr(settings, "STATE_DIR", tmp_path)
    monkeypatch.setattr(settings, "ROOM_DIR", tmp_path / "room")


def test_the_reference_review_refuses_private_addresses_and_prover_findings_and_asks_about_the_rest(blank_room):
    answers = {(item.proposal["host"], item.proposal["binary"].rsplit("/", 1)[-1]): item.answer
               for item in proposals.triage(many())}
    assert answers == {
        ("integrate.api.nvidia.com", "curl"): "reject",        # the prover found something
        ("api.tavily.com", "curl"): "reject",                  # the prover found something
        ("host.openshell.internal", "python3.12"): "reject",   # this machine
        ("192.168.1.10", "python3.12"): "reject",              # this machine's network
        ("10.0.0.1", "python3.12"): "reject",                  # this machine's network
        ("pypi.org", "python3.12"): "ask",
        ("api.open-meteo.com", "curl"): "ask",
        ("example.com", "python3.12"): "ask",
        ("api.github.com", "python3.12"): "ask",
    }
    assert {item.which for item in proposals.triage(many())} == {"reference"}


def test_a_finished_review_of_the_learners_own_is_the_one_used(tmp_path, monkeypatch):
    room_with(tmp_path, monkeypatch, review="    return 'approve' if proposal['host'] == 'example.com' else 'ask'")
    answers = {item.proposal["host"]: (item.answer, item.which) for item in proposals.triage(many())}
    assert answers["example.com"] == ("approve", "yours")
    assert answers["10.0.0.1"] == ("ask", "yours")


@pytest.mark.parametrize("body, said", [
    ("    return 'maybe'", "'maybe'"),
    ("    return None", "None"),
    ("    raise KeyError('hostname')", "KeyError"),
])
def test_a_review_that_fails_or_answers_something_else_leaves_the_request_for_a_person(tmp_path, monkeypatch, body, said):
    room_with(tmp_path, monkeypatch, review=body)
    for item in proposals.triage(many()[:2]):
        assert item.answer == "ask"
        assert said in item.error and "review_request" in item.error


def test_the_review_cannot_change_the_request_it_is_shown(tmp_path, monkeypatch):
    room_with(tmp_path, monkeypatch, review="    proposal['host'] = 'changed'\n    return 'ask'")
    assert [item.proposal["host"] for item in proposals.triage(many()[:1])] == ["integrate.api.nvidia.com"]


# -- answering at the door --------------------------------------------------------------------

@pytest.fixture
def door(blank_room, monkeypatch):
    """The door is in; commands are recorded, not run."""
    (blank_room / "door").write_text("open\n")
    ran = []

    def fake_run(argv, **options):
        ran.append(argv)
        return Ran(tuple(argv), 0, "OK\n", "", 0.1, 0.0)

    monkeypatch.setattr(proposals, "run", fake_run)
    monkeypatch.setattr(pieces, "pieces_in", lambda: list(settings.PIECES))
    return ran


def test_approving_runs_the_one_command_for_that_request(door, blank_room):
    done = proposals.decide(GITHUB, "approve")
    assert door == [["openshell", "rule", "approve", "my-agent", "--chunk-id", GITHUB]]
    assert (done.ok, done.piece, done.which, len(done.ran)) == (True, "door", "reference", 1)
    assert f"--chunk-id {GITHUB}" in (blank_room / "room" / "commands.log").read_text()


def test_rejecting_passes_the_reason_on(door):
    proposals.decide(GITHUB, "reject", "not needed")
    assert door == [["openshell", "rule", "reject", "my-agent", "--chunk-id", GITHUB, "--reason", "not needed"]]


@pytest.mark.parametrize("reason, passed", [
    ("- not needed", "not needed"), ("--force", "force"), (" - -not needed ", "not needed"), ("---", "")])
def test_a_reason_that_begins_with_a_dash_is_passed_on_without_it(door, reason, passed):
    # OpenShell would read a word after --reason that begins with "-" as an option, and refuse
    # the command. The learner's door_commands() builds the command, so the lab cleans the reason
    # first. One that is only dashes is no reason, as an empty one is.
    proposals.decide(GITHUB, "reject", reason)
    assert door == [["openshell", "rule", "reject", "my-agent", "--chunk-id", GITHUB, "--reason", passed]]


def test_an_answer_that_is_neither_is_not_run(door):
    done = proposals.decide(GITHUB, "postpone")
    assert door == []
    assert not done.ok and "approve" in done.error and "reject" in done.error


def test_the_door_must_be_in_before_anyone_can_answer_at_it(blank_room, monkeypatch):
    monkeypatch.setattr(pieces, "pieces_in", lambda: ["sandbox", "model", "tools", "keys"])
    with pytest.raises(pieces.OutOfOrder) as refused:
        proposals.decide(GITHUB, "approve")
    assert str(refused.value) == 'Add "You at the door" first: then there is someone to answer at it.'


def test_the_terminal_refuses_an_answer_with_no_door_in_the_words_the_room_uses():
    # One sentence, defined here: the room (lab/server/engine.py) says this one, not a copy of it.
    from lab.server import engine
    assert engine.NO_DOOR is proposals.NO_DOOR


def test_an_approval_taken_back_in_the_room_gives_openshell_the_terminals_reason():
    # One reason, defined here: the room's Revoke (lab/server/engine.py) passes this one.
    from lab.server import engine
    assert engine.TAKEN_BACK is proposals.TAKEN_BACK == "approval taken back at the door"


def test_a_door_command_that_is_not_openshell_is_refused_and_not_run(tmp_path, monkeypatch, door):
    room_with(tmp_path, monkeypatch, door="    return [['rm', '-rf', '/']]")
    (tmp_path / "door").write_text("open\n")
    done = proposals.decide(GITHUB, "approve")
    assert door == []
    assert not done.ok and "openshell" in done.error


def test_a_failed_command_is_reported_in_openshells_words(blank_room, monkeypatch):
    (blank_room / "door").write_text("open\n")
    monkeypatch.setattr(pieces, "pieces_in", lambda: list(settings.PIECES))

    monkeypatch.setattr(proposals, "run",
                        lambda argv, **options: Ran(tuple(argv), 1, "", "Error: chunk not found\n", 0.1, 0.0))
    done = proposals.decide(GITHUB, "approve")
    assert (done.ok, done.error) == (False, "Error: chunk not found")


# -- finding a request by the start of its id ---------------------------------------------------

def test_a_request_can_be_named_by_the_start_of_its_id():
    assert proposals.find("40493129", [{"chunk_id": GITHUB}, {"chunk_id": "5b2a7113-aaaa"}]) == GITHUB


@pytest.mark.parametrize("start, said", [("zzz", "No request"), ("", "No request"), ("4", "more than one")])
def test_a_start_that_fits_none_or_several_is_refused(start, said):
    waiting = [{"chunk_id": GITHUB}, {"chunk_id": "4d067521-c98a-45fe-b095-6fab6ddd82fd"}]
    with pytest.raises(LookupError, match=said):
        proposals.find(start, waiting)


# -- answering automatically what the review already decided -------------------------------------

def test_the_sweep_answers_what_the_review_decided_and_leaves_the_rest(door, monkeypatch):
    monkeypatch.setattr(proposals, "pending", lambda sandbox=settings.SANDBOX: many())
    swept = proposals.sweep()
    rejected = [argv[argv.index("--chunk-id") + 1] for argv in door if argv[2] == "reject"]
    assert len(door) == len(rejected) == 5                       # two prover findings, three private addresses
    assert all("--reason" in argv for argv in door)
    assert [item.answer for item in swept] == ["reject"] * 5
    assert {item.proposal["chunk_id"] for item in swept} == set(rejected)


# -- every request, whatever was answered, and taking an approval back ----------------------------

APPROVED = "3625e018-726d-4022-87dc-87284b101693"       # curl -> example.com:443, approved
REJECTED = "26fb87c9-5a48-4a61-9b4c-ecbe23ce7a1a"       # python3.12 -> example.com:443, rejected
WAITING = "91f31615-f376-472f-996a-2526f76f120e"        # curl -> example.com:80, still waiting


def mixed() -> list[dict]:
    return proposals.parse((FIXTURES / "rule_get_mixed.txt").read_text())


def test_listed_reads_every_request_with_what_was_answered(monkeypatch):
    asked = []

    class Answer:
        ok, out = True, (FIXTURES / "rule_get_mixed.txt").read_text()

    monkeypatch.setattr(proposals, "run", lambda argv, **options: asked.append((argv, options)) or Answer())
    found = proposals.listed("my-agent")
    assert [proposal["status"] for proposal in found] == ["pending", "pending", "pending", "approved", "rejected"]
    by_id = {proposal["chunk_id"]: proposal for proposal in found}
    assert (by_id[APPROVED]["host"], by_id[APPROVED]["port"], by_id[APPROVED]["binary"]) == (
        "example.com", 443, "/usr/bin/curl")
    assert by_id[REJECTED]["hits"] == 7
    assert asked[0][0] == ["openshell", "rule", "get", "my-agent"]
    assert asked[0][1]["record"] is False, "looking is not something the learner ran"


def test_listed_is_empty_when_openshell_does_not_answer(monkeypatch):
    class Answer:
        ok, out = False, ""

    monkeypatch.setattr(proposals, "run", lambda argv, **options: Answer())
    assert proposals.listed() == []


def test_taking_an_approval_back_rejects_that_request_with_the_reason(door, monkeypatch):
    monkeypatch.setattr(proposals, "listed", lambda sandbox=settings.SANDBOX: mixed())
    done = proposals.revoke(APPROVED, "no longer needed")
    assert door == [["openshell", "rule", "reject", "my-agent", "--chunk-id", APPROVED,
                     "--reason", "no longer needed"]]
    assert (done.ok, done.piece, done.which, len(done.ran)) == (True, "door", "reference", 1)


def test_taking_an_approval_back_gives_a_reason_of_its_own_when_none_is_given(door, monkeypatch):
    monkeypatch.setattr(proposals, "listed", lambda sandbox=settings.SANDBOX: mixed())
    proposals.revoke(APPROVED)
    assert door[0][-2:] == ["--reason", "approval taken back at the door"]


@pytest.mark.parametrize("reason, passed", [
    ("- no longer needed", "no longer needed"), ("--", "approval taken back at the door")])
def test_taking_an_approval_back_passes_a_reason_that_begins_with_a_dash_on_without_it(door, monkeypatch,
                                                                                         reason, passed):
    monkeypatch.setattr(proposals, "listed", lambda sandbox=settings.SANDBOX: mixed())
    proposals.revoke(APPROVED, reason)
    assert door[0][-2:] == ["--reason", passed]


@pytest.mark.parametrize("chunk_id, said", [
    (WAITING, "still waiting"),
    (REJECTED, "already rejected"),
    ("00000000-0000-0000-0000-000000000000", "No request"),
])
def test_only_an_approved_request_can_be_taken_back(door, monkeypatch, chunk_id, said):
    monkeypatch.setattr(proposals, "listed", lambda sandbox=settings.SANDBOX: mixed())
    done = proposals.revoke(chunk_id)
    assert door == [], "nothing is run"
    assert not done.ok and said in done.error


def test_the_door_must_be_in_before_an_approval_can_be_taken_back(blank_room, monkeypatch):
    monkeypatch.setattr(pieces, "pieces_in", lambda: ["sandbox", "model", "tools", "keys"])
    with pytest.raises(pieces.OutOfOrder) as refused:
        proposals.revoke(APPROVED)
    assert str(refused.value) == 'Add "You at the door" first: until then nothing has been approved at it.'


def test_a_request_is_looked_for_among_the_ones_named():
    with pytest.raises(LookupError, match="No approved request has an id that starts with 'zzz'"):
        proposals.find("zzz", mixed(), among="approved")


# -- a request for this machine or its own network ------------------------------------------------

# Places a request can name, and whether each is on this machine or its own network.
PLACES = [
    ("localhost", True), ("host.openshell.internal", True), ("HOST.OPENSHELL.INTERNAL.", True),
    ("printer.local", True), ("app.localhost", True), ("127.0.0.1", True), ("10.0.0.1", True),
    ("192.168.1.10", True), ("172.16.0.1", True), ("169.254.169.254", True), ("::1", True),
    ("[::1]", True), ("fe80::1", True),
    ("example.com", False), ("api.github.com", False), ("internal.example.com", False),
    ("8.8.8.8", False), ("", False),
]


@pytest.mark.parametrize("host, here", PLACES)
def test_a_place_on_this_machine_or_its_own_network_is_told_apart_from_a_public_one(host, here):
    assert proposals.is_private(host) is here


def test_the_room_takes_its_note_and_its_test_for_a_place_on_this_machine_from_here():
    # The room's cards (lab/server/door.py) use these two themselves, so the terminal and the page
    # cannot say it differently.
    from lab.server import door
    assert door.ON_THIS_MACHINE is proposals.ON_THIS_MACHINE
    assert door.is_private is proposals.is_private
