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
