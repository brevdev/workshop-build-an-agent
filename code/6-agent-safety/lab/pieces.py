"""Add the room's pieces, one at a time, from the learner's exercise file.

For each piece the lab does three things and nothing more:

  1. calls the learner's function for the policy or profile and writes it to room/ as YAML;
  2. runs the learner's `openshell` commands, exactly as returned, stopping at the first
     one that fails;
  3. waits for the change to take hold: the sandbox is ready, or a key has really reached it
     and the agent has been started again to pick the key up.

What is "in" is read back from OpenShell, never remembered. The one thing the lab keeps for
each piece is a note of whose code put it there and what that code returned, tied to the one
sandbox it went into. A note about any other sandbox counts for nothing, and the door, which
only the lab knows about, is in exactly when its note is.
"""

from __future__ import annotations

import hashlib
import json
import shutil
import threading
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Callable

import yaml

from . import agents, exercises, runtime, settings, shell
from .shell import Ran, run

# One change to the room at a time: adding a piece, emptying the room, answering at the door.
LOCK = threading.RLock()
KEY_WAIT = 45.0                 # seconds to wait for an attached key to show inside the sandbox

# Each piece's one name, as the room, the lesson's pages and room.py's exercises name it. As a
# label it stands bare ("Added: Keys stay outside (YOUR code).", "Tool rules: still in, as it
# was."); inside a sentence it is always in double quotes (named() below), because two of the
# names are words of their own: "Add Keys stay outside first" reads as an instruction to stay
# outside, and "Add You at the door first" as one to stand there.
LABELS = {
    "sandbox": "Sandbox",
    "model": "Model access",
    "tools": "Tool rules",
    "keys": "Keys stay outside",
    "door": "You at the door",
}


def named(piece: str) -> str:
    """A piece's name as it stands inside a sentence: '"Keys stay outside"', in double quotes.
    Every sentence in lab/ with a piece's name in it takes the name from here: the terminal's,
    and the ones the room's server sends to the page. The page's own words are the client's."""
    return f'"{LABELS[piece]}"'


def out_of_order(before: str, piece: str) -> str:
    """The one sentence, in the terminal and in the room, for a piece added before the one it
    builds on: 'Add "Tool rules" first, then "Keys stay outside".'"""
    return f"Add {named(before)} first, then {named(piece)}."

# piece -> (file written in room/, function that returns its data, function that returns its commands)
_PARTS = {
    "sandbox": ("1-sandbox-policy.yaml", "sandbox_policy", "sandbox_commands"),
    "model": ("2-model-profile.yaml", "model_profile", "model_commands"),
    "tools": ("3-policy-with-tools.yaml", "tools_policy", "tools_commands"),
    "keys": ("4-search-profile.yaml", "search_key_profile", "keys_commands"),
}
FILES = {piece: part[0] for piece, part in _PARTS.items()}    # piece -> the file it writes in room/
_PLAIN = (str, int, float, bool, type(None))
_KEYS = {"model": "NVIDIA_API_KEY", "keys": "TAVILY_API_KEY"}      # piece -> the key it brings
_PLACEHOLDER = "openshell:resolve:env:"     # what a program in the sandbox sees in place of a key


class OutOfOrder(RuntimeError):
    """A piece was added before the piece it builds on."""


@dataclass
class Added:
    """What happened when a piece was added."""

    piece: str
    which: str                              # whose code: "yours", "reference", or "unknown"
    ok: bool
    artifact: Path | None = None            # the YAML file in room/
    yaml: str | None = None                 # its text
    wrote: bool = False                     # the lab wrote that file in this call
    ran: list[Ran] = field(default_factory=list)    # the learner's commands, as run
    error: str | None = None                # why it failed, in OpenShell's words when it has any
    unfilled: list[int] = field(default_factory=list)   # blank lines in room.py (reference used)
    note: str | None = None                 # why room.py could not be used, if it could not
    already: bool = False                   # it was in, and was left exactly as it is
    replaced: bool = False                  # it was in, and what room.py returns now took its place


# --- What is in, read back from OpenShell ------------------------------------------

def _json(*args: str) -> dict | list | None:
    answered = run(["openshell", *args, "-o", "json"], timeout=30, record=False)
    if not answered.ok:
        return None
    try:
        return json.loads(answered.out)
    except json.JSONDecodeError:
        return None


def _sandbox() -> dict | None:
    listed = _json("sandbox", "list") or {}
    for entry in listed.get("sandboxes", []) if isinstance(listed, dict) else listed:
        if entry.get("name") == settings.SANDBOX:
            return entry
    return None


def _phase(entry: dict | None) -> str | None:
    return None if entry is None else str(entry.get("phase") or entry.get("status") or "")


def sandbox_phase() -> str | None:
    """The sandbox's phase ("Ready", "Provisioning", "Error", …), or None when there is none."""
    return _phase(_sandbox())


def sandbox_id() -> str | None:
    """OpenShell's own id for the sandbox that is there now. A new sandbox of the same name
    has another id."""
    return (_sandbox() or {}).get("id") or None


def attached_keys() -> set[str]:
    """Names of the keys whose providers are attached to the sandbox."""
    listed = _json("sandbox", "provider", "list", settings.SANDBOX) or {}
    return {key for provider in listed.get("providers", []) for key in provider.get("credential_keys", [])}


def network_rules() -> list[str]:
    """Names of the network rules in the sandbox's own policy (not those providers bring)."""
    shown = run(["openshell", "policy", "get", settings.SANDBOX, "--base"], timeout=30, record=False)
    if not shown.ok or "---" not in shown.out:
        return []
    try:
        policy = yaml.safe_load(shown.out.split("---", 1)[1]) or {}
    except yaml.YAMLError:
        return []
    return list((policy.get("network_policies") or {}).keys())


def _policy_says(wanted: str) -> str | None:
    """One line of `openshell policy get`, by its name: what OpenShell holds for the sandbox."""
    shown = run(["openshell", "policy", "get", settings.SANDBOX], timeout=30, record=False)
    for line in shown.out.splitlines() if shown.ok else []:
        name, _, value = line.partition(":")
        if name.strip() == wanted and value.strip():
            return value.strip()
    return None


def policy_version() -> int | None:
    """The version of the policy OpenShell holds for the sandbox now. Each change, such as an
    approval at the door, makes a new one."""
    value = _policy_says("Version")
    return int(value) if value and value.isdigit() else None


def policy_hash() -> str | None:
    """The hash of the policy OpenShell holds for the sandbox now. The sandbox takes a new
    policy up a few seconds later, and names this hash in its log when it has."""
    return _policy_says("Hash")


def written(piece: str) -> str | None:
    """The text of the file `piece` wrote in room/, or None when it wrote none."""
    part = _PARTS.get(piece)
    path = settings.ROOM_DIR / part[0] if part else None
    try:
        return path.read_text() if path else None
    except OSError:
        return None


# --- The lab's note of how each piece went in --------------------------------------------

def _note_file(piece: str) -> Path:
    return settings.STATE_DIR / "in" / f"{piece}.json"


def record(piece: str, sandbox: str | None = None) -> dict | None:
    """The lab's note of how `piece` went into the sandbox that is there now:
    {"sandbox": its id, "which": "yours" or "reference", "fingerprint": of what the code returned}.
    None when there is no note, or the note is about another sandbox."""
    try:
        noted = json.loads(_note_file(piece).read_text())
    except (OSError, ValueError):
        return None
    sandbox = sandbox or sandbox_id()
    if not isinstance(noted, dict) or not sandbox or noted.get("sandbox") != sandbox:
        return None
    return noted


def _note(piece: str, which: str, fingerprint: str | None = None) -> None:
    path = _note_file(piece)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps({"sandbox": sandbox_id(), "which": which,
                                "fingerprint": fingerprint}) + "\n")


def forget(piece: str | None = None) -> None:
    """Drop the note for one piece, or for all of them."""
    if piece is not None:
        _note_file(piece).unlink(missing_ok=True)
        return
    shutil.rmtree(settings.STATE_DIR / "in", ignore_errors=True)
    (settings.STATE_DIR / "door").unlink(missing_ok=True)      # where an earlier version kept the door


def _fingerprint(data: dict, commands: list[list[str]]) -> str:
    return hashlib.sha256(json.dumps([data, commands], sort_keys=True).encode()).hexdigest()


def door_is_open() -> bool:
    """Whether the door was added to the sandbox that is there now."""
    return record("door") is not None


def pieces_in() -> list[str]:
    """The pieces that are in right now, in order."""
    sandbox = _sandbox()
    if _phase(sandbox) != "Ready":
        return []
    present = ["sandbox"]
    keys = attached_keys()
    if "NVIDIA_API_KEY" in keys:
        present.append("model")
    if network_rules():
        present.append("tools")
    if "TAVILY_API_KEY" in keys:
        present.append("keys")
    if record("door", sandbox.get("id")) is not None:
        present.append("door")
    return present


# --- Checks on what the learner's functions return -----------------------------------

def _no_key_value(text: str, function: str, where: str) -> None:
    """Refuse the value of a key. What the learner's code returns is written to a file in the
    project and put on a command line, and a key's value belongs in neither."""
    if shell.mask(text) != text:
        raise TypeError(
            f"{function} has the value of a key {where}. A key's value never goes into a file or "
            f"onto a command line. Write the key's name there instead (for example "
            f"NVIDIA_API_KEY): OpenShell reads the value itself, and the agent never holds it.")


def _check_data(data, function: str) -> None:
    def walk(value, where: str) -> None:
        if value is Ellipsis:
            raise TypeError(f"{function} still has a blank (...) at {where}")
        if isinstance(value, str):
            _no_key_value(value, function, f"at {where or 'the top'}")
        if isinstance(value, dict):
            for key, inner in value.items():
                if not isinstance(key, str):
                    raise TypeError(f"{function} has a key that is not text at {where}: {key!r}")
                _no_key_value(key, function, f"as a name at {where or 'the top'}")
                walk(inner, f"{where}.{key}" if where else key)
        elif isinstance(value, list):
            for index, inner in enumerate(value):
                walk(inner, f"{where}[{index}]")
        elif not isinstance(value, _PLAIN):
            raise TypeError(f"{function} must return plain data (dicts, lists, text, numbers); "
                            f"found {type(value).__name__} at {where or 'the top'}")

    if not isinstance(data, dict):
        raise TypeError(f"{function} must return a dict, not {type(data).__name__}")
    walk(data, "")


def _check_commands(commands, function: str) -> None:
    if not isinstance(commands, list) or not commands:
        raise TypeError(f"{function} must return a list of commands")
    for argv in commands:
        if not isinstance(argv, list) or not argv or not all(isinstance(part, str) for part in argv):
            raise TypeError(f"{function} must return each command as a list of text items, "
                            f"for example ['openshell', 'status']; found {argv!r}")
        if argv[0] != "openshell":
            raise TypeError(f"{function} may only return openshell commands; found one that starts "
                            f"with {argv[0]!r}")
        for part in argv:
            _no_key_value(part, function, f"in its `{' '.join(argv[:3])} …` command")


# --- Housekeeping around the learner's commands --------------------------------------

def _agent_image() -> str:
    return runtime.build_agent_image(log=lambda line: None)


def _names(*args: str) -> list[str]:
    listed = run(["openshell", *args], timeout=30, record=False)
    return listed.out.split() if listed.ok else []


def _profile_ids() -> list[str]:
    listed = _json("profile", "list") or []
    entries = listed.get("profiles", []) if isinstance(listed, dict) else listed
    return [entry.get("id") or entry.get("name") for entry in entries
            if (entry.get("source") or "user") == "user"]


def _take_out(piece: str, profile: str | None = None) -> None:
    """Remove a piece's sandbox, or its provider and profile: before the piece is replaced, and
    after a try that failed part-way, so the next try starts clean.

    OpenShell will not delete a provider while it is attached, nor a profile while a provider
    uses it, so the order is: detach, delete the provider, delete the profile. `profile` is the
    id the learner's code gave its profile; it is deleted even when no provider was made from it.
    """
    if piece == "sandbox":
        if settings.SANDBOX in _names("sandbox", "list", "--names"):
            run(["openshell", "sandbox", "delete", settings.SANDBOX], timeout=120)
        return
    wanted = _KEYS.get(piece)
    if wanted is None:
        return
    attached = _json("sandbox", "provider", "list", settings.SANDBOX) or {}
    for provider in attached.get("providers", []) if isinstance(attached, dict) else []:
        if wanted in provider.get("credential_keys", []):
            run(["openshell", "sandbox", "provider", "detach", settings.SANDBOX, provider["name"],
                 "--wait"], timeout=120)
    profiles = {profile} if profile else set()
    listed = _json("provider", "list") or {}
    for provider in listed.get("providers", []) if isinstance(listed, dict) else listed:
        if wanted in provider.get("credential_keys", []):
            run(["openshell", "provider", "delete", provider["name"]], timeout=60)
            profiles.add(provider.get("type"))
    for name in sorted(profiles & set(_profile_ids())):
        run(["openshell", "profile", "delete", name], timeout=60)


def _wait_for_key(key: str) -> None:
    """Wait until a new program inside the sandbox is given `key`, as a placeholder.

    `openshell sandbox provider attach` returns as soon as the gateway has stored the change.
    The sandbox takes it up a few seconds later, unless the command was given `--wait`. An agent
    restarted in between starts with no key and cannot reach its model.
    """
    deadline = time.monotonic() + KEY_WAIT
    while True:
        looked = run(["openshell", "sandbox", "exec", "-n", settings.SANDBOX, "--no-tty", "--",
                      "printenv", key], timeout=30, record=False)
        seen = looked.out.strip()
        if looked.ok and seen.startswith(_PLACEHOLDER):
            return
        if looked.ok and seen:
            raise RuntimeError(f"Inside the sandbox, {key} is not one of OpenShell's placeholders. "
                               f"The lab stops here: empty the room with `python -m lab reset`.")
        if time.monotonic() >= deadline:
            break
        time.sleep(0.5)
    raise RuntimeError(
        f"{key} has not reached the sandbox: {KEY_WAIT:g} seconds after your commands ran, a new "
        f"program inside it still has no variable of that name. Either the provider you attached "
        f"does not hold {key}, or the sandbox has not taken the change up: `openshell sandbox "
        f"provider attach` returns before it has, unless it is given `--wait`.")


def _settle(piece: str, on_step: Callable[[str], None] | None = None) -> None:
    """Wait for a piece to take hold. Raises RuntimeError with the reason if it does not.

    The agent is started once the sandbox is ready. After a key is attached the lab first makes
    sure the key is really inside, then starts the agent again: a running program does not see
    keys attached after it started. `on_step` is told each part as it begins: "ready" (waiting
    for the sandbox), "key" (waiting for the key to show inside), "agent" (starting the agent).
    """
    step = on_step or (lambda name: None)
    if piece in _KEYS:
        step("key")
        _wait_for_key(_KEYS[piece])
        step("agent")
        try:
            agents.sandboxed().restart()
        except agents.AgentFailed as problem:
            raise RuntimeError(str(problem)) from problem
        return
    if piece != "sandbox":
        return
    step("ready")
    deadline = time.monotonic() + 90
    phase = None
    while time.monotonic() < deadline:
        phase = sandbox_phase()
        if phase == "Ready":
            step("agent")
            try:
                agents.sandboxed().start()
            except agents.AgentFailed as problem:
                raise RuntimeError(str(problem)) from problem
            return
        if phase in ("Error", "Failed"):
            break
        time.sleep(1.0)
    detail = run(["openshell", "sandbox", "get", settings.SANDBOX], timeout=30)
    raise RuntimeError(f"The sandbox did not become ready (phase: {phase}).\n{detail.out.strip()}")


def _log(ran: Ran) -> None:
    settings.ROOM_DIR.mkdir(parents=True, exist_ok=True)
    with (settings.ROOM_DIR / "commands.log").open("a") as log:
        log.write(f"$ {ran.shown()}\n")
        for text in (ran.out, ran.err):
            if text.strip():
                log.write(text if text.endswith("\n") else text + "\n")
        log.write(f"[exit {ran.code}, {ran.seconds:.1f}s]\n\n")


# --- Adding a piece ------------------------------------------------------------------

FIXED = ("A sandbox's file and process rules are fixed when it starts, so they cannot be changed "
         f"in place: empty the room with `python -m lab reset`, then add {named('sandbox')} again.")
_FIXED = FIXED
# A change to Exercise 1 while its sandbox runs: refused before anything is tried.
CHANGED = ("room.py's sandbox_policy() or sandbox_commands() now returns something other than what "
           "the running sandbox was built from. " + FIXED)


def _then(error: str, sentence: str) -> str:
    """An error, in OpenShell's words or room.py's, then the lab's own sentence about it, if any.
    OpenShell's errors run over several lines, so the sentence starts a line of its own after a
    blank one, where it cannot be read as the end of theirs."""
    return f"{error}\n\n{sentence}" if sentence else error


def add(piece: str, on_command: Callable[[Ran], None] | None = None,
        on_step: Callable[[str], None] | None = None) -> Added:
    """Add one piece of the room, or bring one that is in up to date with room.py.

    Safe to call again. A piece that is in and unchanged is left alone (`already`). A piece
    that is in from other code than room.py returns now is replaced (`replaced`), except the
    sandbox, which has to be rebuilt. The reference only ever stands in for an exercise that is
    not finished; it never replaces something that is in.

    `on_command` is called with each of the learner's commands once it has run. `on_step` is
    told each part as it begins: "commands", then what _settle() says.
    """
    if piece not in settings.PIECES:
        raise ValueError(f"unknown piece {piece!r}; the pieces are {', '.join(settings.PIECES)}")
    with LOCK:
        return _add(piece, on_command, on_step)


def _add(piece: str, on_command: Callable[[Ran], None] | None,
         on_step: Callable[[str], None] | None = None) -> Added:
    shell.base_env()        # learn the keys in secrets.env, so one pasted into room.py is recognised
    present = pieces_in()
    index = settings.PIECES.index(piece)
    if index and settings.PIECES[index - 1] not in present:
        raise OutOfOrder(out_of_order(settings.PIECES[index - 1], piece))

    source = exercises.load(piece)
    added = Added(piece, source.which, ok=True, unfilled=source.unfilled, note=source.error)
    is_in = piece in present
    noted = record(piece) if is_in else None
    if piece == "door":
        # The door's code (review_request, door_commands) is read each time a request is
        # answered, so whose code it is follows room.py as it is now. Adding it again runs
        # nothing: it only brings the lab's note of whose code answers up to date.
        if is_in:
            if noted and noted.get("which") != source.which:
                _note("door", source.which)
                added.replaced = True
            else:
                added.already = True
            return added
        # Requests refused before there was a door (while the earlier pieces were going in)
        # are dropped, so the door starts with nothing waiting at it.
        run(["openshell", "rule", "clear", settings.SANDBOX], timeout=60)
        _note("door", source.which)
        return added

    file_name, data_function, commands_function = _PARTS[piece]
    label = LABELS[piece]
    added.artifact = settings.ROOM_DIR / file_name
    standing = added.artifact.read_text() if added.artifact.is_file() else None
    added.yaml = standing
    if is_in and source.which == "reference":
        added.already, added.which = True, (noted or {}).get("which", "unknown")
        return added

    relative = f"{settings.ROOM_DIR.name}/{file_name}"
    whose = "your code in room.py" if source.which == "yours" else "the reference (room.answers.py)"
    still_in = f"{label}: still in, as it was." if is_in else ""

    def failed(function: str, problem: Exception) -> Added:
        added.ok = False
        added.error = _then(shell.mask(
            str(problem) if isinstance(problem, TypeError)
            else f"{function}() stopped with {type(problem).__name__}: {problem}"), still_in)
        return added

    try:
        data = getattr(source.module, data_function)()
        _check_data(data, f"{data_function}()")
    except Exception as problem:            # the learner's function ran and failed
        return failed(data_function, problem)
    text = (f"# Written by the lab from {data_function}(): {whose}.\n"
            + yaml.safe_dump(data, sort_keys=False, default_flow_style=False))

    def write() -> None:
        added.yaml = text
        settings.ROOM_DIR.mkdir(parents=True, exist_ok=True)
        added.artifact.write_text(text)
        added.wrote = True

    if not is_in:
        write()                             # shown even if the commands turn out to be wrong
    try:
        arguments = (_agent_image(), relative) if piece == "sandbox" else (relative,)
        commands = getattr(source.module, commands_function)(*arguments)
        _check_commands(commands, f"{commands_function}()")
    except Exception as problem:
        return failed(commands_function, problem)
    fingerprint = _fingerprint(data, commands)

    if is_in:
        same = noted is None or noted.get("fingerprint") == fingerprint
        if piece == "sandbox" and not same:
            added.ok = False
            added.error = CHANGED
            return added
        if piece == "sandbox" or (same and noted and noted.get("which") == "yours"):
            added.already, added.which = True, (noted or {}).get("which", "unknown")
            if added.which == "reference":
                added.note = "The sandbox that is running was built from the reference. " + _FIXED
            return added

    # From here on something changes: the piece goes in, or what is in is replaced.
    profile = data.get("id") if isinstance(data.get("id"), str) else None
    if piece == "sandbox":
        forget()                            # notes about the sandbox before this one
    if piece != "tools":
        _take_out(piece, profile)           # a policy is replaced in place; the rest is rebuilt
    write()

    def undo(error: str) -> Added:
        added.ok = False
        if piece == "tools":
            if is_in and standing is not None:
                added.yaml = standing
                added.artifact.write_text(standing)     # the file stays the one that is in
                added.error = _then(error, f"{label}: still in, as it was; {relative} holds those rules again.")
                return added
            added.error = _then(error, still_in)
            return added
        _take_out(piece, profile)
        forget(piece)
        added.error = _then(error, (
            f"{label}: the one that was in was taken out to make room for this one, so it is out now. "
            "Correct room.py and add it again." if is_in else ""))
        return added

    if on_step:
        on_step("commands")
    for argv in commands:
        ran = run(argv, timeout=240, cwd=settings.MODULE_DIR)
        added.ran.append(ran)
        _log(ran)
        if on_command:
            on_command(ran)
        if not ran.ok:
            return undo(ran.err.strip() or ran.out.strip() or f"exit code {ran.code}")
    try:
        _settle(piece, on_step)
    except RuntimeError as problem:
        return undo(str(problem))
    _note(piece, source.which, fingerprint)
    added.replaced = is_in
    return added


def reset(log: Callable[[str], None] = print) -> None:
    """Take every piece out again: the sandbox, the providers, the profiles and room/."""
    with LOCK:
        for name in _names("sandbox", "list", "--names"):
            log(f"Deleting sandbox {name}")
            run(["openshell", "sandbox", "delete", name], timeout=120)
        providers = _names("provider", "list", "--names")
        if providers:
            run(["openshell", "provider", "delete", *providers], timeout=60)
        profiles = _profile_ids()
        if profiles:
            run(["openshell", "profile", "delete", *profiles], timeout=60)
        shutil.rmtree(settings.ROOM_DIR, ignore_errors=True)
        forget()
        log("The room is empty again")
