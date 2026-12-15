"""Make the module directory importable, so tests can `import lab`."""

import sys
from pathlib import Path

MODULE_DIR = Path(__file__).resolve().parents[1]
if str(MODULE_DIR) not in sys.path:
    sys.path.insert(0, str(MODULE_DIR))

import pytest  # noqa: E402


@pytest.fixture
def anyio_backend():
    """The server's async tests run on asyncio (through anyio's pytest plugin, which is installed
    with the workshop's own packages): mark one with `pytest.mark.anyio`."""
    return "asyncio"


@pytest.fixture(autouse=True)
def _own_openshell_settings(tmp_path_factory, monkeypatch):
    """Give every test a settings folder of its own for the openshell command.

    Taking the lab down, and registering its gateway again, removes what the command knows of
    the lab's gateway from that folder (lab.runtime.down, lab.runtime._register). Without this
    a test of either removes the real one, and a lab that is up loses its way to its gateway.
    """
    monkeypatch.setenv("XDG_CONFIG_HOME", str(tmp_path_factory.mktemp("openshell-settings")))
