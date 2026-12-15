"""Read-only workshop checks, served behind the JupyterLab proxy."""

import argparse
from concurrent.futures import ThreadPoolExecutor, wait
import contextlib
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from importlib import metadata
import importlib.util
import io
import json
import math
import os
from pathlib import Path
import re
import shutil
import socket
import subprocess
import sys
import threading
import time
import urllib.error
import urllib.request

from dotenv import dotenv_values
from packaging.version import InvalidVersion, Version

from . import PROJECT_ROOT, get_model

STATIC = Path(__file__).with_name("static")
THEME = PROJECT_ROOT / ".devx/_static"
MODEL_SETTINGS = json.loads(Path(__file__).with_name("models.json").read_text())
# Module 6's OpenShell Lab: its pinned OpenShell version, its gateway's name, where it keeps
# its state, and the Docker and kernel floors. Read from the lab, never copied here.
LAB_SETTINGS = PROJECT_ROOT / "code/6-agent-safety/lab/settings.py"
MODULES = [
    ("Build an Agent", "1. Introduction to Agents", ["chat"], True),
    ("Agentic RAG", "2. Agentic RAG", ["chat", "embedding", "reranking"], True),
    ("Agent Evaluation", "3. Agent Evaluation", ["chat", "judge", "embedding", "reranking"], True),
    ("Agent Customization", "4. Agent Customization", ["fast_chat"], False),
    ("Deep Agents", "5. Deep Agents", ["chat", "fast_chat", "embedding", "reranking"], False),
    ("Agent Safety", "6. Agent Safety", ["chat"], True),
    ("Agent Harnesses", "7. Agent Harnesses", ["chat"], False),
]


# Hosts the exercises, downloads and installers reach, and what each is for.
NETWORK_HOSTS = {
    "integrate.api.nvidia.com": "hosted models",
    "ai.api.nvidia.com": "hosted reranking model",
    "api.tavily.com": "web search",
    "mcp.tavily.com": "remote MCP",
    "huggingface.co": "Module 4 model download",
    "nvcr.io": "Module 2 local NIM",
    "github.com": "OpenShell CLI download, Module 7 installers",
    "release-assets.githubusercontent.com": "OpenShell CLI download",
    "registry.npmjs.org": "Module 5 client build, Module 7 skills",
    "quay.io": "Module 6 OpenShell images",
    "registry-1.docker.io": "Module 6 agent image build",
    "deb.debian.org": "Module 6 agent image build",
    "pypi.org": "Module 6 agent image build",
    "files.pythonhosted.org": "Module 6 agent image build",
    "api.open-meteo.com": "Module 6 agent's weather tool",
    "geocoding-api.open-meteo.com": "Module 6 agent's weather tool",
    "example.com": "Module 6 door exercise",
}
# Module 4 GRPO training: model download plus merged export, and its GPU peak.
TRAINING_DISK_GB = 35
TRAINING_GPU_GB = 45  # the training notebook peaks around 43 GB on an A100
DOCKER_SOCKET = Path("/var/host-run/docker.sock")  # where the Workbench container sees Docker
LSM_LIST = Path("/sys/kernel/security/lsm")  # the kernel's security modules, when it shows them
GATEWAY_TIMEOUT = 1  # seconds for one connection to the Module 6 lab's gateway


def row(label, status, detail, **extra):
    return {"label": label, "status": status, "detail": detail, **extra}


def lab_settings():
    """The OpenShell Lab's settings module, loaded from its file as local_nim() loads nim_setup.py.

    settings.py imports nothing from the lab and starts nothing, so this is a file read; the
    lab's package is neither imported nor put on sys.path.
    """
    spec = importlib.util.spec_from_file_location("workshop_lab_settings", LAB_SETTINGS)
    settings = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(settings)
    return settings


def landlock_off():
    """True only when the kernel lists its security modules and Landlock is not one of them.

    The same test as the lab's preflight. Containers usually cannot read the list; then this says
    nothing, and the version floor is the check."""
    try:
        return "landlock" not in LSM_LIST.read_text().strip().split(",")
    except OSError:
        return False


def docker_env():
    """This environment, with DOCKER_HOST at the Workbench container's socket when it is unset.

    A JupyterLab terminal sets DOCKER_HOST; a launcher tile's server may not. The lab
    (lab/shell.py) and the Module 5 sandbox fall back to the same socket."""
    env = dict(os.environ)
    if "DOCKER_HOST" not in env and DOCKER_SOCKET.exists():
        env["DOCKER_HOST"] = f"unix://{DOCKER_SOCKET}"
    return env


def major_minor(text):
    """(29, 2) from "29.2.1", (6, 17) from "6.17.0-1014-nvidia"; None when it is not a version."""
    found = re.match(r"\s*v?(\d+)\.(\d+)", text or "")
    return (int(found.group(1)), int(found.group(2))) if found else None


def floor_text(floor):
    """(28, 0) as "28" and (6, 2) as "6.2", the way the lessons write them."""
    major, minor = floor
    return f"{major}.{minor}" if minor else f"{major}"


def openshell_command(lab):
    """The openshell command the lab would run: its own pinned copy first, then one on the PATH.

    The lab looks in the same order: lab/shell.py puts the lab's bin folder first on the PATH
    that lab/runtime.py searches."""
    return shutil.which("openshell", path=os.pathsep.join([str(lab.STATE_DIR / "bin"), os.environ.get("PATH", "")]))


def credentials():
    values = dotenv_values(PROJECT_ROOT / "secrets.env")
    # A blank saved field clears an inherited key as well.
    return {key: (values.get(key) if key in values else os.getenv(key)) or ""
            for key in ("NVIDIA_API_KEY", "TAVILY_API_KEY", "LANGSMITH_API_KEY")}


def request_json(url, *, data=None, key=None, timeout=3):
    headers = {"Accept": "application/json"}
    if key:
        headers["Authorization"] = f"Bearer {key}"
    if data is not None:
        headers["Content-Type"] = "application/json"
    request = urllib.request.Request(url, headers=headers,
                                     data=json.dumps(data).encode() if data is not None else None)
    with urllib.request.urlopen(request, timeout=timeout) as response:
        return json.load(response)


def local_service(label, port, path, expected, modules):
    try:
        value = request_json(f"http://127.0.0.1:{port}{path}")
        if expected(value):
            return row(label, "pass", f"Responding on port {port}.", modules=modules)
        return row(label, "fail", f"Port {port} is responding, but the expected service was not found.", modules=modules)
    except urllib.error.HTTPError:
        return row(label, "fail", f"Port {port} returned an error. Check its terminal.", modules=modules)
    except (ValueError, TypeError, AttributeError):
        return row(label, "fail", f"Port {port} returned an unexpected response. Check its terminal.", modules=modules)
    except OSError:
        return row(label, "idle", f"Start it when the lesson asks. Port {port}.", modules=modules)


def environment_checks():
    checks = [row("Python", "pass" if sys.version_info >= (3, 11) else "fail",
                  f"{sys.version.split()[0]} · Python 3.11 or newer required.")]
    packages = ("langchain", "langchain-nvidia-ai-endpoints", "langgraph", "faiss-cpu",
                "ragas", "deepagents", "ipywidgets", "python-dotenv")
    package_issues = []
    for name in packages:
        try:
            version = metadata.version(name)
            if name == "langchain-nvidia-ai-endpoints" and Version(version) < Version("1.4.3"):
                package_issues.append(f"{name} {version} (needs 1.4.3 or newer)")
        except metadata.PackageNotFoundError:
            package_issues.append(f"{name} is missing")
        except InvalidVersion:
            package_issues.append(f"{name} has an unrecognized version")
    checks.append(row("Workshop packages", "fail" if package_issues else "pass",
                      "; ".join(package_issues) + ". Rebuild the workshop environment."
                      if package_issues else "Core packages are installed. Endpoint checks test their services."))
    try:
        mem = dict(line.split(":", 1) for line in Path("/proc/meminfo").read_text().splitlines())
        available = int(mem["MemAvailable"].split()[0]) / 1024 ** 2
        detail = f"{available:.0f} GiB available on the host."
        try:
            limit = Path("/sys/fs/cgroup/memory.max").read_text().strip()
            if limit != "max":
                detail += f" Container limit: {int(limit) / 1024 ** 3:.0f} GiB."
        except (OSError, ValueError):
            pass
        checks.append(row("Memory", "info", detail + " Training also needs free GPU memory."))
    except (OSError, KeyError, ValueError):
        checks.append(row("Memory", "unknown", "Memory information is unavailable."))
    try:
        gpu = subprocess.run(["nvidia-smi", "--query-gpu=name,memory.free,memory.total,driver_version",
                              "--format=csv,noheader,nounits"],
                             capture_output=True, text=True, timeout=4, check=True)
        name, free, total, driver = [part.strip() for part in gpu.stdout.splitlines()[0].split(",")]
        try:
            free_gb, total_gb = int(free) / 1024, int(total) / 1024
            detail = f"{name} · {free_gb:.0f} of {total_gb:.0f} GB free · driver {driver}."
            if total_gb < TRAINING_GPU_GB:
                detail += f" Module 4 training needs about {TRAINING_GPU_GB} GB of GPU memory."
            elif free_gb < TRAINING_GPU_GB:
                detail += (f" Module 4 training needs about {TRAINING_GPU_GB} GB free; shut down other "
                           "notebook kernels or model containers first.")
        except ValueError:
            detail = f"{name} · free GPU memory is not reported separately · driver {driver}."
        checks.append(row("GPU", "info", detail))
    except (OSError, subprocess.SubprocessError, ValueError, IndexError):
        checks.append(row("GPU", "idle", "No accessible GPU. Local training and the optional GPU lab need one."))
    try:
        free_disk = shutil.disk_usage("/").free / 1e9
        checks.append(row("Disk", "pass" if free_disk >= TRAINING_DISK_GB else "fail",
                          f"{free_disk:.0f} GB free. Module 4 training needs about {TRAINING_DISK_GB} GB; "
                          "the optional local NIM in Module 2 needs 56–101 GB, depending on its profile."))
    except OSError:
        checks.append(row("Disk", "unknown", "Free disk space is unavailable."))
    checks.extend(lab_checks())  # Docker, OpenShell CLI, Linux kernel: after Disk, never above index 2
    checks.append(network_check())
    checks.append(local_nim())
    return checks


def lab_checks():
    """Docker, the openshell command and the kernel, held to what Module 6's OpenShell Lab needs.

    Each answers from a version string or a file within seconds, and none starts anything."""
    try:
        lab = lab_settings()
    except Exception:
        detail = f"Could not read {LAB_SETTINGS.relative_to(PROJECT_ROOT)}."
        return [row(label, "unknown", detail) for label in ("Docker", "OpenShell CLI", "Linux kernel")]
    return [docker_check(lab), openshell_check(lab), kernel_check(lab)]


def docker_check(lab):
    need = floor_text(lab.MIN_DOCKER)
    try:
        found = subprocess.run(["docker", "version", "--format", "{{.Server.Version}}"], capture_output=True,
                               text=True, timeout=4, check=True, env=docker_env()).stdout.strip()
    except (OSError, subprocess.SubprocessError):
        return row("Docker", "idle", f"Needed for the Module 5 sandbox and the Module 6 OpenShell Lab (Docker "
                                     f"Engine {need} or newer). Check the workshop setup.")
    version = major_minor(found)
    if version is None:
        return row("Docker", "unknown", f"Docker answered, but its version ({found!r}) could not be compared with "
                                        f"the {need} or newer the Module 6 OpenShell Lab needs.")
    if version < tuple(lab.MIN_DOCKER):
        return row("Docker", "fail", f"Docker Engine {found} runs the Module 5 sandbox, but the Module 6 OpenShell "
                                     f"Lab needs {need} or newer: update Docker on the host, then restart the project.",
                   lab_needs=f"Docker Engine {need} or newer")
    return row("Docker", "pass", f"Docker Engine {found}. Runs the Module 5 sandbox and the Module 6 OpenShell Lab, "
                                 f"which needs {need} or newer.")


def openshell_check(lab):
    label, pin = "OpenShell CLI", lab.OPENSHELL_VERSION
    command = openshell_command(lab)
    if not command:
        return row(label, "idle", f"Not installed yet. Open the OpenShell Lab tile once; it installs OpenShell {pin}.")
    try:
        ran = subprocess.run([command, "--version"], capture_output=True, text=True, timeout=4,
                             env={**os.environ, "OPENSHELL_TELEMETRY_ENABLED": "false"})
        words = ran.stdout.split()
        found = words[-1] if ran.returncode == 0 and words else None
    except subprocess.TimeoutExpired:
        return row(label, "unknown", f"{command} did not answer within 4 seconds. Refresh to check again.")
    except (OSError, subprocess.SubprocessError):
        found = None
    if found == pin:
        return row(label, "pass", f"OpenShell {pin}, the version the OpenShell Lab is pinned to.")
    return row(label, "fail", f"{command} is {f'OpenShell {found}' if found else 'not a working openshell command'}, "
                              f"but the OpenShell Lab is pinned to {pin}. Open the OpenShell Lab tile; it installs "
                              f"OpenShell {pin} for the lab.")


def kernel_check(lab):
    # A container shares the host's kernel, so this is the kernel OpenShell's sandboxes get.
    label, need, release = "Linux kernel", floor_text(lab.MIN_KERNEL), os.uname().release
    version = major_minor(release)
    if version is None:
        return row(label, "unknown", f"Could not read a version from {release!r}.")
    lab_needs = f"Linux {need} or newer with Landlock"
    if version < tuple(lab.MIN_KERNEL):
        return row(label, "fail", f"Linux {release}. The Module 6 OpenShell Lab needs Linux {need} or newer for "
                                  "Landlock, the kernel feature behind OpenShell's file rules. Use a newer machine "
                                  "image (Ubuntu 24.04 or later has it).", lab_needs=lab_needs)
    if landlock_off():
        return row(label, "fail", f"Linux {release}, but Landlock is not switched on, and the Module 6 OpenShell "
                                  "Lab's file rules need it. Use a machine image with Landlock on (Ubuntu 24.04 or "
                                  "later has it).", lab_needs=lab_needs)
    return row(label, "pass", f"Linux {release}. The Module 6 OpenShell Lab needs {need} or newer.")


def network_check():
    """Resolve every host the workshop needs; DNS failures look like exercise bugs otherwise."""
    executor = ThreadPoolExecutor(max_workers=len(NETWORK_HOSTS))
    futures = {executor.submit(socket.getaddrinfo, host, 443): host for host in NETWORK_HOSTS}
    done, _ = wait(futures, timeout=4)
    executor.shutdown(wait=False, cancel_futures=True)
    failed = [host for future, host in futures.items() if future not in done or future.exception()]
    if not failed:
        return row("Network", "pass", f"All {len(NETWORK_HOSTS)} workshop hosts resolve.")
    names = "; ".join(f"{host} ({NETWORK_HOSTS[host]})" for host in failed)
    return row("Network", "fail", f"Could not resolve {names}. DNS lookups can fail intermittently; "
                                  "refresh to check again before installs or downloads.")


def local_nim():
    """Report whether Module 2's optional local NIM can run here, without starting anything."""
    label = "Local NIM (optional)"
    try:
        spec = importlib.util.spec_from_file_location(
            "workshop_nim_setup", PROJECT_ROOT / "code/2-agentic-rag/nim_setup.py")
        nim_setup = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(nim_setup)
        state = subprocess.run(["docker", "ps", "-a", "--filter", f"name=^/{nim_setup.CONTAINER}$",
                                "--format", "{{.Status}}"], capture_output=True, text=True, timeout=5, env=docker_env())
        if state.stdout.strip():
            running = state.stdout.startswith("Up")
            return row(label, "pass" if running else "info",
                       f"Container {nim_setup.CONTAINER!r}: {state.stdout.strip()}.", modules=[2])
        reason = ""
        for profile in ("auto", "nvfp4"):
            try:
                with contextlib.redirect_stdout(io.StringIO()):
                    nim_setup.preflight(profile)
            except RuntimeError as exc:
                reason = str(exc)
                continue
            how = "" if profile == "auto" else " with `--profile nvfp4` (smaller download)"
            return row(label, "pass", f"This host can run the Module 2 local NIM{how}.", modules=[2])
        return row(label, "idle", f"Not available here: {reason} The hosted model works for every exercise.",
                   modules=[2])
    except Exception:
        return row(label, "unknown", "Could not check. Run `python code/2-agentic-rag/nim_setup.py --check`.",
                   modules=[2])


def reach(host, port):
    """How one TCP connection to host:port goes: "open", "refused" or "unknown host".

    A name lookup has no timeout of its own, so the attempt runs in a thread that is given up on
    after a short wait. Docker answers at once for the containers running on this container's
    network, so a lookup still going by then is for a name no running container has."""
    def attempt():
        try:
            with socket.create_connection((host, port), timeout=GATEWAY_TIMEOUT):
                return "open"
        except socket.gaierror:
            return "unknown host"
        except OSError:
            return "refused"

    executor = ThreadPoolExecutor(max_workers=1)
    future = executor.submit(attempt)
    done, _ = wait([future], timeout=GATEWAY_TIMEOUT + 0.5)
    executor.shutdown(wait=False, cancel_futures=True)
    return future.result() if future in done else "unknown host"


def lab_gateway():
    """The Module 6 lab's own OpenShell gateway, found by its container's name and the port the lab
    saved, so another OpenShell gateway on this machine is never taken for it. Reads one file and
    tries one connection; it never starts, stops or changes anything."""
    label = "OpenShell Lab gateway"
    try:
        lab = lab_settings()
    except Exception:
        return row(label, "unknown", f"Could not read {LAB_SETTINGS.relative_to(PROJECT_ROOT)}.", modules=[6])
    if not openshell_command(lab):
        return row(label, "idle", "Not set up yet. Open the OpenShell Lab tile once; it sets this up.", modules=[6])
    try:
        port = int((lab.STATE_DIR / "port").read_text().strip())
        if not 0 < port < 65536:
            raise ValueError(port)
    except (OSError, ValueError):
        return row(label, "idle", "Not started. Open the OpenShell Lab tile; it starts the lab's own gateway.",
                   modules=[6])
    name = lab.GATEWAY_CONTAINER
    answer = reach(name, port)
    if answer == "open":
        return row(label, "pass", f"The lab's own gateway, {name}, answers on port {port}.", modules=[6])
    if answer == "unknown host":
        return row(label, "idle", f"Not running. Open the OpenShell Lab tile; it starts {name} again.", modules=[6])
    return row(label, "fail", f"{name} is running but does not answer on port {port}. If the lab is starting, refresh "
                              "in a moment; if not, open the OpenShell Lab tile, which starts a fresh gateway.",
               modules=[6])


def check_endpoint(role, key):
    model = get_model(role)
    label = MODEL_SETTINGS[role]["label"]
    common = {"role": role, "model": model, "modules": MODEL_SETTINGS[role]["modules"]}
    if not key:
        return row(label, "missing", "Add your NVIDIA key in Secrets Manager.", **common)
    base = "https://integrate.api.nvidia.com/v1"
    try:
        if role in ("chat", "fast_chat"):
            data = request_json(base + "/chat/completions", key=key, timeout=45, data={
                "model": model, "messages": [{"role": "user", "content": "Call workshop_check with status ready."}],
                "tools": [{"type": "function", "function": {"name": "workshop_check",
                    "description": "Confirm this small workshop check.",
                    "parameters": {"type": "object", "properties": {"status": {"type": "string"}},
                                   "required": ["status"], "additionalProperties": False}}}],
                "tool_choice": {"type": "function", "function": {"name": "workshop_check"}},
                "chat_template_kwargs": {"enable_thinking": False},
                "max_tokens": 1024, "temperature": 0,
            })
            calls = data["choices"][0]["message"].get("tool_calls", [])
            valid = any(call["function"]["name"] == "workshop_check"
                        and json.loads(call["function"]["arguments"]).get("status") == "ready" for call in calls)
            detail = "Returned a valid tool call."
        elif role == "judge":
            data = request_json(base + "/chat/completions", key=key, timeout=45, data={
                "model": model, "messages": [{"role": "user", "content": 'Return JSON with "score": 5 and "explanation": "ready".'}],
                "response_format": {"type": "json_object"},
                "chat_template_kwargs": {"enable_thinking": False},
                "max_tokens": 1024, "temperature": 0,
            })
            result = json.loads(data["choices"][0]["message"]["content"])
            explanation = result.get("explanation")
            valid = result.get("score") == 5 and isinstance(explanation, str) and bool(explanation.strip())
            detail = "Returned a structured rubric score."
        elif role == "embedding":
            from langchain_nvidia_ai_endpoints import NVIDIAEmbeddings
            # Use the SDK's route for the model, as the RAG exercises do.
            url = NVIDIAEmbeddings(model=model, api_key=key)._client.infer_url
            data = request_json(url, key=key, timeout=30, data={
                "model": model, "input": ["Workshop health check"], "input_type": "query", "truncate": "END"})
            vector = data["data"][0]["embedding"]
            valid = bool(vector) and all(isinstance(v, (int, float)) and math.isfinite(v) for v in vector)
            detail = "Returned an embedding."
        else:
            from langchain_nvidia_ai_endpoints import NVIDIARerank
            # Use the SDK's model-specific route, as the RAG exercises do.
            url = NVIDIARerank(model=model, api_key=key)._client.infer_url
            data = request_json(url, key=key, timeout=30, data={
                "model": model, "query": {"text": "Where is the workshop?"},
                "passages": [{"text": "The workshop runs in JupyterLab."}, {"text": "Bananas are yellow."}]})
            rankings = data["rankings"]
            valid = len(rankings) == 2 and {r["index"] for r in rankings} == {0, 1}
            valid = valid and all(isinstance(r["logit"], (int, float)) and math.isfinite(r["logit"]) for r in rankings)
            detail = "Ranked two short passages."
        return row(label, "pass" if valid else "fail", detail if valid else "The response did not pass the capability check. Try again.", **common)
    except urllib.error.HTTPError as exc:
        messages = {401: "The key was rejected. Update it in Secrets Manager.",
                    403: "This key does not have access to the endpoint.",
                    404: "This model endpoint was not found. Check the shared model setting.",
                    410: "This endpoint has retired. Update the shared model setting.",
                    429: "The service is busy or rate limited. Try again shortly."}
        return row(label, "fail", messages.get(exc.code, f"The service returned HTTP {exc.code}. Try again shortly."), **common)
    except (OSError, TimeoutError):
        return row(label, "fail", "The request timed out or could not connect. Check the network and retry.", **common)
    except (ValueError, KeyError, IndexError, TypeError, AttributeError):
        return row(label, "fail", "The service returned an unexpected response. Try again.", **common)
    except Exception:
        # The SDK can wrap provider failures in a plain Exception with its payload.
        return row(label, "fail", "The model check could not finish. Check the environment and retry.", **common)


def check_search(key):
    if not key:
        return row("Web search", "missing", "Add your Tavily key for the web search exercises.")
    try:
        data = request_json("https://api.tavily.com/search", timeout=20, data={
            "api_key": key, "query": "NVIDIA AI agents", "max_results": 1, "search_depth": "basic"})
        if not isinstance(data.get("results"), list) or not data["results"]:
            raise ValueError("No results")
        return row("Web search", "pass", "Returned a search result.")
    except (OSError, ValueError, TypeError, AttributeError):
        return row("Web search", "fail", "Search did not complete. Check the Tavily key and retry.")


class HealthState:
    def __init__(self):
        self.lock = threading.Lock()
        self.last_checked = None
        self.endpoints = []
        self.search = row("Web search", "unknown", "Run endpoint checks to test search.")
        self.key_fingerprint = None

    def snapshot(self):
        keys = credentials()
        fingerprint = tuple(keys.values()) + tuple(get_model(role) for role in MODEL_SETTINGS)
        # Clear results if keys or configured models changed. Never send keys to the browser.
        if self.key_fingerprint != fingerprint:
            endpoints = []
            checked = None
            search = row("Web search", "unknown", "Run endpoint checks to test search.")
        else:
            endpoints, checked, search = self.endpoints, self.last_checked, self.search
        if not endpoints:
            endpoints = [row(cfg["label"], "unknown" if keys["NVIDIA_API_KEY"] else "missing",
                             "Run endpoint checks." if keys["NVIDIA_API_KEY"] else "Add your NVIDIA key in Secrets Manager.",
                             model=get_model(role), role=role, modules=cfg["modules"]) for role, cfg in MODEL_SETTINGS.items()]
        environment = environment_checks()
        lab_needs = [check["lab_needs"] for check in environment if check.get("lab_needs")]
        key_rows = [row(label, "pass" if keys[key] else "missing" if required else "idle",
                        "Saved. Endpoint checks confirm it works." if keys[key] else detail)
                    for key, label, required, detail in [
                        ("NVIDIA_API_KEY", "NVIDIA", True, "Required for hosted models."),
                        ("TAVILY_API_KEY", "Tavily", True, "Needed for web search exercises."),
                        ("LANGSMITH_API_KEY", "LangSmith", False, "Optional tracing. The workshop works without it.")]]
        services = [
            local_service("RAG agent", 2024, "/ok", lambda r: r.get("ok") is True, [2, 3]),
            local_service("Training reward server", 8001, "/health", lambda r: r.get("status") in ("healthy", "ok"), [4]),
            local_service("Deep Agents backend", 8000, "/api/health", lambda r: r.get("status") == "ok", [5]),
            lab_gateway(),
        ]
        module_rows = []
        for number, (label, tile, roles, needs_search) in enumerate(MODULES, 1):
            relevant = [check for check in endpoints if check["role"] in roles]
            if any(c["status"] == "fail" for c in environment[:2]) or any(c["status"] in ("fail", "missing") for c in relevant):
                status, detail = "fail", "Resolve the setup or endpoint checks below."
            elif needs_search and (not keys["TAVILY_API_KEY"] or search["status"] == "fail"):
                status, detail = "fail", "Check web search before its exercises."
            elif any(c["status"] == "unknown" for c in relevant) or (needs_search and search["status"] == "unknown"):
                status, detail = "unknown", "Run endpoint checks before you start."
            else:
                status, detail = "pass", "Shared checks passed. Follow the lesson’s local setup steps."
            if number == 4:
                detail += f" Training also needs about {TRAINING_GPU_GB} GB of free GPU memory and {TRAINING_DISK_GB} GB of disk."
            # Docker or the kernel below the lab's floor: red only on a machine the lab cannot run on,
            # never because the lab has not been opened.
            if number == 6 and lab_needs:
                status = "fail"
                detail += f" The OpenShell Lab also needs {' and '.join(lab_needs)}; see Environment below."
            module_rows.append(row(label, status, detail, number=number, tile=tile))
        return {"environment": environment, "keys": key_rows, "endpoints": endpoints,
                "search": search, "services": services, "modules": module_rows, "checked_at": checked}

    def check(self):
        if not self.lock.acquire(blocking=False):
            return False
        try:
            keys = credentials()
            groups = {}
            for role in MODEL_SETTINGS:
                groups.setdefault(get_model(role), []).append(role)

            def check_model(roles):
                results = []
                for role in roles:
                    # Chat and judge may share an endpoint. Avoid a burst at it.
                    if results:
                        time.sleep(2)
                    results.append(check_endpoint(role, keys["NVIDIA_API_KEY"]))
                return results

            with ThreadPoolExecutor(max_workers=3) as executor:
                futures = [executor.submit(check_model, roles) for roles in groups.values()]
                search = executor.submit(check_search, keys["TAVILY_API_KEY"])
                results = {item["role"]: item for future in futures for item in future.result()}
                self.endpoints = [results[role] for role in MODEL_SETTINGS]
                self.search = search.result()
            self.last_checked = datetime.now(timezone.utc).isoformat()
            self.key_fingerprint = tuple(keys.values()) + tuple(get_model(role) for role in MODEL_SETTINGS)
            return True
        finally:
            self.lock.release()


class Handler(BaseHTTPRequestHandler):
    state = HealthState()

    def log_message(self, *_):
        pass

    def send(self, status, body, content_type="application/json"):
        body = body.encode() if isinstance(body, str) else body
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        path = self.path.split("?", 1)[0]
        if path == "/api/health":
            self.send(200, json.dumps(self.state.snapshot()))
            return
        files = {"/": (STATIC / "index.html", "text/html; charset=utf-8"),
                 "/health.css": (STATIC / "health.css", "text/css"),
                 "/health.js": (STATIC / "health.js", "text/javascript"),
                 "/theme.css": (THEME / "css/devx-theme.css", "text/css"),
                 "/jupyter-link.js": (THEME / "js/jupyter-link.js", "text/javascript"),
                 "/fonts/NVIDIASans_Rg.ttf": (THEME / "css/fonts/NVIDIASans_Rg.ttf", "font/ttf"),
                 "/fonts/JetBrainsMono-Regular.woff2": (THEME / "css/fonts/JetBrainsMono-Regular.woff2", "font/woff2"),
                 "/fonts/JetBrainsMono-Bold.woff2": (THEME / "css/fonts/JetBrainsMono-Bold.woff2", "font/woff2")}
        if path not in files:
            self.send(404, '{"error":"Not found"}')
            return
        file, mime = files[path]
        self.send(200, file.read_bytes(), mime)

    def do_POST(self):
        # Same-origin custom header prevents cross-site forms from spending API calls.
        if self.path != "/api/check" or self.headers.get("X-Workshop-Check") != "1":
            self.send(403, '{"error":"Open Workshop Health to run checks."}')
            return
        if not self.state.check():
            self.send(409, '{"error":"Checks are already running."}')
            return
        self.send(200, json.dumps(self.state.snapshot()))


def main():
    parser = argparse.ArgumentParser(description="Workshop Health dashboard")
    parser.add_argument("--port", type=int, default=8099)
    args = parser.parse_args()
    ThreadingHTTPServer(("127.0.0.1", args.port), Handler).serve_forever()


if __name__ == "__main__":
    main()
