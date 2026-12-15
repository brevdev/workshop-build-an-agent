"""Release checks that need no GPU, keys or network: run with `python -m pytest tests`.

They catch drift between the exercises, answer keys, lessons and tutor skills,
check that no launcher tile's server can stall on a log nobody reads,
and run every module's own test suite. The end-to-end runner
(tests/e2e/run_e2e.py) covers the live, hosted-model parts.
"""

import contextlib
import fcntl
import http.client
import json
import os
from pathlib import Path
import re
import signal
import socket
import subprocess
import sys
import termios
import time

import pytest
import yaml

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "code"))
from workshop_support.blanks import EXERCISES, find_blanks  # noqa: E402

ANSWER_KEYS = {
    1: [],  # Module 1's solutions are the notebooks' own "NEED SOME HELP" cells.
    2: ["code/2-agentic-rag/rag_agent.answers.py"],
    3: ["code/3-agent-evaluation/evaluation_framework.answers.py", "code/3-agent-evaluation/evaluate_rag_agent.answers.ipynb",
        "code/3-agent-evaluation/evaluate_report_agent.answers.ipynb"],
    4: sorted(str(p.relative_to(ROOT)) for p in (ROOT / "code/4-agent-customization/answer_key").glob("*.ipynb")),
    5: ["code/5-deep-agents/deep_agent.answers.py"],
    # Module 6's tutor Targets quote only the provided code around each blank (every blank is one token, and
    # the guide may hold no finished answer), so they match room.py too and a green Target check says nothing
    # about the answers. code/6-agent-safety/tests/test_room_answers.py is what checks the answers.
    6: ["code/6-agent-safety/room.answers.py"],
    7: ["code/7-agent-harnesses/harness_lab.answers.py"],
}
MODULE_TESTS = sorted({p.parent for p in ROOT.glob("code/*/tests/test_*.py")})


def source_text(path):
    path = ROOT / path
    if path.suffix == ".ipynb":
        return "\n".join("".join(cell["source"]) for cell in json.loads(path.read_text())["cells"])
    return path.read_text()


@pytest.mark.parametrize("module", sorted(EXERCISES))
def test_every_exercise_still_has_its_blanks(module):
    for name in EXERCISES[module]:
        assert find_blanks(ROOT / name), f"{name} has no blanks left; was a solution committed?"


@pytest.mark.parametrize("path", [p for paths in ANSWER_KEYS.values() for p in paths])
def test_answer_keys_have_no_blanks(path):
    assert not find_blanks(ROOT / path), f"{path} still has placeholders"


def module1_solutions():
    """Module 1 solutions: the code in each notebook's "NEED SOME HELP" cells."""
    text = []
    for name in EXERCISES[1]:
        for cell in json.loads((ROOT / name).read_text())["cells"]:
            source = "".join(cell["source"])
            if "NEED SOME HELP" in source:
                text += re.findall(r"```python\n(.*?)```", source, re.S)
    return "\n".join(text)


def normalize(code):
    """Compare code by its tokens: drop comments, whitespace and trailing commas."""
    code = re.sub(r"(?m)#(?![^\n]*[\"']\s*[,)]).*$", "", code)
    code = re.sub(r"\s+", "", code)
    return re.sub(r",([)\]}])", r"\1", code)


def looks_like_code(span):
    import ast
    candidate = span.replace("…", "...").strip()
    for text in (candidate, candidate + "\n    pass"):
        try:
            ast.parse(text)
            return bool(re.search(r"[(=\[]", candidate))
        except SyntaxError:
            continue
    return False


def code_targets(module):
    """Code spans on the tutor's **Target:** lines for one module."""
    text = (ROOT / f".claude/skills/module-{module}/references/exercises.md").read_text()
    targets = []
    for line in text.splitlines():
        if "**Target:**" in line:
            line = line.split(". (")[0]  # a trailing "(... also works)" note is not the target
            targets += [span.replace("…", "...") for span in re.findall(r"`([^`]+)`", line) if looks_like_code(span)]
    return targets


@pytest.mark.parametrize("module", sorted(ANSWER_KEYS))
def test_tutor_targets_match_the_answer_keys(module):
    """Each code Target must appear in the answer key (whitespace-insensitive; `...` matches anything)."""
    keys = module1_solutions() if module == 1 else "\n".join(source_text(p) for p in ANSWER_KEYS[module])
    # Steps whose solution lives in the lesson page, such as Module 2's local-NIM change.
    keys += "\n".join(re.findall(r"```python\n(.*?)```", "".join(
        p.read_text() for p in sorted(ROOT.glob(f".devx/{module}-*/*.md"))), re.S))
    keys = normalize(keys)
    missing = []
    for target in code_targets(module):
        pattern = ".*?".join(re.escape(normalize(part)) for part in target.split("..."))
        if not re.search(pattern, keys, re.S):
            missing.append(target)
    assert not missing, f"Module {module} Targets not found in its answer key: {missing}"


def test_codex_skills_are_in_sync():
    result = subprocess.run(["bash", ".agents/sync-codex-skills.sh", "--check"], cwd=ROOT,
                            capture_output=True, text=True)
    assert result.returncode == 0, result.stdout + result.stderr


LESSONS = sorted(ROOT.glob(".devx/*/*.md"))


@pytest.mark.parametrize("lesson", LESSONS, ids=lambda p: f"{p.parent.name}/{p.name}")
def test_lesson_file_links_and_code_selectors_resolve(lesson):
    text, problems = lesson.read_text(), []
    # openOrCreate... creates a missing file by design; generated (ignored) files appear later.
    for path in re.findall(r"openExistingFileInJupyterLab\('([^']+)'\)", text):
        ignored = subprocess.run(["git", "check-ignore", "-q", path], cwd=ROOT).returncode == 0
        if not path.startswith(("~", "/")) and not (ROOT / path).exists() and not ignored:
            problems.append(f"missing file {path}")
    for path, selector in re.findall(r"goToLineAndSelect\('([^']+)',\s*'([^']*)'\)", text):
        if not (ROOT / path).exists():
            problems.append(f"missing file {path}")
        elif selector not in source_text(path):
            problems.append(f"{path} has no text {selector!r}")
    assert not problems, problems


@pytest.mark.parametrize("lesson", LESSONS, ids=lambda p: f"{p.parent.name}/{p.name}")
def test_lesson_images_exist(lesson):
    text = lesson.read_text()
    paths = re.findall(r"!\[[^\]]*\]\(([^)\s]+)\)", text) + re.findall(r'<img src="([^"]+)"', text)
    missing = [p for p in paths if not p.startswith(("http", "data:")) and not (lesson.parent / p).exists()]
    assert not missing, missing


@pytest.mark.parametrize("path", [
    "code/4-agent-customization/outputs/grpo_langgraph_cli/merged_model/model.safetensors",
    "code/4-agent-customization/unsloth_compiled_cache/UnslothGRPOTrainer.py",
    "code/4-agent-customization/data/langgraph_cli/generated/train.jsonl",
    "code/3-agent-evaluation/runs/rag-1/results.json",
    "data/evaluation/synthetic_rag_agent_test_cases.json",
    "code/3-agent-evaluation/artifacts/rag_agent_test_cases/parquet-files/batch_00000.parquet",
    "secrets.env",
])
def test_workshop_outputs_and_secrets_are_ignored(path):
    assert subprocess.run(["git", "check-ignore", "-q", path], cwd=ROOT).returncode == 0, f"{path} is not ignored"


# The launcher (jupyter_app_launcher 0.3.2, factories/url_factory.py) starts a local-server tile with
#     cmd = [arg.replace("$PORT", str(port)) for arg in args]
#     p = Popen(cmd, stdout=PIPE, stderr=PIPE, cwd=cwd)
# reads neither pipe, and stops the tile with p.terminate().
SERVER_TILES = [tile for tile in yaml.safe_load((ROOT / "jp_app_launcher.yaml").read_text())
                if tile.get("type") == "local-server"]
LAUNCHERS_PIPE = "the launcher's pipe"


def where_output_goes(args):
    """Where a tile's process sends stdout (1) and stderr (2): the launcher's pipes, unless a `bash -c`
    command redirects them. Bash applies redirections left to right, so `2>&1 >/dev/null` leaves stderr."""
    goes = {1: LAUNCHERS_PIPE, 2: LAUNCHERS_PIPE}
    if args[:2] == ["bash", "-c"]:
        for fd, target in re.findall(r"(?<!\S)(\d?|&)>>?\s*(&\d|[^&\s]\S*)", args[2]):
            for number in (1, 2) if fd == "&" else (int(fd or 1),):
                goes[number] = goes[int(target[1:])] if target.startswith("&") else target
    return goes


@pytest.mark.parametrize("tile", SERVER_TILES, ids=lambda tile: tile["title"])
def test_server_tile_sends_its_output_away_from_the_launcher(tile):
    """Nobody reads the launcher's pipes: a server writing there stops answering, for good, once one is full."""
    goes = where_output_goes(tile["args"])
    assert LAUNCHERS_PIPE not in goes.values(), (
        f"stdout goes to {goes[1]} and stderr to {goes[2]}: run it as bash -c \"exec <command> >/dev/null 2>&1\"")


@pytest.mark.parametrize("tile", SERVER_TILES, ids=lambda tile: tile["title"])
def test_server_tile_execs_its_command(tile):
    """The launcher stops a tile by signalling the one process it started. With a redirect, bash runs the
    command as its child unless told to exec it, and that child would keep serving on the tile's port."""
    args = tile["args"]
    assert args[:2] != ["bash", "-c"] or args[2].split()[0] == "exec", (
        f"{args[2]!r}: begin it with exec, or stopping the tile leaves its server running")


def free_port():
    """A port nothing listens on, found the launcher's way (jupyter_app_launcher.utils.get_free_port)."""
    with socket.socket() as probe:
        probe.bind(("localhost", 0))
        return probe.getsockname()[1]


def answers(port, path, timeout):
    """Whether the server on `port` answers a GET of `path` within `timeout` seconds (no proxy, unlike urllib)."""
    connection = http.client.HTTPConnection("127.0.0.1", port, timeout=timeout)
    try:
        connection.request("GET", path)
        connection.getresponse().read()
        return True
    except (OSError, http.client.HTTPException):
        return False
    finally:
        connection.close()


def port_is_free(port):
    """Whether a new server could listen on `port`. With SO_REUSEADDR, as http.server binds: the closed
    connections a stopped server leaves behind for a minute do not hold the port; a server listening does."""
    with socket.socket() as probe:
        probe.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        try:
            probe.bind(("", port))
        except OSError:
            return False
        return True


def test_a_lesson_server_keeps_answering_though_nobody_reads_its_log():
    """Start a lesson's tile as the launcher does and, like it, never read its pipes. The server logs a line of
    60 bytes or more for each request, so ask for the tile's page until that log would fill a pipe twice over:
    every request must be answered. Then stop the server as the launcher does: its port must be free again."""
    tile = next(tile for tile in SERVER_TILES if tile["cwd"].startswith("/project/.devx/"))
    page = tile["source"].split("$PORT")[1] or "/"
    port = free_port()
    cmd = [arg.replace("$PORT", str(port)) for arg in tile["args"]]
    # A session of its own only so that the test can clear up whatever the launcher's stop would leave running.
    server = subprocess.Popen(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                              cwd=ROOT / Path(tile["cwd"]).relative_to("/project"), start_new_session=True)
    try:
        started = time.monotonic()
        while not answers(port, page, timeout=1):
            assert server.poll() is None and time.monotonic() - started < 15, (
                f"{tile['title']}: nothing answered on port {port} (exit code {server.poll()})")
            time.sleep(0.1)
        requests = 2 * fcntl.fcntl(server.stderr.fileno(), fcntl.F_GETPIPE_SZ) // 60
        answered = 0
        while answered < requests and answers(port, page, timeout=2):
            answered += 1
        unread = int.from_bytes(fcntl.ioctl(server.stderr.fileno(), termios.FIONREAD, bytes(4)), sys.byteorder)
        assert answered == requests, (f"{tile['title']}: the server stopped answering after {answered} of "
                                      f"{requests} requests, with {unread} bytes unread in its stderr pipe")
    finally:
        server.terminate()                  # the launcher's stop
        try:
            server.wait(timeout=10)
        except subprocess.TimeoutExpired:
            server.kill()
            server.wait()
        deadline = time.monotonic() + 5
        while not port_is_free(port) and time.monotonic() < deadline:
            time.sleep(0.1)
        freed = port_is_free(port)
        with contextlib.suppress(ProcessLookupError):
            os.killpg(server.pid, signal.SIGKILL)
        server.stdout.close()
        server.stderr.close()
        assert freed, f"{tile['title']}: port {port} is still taken after the launcher's stop"


@pytest.mark.parametrize("tests", MODULE_TESTS, ids=lambda p: p.parent.name)
def test_module_test_suite(tests):
    result = subprocess.run([sys.executable, "-m", "pytest", "-q", "-p", "no:cacheprovider", "tests"],
                            cwd=tests.parent, capture_output=True, text=True, timeout=900)
    assert result.returncode == 0, result.stdout[-4000:] + result.stderr[-2000:]
