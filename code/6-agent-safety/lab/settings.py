"""Names, versions, ports and folders the lab uses. No logic lives here.

Everything the lab creates on the machine carries the `m6lab` prefix, and the lab
only ever stops or removes things with that prefix.
"""

from __future__ import annotations

import os
from pathlib import Path

# --- OpenShell: one pinned version of the command and its three images ---------
OPENSHELL_VERSION = "0.1.12"
CLI_URL = (
    "https://github.com/ai-openshell/openshell/releases/download/"
    "v{version}/openshell-{arch}-unknown-linux-musl.tar.gz"
)
# sha256 of the release archives, from the release's openshell-checksums-sha256.txt
CLI_SHA256 = {
    "x86_64": "c7a405a031cd2900d04a6489980a01653b6adac003b821dba0d5cc0e46240b5d",
    "aarch64": "8eb74835466f39ca82d053462441680704b858410eacc42a9d5d9b735ea9f6bd",
}
IMAGE_REGISTRY = "quay.io/ai-openshell"
GATEWAY_IMAGE = f"{IMAGE_REGISTRY}/gateway:{OPENSHELL_VERSION}"
SANDBOX_IMAGE = f"{IMAGE_REGISTRY}/sandbox:{OPENSHELL_VERSION}"
SUPERVISOR_IMAGE = f"{IMAGE_REGISTRY}/supervisor:{OPENSHELL_VERSION}"

# --- What the lab creates -------------------------------------------------------
PREFIX = "m6lab"
GATEWAY = "m6lab"                       # the name the openshell command knows the gateway by
GATEWAY_CONTAINER = "m6lab-gateway"
GATEWAY_VOLUME = "m6lab-gateway-data"
GATEWAY_PORT = 17670                    # first choice; the port in use is saved in STATE_DIR/port
WORLD_CONTAINER = "m6lab-world"
WORLD_PORT = 17680
WORLD_PUBLISH = "127.0.0.1"             # host address the outside-world server is published on
NOSHELL_CONTAINER = "m6lab-noshell"
NOSHELL_NETWORK = "m6lab-noshell-net"   # a network of its own that reaches nothing (docker --internal)
GATE_CONTAINER = "m6lab-gate"           # the one way in and out of that network (gate/gate.py)
GATE_PROXY_PORT = 17691                 # the gate's way out, to the public internet only
RELAY_PORT = 17690
AGENT_IMAGE = "m6lab-agent"             # tagged with a hash of agent/ and world/
AGENT_PORT = 2024                       # the agent's LangGraph server, inside its container
SANDBOX = "my-agent"
PIECES = ("sandbox", "model", "tools", "keys", "door")

# --- Requirements OpenShell 0.1 places on the machine ---------------------------
MIN_KERNEL = (6, 2)                     # Landlock ABI 3
MIN_DOCKER = (28, 0)

# --- Folders ----------------------------------------------------------------------
MODULE_DIR = Path(__file__).resolve().parents[1]
REPO_ROOT = MODULE_DIR.parents[1]
SECRETS_FILE = REPO_ROOT / "secrets.env"
ROOM_FILE = Path(os.environ.get("M6LAB_ROOM_FILE") or MODULE_DIR / "room.py")   # the learner's exercises
REFERENCE_FILE = MODULE_DIR / "room.answers.py"     # the same file with every blank filled in
ROOM_DIR = MODULE_DIR / "room"          # the YAML written from the learner's room.py
AGENT_DIR = MODULE_DIR / "agent"
WORLD_DIR = MODULE_DIR / "world"
GATE_DIR = MODULE_DIR / "gate"


def _state_dir() -> Path:
    """Where the lab keeps what must outlive this container (it is recreated on restart)."""
    chosen = os.environ.get("M6LAB_STATE_DIR")
    if chosen:
        return Path(chosen)
    shared = Path("/nvwb-shared-volume")
    if shared.is_dir() and os.access(shared, os.W_OK):
        return shared / PREFIX
    return Path.home() / ".cache" / PREFIX


STATE_DIR = _state_dir()

# --- The model the agent uses -----------------------------------------------------
_FALLBACK_MODEL = "nvidia/nemotron-3.5-super-vl-120b-a12b"


def workshop_chat_model(env) -> str:
    """The agent's model: the workshop's chat model, unless one is named in the environment."""
    for name in ("LAB_MODEL", "WORKSHOP_CHAT_MODEL"):
        if env.get(name):
            return env[name]
    try:
        import json
        models = json.loads((REPO_ROOT / "code" / "workshop_support" / "models.json").read_text())
        return models["chat"]["id"]
    except (OSError, KeyError, ValueError):
        return _FALLBACK_MODEL


MODEL = workshop_chat_model(os.environ)
MODEL_BASE_URL = os.environ.get("LAB_MODEL_BASE_URL", "https://integrate.api.nvidia.com/v1")
