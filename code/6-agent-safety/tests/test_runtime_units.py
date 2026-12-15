"""The runtime's decisions that can be checked without starting anything."""

import hashlib
import io
import tarfile
import tomllib

import pytest

from lab import preflight, runtime, settings, shell


def test_gateway_config_pins_the_images_and_keeps_tls_on():
    parsed = tomllib.loads(runtime.gateway_toml("/data", tls=True))
    assert parsed["openshell"]["version"] == 2
    gateway = parsed["openshell"]["gateway"]
    assert gateway["compute_driver"] == "docker"
    assert "disable_tls" not in gateway and "auth" not in gateway
    assert gateway["gateway_jwt"]["signing_key_path"] == "/data/tls/jwt/signing.pem"
    docker = parsed["openshell"]["drivers"]["docker"]
    assert docker["sandbox_runtime_image"] == "quay.io/ai-openshell/sandbox:0.1.12"
    assert docker["supervisor_image"] == "quay.io/ai-openshell/supervisor:0.1.12"
    assert docker["sandbox_label"] == "m6lab"
    assert docker["image_pull_policy"] == "if_not_present"


def test_gateway_config_without_tls_says_so_explicitly():
    gateway = tomllib.loads(runtime.gateway_toml("/data", tls=False))["openshell"]["gateway"]
    assert gateway["disable_tls"] is True
    assert gateway["auth"]["allow_unauthenticated_users"] is True


def test_the_port_is_given_on_the_command_line_and_published_on_loopback_only():
    # The gateway image sets its own port in the environment, which wins over the file.
    argv = runtime.gateway_create_command("/data", "workbench", 17671, tls=True)
    assert argv[:3] == ["docker", "create", "--name"] and argv[3] == "m6lab-gateway"
    assert argv[argv.index("-p") + 1] == "127.0.0.1:17671:17671"
    assert argv[argv.index("--network") + 1] == "workbench"
    image = argv.index("quay.io/ai-openshell/gateway:0.1.12")
    assert argv[image + 1:] == ["--bind-address", "0.0.0.0", "--port", "17671"]
    assert "OPENSHELL_LOCAL_TLS_DIR=/data/tls" in argv
    assert "OPENSHELL_TELEMETRY_ENABLED=false" in argv


def test_without_tls_the_gateway_is_not_pointed_at_certificates():
    argv = runtime.gateway_create_command("/data", "workbench", 17670, tls=False)
    assert not any(part.startswith("OPENSHELL_LOCAL_TLS_DIR") for part in argv)


@pytest.mark.parametrize("arch", ["x86_64", "aarch64"])
def test_the_cli_download_is_pinned_by_version_and_checksum(arch):
    url = runtime.cli_url(arch)
    assert url.endswith(f"/v0.1.12/openshell-{arch}-unknown-linux-musl.tar.gz")
    assert len(settings.CLI_SHA256[arch]) == 64


def _fake_cli(version: str) -> bytes:
    return f"#!/bin/sh\necho 'openshell {version}'\n".encode()


def _archive(script: bytes) -> bytes:
    buffer = io.BytesIO()
    with tarfile.open(fileobj=buffer, mode="w:gz") as archive:
        member = tarfile.TarInfo("openshell")
        member.size = len(script)
        member.mode = 0o755
        archive.addfile(member, io.BytesIO(script))
    return buffer.getvalue()


@pytest.fixture
def state(tmp_path, monkeypatch):
    monkeypatch.setattr(settings, "STATE_DIR", tmp_path / "state")
    monkeypatch.setattr(runtime, "_link_onto_path", lambda path: None)
    monkeypatch.setenv("PATH", "/usr/bin:/bin")       # no other openshell in the way
    return tmp_path / "state"


def test_a_pinned_cli_that_is_already_there_is_used_as_is(state, monkeypatch):
    binary = state / "bin" / "openshell"
    binary.parent.mkdir(parents=True)
    binary.write_bytes(_fake_cli("0.1.12"))
    binary.chmod(0o755)
    monkeypatch.setattr(runtime, "_download", lambda url, to: pytest.fail("should not download"))
    assert runtime.ensure_cli(log=lambda line: None) == str(binary)


def test_a_cli_of_another_version_is_replaced_by_the_pinned_one(state, monkeypatch):
    binary = state / "bin" / "openshell"
    binary.parent.mkdir(parents=True)
    binary.write_bytes(_fake_cli("0.0.116"))
    binary.chmod(0o755)
    archive = _archive(_fake_cli("0.1.12"))
    monkeypatch.setitem(settings.CLI_SHA256, runtime.arch(), hashlib.sha256(archive).hexdigest())
    monkeypatch.setattr(runtime, "_download", lambda url, to: to.write_bytes(archive))
    assert runtime.ensure_cli(log=lambda line: None) == str(binary)
    assert shell.run([str(binary), "--version"]).out.strip() == "openshell 0.1.12"


def test_a_download_with_the_wrong_checksum_is_refused(state, monkeypatch):
    monkeypatch.setattr(runtime, "_download", lambda url, to: to.write_bytes(_archive(_fake_cli("0.1.12"))))
    with pytest.raises(runtime.SetupFailed, match="checksum"):
        runtime.ensure_cli(log=lambda line: None)
    assert not (state / "bin" / "openshell").exists()


def test_up_stops_at_a_failed_check_and_passes_on_the_fix(state, monkeypatch):
    failing = preflight.Check("docker", False, "Docker Engine 28 or newer", "Docker Engine 27.5.1.",
                              "Update Docker on the host.")
    monkeypatch.setattr(preflight, "run_preflight", lambda record=True: [failing])
    before = len(shell.ledger())
    with pytest.raises(runtime.SetupFailed) as caught:
        runtime.up(log=lambda line: None)
    assert "Docker Engine 27.5.1." in str(caught.value)
    assert "Update Docker on the host." in str(caught.value)
    assert shell.ledger()[before:] == []


def test_the_lab_cli_comes_first_on_the_path(state):
    assert shell.base_env()["PATH"].split(":")[0] == str(state / "bin")


def test_remembering_the_tls_mode_leaves_room_for_the_certificate_folder(state):
    runtime.remember(port=17670, tls=True)
    (state / "tls" / "client").mkdir(parents=True)          # where the client certificate goes
    assert runtime.saved_port() == 17670
    assert runtime.saved_tls() is True


@pytest.fixture
def sources(tmp_path, monkeypatch):
    agent, world = tmp_path / "agent", tmp_path / "world"
    agent.mkdir()
    (agent / "agent.py").write_text("graph = None\n")
    monkeypatch.setattr(settings, "AGENT_DIR", agent)
    monkeypatch.setattr(settings, "WORLD_DIR", world)       # not there yet: must not matter
    return agent, world


def test_the_agent_image_tag_follows_the_files_it_is_built_from(sources):
    agent, world = sources
    first = runtime.agent_image_tag()
    assert first.startswith("m6lab-agent:") and len(first.split(":")[1]) == 12
    assert runtime.agent_image_tag() == first

    (agent / "__pycache__").mkdir()
    (agent / "__pycache__" / "agent.cpython-312.pyc").write_bytes(b"\x00")
    assert runtime.agent_image_tag() == first, "compiled files are not part of the image"

    (agent / "agent.py").write_text("graph = 1\n")
    changed = runtime.agent_image_tag()
    assert changed != first

    world.mkdir()
    (world / "server.py").write_text("print('hi')\n")
    assert runtime.agent_image_tag() != changed


def test_renaming_a_file_changes_the_tag(sources):
    agent, _ = sources
    first = runtime.agent_image_tag()
    (agent / "agent.py").rename(agent / "other.py")
    assert runtime.agent_image_tag() != first


def test_the_agents_model_is_the_workshops_chat_model():
    import json
    configured = json.loads((settings.REPO_ROOT / "code/workshop_support/models.json").read_text())
    assert settings.workshop_chat_model({}) == configured["chat"]["id"]
    assert settings.workshop_chat_model({"WORKSHOP_CHAT_MODEL": "org/other"}) == "org/other"
    assert settings.workshop_chat_model({"LAB_MODEL": "org/lab", "WORKSHOP_CHAT_MODEL": "org/other"}) == "org/lab"


# -- finding what the lab's gateway left on the machine --------------------------------------

class _Docker:
    """Records docker commands and answers the two listing commands."""

    def __init__(self, containers="", volumes=""):
        self.calls, self.containers, self.volumes = [], containers, volumes

    def run(self, argv, **options):
        from lab.shell import Ran

        argv = [str(part) for part in argv]
        self.calls.append(argv)
        out = ""
        if argv[:3] == ["docker", "ps", "-aq"]:
            out = self.containers
        elif argv[:3] == ["docker", "volume", "ls"]:
            out = self.volumes
        return Ran(tuple(argv), 0, out, "", 0.0, 0.0)


def test_the_labs_sandbox_volumes_are_found_by_the_labs_own_label_only(monkeypatch):
    docker = _Docker(volumes="openshell-channel-da2e\nopenshell-control-da2e\nopenshell-supervisor-da2e\n")
    monkeypatch.setattr(runtime, "run", docker.run)
    assert runtime.lab_sandbox_volumes() == ["openshell-channel-da2e", "openshell-control-da2e",
                                             "openshell-supervisor-da2e"]
    (asked,) = docker.calls
    assert asked[:3] == ["docker", "volume", "ls"]
    # Another OpenShell on the same machine names its volumes the same way. Only the label tells them apart.
    assert asked[asked.index("--filter") + 1] == "label=openshell.ai/sandbox-namespace=m6lab"
    assert not any("name=" in part for part in asked)


def test_removing_leftovers_takes_the_containers_first_then_their_volumes(monkeypatch):
    docker = _Docker(containers="abc123\ndef456\n", volumes="openshell-channel-da2e\n")
    monkeypatch.setattr(runtime, "run", docker.run)
    runtime.remove_sandbox_leftovers()
    removing = [call for call in docker.calls if "rm" in call]
    assert removing == [["docker", "rm", "-f", "abc123", "def456"],
                        ["docker", "volume", "rm", "-f", "openshell-channel-da2e"]]


def test_with_nothing_left_behind_nothing_is_removed(monkeypatch):
    docker = _Docker()
    monkeypatch.setattr(runtime, "run", docker.run)
    runtime.remove_sandbox_leftovers()
    assert not [call for call in docker.calls if "rm" in call]


# -- older builds of the agent image -----------------------------------------------------------

class _Images:
    def __init__(self, present, tags):
        self.calls, self.present, self.tags = [], present, tags

    def run(self, argv, **options):
        from lab.shell import Ran

        argv = [str(part) for part in argv]
        self.calls.append(argv)
        if argv[:3] == ["docker", "image", "inspect"]:
            return Ran(tuple(argv), 0 if self.present else 1, "sha256:abc\n" if self.present else "", "", 0.0, 0.0)
        if argv[:2] == ["docker", "images"]:
            return Ran(tuple(argv), 0, "\n".join(self.tags) + "\n", "", 0.0, 0.0)
        return Ran(tuple(argv), 0, "", "", 0.0, 0.0)


def test_a_new_build_of_the_agent_image_removes_the_builds_it_replaces(monkeypatch):
    monkeypatch.setattr(runtime, "agent_image_tag", lambda: "m6lab-agent:new")
    images = _Images(present=False, tags=["m6lab-agent:new", "m6lab-agent:old1", "m6lab-agent:old2"])
    monkeypatch.setattr(runtime, "run", images.run)
    assert runtime.build_agent_image(log=lambda line: None) == "m6lab-agent:new"
    removed = [call for call in images.calls if call[:2] == ["docker", "rmi"]]
    # No --force: an older build that a sandbox still runs from is left alone by Docker.
    assert removed == [["docker", "rmi", "m6lab-agent:old1", "m6lab-agent:old2"]]


def test_an_image_that_is_already_built_is_not_built_or_cleaned_again(monkeypatch):
    monkeypatch.setattr(runtime, "agent_image_tag", lambda: "m6lab-agent:new")
    images = _Images(present=True, tags=["m6lab-agent:new", "m6lab-agent:old1"])
    monkeypatch.setattr(runtime, "run", images.run)
    assert runtime.build_agent_image(log=lambda line: None) == "m6lab-agent:new"
    assert [call[:2] for call in images.calls] == [["docker", "image"]]
