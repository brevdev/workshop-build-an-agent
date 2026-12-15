"""Load the learner's exercises, one piece at a time.

A piece whose exercise is finished runs from the learner's file (`room.py`). A piece that
still has blanks, or a file that does not run, falls back to the reference, and the lab
says so. The file is read again on every load, so an edit counts the next time a piece is
added.
"""

from __future__ import annotations

import ast
import importlib.util
import itertools
from dataclasses import dataclass, field
from pathlib import Path
from types import ModuleType

from . import settings

# The functions each piece is made of, in exercise order.
FUNCTIONS: dict[str, tuple[str, ...]] = {
    "sandbox": ("sandbox_policy", "sandbox_commands"),
    "model": ("model_profile", "model_commands"),
    "tools": ("tools_policy", "tools_commands"),
    "keys": ("search_key_profile", "keys_commands"),
    "door": ("review_request", "door_commands"),
}

_loads = itertools.count()


@dataclass
class Source:
    """Where a piece's code comes from this time."""

    module: ModuleType
    which: str                              # "yours" or "reference"
    unfilled: list[int] = field(default_factory=list)   # lines in room.py that are still blank
    error: str | None = None                # why the learner's file could not be used


def _import(path: Path) -> ModuleType:
    spec = importlib.util.spec_from_file_location(f"m6lab_room_{next(_loads)}", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def _functions(tree: ast.Module) -> dict[str, ast.FunctionDef]:
    return {node.name: node for node in tree.body if isinstance(node, ast.FunctionDef)}


def _blank_lines(function: ast.FunctionDef) -> list[int]:
    return sorted({node.lineno for node in ast.walk(function)
                   if isinstance(node, ast.Constant) and node.value is Ellipsis})


def _needed(name: str, functions: dict[str, ast.FunctionDef], seen: set[str]) -> set[str]:
    """`name` and every function in the file it calls, directly or not."""
    if name in seen or name not in functions:
        return seen
    seen.add(name)
    for node in ast.walk(functions[name]):
        if isinstance(node, ast.Call) and isinstance(node.func, ast.Name):
            _needed(node.func.id, functions, seen)
    return seen


def _blanks_for(piece: str, tree: ast.Module) -> list[int]:
    functions = _functions(tree)
    needed: set[str] = set()
    for name in FUNCTIONS[piece]:
        _needed(name, functions, needed)
    return sorted({line for name in needed for line in _blank_lines(functions[name])})


def blanks_by_exercise(path: Path) -> dict[int, list[int]]:
    """Exercise number -> the lines of its own functions that are still blank."""
    functions = _functions(ast.parse(path.read_text()))
    return {
        number: sorted({line for name in names if name in functions
                        for line in _blank_lines(functions[name])})
        for number, names in enumerate(FUNCTIONS.values(), start=1)
    }


def load(piece: str) -> Source:
    """The code to use for `piece` right now: the learner's if it is finished, else the reference."""
    if piece not in FUNCTIONS:
        raise ValueError(f"unknown piece {piece!r}; the pieces are {', '.join(FUNCTIONS)}")

    def reference(unfilled: list[int] | None = None, error: str | None = None) -> Source:
        return Source(_import(settings.REFERENCE_FILE), "reference", unfilled or [], error)

    path = settings.ROOM_FILE
    try:
        tree = ast.parse(path.read_text())
    except FileNotFoundError:
        return reference(error=f"{path.name} is missing, so the reference is used.")
    except SyntaxError as problem:
        return reference(error=f"{path.name} has a mistake on line {problem.lineno}: {problem.msg}")

    missing = [name for name in FUNCTIONS[piece] if name not in _functions(tree)]
    if missing:
        return reference(error=f"{path.name} has no function called {missing[0]}().")
    unfilled = _blanks_for(piece, tree)
    if unfilled:
        return reference(unfilled=unfilled)
    try:
        return Source(_import(path), "yours")
    except Exception as problem:            # the learner's file ran and failed
        return reference(error=f"{path.name} stopped with {type(problem).__name__}: {problem}")
