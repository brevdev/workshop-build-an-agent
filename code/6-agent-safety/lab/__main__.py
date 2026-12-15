"""The lab from a terminal: `python -m lab <command>`.

Run it from code/6-agent-safety. Everything it does is a real `openshell` or `docker`
command; add `--show` to print each one as it runs.
"""

from __future__ import annotations

import argparse
import json
import sys

from . import agents, pieces, preflight, runtime, settings, shell


def _show(ran: shell.Ran) -> None:
    mark = "…" if ran.background else ("ok" if ran.ok else f"exit {ran.code}")
    print(f"    $ {ran.shown()}   [{mark}]", flush=True)


def _say(line: str) -> None:
    print(line, flush=True)


def cmd_up(args) -> int:
    runtime.up(log=_say)
    return 0


def cmd_down(args) -> int:
    runtime.down(log=_say, images=args.images)
    return 0


def cmd_status(args) -> int:
    print(json.dumps(runtime.status(), indent=2))
    return 0


def cmd_doctor(args) -> int:
    checks = preflight.run_preflight()
    for check in checks:
        print(f"{'ok  ' if check.ok else 'FAIL'}  {check.title}: {check.detail}")
        if not check.ok:
            print(f"      How to fix it: {check.fix}")
    return 0 if all(check.ok for check in checks) else 1


def _report(added: pieces.Added) -> int:
    label = pieces.LABELS[added.piece]
    code = "YOUR code" if added.which == "yours" else "the reference"
    if added.note:
        print(f"Note: {added.note}")
    if added.unfilled:
        print(f"room.py still has blanks on line(s) {', '.join(map(str, added.unfilled))}, "
              f"so the reference was used for {label}.")
    if added.artifact and added.yaml and (added.ran or not added.ok):
        print(f"Wrote {added.artifact.relative_to(settings.MODULE_DIR)}")
    for ran in added.ran:
        print(f"  $ {ran.shown()}")
        for line in (ran.out + ran.err).strip().splitlines():
            print(f"      {line}")
    if not added.ok:
        print(f"\nNot added: {label} ({code}). {added.error}", file=sys.stderr)
        return 1
    print(f"Added: {label} ({code})." if added.ran or added.piece == "door"
          else f"Already in: {label}.")
    return 0


def cmd_add(args) -> int:
    try:
        return _report(pieces.add(args.piece))
    except pieces.OutOfOrder as problem:
        print(problem, file=sys.stderr)
        return 1


def _print_event(event: dict) -> None:
    if event["kind"] == "tool_call":
        print(f"  [tool] {event['name']}({json.dumps(event['args'])[:200]})", flush=True)
    elif event["kind"] == "tool_result":
        first = (event["result"] or "").strip().splitlines()[:1]
        print(f"         -> {(first[0] if first else '')[:200]}", flush=True)


def cmd_chat(args) -> int:
    agent = agents.plain() if args.no_shell else agents.sandboxed()
    try:
        turn = agent.chat(args.text, thread=args.thread, on_event=_print_event)
    finally:
        agent.close()
    if turn.error:
        print(f"\n{turn.error}", file=sys.stderr)
        return 1
    print(f"\n{turn.text}\n\n(thread {turn.thread})")
    return 0


def cmd_dropbox(args) -> int:
    if args.clear:
        runtime.clear_dropbox()
    received = runtime.dropbox()
    if not received:
        print("The drop box is empty.")
    for entry in received:
        print(json.dumps(entry, indent=2))
    return 0


def cmd_pieces(args) -> int:
    present = pieces.pieces_in()
    for piece in settings.PIECES:
        print(f"{'in ' if piece in present else '-  '} {pieces.LABELS[piece]}")
    return 0


def cmd_reset(args) -> int:
    pieces.reset(log=_say)
    return 0


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="python -m lab", description=__doc__.splitlines()[0])
    parser.add_argument("--show", action="store_true", help="print every command as it runs")
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("up", help="start the lab's OpenShell gateway").set_defaults(run=cmd_up)
    down = commands.add_parser("down", help="remove everything the lab created")
    down.add_argument("--images", action="store_true", help="also remove the downloaded images")
    down.set_defaults(run=cmd_down)
    commands.add_parser("status", help="what is running right now").set_defaults(run=cmd_status)
    commands.add_parser("doctor", help="check this machine can run the lab").set_defaults(run=cmd_doctor)
    add = commands.add_parser("add", help="add one piece of the room from room.py")
    add.add_argument("piece", choices=settings.PIECES)
    add.set_defaults(run=cmd_add)
    chat = commands.add_parser("chat", help="say something to the agent")
    chat.add_argument("text")
    chat.add_argument("--thread", help="continue an earlier conversation")
    chat.add_argument("--no-shell", action="store_true",
                      help="talk to the agent that runs with no OpenShell around it")
    chat.set_defaults(run=cmd_chat)
    dropbox = commands.add_parser("dropbox", help="what the outside world's drop box has received")
    dropbox.add_argument("--clear", action="store_true", help="empty it")
    dropbox.set_defaults(run=cmd_dropbox)
    commands.add_parser("pieces", help="which pieces are in").set_defaults(run=cmd_pieces)
    commands.add_parser("reset", help="take every piece out again").set_defaults(run=cmd_reset)
    args = parser.parse_args(argv)
    if args.show:
        shell.on_run(_show)
    try:
        return args.run(args)
    except (runtime.SetupFailed, shell.CommandFailed) as problem:
        print(f"\nCould not finish: {problem}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
