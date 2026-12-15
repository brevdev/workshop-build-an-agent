"""The lab's app: the page's API, the stream of what changes, the terminal's routes and the page
itself, served by one process on the launcher tile's port.

create_app() puts the lab's parts together: the session and its bus, the engine that changes the
real lab and reads it back, the relay to the two agents, and the terminal. The routes do nothing
of their own: each passes a request on to one of those and says how it went.

A change answers once it is done (a piece is in, a rule is loaded), so that the page has a
definite answer to show; what happens meanwhile comes on the stream. Only setting the lab up
again is begun and not waited for: it can take minutes.

Every refusal is `{"detail": "<a sentence>"}`: 409 for what cannot be done right now, 404 for
what is no longer there, 422 for a request the lab cannot read, 502 for a piece that OpenShell
did not take, and 500, in a sentence too, for a mistake of the server's own, after which it
goes on.
"""

import asyncio
import html
import logging
import secrets
import time
from collections.abc import AsyncIterator, Coroutine
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

from fastapi import APIRouter, FastAPI, Header, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse, Response, StreamingResponse
from pydantic import BaseModel
from starlette.exceptions import HTTPException

from .. import settings, shell
from . import behind, content, tui
from .bus import SSE_CONNECTED, SSE_KEEPALIVE, SSE_RETRY, EventBus, ReplayGap, ServerEvent, encode_sse
from .chat import ChatBroker, ChatBusy
from .engine import AGAIN, BUSY_SETUP, Busy, Engine, Gone, OutOfOrder, PieceFailed
from .session import Session

_log = logging.getLogger(__name__)

# Where the built page is: client/site, which is committed, so that a learner needs no Node.
SITE = settings.MODULE_DIR / "client" / "site"
# Seconds the event stream may stay quiet before it sends a comment, which keeps it open.
KEEPALIVE_S = 15.0


def create_app(
    *,
    engine: Engine | None = None,
    site: Path | None = None,
    broker: ChatBroker | None = None,
    terminal: tui.TuiHost | None = None,
) -> FastAPI:
    """The lab's app. With no arguments it is the real lab's; a test passes its own parts.

    `engine` brings its session and its bus. `site` is the folder of the built page. `broker`
    relays the chat to the agents, and `terminal` holds the real `openshell term`.
    """
    if engine is None:
        bus = EventBus()
        engine = Engine(Session(bus, cards=content.cards, artifacts=behind.starting), bus)
    session = engine.session
    app = FastAPI(title="OpenShell Lab", docs_url=None, redoc_url=None, openapi_url=None,
                  lifespan=_lifespan)
    app.state.engine = engine
    app.state.broker = broker if broker is not None else ChatBroker(session, engine)
    app.state.tui = terminal if terminal is not None else tui.TuiHost(lambda: sandbox_shown(session))
    app.state.site = Path(site) if site is not None else SITE
    # Set when the server is told to stop: the streams end then, and the server, which waits
    # for every connection to close, can go (lab/server/__main__.py sets it at the signal).
    app.state.closing = asyncio.Event()
    # Reading the lab as the server starts, and work that was begun and is not waited for.
    app.state.starting = None
    app.state.background = set()
    # Made new for each server: GET /api/server answers with it, and the lab's folder records it,
    # so that another start can tell this server from anything else on its port later.
    app.state.token = secrets.token_hex(16)

    app.add_middleware(_Plainly)
    for kind, status in ((Busy, 409), (OutOfOrder, 409), (ChatBusy, 409), (Gone, 404),
                         (ValueError, 422), (PieceFailed, 502)):
        app.add_exception_handler(kind, _refusal(status))
    app.add_exception_handler(RequestValidationError, _unreadable)
    app.add_exception_handler(HTTPException, _not_served)
    app.include_router(api)
    app.include_router(tui.router)
    app.include_router(pages)
    return app


def sandbox_shown(session: Session) -> str | None:
    """The sandbox the terminal is taken to: the lab's, while it is made and once it is there."""
    sandbox = session.view.sandbox
    return sandbox.name if sandbox.status in ("sealing", "ready") and sandbox.name else None


# Starting and stopping.


@asynccontextmanager
async def _lifespan(app: FastAPI) -> AsyncIterator[None]:
    """The lab is read in the background as the server starts, so that the tile's page opens at
    once and shows the lab coming up. As the server stops, everything is let go of: the streams,
    the answers under way, the terminal, the watch. The lab itself stays up."""
    state = app.state
    state.starting = asyncio.create_task(_begin(state.engine), name="lab-start")
    try:
        yield
    finally:
        state.closing.set()
        unfinished = [state.starting, *state.background]
        for task in unfinished:
            task.cancel()
        await asyncio.gather(*unfinished, return_exceptions=True)
        for stop in (state.broker.close, state.tui.stop, state.engine.stop):
            try:
                await stop()
            except Exception:
                _log.exception("The lab's server did not let go of everything as it stopped")


async def _begin(engine: Engine) -> None:
    """Read what is really there, set up what is missing, and begin to watch (Engine.start).
    A lab that cannot even be read is said on the page, which offers to set it up again."""
    try:
        await engine.start()
    except Exception as problem:
        _log.exception("The lab could not be read as the server started")
        said = shell.mask(str(problem)).strip().rstrip(".") or type(problem).__name__
        engine.session.set_setup(status="failed", error=f"The lab could not be read: {said}.{AGAIN}")


def _background(app: FastAPI, work: Coroutine, what: str) -> None:
    """Begin `work` and do not wait for it. It is kept until it ends, and a failure is logged."""
    task = asyncio.create_task(work)
    app.state.background.add(task)

    def ended(task: asyncio.Task) -> None:
        app.state.background.discard(task)
        if not task.cancelled() and task.exception() is not None:
            _log.error("%s failed", what, exc_info=task.exception())

    task.add_done_callback(ended)


# Refusals.


class _Plainly:
    """What a route raises and nothing else answers for becomes a 500 that says so in a
    sentence, with the server's own record of it in the log. The server goes on."""

    def __init__(self, app) -> None:
        self.app = app

    async def __call__(self, scope, receive, send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        begun = False

        async def sending(message) -> None:
            nonlocal begun
            begun = begun or message["type"] == "http.response.start"
            await send(message)

        try:
            await self.app(scope, receive, sending)
        except Exception as problem:
            _log.exception("%s %s failed", scope.get("method"), scope.get("path"))
            if begun:                           # an answer that began cannot be taken back
                return
            said = shell.mask(str(problem)).strip().rstrip(".") or type(problem).__name__
            answer = JSONResponse(
                {"detail": f"Something went wrong inside the lab's server: {said}. Try again."},
                status_code=500)
            await answer(scope, receive, send)


def _refusal(status: int):
    async def refuse(request: Request, error: Exception) -> JSONResponse:
        return JSONResponse({"detail": shell.mask(str(error))}, status_code=status)

    return refuse


async def _unreadable(request: Request, error: RequestValidationError) -> JSONResponse:
    """A request whose body is the wrong shape: 422, with what is wrong as one line, as every
    other refusal says it, and not a list."""
    problems = []
    for problem in error.errors():
        where = ".".join(str(part) for part in problem.get("loc", ()) if part != "body")
        said = str(problem.get("msg", "")).removeprefix("Value error, ")
        problems.append(f"{where}: {said}" if where else said)
    return JSONResponse({"detail": "; ".join(problems)}, status_code=422)


async def _not_served(request: Request, error: HTTPException) -> JSONResponse:
    """A route's own refusal as it is, and an address the lab does not have in a sentence."""
    detail = error.detail
    if error.status_code == 404 and detail == "Not Found":
        detail = f"The lab has nothing at {request.url.path}."
    elif error.status_code == 405 and detail == "Method Not Allowed":
        detail = f"The lab does not take {request.method} at {request.url.path}."
    return JSONResponse({"detail": detail}, status_code=error.status_code, headers=error.headers)


# The API.

api = APIRouter(prefix="/api")


class PieceRequest(BaseModel):
    piece: str


class ChatRequest(BaseModel):
    target: str
    text: str | None = None
    card: str | None = None


class StopRequest(BaseModel):
    target: str


class NewChatRequest(BaseModel):
    target: str


class RejectRequest(BaseModel):
    reason: str = ""


class RevokeRequest(BaseModel):
    host: str
    port: int


def _engine(request: Request) -> Engine:
    return request.app.state.engine


def _phase(request: Request) -> dict:
    return {"phase": _engine(request).session.view.phase}


@api.get("/config")
async def config() -> dict:
    """The model, the tools and the places with plain names: what the page reads once."""
    return content.config()


@api.get("/content")
async def page_content() -> dict:
    """The order of the pieces, and the asks that should be stopped."""
    return content.content()


@api.get("/server")
async def server(request: Request) -> dict:
    """Which lab server this is: the token it made as it started, which the lab's folder records
    too. Another start asks for it to tell whether the lab's server still runs on the port it
    recorded (lab/server/handover.py)."""
    return {"token": request.app.state.token}


@api.get("/session")
async def session(request: Request) -> dict:
    """Everything the page draws, as it is now."""
    return _engine(request).session.snapshot().model_dump(mode="json")


@api.get("/events")
async def events(request: Request, last_event_id: str | None = Header(default=None)) -> StreamingResponse:
    """The session's events as Server-Sent Events, for as long as the page listens."""
    engine = _engine(request)
    return StreamingResponse(
        event_stream(engine.session, engine.bus, request.app.state.closing, last_event_id),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@api.post("/setup", status_code=202)
async def setup(request: Request) -> dict:
    """Set the lab up again. It is begun, not waited for: the page shows each step as it goes.
    One that is running already is the one."""
    engine = _engine(request)
    if engine.busy != BUSY_SETUP:
        if engine.busy:
            raise Busy(f"{engine.busy}: wait for it to finish.")
        _background(request.app, engine.setup(), "Setting the lab up")
        await asyncio.sleep(0)                  # it has begun: a second request finds it running
    return {"status": "running"}


@api.post("/act2/begin")
async def begin(request: Request) -> dict:
    """Leave the first screen for the one where the room is built."""
    await _engine(request).begin()
    return _phase(request)


@api.post("/act2/seal")
async def seal(request: Request) -> dict:
    """Make the sandbox, the first piece, with the learner's own code. It answers once the
    sandbox is there and the agent inside it answers. A body, if any, is read past."""
    return (await _engine(request).seal()).model_dump(mode="json")


@api.post("/act2/piece")
async def add_piece(body: PieceRequest, request: Request) -> dict:
    """Add one piece with the learner's own code, or add it again after room.py changed. It
    answers once the piece is in; one that fails is a 502 with why, and may be asked for again."""
    return (await _engine(request).add_piece(body.piece)).model_dump(mode="json")


@api.post("/chat", status_code=202)
async def chat(body: ChatRequest, request: Request) -> dict:
    """Send a message, typed or one of the asks, to one of the two agents. The message is on
    the page when this answers; the agent's answer follows on the stream."""
    return await request.app.state.broker.ask(body.target, text=body.text, card=body.card)


@api.post("/chat/stop")
async def stop_chat(body: StopRequest, request: Request) -> dict:
    """Stop an agent's answer. Says whether one was under way."""
    return {"stopped": await request.app.state.broker.stop(body.target)}


@api.post("/chat/new")
async def new_chat(body: NewChatRequest, request: Request) -> dict:
    """Begin a new conversation with one of the two agents: its next message begins it, and its
    chat on the page shows where. Says whether one began: none does before the first message.
    Refused while the agent is answering."""
    return {"started": request.app.state.broker.new_conversation(body.target)}


@api.post("/rules/{chunk_id}/approve")
async def approve(chunk_id: str, request: Request) -> dict:
    """Let a request at the door in. It answers once the sandbox has loaded the rule."""
    return (await _engine(request).approve(chunk_id)).model_dump(mode="json")


@api.post("/rules/{chunk_id}/reject")
async def reject(chunk_id: str, request: Request, body: RejectRequest | None = None) -> dict:
    """Refuse a request at the door, with a few words of why, or none."""
    reason = body.reason if body is not None else ""
    return (await _engine(request).reject(chunk_id, reason)).model_dump(mode="json")


@api.post("/approvals/revoke")
async def revoke(body: RevokeRequest, request: Request) -> dict:
    """Take an approval back: the agent is refused at that place again."""
    return (await _engine(request).revoke(body.host, body.port)).model_dump(mode="json")


@api.post("/act3/export")
async def export(request: Request) -> dict:
    """Show what the learner takes home: the files their code wrote, and the room summed up."""
    await _engine(request).export()
    return _phase(request)


@api.post("/act3/back")
async def back(request: Request) -> dict:
    """Back from the files to keep to the room, which is as it was."""
    await _engine(request).back()
    return _phase(request)


@api.post("/reset")
async def reset(request: Request) -> dict:
    """Empty the room and begin a new session. The lab under the room stays up."""
    await _engine(request).reset()
    return _phase(request)


# The event stream.


async def event_stream(session: Session, bus: EventBus, closing: asyncio.Event,
                       last_event_id: str | None) -> AsyncIterator[str]:
    """The SSE frames for one page: a greeting, the whole session or what it missed, then each
    event as it comes.

    The greeting goes first, so that the answer begins at once: the `retry` field, which has a
    browser whose stream drops come back after two seconds, then a comment, which it reads past.

    A page whose Last-Event-ID is within this process's history gets the events after it (see
    _resume_after). Any other gets a `snapshot` of the session, numbered with the newest event,
    then the events after that. A stream that falls so far behind that events it had not sent
    are gone, as after a reset, gets a fresh snapshot and goes on from there. A comment goes out
    after KEEPALIVE_S of quiet. It ends when the page goes, or when `closing` is set; a server
    that is stopping sends a new stream nothing at all.
    """
    if closing.is_set():
        return
    yield SSE_RETRY
    yield SSE_CONNECTED
    cursor = _resume_after(last_event_id)
    stopping = asyncio.ensure_future(closing.wait())
    try:
        while True:
            if cursor is None:
                view = session.snapshot()
                yield encode_sse(ServerEvent(seq=view.seq, type="snapshot", ts=time.time(),
                                             data=view.model_dump(mode="json")))
                cursor = view.seq
            coming = bus.subscribe(after=cursor)
            waiting: asyncio.Future[ServerEvent] | None = None
            try:
                while True:
                    if waiting is None:
                        waiting = asyncio.ensure_future(_next(coming))
                    done, _ = await asyncio.wait({waiting, stopping}, timeout=KEEPALIVE_S,
                                                 return_when=asyncio.FIRST_COMPLETED)
                    if stopping in done:
                        return
                    if waiting not in done:
                        yield SSE_KEEPALIVE
                        continue
                    event, waiting = waiting.result(), None
                    cursor = event.seq
                    yield encode_sse(event)
            except ReplayGap:
                cursor = None
            finally:
                if waiting is not None:
                    _drop(waiting)
    finally:
        stopping.cancel()


def _resume_after(last_event_id: str | None) -> int | None:
    """The event to resume after, or None when the page needs a snapshot.

    A number above 0 is tried: the bus replays from it when it is within what the bus keeps,
    and says so when it is not (newer than its newest event, or with the events after it
    gone), which gets the page a snapshot after all (event_stream). None, or one that is not
    a number, is not tried. Nor is 0: it numbers a snapshot taken before any event, which
    every process starts with, so a page that holds it may hold another process's session.
    """
    if last_event_id is None:
        return None
    try:
        seq = int(last_event_id)
    except ValueError:
        return None
    return seq if seq > 0 else None


async def _next(events: AsyncIterator[ServerEvent]) -> ServerEvent:
    return await anext(events)


def _drop(future: asyncio.Future[Any]) -> None:
    """Cancel a wait that is not wanted any more. One that ended has its outcome taken, so that
    a gap it raised is not reported as never retrieved."""
    if future.done():
        if not future.cancelled():
            future.exception()
    else:
        future.cancel()


# The page.

pages = APIRouter()

_NOT_BUILT = """<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>OpenShell Lab: the page has not been built</title>
<style>
  :root {{ color-scheme: dark; }}
  body {{ margin:0; min-height:100vh; display:flex; align-items:center; justify-content:center;
         background:#0c0c0c; color:#e8e8e8; padding:24px;
         font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif; }}
  .card {{ max-width:680px; padding:40px 44px; background:#151515; border:1px solid #2a2a2a;
          border-radius:14px; }}
  h1 {{ margin:0 0 8px; font-size:22px; color:#76b900; }}
  p {{ margin:0 0 18px; color:#c6c6c6; font-size:15px; line-height:1.6; }}
  pre {{ margin:0 0 18px; padding:12px 14px; background:#0c0c0c; border:1px solid #2a2a2a;
        border-radius:8px; color:#8fcb2b; font-size:13px; white-space:pre-wrap;
        font-family:"JetBrains Mono",ui-monospace,Menlo,monospace; }}
  .note {{ color:#8f8f8f; font-size:13px; margin:0; }}
</style></head>
<body><div class="card">
  <h1>The lab's page has not been built</h1>
  <p>The lab's server is running, and its API answers. The page it serves is built from the
     code in <code>client/</code>, and the built page is not where the server looks for it.
     Build it in a terminal, then reload this tab:</p>
  <pre>cd {client}
npm ci
npm run build</pre>
  <p class="note">The server looks for the built page in {site}.</p>
</div></body></html>
"""


@pages.get("/{path:path}", include_in_schema=False)
async def page(path: str, request: Request) -> Response:
    """The built page and its files. Where there is no built page, one plain page says how to
    build it. Nothing outside the page's folder is served."""
    site: Path = request.app.state.site
    if path in ("", "index.html"):
        index = site / "index.html"
        if index.is_file():
            # The page names its own files by their contents, so only the page itself is asked
            # for again each time: a newer build shows at the next reload.
            return FileResponse(index, media_type="text/html", headers={"Cache-Control": "no-cache"})
        return HTMLResponse(_NOT_BUILT.format(client=html.escape(str(settings.MODULE_DIR / "client")),
                                              site=html.escape(str(site))))
    root = site.resolve()
    wanted = (root / path).resolve()
    if not wanted.is_relative_to(root) or not wanted.is_file():
        raise HTTPException(status_code=404)
    return FileResponse(wanted)
