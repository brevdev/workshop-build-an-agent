"""'The real thing behind it': the text under each piece says whose code built it, shows the
file that code wrote, and each command with what it printed."""

from pathlib import Path

from lab import settings
from lab.pieces import Added
from lab.server import behind
from lab.shell import Ran

YAML = "# Written by the lab from model_profile(): your code in room.py.\nid: nemotron\n"


def ran(*argv: str, code: int = 0, out: str = "", err: str = "") -> Ran:
    return Ran(tuple(argv), code, out, err, 0.4, 1797300000.0)


def added(piece: str = "model", which: str = "yours", ok: bool = True, **more) -> Added:
    return Added(piece, which, ok, artifact=settings.ROOM_DIR / "2-model-profile.yaml", yaml=YAML, **more)


def test_before_anything_is_added_each_piece_names_its_exercise():
    assert behind.starting() == {
        "sandbox": "# Not added yet. Exercise 1 of room.py builds this.",
        "inference": "# Not added yet. Exercise 2 of room.py builds this.",
        "network": "# Not added yet. Exercise 3 of room.py builds this.",
        "provider": "# Not added yet. Exercise 4 of room.py builds this.",
        "approver": "# Not added yet. Exercise 5 of room.py builds this.",
    }


def test_a_piece_the_learners_code_built_shows_the_file_and_each_command_with_its_output():
    text = behind.after(added(ran=[
        ran("openshell", "profile", "import", "room/2-model-profile.yaml", out="Imported profile nemotron\n"),
        ran("openshell", "provider", "create", "--name", "nemotron", out="Created\nprovider nemotron\n"),
    ]))
    assert text == (
        "# YOUR code (room.py, Exercise 2) built this piece.\n"
        "\n"
        "# room/2-model-profile.yaml\n"
        "# Written by the lab from model_profile(): your code in room.py.\n"
        "id: nemotron\n"
        "\n"
        "$ openshell profile import room/2-model-profile.yaml\n"
        "    Imported profile nemotron\n"
        "$ openshell provider create --name nemotron\n"
        "    Created\n"
        "    provider nemotron"
    )


def test_a_piece_the_reference_built_names_the_lines_that_are_still_blank():
    text = behind.after(added(which="reference", unfilled=[117, 123]))
    assert text.startswith(
        "# The reference (room.answers.py) built this piece: room.py still has blanks on lines 117, 123.\n")
    one = behind.after(added(which="reference", unfilled=[117]))
    assert "room.py still has a blank on line 117." in one.splitlines()[0]


def test_a_file_that_could_not_be_used_is_said_under_whose_code_it_was():
    text = behind.after(added(which="reference", note="room.py has a mistake on line 12: invalid syntax"))
    assert text.splitlines()[:2] == [
        "# The reference (room.answers.py) built this piece: Exercise 2 of room.py was not finished.",
        "# room.py has a mistake on line 12: invalid syntax",
    ]


def test_a_piece_that_failed_shows_the_command_that_failed_and_why():
    text = behind.after(added(ok=False, error="provider 'nemotron' already exists", ran=[
        ran("openshell", "provider", "create", "--name", "nemotron", code=1,
            err="Error: provider 'nemotron' already exists\n")]))
    assert text.startswith("# YOUR code (room.py, Exercise 2) was tried for this piece.\n")
    assert ("$ openshell provider create --name nemotron\n"
            "    Error: provider 'nemotron' already exists\n"
            "    [exit 1]") in text
    assert text.endswith("# Not added. provider 'nemotron' already exists")


def test_a_piece_left_as_it_is_says_that_nothing_ran():
    text = behind.after(added(already=True))
    assert text.endswith("# Nothing ran this time: the piece was in already, and room.py returns the same thing.")
    assert "id: nemotron" in text


def test_a_piece_that_took_anothers_place_says_so():
    text = behind.after(added(replaced=True, ran=[ran("openshell", "provider", "update", "nemotron")]))
    assert text.endswith("# This took the place of what was in before.")


def test_a_piece_of_unknown_origin_is_claimed_for_nobody():
    text = behind.after(added(which="unknown", already=True))
    assert text.startswith("# This piece is in. The lab has no note of whose code built it.")


def test_the_door_shows_whose_code_answers_and_the_answers_it_gave():
    text = behind.the_door("yours", [], None, [
        ran("openshell", "rule", "approve", "my-agent", "--chunk-id", "3625e018",
            out="OK Chunk approved. Policy version: 9, hash: 3bfd4756193a\n")])
    assert text == (
        "# YOUR code (room.py, Exercise 5) answers at the door.\n"
        "# review_request() sees each request first: it may refuse it, approve it, or leave it to you.\n"
        "# door_commands() turns an answer into the command OpenShell runs.\n"
        "\n"
        "$ openshell rule approve my-agent --chunk-id 3625e018\n"
        "    OK Chunk approved. Policy version: 9, hash: 3bfd4756193a"
    )
    waiting = behind.the_door("reference", [281, 287], None, [])
    assert waiting.startswith(
        "# The reference (room.answers.py) answers at the door: room.py still has blanks on lines 281, 287.\n")
    assert waiting.endswith("# No answer has been given at the door yet.")


def test_a_key_never_shows_behind_a_piece(monkeypatch):
    from lab import shell

    secret = "nvapi-0123456789abcdefSECRET"
    monkeypatch.setattr(shell, "_secrets", {*shell._secrets, secret})
    text = behind.after(added(ok=False, error=f"refused {secret}", ran=[
        Ran(("openshell", "provider", "create", "--credential", secret), 1, f"got {secret}\n", "", 0.1, 0.0)]))
    assert secret not in text and shell.MASK in text
    assert Path(settings.ROOM_DIR).name == "room"
