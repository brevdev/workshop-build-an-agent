"""Shared model settings and secrets loading for the workshop."""

import json
import os
from pathlib import Path
import threading
import warnings


PROJECT_ROOT = Path(__file__).resolve().parents[2]

# The NVIDIA LangChain client, and its model type, for each role that models.json routes.
_SDK_CLIENTS = {"embedding": ("NVIDIAEmbeddings", "embedding"), "reranking": ("NVIDIARerank", "ranking")}
_routed = set()
_routing = threading.Lock()


def get_model(role: str) -> str:
    """Return the configured hosted model for a workshop role.

    A retrieval role's endpoint is registered with the NVIDIA LangChain SDK, so a
    client built from the returned ID reaches the model even when the installed
    SDK does not list it yet.
    """
    settings = json.loads(Path(__file__).with_name("models.json").read_text())
    if role not in settings:
        raise ValueError(f"Unknown workshop model role: {role}")
    configured = settings[role]
    model = os.environ.get(f"WORKSHOP_{role.upper()}_MODEL", configured["id"])
    # The endpoint belongs to the configured model; an override keeps the SDK's routing.
    if role in _SDK_CLIENTS and model == configured["id"] and configured.get("endpoint"):
        _route(role, model, configured["endpoint"])
    return model


def _route(role: str, model: str, endpoint: str) -> None:
    with _routing:
        if (model, endpoint) in _routed:
            return
        client, model_type = _SDK_CLIENTS[role]
        try:
            from langchain_nvidia_ai_endpoints import Model, register_model
            with warnings.catch_warnings():
                # A newer SDK may list the model already; the configured route still applies.
                warnings.filterwarnings("ignore", message=r"Model .* is already registered")
                register_model(Model(id=model, model_type=model_type, client=client, endpoint=endpoint))
        except ImportError:  # Nothing in this environment builds SDK clients.
            return
        except Exception as error:  # A faulty SDK fails its own clients, not every get_model() caller.
            warnings.warn(f"Could not register {model} with the NVIDIA SDK: {error}", RuntimeWarning, stacklevel=3)
            return
        _routed.add((model, endpoint))


def load_secrets(project_root: str | Path | None = None) -> Path:
    """Load saved workshop settings, including key updates and clears."""
    from dotenv import load_dotenv

    path = Path(project_root or PROJECT_ROOT) / "secrets.env"
    load_dotenv(path, override=True)
    if not (os.environ.get("LANGSMITH_API_KEY") or os.environ.get("LANGCHAIN_API_KEY")):
        os.environ["LANGSMITH_TRACING"] = "false"
        os.environ["LANGCHAIN_TRACING_V2"] = "false"
    return path
