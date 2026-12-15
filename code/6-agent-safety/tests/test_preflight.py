"""Preflight: say what is missing, and how to fix it, before anything is started."""

import socket

import pytest

from lab import preflight, settings


@pytest.mark.parametrize("release, ok", [
    ("6.17.0-1014-nvidia", True),
    ("6.2.0", True),
    ("6.1.99-generic", False),
    ("5.15.0-131-generic", False),
    ("7.0.1", True),
    ("not a version", False),
])
def test_kernel_must_be_6_2_or_newer(release, ok):
    assert preflight.kernel_ok(release) is ok


@pytest.mark.parametrize("version, ok", [
    ("29.2.1", True),
    ("28.0.0", True),
    ("27.5.1", False),
    ("", False),
    ("29.2.1-rc1", True),
])
def test_docker_must_be_28_or_newer(version, ok):
    assert preflight.docker_ok(version) is ok


def test_free_port_skips_a_port_that_is_taken():
    with socket.socket() as held:
        held.bind(("127.0.0.1", 0))
        held.listen()
        taken = held.getsockname()[1]
        assert preflight.free_port(taken) != taken
        assert preflight.free_port(taken) > taken


def test_free_port_gives_up_with_a_clear_error():
    with socket.socket() as held:
        held.bind(("127.0.0.1", 0))
        held.listen()
        with pytest.raises(RuntimeError, match="no free port"):
            preflight.free_port(held.getsockname()[1], tries=1)


def test_host_port_is_the_first_one_no_container_publishes():
    published = {17670, 17671, 8080}
    assert preflight.first_unpublished(17670, published) == 17672
    assert preflight.first_unpublished(17670, set()) == 17670


def test_published_ports_are_read_from_docker_ps_text():
    text = (
        "127.0.0.1:17941->17941/tcp\n"
        "0.0.0.0:8000->8000/tcp, [::]:8000->8000/tcp\n"
        "\n"
        "10000/tcp, 0.0.0.0:10001->10001/tcp\n"
    )
    assert preflight.published_ports(text) == {17941, 8000, 10001}


# -- the port check while the lab is up, and while it is not ---------------------------------------

# `docker ps --format '{{.Names}} {{.Ports}}'` on a machine with the lab up, in the shape Docker
# printed it on 2026-12-15 (other people's containers renamed): the lab's gateway on 17670, its
# world on 17680, another OpenShell gateway, a model server, and containers that publish nothing.
LAB_UP = (
    "m6lab-noshell \n"
    "m6lab-world 127.0.0.1:17680->17680/tcp\n"
    "m6lab-gateway 8080/tcp, 127.0.0.1:17670->17670/tcp\n"
    "project-build-an-agent \n"
    "workbench-proxy 80/tcp, 127.0.0.1:10000->10000/tcp\n"
    "another-gateway 8080/tcp, 127.0.0.1:17941->17941/tcp\n"
    "a-model-server 0.0.0.0:8000->8000/tcp, [::]:8000->8000/tcp\n"
)
LAB_DOWN = "".join(line + "\n" for line in LAB_UP.splitlines() if not line.startswith("m6lab-"))


def port_check(monkeypatch, docker_ps: str | None) -> preflight.Check:
    """The port check, with `docker ps` printing `docker_ps` (None: Docker does not answer)."""
    from lab.shell import Ran

    def answer(argv, **options):
        if argv[:2] == ["docker", "ps"]:
            return Ran(tuple(argv), 0 if docker_ps is not None else 1, docker_ps or "",
                       "" if docker_ps is not None else "Cannot connect to the Docker daemon", 0.1, 0.0)
        return Ran(tuple(argv), 0, "28.1.1\n" if argv[1] == "version" else "workbench\n", "", 0.1, 0.0)

    monkeypatch.setattr(preflight, "run", answer)
    return {check.id: check for check in preflight.run_preflight(record=False)}["port"]


def test_while_the_lab_is_up_the_port_check_names_the_port_its_gateway_is_on(monkeypatch):
    check = port_check(monkeypatch, LAB_UP)
    assert (check.id, check.title, check.ok) == ("port", "A free port for the gateway", True)
    assert check.detail == "The lab's gateway is already on port 17670."


def test_the_lab_gateway_is_found_on_whichever_port_it_was_given(monkeypatch):
    up_on_17672 = LAB_UP.replace("17670->17670", "17672->17672")
    assert port_check(monkeypatch, up_on_17672).detail == "The lab's gateway is already on port 17672."


def test_a_lab_that_is_up_is_not_told_there_is_no_port_for_it(monkeypatch):
    others = "".join(f"other-{port} 127.0.0.1:{port}->{port}/tcp\n"
                     for port in range(settings.GATEWAY_PORT, settings.GATEWAY_PORT + 20))
    lab_up = others.replace(f"other-{settings.GATEWAY_PORT} ", "m6lab-gateway ")
    check = port_check(monkeypatch, lab_up)
    assert check.ok and check.detail == f"The lab's gateway is already on port {settings.GATEWAY_PORT}."


def test_while_the_lab_is_not_up_the_port_check_says_as_before_which_port_is_free(monkeypatch):
    check = port_check(monkeypatch, LAB_DOWN)
    assert (check.id, check.title, check.ok, check.detail) == (
        "port", "A free port for the gateway", True, "Port 17670 is free.")
    taken = LAB_DOWN + "someone-else 127.0.0.1:17670->17670/tcp\n"
    assert port_check(monkeypatch, taken).detail == "Port 17671 is free."


def test_a_container_named_like_the_lab_gateway_is_not_taken_for_it(monkeypatch):
    lookalike = LAB_DOWN + "m6lab-gateway-old 127.0.0.1:17670->17670/tcp\n"
    assert port_check(monkeypatch, lookalike).detail == "Port 17671 is free."


def test_with_no_free_port_and_no_lab_up_the_check_fails_as_before(monkeypatch):
    others = "".join(f"other-{port} 127.0.0.1:{port}->{port}/tcp\n"
                     for port in range(settings.GATEWAY_PORT, settings.GATEWAY_PORT + 20))
    check = port_check(monkeypatch, others)
    assert (check.ok, check.detail) == (False, "Could not find a free port.")
    assert check.fix == ("Ports 17670 to 17689 are all in use by other containers. Stop one of them, "
                         "then try again.")
    assert port_check(monkeypatch, None).detail == "Could not find a free port."


# The whole preflight, as a person runs it on this machine. Of Docker it only reads (tests/conftest.py).
READS_FROM_DOCKER = pytest.mark.real_commands("docker version", "docker inspect", "docker image inspect", "docker ps")


@READS_FROM_DOCKER
def test_a_missing_nvidia_key_is_named_with_the_fix(tmp_path, monkeypatch):
    empty = tmp_path / "secrets.env"
    empty.write_text("")
    monkeypatch.setattr(settings, "SECRETS_FILE", empty)
    monkeypatch.delenv("NVIDIA_API_KEY", raising=False)
    monkeypatch.setenv("TAVILY_API_KEY", "tvly-test-0123456789")
    checks = {check.id: check for check in preflight.run_preflight()}
    assert checks["keys.nvidia"].ok is False
    assert "secrets.env" in checks["keys.nvidia"].fix
    assert "NVIDIA_API_KEY" in checks["keys.nvidia"].fix
    assert checks["keys.tavily"].ok is True


@READS_FROM_DOCKER
def test_preflight_reports_every_check_once_and_never_raises(monkeypatch):
    ids = [check.id for check in preflight.run_preflight()]
    assert ids == ["arch", "kernel", "docker", "socket", "network",
                   "keys.nvidia", "keys.tavily", "registry", "port"]


@READS_FROM_DOCKER
def test_a_failed_check_always_comes_with_a_fix(monkeypatch):
    monkeypatch.setenv("DOCKER_HOST", "unix:///nonexistent/docker.sock")
    for check in preflight.run_preflight():
        if not check.ok:
            assert check.fix, f"{check.id} failed without saying how to fix it"
    failed = {check.id for check in preflight.run_preflight() if not check.ok}
    assert "socket" in failed
