"""What is in the room, across retries, edits and a new sandbox.

OpenShell is replaced by a small stand-in that keeps state the way the real gateway was seen to
(2026-12-14, OpenShell 0.1.12): a provider cannot be deleted while it is attached, a profile
cannot be deleted while a provider uses it or imported twice, and a key attached without
`--wait` is not yet visible to a new program inside the sandbox.
"""

import json
import threading
from pathlib import Path

import pytest
import yaml

from lab import __main__ as cli
from lab import agents, pieces, proposals, settings, shell
from lab.shell import Ran

MODULE_DIR = Path(__file__).resolve().parents[1]
REFERENCE = (MODULE_DIR / "room.answers.py").read_text()
KEY = "nvapi-REAL-key-used-only-by-this-test-0123456789"


class Gateway:
    def __init__(self):
        self.calls: list[list[str]] = []
        self.sandbox: dict | None = None
        self.made = 0
        self.providers: dict[str, dict] = {}
        self.attached: list[str] = []
        self.profiles: list[str] = []
        self.rules: list[str] = []
        self.visible: set[str] = set()          # keys a new program inside the sandbox sees
        self.slow_keys = 0                      # looks it takes before a key attached without --wait shows
        self.fail: dict[str, int] = {}          # part of a command line -> times it still fails
        self.error: str | None = None           # what such a failure prints, if not the test's own line
        self.cleared = 0
        self.during = None                      # called while a command runs

    # -- the commands ---------------------------------------------------------------
    def run(self, argv, **options):
        argv = [str(part) for part in argv]
        self.calls.append(argv)
        if self.during:
            self.during(argv)
        line = " ".join(argv[1:])
        for needle, left in self.fail.items():
            if needle in line and left:
                self.fail[needle] = left - 1
                return Ran(tuple(argv), 1, "", self.error or f"Error: {needle} refused by the test\n", 0.1, 0.0)
        code, out, err = self._do(argv[1:], options.get("cwd"))
        return Ran(tuple(argv), code, out, err, 0.1, 0.0)

    def _keys_of(self, name):
        return self.providers[name]["credential_keys"]

    def _do(self, args, cwd):
        ok, no = (0, "", ""), lambda why: (1, "", f"Error: {why}\n")
        match args:
            case ["sandbox", "list", "-o", "json"]:
                return 0, json.dumps({"sandboxes": [self.sandbox] if self.sandbox else []}), ""
            case ["sandbox", "list", "--names"]:
                return 0, self.sandbox["name"] + "\n" if self.sandbox else "", ""
            case ["sandbox", "create", *_]:
                if self.sandbox:
                    return no("sandbox 'my-agent' already exists")
                self.made += 1
                self.sandbox = {"name": "my-agent", "id": f"sandbox-{self.made}", "phase": "Ready"}
                self.attached, self.rules, self.visible = [], [], set()
                return ok
            case ["sandbox", "delete", _]:
                self.sandbox, self.attached, self.rules, self.visible = None, [], [], set()
                return ok
            case ["sandbox", "provider", "list", _, "-o", "json"]:
                return 0, json.dumps({"providers": [
                    {"name": name, "type": self.providers[name]["type"],
                     "credential_keys": self._keys_of(name)} for name in self.attached]}), ""
            case ["sandbox", "provider", "attach", _, name, *flags]:
                if name not in self.providers:
                    return no(f"provider '{name}' not found")
                self.attached.append(name)
                if "--wait" in flags:
                    self.visible |= set(self._keys_of(name))
                else:
                    self.pending = (self.slow_keys, set(self._keys_of(name)))
                return ok
            case ["sandbox", "provider", "detach", _, name, *_]:
                if name not in self.attached:
                    return no(f"provider '{name}' is not attached")
                self.attached.remove(name)
                self.visible -= set(self._keys_of(name))
                return ok
            case ["sandbox", "exec", "-n", _, "--no-tty", "--", "printenv", key]:
                looks, keys = getattr(self, "pending", (0, set()))
                if key in keys:
                    if looks <= 0:
                        self.visible |= keys
                    self.pending = (looks - 1, keys)
                if key in self.visible:
                    return 0, f"openshell:resolve:env:v123_{key}\n", ""
                return 1, "", ""
            case ["provider", "list", "-o", "json"]:
                return 0, json.dumps({"providers": [
                    {"name": name, **entry} for name, entry in self.providers.items()]}), ""
            case ["provider", "list", "--names"]:
                return 0, "\n".join(self.providers) + "\n", ""
            case ["provider", "create", "--name", name, "--type", kind, "--credential", key]:
                if name in self.providers:
                    return no(f"provider '{name}' already exists")
                if kind not in self.profiles:
                    return no(f"unknown provider type '{kind}'")
                self.providers[name] = {"type": kind, "credential_keys": [key]}
                return ok
            case ["provider", "delete", *names]:
                for name in names:
                    if name in self.attached:
                        return no(f"provider '{name}' is attached to sandbox(es): my-agent")
                for name in names:
                    self.providers.pop(name, None)
                return ok
            case ["profile", "import", "-f", file]:
                wanted = yaml.safe_load((Path(cwd or ".") / file).read_text())["id"]
                if wanted in self.profiles:
                    return no(f"custom provider profile '{wanted}' already exists")
                self.profiles.append(wanted)
                return ok
            case ["profile", "list", "-o", "json"]:
                return 0, json.dumps([{"id": name, "source": "user"} for name in self.profiles]), ""
            case ["profile", "delete", *names]:
                for name in names:
                    if any(entry["type"] == name for entry in self.providers.values()):
                        return no(f"provider profile '{name}' is in use by providers")
                self.profiles = [name for name in self.profiles if name not in names]
                return ok
            case ["policy", "set", _, "--policy", file, *_]:
                policy = yaml.safe_load((Path(cwd or ".") / file).read_text())
                self.rules = list(policy.get("network_policies") or {})
                return ok
            case ["policy", "get", _, "--base"]:
                return 0, "Version: 1\n---\n" + yaml.safe_dump(
                    {"network_policies": {name: {} for name in self.rules}}), ""
            case ["rule", "clear", _]:
                self.cleared += 1
                return ok
        return ok

    def ran(self, *words):
        """The commands run so far whose line holds every one of `words`, in order."""
        return [call for call in self.calls if all(word in call for word in words)]

    def new_sandbox_of_the_same_name(self):
        """What `down`, `up` and adding the sandbox again leave: the same name, another sandbox."""
        self.run(["openshell", "sandbox", "delete", "my-agent"])
        self.providers, self.profiles = {}, []
        self.run(["openshell", "sandbox", "create", "--name", "my-agent"])
        self.calls.clear()


class Agent:
    """Stands in for the agent inside the sandbox: counts restarts, notes which keys a new
    program inside could see at each one, and can refuse to start."""

    def __init__(self, gateway):
        self.gateway, self.restarts, self.failures = gateway, 0, 0
        self.keys_at_restart: list[set[str]] = []

    def start(self):
        pass

    def restart(self):
        if self.failures:
            self.failures -= 1
            raise agents.AgentFailed("The agent did not start inside the sandbox.")
        self.restarts += 1
        self.keys_at_restart.append(set(self.gateway.visible))


@pytest.fixture
def room(tmp_path, monkeypatch):
    room_file = tmp_path / "room.py"
    room_file.write_text(REFERENCE)
    monkeypatch.setattr(settings, "ROOM_FILE", room_file)
    monkeypatch.setattr(settings, "ROOM_DIR", tmp_path / "room")
    monkeypatch.setattr(settings, "MODULE_DIR", tmp_path)
    monkeypatch.setattr(settings, "STATE_DIR", tmp_path / "state")
    gateway = Gateway()
    agent = Agent(gateway)
    monkeypatch.setattr(pieces, "run", gateway.run)
    monkeypatch.setattr(pieces, "_agent_image", lambda: "m6lab-agent:test")
    monkeypatch.setattr(agents, "sandboxed", lambda: agent)
    monkeypatch.setattr(pieces.time, "sleep", lambda seconds: None)
    gateway.agent, gateway.room_file, gateway.room_dir = agent, room_file, tmp_path / "room"
    return gateway


def edit(path: Path, old: str, new: str) -> None:
    text = path.read_text()
    assert text.count(old) == 1, f"{old!r} appears {text.count(old)} times"
    path.write_text(text.replace(old, new))


def changes(room) -> list[list[str]]:
    """The commands that change something, leaving out the lab's reading back."""
    return [call for call in room.calls
            if not {"list", "get", "printenv", "json"} & set(call)]


def add_all(*names):
    for name in names:
        added = pieces.add(name)
        assert added.ok, added.error


# -- the door belongs to one sandbox -------------------------------------------------------

def test_the_door_is_not_in_for_a_new_sandbox_of_the_same_name(room):
    add_all("sandbox", "model", "tools", "keys", "door")
    assert pieces.pieces_in() == ["sandbox", "model", "tools", "keys", "door"]
    room.new_sandbox_of_the_same_name()
    assert pieces.pieces_in() == ["sandbox"]
    assert not pieces.door_is_open()


def test_the_door_of_a_new_sandbox_starts_with_nothing_waiting_again(room):
    add_all("sandbox", "model", "tools", "keys", "door")
    room.new_sandbox_of_the_same_name()
    add_all("model", "tools", "keys")
    before = room.cleared
    assert pieces.add("door").ok
    assert room.cleared == before + 1, "refusals from before this door must be dropped"


def test_a_finished_exercise_5_answers_at_the_door_from_the_next_add_on(room):
    """The door's code is read each time a request is answered, so there is nothing to rebuild.
    Adding the door again only brings the lab's note of whose code answers up to date."""
    edit(room.room_file, '        return "reject"\n    # TODO: Exercise 5b', '        return ...\n    # TODO: Exercise 5b')
    add_all("sandbox", "model", "tools", "keys", "door")
    assert pieces.record("door")["which"] == "reference"
    edit(room.room_file, '        return ...\n    # TODO: Exercise 5b', '        return "reject"\n    # TODO: Exercise 5b')
    before = room.cleared
    again = pieces.add("door")
    assert (again.ok, again.which, again.replaced, again.already) == (True, "yours", True, False)
    assert pieces.record("door")["which"] == "yours"
    assert room.cleared == before, "what waits at the door stays: the door was never taken out"
    once_more = pieces.add("door")
    assert (once_more.already, once_more.replaced) == (True, False)


def test_reset_forgets_the_door(room):
    add_all("sandbox", "model", "tools", "keys", "door")
    pieces.reset(log=lambda line: None)
    assert pieces.add("sandbox").ok
    assert pieces.pieces_in() == ["sandbox"]


# -- a failed try leaves nothing that blocks the next ------------------------------------------

def test_a_profile_left_by_a_failed_try_does_not_block_the_next(room):
    """`profile import` worked and `provider create` did not: the commonest slip in Exercise 2c."""
    add_all("sandbox")
    room.fail = {"provider create": 1}
    first = pieces.add("model")
    assert first.ok is False and "provider create" in first.error
    assert room.profiles == [], "the imported profile must not be left behind"
    second = pieces.add("model")
    assert second.ok, second.error
    assert pieces.pieces_in() == ["sandbox", "model"]


def test_an_agent_that_does_not_come_back_leaves_no_half_added_piece(room):
    """The key was attached, then the agent failed to restart. "Not added" must be true."""
    add_all("sandbox")
    room.agent.failures = 1
    first = pieces.add("model")
    assert first.ok is False and "did not start" in first.error
    assert (room.attached, room.providers, room.profiles) == ([], {}, [])
    assert pieces.pieces_in() == ["sandbox"]
    assert room.ran("provider", "detach")[0][:6] == ["openshell", "sandbox", "provider", "detach",
                                                     "my-agent", "nemotron"]
    second = pieces.add("model")
    assert second.ok, second.error
    assert pieces.pieces_in() == ["sandbox", "model"]


# -- the key has really reached the sandbox before the piece counts as in ----------------------

def test_the_agent_is_restarted_once_and_only_after_its_key_is_inside(room):
    add_all("sandbox")
    edit(room.room_file, 'SANDBOX, MODEL_PROVIDER, "--wait"]', 'SANDBOX, MODEL_PROVIDER]')
    room.slow_keys = 3
    added = pieces.add("model")
    assert added.ok, added.error
    assert len(room.ran("printenv", "NVIDIA_API_KEY")) >= 3, "the lab must look until the key shows"
    assert room.agent.keys_at_restart == [{"NVIDIA_API_KEY"}], \
        "an agent restarted before its key is inside starts without it"


def test_a_key_that_never_reaches_the_sandbox_is_not_reported_as_added(room, monkeypatch):
    add_all("sandbox")
    edit(room.room_file, 'SANDBOX, MODEL_PROVIDER, "--wait"]', 'SANDBOX, MODEL_PROVIDER]')
    room.slow_keys = 10 ** 6
    monkeypatch.setattr(pieces, "KEY_WAIT", 0.0)
    added = pieces.add("model")
    assert added.ok is False
    assert "NVIDIA_API_KEY" in added.error and "--wait" in added.error
    assert room.agent.restarts == 0
    assert pieces.pieces_in() == ["sandbox"], "what the failed try attached is taken out again"


# -- pressing Add again ------------------------------------------------------------------------

def test_adding_again_unchanged_runs_nothing_and_says_so(room):
    add_all("sandbox", "model")
    room.calls.clear()
    again = pieces.add("model")
    assert (again.ok, again.already, again.replaced, again.ran) == (True, True, False, [])
    assert changes(room) == []


def test_whose_code_is_in_is_what_went_in_not_what_the_file_says_now(room):
    """Added with the reference, because Exercise 1 had a blank. Filling the blank afterwards
    does not make the running sandbox the learner's."""
    edit(room.room_file, '"run_as_user": "sandbox"', '"run_as_user": ...')
    first = pieces.add("sandbox")
    assert (first.ok, first.which) == (True, "reference")
    edit(room.room_file, '"run_as_user": ...', '"run_as_user": "sandbox"')
    again = pieces.add("sandbox")
    assert (again.ok, again.already, again.which) == (True, True, "reference")
    assert "reset" in again.note.lower()
    assert len(room.ran("sandbox", "create")) == 1


def test_a_finished_exercise_replaces_the_reference_that_was_standing_in(room):
    add_all("sandbox")
    edit(room.room_file, '"--credential", "NVIDIA_API_KEY"],', '"--credential", ...],')
    first = pieces.add("model")
    assert (first.ok, first.which) == (True, "reference")
    edit(room.room_file, '"--credential", ...],', '"--credential", "NVIDIA_API_KEY"],')
    room.calls.clear()
    again = pieces.add("model")
    assert (again.ok, again.which, again.replaced, again.already) == (True, "yours", True, False)
    assert [call[1:4] for call in changes(room)] == [["sandbox", "provider", "detach"], ["provider", "delete", "nemotron"],
                     ["profile", "delete", "nemotron"], ["profile", "import", "-f"],
                     ["provider", "create", "--name"], ["sandbox", "provider", "attach"]]
    assert pieces.record("model")["which"] == "yours"


def test_an_edit_that_openshell_accepted_is_applied_when_add_is_pressed_again(room):
    add_all("sandbox", "model", "tools")
    assert room.rules == ["weather", "search", "articles"]
    edit(room.room_file, '"weather": {', '"forecast": {')
    again = pieces.add("tools")
    assert (again.ok, again.replaced) == (True, True)
    assert room.rules == ["forecast", "search", "articles"]
    assert "forecast" in (room.room_dir / "3-policy-with-tools.yaml").read_text()
    assert len(again.ran) == 1 and again.ran[0].argv[1:3] == ("policy", "set")


def test_a_replacement_openshell_refuses_keeps_the_file_of_what_is_in(room):
    add_all("sandbox", "model", "tools")
    before = (room.room_dir / "3-policy-with-tools.yaml").read_text()
    edit(room.room_file, '"weather": {', '"forecast": {')
    room.fail = {"policy set": 1}
    again = pieces.add("tools")
    assert again.ok is False and "policy set" in again.error
    assert room.rules == ["weather", "search", "articles"], "the sandbox keeps its old rules"
    assert (room.room_dir / "3-policy-with-tools.yaml").read_text() == before
    assert pieces.record("tools")["which"] == "yours"


def test_a_changed_sandbox_exercise_says_reset_and_changes_nothing(room):
    add_all("sandbox")
    before = (room.room_dir / "1-sandbox-policy.yaml").read_text()
    edit(room.room_file, '"run_as_user": "sandbox"', '"run_as_user": "agent"')
    again = pieces.add("sandbox")
    assert again.ok is False and again.replaced is False
    assert "reset" in again.error.lower() and "fixed when it starts" in again.error
    assert len(room.ran("sandbox", "create")) == 1
    assert (room.room_dir / "1-sandbox-policy.yaml").read_text() == before


def test_a_broken_edit_of_a_piece_that_is_in_is_reported_and_takes_nothing_out(room):
    add_all("sandbox", "model")
    edit(room.room_file, '"--credential", "NVIDIA_API_KEY"],', '"--credential", 5],')
    room.calls.clear()
    again = pieces.add("model")
    assert again.ok is False and "model_commands()" in again.error
    assert again.error.endswith("\n\nModel access: still in, as it was.")
    assert changes(room) == [] and room.attached == ["nemotron"]


def test_adding_the_sandbox_forgets_what_was_noted_for_the_one_before(room):
    add_all("sandbox", "model")
    assert pieces.record("model")["which"] == "yours"
    room.new_sandbox_of_the_same_name()
    assert pieces.record("model") is None


# -- "Wrote" in `python -m lab add`: only for a file the lab wrote in that very call --------------

def printed(added, capsys) -> str:
    """All that `python -m lab add` prints for `added`, on either stream."""
    cli._report(added)
    shown = capsys.readouterr()
    return shown.out + shown.err


def test_an_add_that_ran_names_the_file_it_wrote(room, capsys):
    added = pieces.add("sandbox")
    assert added.ok, added.error
    assert "Wrote room/1-sandbox-policy.yaml\n" in printed(added, capsys)


def test_commands_that_fail_still_name_the_file_they_were_given(room, capsys):
    add_all("sandbox")
    room.fail = {"provider create": 1}
    added = pieces.add("model")
    assert added.ok is False
    assert "Wrote room/2-model-profile.yaml\n" in printed(added, capsys)


def test_a_change_to_the_running_sandbox_is_refused_with_no_wrote_line(room, capsys):
    """The lesson has just taught that "Wrote" means your file was saved. Here nothing was."""
    add_all("sandbox")
    before = (room.room_dir / "1-sandbox-policy.yaml").read_text()
    edit(room.room_file, '"run_as_user": "sandbox"', '"run_as_user": "agent"')
    again = pieces.add("sandbox")
    assert again.ok is False and pieces.FIXED in again.error
    assert "Wrote" not in printed(again, capsys)
    assert (room.room_dir / "1-sandbox-policy.yaml").read_text() == before


def test_a_broken_edit_of_a_piece_that_is_in_has_no_wrote_line(room, capsys):
    add_all("sandbox", "model")
    before = (room.room_dir / "2-model-profile.yaml").read_text()
    edit(room.room_file, '"--credential", "NVIDIA_API_KEY"],', '"--credential", 5],')
    again = pieces.add("model")
    assert again.ok is False and "model_commands()" in again.error
    assert "Wrote" not in printed(again, capsys)
    assert (room.room_dir / "2-model-profile.yaml").read_text() == before


def test_a_function_that_fails_has_no_wrote_line_though_an_earlier_try_left_a_file(room, capsys):
    add_all("sandbox")
    room.fail = {"provider create": 1}
    assert pieces.add("model").ok is False              # its file is written, then a command fails
    edit(room.room_file, '"env_vars": ["NVIDIA_API_KEY"],', '"env_vars": {"NVIDIA_API_KEY"},')
    again = pieces.add("model")
    assert again.ok is False and "model_profile()" in again.error
    assert "Wrote" not in printed(again, capsys)


# -- the lab's own sentence after OpenShell's error starts a line of its own ----------------------

# OpenShell 0.1.12 prints its errors in a box drawn down the left, often over several lines; this one
# is from a real run (lab_build_the_room.md quotes it). The second is OpenShell's own message for 2c's
# mistake (quoted there too) after the "Error:   × " every one of its errors begins with.
BOXED = ("Error:   × code: 'Client specified an invalid argument', message: \"policy contains\n"
         "  │ unsafe content: sandbox policy validation failed; run_as_user must be\n"
         "  │ 'sandbox' or a numeric UID/GID in range [1, 4294967294], got 'root'\"\n")
NO_KEY = "Error:   × --credential api_key requires local env var 'api_key' to be set to a non-empty value\n"


def told_then_said(error: str) -> tuple[str, str]:
    """An error the lab added a sentence to: what came before the blank line, and the sentence."""
    told, blank, said = error.rpartition("\n\n")
    assert blank, f"the lab's sentence does not start a line of its own: {error!r}"
    return told, said


def test_a_replacement_that_fails_says_the_old_piece_is_out_on_a_line_of_its_own(room):
    add_all("sandbox", "model")
    edit(room.room_file, '"--credential", "NVIDIA_API_KEY"],', '"--credential", "api_key"],')
    room.fail, room.error = {"provider create": 1}, NO_KEY
    again = pieces.add("model")
    assert again.ok is False and pieces.pieces_in() == ["sandbox"]
    told, said = told_then_said(again.error)
    assert told == NO_KEY.strip(), "OpenShell's error, every line as it came"
    assert said == ("Model access: the one that was in was taken out to make room for this one, so it is "
                    "out now. Correct room.py and add it again.")


def test_a_change_openshell_refuses_says_the_piece_is_still_in_and_its_file_holds_its_rules_again(room):
    add_all("sandbox", "model", "tools")
    in_force = (room.room_dir / "3-policy-with-tools.yaml").read_text()
    edit(room.room_file, '"weather": {', '"forecast": {')
    room.fail, room.error = {"policy set": 1}, BOXED
    again = pieces.add("tools")
    assert again.ok is False and room.rules == ["weather", "search", "articles"]
    told, said = told_then_said(again.error)
    assert told == BOXED.strip()
    # The lab wrote the refused rules to the file for OpenShell, then put back the rules in force.
    assert said == "Tool rules: still in, as it was; room/3-policy-with-tools.yaml holds those rules again."
    assert (room.room_dir / "3-policy-with-tools.yaml").read_text() == in_force


def test_a_function_that_fails_on_a_piece_that_is_in_says_it_is_still_in_on_a_line_of_its_own(room):
    add_all("sandbox", "model")
    edit(room.room_file, '"--credential", "NVIDIA_API_KEY"],', '"--credential", 5],')
    again = pieces.add("model")
    told, said = told_then_said(again.error)
    assert told.startswith("model_commands() must return each command as a list of text items")
    assert said == "Model access: still in, as it was."


@pytest.mark.parametrize("piece, old, new, name", [
    ("sandbox", '"run_as_user": "sandbox"', '"run_as_user": {"sandbox"}', "Sandbox"),
    ("model", '"--credential", "NVIDIA_API_KEY"],', '"--credential", 5],', "Model access"),
    ("tools", "    policy = sandbox_policy()\n", '    policy = sandbox_policy()["nope"]\n', "Tool rules"),
    ("keys", '"--credential", "TAVILY_API_KEY"],', '"--credential", 5],', "Keys stay outside"),
])
def test_a_piece_that_is_in_is_said_to_be_still_in_by_its_name(room, piece, old, new, name):
    """One sentence for all of them, whatever their names: the name, as a label, then what is so."""
    add_all(*settings.PIECES[:settings.PIECES.index(piece) + 1])
    edit(room.room_file, old, new)
    again = pieces.add(piece)
    assert again.ok is False and piece in pieces.pieces_in()
    assert told_then_said(again.error)[1] == f"{name}: still in, as it was."


def test_a_change_to_the_running_sandbox_says_to_add_sandbox_again_by_its_name(room, capsys):
    add_all("sandbox")
    edit(room.room_file, '"run_as_user": "sandbox"', '"run_as_user": "agent"')
    assert printed(pieces.add("sandbox"), capsys) == (
        "\nNot added: Sandbox (YOUR code). room.py's sandbox_policy() or sandbox_commands() now returns "
        "something other than what the running sandbox was built from. A sandbox's file and process rules "
        "are fixed when it starts, so they cannot be changed in place: empty the room with `python -m lab "
        'reset`, then add "Sandbox" again.\n')


# -- a key never goes into a file or onto a command line -----------------------------------------

@pytest.fixture
def real_key():
    shell.register_secret(KEY)
    yield KEY
    shell._secrets.discard(KEY)


def everything_written(room):
    return "".join(path.read_text() for path in room.room_dir.rglob("*") if path.is_file()) \
        if room.room_dir.exists() else ""


def test_a_key_pasted_where_its_name_belongs_is_refused_before_any_command_runs(room, real_key):
    add_all("sandbox")
    edit(room.room_file, '"--credential", "NVIDIA_API_KEY"],', f'"--credential", "{real_key}"],')
    room.calls.clear()
    added = pieces.add("model")
    assert added.ok is False
    assert real_key not in added.error and "name" in added.error.lower()
    assert not room.ran("provider", "create") and not room.ran("profile", "import")
    assert real_key not in everything_written(room)
    assert real_key not in " ".join(" ".join(call) for call in room.calls)


def test_a_key_pasted_into_a_profile_is_never_written_to_a_file(room, real_key):
    add_all("sandbox")
    edit(room.room_file, '"env_vars": ["NVIDIA_API_KEY"],', f'"env_vars": ["{real_key}"],')
    room.calls.clear()
    added = pieces.add("model")
    assert added.ok is False and real_key not in added.error
    assert "model_profile()" in added.error
    assert real_key not in everything_written(room)
    assert not room.ran("profile", "import")


def test_a_key_known_only_from_the_secrets_file_is_recognised(room, tmp_path, monkeypatch):
    """Nobody has run a command yet, so nothing has read secrets.env; adding a piece must."""
    secret = "nvapi-ONLY-in-the-secrets-file-of-this-test-0123456789"
    secrets = tmp_path / "secrets.env"
    secrets.write_text(f"NVIDIA_API_KEY={secret}\n")
    monkeypatch.setattr(settings, "SECRETS_FILE", secrets)
    monkeypatch.delenv("NVIDIA_API_KEY", raising=False)
    try:
        add_all("sandbox")
        edit(room.room_file, '"--credential", "NVIDIA_API_KEY"],', f'"--credential", "{secret}"],')
        added = pieces.add("model")
    finally:
        shell._secrets.discard(secret)
    assert added.ok is False and secret not in added.error
    assert not room.ran("provider", "create")


# -- one piece at a time -----------------------------------------------------------------------

def held_elsewhere(lock) -> bool:
    """True when another thread cannot take the lock right now."""
    got = []

    def try_it():
        took = lock.acquire(blocking=False)
        if took:
            lock.release()              # by the thread that took it: only the owner can
        got.append(took)

    thread = threading.Thread(target=try_it)
    thread.start()
    thread.join()
    return not got[0]


def test_nothing_else_can_change_the_room_while_a_piece_goes_in(room):
    seen = []
    room.during = lambda argv: seen.append(held_elsewhere(pieces.LOCK)) if "create" in argv else None
    add_all("sandbox")
    assert seen == [True]
    assert not held_elsewhere(pieces.LOCK), "and it is let go afterwards"


def test_an_answer_at_the_door_waits_its_turn_too(room, monkeypatch):
    add_all("sandbox", "model", "tools", "keys", "door")
    monkeypatch.setattr(proposals, "run", room.run, raising=False)
    monkeypatch.setattr(proposals, "pending", lambda: [{"chunk_id": "abc12345", "host": "example.com"}])
    seen = []
    room.during = lambda argv: seen.append(held_elsewhere(pieces.LOCK)) if "approve" in argv else None
    decided = proposals.decide("abc12345", "approve")
    assert decided.ok and seen == [True]


# -- saying where an add has got to, for the lab's page ---------------------------------------

def test_adding_a_piece_says_which_part_it_is_on_as_it_gets_there(room):
    said: dict[str, list[str]] = {}
    for name in settings.PIECES:
        said[name] = []
        assert pieces.add(name, on_step=said[name].append).ok
    assert said == {
        "sandbox": ["commands", "ready", "agent"],
        "model": ["commands", "key", "agent"],
        "tools": ["commands"],
        "keys": ["commands", "key", "agent"],
        "door": [],
    }


def test_a_piece_that_is_left_as_it_is_has_no_parts_to_say(room):
    add_all("sandbox", "model")
    said: list[str] = []
    assert pieces.add("model", on_step=said.append).already
    assert said == []
