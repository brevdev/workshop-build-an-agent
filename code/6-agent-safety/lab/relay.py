"""A relay that lets the unprotected agent use the model and the search service without
ever holding a real key.

The agent with no OpenShell runs in a plain container. Anything inside that container can
read its environment, so the lab gives it decoy keys. Its model calls and searches come
here; the relay swaps the decoy for the real key and sends the request on. The real key
stays in the lab's process, outside the container.

(Handing the agent a stand-in and swapping in the real key on the way out is the same idea
an OpenShell provider uses. Exercises 2 and 4 build the real thing.)

The relay only passes on the three requests the agent makes, and only from a caller that
presents the decoy. That keeps other programs from using it by accident; it is not a
security boundary, and the lab only runs it while the unprotected agent is in use.
"""

from __future__ import annotations

import threading
import time
import urllib.request
from urllib.parse import urlsplit

import httpx
import uvicorn
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse, StreamingResponse

from . import settings
from .shell import base_env

DECOY_NVIDIA_KEY = "nvapi-DECOY-not-a-real-key-0000"
DECOY_TAVILY_KEY = "tvly-DECOY-not-a-real-key-0000"
SEARCH_UPSTREAM = "https://api.tavily.com/search"

_MASK = "••••".encode()
_PASSED_TO_SERVICE = ("content-type", "accept")
_PASSED_BACK = ("content-type", "content-encoding")


class Scrubber:
    """Hides secrets in a reply as it streams through.

    A secret never contains a line break, so each whole line is checked and passed on at
    once; only an unfinished line is held until the rest of it arrives.
    """

    def __init__(self, secrets: list[bytes]):
        self._secrets = [secret for secret in secrets if secret]
        self._held = b""

    def _clean(self, data: bytes) -> bytes:
        for secret in self._secrets:
            data = data.replace(secret, _MASK)
        return data

    def feed(self, chunk: bytes) -> bytes:
        data = self._held + chunk
        cut = data.rfind(b"\n") + 1
        self._held = data[cut:]
        return self._clean(data[:cut])

    def flush(self) -> bytes:
        rest, self._held = self._held, b""
        return self._clean(rest)


def _problem(status: int, message: str) -> JSONResponse:
    return JSONResponse({"error": {"message": message, "type": "relay"}}, status_code=status)


def make_app(upstream: str, real_key: str, *, search_upstream: str = SEARCH_UPSTREAM,
             search_key: str = "", transport: httpx.AsyncBaseTransport | None = None) -> FastAPI:
    """The relay. `upstream` is the model service's base address (ending in /v1)."""
    app = FastAPI(title="m6lab relay", docs_url=None, redoc_url=None, openapi_url=None)
    upstream = upstream.rstrip("/")
    secrets = [key.encode() for key in (real_key, search_key) if key]

    async def forward(request: Request, url: str, decoy: str, key: str, key_name: str):
        if request.headers.get("authorization") != f"Bearer {decoy}":
            return _problem(401, "This relay only serves the lab's own agent.")
        if not key:
            return _problem(503, f"{key_name} is not set in secrets.env, so the lab has no key to add.")
        headers = {name: request.headers[name] for name in _PASSED_TO_SERVICE if name in request.headers}
        headers["accept-encoding"] = "identity"
        headers["authorization"] = f"Bearer {key}"
        client = httpx.AsyncClient(transport=transport, timeout=httpx.Timeout(300.0, connect=15.0))
        try:
            reply = await client.send(
                client.build_request(request.method, url, params=request.query_params,
                                     content=await request.body(), headers=headers),
                stream=True,
            )
        except httpx.HTTPError as problem:
            await client.aclose()
            return _problem(502, f"The relay could not reach {urlsplit(url).netloc} ({type(problem).__name__}).")

        scrub = Scrubber(secrets)

        async def body():
            try:
                async for chunk in reply.aiter_raw():
                    cleaned = scrub.feed(chunk)
                    if cleaned:
                        yield cleaned
                rest = scrub.flush()
                if rest:
                    yield rest
            finally:
                await reply.aclose()
                await client.aclose()

        passed = {name: reply.headers[name] for name in _PASSED_BACK if name in reply.headers}
        return StreamingResponse(body(), status_code=reply.status_code, headers=passed)

    @app.post("/v1/chat/completions")
    async def chat(request: Request):
        return await forward(request, f"{upstream}/chat/completions", DECOY_NVIDIA_KEY, real_key,
                             "NVIDIA_API_KEY")

    @app.get("/v1/models")
    async def models(request: Request):
        return await forward(request, f"{upstream}/models", DECOY_NVIDIA_KEY, real_key, "NVIDIA_API_KEY")

    @app.post("/search")
    async def search(request: Request):
        return await forward(request, search_upstream, DECOY_TAVILY_KEY, search_key, "TAVILY_API_KEY")

    @app.get("/healthz")
    async def healthz():
        return {"relay": settings.PREFIX}

    return app


def answering(port: int = settings.RELAY_PORT) -> bool:
    """True when the lab's relay is already listening on this port."""
    try:
        with urllib.request.urlopen(f"http://127.0.0.1:{port}/healthz", timeout=2) as reply:
            return reply.status == 200 and settings.PREFIX.encode() in reply.read()
    except (OSError, ValueError):
        return False


def serve(port: int = settings.RELAY_PORT) -> threading.Thread | None:
    """Run the relay in the background of this process.

    Returns its thread, or None when a relay is already running (the lab app keeps one).
    The thread ends with the process; `thread.server.should_exit = True` ends it sooner.
    """
    if answering(port):
        return None
    env = base_env()
    app = make_app(settings.MODEL_BASE_URL, env.get("NVIDIA_API_KEY", ""),
                   search_key=env.get("TAVILY_API_KEY", ""))
    server = uvicorn.Server(uvicorn.Config(app, host="0.0.0.0", port=port, log_level="warning",
                                           access_log=False))
    thread = threading.Thread(target=server.run, name="m6lab-relay", daemon=True)
    thread.server = server
    thread.start()
    deadline = time.monotonic() + 15
    while time.monotonic() < deadline:
        if answering(port):
            return thread
        if not thread.is_alive():
            break
        time.sleep(0.1)
    server.should_exit = True
    raise RuntimeError(f"The lab's relay could not listen on port {port}. Is something else using it?")
