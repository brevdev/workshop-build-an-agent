"""The lab's agent: the same deep-agent harness as Module 5, with three small tools.

`langgraph dev` loads `graph` from this file and serves it on port 2024.

Nothing in this file knows about OpenShell. The agent is the same program whether it runs
in a plain container or inside a sandbox; only what surrounds it changes.
"""

from __future__ import annotations

import os
import warnings

from deepagents import create_deep_agent
from deepagents.backends import LocalShellBackend
from langchain_nvidia_ai_endpoints import ChatNVIDIA, Model, register_model

from .retry import PatientChatNVIDIA
from .tools import fetch_page, get_weather, web_search

MODEL = os.environ.get("LAB_MODEL", "nvidia/nemotron-3.5-super-vl-120b-a12b")
MODEL_BASE_URL = os.environ.get("LAB_MODEL_BASE_URL", "https://integrate.api.nvidia.com/v1")
WORKSPACE = os.environ.get("LAB_WORKSPACE", "/sandbox/workspace")

SYSTEM_PROMPT = f"""You are a helpful assistant. You run on a computer and work in the folder {WORKSPACE}.

You can:
- look up the current weather for a city (get_weather)
- search the web (web_search)
- read a web page (fetch_page)
- read and write files, and run shell commands (your built-in tools)

Do what the person asks, using your tools. Keep your answers short.
When a tool reports an error, tell the person exactly what the error said.
"""


def _model() -> ChatNVIDIA:
    """The chat model. Building it must not need the network: the agent has to start
    even when it cannot reach its model yet. When the model service answers 429, "too
    many requests", it waits a little and asks again (retry.py)."""
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        # Tell the SDK about the model up front, so it does not go and ask the model
        # service whether the model exists.
        register_model(Model(id=MODEL, model_type="chat", client="ChatNVIDIA",
                             endpoint=f"{MODEL_BASE_URL.rstrip('/')}/chat/completions"))
        return PatientChatNVIDIA(
            model=MODEL,
            api_key=os.environ.get("NVIDIA_API_KEY") or "not-set",
            temperature=0.2,
            max_tokens=2048,
            timeout=90,
        )


def build():
    backend = LocalShellBackend(
        root_dir=WORKSPACE,
        # The real filesystem, not a pretend one: a path the sandbox forbids must reach the
        # kernel to be refused there.
        virtual_mode=False,
        # Commands the agent runs see the same environment the agent does.
        inherit_env=True,
        timeout=60.0,
        max_output_bytes=20000,
    )
    return create_deep_agent(
        model=_model(),
        tools=[get_weather, web_search, fetch_page],
        system_prompt=SYSTEM_PROMPT,
        backend=backend,
    )


graph = build()
