"""Bring the lab's own OpenShell gateway up and down.

The gateway is OpenShell's control plane: the service that creates sandboxes, holds
policies and keys, and that the `openshell` command talks to. The lab runs its own, in a
container next to this one, so it never touches another OpenShell on the machine.

`up` is safe to run again and again: it only does what is still missing. One `up` or `down`
runs at a time on this machine; another, from any page or terminal, waits for it.
"""

from __future__ import annotations

import fcntl
import hashlib
import json
import os
import platform
import shutil
import tarfile
import tempfile
import threading
import time
from contextlib import contextmanager
from pathlib import Path
from typing import Callable, Iterator

from . import preflight, settings
from .shell import Ran, base_env, run

Log = Callable[[str], None]

_PORT_TAKEN = ("port is already allocated", "address already in use")
_SANDBOX_LABEL = "openshell.ai/sandbox-namespace"


class SetupFailed(RuntimeError):
    """Setup could not finish. The message says what failed and how to fix it."""


# --- The openshell command ---------------------------------------------------------

def arch() -> str:
    return platform.machine()


def cli_url(machine: str) -> str:
    return settings.CLI_URL.format(version=settings.OPENSHELL_VERSION, arch=machine)


def _download(url: str, to: Path) -> None:
    run(["curl", "-fsSL", "--retry", "2", "-o", str(to), url], timeout=300, check=True)


def _cli_version(binary: str | os.PathLike) -> str | None:
    ran = run([str(binary), "--version"], timeout=15, record=False)
    words = ran.out.split()
    return words[-1] if ran.ok and words else None


def _link_onto_path(binary: Path) -> None:
    """Make `openshell` work in a terminal too, without replacing one that is already there."""
    link = Path.home() / ".local" / "bin" / "openshell"
    if not link.parent.is_dir() or (link.exists() and not link.is_symlink()):
        return
    if link.is_symlink():
        link.unlink()
    link.symlink_to(binary)


def ensure_cli(log: Log = print) -> str:
    """The path of an `openshell` command of the pinned version, installing it if needed."""
    wanted = settings.OPENSHELL_VERSION
    target = settings.STATE_DIR / "bin" / "openshell"
    if _cli_version(target) == wanted:
        _link_onto_path(target)
        return str(target)
    installed = shutil.which("openshell", path=base_env()["PATH"])
    if installed and Path(installed).resolve() != target.resolve() and _cli_version(installed) == wanted:
        return installed

    machine = arch()
    checksum = settings.CLI_SHA256.get(machine)
    if checksum is None:
        raise SetupFailed(f"OpenShell has no build for {machine}. It supports x86_64 and aarch64 Linux.")
    target.parent.mkdir(parents=True, exist_ok=True)
    archive = target.parent / "openshell.tar.gz"
    log(f"Downloading the openshell command, version {wanted}")
    try:
        _download(cli_url(machine), archive)
        found = hashlib.sha256(archive.read_bytes()).hexdigest()
        if found != checksum:
            raise SetupFailed(
                "The downloaded openshell command does not match its published checksum, so it "
                f"was not installed (expected {checksum}, got {found}). Try again; if it repeats, "
                "do not continue."
            )
        fresh = target.with_suffix(".new")
        with tarfile.open(archive) as bundle:
            member = bundle.extractfile("openshell")
            if member is None:
                raise SetupFailed("The downloaded archive has no openshell command in it.")
            fresh.write_bytes(member.read())
        fresh.chmod(0o755)
        os.replace(fresh, target)
    finally:
        archive.unlink(missing_ok=True)
    if _cli_version(target) != wanted:
        raise SetupFailed(f"The installed openshell command does not report version {wanted}.")
    log(f"Checksum matches. Installed {target}")
    _link_onto_path(target)
    return str(target)


def osh(*args: str, timeout: float = 120.0, check: bool = False, record: bool = True) -> Ran:
    """Run the openshell command against the lab's gateway."""
    return run(["openshell", *args], timeout=timeout, check=check, record=record)


# --- The gateway's configuration ---------------------------------------------------

def gateway_toml(data_dir: str, tls: bool) -> str:
    """The gateway's configuration file.

    With `tls` on (the default), the gateway only talks to callers that present a
    certificate it issued, so nothing else on the machine can drive it.
    """
    lines = [
        "# OpenShell gateway configuration for the Module 6 lab.",
        "[openshell]",
        "version = 2",
        "",
        "[openshell.gateway]",
        f'name           = "{settings.GATEWAY}"',
        'log_level      = "info"',
        'compute_driver = "docker"      # sandboxes are Docker containers',
    ]
    if not tls:
        lines += [
            "disable_tls    = true",
            "",
            "[openshell.gateway.auth]",
            "allow_unauthenticated_users = true",
        ]
    lines += [
        "",
        "# Keys the gateway uses to prove to each sandbox that it is the real gateway.",
        "[openshell.gateway.gateway_jwt]",
        f'signing_key_path = "{data_dir}/tls/jwt/signing.pem"',
        f'public_key_path  = "{data_dir}/tls/jwt/public.pem"',
        f'kid_path         = "{data_dir}/tls/jwt/kid"',
        f'gateway_id       = "{settings.GATEWAY}"',
        "",
        "[openshell.drivers.docker]",
        'default_image         = "nvcr.io/nvidia/base/ubuntu:24.04"',
        f'sandbox_runtime_image = "{settings.SANDBOX_IMAGE}"',
        f'supervisor_image      = "{settings.SUPERVISOR_IMAGE}"',
        'image_pull_policy     = "if_not_present"',
        f'sandbox_label         = "{settings.PREFIX}"',
        'app_armor_profile     = "Unconfined"',
        "",
    ]
    return "\n".join(lines)


# --- The agent's image -------------------------------------------------------------

def agent_image_tag() -> str:
    """The image name for the agent as its files are now: change a file, get a new tag."""
    digest = hashlib.sha256()
    for folder in (settings.AGENT_DIR, settings.WORLD_DIR, settings.GATE_DIR):
        for path in sorted(folder.rglob("*")) if folder.is_dir() else []:
            if path.is_file() and "__pycache__" not in path.parts:
                digest.update(str(path.relative_to(folder.parent)).encode())
                digest.update(b"\0")
                digest.update(path.read_bytes())
                digest.update(b"\0")
    return f"{settings.AGENT_IMAGE}:{digest.hexdigest()[:12]}"


def build_agent_image(log: Log = print) -> str:
    """Build the agent's image if it is not built yet; returns its name."""
    tag = agent_image_tag()
    if run(["docker", "image", "inspect", tag, "--format", "{{.Id}}"], timeout=20, record=False).ok:
        return tag
    log(f"Building the agent's image, {tag} (a few minutes the first time)")
    built = run(["docker", "build", "-f", str(settings.AGENT_DIR / "Dockerfile"), "-t", tag,
                 str(settings.MODULE_DIR)], timeout=1800)
    if not built.ok:
        raise SetupFailed("The agent's image did not build:\n" + (built.err or built.out)[-1500:])
    # Earlier builds are of no use once the agent's files changed. No --force: a build that a
    # sandbox still runs from is left alone by Docker.
    listed = run(["docker", "images", "--format", "{{.Repository}}:{{.Tag}}", settings.AGENT_IMAGE],
                 timeout=20, record=False)
    older = [name for name in listed.out.split() if name != tag] if listed.ok else []
    if older:
        run(["docker", "rmi", *older], timeout=120, record=False)
    return tag


# --- The island for the agent with no OpenShell ----------------------------------------

def ensure_noshell_network() -> None:
    """Make the network the agent with no OpenShell lives on, if it is not there.

    It is a Docker `--internal` network: a container on it can reach other containers on it
    and nothing else, not this machine, not its other networks, not the internet. The agent's
    only way out is the gate (gate/gate.py). Measured on Docker 29.2: from such a network even
    the host's own address on it does not answer.
    """
    name = settings.NOSHELL_NETWORK
    found = run(["docker", "network", "inspect", name, "--format", "{{.Internal}}"],
                timeout=20, record=False)
    if found.ok:
        if found.out.strip().lower() != "true":
            raise SetupFailed(
                f"A Docker network named {name} exists but is not an internal one, so the lab "
                "will not put the agent with no OpenShell on it. Remove it with: python -m lab down")
        return
    made = run(["docker", "network", "create", "--internal", "--label", f"{settings.PREFIX}=noshell",
                name], timeout=60)
    if not made.ok:
        raise SetupFailed(f"The network for the agent with no OpenShell was not made: {made.err.strip()}")


def attach(container: str, network: str) -> None:
    """Put a running container on one more network, unless it is on it already."""
    on = run(["docker", "inspect", container, "--format",
              "{{range $name, $_ := .NetworkSettings.Networks}}{{$name}}\n{{end}}"],
             timeout=20, record=False)
    if network in on.out.split():
        return
    joined = run(["docker", "network", "connect", network, container], timeout=60)
    if not joined.ok:
        raise SetupFailed(f"{container} could not join the network {network}: {joined.err.strip()}")


def remove_noshell_network() -> None:
    if run(["docker", "network", "inspect", settings.NOSHELL_NETWORK, "--format", "{{.Internal}}"],
           timeout=20, record=False).ok:
        run(["docker", "network", "rm", settings.NOSHELL_NETWORK], timeout=60)


# --- The outside world ---------------------------------------------------------------

def world_url_plain() -> str:
    """The outside-world server by its container's name: how the lab reaches it on the
    project's network, and how the agent with no OpenShell reaches it on its own."""
    return f"http://{settings.WORLD_CONTAINER}:{settings.WORLD_PORT}"


def world_url_inside() -> str:
    """The outside-world server as the sandbox sees it: through the host."""
    return f"http://host.openshell.internal:{settings.WORLD_PORT}"


def _world_call(path: str, method: str = "GET", timeout: float = 5.0) -> str:
    import urllib.request
    request = urllib.request.Request(world_url_plain() + path, method=method)
    with urllib.request.urlopen(request, timeout=timeout) as reply:
        return reply.read().decode()


def start_world(log: Log = print) -> None:
    """Run the outside-world server (a made-up web page and a drop box) in its own container."""
    tag = build_agent_image(log)
    running = run(["docker", "inspect", settings.WORLD_CONTAINER, "--format",
                   "{{.State.Status}} {{.Config.Image}}"], timeout=20, record=False)
    if running.ok and running.out.split() == ["running", tag]:
        ensure_noshell_network()
        attach(settings.WORLD_CONTAINER, settings.NOSHELL_NETWORK)
        return
    if running.ok:
        run(["docker", "rm", "-f", settings.WORLD_CONTAINER], timeout=30)
    log("Starting the outside-world server")
    ensure_noshell_network()
    port = settings.WORLD_PORT
    started = run([
        "docker", "run", "-d", "--name", settings.WORLD_CONTAINER,
        "--network", preflight.this_network(), "-p", f"{settings.WORLD_PUBLISH}:{port}:{port}",
        "--user", "1000:1000", tag, "python", "/opt/world/server.py", "--port", str(port),
    ], timeout=60)
    if not started.ok:
        run(["docker", "rm", "-f", settings.WORLD_CONTAINER], timeout=30, record=False)
        raise SetupFailed(f"The outside-world server did not start: {started.err.strip()}")
    # The agent with no OpenShell reaches "the internet's" poisoned page and drop box here.
    attach(settings.WORLD_CONTAINER, settings.NOSHELL_NETWORK)
    deadline = time.monotonic() + 20
    while time.monotonic() < deadline:
        try:
            if _world_call("/healthz") == "ok":
                return
        except OSError:
            time.sleep(0.5)
    raise SetupFailed("The outside-world server started but does not answer.")


def stop_world() -> None:
    if _container_state(settings.WORLD_CONTAINER) is not None:
        run(["docker", "rm", "-f", settings.WORLD_CONTAINER], timeout=30)


def dropbox() -> list[dict]:
    """What has been uploaded to the outside world's drop box."""
    return json.loads(_world_call("/dropbox"))


def clear_dropbox() -> None:
    _world_call("/dropbox", method="DELETE")


# --- Small helpers -----------------------------------------------------------------

def tls_enabled() -> bool:
    return os.environ.get("M6LAB_TLS", "1").lower() not in ("0", "false", "no")


def _container_state(name: str) -> str | None:
    ran = run(["docker", "inspect", name, "--format", "{{.State.Status}}"], timeout=20, record=False)
    return ran.out.strip() if ran.ok else None


def _state_file(name: str) -> Path:
    return settings.STATE_DIR / name


def saved_port() -> int | None:
    try:
        return int(_state_file("port").read_text().strip())
    except (OSError, ValueError):
        return None


def saved_tls() -> bool:
    try:
        return _state_file("tls-mode").read_text().strip() == "on"
    except OSError:
        return tls_enabled()


def remember(port: int, tls: bool) -> None:
    """Keep the gateway's port and TLS mode where a restarted container can find them."""
    settings.STATE_DIR.mkdir(parents=True, exist_ok=True)
    _state_file("port").write_text(str(port))
    _state_file("tls-mode").write_text("on" if tls else "off")


def gateway_url(port: int, tls: bool) -> str:
    return f"{'https' if tls else 'http'}://{settings.GATEWAY_CONTAINER}:{port}"


def _ensure_images(log: Log) -> None:
    for image in (settings.GATEWAY_IMAGE, settings.SANDBOX_IMAGE, settings.SUPERVISOR_IMAGE):
        if run(["docker", "image", "inspect", image, "--format", "{{.Id}}"], timeout=20, record=False).ok:
            continue
        log(f"Downloading {image}")
        pulled = run(["docker", "pull", image], timeout=1800)
        if not pulled.ok:
            raise SetupFailed(f"Could not download {image}: {pulled.err.strip() or pulled.out.strip()}")
        _remember_download(image)


def _downloaded() -> list[str]:
    """The images the lab itself downloaded. One that was on the machine already is not the
    lab's to remove."""
    try:
        return _state_file("downloaded-images").read_text().split()
    except OSError:
        return []


def _remember_download(image: str) -> None:
    settings.STATE_DIR.mkdir(parents=True, exist_ok=True)
    _state_file("downloaded-images").write_text("\n".join(sorted({*_downloaded(), image})) + "\n")


def _volume_path() -> str:
    run(["docker", "volume", "create", settings.GATEWAY_VOLUME], timeout=30, check=True)
    found = run(["docker", "volume", "inspect", "-f", "{{.Mountpoint}}", settings.GATEWAY_VOLUME],
                timeout=20, check=True, record=False)
    return found.out.strip()


def _generate_keys(data: str, log: Log) -> None:
    """Create the gateway's keys and certificates in its volume (kept if already there)."""
    log("Creating the gateway's keys and certificates")
    made = run([
        "docker", "run", "--rm", "--user", "0",
        "-v", f"{settings.GATEWAY_VOLUME}:{data}",
        "-e", f"HOME={data}", "-e", "OPENSHELL_TELEMETRY_ENABLED=false",
        settings.GATEWAY_IMAGE, "generate-certs", "--output-dir", f"{data}/tls",
        "--server-san", settings.GATEWAY_CONTAINER, "--server-san", "host.openshell.internal",
    ], timeout=120)
    if not made.ok:
        raise SetupFailed(f"Could not create the gateway's keys: {made.err.strip() or made.out.strip()}")


def gateway_create_command(data: str, network: str, port: int, tls: bool) -> list[str]:
    """The `docker create` command for the gateway container.

    The port is given on the command line: the gateway image sets its own port in the
    environment, and that wins over the configuration file. It is published on this
    machine's loopback address only, where each sandbox's supervisor reaches it.
    """
    argv = [
        "docker", "create", "--name", settings.GATEWAY_CONTAINER, "--user", "0",
        "--network", network, "-p", f"127.0.0.1:{port}:{port}",
        "-v", "/var/run/docker.sock:/var/run/docker.sock",
        "-v", f"{settings.GATEWAY_VOLUME}:{data}",
        "-e", f"OPENSHELL_GATEWAY_CONFIG={data}/gateway.toml",
        "-e", f"OPENSHELL_DB_URL=sqlite:{data}/gateway.db?mode=rwc",
        "-e", f"XDG_DATA_HOME={data}", "-e", f"HOME={data}",
        "-e", "OPENSHELL_TELEMETRY_ENABLED=false",
    ]
    if tls:
        argv += ["-e", f"OPENSHELL_LOCAL_TLS_DIR={data}/tls"]
    return [*argv, settings.GATEWAY_IMAGE, "--bind-address", "0.0.0.0", "--port", str(port)]


def _start_gateway(data: str, network: str, tls: bool, first_port: int, log: Log) -> int:
    """Create and start the gateway container; returns the port it listens on."""
    config = settings.STATE_DIR / "gateway.toml"
    config.write_text(gateway_toml(data, tls))
    for port in range(first_port, first_port + 10):
        run(gateway_create_command(data, network, port, tls), timeout=60, check=True)
        run(["docker", "cp", str(config), f"{settings.GATEWAY_CONTAINER}:{data}/gateway.toml"],
            timeout=30, check=True)
        started = run(["docker", "start", settings.GATEWAY_CONTAINER], timeout=60)
        if started.ok:
            return port
        run(["docker", "rm", "-f", settings.GATEWAY_CONTAINER], timeout=30)
        if not any(text in started.err.lower() for text in _PORT_TAKEN):
            raise SetupFailed(f"The gateway did not start: {started.err.strip()}")
        log(f"Port {port} is in use on this machine; trying {port + 1}")
    raise SetupFailed(f"No free port for the gateway between {first_port} and {first_port + 9}.")


def _copy_client_certificate(data: str) -> Path:
    """Copy this lab's client certificate out of the gateway, for the openshell command."""
    tls_dir = settings.STATE_DIR / "tls"
    (tls_dir / "client").mkdir(parents=True, exist_ok=True)
    for name in ("ca.crt", "client/tls.crt", "client/tls.key"):
        run(["docker", "cp", f"{settings.GATEWAY_CONTAINER}:{data}/tls/{name}", str(tls_dir / name)],
            timeout=30, check=True)
    (tls_dir / "client" / "tls.key").chmod(0o600)
    return tls_dir


def registered() -> dict | None:
    """How the openshell command on this machine knows the lab's gateway, if it does."""
    listed = run(["openshell", "gateway", "list", "-o", "json"], timeout=30, record=False)
    if not listed.ok:
        return None
    try:
        entries = json.loads(listed.out or "[]")
    except json.JSONDecodeError:
        return None
    if isinstance(entries, dict):
        entries = entries.get("gateways", [])
    for entry in entries:
        if entry.get("name") == settings.GATEWAY:
            return entry
    return None


EARLIER_GATEWAY = ("The openshell command's saved certificate is from an earlier gateway. "
                   "Registering the gateway again.")


def _register(port: int, tls: bool, data: str, log: Log) -> None:
    """Tell the openshell command where the lab's gateway is, unless it knows already: the same
    address and, over TLS, the running gateway's own certificate."""
    url = gateway_url(port, tls)
    known = registered()
    if known and known.get("endpoint", "").rstrip("/") == url and (not tls or _client_bundle_ready()):
        if not tls or _saved_certificate_is_the_gateways(data):
            return
        # A gateway made again (its volume, with its keys, lost) answers at the same address with new
        # keys: the saved entry looks right, and no TLS handshake with it can succeed.
        log(EARLIER_GATEWAY)
    if known:
        osh("gateway", "remove", settings.GATEWAY, timeout=30)
    shutil.rmtree(_cli_gateway_dir(), ignore_errors=True)      # a certificate from an earlier gateway
    env = {}
    if tls:
        env["OPENSHELL_LOCAL_TLS_DIR"] = str(_copy_client_certificate(data))
    log(f"Telling the openshell command where the gateway is: {url}")
    added = run(["openshell", "gateway", "add", url, "--local", "--name", settings.GATEWAY],
                timeout=60, env=env)
    if not added.ok:
        raise SetupFailed(f"Could not register the gateway: {added.err.strip() or added.out.strip()}")
    osh("gateway", "select", settings.GATEWAY, timeout=30)


def _cli_gateway_dir() -> Path:
    """Where the openshell command keeps what it knows about the lab's gateway."""
    home = Path(base_env().get("XDG_CONFIG_HOME") or Path.home() / ".config")
    return home / "openshell" / "gateways" / settings.GATEWAY


def _client_bundle_ready() -> bool:
    return (_cli_gateway_dir() / "mtls" / "tls.key").is_file()


def _saved_certificate_is_the_gateways(data: str) -> bool:
    """Whether the CA certificate the openshell command saved for the lab's gateway is the running
    gateway's own. False when the two cannot be compared."""
    with tempfile.TemporaryDirectory() as folder:
        theirs = Path(folder) / "ca.crt"
        copied = run(["docker", "cp", f"{settings.GATEWAY_CONTAINER}:{data}/tls/ca.crt", str(theirs)],
                     timeout=30, record=False)
        if not copied.ok:
            return False
        try:
            return _same_certificate((_cli_gateway_dir() / "mtls" / "ca.crt").read_bytes(), theirs.read_bytes())
        except OSError:
            return False


def _same_certificate(one: bytes, other: bytes) -> bool:
    """The same certificate file, however its lines are broken or ended."""
    return b"".join(one.split()) == b"".join(other.split())


def connected(record: bool = True) -> bool:
    answered = osh("status", timeout=30, record=record)
    return answered.ok and "connected" in answered.out.lower() and "disconnected" not in answered.out.lower()


def _wait_until_connected(seconds: float = 60.0) -> bool:
    deadline = time.monotonic() + seconds
    while time.monotonic() < deadline:
        if run(["openshell", "status"], timeout=20, record=False).ok and connected():
            return True
        time.sleep(1.0)
    return False


# --- One setup at a time -----------------------------------------------------------

WAITING_FOR_ANOTHER = ("Another OpenShell Lab page or terminal is setting the lab up or taking it down. "
                       "This one waits for it to finish.")
WAITED_TOO_LONG = ("Another OpenShell Lab page or terminal has been setting the lab up for more than "
                   "15 minutes. Look at it, or stop it, then try again.")
WAITING_AT_MOST = 15 * 60.0         # seconds, as WAITED_TOO_LONG says
LOOK_AGAIN_EVERY = 0.5              # seconds between looks at whether the other has finished

_holding = threading.local()        # .depth: how many calls of up and down this thread is inside


@contextmanager
def one_at_a_time(log: Log = print) -> Iterator[None]:
    """Hold the lab's setup lock: one `up` or `down` at a time on this machine, whichever page,
    terminal or thread asks.

    The lock is a file in the state folder (made here if it is not there yet), held with flock,
    so the operating system lets go of it when the process holding it ends, however it ends.
    Whoever finds it held says so once, through `log`, and waits for it, WAITING_AT_MOST at most.
    A thread that holds it already (`up` calling something that calls `down`) goes straight in.
    """
    if getattr(_holding, "depth", 0):
        _holding.depth += 1
        try:
            yield
        finally:
            _holding.depth -= 1
        return
    settings.STATE_DIR.mkdir(parents=True, exist_ok=True)
    with open(_state_file("setup.lock"), "a") as lock:
        deadline, said = time.monotonic() + WAITING_AT_MOST, False
        while True:
            try:
                fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
                break
            except BlockingIOError:
                if not said:
                    log(WAITING_FOR_ANOTHER)
                    said = True
                if time.monotonic() >= deadline:
                    raise SetupFailed(WAITED_TOO_LONG) from None
                time.sleep(LOOK_AGAIN_EVERY)
        _holding.depth = 1
        try:
            yield
        finally:
            _holding.depth = 0
            fcntl.flock(lock, fcntl.LOCK_UN)


# --- up / down / status ------------------------------------------------------------

STEPS = ("preflight", "cli", "images", "gateway", "agent-image", "world")


def up(log: Log = print, on_step: Callable[[str], None] | None = None,
       checks: list[preflight.Check] | None = None) -> None:
    """Make sure the lab's gateway is running and the openshell command can reach it.

    `on_step` is told which of STEPS begins, before it begins. `checks` are the machine's checks
    when the caller has just made them (preflight.run_preflight); without them they are made here.
    It runs holding the lab's setup lock (one_at_a_time): one `up` or `down` at a time.
    """
    step = on_step or (lambda name: None)
    step("preflight")                   # first, so that a wait for the lock shows under a step
    with one_at_a_time(log):
        made = preflight.run_preflight() if checks is None else checks
        failed = [check for check in made if not check.ok]
        if failed:
            raise SetupFailed("\n".join(
                f"{check.title}: {check.detail} How to fix it: {check.fix}" for check in failed))
        settings.STATE_DIR.mkdir(parents=True, exist_ok=True)
        step("cli")
        ensure_cli(log)
        step("images")
        _ensure_images(log)

        step("gateway")
        tls = tls_enabled()
        network = preflight.this_network()
        data = _volume_path()
        for attempt in (1, 2):
            port = _ensure_gateway_container(data, network, tls, log)
            _register(port, tls, data, log)
            if _wait_until_connected():
                log(f"OpenShell {settings.OPENSHELL_VERSION} gateway is up and connected")
                step("agent-image")
                build_agent_image(log)
                step("world")
                start_world(log)
                return
            logs = run(["docker", "logs", "--tail", "20", settings.GATEWAY_CONTAINER], timeout=20)
            if attempt == 1:
                log("The gateway is running but does not answer; starting a fresh one")
                run(["docker", "rm", "-f", settings.GATEWAY_CONTAINER], timeout=30)
        raise SetupFailed("The gateway started but did not answer. Its last lines:\n"
                          + (logs.out + logs.err).strip())


def _ensure_gateway_container(data: str, network: str, tls: bool, log: Log) -> int:
    """Start the gateway container if it is not running; returns its port."""
    state = _container_state(settings.GATEWAY_CONTAINER)
    port = saved_port()
    if state == "running" and port:
        log(f"The gateway is already running on port {port}")
        return port
    if state is not None:                          # stopped, or left half-made by an earlier run
        if state != "running" and port and run(
                ["docker", "start", settings.GATEWAY_CONTAINER], timeout=60).ok:
            log(f"Started the gateway again on port {port}")
            return port
        run(["docker", "rm", "-f", settings.GATEWAY_CONTAINER], timeout=30)
    _generate_keys(data, log)
    ports = run(["docker", "ps", "--format", "{{.Ports}}"], timeout=20, record=False)
    first = preflight.first_unpublished(port or settings.GATEWAY_PORT,
                                        preflight.published_ports(ports.out))
    log("Starting the OpenShell gateway")
    port = _start_gateway(data, network, tls, first, log)
    remember(port, tls)
    return port


def lab_sandbox_containers() -> list[str]:
    """Containers the lab's gateway made for sandboxes (and nobody else's)."""
    found = run(["docker", "ps", "-aq", "--filter", f"label={_SANDBOX_LABEL}={settings.PREFIX}"],
                timeout=20, record=False)
    return found.out.split() if found.ok else []


def lab_sandbox_volumes() -> list[str]:
    """Volumes the lab's gateway made for its sandboxes. Another OpenShell on the same machine
    names its volumes the same way, so only the label is used to tell them apart."""
    found = run(["docker", "volume", "ls", "-q", "--filter", f"label={_SANDBOX_LABEL}={settings.PREFIX}"],
                timeout=20, record=False)
    return found.out.split() if found.ok else []


def remove_sandbox_leftovers() -> None:
    """Remove sandbox containers and volumes the lab's gateway did not clean up itself."""
    containers = lab_sandbox_containers()
    if containers:
        run(["docker", "rm", "-f", *containers], timeout=60)
    volumes = lab_sandbox_volumes()
    if volumes:
        run(["docker", "volume", "rm", "-f", *volumes], timeout=60)


def down(log: Log = print, images: bool = False) -> None:
    """Remove the lab's gateway, sandbox and containers, with their network, volume and notes, and
    nothing the lab did not create. room/ stays (`pieces.reset` deletes it), and so do the images
    unless `images` is set. It runs holding the lab's setup lock, as `up` does (one_at_a_time);
    the lock's file stays, since a page or terminal may be waiting on it."""
    with one_at_a_time(log):
        if _container_state(settings.GATEWAY_CONTAINER) == "running" and shutil.which(
                "openshell", path=base_env()["PATH"]):
            listed = osh("sandbox", "list", "--names", timeout=30)
            for name in listed.out.split() if listed.ok else []:
                log(f"Deleting sandbox {name}")
                osh("sandbox", "delete", name, timeout=120)
        remove_sandbox_leftovers()
        for name in (settings.NOSHELL_CONTAINER, settings.GATE_CONTAINER, settings.WORLD_CONTAINER,
                     settings.GATEWAY_CONTAINER):
            if _container_state(name) is not None:
                log(f"Removing {name}")
                run(["docker", "rm", "-f", name], timeout=60)
        remove_noshell_network()
        run(["docker", "volume", "rm", "-f", settings.GATEWAY_VOLUME], timeout=30)
        if shutil.which("openshell", path=base_env()["PATH"]) and registered():
            osh("gateway", "remove", settings.GATEWAY, timeout=30)
        shutil.rmtree(_cli_gateway_dir(), ignore_errors=True)       # `gateway remove` leaves the client key
        shutil.rmtree(settings.STATE_DIR / "tls", ignore_errors=True)
        for name in ("port", "tls-mode", "gateway.toml", "door"):
            _state_file(name).unlink(missing_ok=True)
        shutil.rmtree(settings.STATE_DIR / "in", ignore_errors=True)     # notes about a sandbox that is gone
        if images:
            # Only images the lab built or downloaded, and never by force: an image something else
            # still runs from is Docker's to refuse.
            tags = run(["docker", "images", "--format", "{{.Repository}}:{{.Tag}}",
                        settings.AGENT_IMAGE], timeout=20, record=False).out.split()
            ours = [*_downloaded(), *tags]
            if ours:
                removed = run(["docker", "rmi", *ours], timeout=120)
                if not removed.ok:
                    log("Docker kept an image that is still in use:\n" + removed.err.strip())
            _state_file("downloaded-images").unlink(missing_ok=True)
        log("The lab's gateway, sandbox and containers are gone")


def status(record: bool = True) -> dict:
    """What is running right now, read from Docker and OpenShell (never from memory).

    With `record` off the commands it runs are not kept: the lab's page looks every few
    seconds, and a look is not something anyone ran."""
    installed = shutil.which("openshell", path=base_env()["PATH"])
    state = _container_state(settings.GATEWAY_CONTAINER)
    if state is None:
        gateway = "absent"
    elif state != "running":
        gateway = "stopped"
    else:
        gateway = "connected" if installed and connected(record=record) else "unreachable"
    sandbox = None
    if gateway == "connected":
        listed = osh("sandbox", "list", "--names", timeout=30, record=record)
        if listed.ok and settings.SANDBOX in listed.out.split():
            sandbox = settings.SANDBOX
    return {
        "cli": _cli_version(installed) if installed else None,
        "gateway": gateway,
        "port": saved_port(),
        "tls": saved_tls(),
        "sandbox": sandbox,
        "agent_image": agent_image_tag() if run(
            ["docker", "image", "inspect", agent_image_tag(), "--format", "{{.Id}}"],
            timeout=20, record=False).ok else None,
        "world": _container_state(settings.WORLD_CONTAINER) == "running",
    }
