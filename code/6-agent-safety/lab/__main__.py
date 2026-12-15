"""The lab from a terminal: `python -m lab <command>`.

Run it from code/6-agent-safety. Everything it does is a real `openshell` or `docker`
command; add `--show` to print each one as it runs.
"""

from __future__ import annotations

import argparse
import json
import sys

from . import preflight, runtime, shell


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
