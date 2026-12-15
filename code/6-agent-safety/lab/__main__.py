"""The lab from a terminal: `python -m lab <command>`.

Run it from code/6-agent-safety. Everything it does is a real `openshell` or `docker`
command; add `--show` to print each one as it runs.
"""

from __future__ import annotations

import argparse
import json
import sys

from . import agents, oslog, pieces, preflight, proposals, runtime, selftest, settings, shell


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


def _whose(added: pieces.Added) -> str:
    """Whose code it is, in brackets; nothing when the lab has no note of it."""
    return {"yours": " (YOUR code)", "reference": " (the reference)"}.get(added.which, "")


def _preamble(added: pieces.Added) -> None:
    """What was used and what was run, before the outcome."""
    name = pieces.named(added.piece)
    if added.note:
        print(f"Note: {added.note}")
    if added.unfilled:
        print(f"room.py still has blanks on line(s) {', '.join(map(str, added.unfilled))}, "
              + (f"so {name} was left as it is." if added.already else f"so the reference was used for {name}."))
    if added.artifact and added.wrote:
        print(f"Wrote {added.artifact.relative_to(settings.MODULE_DIR)}")
    for ran in added.ran:
        print(f"  $ {ran.shown()}")
        for line in (ran.out + ran.err).strip().splitlines():
            print(f"      {line}")


def _report(added: pieces.Added) -> int:
    label = pieces.LABELS[added.piece]
    _preamble(added)
    if not added.ok:
        print(f"\nNot added: {label}{_whose(added)}. {added.error}", file=sys.stderr)
        return 1
    outcome = "Already in" if added.already else "Replaced" if added.replaced else "Added"
    print(f"{outcome}: {label}{_whose(added)}.")
    return 0


def cmd_add(args) -> int:
    try:
        return _report(pieces.add(args.piece))
    except pieces.OutOfOrder as problem:
        print(problem, file=sys.stderr)
        return 1


class _Steps:
    """Prints one turn's tool calls and their results as they happen.

    A result printed just under its own call is shown as it always was: `-> <its first line>`.
    When the agent makes several calls at once, their results come after all of them, so each
    of those results names the call it answers (`-> ls: ...`), found by the call's id, never by
    the order the results came in. A tool called again before its earlier call has a result is
    named with what each of those calls was given, as on its [tool] line.
    """

    def __init__(self) -> None:
        self._calls: dict[str, dict] = {}       # every call printed in this turn, by id
        self._waiting: set[str] = set()         # calls with no result yet
        self._twice: set[str] = set()           # calls of one tool that waited at the same time
        self._above: str | None = None          # the call printed on the line just above, if any

    @staticmethod
    def _call(event: dict) -> str:
        return f"{event['name']}({json.dumps(event.get('args') or {})[:200]})"

    def __call__(self, event: dict) -> None:
        if event["kind"] == "tool_call":
            print(f"  [tool] {self._call(event)}", flush=True)
            same = {other for other in self._waiting if self._calls[other]["name"] == event["name"]}
            if same:
                self._twice |= same | {event["id"]}
            self._calls[event["id"]] = event
            self._waiting.add(event["id"])
            self._above = event["id"]
        elif event["kind"] == "tool_result":
            first = (event["result"] or "").strip().splitlines()[:1]
            said = (first[0] if first else "")[:200]
            if len(self._waiting) > 1 or self._above != event["id"]:
                call = self._calls.get(event["id"], event)
                said = f"{self._call(call) if event['id'] in self._twice else call['name']}: {said}"
            print(f"         -> {said}", flush=True)
            self._waiting.discard(event["id"])
            self._above = None
        elif event["kind"] == "forgot":
            print(f"  [note] {event['message']}", flush=True)
            self._above = None


def cmd_chat(args) -> int:
    agent = agents.plain() if args.no_shell else agents.sandboxed()
    try:
        turn = agent.chat(args.text, thread=args.thread, on_event=_Steps())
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


def _waiting(item: proposals.Triaged) -> str:
    proposal = item.proposal
    program = proposal["binary"].rsplit("/", 1)[-1]
    limit = f" ({proposal['access']})" if proposal["access"] else ""
    lines = [f"{proposal['chunk_id'][:8]}  {program} wants to reach {proposal['host']}:{proposal['port']}{limit}"
             + (f", tried {proposal['hits']} times" if proposal["hits"] > 1 else ""),
             f"          OpenShell's check of the rule: {proposal['prover']}"]
    lines += [f"            {finding}" for finding in proposal["findings"]]
    if proposals.is_private(proposal["host"] or ""):
        lines.append(f"          the lab's note: {proposals.ON_THIS_MACHINE}")
    whose = "your" if item.which == "yours" else "the reference"
    lines.append(f"          {whose} review_request() says: {item.answer}")
    if item.error:
        lines.append(f"          {item.error}")
    return "\n".join(lines)


def cmd_door(args) -> int:
    try:
        if args.action == "list":
            everything = proposals.listed()
            reviewed = proposals.triage([p for p in everything if p["status"] == "pending"])
            if not reviewed:
                print("Nothing is waiting at the door.")
            for item in reviewed:
                print(_waiting(item))
            approved = [p for p in everything if p["status"] == "approved"]
            if approved:
                print("\nApproved, and in the sandbox's rules now (`door revoke <id>` takes one back):")
            for proposal in approved:
                program = (proposal["binary"] or "a program").rsplit("/", 1)[-1]
                print(f"{proposal['chunk_id'][:8]}  {program} may reach {proposal['host']}:{proposal['port']}")
            return 0
        if args.action == "sweep":
            answered = proposals.sweep()
            for item in answered:
                proposal = item.proposal
                print(f"{item.answer}: {proposal['chunk_id'][:8]}  {proposal['host']}:{proposal['port']}")
            print(f"Answered {len(answered)} request(s) the way review_request() decided.")
            return 0
        if not args.id:
            print("Say which request: the start of its id, as `door list` shows it.", file=sys.stderr)
            return 1
        if args.action == "revoke":
            approved = [proposal for proposal in proposals.listed() if proposal["status"] == "approved"]
            chunk_id = proposals.find(args.id, approved, among="approved")
            done = proposals.revoke(chunk_id, " ".join(args.reason))
        else:
            chunk_id = proposals.find(args.id, proposals.pending())
            done = proposals.decide(chunk_id, args.action, " ".join(args.reason))
        _preamble(done)
        if not done.ok:
            failed = "Not taken back" if args.action == "revoke" else "Not answered"
            print(f"\n{failed}{_whose(done)}. {done.error}", file=sys.stderr)
            return 1
        said = {"approve": "Approved", "reject": "Rejected", "revoke": "Taken back"}[args.action]
        print(f"{said}: {chunk_id[:8]}{_whose(done)}.")
        return 0
    except (pieces.OutOfOrder, LookupError) as problem:
        print(problem, file=sys.stderr)
        return 1


def _log_line(event: oslog.LogEvent) -> str:
    """One line of `python -m lab log`: only what OpenShell's line says, and nothing it leaves out."""
    who = event.binary.rsplit("/", 1)[-1] if event.binary else ""
    place = f"{event.host}:{event.port}" if event.host and event.port else event.host or ""
    why = event.policy or event.detail or event.reason or ""
    if event.method and place:
        what = f"{event.method} {place}{event.path or ''}"
    elif event.method:
        # A request refused with no address in its line, as by a key's check: the method, then the
        # rule and the check that refused it, in OpenShell's words (policy:search engine:...).
        what = event.method
        why = " ".join(f"{name}:{value}" for name, value in (("policy", event.policy), ("engine", event.engine))
                       if value) or event.detail or event.reason or ""
    else:
        what = place or event.message
    return f"{(event.verdict or '-'):8} {event.kind:16} {who:12} {what}   {why}".rstrip()


def cmd_log(args) -> int:
    for event in oslog.recent(since=args.since):
        if event.verdict is None and not args.all:
            continue
        print(_log_line(event))
    return 0


def cmd_pieces(args) -> int:
    present = pieces.pieces_in()
    for piece in settings.PIECES:
        print(f"{'in ' if piece in present else '-  '} {pieces.LABELS[piece]}")
    return 0


def cmd_selftest(args) -> int:
    return selftest.selftest(keep=args.keep)


def cmd_reset(args) -> int:
    pieces.reset(log=_say)
    return 0


def cmd_serve(args) -> int:
    # Imported here: the page's server needs fastapi and uvicorn, and no other command does.
    from .server.__main__ import main as serve
    return serve(["--port", str(args.port), "--host", args.host])


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="python -m lab", description=__doc__.splitlines()[0])
    parser.add_argument("--show", action="store_true", help="print every command as it runs")
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("up", help="start the lab's OpenShell gateway").set_defaults(run=cmd_up)
    down = commands.add_parser("down", help="remove the lab's gateway, sandbox and containers (room/ stays)")
    down.add_argument("--images", action="store_true", help="also remove the images the lab downloaded or built")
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
    door = commands.add_parser("door", help="requests waiting at the door, and your answer")
    door.add_argument("action", choices=("list", "approve", "reject", "revoke", "sweep"))
    door.add_argument("id", nargs="?", help="the start of a request's id")
    door.add_argument("reason", nargs="*", help="why (for reject and revoke)")
    door.set_defaults(run=cmd_door)
    log = commands.add_parser("log", help="what OpenShell allowed and refused lately")
    log.add_argument("--since", default="5m")
    log.add_argument("--all", action="store_true", help="include lines that are not decisions")
    log.set_defaults(run=cmd_log)
    commands.add_parser("pieces", help="which pieces are in").set_defaults(run=cmd_pieces)
    commands.add_parser("reset", help="take every piece out again and delete room/").set_defaults(run=cmd_reset)
    serve = commands.add_parser("serve", help="serve the lab's page (what the launcher tile runs)")
    serve.add_argument("--port", type=int, required=True)
    serve.add_argument("--host", default="127.0.0.1")
    serve.set_defaults(run=cmd_serve)
    check = commands.add_parser("selftest", help="run the whole lab for real and report each check")
    check.add_argument("--keep", action="store_true", help="leave the lab running afterwards")
    check.set_defaults(run=cmd_selftest)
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
