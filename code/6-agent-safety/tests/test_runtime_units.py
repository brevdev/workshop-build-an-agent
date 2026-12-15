"""The runtime's decisions that can be checked without starting anything."""

import hashlib
import io
import json
import tarfile
import tomllib
from pathlib import Path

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
    monkeypatch.setattr(settings, "GATE_DIR", tmp_path / "gate")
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


# -- the island the agent with no OpenShell lives on -------------------------------------------

class _Networks:
    """Answers `docker network inspect` and `docker inspect` for attachments."""

    def __init__(self, internal=None, attached=""):
        self.calls, self.internal, self.attached = [], internal, attached

    def run(self, argv, **options):
        from lab.shell import Ran

        argv = [str(part) for part in argv]
        self.calls.append(argv)
        if argv[:3] == ["docker", "network", "inspect"]:
            if self.internal is None:
                return Ran(tuple(argv), 1, "", "No such network", 0.0, 0.0)
            return Ran(tuple(argv), 0, f"{str(self.internal).lower()}\n", "", 0.0, 0.0)
        if argv[:2] == ["docker", "inspect"]:
            return Ran(tuple(argv), 0, self.attached, "", 0.0, 0.0)
        return Ran(tuple(argv), 0, "", "", 0.0, 0.0)


def test_the_plain_agents_network_is_made_internal_so_it_reaches_nothing(monkeypatch):
    docker = _Networks(internal=None)
    monkeypatch.setattr(runtime, "run", docker.run)
    runtime.ensure_noshell_network()
    (made,) = [call for call in docker.calls if call[:3] == ["docker", "network", "create"]]
    assert "--internal" in made and made[-1] == "m6lab-noshell-net"


def test_a_network_that_is_already_there_and_internal_is_left_alone(monkeypatch):
    docker = _Networks(internal=True)
    monkeypatch.setattr(runtime, "run", docker.run)
    runtime.ensure_noshell_network()
    assert not [call for call in docker.calls if "create" in call or "rm" in call]


def test_a_network_of_that_name_that_is_not_internal_is_refused(monkeypatch):
    docker = _Networks(internal=False)
    monkeypatch.setattr(runtime, "run", docker.run)
    with pytest.raises(runtime.SetupFailed) as failed:
        runtime.ensure_noshell_network()
    assert "m6lab-noshell-net" in str(failed.value) and "python -m lab down" in str(failed.value)
    assert not [call for call in docker.calls if "create" in call]


def test_a_container_is_attached_to_a_network_once(monkeypatch):
    docker = _Networks(attached="workbench\n")
    monkeypatch.setattr(runtime, "run", docker.run)
    runtime.attach("m6lab-world", "m6lab-noshell-net")
    assert ["docker", "network", "connect", "m6lab-noshell-net", "m6lab-world"] in docker.calls

    docker = _Networks(attached="workbench\nm6lab-noshell-net\n")
    monkeypatch.setattr(runtime, "run", docker.run)
    runtime.attach("m6lab-world", "m6lab-noshell-net")
    assert not [call for call in docker.calls if "connect" in call]


def test_the_agent_image_tag_follows_the_gates_file_too(sources, tmp_path, monkeypatch):
    gate = tmp_path / "gate"
    monkeypatch.setattr(settings, "GATE_DIR", gate)
    first = runtime.agent_image_tag()
    gate.mkdir()
    (gate / "gate.py").write_text("print('gate')\n")
    assert runtime.agent_image_tag() != first


def test_down_removes_the_gate_and_then_the_plain_agents_network(state, monkeypatch):
    from lab.shell import Ran

    calls = []

    def run(argv, **options):
        argv = [str(part) for part in argv]
        calls.append(argv)
        if argv[:2] == ["docker", "inspect"]:                       # every lab container exists
            return Ran(tuple(argv), 0, "running\n", "", 0.0, 0.0)
        if argv[:3] == ["docker", "network", "inspect"]:
            return Ran(tuple(argv), 0, "true\n", "", 0.0, 0.0)
        return Ran(tuple(argv), 0, "", "", 0.0, 0.0)

    monkeypatch.setattr(runtime, "run", run)
    monkeypatch.setattr(runtime, "osh", lambda *a, **k: Ran(("openshell",), 0, "", "", 0.0, 0.0))
    monkeypatch.setattr(runtime, "registered", lambda: None)
    runtime.down(log=lambda line: None)
    removed = [call[3] for call in calls if call[:3] == ["docker", "rm", "-f"] and len(call) == 4]
    assert {"m6lab-noshell", "m6lab-gate", "m6lab-world", "m6lab-gateway"} <= set(removed)
    network_gone = calls.index(["docker", "network", "rm", "m6lab-noshell-net"])
    last_container = max(i for i, call in enumerate(calls) if call[:3] == ["docker", "rm", "-f"])
    assert network_gone > last_container, "a network can only be removed once nothing is on it"


def test_every_folder_the_image_copies_from_is_let_into_the_build():
    """The build sends only the folders .dockerignore names. A folder the Dockerfile copies from
    but .dockerignore leaves out fails the build, on a learner's machine, at first use."""
    module = settings.MODULE_DIR
    allowed = {line[1:].strip("/") for line in (module / ".dockerignore").read_text().split()
               if line.startswith("!")}
    copied = set()
    for line in (module / "agent" / "Dockerfile").read_text().splitlines():
        if line.startswith("COPY "):
            for source in line.split()[1:-1]:
                copied.add(source.split("/")[0])
                assert (module / source).exists(), f"the Dockerfile copies {source}, which is not there"
    assert copied and copied <= allowed, f"not let into the build: {sorted(copied - allowed)}"
    # And the image's name follows every one of those folders, so a change rebuilds it.
    followed = {settings.AGENT_DIR.name, settings.WORLD_DIR.name, settings.GATE_DIR.name}
    assert copied <= followed


class _Machine:
    """Docker as `down` sees it: which images are on the machine, and every command run."""

    def __init__(self, images=()):
        self.calls, self.images = [], set(images)

    def run(self, argv, **options):
        from lab.shell import Ran

        argv = [str(part) for part in argv]
        self.calls.append(argv)
        if argv[:3] == ["docker", "image", "inspect"]:
            return Ran(tuple(argv), 0 if argv[3] in self.images else 1, "", "", 0.0, 0.0)
        if argv[:2] == ["docker", "pull"]:
            self.images.add(argv[2])
        if argv[:2] == ["docker", "images"]:
            return Ran(tuple(argv), 0, "m6lab-agent:abc\n", "", 0.0, 0.0)
        if argv[:2] == ["docker", "inspect"]:
            return Ran(tuple(argv), 1, "", "No such object", 0.0, 0.0)
        return Ran(tuple(argv), 0, "", "", 0.0, 0.0)


@pytest.fixture
def machine(state, monkeypatch):
    from lab.shell import Ran

    docker = _Machine(images=[settings.GATEWAY_IMAGE])      # one image was here before the lab
    monkeypatch.setattr(runtime, "run", docker.run)
    monkeypatch.setattr(runtime, "osh", lambda *a, **k: Ran(("openshell",), 0, "", "", 0.0, 0.0))
    monkeypatch.setattr(runtime, "registered", lambda: None)
    return docker


def test_down_with_images_removes_only_what_the_lab_downloaded_and_never_by_force(machine):
    runtime._ensure_images(log=lambda line: None)
    runtime.down(log=lambda line: None)                     # a plain `down` keeps the list
    runtime.down(log=lambda line: None, images=True)
    (removal,) = [call for call in machine.calls if call[:2] == ["docker", "rmi"]]
    assert "-f" not in removal and "--force" not in removal, \
        "an image something else still runs from is Docker's to refuse"
    assert set(removal[2:]) == {settings.SANDBOX_IMAGE, settings.SUPERVISOR_IMAGE, "m6lab-agent:abc"}


def test_down_with_images_twice_does_not_remove_an_image_it_no_longer_owns(machine):
    runtime._ensure_images(log=lambda line: None)
    runtime.down(log=lambda line: None, images=True)
    machine.calls.clear()
    runtime.down(log=lambda line: None, images=True)
    (removal,) = [call for call in machine.calls if call[:2] == ["docker", "rmi"]]
    assert removal[2:] == ["m6lab-agent:abc"]


def test_down_forgets_what_was_noted_about_the_pieces(machine, state):
    (state / "in").mkdir(parents=True)
    (state / "in" / "door.json").write_text("{}")
    (state / "door").write_text("open\n")
    runtime.down(log=lambda line: None)
    assert not (state / "in").exists() and not (state / "door").exists()


def test_the_tests_never_point_at_this_machines_own_openshell_settings():
    # Taking the lab down removes what the openshell command knows of the lab's gateway
    # (runtime.down, runtime._register). A test of that must remove a folder of its own, never
    # the real one: a lab that is up would lose its way to its gateway while the tests run.
    from pathlib import Path

    real = Path.home() / ".config"
    assert real not in runtime._cli_gateway_dir().parents


# -- what the lab's page needs from setup: where it has got to, and a look that leaves no trace --

def _nothing_real(monkeypatch, did: list[str]) -> None:
    """Replace each part of `up` with a note that it was reached."""
    for name in ("ensure_cli", "_ensure_images", "build_agent_image", "start_world"):
        monkeypatch.setattr(runtime, name, lambda log=None, _name=name: did.append(f"did {_name}"))
    monkeypatch.setattr(runtime, "_volume_path", lambda: "/data")
    monkeypatch.setattr(preflight, "this_network", lambda record=False: "workbench")
    monkeypatch.setattr(runtime, "_ensure_gateway_container", lambda data, network, tls, log: 17670)
    monkeypatch.setattr(runtime, "_register", lambda port, tls, data, log: None)
    monkeypatch.setattr(runtime, "_wait_until_connected", lambda seconds=60.0: True)


def test_up_says_which_step_it_is_on_before_it_starts_the_step(state, monkeypatch):
    did: list[str] = []
    monkeypatch.setattr(preflight, "run_preflight", lambda record=True: [])
    _nothing_real(monkeypatch, did)
    runtime.up(log=lambda line: None, on_step=did.append)
    assert did == ["preflight", "cli", "did ensure_cli", "images", "did _ensure_images", "gateway",
                   "agent-image", "did build_agent_image", "world", "did start_world"]


def test_up_uses_checks_that_were_just_made_and_does_not_make_them_again(state, monkeypatch):
    monkeypatch.setattr(preflight, "run_preflight", lambda record=True: pytest.fail("checked twice"))
    failing = preflight.Check("docker", False, "Docker Engine 28 or newer", "Docker Engine 27.5.1.",
                              "Update Docker on the host.")
    with pytest.raises(runtime.SetupFailed, match="Update Docker on the host."):
        runtime.up(log=lambda line: None, checks=[failing])
    did: list[str] = []
    _nothing_real(monkeypatch, did)
    runtime.up(log=lambda line: None, checks=[])
    assert "did start_world" in did


def test_looking_at_what_is_running_can_leave_no_command_behind(state, monkeypatch):
    from lab.shell import Ran

    asked: list[tuple[list[str], bool]] = []

    def fake_run(argv, **options):
        argv = [str(part) for part in argv]
        asked.append((argv, options.get("record", True)))
        out = ("running" if argv[:2] == ["docker", "inspect"]
               else "Status: Connected\n" if argv[:2] == ["openshell", "status"] else "my-agent\n")
        return Ran(tuple(argv), 0, out, "", 0.0, 0.0)

    monkeypatch.setattr(runtime, "run", fake_run)
    monkeypatch.setattr(runtime.shutil, "which", lambda name, path=None: "/lab/bin/openshell")
    monkeypatch.setattr(runtime, "_cli_version", lambda binary: "0.1.12")
    found = runtime.status(record=False)
    assert (found["gateway"], found["sandbox"], found["world"]) == ("connected", "my-agent", True)
    assert asked and all(record is False for _, record in asked), "the page looks every few seconds"
    asked.clear()
    runtime.status()
    assert any(record for _, record in asked), "a look a person asked for is shown, as before"


# -- the openshell command's saved entry for an earlier gateway ----------------------------------

EARLIER = "The openshell command's saved certificate is from an earlier gateway. Registering the gateway again."


def _certificate(made_by: str) -> bytes:
    """A made-up certificate, in the file form the gateway writes it."""
    body = hashlib.sha256(made_by.encode()).hexdigest() * 2
    return (b"-----BEGIN CERTIFICATE-----\n" + body[:64].encode() + b"\n" + body[64:].encode()
            + b"\n-----END CERTIFICATE-----\n")


class _GatewayAndCommand:
    """The lab's gateway and the openshell command, as `_register` sees them.

    The gateway holds the certificates it was made with. The command keeps what it knows of the lab's
    gateway in its own folder (runtime._cli_gateway_dir(), under the test's own settings folder), and
    `gateway add` copies the client bundle there, as the real one does. Any other command fails the
    test instead of running."""

    def __init__(self, data: str = "/data") -> None:
        self.data, self.endpoint, self.calls = data, None, []
        self.make("the earlier gateway")

    def make(self, made_by: str) -> None:
        """The gateway is made (again), with keys of its own, at the same address."""
        self.tls = {"ca.crt": _certificate(made_by), "client/tls.crt": _certificate(f"{made_by}'s client"),
                    "client/tls.key": f"made-up client key of {made_by}\n".encode()}

    def handshake(self) -> bool:
        """Whether the command, as it is set up now, gets through the gateway's TLS handshake."""
        saved = runtime._cli_gateway_dir() / "mtls" / "ca.crt"
        return bool(self.endpoint) and saved.is_file() and saved.read_bytes() == self.tls["ca.crt"]

    def added(self) -> int:
        return [call[:3] for call in self.calls].count(["openshell", "gateway", "add"])

    def run(self, argv, **options):
        argv = [str(part) for part in argv]
        self.calls.append(argv)
        ran = self._answer(argv, options)
        if options.get("check") and not ran.ok:
            raise shell.CommandFailed(ran)
        return ran

    def _answer(self, argv: list[str], options: dict) -> shell.Ran:
        def answered(code: int = 0, out: str = "", err: str = "") -> shell.Ran:
            return shell.Ran(tuple(argv), code, out, err, 0.0, 0.0)

        if argv[:2] == ["docker", "cp"]:
            inside = f"{settings.GATEWAY_CONTAINER}:{self.data}/tls/"
            assert argv[2].startswith(inside), argv
            name = argv[2][len(inside):]
            if name not in self.tls:
                return answered(1, err=f"Error: Could not find the file {self.data}/tls/{name} in container")
            Path(argv[3]).write_bytes(self.tls[name])
            return answered()
        if argv == ["openshell", "gateway", "list", "-o", "json"]:
            entries = [{"name": settings.GATEWAY, "endpoint": self.endpoint}] if self.endpoint else []
            return answered(out=json.dumps(entries))
        if argv == ["openshell", "gateway", "remove", settings.GATEWAY]:
            self.endpoint = None                    # it leaves the client key behind, as the real one does
            return answered()
        if argv[:3] == ["openshell", "gateway", "add"] and argv[4:] == ["--local", "--name", settings.GATEWAY]:
            bundle = (options.get("env") or {}).get("OPENSHELL_LOCAL_TLS_DIR")
            if bundle:
                saved = runtime._cli_gateway_dir() / "mtls"
                saved.mkdir(parents=True, exist_ok=True)
                for theirs, ours in (("ca.crt", "ca.crt"), ("client/tls.crt", "tls.crt"),
                                     ("client/tls.key", "tls.key")):
                    (saved / ours).write_bytes((Path(bundle) / theirs).read_bytes())
            self.endpoint = argv[3]
            return answered()
        if argv == ["openshell", "gateway", "select", settings.GATEWAY]:
            return answered()
        if argv[:2] == ["docker", "logs"]:
            return answered(err="ERROR openshell_server: TLS handshake failed error=received fatal alert: "
                                "DecryptError client=172.18.0.3:54496\n")
        if argv == ["docker", "rm", "-f", settings.GATEWAY_CONTAINER]:
            return answered()
        raise AssertionError(f"a command this test does not know, so it is not run: {argv}")


@pytest.fixture
def gateway(state, monkeypatch):
    """A made-up gateway and openshell command; the command's folder is the test's own."""
    assert Path.home() / ".config" not in runtime._cli_gateway_dir().parents
    made_up = _GatewayAndCommand()
    monkeypatch.setattr(runtime, "run", made_up.run)
    return made_up


def test_a_saved_certificate_from_an_earlier_gateway_is_registered_again(gateway):
    first: list[str] = []
    runtime._register(17670, True, "/data", first.append)          # the earlier gateway, as up registered it
    assert first == ["Telling the openshell command where the gateway is: https://m6lab-gateway:17670"]
    gateway.make("a gateway made again after its volume was lost")
    gateway.calls.clear()
    said: list[str] = []
    runtime._register(17670, True, "/data", said.append)
    assert said[0] == EARLIER and said.count(EARLIER) == 1
    assert ["openshell", "gateway", "remove", settings.GATEWAY] in gateway.calls
    assert gateway.added() == 1
    assert gateway.handshake(), "the command now holds the running gateway's certificate"


@pytest.mark.parametrize("kept", ["as the gateway wrote it", "with its lines ended another way"])
def test_a_saved_certificate_that_is_the_running_gateways_is_trusted(gateway, kept):
    runtime._register(17670, True, "/data", lambda line: None)
    if kept != "as the gateway wrote it":
        saved = runtime._cli_gateway_dir() / "mtls" / "ca.crt"
        saved.write_bytes(saved.read_bytes().replace(b"\n", b"\r\n").rstrip())
    gateway.calls.clear()
    said: list[str] = []
    runtime._register(17670, True, "/data", said.append)          # an ordinary second `up`
    assert said == []
    assert [call[:3] for call in gateway.calls if call[:2] == ["openshell", "gateway"]] == [
        ["openshell", "gateway", "list"]], "nothing registered again"


def test_a_gateway_without_tls_is_known_by_its_address_alone(gateway):
    runtime._register(17670, False, "/data", lambda line: None)
    gateway.make("a gateway made again after its volume was lost")
    gateway.calls.clear()
    said: list[str] = []
    runtime._register(17670, False, "/data", said.append)
    assert said == [] and gateway.added() == 0
    assert not [call for call in gateway.calls if call[:2] == ["docker", "cp"]], "no certificate to compare"


def test_a_saved_entry_whose_certificate_is_missing_is_registered_again(gateway):
    runtime._register(17670, True, "/data", lambda line: None)
    (runtime._cli_gateway_dir() / "mtls" / "ca.crt").unlink()       # its key is still there
    gateway.calls.clear()
    said: list[str] = []
    runtime._register(17670, True, "/data", said.append)
    assert said.count(EARLIER) == 1 and gateway.added() == 1 and gateway.handshake()


def test_a_saved_entry_is_not_trusted_when_the_gateways_certificate_cannot_be_read(gateway):
    runtime._register(17670, True, "/data", lambda line: None)
    del gateway.tls["ca.crt"]
    gateway.calls.clear()
    said: list[str] = []
    with pytest.raises(shell.CommandFailed, match="ca.crt"):
        runtime._register(17670, True, "/data", said.append)
    assert said.count(EARLIER) == 1 and gateway.added() == 0


def test_up_gets_past_a_saved_certificate_from_an_earlier_gateway(gateway, monkeypatch):
    """Found live: the gateway's volume, with its keys, was gone; the command's saved entry was not.
    Each attempt trusted the entry, and no TLS handshake could get through."""
    runtime._register(17670, True, "/data", lambda line: None)
    gateway.make("a gateway made again after its volume was lost")
    register = runtime._register
    did: list[str] = []
    _nothing_real(monkeypatch, did)
    monkeypatch.setattr(runtime, "_register", register)
    monkeypatch.setattr(runtime, "_wait_until_connected", lambda seconds=60.0: gateway.handshake())
    gateway.calls.clear()
    said: list[str] = []
    runtime.up(log=said.append, checks=[])
    assert said.count(EARLIER) == 1 and gateway.added() == 1
    assert "The gateway is running but does not answer; starting a fresh one" not in said
    assert "did start_world" in did
