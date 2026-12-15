"""'The real thing behind it': the text the page shows under each piece of the room.

It is what a person would check to see that the piece is real: whose code built it, the file
that code wrote, and (once the piece was added from this page) each command with what it
printed. Before a piece is in, it says which exercise builds it.
"""

from __future__ import annotations

from .. import pieces, settings, shell
from ..pieces import Added
from ..shell import Ran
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


def whose_line(piece: str, which: str | None, unfilled: list[int] | tuple[int, ...] = (),
               did: str = "built this piece") -> str:
    """The first line: whose code it was."""
    exercise = EXERCISE[piece]
    if which == "yours":
        return f"# YOUR code (room.py, Exercise {exercise}) {did}."
    if which == "reference":
        if len(unfilled) > 1:
            blanks = f"room.py still has blanks on lines {', '.join(map(str, unfilled))}"
        elif unfilled:
            blanks = f"room.py still has a blank on line {unfilled[0]}"
        else:
            blanks = f"Exercise {exercise} of room.py was not finished"
        return f"# The reference (room.answers.py) {did}: {blanks}."
    return "# This piece is in. The lab has no note of whose code built it."


def the_file(piece: str, text: str | None) -> str:
    """The file the piece wrote, under its path; empty for a piece that writes none."""
    name = pieces.FILES.get(piece)
    if not name or not text:
        return ""
    return f"# {settings.ROOM_DIR.name}/{name}\n{text.rstrip()}"


def commands(ran: list[Ran]) -> str:
    """Each command as a person would type it, with what it printed under it, indented."""
    lines = []
    for command in ran:
        lines.append(f"$ {command.shown()}")
        lines += [f"    {line}" for line in (command.out + command.err).strip().splitlines()]
        if not command.ok:
            lines.append(f"    [exit {command.code}]")
    return "\n".join(lines)


def _comment(text: str) -> str:
    return "\n".join(f"# {line}".rstrip() for line in text.strip().splitlines())


def standing(piece: str, which: str | None, text: str | None) -> str:
    """The text behind a piece that was in when the lab looked (it was added before this page
    was opened, or from a terminal): whose code, the file, and where its commands are kept."""
    parts = [whose_line(piece, which), the_file(piece, text),
             f"# The commands that built it, with what they printed, are in {LOG}."]
    return "\n\n".join(part for part in parts if part)


def after(added: Added) -> str:
    """The text behind a piece once the page has added it, or tried to: whose code ran, the
    file it wrote, each command with what it printed, and how it ended."""
    which = added.which if added.which in ("yours", "reference") else None
    did = "built this piece" if added.ok else "was tried for this piece"
    first = whose_line(added.piece, which, added.unfilled, did) if (added.ok or which) else (
        "# The lab could not tell whose code this is.")
    if added.note:
        first += "\n" + _comment(added.note)
    if not added.ok:
        ending = _comment(f"Not added. {added.error or 'It failed without saying why.'}")
    elif added.already:
        ending = ("# Nothing ran this time: the piece was in already, and room.py returns the "
                  "same thing.")
    elif added.replaced:
        ending = "# This took the place of what was in before."
    else:
        ending = ""
    parts = [first, the_file(added.piece, added.yaml), commands(added.ran), ending]
    return shell.mask("\n\n".join(part for part in parts if part))


def the_door(which: str | None, unfilled: list[int], note: str | None, ran: list[Ran]) -> str:
    """The text behind the door: whose code answers at it, and the answers given so far, each
    as the command that was run."""
    first = whose_line("door", which if which in ("yours", "reference") else "reference", unfilled,
                       "answers at the door")
    if note:
        first += "\n" + _comment(note)
    first += ("\n# review_request() sees each request first: it may refuse it, approve it, or "
              "leave it to you.\n# door_commands() turns an answer into the command OpenShell runs.")
    return shell.mask(f"{first}\n\n{commands(ran) or '# No answer has been given at the door yet.'}")
