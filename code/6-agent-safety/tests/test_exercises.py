"""Loading the learner's file: finished exercises run as written, unfinished ones fall back."""

import shutil
from pathlib import Path

import pytest

from lab import exercises, settings

MODULE_DIR = Path(__file__).resolve().parents[1]
REFERENCE = (MODULE_DIR / "room.answers.py").read_text()


@pytest.fixture
def room(tmp_path, monkeypatch):
    """A throwaway copy of the learner's file, starting out complete."""
    path = tmp_path / "room.py"
    path.write_text(REFERENCE)
    monkeypatch.setattr(settings, "ROOM_FILE", path)
    return path


def blank(path: Path, old: str, new: str) -> None:
    text = path.read_text()
    assert text.count(old) == 1, f"{old!r} appears {text.count(old)} times"
    path.write_text(text.replace(old, new))


def test_a_finished_file_is_used_for_every_piece(room):
    for piece in settings.PIECES:
        source = exercises.load(piece)
        assert (source.which, source.unfilled, source.error) == ("yours", [], None)
        assert source.module.__file__ == str(room)


def test_only_the_unfinished_exercise_falls_back_to_the_reference(room):
    blank(room, '"--credential", "NVIDIA_API_KEY"', '"--credential", ...')
    assert exercises.load("sandbox").which == "yours"
    model = exercises.load("model")
    assert model.which == "reference"
    assert len(model.unfilled) == 1 and "..." in room.read_text().splitlines()[model.unfilled[0] - 1]
    assert model.module.model_commands("f")[1][-1] == "NVIDIA_API_KEY"
    assert exercises.load("tools").which == "yours"


def test_a_piece_that_builds_on_an_unfinished_one_falls_back_too(room):
    blank(room, '"run_as_user": "sandbox"', '"run_as_user": ...')
    assert exercises.load("sandbox").which == "reference"
    tools = exercises.load("tools")          # tools_policy() starts from sandbox_policy()
    assert tools.which == "reference" and tools.unfilled
    assert exercises.load("keys").which == "yours"


def test_a_file_that_does_not_parse_falls_back_everywhere_and_says_why(room):
    room.write_text(REFERENCE + "\ndef broken(:\n")
    for piece in settings.PIECES:
        source = exercises.load(piece)
        assert source.which == "reference"
        assert "line" in source.error


def test_a_file_that_fails_when_run_falls_back_and_says_why(room):
    room.write_text(REFERENCE + "\nundefined_name\n")
    source = exercises.load("sandbox")
    assert source.which == "reference"
    assert "undefined_name" in source.error


def test_a_missing_file_falls_back_and_says_so(room):
    room.unlink()
    source = exercises.load("sandbox")
    assert source.which == "reference" and "room.py" in source.error


def test_the_file_is_read_again_on_every_load(room):
    assert exercises.load("sandbox").module.SANDBOX == "my-agent"
    blank(room, 'SANDBOX = "my-agent"', 'SANDBOX = "renamed"')
    assert exercises.load("sandbox").module.SANDBOX == "renamed"


def test_blanks_are_reported_by_exercise_number(room):
    blank(room, '"--credential", "TAVILY_API_KEY"', '"--credential", ...')
    found = exercises.blanks_by_exercise(room)
    assert sorted(found) == [1, 2, 3, 4, 5]
    assert [len(found[number]) for number in (1, 2, 3, 4, 5)] == [0, 0, 0, 1, 0]


def test_the_shipped_learner_file_falls_back_for_every_piece(monkeypatch):
    monkeypatch.setattr(settings, "ROOM_FILE", MODULE_DIR / "room.py")
    assert [exercises.load(piece).which for piece in settings.PIECES] == ["reference"] * 5


def test_an_unknown_piece_is_an_error(room):
    with pytest.raises(ValueError):
        exercises.load("moat")


def test_an_edit_counts_even_when_the_file_keeps_its_size_and_its_time(room):
    """Python keeps compiled copies of files it imports and trusts one whose source has the
    same size and the same modification time. A learner who swaps one word for another of the
    same length, straight after an Add, must still get what is in the file now."""
    import os

    first = exercises.load("sandbox").module.sandbox_policy()["process"]["run_as_user"]
    stamp = os.stat(room)
    blank(room, '"run_as_user": "sandbox"', '"run_as_user": "agentx1"')        # same length
    os.utime(room, ns=(stamp.st_atime_ns, stamp.st_mtime_ns))
    assert os.stat(room).st_size == stamp.st_size
    second = exercises.load("sandbox").module.sandbox_policy()["process"]["run_as_user"]
    assert (first, second) == ("sandbox", "agentx1")


def test_loading_the_exercises_leaves_no_compiled_copies_behind(room):
    for piece in settings.PIECES:
        exercises.load(piece)
    assert not (room.parent / "__pycache__").exists()



def test_a_file_that_calls_exit_falls_back_and_says_why(room):
    # sys.exit() is not an ordinary error: left alone it would end whatever loaded the file,
    # which for the lab's page is the server behind it.
    room.write_text(REFERENCE + "\nimport sys\nsys.exit(3)\n")
    source = exercises.load("sandbox")
    assert source.which == "reference"
    assert source.error == "room.py stopped with SystemExit: 3"
