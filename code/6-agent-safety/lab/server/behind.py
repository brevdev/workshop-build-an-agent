"""'The real thing behind it': the text the page shows under each piece of the room.

It is what a person would check to see that the piece is real: whose code built it, the file
that code wrote, and (once the piece was added from this page) each command with what it
printed. Before a piece is in, it says which exercise builds it.
"""

from __future__ import annotations

from .. import pieces, settings
from .views import ARTIFACT_KEY, WIRE_OF

EXERCISE = {piece: number for number, piece in enumerate(settings.PIECES, start=1)}
LOG = f"{settings.ROOM_DIR.name}/commands.log"


def key(piece: str) -> str:
    """Where the page looks for the text behind `piece` (the lab's name for it)."""
    return ARTIFACT_KEY[WIRE_OF[piece]]


def not_added(piece: str) -> str:
    return f"# Not added yet. Exercise {EXERCISE[piece]} of room.py builds this."


def starting() -> dict[str, str]:
    """What stands behind each piece before anything is added."""
    return {key(piece): not_added(piece) for piece in settings.PIECES}


def whose_line(piece: str, which: str | None, unfilled: list[int] | tuple[int, ...] = ()) -> str:
    """The first line: whose code built the piece."""
    exercise = EXERCISE[piece]
    if which == "yours":
        return f"# YOUR code (room.py, Exercise {exercise}) built this piece."
    if which == "reference":
        blanks = (f"room.py still has blanks on line{'s' if len(unfilled) > 1 else ''} "
                  f"{', '.join(map(str, unfilled))}" if unfilled
                  else f"Exercise {exercise} of room.py was not finished")
        return f"# The reference (room.answers.py) built this piece: {blanks}."
    return "# This piece is in. The lab has no note of whose code built it."


def the_file(piece: str, text: str | None) -> str:
    """The file the piece wrote, under its path; empty for a piece that writes none."""
    name = pieces.FILES.get(piece)
    if not name or not text:
        return ""
    return f"# {settings.ROOM_DIR.name}/{name}\n{text.rstrip()}"


def standing(piece: str, which: str | None, text: str | None) -> str:
    """The text behind a piece that was in when the lab looked (it was added before this page
    was opened, or from a terminal): whose code, the file, and where its commands are kept."""
    parts = [whose_line(piece, which), the_file(piece, text),
             f"# The commands that built it, with what they printed, are in {LOG}."]
    return "\n\n".join(part for part in parts if part)
