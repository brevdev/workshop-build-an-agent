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


def test_preflight_reports_every_check_once_and_never_raises(monkeypatch):
    ids = [check.id for check in preflight.run_preflight()]
    assert ids == ["arch", "kernel", "docker", "socket", "network",
                   "keys.nvidia", "keys.tavily", "registry", "port"]


def test_a_failed_check_always_comes_with_a_fix(monkeypatch):
    monkeypatch.setenv("DOCKER_HOST", "unix:///nonexistent/docker.sock")
    for check in preflight.run_preflight():
        if not check.ok:
            assert check.fix, f"{check.id} failed without saying how to fix it"
    failed = {check.id for check in preflight.run_preflight() if not check.ok}
    assert "socket" in failed
