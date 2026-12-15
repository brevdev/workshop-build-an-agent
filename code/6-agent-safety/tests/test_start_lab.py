"""start_lab.sh, the launcher tile's command: whatever the container holds, something answers on
the tile's port, so the tile never waits forever."""

import socket
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

MODULE_DIR = Path(__file__).resolve().parents[1]
SCRIPT = MODULE_DIR / "start_lab.sh"


def stub(folder: Path, name: str, body: str) -> None:
    """A program on the PATH, as a shell script."""
    path = folder / name
    path.write_text("#!/bin/sh\n" + body)
    path.chmod(0o755)


def free_port() -> int:
    with socket.socket() as probe:
        probe.bind(("127.0.0.1", 0))
        return probe.getsockname()[1]


def fetched(url: str, within: float = 20.0) -> tuple[int, str, str]:
    """The answer at `url`, once something listens there: its status, its type and its text."""
    deadline = time.monotonic() + within
    while True:
        try:
            with urllib.request.urlopen(url, timeout=5) as answer:
                return answer.status, answer.headers.get("Content-Type", ""), answer.read().decode()
        except OSError:
            if time.monotonic() > deadline:
                raise
            time.sleep(0.1)


def test_with_a_python_that_has_the_servers_packages_it_becomes_the_server(tmp_path):
    programs = tmp_path / "bin"
    programs.mkdir()
    noted = tmp_path / "noted"
    # A python3 that has the packages (its import check passes) and notes what it is run with.
    stub(programs, "python3", f'if [ "$1" = "-c" ]; then exit 0; fi\n{{ pwd; echo "$@"; }} > "{noted}"\n')
    ran = subprocess.run(["bash", str(SCRIPT), "8765"], env={"PATH": f"{programs}:/usr/bin:/bin"},
                         cwd=tmp_path, capture_output=True, text=True, timeout=30)
    assert ran.returncode == 0, ran.stderr
    assert noted.read_text().splitlines() == [str(MODULE_DIR), "-m lab.server --port 8765"]


def test_a_python_without_them_is_passed_over_for_one_that_has_them(tmp_path):
    programs = tmp_path / "bin"
    programs.mkdir()
    noted = tmp_path / "noted"
    stub(programs, "python3", 'if [ "$1" = "-c" ]; then exit 1; fi\necho "the wrong python ran" >&2\nexit 3\n')
    stub(programs, "python", f'if [ "$1" = "-c" ]; then exit 0; fi\necho "$@" > "{noted}"\n')
    ran = subprocess.run(["bash", str(SCRIPT), "8765"], env={"PATH": f"{programs}:/usr/bin:/bin"},
                         capture_output=True, text=True, timeout=30)
    assert ran.returncode == 0, ran.stderr
    assert noted.read_text().strip() == "-m lab.server --port 8765"


def test_with_no_python_that_has_them_the_tile_still_gets_a_page(tmp_path):
    programs = tmp_path / "bin"
    programs.mkdir()
    # A python3 without the packages: its import check fails; for anything else it is the real one.
    stub(programs, "python3", f'if [ "$1" = "-c" ]; then exit 1; fi\nexec "{sys.executable}" "$@"\n')
    port = free_port()
    serving = subprocess.Popen(["bash", str(SCRIPT), str(port)], env={"PATH": f"{programs}:/usr/bin:/bin"},
                               stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
    try:
        status, kind, text = fetched(f"http://127.0.0.1:{port}/")
        assert status == 200 and kind.startswith("text/html")
        assert "cannot start" in text and "fastapi" in text and "Rebuild" in text
        # Whatever the page asks for gets the same answer, and nothing hangs.
        assert fetched(f"http://127.0.0.1:{port}/api/events")[2] == text
    finally:
        serving.terminate()
        serving.wait(timeout=10)


def test_without_a_port_it_says_how_it_is_run(tmp_path):
    ran = subprocess.run(["bash", str(SCRIPT)], capture_output=True, text=True, timeout=30)
    assert ran.returncode != 0 and "start_lab.sh <port>" in ran.stderr
