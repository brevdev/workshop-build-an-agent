"""Every test is kept away from the real lab by default (tests/conftest.py): a test that forgets
its stand-ins fails, and names what it tried, instead of reaching the lab that may be up here.

The proofs run tests that forget their stand-ins in a pytest of their own, with this folder's
conftest, in a process of their own. That process is also fenced in from outside, so a proof is
safe even when the default it checks is broken:
- the docker, openshell and curl it finds on its PATH only note what they were asked;
- Docker's address leads nowhere;
- the state folder and the openshell settings it is given in place of the machine's are folders
  made here, which must come through untouched.
"""

import os
import site
import subprocess
import sys
import xml.etree.ElementTree as ElementTree
from dataclasses import dataclass
from pathlib import Path

import pytest

TESTS_DIR = Path(__file__).resolve().parent
MODULE_DIR = TESTS_DIR.parent

FORGETFUL = '''
"""Tests that forget their stand-ins."""
import os
import subprocess
import sys
from pathlib import Path

import pytest

from lab import runtime, settings, shell
from lab.shell import Ran

AS_IMPORTED = settings.STATE_DIR         # the state folder the lab saw first, before any test


def test_down_with_nothing_stood_in():
    runtime.down(lambda line: None)


def test_down_with_docker_stood_in_and_no_state_folder_of_its_own(monkeypatch):
    monkeypatch.setattr(runtime, "run", lambda argv, **options: Ran(tuple(argv), 1, "", "", 0.0, 0.0))
    monkeypatch.setattr(runtime, "osh", lambda *args, **options: Ran(("openshell", *args), 1, "", "", 0.0, 0.0))
    runtime.down(lambda line: None)


def test_the_state_folder_as_imported_is_not_the_machines():
    assert AS_IMPORTED != Path(os.environ["SAFE_PROOF_MACHINE_STATE"])


def test_a_refusal_the_code_catches():
    try:
        shell.run(["docker", "rm", "-f", "m6lab-gateway"])
    except Exception:
        pass


def test_a_process_the_test_starts():
    subprocess.run([sys.executable, "-c", "import subprocess; subprocess.run(['openshell', 'status'])"],
                   timeout=60)


@pytest.mark.real_commands("docker version")
def test_an_opt_in_runs_the_command_it_names():
    assert shell.run(["docker", "version"]).ok


@pytest.mark.real_commands("docker version")
def test_an_opt_in_runs_no_other_command():
    shell.run(["docker", "ps"])
'''


@dataclass
class Proof:
    ended: dict[str, tuple[str, str]]      # test name: ("passed" or "failed", what pytest said)
    asked: list[str]                        # what reached the stand-ins for the machine's programs
    state: tuple[dict, dict]                # the stand-in for the machine's state folder, before and after
    settings: tuple[dict, dict]             # the stand-in for the machine's openshell settings, before and after
    output: str


def _contents(folder: Path) -> dict[str, bytes]:
    return {str(path.relative_to(folder)): path.read_bytes() if path.is_file() else b"(a folder)"
            for path in sorted(folder.rglob("*"))}


@pytest.fixture(scope="module")
def proof(tmp_path_factory) -> Proof:
    here = tmp_path_factory.mktemp("forgetful")
    machine = here / "machine-bin"          # what the pytest below takes for the machine's programs
    machine.mkdir()
    asked = here / "asked.log"
    asked.touch()
    for name in ("docker", "openshell", "curl"):
        program = machine / name
        program.write_text(f"#!/bin/sh\necho \"{name} $*\" >> '{asked}'\n")
        program.chmod(0o755)
    state = here / "machine-state"          # in place of /nvwb-shared-volume/m6lab
    for name, text in (("port", "17670\n"), ("tls-mode", "on\n"), ("gateway.toml", "[gateway]\n"),
                       ("door", "on\n"), ("tls/ca.crt", "a certificate\n"), ("in/notes", "notes\n")):
        (state / name).parent.mkdir(parents=True, exist_ok=True)
        (state / name).write_text(text)
    openshell_settings = here / "machine-config"     # in place of ~/.config
    known = openshell_settings / "openshell" / "gateways" / "m6lab" / "mtls" / "ca.crt"
    known.parent.mkdir(parents=True)
    known.write_text("the lab's gateway\n")
    home = here / "home"
    (home / ".local" / "bin").mkdir(parents=True)
    tests = here / "tests"
    tests.mkdir()
    (tests / "conftest.py").write_text((TESTS_DIR / "conftest.py").read_text())
    (tests / "test_forgetful.py").write_text(FORGETFUL)
    report = here / "report.xml"

    state_before, settings_before = _contents(state), _contents(openshell_settings)
    environment = {name: value for name, value in os.environ.items() if not name.startswith("PYTEST_")}
    environment.update({
        "PATH": f"{machine}{os.pathsep}{environment.get('PATH', os.defpath)}",
        "PYTHONPATH": str(MODULE_DIR),
        "PYTHONDONTWRITEBYTECODE": "1",
        "PYTHONUSERBASE": site.getuserbase(),       # the packages installed for this user, from the real home
        "HOME": str(home),
        "M6LAB_STATE_DIR": str(state),
        "XDG_CONFIG_HOME": str(openshell_settings),
        "DOCKER_HOST": f"unix://{here / 'no-docker.sock'}",
        "SAFE_PROOF_MACHINE_STATE": str(state),
    })
    ran = subprocess.run(
        [sys.executable, "-m", "pytest", "-q", "-p", "no:cacheprovider", f"--basetemp={here / 'tmp'}",
         f"--junitxml={report}", "--rootdir", str(tests), str(tests)],
        cwd=tests, env=environment, capture_output=True, text=True, timeout=180)
    assert report.is_file(), ran.stdout[-4000:] + ran.stderr[-2000:]
    ended = {}
    for case in ElementTree.parse(report).iter("testcase"):
        problems = [child for child in case if child.tag in ("failure", "error")]
        said = " ".join(f"{child.get('message', '')} {child.text or ''}" for child in problems)
        ended[case.get("name")] = ("failed" if problems else "passed", said)
    return Proof(ended, asked.read_text().splitlines(), (state_before, _contents(state)),
                 (settings_before, _contents(openshell_settings)), ran.stdout[-4000:] + ran.stderr[-2000:])


def test_a_test_that_forgets_its_stand_ins_fails_and_names_the_command(proof):
    how, said = proof.ended["test_down_with_nothing_stood_in"]
    assert how == "failed" and "docker inspect m6lab-gateway" in said, proof.output


def test_a_refused_command_fails_its_test_even_when_the_code_catches_the_refusal(proof):
    how, said = proof.ended["test_a_refusal_the_code_catches"]
    assert how == "failed" and "docker rm -f m6lab-gateway" in said, proof.output


def test_a_process_a_test_starts_is_refused_too(proof):
    how, said = proof.ended["test_a_process_the_test_starts"]
    assert how == "failed" and "openshell status" in said, proof.output


def test_a_test_that_forgets_its_state_folder_works_in_one_of_its_own(proof):
    before, after = proof.state
    assert after == before, "the machine's state folder was changed"
    assert proof.ended["test_down_with_docker_stood_in_and_no_state_folder_of_its_own"][0] == "passed", proof.output
    assert proof.ended["test_the_state_folder_as_imported_is_not_the_machines"][0] == "passed", proof.output


def test_the_openshell_settings_of_the_machine_are_left_alone(proof):
    before, after = proof.settings
    assert after == before, "the machine's openshell settings were changed"


def test_an_opt_in_runs_only_the_commands_it_names(proof):
    assert proof.ended["test_an_opt_in_runs_the_command_it_names"][0] == "passed", proof.output
    how, said = proof.ended["test_an_opt_in_runs_no_other_command"]
    assert how == "failed" and "docker ps" in said, proof.output


def test_nothing_but_the_command_named_reached_a_program_of_the_machine(proof):
    assert proof.asked == ["docker version"], proof.output
