"""Check the machine before the lab starts anything.

Each check answers one question and, when the answer is no, says how to fix it.
Nothing here changes the machine.
"""

from __future__ import annotations

import platform
import re
import socket
import urllib.error
import urllib.request
from dataclasses import dataclass
from pathlib import Path

from . import settings
from .shell import base_env, run


@dataclass(frozen=True)
class Check:
    id: str
    ok: bool
    title: str
    detail: str
    fix: str = ""


def _version(text: str) -> tuple[int, int] | None:
    found = re.match(r"\s*v?(\d+)\.(\d+)", text or "")
    return (int(found.group(1)), int(found.group(2))) if found else None


def kernel_ok(release: str) -> bool:
    """OpenShell 0.1 needs Linux 6.2 or newer (for the Landlock rules it uses)."""
    version = _version(release)
    return version is not None and version >= settings.MIN_KERNEL


def docker_ok(version: str) -> bool:
    """OpenShell 0.1 needs Docker Engine 28 or newer."""
    parsed = _version(version)
    return parsed is not None and parsed >= settings.MIN_DOCKER


def free_port(first: int, tries: int = 20) -> int:
    """The first port from `first` upward that nothing in this container is using."""
    for port in range(first, first + tries):
        with socket.socket() as probe:
            try:
                probe.bind(("127.0.0.1", port))
            except OSError:
                continue
            return port
    raise RuntimeError(f"no free port between {first} and {first + tries - 1}")


def published_ports(docker_ps_ports: str) -> set[int]:
    """Host ports that running containers publish, from `docker ps --format '{{.Ports}}'`."""
    return {int(port) for port in re.findall(r":(\d+)->", docker_ps_ports)}


def published_by(docker_ps: str) -> dict[str, set[int]]:
    """Host ports each running container publishes, by its name, from
    `docker ps --format '{{.Names}} {{.Ports}}'` (a container's name has no spaces)."""
    found: dict[str, set[int]] = {}
    for line in docker_ps.splitlines():
        name, _, ports = line.strip().partition(" ")
        if name:
            found[name] = published_ports(ports)
    return found


def first_unpublished(first: int, published: set[int], tries: int = 20) -> int:
    for port in range(first, first + tries):
        if port not in published:
            return port
    raise RuntimeError(f"no free port between {first} and {first + tries - 1}")


def this_container() -> str:
    """The name Docker knows this container by (inside a container, its hostname)."""
    return socket.gethostname()


def this_network(record: bool = False) -> str | None:
    """The Docker network this container is on, or None when not in a container."""
    ran = run(
        ["docker", "inspect", this_container(), "--format",
         "{{range $name, $_ := .NetworkSettings.Networks}}{{$name}}\n{{end}}"],
        timeout=20, record=record,
    )
    names = [line.strip() for line in ran.out.splitlines() if line.strip()]
    return names[0] if ran.ok and names else None


def _landlock_missing() -> bool:
    """True only when the kernel lists its security modules and Landlock is not one."""
    try:
        modules = Path("/sys/kernel/security/lsm").read_text()
    except OSError:
        return False
    return "landlock" not in modules.split(",")


def _images_present(record: bool) -> bool:
    images = [settings.GATEWAY_IMAGE, settings.SANDBOX_IMAGE, settings.SUPERVISOR_IMAGE]
    return run(["docker", "image", "inspect", *images, "--format", "{{.Id}}"],
               timeout=20, record=record).ok


def _registry_reachable(timeout: float = 10.0) -> tuple[bool, str]:
    request = urllib.request.Request(f"https://{settings.IMAGE_REGISTRY.split('/')[0]}/v2/", method="HEAD")
    try:
        with urllib.request.urlopen(request, timeout=timeout) as reply:
            return True, f"answered {reply.status}"
    except urllib.error.HTTPError as error:        # 401 still means the registry is there
        return error.code < 500, f"answered {error.code}"
    except OSError as error:
        return False, str(getattr(error, "reason", error))


def run_preflight(record: bool = True) -> list[Check]:
    """Every check, in the order a person would fix them. Never raises."""
    env = base_env()
    checks: list[Check] = []

    machine = platform.machine()
    checks.append(Check(
        "arch", machine in ("x86_64", "aarch64"), "A supported processor",
        f"This machine is {machine}.",
        "OpenShell publishes builds for x86_64 and aarch64 Linux only.",
    ))

    release = platform.release()
    kernel = kernel_ok(release)
    landlock_missing = kernel and _landlock_missing()
    checks.append(Check(
        "kernel", kernel and not landlock_missing, "Linux kernel 6.2 or newer, with Landlock",
        f"This machine runs Linux {release}."
        + (" Landlock is not switched on." if landlock_missing else ""),
        "OpenShell's file rules use a kernel feature called Landlock, which needs Linux 6.2 or "
        "newer. Use a newer machine image (Ubuntu 24.04 or later has it).",
    ))

    server = run(["docker", "version", "--format", "{{.Server.Version}}"], timeout=20, record=record)
    version = server.out.strip() if server.ok else ""
    checks.append(Check(
        "docker", docker_ok(version), "Docker Engine 28 or newer",
        f"Docker Engine {version}." if version else "Could not read the Docker version.",
        "OpenShell 0.1 needs Docker Engine 28 or newer. Update Docker on the host, then restart "
        "the project.",
    ))
    checks.append(Check(
        "socket", server.ok, "Docker can be reached from here",
        "Docker answered." if server.ok else (server.err.strip() or "Docker did not answer."),
        "The lab starts containers through Docker. Open a new JupyterLab terminal (it sets "
        "DOCKER_HOST) and check that `docker ps` works.",
    ))

    network = this_network(record=record) if server.ok else None
    checks.append(Check(
        "network", network is not None, "This project's Docker network",
        f"This container is on the `{network}` network." if network
        else "Could not find the Docker network this container is on.",
        "Run the lab from the workshop's JupyterLab, which runs inside the project's container.",
    ))

    for check_id, name, used_for in (
        ("keys.nvidia", "NVIDIA_API_KEY", "the agent's model"),
        ("keys.tavily", "TAVILY_API_KEY", "the agent's web search"),
    ):
        present = bool(env.get(name))
        checks.append(Check(
            check_id, present, f"{name} is set",
            f"Found. It is used for {used_for} and is never shown." if present
            else f"Not found. It is needed for {used_for}.",
            f"Add {name} to secrets.env (see the Setting up Secrets page), then try again.",
        ))

    if server.ok and _images_present(record):
        checks.append(Check("registry", True, "OpenShell's images",
                            "Already downloaded on this machine."))
    else:
        reachable, said = _registry_reachable()
        checks.append(Check(
            "registry", reachable, "OpenShell's images can be downloaded",
            f"quay.io {said}.",
            "The lab downloads three OpenShell images from quay.io the first time. Check this "
            "machine's internet access, then try again.",
        ))

    ports = run(["docker", "ps", "--format", "{{.Names}} {{.Ports}}"], timeout=20, record=record)
    by_name = published_by(ports.out) if ports.ok else {}
    ours = sorted(by_name.get(settings.GATEWAY_CONTAINER, ()))
    port, detail = None, "Could not find a free port."
    if ours:
        # The lab is up: its own gateway holds a port, and `up` keeps it there. That port is the
        # answer, not the next free one after it.
        port, detail = ours[0], f"The lab's gateway is already on port {ours[0]}."
    elif ports.ok:
        try:
            port = first_unpublished(settings.GATEWAY_PORT, set().union(*by_name.values()))
            detail = f"Port {port} is free."
        except RuntimeError:
            pass
    checks.append(Check(
        "port", port is not None, "A free port for the gateway", detail,
        f"Ports {settings.GATEWAY_PORT} to {settings.GATEWAY_PORT + 19} are all in use by other "
        "containers. Stop one of them, then try again.",
    ))
    return checks
