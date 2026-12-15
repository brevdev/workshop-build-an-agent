"""One lab server on a machine: the record the running server keeps in the lab's folder, the token
it answers with, and the stand-in that a second start becomes.

Each start runs `python -m lab.server`'s own main() in a thread of its own, on a port the test asks
the operating system for, with real sockets on 127.0.0.1; the last tests start it as processes of
their own, which a signal ends. The lab behind each server is quiet: the lab's own app, with a page
of its own, whose engine reads and runs nothing (tests/quiet_server.py).
"""

import asyncio
import contextlib
import fcntl
import http.client
import json
import logging
import os
import signal
import socket
import subprocess
import sys
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import pytest
from quiet_server import quiet_lab

from lab import settings
from lab.server import __main__ as serving
from lab.server import handover

LAB_PAGE = "<!doctype html><title>The lab's own page</title>"
HOST = "127.0.0.1"
QUIET_SERVER = Path(__file__).with_name("quiet_server.py")


_GIVEN: set[int] = set()


def free_port() -> int:
    """A port nothing listens on, and not one an earlier call gave: two starts given the same port
    before either takes it would collide."""
    while True:
        with socket.socket() as probe:
            probe.bind((HOST, 0))
            port = probe.getsockname()[1]
        if port not in _GIVEN:
            _GIVEN.add(port)
            return port


def ask(port: int, path: str = "/", method: str = "GET") -> tuple[int, dict, str]:
    """One request straight to the port: its status, its headers and its body."""
    connection = http.client.HTTPConnection(HOST, port, timeout=15)
    try:
        connection.request(method, path)
        answer = connection.getresponse()
        return answer.status, {name.lower(): value for name, value in answer.getheaders()}, answer.read().decode()
    finally:
        connection.close()


def page(port: int, path: str = "/") -> str:
    status, _, body = ask(port, path)
    assert status == 200, body
    return body


def record() -> dict | None:
    path = settings.STATE_DIR / handover.RECORD_NAME
    return json.loads(path.read_text()) if path.exists() else None


def write_record(**fields) -> None:
    settings.STATE_DIR.mkdir(parents=True, exist_ok=True)
    (settings.STATE_DIR / handover.RECORD_NAME).write_text(json.dumps(fields))


def handing_to(port: int, query: str = "") -> str:
    """The link of a page that sends the browser to the lab's server on `port`."""
    return f'href="../{port}/{query}"'


def held_as_it_starts(web, holding: threading.Event, go: threading.Event):
    """`web`, whose start says so with `holding` and then waits for `go`: the server that serves it
    does not even take its port until then."""
    begin = web.router.lifespan_context

    @contextlib.asynccontextmanager
    async def held(app):
        holding.set()
        await asyncio.to_thread(go.wait, 15)
        async with begin(app):
            yield

    web.router.lifespan_context = held
    return web


class Start:
    """One start of `python -m lab.server --port N`: main() itself, in a thread of its own."""

    def __init__(self, servers: list, port: int | None, together: threading.Barrier | None) -> None:
        self.port = port or free_port()
        self.code: int | None = None
        self._servers = servers
        self._together = together
        self.thread = threading.Thread(target=self._main, daemon=True, name=f"lab-server-{self.port}")
        self.thread.start()

    def _main(self) -> None:
        if self._together is not None:
            self._together.wait()
        self.code = serving.main(["--port", str(self.port)])

    def listening(self, within: float = 15.0) -> "Start":
        deadline = time.monotonic() + within
        while time.monotonic() < deadline:
            try:
                socket.create_connection((HOST, self.port), timeout=0.5).close()
                return self
            except OSError:
                time.sleep(0.02)
        raise AssertionError(f"nothing listens on port {self.port}")

    def stop(self) -> None:
        next(server for server in self._servers if server.config.port == self.port).should_exit = True
        self.thread.join(15)
        assert not self.thread.is_alive() and self.code == 0


@pytest.fixture
def lab(tmp_path, monkeypatch):
    """The lab's folder, and each app a start makes: the lab's own, quiet, with a page of its own."""
    monkeypatch.setattr(settings, "STATE_DIR", tmp_path / "state")
    site = tmp_path / "site"
    site.mkdir()
    (site / "index.html").write_text(LAB_PAGE)
    made = []

    def make():
        made.append(quiet_lab(site))
        return made[-1]

    monkeypatch.setattr(serving, "_lab", make)
    monkeypatch.setattr(serving, "_log", lambda: None)     # the tests' own logging stays as it is
    return made


@pytest.fixture
def start(lab, monkeypatch, request):
    """Begin a start of the lab's server. Each one still running is stopped after the test."""
    servers, starts = [], []

    class Noted(serving._Server):
        def __init__(self, *args, **kwargs) -> None:
            super().__init__(*args, **kwargs)
            servers.append(self)

    monkeypatch.setattr(serving, "_Server", Noted)

    def begin(port: int | None = None, together: threading.Barrier | None = None) -> Start:
        starts.append(Start(servers, port, together))
        return starts[-1]

    yield begin
    # Every server is told to stop until every start has ended, while the test's own folder and lab
    # are still in place: a start that waited on the lock may become a server only as the others stop.
    deadline = time.monotonic() + 30
    while any(each.thread.is_alive() for each in starts):
        if time.monotonic() > deadline:
            # Once they are put back, it would go on with the real lab's folder, and serve the real
            # lab. Nothing else stops it in time; stop this whole test run instead.
            alive = ", ".join(each.thread.name for each in starts if each.thread.is_alive())
            request.config.pluginmanager.getplugin("capturemanager").suspend_global_capture()   # to be seen
            sys.stderr.write(f"\n{__name__}: a start of the lab's server outlived its test ({alive}); stopping "
                             "the tests now, before it could reach the real lab.\n")
            sys.stderr.flush()
            os._exit(70)
        for server in servers:
            server.should_exit = True
        time.sleep(0.05)


# -- the lab's server and its record -----------------------------------------------------------------------------

def test_the_lab_server_records_itself_and_answers_with_its_token(lab, start):
    first = start().listening()
    [web] = lab
    assert record() == {"pid": os.getpid(), "port": first.port, "token": web.state.token, "host": HOST}
    status, _, said = ask(first.port, handover.TOKEN_PATH)
    assert (status, json.loads(said)) == (200, {"token": web.state.token})
    assert page(first.port) == LAB_PAGE and web.state.engine.started


def test_its_record_is_removed_as_it_stops(lab, start):
    first = start().listening()
    first.stop()
    assert record() is None and lab[0].state.engine.stopped


def test_a_record_that_is_no_longer_its_own_is_left_as_it_is(lab, start):
    first = start().listening()
    write_record(pid=1, port=free_port(), token="another-server", host=HOST)
    first.stop()
    assert record()["token"] == "another-server"


def test_a_recorded_server_has_about_two_seconds_to_answer():
    assert handover.ANSWER_S == 2.0


# -- a second start: the stand-in ----------------------------------------------------------------------------------

def test_a_second_start_sends_its_visitors_to_the_first(lab, start, caplog):
    caplog.set_level(logging.INFO, logger=handover.__name__)
    first = start().listening()
    second = start().listening()
    status, headers, body = ask(second.port, "/?room=3d")
    assert status == 200 and headers["content-type"].startswith("text/html")
    assert headers["cache-control"] == "no-store"
    assert handover.ALREADY_OPEN in body and f">{handover.OPEN_IT}</a>" in body
    # A page with a script and a plain link, not an HTTP redirect: through the launcher's proxy,
    # ../<port>/ from /proxy/<this port>/ is the lab's server.
    assert handing_to(first.port, "?room=3d") in body
    assert f'location.replace("../{first.port}/?room=3d")' in body
    assert page(second.port, "/index.html?room=3d").count(handing_to(first.port, "?room=3d")) == 1
    assert handing_to(first.port) in page(second.port, "/")
    # It serves no lab: no second lab was made, and the first is still the lab's server.
    assert len(lab) == 1 and record()["port"] == first.port
    said = [entry.getMessage() for entry in caplog.records if entry.name == handover.__name__]
    assert len(said) == 1 and f"port {first.port}" in said[0] and f"port {second.port}" in said[0]


def test_the_stand_ins_page_leaves_its_own_address_in_the_tab_before_it_sends_the_browser_on(lab, start):
    # The launcher stops the lab's server when the tab that started it is closed. The page of a tab
    # that was sent there then goes back to this address, its own stand-in's, which runs for as long
    # as the tab is open, and becomes the lab's server. window.name stays with the tab's frame as it
    # goes from one address to the next; the client reads what follows "m6lab:".
    start().listening()
    second = start().listening()
    body = page(second.port, "/?room=3d")
    leave = 'window.name = "m6lab:" + location.href;'
    assert body.count(leave) == 1 and body.index(leave) < body.index("location.replace(")


@pytest.mark.parametrize("method, path", [
    ("GET", "/api/session"), ("GET", "/api/server"), ("GET", "/api/events"), ("POST", "/api/chat"),
    ("POST", "/api/setup"), ("GET", "/assets/index-3f2a.js"), ("GET", "/favicon.ico"), ("POST", "/"),
])
def test_a_stand_in_answers_nothing_but_its_page(lab, start, method, path):
    start().listening()
    second = start().listening()
    status, headers, body = ask(second.port, path, method)
    assert (status, headers["content-type"]) == (404, "application/json")
    assert json.loads(body) == {"detail": handover.NOT_HERE}


def test_a_stand_in_opens_no_websocket(lab, start):
    start().listening()
    second = start().listening()
    with socket.create_connection((HOST, second.port), timeout=5) as raw:
        raw.sendall(b"GET /api/tui HTTP/1.1\r\nHost: lab\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n"
                    b"Sec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\nSec-WebSocket-Version: 13\r\n\r\n")
        answer = b""
        while not answer.endswith(b"}") and (chunk := raw.recv(4096)):
            answer += chunk
    assert answer.startswith(b"HTTP/1.1 404") and handover.NOT_HERE.encode() in answer


def test_the_query_is_carried_over_and_cannot_become_part_of_the_page(lab, start):
    first = start().listening()
    second = start().listening()
    body = page(second.port, '/?room=3d&x="></a></script><script>alert(1)</script>')
    assert body.count("<script>") == 1 and "alert(1)</script>" not in body
    assert handing_to(first.port, "?room=3d&amp;x=&quot;&gt;&lt;/a&gt;&lt;/script&gt;&lt;script&gt;alert(1)"
                                  "&lt;/script&gt;") in body
    assert (f'location.replace("../{first.port}/?room=3d\\u0026x=\\"\\u003e\\u003c/a\\u003e'
            '\\u003c/script\\u003e\\u003cscript\\u003ealert(1)\\u003c/script\\u003e")') in body


def test_a_stand_in_that_finds_the_lab_server_again_stays_a_stand_in(lab, start):
    first = start().listening()
    second = start().listening()
    for _ in range(3):
        assert handing_to(first.port) in page(second.port)
    assert len(lab) == 1 and record()["port"] == first.port


# -- a record that is dead is taken over ---------------------------------------------------------------------

def test_a_record_whose_server_is_gone_is_taken_over(lab, start):
    gone = subprocess.Popen([sys.executable, "-c", "pass"])
    gone.wait()
    write_record(pid=gone.pid, port=free_port(), token="the-server-that-was", host=HOST)
    second = start().listening()
    assert page(second.port) == LAB_PAGE
    assert record() == {"pid": os.getpid(), "port": second.port, "token": lab[0].state.token, "host": HOST}


@pytest.mark.parametrize("status, kind, body", [
    (200, "application/json", b'{"token": "another-start"}'),      # a server that is not the recorded one
    (404, "text/html", b"<html><title>404: Not Found</title></html>"),
    (200, "text/plain", b"something else entirely"),
])
def test_a_record_whose_port_another_program_holds_now_is_taken_over(lab, start, status, kind, body):
    class Other(BaseHTTPRequestHandler):
        def do_GET(self) -> None:
            self.send_response(status)
            self.send_header("Content-Type", kind)
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)

        def log_message(self, *args) -> None:
            pass

    other = ThreadingHTTPServer((HOST, 0), Other)
    threading.Thread(target=other.serve_forever, daemon=True).start()
    try:
        write_record(pid=os.getpid(), port=other.server_address[1], token="the-server-that-was", host=HOST)
        second = start().listening()
        assert page(second.port) == LAB_PAGE and record()["port"] == second.port
    finally:
        other.shutdown()
        other.server_close()


def test_the_recorded_server_is_asked_where_the_launchers_proxy_reaches_it(lab, start):
    # The proxy reaches a port on this machine at localhost, and the browser goes nowhere else. A
    # server at the address the record names answers there with the record's token, but the browser
    # would reach nothing on that port: this start serves the lab itself.
    said = b'{"token": "the-server-elsewhere"}'

    class Elsewhere(BaseHTTPRequestHandler):
        def do_GET(self) -> None:
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(said)))
            self.end_headers()
            self.wfile.write(said)

        def log_message(self, *args) -> None:
            pass

    elsewhere = ThreadingHTTPServer(("127.0.0.2", 0), Elsewhere)   # this machine, where localhost is not
    threading.Thread(target=elsewhere.serve_forever, daemon=True).start()
    try:
        write_record(pid=os.getpid(), port=elsewhere.server_address[1], token="the-server-elsewhere",
                     host="127.0.0.2")
        second = start().listening()
        assert page(second.port) == LAB_PAGE and record()["port"] == second.port
    finally:
        elsewhere.shutdown()
        elsewhere.server_close()


def test_a_record_whose_port_takes_the_question_and_never_answers_is_taken_over(lab, start, monkeypatch):
    monkeypatch.setattr(handover, "ANSWER_S", 0.3)
    with socket.create_server((HOST, 0)) as silent:          # it takes connections, and says nothing
        write_record(pid=os.getpid(), port=silent.getsockname()[1], token="the-server-that-was", host=HOST)
        began = time.monotonic()
        second = start().listening()
        assert time.monotonic() - began >= 0.3
        assert page(second.port) == LAB_PAGE and record()["port"] == second.port


@pytest.mark.parametrize("text", [
    '{"pid": 1, "port": 4', '[1, 2, 3]', '{"pid": 1, "port": 4}', '{"pid": 1, "port": 70000, "token": "t"}',
])
def test_a_record_that_cannot_be_used_is_taken_over(lab, start, text):
    settings.STATE_DIR.mkdir(parents=True)
    (settings.STATE_DIR / handover.RECORD_NAME).write_text(text)
    second = start().listening()
    assert page(second.port) == LAB_PAGE and record()["port"] == second.port


def test_a_record_whose_port_is_out_of_range_is_not_read_as_the_port_it_wraps_to(lab, start):
    # The system takes port P + 65536 for P. A record that named it would send the page's visitors
    # to an address that is not the lab's server, though P answers with the record's token.
    first = start().listening()
    write_record(**{**record(), "port": first.port + 65536})
    second = start().listening()
    assert page(second.port) == LAB_PAGE and record()["port"] == second.port


# -- starts at once ----------------------------------------------------------------------------------------------

def test_a_start_looks_at_the_record_only_while_it_holds_the_lock(lab, start):
    settings.STATE_DIR.mkdir(parents=True)
    with open(settings.STATE_DIR / handover.LOCK_NAME, "a") as held:
        fcntl.flock(held, fcntl.LOCK_EX)
        waiting = start()
        with pytest.raises(AssertionError, match="nothing listens"):
            waiting.listening(within=0.5)
        assert record() is None and lab == []
    waiting.listening()
    assert record()["port"] == waiting.port


def test_a_start_while_the_first_is_still_starting_waits_for_it(lab, start, monkeypatch):
    # The first keeps the lock until it listens. A start that looked at the record any sooner would
    # find a server that does not answer yet, and serve a lab beside it.
    holding, go = threading.Event(), threading.Event()
    make = serving._lab

    def first_one_held():
        first_one = not lab
        web = make()
        return held_as_it_starts(web, holding, go) if first_one else web

    monkeypatch.setattr(serving, "_lab", first_one_held)
    first = start()
    try:
        assert holding.wait(15)
        second = start()
        with pytest.raises(AssertionError, match="nothing listens"):
            second.listening(within=0.5)
        assert len(lab) == 1 and record()["port"] == first.port
    finally:
        go.set()
    first.listening()
    assert handing_to(first.port) in page(second.listening().port) and len(lab) == 1


def test_starts_at_once_give_exactly_one_lab_server(lab, start):
    together = threading.Barrier(4)
    starts = [start(together=together) for _ in range(4)]
    for each in starts:
        each.listening()
    [web] = lab
    served = record()
    assert served["token"] == web.state.token
    for each in starts:
        if each.port == served["port"]:
            assert page(each.port) == LAB_PAGE
        else:
            assert handing_to(served["port"]) in page(each.port)


# -- the stand-in becomes the lab's server ---------------------------------------------------------------------

def test_a_stand_in_becomes_the_lab_server_when_the_first_stops(lab, start, caplog):
    caplog.set_level(logging.INFO, logger=handover.__name__)
    first = start().listening()
    second = start().listening()
    first.stop()
    assert record() is None
    assert page(second.port, "/?room=3d") == LAB_PAGE
    web = lab[1]
    assert web.state.engine.started
    assert record() == {"pid": os.getpid(), "port": second.port, "token": web.state.token, "host": HOST}
    assert json.loads(ask(second.port, handover.TOKEN_PATH)[2]) == {"token": web.state.token}
    said = [entry.getMessage() for entry in caplog.records if entry.name == handover.__name__]
    assert len(said) == 2 and all(f"port {first.port}" in line and f"port {second.port}" in line for line in said)
    assert "no longer answers" in said[1]
    # A later start finds it, and is sent there.
    third = start().listening()
    assert handing_to(second.port) in page(third.port)
    # As it stops, it lets go of the lab, and of its record.
    second.stop()
    assert web.state.engine.stopped and record() is None


def test_a_stand_in_follows_the_lab_server_to_its_new_port_and_says_so(lab, start, caplog):
    caplog.set_level(logging.INFO, logger=handover.__name__)
    first = start().listening()
    second, third = start().listening(), start().listening()
    first.stop()
    assert page(second.port) == LAB_PAGE                 # the second serves the lab now
    assert handing_to(second.port) in page(third.port)   # and the third sends its visitors there
    second.stop()
    assert page(third.port) == LAB_PAGE
    said = [entry.getMessage() for entry in caplog.records if entry.name == handover.__name__]
    assert said[-2:] == [handover.SENDING % (second.port, third.port),
                         handover.TAKING_OVER % (second.port, third.port)]


def test_a_stand_in_takes_over_from_a_lab_server_that_ended_without_a_word(lab, start):
    first = start().listening()
    second = start().listening()
    left = record()
    first.stop()
    write_record(**left)                     # as a server killed outright leaves it
    assert page(second.port) == LAB_PAGE and record()["port"] == second.port


def test_a_stand_in_asked_twice_at_once_as_it_takes_over_serves_the_lab_to_both(lab, start, monkeypatch):
    first = start().listening()
    second = start().listening()
    left = record()
    first.stop()
    write_record(**left)                     # so that the look takes a while: see below
    asked = handover.answers
    monkeypatch.setattr(handover, "answers", lambda found: time.sleep(0.3) or asked(found))
    pages = []
    askers = [threading.Thread(target=lambda: pages.append(page(second.port))) for _ in range(2)]
    for asker in askers:
        asker.start()
    for asker in askers:
        asker.join(15)
    assert pages == [LAB_PAGE, LAB_PAGE] and len(lab) == 2 and record()["port"] == second.port


def test_two_stand_ins_asked_at_once_give_one_lab_server(lab, start):
    first = start().listening()
    one, other = start().listening(), start().listening()
    first.stop()
    pages = {}
    askers = [threading.Thread(target=lambda each=each: pages.update({each.port: page(each.port)}))
              for each in (one, other)]
    for asker in askers:
        asker.start()
    for asker in askers:
        asker.join(15)
    served = record()["port"]
    [handed] = [port for port in pages if port != served]
    assert pages[served] == LAB_PAGE and handing_to(served) in pages[handed] and len(lab) == 2


# -- a lab's folder that cannot be written -------------------------------------------------------------------------

def test_a_labs_folder_that_cannot_be_written_means_each_start_serves_the_lab_as_before(lab, start, tmp_path,
                                                                                            monkeypatch):
    (tmp_path / "taken").write_text("a file where the folder would be")
    monkeypatch.setattr(settings, "STATE_DIR", tmp_path / "taken" / "state")
    first = start().listening()
    second = start().listening()
    assert page(first.port) == LAB_PAGE and page(second.port) == LAB_PAGE and len(lab) == 2
    first.stop()
    second.stop()


# -- as processes of their own, which a signal ends ------------------------------------------------------------

class Process:
    """`python -m lab.server --port N` as a process of its own, serving a quiet lab, with the lab's
    folder of the test (tests/quiet_server.py). What it says goes to a file beside that folder."""

    def __init__(self) -> None:
        self.port = free_port()
        environment = {**os.environ, "M6LAB_STATE_DIR": str(settings.STATE_DIR),
                       "QUIET_SITE": str(settings.STATE_DIR.parent / "site")}
        with open(settings.STATE_DIR.parent / f"server-{self.port}.out", "w") as said:
            self.process = subprocess.Popen([sys.executable, str(QUIET_SERVER), "--port", str(self.port)],
                                            env=environment, stdout=said, stderr=subprocess.STDOUT)
        self.pid = self.process.pid

    def listening(self) -> "Process":
        deadline = time.monotonic() + 30
        while time.monotonic() < deadline and self.process.poll() is None:
            try:
                socket.create_connection((HOST, self.port), timeout=0.5).close()
                return self
            except OSError:
                time.sleep(0.05)
        raise AssertionError(f"nothing listens on port {self.port}")

    def end(self, how: signal.Signals) -> None:
        self.process.send_signal(how)
        self.process.wait(15)


@pytest.fixture
def processes(lab):
    """Begin a lab server process. Each one still running is ended after the test."""
    begun = []

    def begin() -> Process:
        begun.append(Process().listening())
        return begun[-1]

    yield begin
    for each in begun:
        if each.process.poll() is None:
            each.process.kill()
            each.process.wait(15)


@pytest.mark.parametrize("how", [signal.SIGTERM, signal.SIGINT])
def test_a_lab_server_process_ended_by_a_signal_removes_its_record(processes, how):
    first = processes()
    assert record()["pid"] == first.pid and record()["port"] == first.port
    first.end(how)
    assert record() is None


def test_a_stand_in_process_hands_over_then_serves_the_lab_once_the_first_has_ended(processes):
    first = processes()
    second = processes()
    assert handing_to(first.port, "?room=3d") in page(second.port, "/?room=3d")
    first.end(signal.SIGTERM)
    assert page(second.port) == LAB_PAGE and record()["pid"] == second.pid
    said = (settings.STATE_DIR / "server.log").read_text()
    assert (handover.SENDING % (first.port, second.port) in said
            and handover.TAKING_OVER % (first.port, second.port) in said)
    second.end(signal.SIGTERM)
    assert record() is None


def test_a_stand_in_process_ended_by_a_signal_leaves_the_lab_servers_record_alone(processes):
    first = processes()
    second = processes()
    second.end(signal.SIGTERM)
    assert record()["pid"] == first.pid and page(first.port) == LAB_PAGE


def test_a_lab_server_process_killed_outright_is_taken_over(processes):
    first = processes()
    second = processes()
    first.end(signal.SIGKILL)
    assert record()["pid"] == first.pid         # it had no chance to remove it
    assert page(second.port) == LAB_PAGE and record()["pid"] == second.pid
