"""Adding a piece: write the learner's YAML, run the learner's commands, stop at the first failure.

OpenShell itself is replaced here by a recorder; the real behaviour is proven by the lab's
self-test against a real gateway.
"""

from pathlib import Path

import pytest
import yaml

from lab import pieces, settings
from lab.shell import Ran

MODULE_DIR = Path(__file__).resolve().parents[1]
REFERENCE = (MODULE_DIR / "room.answers.py").read_text()


class FakeOpenShell:
    def __init__(self):
        self.present: list[str] = []
        self.calls: list[list[str]] = []
        self.fail_on: str | None = None

    def run(self, argv, **kwargs):
        argv = [str(part) for part in argv]
        self.calls.append(argv)
        failed = self.fail_on is not None and self.fail_on in " ".join(argv)
        return Ran(tuple(argv), 1 if failed else 0, "" if failed else "done\n",
                   "Error: provider already exists\n" if failed else "", 0.1, 0.0)


@pytest.fixture
def lab(tmp_path, monkeypatch):
    room_file = tmp_path / "room.py"
    room_file.write_text(REFERENCE)
    monkeypatch.setattr(settings, "ROOM_FILE", room_file)
    monkeypatch.setattr(settings, "ROOM_DIR", tmp_path / "room")
    monkeypatch.setattr(settings, "STATE_DIR", tmp_path / "state")
    fake = FakeOpenShell()
    monkeypatch.setattr(pieces, "run", fake.run)
    monkeypatch.setattr(pieces, "pieces_in", lambda: list(fake.present))
    monkeypatch.setattr(pieces, "sandbox_id", lambda: "sandbox-1")
    monkeypatch.setattr(pieces, "_take_out", lambda piece, profile=None: None)
    monkeypatch.setattr(pieces, "_settle", lambda piece, on_step=None: None)
    monkeypatch.setattr(pieces, "_agent_image", lambda: "m6lab-agent:test")
    fake.room_file = room_file
    fake.room_dir = tmp_path / "room"
    return fake


def edit(path: Path, old: str, new: str) -> None:
    text = path.read_text()
    assert text.count(old) == 1
    path.write_text(text.replace(old, new))


def test_the_sandbox_piece_writes_the_policy_and_runs_the_learners_command(lab):
    added = pieces.add("sandbox")
    assert (added.ok, added.which, added.error) == (True, "yours", None)
    written = yaml.safe_load((lab.room_dir / "1-sandbox-policy.yaml").read_text())
    assert written["process"]["run_as_user"] == "sandbox" and written["network_policies"] == {}
    assert added.artifact == lab.room_dir / "1-sandbox-policy.yaml"
    assert yaml.safe_load(added.yaml) == written
    assert lab.calls == [[
        "openshell", "sandbox", "create", "--name", "my-agent", "--from", "m6lab-agent:test",
        "--policy", "room/1-sandbox-policy.yaml", "--no-auto-providers", "--detach",
        "--", "sleep", "infinity"]]
    assert [ran.argv for ran in added.ran] == [tuple(lab.calls[0])]


def test_commands_run_in_order_and_stop_at_the_first_failure(lab):
    lab.present = ["sandbox"]
    lab.fail_on = "provider create"
    seen = []
    added = pieces.add("model", on_command=seen.append)
    assert [call[1:3] for call in lab.calls] == [["profile", "import"], ["provider", "create"]]
    assert added.ok is False
    assert "provider already exists" in added.error
    assert len(added.ran) == 2 and seen == added.ran


def test_a_piece_cannot_be_added_before_the_one_it_builds_on(lab):
    with pytest.raises(pieces.OutOfOrder, match="Sandbox"):
        pieces.add("model")
    lab.present = ["sandbox"]
    with pytest.raises(pieces.OutOfOrder, match="Model access"):
        pieces.add("tools")
    assert lab.calls == []


@pytest.mark.parametrize("present, piece, said", [
    ([], "model", 'Add "Sandbox" first, then "Model access".'),
    (["sandbox"], "tools", 'Add "Model access" first, then "Tool rules".'),
    (["sandbox", "model"], "keys", 'Add "Tool rules" first, then "Keys stay outside".'),
    (["sandbox", "model", "tools"], "door", 'Add "Keys stay outside" first, then "You at the door".'),
])
def test_a_piece_out_of_order_names_both_pieces_by_their_names(lab, present, piece, said):
    lab.present = present
    with pytest.raises(pieces.OutOfOrder) as refused:
        pieces.add(piece)
    assert str(refused.value) == said == pieces.out_of_order(settings.PIECES[settings.PIECES.index(piece) - 1],
                                                            piece)


@pytest.mark.parametrize("piece, said", [
    ("sandbox", '"Sandbox"'), ("model", '"Model access"'), ("tools", '"Tool rules"'),
    ("keys", '"Keys stay outside"'), ("door", '"You at the door"'),
])
def test_a_name_inside_a_sentence_is_in_double_quotes(piece, said):
    # "Keys stay outside" and "You at the door" are words of their own: in quotes they read as names.
    assert pieces.named(piece) == said


def test_adding_a_piece_that_is_already_in_runs_nothing(lab):
    lab.present = ["sandbox"]
    added = pieces.add("sandbox")
    assert (added.ok, added.ran) == (True, [])
    assert lab.calls == []


def test_an_unfinished_exercise_runs_the_reference_and_says_which_lines_are_blank(lab):
    edit(lab.room_file, '"run_as_user": "sandbox"', '"run_as_user": ...')
    added = pieces.add("sandbox")
    assert (added.ok, added.which) == (True, "reference")
    assert len(added.unfilled) == 1
    assert yaml.safe_load(added.yaml)["process"]["run_as_user"] == "sandbox"


def test_a_policy_that_is_not_plain_data_is_reported_and_nothing_runs(lab):
    edit(lab.room_file, '"network_policies": {},', '"network_policies": {1, 2},')
    added = pieces.add("sandbox")
    assert added.ok is False and lab.calls == []
    assert "sandbox_policy()" in added.error


def test_a_command_that_is_not_an_openshell_command_is_refused(lab):
    edit(lab.room_file, '"openshell", "sandbox", "create",', '"rm", "-rf", "create",')
    added = pieces.add("sandbox")
    assert added.ok is False and lab.calls == []
    assert "sandbox_commands()" in added.error and "openshell" in added.error


def test_an_exercise_that_raises_is_reported_with_its_function_and_error(lab):
    edit(lab.room_file, '    policy = sandbox_policy()\n', '    policy = sandbox_policy()["nope"]\n')
    lab.present = ["sandbox", "model"]
    added = pieces.add("tools")
    assert added.ok is False and lab.calls == []
    assert "tools_policy()" in added.error and "KeyError" in added.error


def test_the_door_piece_runs_none_of_the_learners_commands_and_is_remembered(lab, monkeypatch):
    lab.present = ["sandbox", "model", "tools", "keys"]
    added = pieces.add("door")
    assert (added.ok, added.ran, added.artifact) == (True, [], None)
    assert pieces.door_is_open()


def test_every_command_and_its_output_goes_into_the_command_log(lab):
    pieces.add("sandbox")
    log = (lab.room_dir / "commands.log").read_text()
    assert "$ openshell sandbox create --name my-agent" in log
    assert "done" in log


def test_an_unknown_piece_is_an_error(lab):
    with pytest.raises(ValueError):
        pieces.add("moat")


def test_adding_the_door_drops_the_requests_made_before_there_was_a_door(lab):
    lab.present = ["sandbox", "model", "tools", "keys"]
    added = pieces.add("door")
    assert lab.calls == [["openshell", "rule", "clear", "my-agent"]]
    assert added.ok and added.ran == []                 # housekeeping, not one of the learner's commands


def test_adding_the_door_again_leaves_waiting_requests_alone(lab):
    lab.present = ["sandbox", "model", "tools", "keys", "door"]
    pieces.add("door")
    assert lab.calls == []


# -- reading back what a piece wrote, for the lab's page ------------------------------------

@pytest.mark.parametrize("out, code, wanted", [
    ("Version:      8\nHash:         d03afeca447713609664ccbb4ab71844\nStatus:       Effective\n", 0,
     "d03afeca447713609664ccbb4ab71844"),
    ("Version:      8\n", 0, None),
    ("Hash:\n", 0, None),
    ("", 1, None),
])
def test_the_policys_hash_is_read_from_what_openshell_prints(monkeypatch, out, code, wanted):
    asked = []

    def fake_run(argv, **options):
        asked.append((list(argv), options.get("record", True)))
        return Ran(tuple(argv), code, out, "", 0.0, 0.0)

    monkeypatch.setattr(pieces, "run", fake_run)
    assert pieces.policy_hash() == wanted
    assert asked == [(["openshell", "policy", "get", "my-agent"], False)]


def test_the_file_a_piece_wrote_is_read_back_and_a_piece_with_no_file_has_none(lab, tmp_path):
    (tmp_path / "room").mkdir()
    (tmp_path / "room" / "2-model-profile.yaml").write_text("id: nemotron\n")
    assert pieces.written("model") == "id: nemotron\n"
    assert pieces.written("tools") is None, "not written yet"
    assert pieces.written("door") is None, "the door writes no file"


@pytest.mark.parametrize("out, code, version", [
    ("Version:      8\nHash:         d03afeca\nStatus:       Effective\n", 0, 8),
    ("Hash:         d03afeca\n", 0, None),
    ("", 1, None),
])
def test_the_policys_version_is_read_from_what_openshell_prints(monkeypatch, out, code, version):
    asked = []

    def fake_run(argv, **options):
        asked.append((list(argv), options.get("record", True)))
        return Ran(tuple(argv), code, out, "", 0.0, 0.0)

    monkeypatch.setattr(pieces, "run", fake_run)
    assert pieces.policy_version() == version
    assert asked == [(["openshell", "policy", "get", "my-agent"], False)]
