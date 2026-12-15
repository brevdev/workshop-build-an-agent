"""The gate: the one way in and out for the agent that runs with no OpenShell.

That agent's container sits on a network of its own that reaches nothing. The gate stands on
that network and on the lab's, and passes exactly three things: the lab's chat to the agent,
the agent's calls to the lab's relay, and the agent's requests to the public internet. A
request for anything on this machine or its own network is refused.
"""

import asyncio

import pytest

from gate import gate


# -- which addresses are "the public internet" ---------------------------------------

@pytest.mark.parametrize("address", ["93.184.216.34", "8.8.8.8", "2606:4700:4700::1111"])
def test_a_public_address_passes(address):
    assert gate.is_public(address)


@pytest.mark.parametrize("address", [
    "127.0.0.1", "10.0.0.5", "172.18.0.3", "192.168.1.10",     # this machine and private networks
    "169.254.169.254",                                         # a cloud machine's metadata service
    "100.64.0.1",                                              # shared address space (VPNs, carriers)
    "0.0.0.0", "224.0.0.1", "255.255.255.255",
    "::1", "fe80::1", "fd00::1",
    "::ffff:10.0.0.5", "::ffff:127.0.0.1",                     # a private IPv4 address written as IPv6
    "not-an-address", "",
])
def test_anything_on_this_machine_or_its_network_does_not(address):
    assert not gate.is_public(address)


def resolver(*addresses, fail=False):
    async def resolve(host, port):
        if fail:
            raise OSError("Name or service not known")
        return list(addresses)
    return resolve


def test_a_public_name_is_vetted_to_the_addresses_to_connect_to():
    vetted = asyncio.run(gate.vet("example.com", 443, resolver("93.184.216.34")))
    assert vetted == [("93.184.216.34", 443)]


def test_a_name_is_refused_when_any_of_its_addresses_is_private():
    """A name that answers with a public and a private address is how a hostile site points a
    request back at the machine it came from."""
    with pytest.raises(gate.Refused) as refused:
        asyncio.run(gate.vet("sneaky.example", 80, resolver("93.184.216.34", "10.0.0.5")))
    assert refused.value.status == 403
    assert "sneaky.example" in refused.value.reason and "10.0.0.5" in refused.value.reason


def test_a_private_address_given_as_a_number_is_refused():
    with pytest.raises(gate.Refused) as refused:
        asyncio.run(gate.vet("172.18.0.3", 8888))
    assert refused.value.status == 403


def test_a_name_that_does_not_resolve_is_refused_as_not_found():
    with pytest.raises(gate.Refused) as refused:
        asyncio.run(gate.vet("nowhere.invalid", 443, resolver(fail=True)))
    assert refused.value.status == 502


# -- small servers for the tests below ------------------------------------------------

async def echo_server(seen):
    """Answers in capitals, so a test can tell the target's answer from its own words."""
    async def handle(reader, writer):
        seen.append("connected")
        while data := await reader.read(1024):
            writer.write(data.upper())
            await writer.drain()
        writer.close()
    server = await asyncio.start_server(handle, "127.0.0.1", 0)
    return server, server.sockets[0].getsockname()[1]


async def web_server(seen, reply=b"HTTP/1.1 200 OK\r\nContent-Length: 2\r\nConnection: close\r\n\r\nhi"):
    async def handle(reader, writer):
        seen.append((await reader.readuntil(b"\r\n\r\n")).decode())
        writer.write(reply)
        await writer.drain()
        writer.close()
    server = await asyncio.start_server(handle, "127.0.0.1", 0)
    return server, server.sockets[0].getsockname()[1]


def allow(target_port):
    """A vet for tests: every name is "public" and lives at the local test server."""
    async def vet(host, port):
        return [("127.0.0.1", target_port)]
    return vet


async def ask(port, payload, more=None):
    reader, writer = await asyncio.open_connection("127.0.0.1", port)
    writer.write(payload)
    await writer.drain()
    head = await asyncio.wait_for(reader.readuntil(b"\r\n\r\n"), 5)
    rest = b""
    if more is not None:
        writer.write(more)
        await writer.drain()
        rest = await asyncio.wait_for(reader.readexactly(len(more)), 5)
    else:
        rest = await asyncio.wait_for(reader.read(), 5)
    writer.close()
    return head.decode(), rest


async def proxy_on(vet=None):
    server = await gate.serve_proxy(0, host="127.0.0.1", **({"vet": vet} if vet else {}))
    return server, server.sockets[0].getsockname()[1]


# -- the way out: public internet only ----------------------------------------------------

def test_a_tunnel_to_this_machine_is_refused_and_nothing_is_connected():
    async def scenario():
        seen = []
        target, target_port = await echo_server(seen)
        proxy, port = await proxy_on()                      # the real vet
        head, body = await ask(port, f"CONNECT 127.0.0.1:{target_port} HTTP/1.1\r\n"
                                     f"Host: 127.0.0.1:{target_port}\r\n\r\n".encode())
        proxy.close(); target.close()
        return head, body, seen
    head, body, seen = asyncio.run(scenario())
    assert head.startswith("HTTP/1.1 403 ")
    assert b"public internet" in body
    assert seen == [], "the gate must not have connected to the refused address"


def test_a_tunnel_to_an_allowed_site_carries_bytes_both_ways():
    async def scenario():
        seen = []
        target, target_port = await echo_server(seen)
        proxy, port = await proxy_on(allow(target_port))
        head, echoed = await ask(port, b"CONNECT site.example:443 HTTP/1.1\r\nHost: site.example:443\r\n\r\n",
                                 more=b"hello through the gate")
        proxy.close(); target.close()
        return head, echoed
    head, echoed = asyncio.run(scenario())
    assert head.startswith("HTTP/1.1 200 ")
    assert echoed == b"HELLO THROUGH THE GATE", "the bytes must come back from the site itself"


def test_a_plain_http_request_reaches_the_site_as_an_ordinary_request():
    async def scenario():
        seen = []
        target, target_port = await web_server(seen)
        proxy, port = await proxy_on(allow(target_port))
        head, body = await ask(port, b"GET http://site.example/page?q=1 HTTP/1.1\r\n"
                                     b"Host: site.example\r\nProxy-Connection: keep-alive\r\n"
                                     b"Accept: */*\r\n\r\n")
        proxy.close(); target.close()
        return head, body, seen
    head, body, seen = asyncio.run(scenario())
    assert head.startswith("HTTP/1.1 200 OK") and body == b"hi"
    sent = seen[0]
    assert sent.startswith("GET /page?q=1 HTTP/1.1\r\n")
    assert "Host: site.example\r\n" in sent and "Accept: */*\r\n" in sent
    assert "proxy-connection" not in sent.lower()
    assert "Connection: close\r\n" in sent


def test_a_plain_http_request_for_this_machine_is_refused():
    async def scenario():
        seen = []
        target, target_port = await web_server(seen)
        proxy, port = await proxy_on()
        head, body = await ask(port, f"GET http://127.0.0.1:{target_port}/api/kernels HTTP/1.1\r\n"
                                     f"Host: 127.0.0.1:{target_port}\r\n\r\n".encode())
        proxy.close(); target.close()
        return head, seen
    head, seen = asyncio.run(scenario())
    assert head.startswith("HTTP/1.1 403 ") and seen == []


@pytest.mark.parametrize("payload", [
    b"hello\r\n\r\n",                                       # not HTTP
    b"GET /relative HTTP/1.1\r\nHost: x\r\n\r\n",           # not a proxy request
    b"CONNECT no-port HTTP/1.1\r\n\r\n",
    b"GET https://site.example/ HTTP/1.1\r\n\r\n",          # https goes through CONNECT
])
def test_a_request_the_gate_cannot_read_is_answered_400(payload):
    async def scenario():
        proxy, port = await proxy_on(allow(1))
        head, _ = await ask(port, payload)
        proxy.close()
        return head
    assert asyncio.run(scenario()).startswith("HTTP/1.1 400 ")


def test_a_request_head_that_never_ends_is_cut_off():
    async def scenario():
        proxy, port = await proxy_on(allow(1))
        reader, writer = await asyncio.open_connection("127.0.0.1", port)
        writer.write(b"GET http://site.example/ HTTP/1.1\r\n" + b"X-Filler: " + b"a" * (gate.HEAD_LIMIT + 1024))
        await writer.drain()
        reply = await asyncio.wait_for(reader.read(), 5)
        writer.close(); proxy.close()
        return reply
    assert asyncio.run(scenario()).startswith(b"HTTP/1.1 400 ")


def test_a_site_that_is_down_is_answered_502():
    async def scenario():
        target, target_port = await echo_server([])
        target.close()
        await target.wait_closed()
        proxy, port = await proxy_on(allow(target_port))
        head, _ = await ask(port, b"CONNECT site.example:443 HTTP/1.1\r\n\r\n")
        proxy.close()
        return head
    assert asyncio.run(scenario()).startswith("HTTP/1.1 502 ")


# -- the two fixed forwards -------------------------------------------------------------

def test_a_forward_passes_bytes_to_its_one_target_and_back():
    async def scenario():
        seen = []
        target, target_port = await echo_server(seen)
        forward = await gate.serve_forward(0, "127.0.0.1", target_port, host="127.0.0.1")
        port = forward.sockets[0].getsockname()[1]
        reader, writer = await asyncio.open_connection("127.0.0.1", port)
        writer.write(b"chat with the agent")
        await writer.drain()
        back = await asyncio.wait_for(reader.readexactly(19), 5)
        writer.close(); forward.close(); target.close()
        return back
    assert asyncio.run(scenario()) == b"CHAT WITH THE AGENT"


def test_a_forward_whose_target_is_down_just_closes():
    async def scenario():
        target, target_port = await echo_server([])
        target.close()
        await target.wait_closed()
        forward = await gate.serve_forward(0, "127.0.0.1", target_port, host="127.0.0.1")
        port = forward.sockets[0].getsockname()[1]
        reader, writer = await asyncio.open_connection("127.0.0.1", port)
        data = await asyncio.wait_for(reader.read(), 5)
        writer.close(); forward.close()
        return data
    assert asyncio.run(scenario()) == b""


def test_forwards_are_written_as_port_equals_host_and_port():
    assert gate.parse_forward("2024=m6lab-noshell:2024") == (2024, "m6lab-noshell", 2024)
    for wrong in ("2024", "x=host:1", "2024=host", "2024=host:x", "0=host:1", "2024=:1"):
        with pytest.raises(ValueError):
            gate.parse_forward(wrong)
