"""Serve the lab: `python -m lab.server --port N`, which the launcher tile runs (start_lab.sh).

One process serves the page, its API and its streams on 127.0.0.1: the launcher's proxy is the
way in. Any other address is refused unless M6LAB_ALLOW_REMOTE=1 asks for it by name, because
whoever reaches this port can change the lab.

One lab server serves the lab on a machine. A start that finds it running serves no lab: it only
sends its visitors there, and serves the lab itself once that server is gone (handover.py).
"""

import argparse
import asyncio
import logging
import logging.handlers
import os
import sys
from typing import IO

import uvicorn

from .. import settings, shell
from . import handover

# This machine's own names: only what runs on it can reach a server that listens there.
LOCAL = ("127.0.0.1", "localhost", "::1")
ALLOW_REMOTE = "M6LAB_ALLOW_REMOTE"
# The server's own log, beside the lab's other state: what the tile's page cannot show.
LOG_NAME = "server.log"
LOG_BYTES = 1_000_000
# Libraries that log a line for each request: every message to an agent, and every call the
# lab relays to the model. Their warnings are kept.
PER_REQUEST = ("httpx", "httpcore")


class _Server(uvicorn.Server):
    """uvicorn's server, which tells the page's open streams first when it is asked to stop.

    A server that stops waits for every connection to close, and an event stream never closes
    by itself: without this, Ctrl-C (or the launcher's signal) would wait for the page to go.

    The lab's server holds the lock on the lab's server record (handover.py) from the look at it
    until it answers on its port: a start that looks meanwhile waits, and then finds it answering.
    """

    def __init__(self, config: uvicorn.Config, lock: IO | None = None) -> None:
        super().__init__(config)
        self._lock = lock

    async def startup(self, sockets=None) -> None:
        await super().startup(sockets=sockets)
        self._unlock()

    async def shutdown(self, sockets=None) -> None:
        await super().shutdown(sockets=sockets)
        # Here and not only after run(): uvicorn hands a signal that stopped it (the launcher's
        # SIGTERM) back to the process as it returns, and the process then ends at once.
        await asyncio.to_thread(self.let_go)

    def let_go(self) -> None:
        """As the server ends: the lock, if it is held still, and the record, if it is this
        server's."""
        self._unlock()
        token = getattr(self.config.app.state, "token", None)
        if token:
            handover.forget(token)

    def _unlock(self) -> None:
        if self._lock is not None:
            self._lock.close()
            self._lock = None

    def handle_exit(self, sig, frame) -> None:
        closing = self.config.app.state.closing
        try:
            # A signal's handler runs in the loop's thread, between two of its steps: the
            # loop is told the safe way, and woken.
            asyncio.get_running_loop().call_soon_threadsafe(closing.set)
        except RuntimeError:                    # no loop is running: nothing is waiting either
            closing.set()
        super().handle_exit(sig, frame)


class _Masked(logging.Formatter):
    """A log line with every key the lab knows masked, tracebacks and all."""

    def format(self, record: logging.LogRecord) -> str:
        return shell.mask(super().format(record))


def _handlers() -> list[logging.Handler]:
    """Where the server's log goes: the terminal it was started from, and a file in the lab's
    own folder when that folder can be written."""
    handlers: list[logging.Handler] = [logging.StreamHandler()]
    try:
        settings.STATE_DIR.mkdir(parents=True, exist_ok=True)
        handlers.append(logging.handlers.RotatingFileHandler(
            settings.STATE_DIR / LOG_NAME, maxBytes=LOG_BYTES, backupCount=1, encoding="utf-8"))
    except OSError:
        pass
    layout = _Masked("%(asctime)s %(levelname)s %(name)s: %(message)s")
    for handler in handlers:
        handler.setFormatter(layout)
    return handlers


def _log() -> None:
    logging.basicConfig(level=logging.INFO, handlers=_handlers(), force=True)
    for name in PER_REQUEST:
        logging.getLogger(name).setLevel(logging.WARNING)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(prog="python -m lab.server", description=__doc__.splitlines()[0])
    parser.add_argument("--port", type=int, required=True, help="the port to listen on")
    parser.add_argument("--host", default="127.0.0.1",
                        help=f"the address to listen on (default 127.0.0.1; any other needs {ALLOW_REMOTE}=1)")
    args = parser.parse_args(argv)
    if args.host not in LOCAL and os.environ.get(ALLOW_REMOTE) != "1":
        print(f"The lab's server listens on 127.0.0.1 only, and was asked for {args.host}. Whoever "
              f"reaches its port can change the lab, so any other address must be asked for by "
              f"name: set {ALLOW_REMOTE}=1 and run it again.", file=sys.stderr)
        return 2
    _log()
    server = _server(args.host, args.port)
    try:
        server.run()
    finally:
        server.let_go()
    return 0


def _server(host: str, port: int) -> _Server:
    """The server this process runs on its port: the lab's, or a stand-in while the lab's server
    that the lab's folder records answers on its own port (handover.py)."""
    lock = handover.take()
    try:
        found = handover.running() if lock is not None else None
        if found is None:
            app = _lab()
            if lock is None or not handover.record(port, host, app.state.token):
                logging.getLogger(__name__).warning(handover.UNRECORDED, settings.STATE_DIR)
            return _Server(_config(app, host, port), lock=lock)
    except BaseException:
        if lock is not None:
            lock.close()
        raise
    lock.close()
    return _Server(_config(handover.StandIn(port, host, found, _lab), host, port))


def _lab():
    """The lab's app, imported only here: a stand-in serves no lab, and needs none of it."""
    from .app import create_app
    return create_app()


def _config(app, host: str, port: int) -> uvicorn.Config:
    # proxy_headers=False: who a request comes from is the address it connects from, never a
    # header's say-so. No access log: the page's stream and its looks at the terminal would
    # fill it.
    return uvicorn.Config(app, host=host, port=port, log_level="warning", access_log=False,
                          proxy_headers=False)


if __name__ == "__main__":
    sys.exit(main())
