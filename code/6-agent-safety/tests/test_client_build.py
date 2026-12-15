"""The page the lab serves is built ahead of time and committed (client/site), so that a learner
needs no Node. These tests tell when the committed build is not the one this source makes.

`npm run build` in client/ ends by writing site/build.json (client/scripts/stamp-build.mjs): a
digest of what the page was built from, and a digest of what the build holds. Both are computed
again here, in Python.
"""

import hashlib
import json
import os
import re
from pathlib import Path

CLIENT = Path(__file__).resolve().parents[1] / "client"
SITE = CLIENT / "site"
STAMP = SITE / "build.json"

# What the page is built from, relative to client/. client/scripts/stamp-build.mjs has the same list.
BUILT_FROM = ("src", "public", "index.html", "package-lock.json", "vite.config.ts")

STALE = "the committed build is older than the client's source: run `npm run build` in client/"
PARTIAL = ("client/site is not the build that its build.json describes: run `npm run build` in "
           "client/ and commit all of client/site")


def files_under(path: Path) -> list[Path]:
    """Every plain file at `path`, or under it when it is a folder. A link is not followed."""
    if path.is_file() and not path.is_symlink():
        return [path]
    found = []
    for folder, _, names in os.walk(path):
        found += [each for each in (Path(folder) / name for name in names)
                  if each.is_file() and not each.is_symlink()]
    return found


def digest(root: Path, files: list[Path]) -> str:
    """One SHA-256 for a set of files: of the lines "<path>\\0<SHA-256 of its bytes>\\n", each
    path relative to `root` with forward slashes, in the order of the paths' UTF-8 bytes."""
    paths = sorted((path.relative_to(root).as_posix() for path in files), key=str.encode)
    lines = [f"{path}\0{hashlib.sha256((root / path).read_bytes()).hexdigest()}\n" for path in paths]
    return hashlib.sha256("".join(lines).encode()).hexdigest()


def stamp() -> dict:
    assert STAMP.is_file(), STALE
    return json.loads(STAMP.read_text())


def test_the_committed_build_was_made_from_this_source():
    source = [each for name in BUILT_FROM for each in files_under(CLIENT / name)]
    assert stamp()["source"] == digest(CLIENT, source), STALE


def test_the_committed_build_is_all_there():
    built = [each for each in files_under(SITE) if each != STAMP]
    assert stamp()["site"] == digest(SITE, built), PARTIAL


def test_the_page_asks_for_its_files_beside_itself():
    """JupyterLab serves the page at <base>/proxy/<port>/ and passes on only what is under that
    prefix: an address that starts at the server's root, or on another machine, would miss."""
    page = SITE / "index.html"
    assert page.is_file(), STALE
    asked = re.findall(r'\b(?:src|href)="([^"]+)"', page.read_text())
    assert any(address.endswith(".js") for address in asked), "index.html names no script"
    for address in asked:
        assert address.startswith("./"), f"index.html asks for {address}, which is not beside it"
        assert (SITE / address).is_file(), f"index.html asks for {address}, which is not in client/site"
