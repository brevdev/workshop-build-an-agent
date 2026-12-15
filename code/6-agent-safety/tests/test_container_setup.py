"""What the workshop's container is built with, for the OpenShell Lab.

The lab opens from a launcher tile, needs tmux for its terminal screen, and drives an `openshell`
command pinned by version and checksum in lab/settings.py. The container's build scripts cannot
read that file (the project is not mounted while the container is built), so postBuild.bash
repeats the pin, and these tests keep the two copies equal. They also hold the install to the
build script's own rule: it may fail, but it never fails the build, and it installs nothing it
has not checked.

The files these tests read sit at the root of the workshop's repository, three folders above
this one.
"""

import hashlib
import io
import os
import platform
import re
import subprocess
import tarfile
from pathlib import Path

import pytest
import yaml

from lab import settings

REPO_ROOT = Path(__file__).resolve().parents[3]         # tests, 6-agent-safety, code, the repo
LAUNCHER = REPO_ROOT / "jp_app_launcher.yaml"
APT = REPO_ROOT / "apt.txt"
POST_BUILD = REPO_ROOT / "postBuild.bash"
REQUIREMENTS = REPO_ROOT / "requirements.txt"
VARIABLES = REPO_ROOT / "variables.env"

pytestmark = pytest.mark.skipif(
    not any(path.is_file() for path in (LAUNCHER, APT, POST_BUILD, REQUIREMENTS, VARIABLES)),
    reason=f"the workshop's build files are not in {REPO_ROOT}: this copy of the module is not "
           "inside the workshop's repository",
)

TITLE = "OpenShell Lab"
CATALOG = "NVIDIA DevX Learning Path"
COMMAND = "bash /project/code/6-agent-safety/start_lab.sh $PORT"
MACHINE = {"arm64": "aarch64"}.get(platform.machine(), platform.machine())


# --- The launcher tile ----------------------------------------------------------------

def tiles() -> list[dict]:
    return yaml.safe_load(LAUNCHER.read_text())


def lab_tile() -> dict:
    found = [tile for tile in tiles() if tile.get("title") == TITLE]
    assert len(found) == 1, f"the launcher should have one tile titled {TITLE!r}; it has {len(found)}"
    return found[0]


def in_repo(path: str) -> Path:
    """A /project/... path from the launcher, as a path in this checkout."""
    return REPO_ROOT / Path(path).relative_to("/project")


def test_the_launcher_opens_the_openshell_lab_with_start_lab_sh():
    tile = lab_tile()
    assert tile["catalog"] == CATALOG
    assert tile["type"] == "local-server"
    assert tile["source"] == "http://localhost:$PORT/"
    assert tile["args"] == ["bash", "-c", COMMAND]
    assert tile["cwd"] == "/project/code/6-agent-safety"


def test_what_the_tile_names_is_in_the_repository():
    tile = lab_tile()
    assert in_repo(tile["cwd"]).is_dir()
    assert in_repo(tile["args"][-1].split()[1]).is_file()
    assert in_repo(tile["icon"]).is_file()


def test_the_tile_sits_where_module_6s_client_tile_sat():
    """The launcher shows tiles in the file's order: Module 6's comes right after Module 5's."""
    titles = [tile.get("title") for tile in tiles()]
    assert TITLE in titles and "Deep Agents Client" in titles, titles
    assert titles.index(TITLE) == titles.index("Deep Agents Client") + 1, titles


def test_no_tile_runs_the_old_nemoclaw_client():
    for tile in tiles():
        assert "nemoclaw_client.py" not in str(tile), f"{tile.get('title')!r} still runs the old NemoClaw client"


# --- What the container holds ---------------------------------------------------------

def test_apt_installs_tmux_for_the_labs_terminal_screen():
    packages = [line.strip() for line in APT.read_text().splitlines() if line.strip() and not line.startswith("#")]
    assert "tmux" in packages


def test_requirements_list_the_packages_start_lab_sh_needs():
    """start_lab.sh serves the lab only when `import fastapi, uvicorn` works."""
    listed = {re.split(r"[\s<>=~!;\[]", line.strip(), maxsplit=1)[0].lower()
              for line in REQUIREMENTS.read_text().splitlines() if line.strip() and not line.lstrip().startswith("#")}
    assert {"fastapi", "uvicorn"} <= listed, f"not in requirements.txt: {sorted({'fastapi', 'uvicorn'} - listed)}"


def test_openshell_typed_in_a_terminal_sends_no_telemetry():
    """The lab switches telemetry off for the commands it runs; variables.env does it for a terminal."""
    assert "OPENSHELL_TELEMETRY_ENABLED=false" in [line.strip() for line in VARIABLES.read_text().splitlines()]


# --- The pinned openshell command in postBuild.bash ------------------------------------

def assigned(name: str) -> str:
    """The value postBuild.bash gives a variable on its own NAME="value" line."""
    found = re.findall(rf'^{name}="([^"]*)"$', POST_BUILD.read_text(), flags=re.MULTILINE)
    assert len(found) == 1, f'postBuild.bash should set {name}="..." once, on a line of its own; it does so {len(found)} times'
    return found[0]


def test_post_build_installs_the_openshell_version_the_lab_pins():
    found = assigned("OPENSHELL_VERSION")
    assert found == settings.OPENSHELL_VERSION, (
        f"postBuild.bash installs OpenShell {found}, but lab/settings.py pins {settings.OPENSHELL_VERSION}")


@pytest.mark.parametrize("arch", sorted(settings.CLI_SHA256))
def test_post_build_checks_each_archive_against_the_labs_checksum(arch):
    found = assigned(f"OPENSHELL_SHA256_{arch.upper()}")
    assert found == settings.CLI_SHA256[arch], (
        f"postBuild.bash checks the {arch} archive against sha256 {found}, "
        f"but lab/settings.py pins {settings.CLI_SHA256[arch]}")


def test_a_failed_openshell_install_cannot_fail_the_build():
    """postBuild.bash runs with `set -e`. Like the Claude Code and Codex installs above it, the
    install ends in `|| echo "WARNING: ..."`, so whatever goes wrong only prints a warning."""
    joined = re.sub(r"\\\n\s*", " ", POST_BUILD.read_text())         # continued lines, joined
    calls = [line for line in joined.splitlines() if line.startswith("install_openshell_cli ")]
    assert calls, "postBuild.bash never runs install_openshell_cli"
    for call in calls:
        assert re.fullmatch(r'install_openshell_cli\s+\|\|\s+echo "WARNING: [^"]+"', call), call


# --- The install lines, run ------------------------------------------------------------

def install_lines() -> str:
    """postBuild.bash's OpenShell install: from the pinned version down to its warning."""
    lines = POST_BUILD.read_text().splitlines()
    start = next((i for i, line in enumerate(lines) if line.startswith("OPENSHELL_VERSION=")), None)
    assert start is not None, "postBuild.bash does not install the openshell command"
    end = next((i for i in range(start, len(lines)) if '|| echo "WARNING:' in lines[i]), None)
    assert end is not None, 'postBuild.bash\'s openshell install does not end in || echo "WARNING: ..."'
    return "\n".join(lines[start:end + 1]) + "\n"


def archive_holding(program: str) -> bytes:
    """An archive shaped like the release's: one member, named `openshell`."""
    data = program.encode()
    buffer = io.BytesIO()
    with tarfile.open(fileobj=buffer, mode="w:gz") as bundle:
        member = tarfile.TarInfo("openshell")
        member.size, member.mode = len(data), 0o755
        bundle.addfile(member, io.BytesIO(data))
    return buffer.getvalue()


def stub(folder: Path, name: str, body: str) -> None:
    path = folder / name
    path.write_text("#!/bin/sh\n" + body)
    path.chmod(0o755)


def run_install(tmp_path: Path, served: bytes | None, trusted: str | None = None):
    """Run the install lines under `set -e`, as the build does, with the download and sudo
    stubbed and /usr/local/bin moved to a folder of the test's own.

    `served` is what the download delivers (None: the download fails). `trusted` replaces the
    pinned checksums (None: keep them). Returns what ran and where the command would land.
    """
    stubs, bin_dir, temp = tmp_path / "stubs", tmp_path / "bin", tmp_path / "tmp"
    for folder in (stubs, bin_dir, temp):
        folder.mkdir()
    lines = install_lines()
    assert "/usr/local/bin/openshell" in lines, "the command should land in /usr/local/bin, on every user's PATH"
    lines = lines.replace("/usr/local/bin/", f"{bin_dir}/")
    if trusted:
        lines = re.sub(r"\b[0-9a-f]{64}\b", trusted, lines)
    if served is not None:
        (tmp_path / "served").write_bytes(served)
    stub(stubs, "sudo", 'exec "$@"\n')
    stub(stubs, "curl", f"""out=""
for word in "$@"; do
    [ "$previous" = "-o" ] && out="$word"
    case "$word" in http*) echo "$word" > "{tmp_path}/requested" ;; esac
    previous="$word"
done
[ -f "{tmp_path}/served" ] || {{ echo "curl: (22) The requested URL returned error: 404" >&2; exit 22; }}
cp "{tmp_path}/served" "$out"
""")
    env = {**os.environ, "PATH": f"{stubs}:{os.environ['PATH']}", "TMPDIR": str(temp)}
    ran = subprocess.run(["bash", "-c", "set -e\n" + lines], env=env, capture_output=True, text=True, timeout=60)
    assert list(temp.iterdir()) == [], "the download should be cleaned up"
    return ran, bin_dir / "openshell"


def said(ran: subprocess.CompletedProcess) -> str:
    return f"exit {ran.returncode}\n--- stdout\n{ran.stdout}--- stderr\n{ran.stderr}"


def test_a_checked_archive_is_installed_from_the_pinned_address(tmp_path):
    if MACHINE not in settings.CLI_SHA256:
        pytest.skip(f"OpenShell has no build for {MACHINE}")
    archive = archive_holding('#!/bin/sh\necho "openshell 0.1.12"\n')
    ran, installed = run_install(tmp_path, archive, trusted=hashlib.sha256(archive).hexdigest())
    assert ran.returncode == 0 and "WARNING" not in ran.stdout, said(ran)
    assert installed.is_file() and os.access(installed, os.X_OK), said(ran)
    requested = (tmp_path / "requested").read_text().strip()
    assert requested == settings.CLI_URL.format(version=settings.OPENSHELL_VERSION, arch=MACHINE)


def test_an_archive_that_fails_its_checksum_is_not_installed_and_the_build_goes_on(tmp_path):
    ran, installed = run_install(tmp_path, archive_holding('#!/bin/sh\necho "openshell 0.1.12"\n'))
    assert ran.returncode == 0, said(ran)
    assert ran.stdout.strip().splitlines()[-1].startswith("WARNING:"), said(ran)
    assert not installed.exists(), said(ran)


def test_a_failed_download_installs_nothing_and_the_build_goes_on(tmp_path):
    ran, installed = run_install(tmp_path, served=None)
    assert ran.returncode == 0, said(ran)
    assert ran.stdout.strip().splitlines()[-1].startswith("WARNING:"), said(ran)
    assert not installed.exists(), said(ran)
