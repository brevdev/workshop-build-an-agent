"""One lab server on a machine, and the stand-in that a second start becomes.

The launcher starts `python -m lab.server --port N` each time its tile is opened, and again each
time a refresh of JupyterLab brings the tile's tab back. Two lab servers would each keep a session
of their own: a page reopened in the second would show an empty chat and nothing of what got out,
though the room is the same, and both would follow the sandbox's log and sweep the door.

So the lab's server records itself in the lab's folder: its process, its port, and the token it
made as it started (app.state.token), which it answers GET /api/server with. A start that finds the
recorded server answering serves no lab. It listens on its own port, which the launcher waits for,
and its page sends the browser to the lab's server through the launcher's proxy. Each time its page
is asked for it looks again, and once the lab's server no longer answers, it becomes the lab's
server itself, on its own port.

The record is looked at and written under a lock on a file in the lab's folder (fcntl.flock: the
system lets go of it when the process ends, however it ends), so that two starts at once cannot
both serve the lab. A lab's folder that cannot be written means no record and no stand-in: each
start serves the lab, as before.
"""

from __future__ import annotations

import asyncio
import fcntl
import html
import http.client
import json
import logging
import os
from collections.abc import Callable
from dataclasses import asdict, dataclass
from types import SimpleNamespace
from typing import IO, Any

from .. import settings

_log = logging.getLogger(__name__)

RECORD_NAME = "server.json"         # the lab's server: its process, its port and its token
LOCK_NAME = "server.lock"           # held while a start looks at the record, and writes it
TOKEN_PATH = "/api/server"          # where the lab's server answers with its token
ANSWER_S = 2.0                      # how long the recorded server has to answer with it
# Where the recorded server is asked: where the launcher's proxy reaches a port on this machine (it
# asks for localhost), and so where the browser would reach it, whatever address the record names.
REACHED_AT = "127.0.0.1"

# The stand-in's page, and its link.
ALREADY_OPEN = "The OpenShell Lab is already open. Taking you to it."
OPEN_IT = "Open the OpenShell Lab"
# The stand-in's answer to anything but its page, so that a page left open on its port fails plainly.
NOT_HERE = "This address does not serve the OpenShell Lab: reload the page to be taken to it."

# The server's log.
SENDING = "The lab's server runs on port %d already: this process, on port %d, sends the page's visitors there."
TAKING_OVER = "The lab's server on port %d no longer answers: this process serves the lab on port %d now."
UNRECORDED = ("The lab's folder %s cannot be written: this server keeps no record of itself there, so "
              "another start will serve the lab beside it.")

_PAGES = ("/", "/index.html")


@dataclass(frozen=True)
class Record:
    """The lab's server as the lab's folder records it."""

    pid: int
    port: int
    token: str
    host: str = "127.0.0.1"


# The record, and its lock.


def take() -> IO | None:
    """Take the lock on the record, waiting while another process holds it, and return its file:
    closing the file lets go of the lock, as does the end of the process. None, holding nothing,
    when the lab's folder cannot be written."""
    try:
        settings.STATE_DIR.mkdir(parents=True, exist_ok=True)
        lock = open(settings.STATE_DIR / LOCK_NAME, "a")
    except OSError:
        return None
    try:
        fcntl.flock(lock, fcntl.LOCK_EX)
    except OSError:
        lock.close()
        return None
    return lock


def recorded() -> Record | None:
    """The lab's server as its record says, or None when there is no record that can be read."""
    try:
        data = json.loads((settings.STATE_DIR / RECORD_NAME).read_text())
        found = Record(pid=int(data["pid"]), port=int(data["port"]), token=str(data["token"]),
                       host=str(data.get("host") or "127.0.0.1"))
    except (OSError, ValueError, KeyError, TypeError, AttributeError):
        return None
    return found if 0 < found.port < 65536 else None


def record(port: int, host: str, token: str) -> bool:
    """Record this process as the lab's server. Called with the lock held. Says whether it could:
    with no record, the lab is served as before."""
    path = settings.STATE_DIR / RECORD_NAME
    fresh = path.with_name(f"{RECORD_NAME}.new")
    try:
        fresh.write_text(json.dumps(asdict(Record(os.getpid(), port, token, host))) + "\n")
        os.replace(fresh, path)
    except OSError:
        return False
    return True


def forget(token: str) -> None:
    """As the lab's server stops: remove the record, if it is still this server's."""
    lock = take()
    if lock is None:
        return
    with lock:
        found = recorded()
        if found is not None and found.token == token:
            try:
                (settings.STATE_DIR / RECORD_NAME).unlink()
            except OSError:
                pass


def answers(found: Record) -> bool:
    """Whether the server the record names answers on its port, where the browser would reach it
    (REACHED_AT), with the record's token, within about ANSWER_S. Nothing there, a stand-in, or
    another program that has the port now: no."""
    connection = http.client.HTTPConnection(REACHED_AT, found.port, timeout=ANSWER_S)
    try:
        connection.request("GET", TOKEN_PATH, headers={"Connection": "close"})
        answer = connection.getresponse()
        said = json.loads(answer.read(4096)) if answer.status == 200 else None
    except (OSError, http.client.HTTPException, ValueError):
        return False
    finally:
        connection.close()
    return isinstance(said, dict) and said.get("token") == found.token


def running() -> Record | None:
    """The lab's server, if the record names one that answers. Called with the lock held."""
    found = recorded()
    return found if found is not None and answers(found) else None


# The stand-in.


class StandIn:
    """The app of a start that found the lab's server answering: it serves no lab.

    Its page sends the browser to the lab's server, and anything else is a 404 that says so in a
    sentence, so that a page left open on this port fails plainly and never half works. Each time
    its page is asked for, it looks at the record again: once the lab's server no longer answers,
    this process becomes the lab's server on its own port (`lab` makes the lab's app), records
    itself, and from then on answers as the lab's server does.
    """

    def __init__(self, port: int, host: str, found: Record, lab: Callable[[], Any]) -> None:
        self.port, self.host = port, host
        self.sends_to = found.port              # the port of the lab's server
        self.lab: Any = None                    # the lab's app, once this process serves the lab
        self._make_lab = lab
        self._own = SimpleNamespace(closing=asyncio.Event())
        self._looking = asyncio.Lock()          # one look at the record at a time
        self._stop = asyncio.Event()            # the lab's app ends when it is set
        self._lab_lifespan: asyncio.Task | None = None
        _log.info(SENDING, self.sends_to, port)

    @property
    def state(self) -> Any:
        """What the server sets as it is asked to stop (`closing`, lab/server/__main__.py) and
        reads the token from as it ends: the lab's app's, once this process serves the lab."""
        return self.lab.state if self.lab is not None else self._own

    async def __call__(self, scope, receive, send) -> None:
        if scope["type"] == "lifespan":
            await self._server_lifespan(receive, send)
            return
        if self.lab is None and _asks_for_page(scope):
            to = await self._look()
            if to is not None:
                await _answer(scope, send, 200, _page(to, scope.get("query_string", b"")),
                              "text/html; charset=utf-8")
                return
        if self.lab is not None:
            await self.lab(scope, receive, send)
            return
        await _refuse(scope, receive, send)

    async def _look(self) -> int | None:
        """Look at the record again: the port of the lab's server, if it answers; None once this
        process serves the lab itself."""
        async with self._looking:
            if self.lab is not None:
                return None
            lock = await asyncio.to_thread(take)
            try:
                found = await asyncio.to_thread(running) if lock is not None else None
                if found is not None:
                    if found.port != self.sends_to:
                        self.sends_to = found.port
                        _log.info(SENDING, found.port, self.port)
                    return found.port
                await self._become_the_lab(record_it=lock is not None)
                return None
            finally:
                if lock is not None:
                    lock.close()

    async def _become_the_lab(self, record_it: bool) -> None:
        """Serve the lab on this port: its app starts as uvicorn would start it, and the record
        names this process before anyone else may look at it."""
        lab = self._make_lab()
        started = asyncio.get_running_loop().create_future()
        self._lab_lifespan = asyncio.create_task(self._run_lab(lab, started))
        await started
        if not record_it or not record(self.port, self.host, lab.state.token):
            _log.warning(UNRECORDED, settings.STATE_DIR)
        self.lab = lab
        _log.info(TAKING_OVER, self.sends_to, self.port)

    async def _run_lab(self, lab: Any, started: asyncio.Future) -> None:
        """The lab's app's own start and end: it starts now, and ends as this server stops."""
        try:
            async with lab.router.lifespan_context(lab):
                started.set_result(None)
                await self._stop.wait()
        except Exception as problem:
            if started.done():
                raise
            started.set_exception(problem)

    async def _server_lifespan(self, receive, send) -> None:
        """The server's own start and end. There is nothing to do at the start; at the end, the
        lab's app is let go of, if this process serves the lab."""
        while True:
            message = await receive()
            if message["type"] == "lifespan.startup":
                await send({"type": "lifespan.startup.complete"})
            elif message["type"] == "lifespan.shutdown":
                if self._lab_lifespan is not None:
                    self._stop.set()
                    try:
                        await self._lab_lifespan
                    except Exception:
                        _log.exception("The lab's server did not let go of everything as it stopped")
                await send({"type": "lifespan.shutdown.complete"})
                return


def _asks_for_page(scope) -> bool:
    return scope["type"] == "http" and scope["method"] in ("GET", "HEAD") and scope["path"] in _PAGES


def _page(port: int, query: bytes) -> bytes:
    """The stand-in's page. The launcher's proxy serves each port at <base>/proxy/<port>/, so from
    this page ../<port>/ is the lab's server; the page's own query (?room=3d) goes along."""
    target = f"../{port}/" + (f"?{query.decode('latin-1')}" if query else "")
    # As a string in the script, where nothing in it can end the script or begin markup.
    literal = json.dumps(target).replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026")
    return _PAGE.format(said=html.escape(ALREADY_OPEN), href=html.escape(target), link=html.escape(OPEN_IT),
                        target=literal).encode()


async def _answer(scope, send, status: int, body: bytes, kind: str) -> None:
    await send({"type": "http.response.start", "status": status, "headers": _headers(body, kind)})
    await send({"type": "http.response.body", "body": b"" if scope["method"] == "HEAD" else body})


async def _refuse(scope, receive, send) -> None:
    """Anything but the page: a 404 that says so in a sentence. A WebSocket gets the same 404
    instead of opening, where the server can send one, and is refused before it opens where not."""
    body = json.dumps({"detail": NOT_HERE}).encode()
    if scope["type"] == "websocket":
        await receive()                         # its request to open
        if "websocket.http.response" in scope.get("extensions", {}):
            await send({"type": "websocket.http.response.start", "status": 404,
                        "headers": _headers(body, "application/json")})
            await send({"type": "websocket.http.response.body", "body": body})
        else:
            await send({"type": "websocket.close", "code": 1008})
        return
    await _answer(scope, send, 404, body, "application/json")


def _headers(body: bytes, kind: str) -> list[tuple[bytes, bytes]]:
    return [(b"content-type", kind.encode()), (b"content-length", str(len(body)).encode()),
            (b"cache-control", b"no-store")]


_PAGE = """<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>OpenShell Lab</title>
<style>
  :root {{ color-scheme: dark; }}
  body {{ margin:0; min-height:100vh; display:flex; align-items:center; justify-content:center;
         background:#0c0c0c; color:#e8e8e8; padding:24px;
         font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif; }}
  .card {{ max-width:560px; padding:32px 40px; background:#151515; border:1px solid #2a2a2a;
          border-radius:14px; }}
  p {{ margin:0 0 14px; color:#c6c6c6; font-size:15px; line-height:1.6; }}
  p:last-child {{ margin:0; }}
  a {{ color:#76b900; }}
</style></head>
<body><div class="card">
  <p>{said}</p>
  <p><a href="{href}">{link}</a></p>
</div>
<script>
  // First, this tab keeps the address of its own stand-in, which runs for as long as the tab is
  // open: once the lab's server it is sent to has stopped, the page goes back here (the client
  // reads what follows "m6lab:"), and the stand-in becomes the lab's server.
  window.name = "m6lab:" + location.href;
  location.replace({target});
</script>
</body></html>
"""
