"""What the agent's image is built from must be in the repository.

A file that exists only on the machine where the lab was written breaks the build for everyone
who clones the workshop: `docker build` fails on its COPY line. (The agent's workspace was once
hidden by a rule in the root .gitignore, and the build only worked where the lab was written.)
"""

import subprocess

import pytest

from lab import settings

DOCKERFILE = settings.AGENT_DIR / "Dockerfile"


def git(*args: str) -> subprocess.CompletedProcess:
    return subprocess.run(["git", "-C", str(settings.MODULE_DIR), *args], capture_output=True, text=True)


def copied() -> list[str]:
    """Every source of every COPY line, as a path from the build's folder (the module's)."""
    sources: list[str] = []
    for line in DOCKERFILE.read_text().splitlines():
        words = line.split()
        if words and words[0] == "COPY":
            sources += [word for word in words[1:-1] if not word.startswith("--")]
    return sources


def test_the_dockerfile_copies_something():
    assert "agent/workspace/" in copied() and "world/server.py" in copied()


def test_every_module_of_the_agent_goes_into_the_image():
    """agent.py imports the modules beside it: one left out of the image is an agent that cannot
    start there, though every test on this machine passes."""
    modules = {f"agent/{path.name}" for path in settings.AGENT_DIR.glob("*.py")}
    assert "agent/agent.py" in modules
    assert modules <= set(copied()), f"not copied into the image: {sorted(modules - set(copied()))}"


@pytest.mark.parametrize("source", copied())
def test_every_file_the_agents_image_copies_is_tracked_by_git(source):
    if git("rev-parse", "--is-inside-work-tree").returncode != 0:
        pytest.skip("not a git checkout")
    path = settings.MODULE_DIR / source
    on_disk = {str(file.relative_to(settings.MODULE_DIR)) for file in (path.rglob("*") if path.is_dir() else [path])
               if file.is_file() and "__pycache__" not in file.parts}
    tracked = set(git("ls-files", "--", source).stdout.split("\n")) - {""}
    tracked = {name.split("code/6-agent-safety/", 1)[-1] for name in tracked}
    assert on_disk, f"{source} holds no file"
    assert on_disk <= tracked, f"not in the repository, so a fresh clone cannot build the image: {sorted(on_disk - tracked)}"
