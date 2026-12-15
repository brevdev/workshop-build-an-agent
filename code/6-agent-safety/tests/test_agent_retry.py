"""The agent asks its model again when the model service answers 429, "too many requests".

The model service limits how often a key may ask, and a call that follows another closely may be
turned away. The agent waits a little and asks again (agent/retry.py), so a learner rarely meets
the lab's sentence for a 429 at all. Every other failure still ends the call at once.

A stand-in for the model service runs on this machine only and answers each call with the next
reply it was given. The agent's one wait is noted instead of waited, so no test here waits.
"""

from __future__ import annotations

import asyncio
import json
import logging
import socket
import threading
import warnings
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import pytest
from langchain_core.messages import AIMessageChunk
from langchain_core.outputs import ChatGenerationChunk
from langchain_nvidia_ai_endpoints import ChatNVIDIA, Model, register_model

from agent import retry
from lab import agents

# The model service turning a call away, in the words of the agent's model library: what the
# lab's self-test saw on 2026-12-15 (tests/test_agents_units.py).
LIMIT = "[429] Too Many Requests\n{'status': 429, 'title': 'Too Many Requests'}"
MADE_UP_KEY = "nvapi-made-up-for-these-tests-0123456789"

# What the stand-in answers for each status it is given.
ERRORS = {
    429: {"status": 429, "title": "Too Many Requests"},
    401: {"status": 401, "title": "Unauthorized", "detail": "Authentication failed"},
    403: {"status": 403, "title": "Forbidden", "detail": "policy_denied"},
    500: {"status": 500, "title": "Internal Server Error"},
}


class ModelService:
    """A stand-in for the model service, on this machine only.

    It answers each call with the next of its replies: a status from ERRORS; "answer", which is
    "Hello!", whole or a piece at a time as the call asks; or "slow", which is nothing at all
    until the caller has given up. It notes how each call asked: "whole" or "pieces".
    """

    def __init__(self, *replies) -> None:
        self.replies, self.calls, self.over = list(replies), [], threading.Event()
        self.httpd = ThreadingHTTPServer(("127.0.0.1", 0), _answering(self))
        # It looks for close() this often: the default, half a second, would be most of a test.
        threading.Thread(target=self.httpd.serve_forever, kwargs={"poll_interval": 0.01}, daemon=True).start()

    @property
    def base_url(self) -> str:
        return f"http://127.0.0.1:{self.httpd.server_address[1]}/v1"

    def close(self) -> None:
        self.over.set()
        self.httpd.shutdown()
        self.httpd.server_close()


def _answering(service: ModelService) -> type[BaseHTTPRequestHandler]:
    class Answer(BaseHTTPRequestHandler):
        def do_POST(self) -> None:
            asked = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            service.calls.append("pieces" if asked.get("stream") else "whole")
            reply = service.replies.pop(0)
            if reply == "slow":
                service.over.wait(30)
            elif reply != "answer":
                self._send(reply, "application/json", json.dumps(ERRORS[reply]))
            elif asked.get("stream"):
                pieces = [{"delta": {"role": "assistant", "content": "Hel"}},
                          {"delta": {"content": "lo!"}, "finish_reason": "stop"}]
                lines = [f"data: {json.dumps({'id': 'cmpl-1', 'choices': [{'index': 0, **piece}]})}\n\n"
                         for piece in pieces]
                self._send(200, "text/event-stream", "".join(lines) + "data: [DONE]\n\n")
            else:
                whole = {"id": "cmpl-1", "choices": [{"index": 0, "finish_reason": "stop",
                                                      "message": {"role": "assistant", "content": "Hello!"}}]}
                self._send(200, "application/json", json.dumps(whole))

        def _send(self, status: int, kind: str, text: str) -> None:
            body = text.encode()
            self.send_response(status)
            self.send_header("Content-Type", kind)
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *args) -> None:
            pass

    return Answer


@pytest.fixture
def serve():
    """Start stand-ins for the model service: `serve(429, "answer")`. Each stops after the test."""
    started: list[ModelService] = []

    def start(*replies) -> ModelService:
        started.append(ModelService(*replies))
        return started[-1]

    yield start
    for service in started:
        service.close()


@pytest.fixture
def nobody():
    """An address on this machine where nothing listens, as for a room with no way to the model:
    a call there is refused at once."""
    holder = socket.socket()
    holder.bind(("127.0.0.1", 0))           # bound and never listening, so the port stays nobody's
    yield f"http://127.0.0.1:{holder.getsockname()[1]}/v1"
    holder.close()


@pytest.fixture(autouse=True)
def _nothing_sent_out():
    """The workshop's environment may switch LangSmith tracing on, and every call to a model would
    then be sent out to be traced. These tests reach nothing beyond this machine."""
    from langsmith.run_helpers import tracing_context

    with tracing_context(enabled=False):
        yield


@pytest.fixture(autouse=True)
def waits(monkeypatch):
    """The agent's waits, noted instead of waited. Each is its middle size: no spread."""
    waited: list[float] = []
    monkeypatch.setattr(retry, "wait", waited.append)
    monkeypatch.setattr(retry, "uniform", lambda low, high: (low + high) / 2)
    return waited


def model_for(base_url: str, timeout: float = 10) -> retry.PatientChatNVIDIA:
    """The agent's kind of model, asking at `base_url`, made known to its library as the agent
    makes its own known (agent/agent.py, _model)."""
    name = f"stand-in/model-at-{base_url.split(':')[-1].split('/')[0]}"
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        register_model(Model(id=name, model_type="chat", client="ChatNVIDIA",
                             endpoint=f"{base_url}/chat/completions"))
        return retry.PatientChatNVIDIA(model=name, api_key=MADE_UP_KEY, timeout=timeout)


# The four ways a chat model is asked: for its answer whole or a piece at a time, from ordinary
# code or from async code. Each is one of the model's own methods: _generate, _agenerate,
# _stream and _astream.
WAYS = ["invoke", "ainvoke", "stream", "astream"]


def kind(way: str) -> str:
    return "pieces" if way.endswith("stream") else "whole"


def ask(model, way: str, came: list[str] | None = None) -> str:
    """Ask the model "hi" one of the four ways. Returns all the text that came, which also goes
    into `came` as it comes."""
    came = [] if came is None else came
    if way == "invoke":
        came.append(model.invoke("hi").content)
    elif way == "ainvoke":
        came.append(asyncio.run(model.ainvoke("hi")).content)
    elif way == "stream":
        for piece in model.stream("hi"):
            came.append(piece.content)
    else:
        async def pieces() -> None:
            async for piece in model.astream("hi"):
                came.append(piece.content)
        asyncio.run(pieces())
    return "".join(came)


# --- One call to the model -------------------------------------------------------------------

@pytest.mark.parametrize("way", WAYS)
def test_a_model_service_that_answers_is_asked_once(serve, waits, way):
    service = serve("answer")
    assert ask(model_for(service.base_url), way) == "Hello!"
    assert (service.calls, waits) == ([kind(way)], [])


@pytest.mark.parametrize("way", WAYS)
def test_a_429_is_waited_out_and_the_answer_comes_once(serve, waits, way):
    service = serve(429, "answer")
    assert ask(model_for(service.base_url), way) == "Hello!"
    assert service.calls == [kind(way)] * 2
    assert waits == [2.0]


@pytest.mark.parametrize("way", WAYS)
def test_three_429s_in_a_row_are_waited_out(serve, waits, way):
    service = serve(429, 429, 429, "answer")
    assert ask(model_for(service.base_url), way) == "Hello!"
    assert service.calls == [kind(way)] * 4
    assert waits == [2.0, 4.0, 8.0]


@pytest.mark.parametrize("way", WAYS)
def test_a_fourth_429_ends_the_call_with_the_model_librarys_own_error(serve, waits, way):
    """Raised as it was, so the lab says its sentence for a 429 exactly as before."""
    service = serve(429, 429, 429, 429, "answer")
    with pytest.raises(Exception) as raised:
        ask(model_for(service.base_url), way)
    assert (type(raised.value), str(raised.value)) == (Exception, LIMIT)
    assert service.calls == [kind(way)] * 4
    assert waits == [2.0, 4.0, 8.0]


@pytest.mark.parametrize("spread, sizes", [("least", [1.5, 3.0, 6.0]), ("most", [2.5, 5.0, 7.5])])
def test_each_wait_varies_by_up_to_a_quarter_and_three_never_add_up_to_more_than_15_s(
        serve, waits, monkeypatch, spread, sizes):
    """So two agents turned away at the same moment do not ask again at the same moment."""
    drawn = []

    def uniform(low, high):
        drawn.append((low, high))
        return low if spread == "least" else high

    monkeypatch.setattr(retry, "uniform", uniform)
    with pytest.raises(Exception, match=r"^\[429\]"):
        ask(model_for(serve(429, 429, 429, 429).base_url), "ainvoke")
    assert drawn == [(0.75, 1.25)] * 3
    assert waits == pytest.approx(sizes)
    assert sum(waits) <= 15


@pytest.mark.parametrize("failure", [401, 403, 500, "slow", "refused"],
                         ids=["a key refused", "a 403", "the service failing", "no answer in time",
                              "no way to the model"])
@pytest.mark.parametrize("way", WAYS)
def test_any_other_failure_ends_the_call_at_once(serve, nobody, waits, way, failure):
    """None of these mends itself in a few seconds. With only the Sandbox piece in, the agent's
    call to its model is refused like this, and its turn must end as fast as it always did."""
    service = None if failure == "refused" else serve(failure, "answer")
    with pytest.raises(Exception) as raised:
        ask(model_for(nobody if service is None else service.base_url, timeout=0.5), way)
    assert not retry.limited(str(raised.value))
    assert waits == []
    assert service is None or service.calls == [kind(way)]


@pytest.mark.parametrize("way", ["stream", "astream"])
def test_a_reply_that_has_begun_to_come_is_not_asked_for_again(serve, waits, monkeypatch, way):
    """The model library raises a 429 before any of the reply comes (its _common.py). A reply that
    breaks off later is not asked for again, 429 or not: it would start over, and the words that
    came already would come twice."""
    def breaks_off(self, *args, **kwargs):
        yield ChatGenerationChunk(message=AIMessageChunk(content="Hel"))
        raise Exception(LIMIT)

    async def breaks_off_async(self, *args, **kwargs):
        yield ChatGenerationChunk(message=AIMessageChunk(content="Hel"))
        raise Exception(LIMIT)

    monkeypatch.setattr(ChatNVIDIA, "_stream", breaks_off)
    monkeypatch.setattr(ChatNVIDIA, "_astream", breaks_off_async)
    came: list[str] = []
    with pytest.raises(Exception, match=r"^\[429\]"):
        ask(model_for(serve().base_url), way, came)
    assert ("".join(came), waits) == ("Hel", [])


@pytest.mark.parametrize("way", ["ainvoke", "astream"])
def test_an_async_call_waits_off_the_event_loop(serve, monkeypatch, way):
    """The agent's server answers everything on one event loop: a wait on it would hold up every
    other request for as long, the lab's own check that the agent is up among them."""
    where = []

    def wait(seconds):
        try:
            asyncio.get_running_loop()
            where.append("on the event loop")
        except RuntimeError:
            where.append("off it")

    monkeypatch.setattr(retry, "wait", wait)
    assert ask(model_for(serve(429, "answer").base_url), way) == "Hello!"
    assert where == ["off it"]


def test_each_wait_is_said_in_the_agents_own_log(serve, caplog):
    """The log is the agent's own (/tmp/agent.log in the sandbox): nothing is said to the learner."""
    caplog.set_level(logging.INFO, logger=retry.__name__)
    assert ask(model_for(serve(429, 429, "answer").base_url), "ainvoke") == "Hello!"
    assert [record.getMessage() for record in caplog.records if record.name == retry.__name__] == [
        "the model service answered 429; trying again in 2.0 s (attempt 2 of 4)",
        "the model service answered 429; trying again in 4.0 s (attempt 3 of 4)",
    ]


# --- A 429, as the agent and the lab each know one --------------------------------------------

# Messages a failed call to the model can carry: a 429 in each way the agent's model library words
# one (tests/test_agents_units.py has where each comes from), and failures that are not a 429.
SAMPLES = [
    (LIMIT, True),
    ("[429] Unknown Error\n{'status': 429}", True),
    ("[429] Too Many Requests\nFailed to read response body: Server disconnected", True),
    ("[429] Too Many Requests\n{'_content': b'slow down', 'status_code': 429, 'reason': 'Too Many Requests'}", True),
    ("[###] Unknown Error\n><head><title>429 Too Many Requests</title></head>", True),
    ("Connection error.", False),
    ("[Errno 13] Permission denied", False),
    ("Cannot connect to host integrate.api.nvidia.com:443 ssl:default [Permission denied]", False),
    ("HTTPSConnectionPool(host='integrate.api.nvidia.com', port=443): Max retries exceeded", False),
    ("[401] Unauthorized\nAuthentication failed\nPlease check or regenerate your API key.", False),
    ("[403] Forbidden\npolicy_denied", False),
    ("[500] Internal Server Error\n{'status': 500, 'title': 'Internal Server Error'}", False),
    ("Timeout on reading data from socket", False),
    ("", False),
]


@pytest.mark.parametrize("message, is_429", SAMPLES)
def test_the_agent_knows_a_429_as_the_lab_does(message, is_429):
    """The agent's package cannot import the lab, so each keeps its own few lines for it."""
    assert (retry.limited(message), agents.limited(message)) == (is_429, is_429)


def test_the_agent_and_the_lab_look_for_the_same_two_signs():
    assert retry._TOO_MANY_REQUESTS == agents._TOO_MANY_REQUESTS == ("[429]", "too many requests")


# --- The agent itself, asked as the lab asks it -------------------------------------------------

@pytest.fixture
def program(monkeypatch):
    """The lab's agent program (agent/agent.py), with a made-up key."""
    monkeypatch.setenv("NVIDIA_API_KEY", MADE_UP_KEY)
    from agent import agent as program
    return program


def test_the_agents_model_waits_out_a_429_and_is_built_with_no_network(program, monkeypatch):
    tried = []

    def no_network(*args, **kwargs):
        tried.append(args)
        raise OSError("this test has no network")

    monkeypatch.setattr(socket.socket, "connect", no_network)
    monkeypatch.setattr(socket, "getaddrinfo", no_network)
    assert isinstance(program._model(), retry.PatientChatNVIDIA)
    assert tried == [], "the agent must start even when it cannot reach its model yet"


async def _a_turn(graph, modes: list[str]) -> tuple[list[str], list[str]]:
    """One turn of the agent, streamed in `modes`: what its model said in the steps' updates, and
    the pieces of its reply as they came."""
    said, pieces = [], []
    async for mode, data in graph.astream({"messages": [{"role": "user", "content": "hi"}]},
                                          stream_mode=modes):
        if mode == "messages":
            piece, about = data
            if about.get("langgraph_node") == "model":
                pieces.append(piece.content)
            continue
        for update in data.values():
            messages = update.get("messages") if isinstance(update, dict) else None
            if isinstance(messages, list):          # not an overwrite of the history
                said += [message.content for message in messages if message.type == "ai"]
    return said, pieces


@pytest.mark.parametrize("modes, how", [
    # python -m lab chat and the self-test (lab/agents.py, _chat): each step whole.
    (["updates"], "whole"),
    # The room (lab/server/chat.py): its "messages-tuple", which the agent's server turns into
    # "messages", brings the reply a piece at a time.
    (["messages", "updates"], "pieces"),
], ids=["as the terminal streams a turn", "as the room streams a turn"])
# The model library's word about a model it was told of without its abilities, as the agent tells
# it of its own (agent/agent.py, _model): the agent's own log has it too, from before this test.
@pytest.mark.filterwarnings("ignore:Model .* is not known to support tools")
def test_the_agent_waits_out_a_429_however_the_lab_streams_its_turn(program, serve, waits, monkeypatch,
                                                                     modes, how):
    """The agent's server runs the agent's graph async (langgraph-api, astream), and its model step
    asks with ainvoke: whole (_agenerate) when nothing wants the pieces, a piece at a time
    (_astream) when the turn is streamed in "messages" too."""
    service = serve(429, "answer")
    monkeypatch.setattr(program, "MODEL", f"stand-in/agent-model-at-{service.base_url.split(':')[-1].split('/')[0]}")
    monkeypatch.setattr(program, "MODEL_BASE_URL", service.base_url)
    said, pieces = asyncio.run(_a_turn(program.build(), modes))
    assert said == ["Hello!"]
    assert "".join(pieces) == ("Hello!" if how == "pieces" else "")
    assert service.calls == [how] * 2
    assert waits == [2.0]
