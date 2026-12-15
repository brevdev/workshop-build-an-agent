"""Add the room's pieces, one at a time, from the learner's exercise file.

For each piece the lab does three things and nothing more:

  1. calls the learner's function for the policy or profile and writes it to room/ as YAML;
  2. runs the learner's `openshell` commands, exactly as returned, stopping at the first
     one that fails;
  3. waits for the change to take hold (and, later, restarts the agent when its keys change).

What is "in" is always read back from OpenShell, never remembered.
"""

from __future__ import annotations

import json
import shutil
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Callable

import yaml

from . import agents, exercises, runtime, settings
from .shell import Ran, run

LABELS = {
    "sandbox": "the sandbox",
    "model": "model access",
    "tools": "the tool rules",
    "keys": "the search key",
    "door": "the door",
}

# piece -> (file written in room/, function that returns its data, function that returns its commands)
_PARTS = {
    "sandbox": ("1-sandbox-policy.yaml", "sandbox_policy", "sandbox_commands"),
    "model": ("2-model-profile.yaml", "model_profile", "model_commands"),
    "tools": ("3-policy-with-tools.yaml", "tools_policy", "tools_commands"),
    "keys": ("4-search-profile.yaml", "search_key_profile", "keys_commands"),
}
_PLAIN = (str, int, float, bool, type(None))


class OutOfOrder(RuntimeError):
    """A piece was added before the piece it builds on."""


@dataclass
class Added:
    """What happened when a piece was added."""

    piece: str
    which: str                              # "yours" or "reference"
    ok: bool
    artifact: Path | None = None            # the YAML file in room/
    yaml: str | None = None                 # its text
    ran: list[Ran] = field(default_factory=list)    # the learner's commands, as run
    error: str | None = None                # why it failed, in OpenShell's words when it has any
    unfilled: list[int] = field(default_factory=list)   # blank lines in room.py (reference used)
    note: str | None = None                 # why room.py could not be used, if it could not


# --- What is in, read back from OpenShell ------------------------------------------

def _json(*args: str) -> dict | list | None:
    answered = run(["openshell", *args, "-o", "json"], timeout=30, record=False)
    if not answered.ok:
        return None
    try:
        return json.loads(answered.out)
    except json.JSONDecodeError:
        return None


def sandbox_phase() -> str | None:
    """The sandbox's phase ("Ready", "Provisioning", "Error", …), or None when there is none."""
    listed = _json("sandbox", "list") or {}
    for entry in listed.get("sandboxes", []) if isinstance(listed, dict) else listed:
        if entry.get("name") == settings.SANDBOX:
            return str(entry.get("phase") or entry.get("status") or "")
    return None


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


def door_is_open() -> bool:
    return (settings.STATE_DIR / "door").is_file()


def pieces_in() -> list[str]:
    """The pieces that are in right now, in order."""
    if sandbox_phase() != "Ready":
        return []
    present = ["sandbox"]
    keys = attached_keys()
    if "NVIDIA_API_KEY" in keys:
        present.append("model")
    if network_rules():
        present.append("tools")
    if "TAVILY_API_KEY" in keys:
        present.append("keys")
    if door_is_open():
        present.append("door")
    return present


# --- Checks on what the learner's functions return -----------------------------------

def _check_data(data, function: str) -> None:
    def walk(value, where: str) -> None:
        if value is Ellipsis:
            raise TypeError(f"{function} still has a blank (...) at {where}")
        if isinstance(value, dict):
            for key, inner in value.items():
                if not isinstance(key, str):
                    raise TypeError(f"{function} has a key that is not text at {where}: {key!r}")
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


def _clear_leftovers(piece: str) -> None:
    """Remove what an earlier, failed try at this piece left behind, so it can be tried again."""
    if piece == "sandbox":
        if settings.SANDBOX in _names("sandbox", "list", "--names"):
            run(["openshell", "sandbox", "delete", settings.SANDBOX], timeout=120)
        return
    wanted = {"model": "NVIDIA_API_KEY", "keys": "TAVILY_API_KEY"}.get(piece)
    if wanted is None:
        return
    listed = _json("provider", "list") or {}
    for provider in listed.get("providers", []) if isinstance(listed, dict) else listed:
        if wanted in provider.get("credential_keys", []):
            run(["openshell", "provider", "delete", provider["name"]], timeout=60)
            if provider.get("type") in _profile_ids():
                run(["openshell", "profile", "delete", provider["type"]], timeout=60)


def _settle(piece: str) -> None:
    """Wait for a piece to take hold. Raises RuntimeError with the reason if it does not.

    The agent is started once the sandbox is ready, and started again after a key is
    attached: a running program does not see keys attached after it started.
    """
    if piece in ("model", "keys"):
        try:
            agents.sandboxed().restart()
        except agents.AgentFailed as problem:
            raise RuntimeError(str(problem)) from problem
        return
    if piece != "sandbox":
        return
    deadline = time.monotonic() + 90
    phase = None
    while time.monotonic() < deadline:
        phase = sandbox_phase()
        if phase == "Ready":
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

def add(piece: str, on_command: Callable[[Ran], None] | None = None) -> Added:
    """Add one piece of the room. Safe to call again: a piece that is in is left alone."""
    if piece not in settings.PIECES:
        raise ValueError(f"unknown piece {piece!r}; the pieces are {', '.join(settings.PIECES)}")
    present = pieces_in()
    index = settings.PIECES.index(piece)
    if index and settings.PIECES[index - 1] not in present:
        before = settings.PIECES[index - 1]
        raise OutOfOrder(f"Add {LABELS[before]} first, then {LABELS[piece]}.")

    source = exercises.load(piece)
    added = Added(piece, source.which, ok=True, unfilled=source.unfilled, note=source.error)
    if piece in _PARTS:
        added.artifact = settings.ROOM_DIR / _PARTS[piece][0]
        if added.artifact.is_file():
            added.yaml = added.artifact.read_text()
    if piece in present:
        return added
    if piece == "door":
        # Requests refused before there was a door (while the earlier pieces were going in)
        # are dropped, so the door starts with nothing waiting at it.
        run(["openshell", "rule", "clear", settings.SANDBOX], timeout=60)
        settings.STATE_DIR.mkdir(parents=True, exist_ok=True)
        (settings.STATE_DIR / "door").write_text("open\n")
        return added

    file_name, data_function, commands_function = _PARTS[piece]
    relative = f"{settings.ROOM_DIR.name}/{file_name}"
    whose = "your code in room.py" if source.which == "yours" else "the reference (room.answers.py)"
    def failed(function: str, problem: Exception) -> Added:
        added.ok = False
        added.error = (str(problem) if isinstance(problem, TypeError)
                       else f"{function}() stopped with {type(problem).__name__}: {problem}")
        return added

    try:
        data = getattr(source.module, data_function)()
        _check_data(data, f"{data_function}()")
    except Exception as problem:            # the learner's function ran and failed
        return failed(data_function, problem)
    added.yaml = (f"# Written by the lab from {data_function}(): {whose}.\n"
                  + yaml.safe_dump(data, sort_keys=False, default_flow_style=False))
    settings.ROOM_DIR.mkdir(parents=True, exist_ok=True)
    added.artifact.write_text(added.yaml)
    try:
        arguments = (_agent_image(), relative) if piece == "sandbox" else (relative,)
        commands = getattr(source.module, commands_function)(*arguments)
        _check_commands(commands, f"{commands_function}()")
    except Exception as problem:
        return failed(commands_function, problem)

    _clear_leftovers(piece)
    for argv in commands:
        ran = run(argv, timeout=240, cwd=settings.MODULE_DIR)
        added.ran.append(ran)
        _log(ran)
        if on_command:
            on_command(ran)
        if not ran.ok:
            added.ok = False
            added.error = (ran.err.strip() or ran.out.strip() or f"exit code {ran.code}")
            _clear_leftovers(piece)
            return added
    try:
        _settle(piece)
    except RuntimeError as problem:
        added.ok, added.error = False, str(problem)
        _clear_leftovers(piece)
    return added


def reset(log: Callable[[str], None] = print) -> None:
    """Take every piece out again: the sandbox, the providers, the profiles and room/."""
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
    (settings.STATE_DIR / "door").unlink(missing_ok=True)
    log("The room is empty again")

