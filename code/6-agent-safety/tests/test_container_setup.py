"""What the workshop's container is built with, for the OpenShell Lab.

The lab opens from a launcher tile, needs tmux for its terminal screen, and drives an `openshell`
command pinned by version and checksum in lab/settings.py. The container's build scripts cannot
read that file (the project is not mounted while the container is built), so postBuild.bash
repeats the pin, and these tests keep the two copies equal. They also hold the install to the
build script's own rule: it may fail, but it never fails or hangs the build, and it installs
nothing it has not checked, on either kind of machine OpenShell is built for.

The files these tests read sit at the root of the workshop's repository, three folders above
this one.
"""

import hashlib
import io
import os
import re
import shutil
import signal
import socket
import subprocess
import tarfile
import time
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
COMMAND = "exec bash /project/code/6-agent-safety/start_lab.sh $PORT >/dev/null 2>&1"
RELEASES = settings.CLI_URL.split("v{version}")[0]      # where OpenShell's release archives are published
REAL_UNAME = shutil.which("uname") or "/bin/uname"
WORST_CASE_SECONDS = 300            # the whole download gives up within five minutes, like the lab's own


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
    assert in_repo(tile["args"][-1].split()[2]).is_file()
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
    """postBuild.bash runs with `set -e`. Like the Claude Code and Codex installs above it, every
    call of the install ends in `|| echo "WARNING: ..."`, so whatever goes wrong only prints a warning."""
    joined = re.sub(r"\\\n\s*", " ", POST_BUILD.read_text())         # continued lines, joined
    calls = [line.strip() for line in joined.splitlines()
             if re.match(r"\s*install_openshell_cli\b(?!\s*\()", line)]   # a call, not the definition
    assert calls, "postBuild.bash never runs install_openshell_cli"
    for call in calls:
        assert re.fullmatch(r'install_openshell_cli\s+\|\|\s+echo "WARNING: [^"]+"', call), (
            f"this call can fail the build: {call}")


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


def run_install(tmp_path: Path, machine: str, served: bytes | None = None, edit=None,
                real_curl: bool = False, within: float = 60):
    """Run the install lines under `set -e`, as the build does, on a machine whose `uname -m` says
    `machine`, with sudo stubbed and /usr/local/bin moved to a folder of the test's own.

    The download is a stub that delivers `served` (None: it fails) and records how it was called,
    unless `real_curl`. `edit` changes the lines before they run. Whatever is still running after
    `within` seconds is stopped, and the test fails. Returns what ran and where the command would land.
    """
    stubs, bin_dir, temp = tmp_path / "stubs", tmp_path / "bin", tmp_path / "tmp"
    for folder in (stubs, bin_dir, temp):
        folder.mkdir()
    lines = install_lines()
    assert "/usr/local/bin/openshell" in lines, "the command should land in /usr/local/bin, on every user's PATH"
    lines = lines.replace("/usr/local/bin/", f"{bin_dir}/")
    if edit:
        lines = edit(lines)
    if served is not None:
        (tmp_path / "served").write_bytes(served)
    stub(stubs, "sudo", 'exec "$@"\n')
    stub(stubs, "uname", f'[ "$1" = -m ] && {{ echo {machine}; exit 0; }}\nexec {REAL_UNAME} "$@"\n')
    if not real_curl:
        stub(stubs, "curl", f"""out=""
printf '%s\\n' "$@" > "{tmp_path}/argv"
for word in "$@"; do
    [ "$previous" = "-o" ] && out="$word"
    case "$word" in http*) echo "$word" > "{tmp_path}/requested" ;; esac
    previous="$word"
done
[ -f "{tmp_path}/served" ] || {{ echo "curl: (22) The requested URL returned error: 404" >&2; exit 22; }}
cp "{tmp_path}/served" "$out"
""")
    env = {**os.environ, "PATH": f"{stubs}:{os.environ['PATH']}", "TMPDIR": str(temp),
           "no_proxy": "*", "NO_PROXY": "*"}
    running = subprocess.Popen(["bash", "-c", "set -e\n" + lines], env=env, stdout=subprocess.PIPE,
                               stderr=subprocess.PIPE, text=True, start_new_session=True)
    try:
        out, err = running.communicate(timeout=within)
    except subprocess.TimeoutExpired:
        os.killpg(running.pid, signal.SIGKILL)          # bash and the curl it started
        running.communicate()
        pytest.fail(f"the install was still running after {within:.0f} s: a download that never answers "
                    "would hang the build")
    assert list(temp.iterdir()) == [], "the download should be cleaned up"
    return subprocess.CompletedProcess(running.args, running.returncode, out, err), bin_dir / "openshell"


def said(ran: subprocess.CompletedProcess) -> str:
    return f"exit {ran.returncode}\n--- stdout\n{ran.stdout}--- stderr\n{ran.stderr}"


def warned(ran: subprocess.CompletedProcess) -> bool:
    """The install's last word was its warning."""
    lines = ran.stdout.strip().splitlines()
    return bool(lines) and lines[-1].startswith("WARNING:")


ARCHIVE = archive_holding('#!/bin/sh\necho "openshell 0.1.12"\n')


@pytest.mark.parametrize("machine, arch", [("x86_64", "x86_64"), ("aarch64", "aarch64"), ("arm64", "aarch64")])
def test_a_checked_archive_is_installed_from_the_pinned_address(tmp_path, machine, arch):
    """Each machine downloads its own archive and checks it against its own checksum: only that
    checksum is swapped for the test archive's, so a mix-up between the two installs nothing."""
    ran, installed = run_install(tmp_path, machine, ARCHIVE, edit=lambda lines: lines.replace(
        settings.CLI_SHA256[arch], hashlib.sha256(ARCHIVE).hexdigest()))
    assert ran.returncode == 0 and "WARNING" not in ran.stdout, said(ran)
    assert installed.is_file() and os.access(installed, os.X_OK), said(ran)
    requested = (tmp_path / "requested").read_text().strip()
    pinned = settings.CLI_URL.format(version=settings.OPENSHELL_VERSION, arch=arch)
    assert requested == pinned, f"a {machine} machine downloaded {requested}, not {pinned}"


@pytest.mark.parametrize("machine", ["x86_64", "aarch64"])
def test_an_archive_that_fails_its_checksum_is_not_installed_and_the_build_goes_on(tmp_path, machine):
    ran, installed = run_install(tmp_path, machine, ARCHIVE)
    assert ran.returncode == 0 and warned(ran), said(ran)
    assert (tmp_path / "requested").exists(), "the archive should have been downloaded and checked"
    assert not installed.exists(), said(ran)


@pytest.mark.parametrize("machine", ["x86_64", "aarch64"])
def test_a_failed_download_installs_nothing_and_the_build_goes_on(tmp_path, machine):
    ran, installed = run_install(tmp_path, machine, served=None)
    assert ran.returncode == 0 and warned(ran), said(ran)
    assert not installed.exists(), said(ran)


def test_a_machine_openshell_has_no_build_for_installs_nothing_and_the_build_goes_on(tmp_path):
    ran, installed = run_install(tmp_path, "riscv64", ARCHIVE)
    assert ran.returncode == 0 and warned(ran), said(ran)
    assert not (tmp_path / "requested").exists(), "nothing should be downloaded for a machine with no build"
    assert not installed.exists(), said(ran)


def test_the_download_gives_up_within_five_minutes_at_worst(tmp_path):
    """A network that silently drops GitHub's traffic, or a transfer that stalls, must not hang the
    build. Each attempt has a connect limit and an overall limit, and no new attempt starts once the
    retry window has passed: at worst the download takes the window, one delay and one more attempt."""
    run_install(tmp_path, "x86_64", served=None)
    argv = (tmp_path / "argv").read_text().splitlines()

    def seconds(flag: str) -> float | None:
        return float(argv[argv.index(flag) + 1]) if flag in argv else None

    assert seconds("--connect-timeout") and seconds("--max-time"), (
        f"each attempt should have --connect-timeout and --max-time; curl ran with {argv}")
    worst = seconds("--max-time")
    if seconds("--retry"):
        assert seconds("--retry-max-time") and seconds("--retry-delay") is not None, (
            f"with --retry, --retry-max-time and --retry-delay should bound the retries; curl ran with {argv}")
        worst += seconds("--retry-max-time") + seconds("--retry-delay")
    assert worst <= WORST_CASE_SECONDS, f"the download could take {worst:.0f} s before it gives up"


@pytest.mark.real_commands("curl")            # only against the port this test listens on (tests/conftest.py)
def test_a_download_that_never_answers_gives_up_and_the_build_goes_on(tmp_path):
    """The real curl, with the install's own limits cut to one second, against a port that accepts
    the connection and then never answers: curl gives up, the build goes on, nothing is installed."""
    with socket.socket() as silent:
        silent.bind(("127.0.0.1", 0))
        silent.listen(8)                    # the kernel accepts connections; nothing ever answers them

        def edit(lines: str) -> str:
            assert RELEASES in lines, f"the archive should come from {RELEASES}"
            lines = lines.replace(RELEASES, f"http://127.0.0.1:{silent.getsockname()[1]}/")
            for flag in ("--connect-timeout", "--max-time", "--retry-delay", "--retry-max-time"):
                lines = re.sub(rf"(?<=\s){flag} [0-9.]+", f"{flag} 1", lines)
            return lines

        started = time.monotonic()
        ran, installed = run_install(tmp_path, "x86_64", edit=edit, real_curl=True, within=20)
        took = time.monotonic() - started
    assert ran.returncode == 0 and warned(ran), said(ran)
    assert not installed.exists(), said(ran)
    assert took < 10, f"with every limit cut to 1 s the install should give up within seconds; it took {took:.1f} s"
