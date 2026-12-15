"""What `python -m lab add` says after a piece is added, replaced, or left as it is."""

import pytest

from lab import __main__ as cli
from lab import pieces


def report(added, capsys):
    code = cli._report(added)
    printed = capsys.readouterr()
    return code, printed.out, printed.err


def test_a_new_piece_is_reported_as_added_with_whose_code(capsys):
    code, out, _ = report(pieces.Added("sandbox", "yours", ok=True), capsys)
    assert code == 0 and "Added: the sandbox (YOUR code)." in out


def test_a_replaced_piece_is_reported_as_replaced(capsys):
    code, out, _ = report(pieces.Added("tools", "yours", ok=True, replaced=True), capsys)
    assert code == 0 and "Replaced: the tool rules (YOUR code)." in out


def test_a_piece_left_as_it_is_says_whose_code_is_in_not_whose_the_file_would_give(capsys):
    added = pieces.Added("model", "yours", ok=True, already=True, unfilled=[130])
    code, out, _ = report(added, capsys)
    assert code == 0 and "Already in: model access (YOUR code)." in out
    assert "130" in out, "the blank is still pointed out"
    assert "reference was used" not in out, "nothing was used: nothing ran"


def test_a_piece_the_lab_has_no_note_of_is_claimed_for_nobody(capsys):
    code, out, _ = report(pieces.Added("sandbox", "unknown", ok=True, already=True), capsys)
    assert code == 0 and "Already in: the sandbox." in out
    assert "YOUR code" not in out and "reference" not in out


def test_a_piece_that_failed_names_whose_code_was_tried(capsys):
    added = pieces.Added("model", "yours", ok=False, error="provider 'nemotron' already exists")
    code, _, err = report(added, capsys)
    assert code == 1 and "Not added: model access (YOUR code). provider 'nemotron' already exists" in err


def test_a_conversation_the_agent_no_longer_has_is_said_on_the_command_line(capsys):
    cli._print_event({"kind": "forgot", "message": "The agent was started again since this conversation began."})
    assert "started again" in capsys.readouterr().out


# -- answers at the door ----------------------------------------------------------------------

from argparse import Namespace  # noqa: E402

from lab import proposals  # noqa: E402

APPROVED = "3625e018-726d-4022-87dc-87284b101693"
REJECTED = "26fb87c9-5a48-4a61-9b4c-ecbe23ce7a1a"
LISTED = [{"chunk_id": APPROVED, "status": "approved"}, {"chunk_id": REJECTED, "status": "rejected"}]


def test_an_answer_at_the_door_names_whose_code_ran_in_one_pair_of_brackets(capsys, monkeypatch):
    monkeypatch.setattr(proposals, "pending", lambda: [{"chunk_id": REJECTED}])
    monkeypatch.setattr(proposals, "decide",
                        lambda chunk, decision, reason="": pieces.Added("door", "reference", ok=True))
    code = cli.cmd_door(Namespace(action="approve", id="26fb", reason=[]))
    out = capsys.readouterr().out
    assert code == 0 and "Approved: 26fb87c9 (the reference)." in out
    assert "( (" not in out and "))" not in out


def test_a_failed_answer_names_whose_code_was_tried_in_one_pair_of_brackets(capsys, monkeypatch):
    monkeypatch.setattr(proposals, "pending", lambda: [{"chunk_id": REJECTED}])
    monkeypatch.setattr(proposals, "decide", lambda chunk, decision, reason="": pieces.Added(
        "door", "yours", ok=False, error="chunk not found"))
    code = cli.cmd_door(Namespace(action="reject", id="26fb", reason=["no"]))
    err = capsys.readouterr().err
    assert code == 1 and "Not answered (YOUR code). chunk not found" in err


def test_door_revoke_takes_an_approval_back_by_the_start_of_its_id(capsys, monkeypatch):
    calls = []
    monkeypatch.setattr(proposals, "listed", lambda: LISTED)
    monkeypatch.setattr(proposals, "revoke", lambda chunk, reason="": calls.append((chunk, reason))
                        or pieces.Added("door", "yours", ok=True))
    code = cli.cmd_door(Namespace(action="revoke", id="3625", reason=["changed", "my", "mind"]))
    assert code == 0 and calls == [(APPROVED, "changed my mind")]
    assert "Taken back: 3625e018 (YOUR code)." in capsys.readouterr().out


def test_door_revoke_only_finds_requests_that_were_approved(capsys, monkeypatch):
    monkeypatch.setattr(proposals, "listed", lambda: LISTED)
    monkeypatch.setattr(proposals, "revoke", lambda chunk, reason="": pytest.fail("not to be run"))
    code = cli.cmd_door(Namespace(action="revoke", id="26fb", reason=[]))
    assert code == 1 and "No approved request has an id that starts with '26fb'" in capsys.readouterr().err


def test_the_command_line_knows_door_revoke(monkeypatch):
    seen = []
    monkeypatch.setattr(cli, "cmd_door", lambda args: seen.append((args.action, args.id)) or 0)
    assert cli.main(["door", "revoke", "3625"]) == 0 and seen == [("revoke", "3625")]


def _listing(monkeypatch, capsys, everything: list[dict]) -> str:
    monkeypatch.setattr(proposals, "listed", lambda: everything)
    monkeypatch.setattr(proposals, "triage", lambda waiting=None: [
        proposals.Triaged(proposal, "ask", "reference") for proposal in waiting])
    assert cli.cmd_door(Namespace(action="list", id=None, reason=[])) == 0
    return capsys.readouterr().out


def test_door_list_also_shows_what_was_approved_so_it_can_be_taken_back(capsys, monkeypatch):
    from pathlib import Path

    everything = proposals.parse((Path(__file__).parent / "fixtures" / "rule_get_mixed.txt").read_text())
    out = _listing(monkeypatch, capsys, everything)
    assert "91f31615  curl wants to reach example.com:80" in out
    assert "3625e018  curl may reach example.com:443" in out
    assert "door revoke" in out
    assert "26fb87c9" not in out, "a request that was refused is over"
    assert out.index("91f31615") < out.index("3625e018")


def test_door_list_says_so_when_nothing_waits_and_nothing_was_approved(capsys, monkeypatch):
    out = _listing(monkeypatch, capsys, [{"chunk_id": REJECTED, "status": "rejected"}])
    assert out.strip() == "Nothing is waiting at the door."
