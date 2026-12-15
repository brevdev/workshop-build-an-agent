"""`python -m lab.server` as a process of its own, serving a quiet lab: the lab's own app with a page
of its own, whose engine, relay and terminal read and run nothing.

The tests run this file with `--port N` and M6LAB_STATE_DIR set, and QUIET_SITE naming the page's
folder (test_server_handover.py). Quiet is also what the tests' own in-process servers serve.
"""

import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))


class Quiet:
    """The engine, the relay to the agents and the terminal of a lab that reads nothing and runs
    nothing. It notes that its app started it and let go of it."""

    session = None
    busy = None

    def __init__(self) -> None:
        self.started = self.stopped = False

    async def start(self) -> None:
        self.started = True

    async def stop(self) -> None:
        self.stopped = True

    async def close(self) -> None:
        pass


def quiet_lab(site: Path):
    """The lab's app, with a quiet lab behind it: what a start makes in the lab's place."""
    from lab.server import app as lab_app

    quiet = Quiet()
    return lab_app.create_app(engine=quiet, site=site, broker=quiet, terminal=quiet)


if __name__ == "__main__":
    from lab.server import __main__ as serving

    serving._lab = lambda: quiet_lab(Path(os.environ["QUIET_SITE"]))
    sys.exit(serving.main(sys.argv[1:]))
