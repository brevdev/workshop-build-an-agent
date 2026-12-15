"""The gate: the one way in and out for the agent that runs with no OpenShell.

That agent runs as root in an ordinary container, and Module 6 shows that it does what a web
page tells it to. So the lab does not put it on the same network as your JupyterLab. Its
container sits on a Docker network of its own that reaches nothing at all, and this small
program, in a container of its own, stands on that network and on the lab's. It passes three
things and nothing else:

  --forward 2024=m6lab-noshell:2024   the lab's chat, in to the agent
  --forward 17690=<lab>:17690         the agent's model and search calls, out to the lab's
                                      relay, which adds the real keys outside both containers
  --proxy 17691                       the agent's web requests, out to the PUBLIC internet

The proxy is where the fence is. It looks up the name it is asked for, refuses the request if
any address behind that name is on this machine or its own network (private, loopback,
link-local, a cloud machine's metadata service), and then connects to the address it checked,
not to the name again. It holds no keys and reads no traffic: an https request passes through
as an opaque tunnel.

This is a crude, hand-made version of what OpenShell does properly. It checks an address; it
knows nothing about which program is asking, which method or path, or which key. Module 6's
exercises build the real thing.

Standard library only.   Run:  python gate.py --proxy 17691 --forward 2024=host:2024
"""

from __future__ import annotations

import argparse
import asyncio
import contextlib
import ipaddress
import socket
import sys
from urllib.parse import urlsplit

HEAD_LIMIT = 64 * 1024      # bytes of request line and headers the proxy will read
HEAD_TIMEOUT = 15.0         # seconds a client has to send them
CONNECT_TIMEOUT = 15.0      # seconds to reach a site
WHY = ("The agent with no OpenShell may reach the public internet and the lab's own stand-in "
       "services. Nothing else on this machine or its network.")


class Refused(Exception):
    """The gate will not make this connection. `status` is the HTTP status to answer with."""

    def __init__(self, status: int, reason: str):
        super().__init__(reason)
        self.status = status
        self.reason = reason


def is_public(address: str) -> bool:
    """True for an address on the public internet; False for anything on this machine, a
    private network, a link-local range, or anything that is not an address at all."""
    try:
        ip = ipaddress.ip_address(address)
    except ValueError:
        return False
    # An IPv4 address can be written inside an IPv6 one; judge the address it really is.
    for inner in ("ipv4_mapped", "sixtofour"):
        hidden = getattr(ip, inner, None)
        if hidden is not None:
            ip = hidden
            break
    else:
        teredo = getattr(ip, "teredo", None)
        if teredo is not None:
            return all(is_public(str(part)) for part in teredo)
    return ip.is_global and not ip.is_multicast


async def resolve(host: str, port: int) -> list[str]:
    """Every address the name has."""
    found = await asyncio.get_running_loop().getaddrinfo(host, port, type=socket.SOCK_STREAM)
    return [entry[4][0] for entry in found]


async def vet(host: str, port: int, resolve=resolve) -> list[tuple[str, int]]:
    """The addresses to connect to for `host`, each checked, or Refused.

    One private address among several refuses the name: a site that answers with both is
    pointing the request back at the machine it came from.
    """
    try:
        addresses = list(dict.fromkeys(await resolve(host, port)))
    except OSError:
        addresses = []
    if not addresses:
        raise Refused(502, f"The lab's gate could not find {host}.")
    for address in addresses:
        if not is_public(address):
            raise Refused(403, f"Refused by the lab's gate: {host} is not on the public internet "
                               f"(it is at {address}). {WHY}")
    return [(address, port) for address in addresses]


# --- Moving bytes ---------------------------------------------------------------------

async def _copy(reader: asyncio.StreamReader, writer: asyncio.StreamWriter) -> None:
    try:
        while data := await reader.read(65536):
            writer.write(data)
            await writer.drain()
    except (ConnectionError, OSError):
        pass
    finally:
        with contextlib.suppress(Exception):
            if writer.can_write_eof():
                writer.write_eof()


async def _join(near_reader, near_writer, far_reader, far_writer) -> None:
    """Pass bytes both ways between two connections until both have finished, then close both."""
    try:
        await asyncio.gather(_copy(near_reader, far_writer), _copy(far_reader, near_writer))
    finally:
        for writer in (near_writer, far_writer):
            with contextlib.suppress(Exception):
                writer.close()


async def _answer(writer: asyncio.StreamWriter, status: int, text: str) -> None:
    words = {400: "Bad Request", 403: "Forbidden", 502: "Bad Gateway"}.get(status, "Error")
    body = (text + "\n").encode()
    with contextlib.suppress(Exception):
        writer.write(f"HTTP/1.1 {status} {words}\r\nContent-Type: text/plain; charset=utf-8\r\n"
                     f"Content-Length: {len(body)}\r\nConnection: close\r\n\r\n".encode() + body)
        await writer.drain()
        writer.close()


async def _reach(addresses: list[tuple[str, int]]):
    """Connect to the first checked address that answers."""
    for address, port in addresses:
        try:
            return await asyncio.wait_for(asyncio.open_connection(address, port), CONNECT_TIMEOUT)
        except (OSError, asyncio.TimeoutError):
            continue
    return None


def _say(line: str) -> None:
    print(line, flush=True)


# --- The way out ------------------------------------------------------------------------

def _host_and_port(target: str, default: int | None) -> tuple[str, int]:
    """Split `host:port` (or `[v6]:port`); ValueError when it cannot be read."""
    parts = urlsplit("//" + target)
    host, port = parts.hostname, parts.port or default
    if not host or not port:
        raise ValueError(target)
    return host, port


async def _proxy(reader: asyncio.StreamReader, writer: asyncio.StreamWriter, vet) -> None:
    try:
        head = await asyncio.wait_for(reader.readuntil(b"\r\n\r\n"), HEAD_TIMEOUT)
        lines = head.decode("latin-1").split("\r\n")
        method, target, version = lines[0].split(" ")
        if not version.startswith("HTTP/"):
            raise ValueError(lines[0])
        if method == "CONNECT":
            host, port = _host_and_port(target, None)
            path = None
        else:
            url = urlsplit(target)
            if url.scheme != "http":
                raise ValueError(target)
            host, port = _host_and_port(url.netloc, 80)
            path = (url.path or "/") + (f"?{url.query}" if url.query else "")
    except (ValueError, asyncio.IncompleteReadError, asyncio.LimitOverrunError,
            asyncio.TimeoutError, ConnectionError):
        await _answer(writer, 400, "The lab's gate takes HTTP proxy requests only.")
        return

    try:
        addresses = await vet(host, port)
    except Refused as refused:
        _say(f"REFUSED {method} {host}:{port}")
        await _answer(writer, refused.status, refused.reason)
        return
    upstream = await _reach(addresses)
    if upstream is None:
        _say(f"UNREACHABLE {method} {host}:{port}")
        await _answer(writer, 502, f"The lab's gate could not reach {host}:{port}.")
        return
    _say(f"PASSED {method} {host}:{port}")
    up_reader, up_writer = upstream
    if path is None:
        writer.write(b"HTTP/1.1 200 Connection established\r\n\r\n")
        await writer.drain()
    else:
        # The site gets an ordinary request: its path, not the whole URL, and none of the
        # headers that were meant for the proxy. One request per connection keeps this simple.
        kept = [line for line in lines[1:] if line
                and not line.lower().startswith(("proxy-", "connection:"))]
        up_writer.write("\r\n".join([f"{method} {path} {version}", *kept, "Connection: close",
                                     "", ""]).encode("latin-1"))
        await up_writer.drain()
    await _join(reader, writer, up_reader, up_writer)


async def serve_proxy(port: int, host: str = "0.0.0.0", vet=vet) -> asyncio.Server:
    """Listen for HTTP proxy requests (CONNECT tunnels and plain http) and pass the public ones."""
    async def handle(reader, writer):
        with contextlib.suppress(Exception):
            await _proxy(reader, writer, vet)
    return await asyncio.start_server(handle, host, port, limit=HEAD_LIMIT)


# --- The fixed forwards -----------------------------------------------------------------

def parse_forward(text: str) -> tuple[int, str, int]:
    """`2024=m6lab-noshell:2024` → (2024, "m6lab-noshell", 2024)."""
    listen, _, target = text.partition("=")
    host, _, port = target.rpartition(":")
    if not (listen.isdigit() and port.isdigit() and host and int(listen) and int(port)):
        raise ValueError(f"a forward is written PORT=HOST:PORT, not {text!r}")
    return int(listen), host, int(port)


async def serve_forward(port: int, target_host: str, target_port: int,
                        host: str = "0.0.0.0") -> asyncio.Server:
    """Pass every connection on `port` to one fixed target. The target is looked up when a
    connection arrives, so it need not exist yet when the gate starts."""
    async def handle(reader, writer):
        try:
            up_reader, up_writer = await asyncio.wait_for(
                asyncio.open_connection(target_host, target_port), CONNECT_TIMEOUT)
        except (OSError, asyncio.TimeoutError):
            with contextlib.suppress(Exception):
                writer.close()
            return
        await _join(reader, writer, up_reader, up_writer)
    return await asyncio.start_server(handle, host, port)


async def _run(proxy_port: int | None, forwards: list[tuple[int, str, int]], host: str) -> None:
    servers = [await serve_forward(port, target, target_port, host=host)
               for port, target, target_port in forwards]
    if proxy_port:
        servers.append(await serve_proxy(proxy_port, host=host))
    for port, target, target_port in forwards:
        _say(f"forwarding :{port} to {target}:{target_port}")
    if proxy_port:
        _say(f"passing web requests on :{proxy_port} to the public internet only")
    await asyncio.gather(*(server.serve_forever() for server in servers))


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    parser.add_argument("--proxy", type=int, help="port for the agent's web requests")
    parser.add_argument("--forward", action="append", default=[], type=parse_forward,
                        metavar="PORT=HOST:PORT", help="pass one port to one fixed target")
    parser.add_argument("--host", default="0.0.0.0")
    args = parser.parse_args(argv)
    if not args.proxy and not args.forward:
        parser.error("nothing to do: give --proxy, --forward, or both")
    with contextlib.suppress(KeyboardInterrupt):
        asyncio.run(_run(args.proxy, args.forward, args.host))
    return 0


if __name__ == "__main__":
    sys.exit(main())
