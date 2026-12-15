"""What `python -m lab add` says after a piece is added, replaced, or left as it is."""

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
