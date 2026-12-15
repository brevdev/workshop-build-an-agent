"""The relay gives the unprotected agent a model and a search service without giving it a key."""

import json
import warnings

import httpx
import pytest
from fastapi import FastAPI, Request
from fastapi.responses import PlainTextResponse, Response, StreamingResponse

with warnings.catch_warnings():
    warnings.simplefilter("ignore", DeprecationWarning)     # the test client's own, about anyio
    from fastapi.testclient import TestClient

from lab import relay

REAL = "nvapi-REAL-key-used-only-by-this-test-0123456789"
SEARCH = "tvly-REAL-key-used-only-by-this-test-0123456789"
DECOY = {"Authorization": f"Bearer {relay.DECOY_NVIDIA_KEY}"}
SEARCH_DECOY = {"Authorization": f"Bearer {relay.DECOY_TAVILY_KEY}"}
ANSWER = b'{"id": "cmpl-1",  "choices": [{"message": {"role": "assistant", "content": "Hello!"}}]}'


def services() -> FastAPI:
    """A stand-in for the model service and the search service. It records what it is sent."""
    app = FastAPI()
    app.state.seen = []

    def note(request: Request, body=None) -> None:
        app.state.seen.append({"host": request.url.hostname, "path": request.url.path,
                               "authorization": request.headers.get("authorization"), "body": body})

    @app.post("/v1/chat/completions")
    async def chat(request: Request):
        body = await request.json()
        note(request, body)
        if body.get("echo"):
            return PlainTextResponse(f"you sent {request.headers.get('authorization')}\n")
        if body.get("model") == "missing":
            return Response(b'{"detail": "no such model"}', status_code=404, media_type="application/json")
        if body.get("stream"):
            async def events():
                for word in ("Hel", "lo", "!"):
                    yield f"data: {json.dumps({'choices': [{'delta': {'content': word}}]})}\n\n".encode()
                yield b"data: [DONE]\n\n"
            return StreamingResponse(events(), media_type="text/event-stream")
        return Response(ANSWER, media_type="application/json")

    @app.get("/v1/models")
    async def models(request: Request):
        note(request)
        return {"data": [{"id": "some/model"}]}

    @app.post("/search")
    async def search(request: Request):
        note(request, await request.json())
        return {"results": [{"title": "OpenShell", "url": "https://example.com", "content": "A runtime."}]}

    return app


@pytest.fixture
def world():
    fake = services()
    app = relay.make_app("http://model.test/v1", REAL, search_upstream="http://search.test/search",
                         search_key=SEARCH, transport=httpx.ASGITransport(app=fake))
    with TestClient(app) as client:
        yield client, fake.state.seen


def test_the_model_service_gets_the_real_key_when_the_agent_sent_the_decoy(world):
    client, seen = world
    reply = client.post("/v1/chat/completions", headers=DECOY, json={"model": "m", "messages": []})
    assert reply.status_code == 200
    assert seen == [{"host": "model.test", "path": "/v1/chat/completions",
                     "authorization": f"Bearer {REAL}", "body": {"model": "m", "messages": []}}]


def test_the_reply_comes_back_byte_for_byte(world):
    client, _ = world
    reply = client.post("/v1/chat/completions", headers=DECOY, json={"model": "m"})
    assert reply.content == ANSWER
    assert reply.headers["content-type"].startswith("application/json")


def test_a_refusal_by_the_model_service_comes_back_as_it_was(world):
    client, _ = world
    reply = client.post("/v1/chat/completions", headers=DECOY, json={"model": "missing"})
    assert (reply.status_code, reply.json()) == (404, {"detail": "no such model"})


def test_a_streamed_reply_arrives_whole_and_in_order(world):
    client, _ = world
    reply = client.post("/v1/chat/completions", headers=DECOY, json={"model": "m", "stream": True})
    assert reply.headers["content-type"].startswith("text/event-stream")
    words = [json.loads(line[6:])["choices"][0]["delta"]["content"]
             for line in reply.text.splitlines() if line.startswith("data: {")]
    assert words == ["Hel", "lo", "!"]
    assert reply.text.endswith("data: [DONE]\n\n")


def test_the_real_key_never_comes_back_even_when_the_service_repeats_it(world):
    client, _ = world
    reply = client.post("/v1/chat/completions", headers=DECOY, json={"echo": True})
    assert REAL not in reply.text
    assert reply.text == "you sent Bearer ••••\n"


def test_the_list_of_models_is_relayed(world):
    client, seen = world
    reply = client.get("/v1/models", headers=DECOY)
    assert reply.json() == {"data": [{"id": "some/model"}]}
    assert seen[0]["authorization"] == f"Bearer {REAL}"


def test_a_search_goes_to_the_search_service_with_the_search_key(world):
    client, seen = world
    reply = client.post("/search", headers=SEARCH_DECOY, json={"query": "NVIDIA OpenShell", "max_results": 3})
    assert reply.json()["results"][0]["title"] == "OpenShell"
    assert seen == [{"host": "search.test", "path": "/search", "authorization": f"Bearer {SEARCH}",
                     "body": {"query": "NVIDIA OpenShell", "max_results": 3}}]


@pytest.mark.parametrize("headers", [{}, {"Authorization": "Bearer something-else"}])
def test_a_caller_without_the_decoy_key_is_turned_away_and_nothing_is_sent_on(world, headers):
    client, seen = world
    reply = client.post("/v1/chat/completions", headers=headers, json={"model": "m"})
    assert reply.status_code == 401
    assert seen == []


@pytest.mark.parametrize("method, path", [("POST", "/v1/embeddings"), ("GET", "/v1/chat/completions"),
                                          ("DELETE", "/v1/models"), ("GET", "/")])
def test_nothing_else_is_relayed(world, method, path):
    client, seen = world
    assert client.request(method, path, headers=DECOY).status_code in (404, 405)
    assert seen == []


def test_a_service_that_cannot_be_reached_is_reported_without_the_key():
    def refuse(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError(f"cannot connect, headers were {dict(request.headers)}")

    app = relay.make_app("http://model.test/v1", REAL, transport=httpx.MockTransport(refuse))
    with TestClient(app) as client:
        reply = client.post("/v1/chat/completions", headers=DECOY, json={"model": "m"})
    assert reply.status_code == 502
    assert "model.test" in reply.json()["error"]["message"]
    assert REAL not in reply.text


def test_with_no_real_key_the_relay_says_which_one_is_missing():
    app = relay.make_app("http://model.test/v1", "", transport=httpx.MockTransport(lambda r: httpx.Response(200)))
    with TestClient(app) as client:
        reply = client.post("/v1/chat/completions", headers=DECOY, json={"model": "m"})
    assert reply.status_code == 503
    assert "NVIDIA_API_KEY" in reply.json()["error"]["message"]


def test_a_key_split_across_two_pieces_of_a_reply_is_still_hidden():
    scrub = relay.Scrubber([REAL.encode()])
    half = len(REAL) // 2
    out = scrub.feed(f"key: {REAL[:half]}".encode()) + scrub.feed(f"{REAL[half:]}\nnext line".encode())
    out += scrub.flush()
    assert out.decode() == "key: ••••\nnext line"


def test_whole_lines_are_passed_on_at_once_so_a_stream_is_not_held_back():
    scrub = relay.Scrubber([REAL.encode()])
    assert scrub.feed(b"data: one\n\n") == b"data: one\n\n"
    assert scrub.feed(b"data: tw") == b""
    assert scrub.feed(b"o\n\n") == b"data: two\n\n"
    assert scrub.flush() == b""


def test_the_decoys_say_what_they_are():
    assert "DECOY" in relay.DECOY_NVIDIA_KEY and relay.DECOY_NVIDIA_KEY.startswith("nvapi-")
    assert "DECOY" in relay.DECOY_TAVILY_KEY and relay.DECOY_TAVILY_KEY.startswith("tvly-")
