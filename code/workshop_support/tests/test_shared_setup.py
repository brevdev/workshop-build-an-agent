import json
import os
from pathlib import Path
import socket
import subprocess
import sys
import tempfile
import threading
import time
from types import SimpleNamespace
import unittest
from unittest.mock import call, patch
import urllib.error
from urllib.parse import urlparse
import warnings

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from dotenv import dotenv_values
from workshop_support import get_model, health, load_secrets
from workshop_support.secrets import save_secrets
from workshop_support.health import (check_endpoint, environment_checks, HealthState, local_service, MODEL_SETTINGS,
                                     MODULES, NETWORK_HOSTS)

LAB_SETTINGS = health.PROJECT_ROOT / "code/6-agent-safety/lab/settings.py"


def shared_model_settings():
    """Ignore local WORKSHOP_<ROLE>_MODEL overrides so a test checks models.json itself."""
    return patch.dict(os.environ, {k: v for k, v in os.environ.items() if not k.startswith("WORKSHOP_")}, clear=True)


class SharedSetupTests(unittest.TestCase):
    def test_saved_keys_override_stale_parent_environment(self):
        with tempfile.TemporaryDirectory() as folder, patch.dict(os.environ, {}, clear=True):
            path = Path(folder) / "secrets.env"
            for saved in ("updated-key", ""):
                path.write_text(f"NVIDIA_API_KEY='{saved}'\n")
                os.environ["NVIDIA_API_KEY"] = "stale-parent-key"
                load_secrets(folder)
                self.assertEqual(os.environ["NVIDIA_API_KEY"], saved)
            path.write_text("# No saved key\n")
            os.environ["NVIDIA_API_KEY"] = "exported-key"
            load_secrets(folder)
            self.assertEqual(os.environ["NVIDIA_API_KEY"], "exported-key")

    def test_edit_and_clear_keys_preserves_unmanaged_settings(self):
        with tempfile.TemporaryDirectory() as folder, patch.dict(os.environ, {}, clear=True):
            path = Path(folder) / "secrets.env"
            path.write_text("# Keep this comment\nCUSTOM_MODEL='unchanged'\nNVIDIA_API_KEY='old'\nTAVILY_API_KEY='search'\n")
            save_secrets({"NVIDIA_API_KEY": "new'quoted-key"}, path)
            values = dotenv_values(path)
            self.assertEqual(values["CUSTOM_MODEL"], "unchanged")
            self.assertEqual(values["TAVILY_API_KEY"], "search")
            self.assertEqual(values["NGC_API_KEY"], "new'quoted-key")
            self.assertIn("# Keep this comment", path.read_text())
            self.assertEqual(path.stat().st_mode & 0o777, 0o600)
            save_secrets({"NVIDIA_API_KEY": "", "TAVILY_API_KEY": ""}, path)
            self.assertEqual(dotenv_values(path)["NVIDIA_API_KEY"], "")
            self.assertNotIn("NVIDIA_API_KEY", os.environ)
            self.assertNotIn("NGC_API_KEY", os.environ)
            self.assertEqual(dotenv_values(path)["CUSTOM_MODEL"], "unchanged")

    def test_missing_key_does_not_call_provider(self):
        with patch("workshop_support.health.request_json") as request:
            result = check_endpoint("chat", "")
        request.assert_not_called()
        self.assertEqual(result["status"], "missing")

    def test_old_sdk_is_flagged_before_model_checks(self):
        with patch("workshop_support.health.metadata.version", return_value="1.2.1"), \
             patch("workshop_support.health.subprocess.run", side_effect=OSError):
            packages = environment_checks()[1]
        self.assertEqual(packages["status"], "fail")
        self.assertIn("langchain-nvidia-ai-endpoints 1.2.1", packages["detail"])
        self.assertIn("1.4.3", packages["detail"])

    def test_http_success_without_capability_is_not_pass(self):
        with patch("workshop_support.health.request_json", return_value={"choices": [{"message": {"content": "Hello"}}]}):
            self.assertEqual(check_endpoint("chat", "private-test-key")["status"], "fail")
        with patch("workshop_support.health.request_json", return_value={"data": [{"embedding": []}]}):
            self.assertEqual(check_endpoint("embedding", "private-test-key")["status"], "fail")
        with patch("workshop_support.health.request_json", return_value={"choices": [{"message": {"content": "Score: 5"}}]}):
            self.assertEqual(check_endpoint("judge", "private-test-key")["status"], "fail")
        with patch("workshop_support.health.request_json", return_value={"choices": [{"message": {"content": '{"score": 5, "explanation": " "}'}}]}):
            self.assertEqual(check_endpoint("judge", "private-test-key")["status"], "fail")

    def test_provider_error_does_not_expose_credentials_or_payload(self):
        error = urllib.error.HTTPError("https://provider.invalid", 410, "PRIVATE-PAYLOAD", {}, None)
        with patch("workshop_support.health.request_json", side_effect=error):
            result = check_endpoint("chat", "private-test-key")
        self.assertEqual(result["status"], "fail")
        self.assertIn("retired", result["detail"])
        self.assertNotIn("private-test-key", json.dumps(result))
        self.assertNotIn("PRIVATE-PAYLOAD", json.dumps(result))

    def test_service_not_started_is_not_failed(self):
        with patch("workshop_support.health.request_json", side_effect=OSError()), \
             patch("workshop_support.health.shutil.which", return_value=None), \
             patch("workshop_support.health.environment_checks", return_value=[]), \
             patch("workshop_support.health.credentials", return_value={"NVIDIA_API_KEY": "fake", "TAVILY_API_KEY": "fake", "LANGSMITH_API_KEY": ""}):
            snapshot = HealthState().snapshot()
        self.assertTrue(all(service["status"] == "idle" for service in snapshot["services"]))
        self.assertTrue(all(endpoint["status"] == "unknown" for endpoint in snapshot["endpoints"]))
        self.assertNotIn('"fake"', json.dumps(snapshot))

    def test_sdk_provider_failure_stays_a_private_endpoint_failure(self):
        with patch("langchain_nvidia_ai_endpoints.NVIDIARerank", side_effect=Exception("[503] PRIVATE-PAYLOAD key=private-test-key")):
            result = check_endpoint("reranking", "private-test-key")
        self.assertEqual(result["status"], "fail")
        self.assertNotIn("PRIVATE-PAYLOAD", json.dumps(result))
        self.assertNotIn("private-test-key", json.dumps(result))

    def test_retrieval_clients_reach_the_configured_routes_quietly(self):
        # Hosted retrieval models can be newer than the installed SDK, which then sends an
        # unlisted reranker to the generic /v1/ranking path (HTTP 404) and warns on both.
        from langchain_nvidia_ai_endpoints import NVIDIAEmbeddings, NVIDIARerank
        with shared_model_settings(), warnings.catch_warnings(record=True) as caught:
            warnings.simplefilter("always")
            for role, client in (("embedding", NVIDIAEmbeddings), ("reranking", NVIDIARerank)):
                endpoint = MODEL_SETTINGS[role]["endpoint"]
                for _ in range(2):  # A re-run notebook cell asks again.
                    url = client(model=get_model(role), api_key="private-test-key")._client.infer_url
                self.assertEqual(url, endpoint)
        noisy = [str(w.message) for w in caught if "unknown" in str(w.message) or "registered" in str(w.message)]
        self.assertEqual(noisy, [])

    def test_overridden_retrieval_model_keeps_the_sdk_routing(self):
        with patch("langchain_nvidia_ai_endpoints.register_model") as register, \
             patch.dict(os.environ, {"WORKSHOP_RERANKING_MODEL": "nvidia/another-reranker"}):
            self.assertEqual(get_model("reranking"), "nvidia/another-reranker")
        register.assert_not_called()

    def test_health_checks_retrieval_on_the_routes_the_exercises_use(self):
        urls = []

        def provider(url, **_):
            urls.append(url)
            if url.endswith("/reranking"):
                return {"rankings": [{"index": 0, "logit": 2.0}, {"index": 1, "logit": -2.0}]}
            return {"data": [{"embedding": [0.1, -0.2]}]}

        with shared_model_settings(), patch("workshop_support.health.request_json", side_effect=provider):
            for role in ("embedding", "reranking"):
                self.assertEqual(check_endpoint(role, "private-test-key")["status"], "pass")
        self.assertEqual(urls, [MODEL_SETTINGS[role]["endpoint"] for role in ("embedding", "reranking")])

    def test_broken_sdk_registration_keeps_model_lookup_and_health_working(self):
        # Every Workshop Health row needs get_model(); an SDK fault must stay a model-check failure.
        with shared_model_settings(), patch("workshop_support._routed", set()), \
             patch("langchain_nvidia_ai_endpoints.register_model", side_effect=AttributeError("broken SDK")), \
             patch("workshop_support.health.request_json", side_effect=OSError()), \
             patch("workshop_support.health.shutil.which", return_value=None), \
             patch("workshop_support.health.environment_checks", return_value=[]), \
             patch("workshop_support.health.credentials", return_value={"NVIDIA_API_KEY": "fake", "TAVILY_API_KEY": "", "LANGSMITH_API_KEY": ""}), \
             warnings.catch_warnings(record=True) as caught:
            warnings.simplefilter("always")
            self.assertEqual(get_model("reranking"), MODEL_SETTINGS["reranking"]["id"])
            snapshot = HealthState().snapshot()
        self.assertEqual(len(snapshot["endpoints"]), len(MODEL_SETTINGS))
        self.assertTrue(any("Could not register" in str(w.message) for w in caught))

    def test_configured_route_replaces_an_sdk_listing_quietly(self):
        # A newer SDK may list the reranker itself; models.json stays authoritative, without warnings.
        from langchain_nvidia_ai_endpoints import Model, NVIDIARerank, register_model
        configured = MODEL_SETTINGS["reranking"]
        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            register_model(Model(id=configured["id"], model_type="ranking", client="NVIDIARerank",
                                 endpoint="https://ai.api.nvidia.com/v1/retrieval/listed-by-sdk/reranking"))
        with shared_model_settings(), patch("workshop_support._routed", set()), \
             warnings.catch_warnings(record=True) as caught:
            warnings.simplefilter("always")
            url = NVIDIARerank(model=get_model("reranking"), api_key="private-test-key")._client.infer_url
        self.assertEqual(url, configured["endpoint"])
        self.assertEqual([str(w.message) for w in caught if "registered" in str(w.message)], [])

    def test_per_model_routes_name_their_model(self):
        # A model swap that edits only "id" would otherwise keep calling the old model's route.
        for settings in MODEL_SETTINGS.values():
            if "/v1/retrieval/" in settings.get("endpoint", ""):
                self.assertIn(f"/v1/retrieval/{settings['id']}/", settings["endpoint"])

    def test_wrong_service_response_is_not_reported_as_stopped(self):
        with patch("workshop_support.health.request_json", return_value=[]):
            result = local_service("RAG", 2024, "/ok", lambda value: value.get("ok") is True, [2])
        self.assertEqual(result["status"], "fail")

    def test_roles_sharing_a_model_do_not_send_concurrent_requests(self):
        active, overlap = set(), []
        lock = threading.Lock()

        def endpoint(role, key):
            model = get_model(role)
            with lock:
                if model in active:
                    overlap.append(model)
                active.add(model)
            time.sleep(0.03)
            with lock:
                active.discard(model)
            return {"role": role, "status": "pass"}

        with patch("workshop_support.health.credentials", return_value={"NVIDIA_API_KEY": "fake", "TAVILY_API_KEY": "", "LANGSMITH_API_KEY": ""}), \
             patch("workshop_support.health.check_endpoint", side_effect=endpoint), \
             patch("workshop_support.health.check_search", return_value={"status": "missing"}):
            state = HealthState()
            self.assertTrue(state.check())
        self.assertEqual(overlap, [])
        self.assertEqual({r["role"] for r in state.endpoints}, {"chat", "fast_chat", "judge", "embedding", "reranking"})


def lab_like(state_dir, **changed):
    """The OpenShell Lab's settings as Health reads them, with the lab's state folder (its own
    openshell command, the gateway's saved port) in a test's folder instead of this machine's."""
    lab = health.lab_settings()
    values = {name: getattr(lab, name) for name in ("OPENSHELL_VERSION", "GATEWAY_CONTAINER", "MIN_DOCKER", "MIN_KERNEL")}
    return SimpleNamespace(**{**values, **changed}, STATE_DIR=Path(state_dir))


def commands(openshell=None, docker="29.2.1"):
    """A stand-in for subprocess.run: `openshell --version` and `docker version` report the given
    versions (None: that command is not there), and nothing else (nvidia-smi) is installed."""
    def run(argv, **_):
        if openshell is not None and list(argv[1:]) == ["--version"]:
            return subprocess.CompletedProcess(argv, 0, f"openshell {openshell}\n", "")
        if docker is not None and list(argv[:2]) == ["docker", "version"]:
            return subprocess.CompletedProcess(argv, 0, f"{docker}\n", "")
        raise FileNotFoundError(argv[0])
    return run


def docker_only_through(socket_path, out):
    """A stand-in for subprocess.run on a machine whose Docker answers only on `socket_path`, as in
    the Workbench container: without DOCKER_HOST the docker command tries /var/run/docker.sock and
    fails. A docker command that reaches it prints `out`."""
    def run(argv, **kwargs):
        if argv[0] == "docker" and (kwargs.get("env") or os.environ).get("DOCKER_HOST") == f"unix://{socket_path}":
            return subprocess.CompletedProcess(argv, 0, out, "")
        if kwargs.get("check"):
            raise subprocess.CalledProcessError(1, argv, "", "failed to connect to the docker API")
        return subprocess.CompletedProcess(argv, 1, "", "failed to connect to the docker API")
    return run


def without_docker_host():
    return patch.dict(os.environ, {k: v for k, v in os.environ.items() if k != "DOCKER_HOST"}, clear=True)


def by_label(rows):
    return {check["label"]: check for check in rows}


class OpenShellLabHealthTests(unittest.TestCase):
    """Module 6's rows answer from a version, a file or one connection, and are idle, not red,
    until the learner opens the OpenShell Lab. Every probe is faked: this machine's own lab,
    Docker and kernel never decide a result."""

    def environment(self, folder, *, openshell=None, docker="29.2.1", kernel="6.17.0-1014-nvidia",
                    landlock_off=False, **changed):
        with patch("workshop_support.health.lab_settings", return_value=lab_like(folder, **changed)), \
             patch("workshop_support.health.shutil.which",
                   return_value=None if openshell is None else "/opt/test/openshell") as which, \
             patch("workshop_support.health.subprocess.run", side_effect=commands(openshell, docker)), \
             patch("workshop_support.health.os.uname", return_value=SimpleNamespace(release=kernel)), \
             patch("workshop_support.health.landlock_off", return_value=landlock_off), \
             patch("workshop_support.health.network_check", return_value=health.row("Network", "pass", "")), \
             patch("workshop_support.health.local_nim", return_value=health.row("Local NIM (optional)", "idle", "")):
            return environment_checks(), which

    def gateway(self, folder, *, installed=True, port=None, connection=None):
        if port is not None:
            (Path(folder) / "port").write_text(f"{port}\n")
        with patch("workshop_support.health.lab_settings", return_value=lab_like(folder)), \
             patch("workshop_support.health.shutil.which", return_value="/opt/test/openshell" if installed else None), \
             patch("workshop_support.health.socket.create_connection", side_effect=connection) as connect:
            return health.lab_gateway(), connect

    def test_module_6_needs_web_search_and_only_the_chat_model(self):
        self.assertEqual([role for role, settings in MODEL_SETTINGS.items() if 6 in settings["modules"]], ["chat"])
        self.assertEqual(MODULES[5][:3], ("Agent Safety", "6. Agent Safety", ["chat"]))
        with patch("workshop_support.health.environment_checks", return_value=[]), \
             patch("workshop_support.health.request_json", side_effect=OSError()), \
             patch("workshop_support.health.shutil.which", return_value=None), \
             patch("workshop_support.health.credentials",
                   return_value={"NVIDIA_API_KEY": "fake", "TAVILY_API_KEY": "", "LANGSMITH_API_KEY": ""}):
            module = HealthState().snapshot()["modules"][5]
        self.assertEqual((module["number"], module["status"]), (6, "fail"))
        self.assertIn("web search", module["detail"])

    def test_module_6_secrets_page_shows_both_keys_required_and_why_tavily_is(self):
        # The lesson opens this page in Voila, which shows the widgets and hides the code, so the
        # test builds the page's own widgets and reads what a learner sees.
        notebook = json.loads((health.PROJECT_ROOT / "code/secrets_management/secrets_management_6.ipynb")
                              .read_text(encoding="utf-8"))
        cell = next(source for source in ("".join(cell["source"]) for cell in notebook["cells"])
                    if "API_KEYS = {" in source)
        page = {}
        exec(compile(cell, "secrets_management_6.ipynb", "exec"), page)
        nvidia, tavily = (page["api_key_widgets"][key] for key in ("NVIDIA_API_KEY", "TAVILY_API_KEY"))
        self.assertEqual(nvidia.description, "🎯 NVIDIA API Key (Required):")
        # The label is clipped at 200 px and is full already; the reason is in the empty field.
        self.assertEqual(tavily.description, "🔍 Tavily API Key (Required):")
        self.assertEqual(tavily.placeholder, "The agent's web search needs it")

    def test_lab_settings_come_from_the_lab_s_own_file(self):
        lab = health.lab_settings()
        self.assertEqual(Path(lab.__file__), LAB_SETTINGS)
        self.assertRegex(lab.OPENSHELL_VERSION, r"^\d+\.\d+\.\d+$")
        # Read as a file, not imported: checked in a fresh interpreter, where nothing else could
        # have imported the lab, that neither its package (or a submodule) nor its folder appears.
        probe = ("import json, sys\n"
                 f"sys.path.insert(0, {str(health.PROJECT_ROOT / 'code')!r})\n"
                 "from workshop_support import health\n"
                 "before = list(sys.path)\n"
                 "health.lab_settings()\n"
                 "print(json.dumps({'path changed': sys.path != before,\n"
                 "                  'lab modules': sorted(m for m in sys.modules if m.split('.')[0] == 'lab'),\n"
                 "                  'lab folder on path': [p for p in sys.path if '6-agent-safety' in p]}))\n")
        with tempfile.TemporaryDirectory() as folder:
            ran = subprocess.run([sys.executable, "-c", probe], capture_output=True, text=True, timeout=120, cwd=folder)
        self.assertEqual(ran.returncode, 0, ran.stderr)
        self.assertEqual(json.loads(ran.stdout), {"path changed": False, "lab modules": [], "lab folder on path": []})

    def test_new_rows_come_after_docker_so_the_first_two_keep_their_place(self):
        # health.js and the module cards read environment[:2]; nothing is inserted above Docker.
        with tempfile.TemporaryDirectory() as folder:
            rows, _ = self.environment(folder)
        self.assertEqual([check["label"] for check in rows],
                         ["Python", "Workshop packages", "Memory", "GPU", "Disk", "Docker", "OpenShell CLI",
                          "Linux kernel", "Network", "Local NIM (optional)"])

    def test_openshell_cli_must_report_the_lab_s_pinned_version(self):
        pin = health.lab_settings().OPENSHELL_VERSION
        with tempfile.TemporaryDirectory() as folder:
            right, which = self.environment(folder, openshell=pin)
            wrong, _ = self.environment(folder, openshell="0.0.9")
            missing, _ = self.environment(folder, openshell=None)
            moved, _ = self.environment(folder, openshell="9.9.9", OPENSHELL_VERSION="9.9.9")
            # Where lab/runtime.py looks: the lab's own copy first, then the PATH (lab/shell.py base_env).
            self.assertEqual(which.call_args, call("openshell", path=os.pathsep.join(
                [str(Path(folder) / "bin"), os.environ.get("PATH", "")])))
        right, wrong, missing = (by_label(rows)["OpenShell CLI"] for rows in (right, wrong, missing))
        self.assertEqual(right["status"], "pass")
        self.assertIn(pin, right["detail"])
        self.assertEqual(wrong["status"], "fail")
        for text in ("0.0.9", pin, "OpenShell Lab tile"):
            self.assertIn(text, wrong["detail"])
        self.assertEqual(missing["status"], "idle")
        self.assertIn("OpenShell Lab tile", missing["detail"])
        # The pin is the lab's own, not a copy kept in health.py.
        self.assertEqual(by_label(moved)["OpenShell CLI"]["status"], "pass")

    def test_docker_row_holds_the_engine_to_the_lab_s_floor(self):
        with tempfile.TemporaryDirectory() as folder:
            new, old, gone, raised, odd = (by_label(self.environment(folder, docker=version, **changed)[0])["Docker"]
                                           for version, changed in (("29.2.1", {}), ("27.5.1", {}), (None, {}),
                                                                    ("29.2.1", {"MIN_DOCKER": (30, 0)}),
                                                                    ("not-a-version", {})))
        self.assertEqual(new["status"], "pass")
        for text in ("29.2.1", "Module 5", "Module 6"):
            self.assertIn(text, new["detail"])
        self.assertEqual(old["status"], "fail")
        for text in ("27.5.1", "28 or newer", "update Docker"):
            self.assertIn(text, old["detail"])
        self.assertEqual(gone["status"], "idle")
        self.assertEqual(raised["status"], "fail")
        self.assertEqual(odd["status"], "unknown")

    def test_docker_is_reached_through_the_workbench_socket_when_docker_host_is_unset(self):
        # A launcher tile's server may lack the DOCKER_HOST a JupyterLab terminal sets.
        with tempfile.TemporaryDirectory() as folder:
            sock = Path(folder) / "docker.sock"
            sock.touch()
            with without_docker_host(), patch("workshop_support.health.DOCKER_SOCKET", sock), \
                 patch("workshop_support.health.subprocess.run", side_effect=docker_only_through(sock, "29.2.1\n")):
                docker = health.docker_check(lab_like(folder))
                fallback = health.docker_env()["DOCKER_HOST"]
            with patch.dict(os.environ, {"DOCKER_HOST": "tcp://elsewhere:2375"}), \
                 patch("workshop_support.health.DOCKER_SOCKET", sock):
                chosen = health.docker_env()["DOCKER_HOST"]
            with without_docker_host(), patch("workshop_support.health.DOCKER_SOCKET", Path(folder) / "absent.sock"):
                absent = health.docker_env()
        self.assertEqual(docker["status"], "pass")
        self.assertEqual(fallback, f"unix://{sock}")
        self.assertEqual(chosen, "tcp://elsewhere:2375")     # a DOCKER_HOST that is set is kept
        self.assertNotIn("DOCKER_HOST", absent)               # no socket there: nothing is guessed

    def test_local_nim_sees_its_container_through_the_same_docker_socket(self):
        with tempfile.TemporaryDirectory() as folder:
            sock = Path(folder) / "docker.sock"
            sock.touch()
            with without_docker_host(), patch("workshop_support.health.DOCKER_SOCKET", sock), \
                 patch("workshop_support.health.subprocess.run", side_effect=docker_only_through(sock, "Up 3 minutes\n")):
                nim = health.local_nim()
        self.assertEqual(nim["status"], "pass")
        self.assertIn("Up 3 minutes", nim["detail"])

    def test_kernel_row_holds_linux_to_the_lab_s_floor(self):
        with tempfile.TemporaryDirectory() as folder:
            old, new, no_landlock, raised, odd = (
                by_label(self.environment(folder, kernel=release, landlock_off=off, **changed)[0])["Linux kernel"]
                for release, off, changed in (("6.1.0-18-amd64", False, {}), ("6.17.0-1014-nvidia", False, {}),
                                              ("6.8.0-31-generic", True, {}),
                                              ("6.17.0-1014-nvidia", False, {"MIN_KERNEL": (6, 18)}),
                                              ("custom-kernel", False, {})))
        self.assertEqual(old["status"], "fail")
        for text in ("6.1.0-18-amd64", "6.2 or newer"):
            self.assertIn(text, old["detail"])
        self.assertEqual(new["status"], "pass")
        self.assertEqual(no_landlock["status"], "fail")
        self.assertIn("Landlock", no_landlock["detail"])
        # The floor is the lab's own, not a copy kept in health.py.
        self.assertEqual(raised["status"], "fail")
        self.assertIn("6.18 or newer", raised["detail"])
        self.assertEqual(odd["status"], "unknown")

    def test_landlock_is_read_from_the_kernel_s_list_of_security_modules(self):
        with tempfile.TemporaryDirectory() as folder:
            lsm = Path(folder) / "lsm"
            with patch("workshop_support.health.LSM_LIST", lsm):
                unreadable = health.landlock_off()       # most containers cannot read the list
                lsm.write_text("lockdown,capability,yama,apparmor,landlock\n")
                listed = health.landlock_off()
                lsm.write_text("lockdown,capability,yama,apparmor\n")
                missing = health.landlock_off()
        self.assertEqual((unreadable, listed, missing), (False, False, True))

    def test_module_6_card_shows_a_machine_the_lab_cannot_run_on(self):
        def page(folder, docker="29.2.1", kernel="6.17.0-1014-nvidia"):
            # Keys saved, endpoint checks not run yet, the lab never opened.
            with patch("workshop_support.health.lab_settings", return_value=lab_like(folder)), \
                 patch("workshop_support.health.shutil.which", return_value=None), \
                 patch("workshop_support.health.subprocess.run", side_effect=commands(openshell=None, docker=docker)), \
                 patch("workshop_support.health.os.uname", return_value=SimpleNamespace(release=kernel)), \
                 patch("workshop_support.health.landlock_off", return_value=False), \
                 patch("workshop_support.health.network_check", return_value=health.row("Network", "pass", "")), \
                 patch("workshop_support.health.local_nim", return_value=health.row("Local NIM (optional)", "idle", "")), \
                 patch("workshop_support.health.request_json", side_effect=OSError()), \
                 patch("workshop_support.health.credentials",
                       return_value={"NVIDIA_API_KEY": "fake", "TAVILY_API_KEY": "fake", "LANGSMITH_API_KEY": ""}):
                return HealthState().snapshot()["modules"]

        with tempfile.TemporaryDirectory() as folder:
            healthy = page(folder)
            old_docker, old_kernel = page(folder, docker="27.5.1"), page(folder, kernel="5.15.0-91-generic")
        # Not opened, nothing wrong: the card is as before, never red.
        self.assertEqual((healthy[5]["status"], healthy[5]["detail"]), ("unknown", "Run endpoint checks before you start."))
        for cards, needed in ((old_docker, "Docker Engine 28 or newer"), (old_kernel, "Linux 6.2 or newer")):
            self.assertEqual(cards[5]["status"], "fail")
            self.assertIn(f"The OpenShell Lab also needs {needed}", cards[5]["detail"])
            self.assertIn("Environment", cards[5]["detail"])   # where those rows are, folded by default
            # Every other module's card is exactly as on the healthy machine.
            self.assertEqual(cards[:5] + cards[6:], healthy[:5] + healthy[6:])

    def test_lab_gateway_is_the_lab_s_own_by_name_and_saved_port(self):
        with tempfile.TemporaryDirectory() as folder:
            up, connect = self.gateway(folder, port=17671)
        self.assertEqual(up["status"], "pass")
        self.assertEqual(up["modules"], [6])
        self.assertEqual(connect.call_args.args[0], (health.lab_settings().GATEWAY_CONTAINER, 17671))
        self.assertIn("17671", up["detail"])

    def test_lab_gateway_is_idle_until_the_lab_is_opened(self):
        with tempfile.TemporaryDirectory() as folder:
            not_installed, connect = self.gateway(folder, installed=False, port=17670)
        connect.assert_not_called()
        with tempfile.TemporaryDirectory() as folder:
            never_started, connect = self.gateway(folder)
        connect.assert_not_called()
        with tempfile.TemporaryDirectory() as folder:   # stopped: Docker no longer knows the name
            stopped, _ = self.gateway(folder, port=17670,
                                      connection=socket.gaierror(-3, "Temporary failure in name resolution"))
        for result in (not_installed, never_started, stopped):
            self.assertEqual(result["status"], "idle")
            self.assertIn("OpenShell Lab tile", result["detail"])

    def test_lab_gateway_with_an_unusable_saved_port_is_idle_and_tries_nothing(self):
        for saved in ("not a port", 0, 99999):
            with tempfile.TemporaryDirectory() as folder:
                result, connect = self.gateway(folder, port=saved)
            connect.assert_not_called()
            self.assertEqual(result["status"], "idle")

    def test_slow_openshell_command_is_not_reported_as_broken(self):
        def slow(argv, **kwargs):
            raise subprocess.TimeoutExpired(argv, kwargs.get("timeout"))

        with tempfile.TemporaryDirectory() as folder, \
             patch("workshop_support.health.shutil.which", return_value="/opt/test/openshell"), \
             patch("workshop_support.health.subprocess.run", side_effect=slow):
            result = health.openshell_check(lab_like(folder))
        self.assertEqual(result["status"], "unknown")

    def test_unreadable_lab_settings_leave_rows_unknown_not_a_broken_page(self):
        with patch("workshop_support.health.lab_settings", side_effect=FileNotFoundError("settings.py")):
            rows = health.lab_checks() + [health.lab_gateway()]
        self.assertEqual([check["label"] for check in rows],
                         ["Docker", "OpenShell CLI", "Linux kernel", "OpenShell Lab gateway"])
        self.assertTrue(all(check["status"] == "unknown" for check in rows))

    def test_lab_gateway_that_does_not_answer_needs_attention(self):
        with tempfile.TemporaryDirectory() as folder:
            silent, _ = self.gateway(folder, port=17670, connection=ConnectionRefusedError(111, "Connection refused"))
        self.assertEqual(silent["status"], "fail")
        self.assertIn("17670", silent["detail"])

    def test_lab_gateway_check_cannot_hang_on_a_slow_name_lookup(self):
        release = threading.Event()

        def slow_lookup(*_args, **_kwargs):
            release.wait(10)
            raise socket.gaierror(-3, "Temporary failure in name resolution")

        with tempfile.TemporaryDirectory() as folder:
            started = time.monotonic()
            try:
                result, _ = self.gateway(folder, port=17670, connection=slow_lookup)
            finally:
                release.set()
            elapsed = time.monotonic() - started
        self.assertLess(elapsed, 3)
        self.assertEqual(result["status"], "idle")

    def test_network_check_covers_the_lab_s_hosts_and_no_nemoclaw_installer(self):
        lab = health.lab_settings()
        needed = {urlparse(lab.CLI_URL).hostname, "release-assets.githubusercontent.com",  # the openshell command
                  lab.IMAGE_REGISTRY.split("/")[0],                                     # OpenShell's images
                  "integrate.api.nvidia.com", "api.tavily.com",                         # the agent's model and search
                  "api.open-meteo.com", "geocoding-api.open-meteo.com",                 # the agent's weather tool
                  "example.com"}                                                        # the door exercise
        self.assertLessEqual(needed, set(NETWORK_HOSTS))
        self.assertNotIn("openclaw.ai", NETWORK_HOSTS)
        self.assertNotIn("www.nvidia.com", NETWORK_HOSTS)
        self.assertNotRegex(" ".join(NETWORK_HOSTS.values()), r"(?i)nemoclaw|openclaw")

    def test_a_machine_that_has_not_opened_the_lab_shows_no_module_6_problem(self):
        with tempfile.TemporaryDirectory() as folder, \
             patch("workshop_support.health.lab_settings", return_value=lab_like(folder)), \
             patch("workshop_support.health.shutil.which", return_value=None), \
             patch("workshop_support.health.subprocess.run", side_effect=commands(openshell=None)), \
             patch("workshop_support.health.os.uname", return_value=SimpleNamespace(release="6.17.0-1014-nvidia")), \
             patch("workshop_support.health.landlock_off", return_value=False), \
             patch("workshop_support.health.network_check", return_value=health.row("Network", "pass", "")), \
             patch("workshop_support.health.local_nim", return_value=health.row("Local NIM (optional)", "idle", "")), \
             patch("workshop_support.health.request_json", side_effect=OSError()), \
             patch("workshop_support.health.socket.create_connection") as connect, \
             patch("workshop_support.health.credentials",
                   return_value={"NVIDIA_API_KEY": "", "TAVILY_API_KEY": "", "LANGSMITH_API_KEY": ""}):
            snapshot = HealthState().snapshot()
        rows = by_label(snapshot["environment"] + snapshot["services"])
        self.assertEqual({label: rows[label]["status"] for label in
                          ("Docker", "OpenShell CLI", "Linux kernel", "OpenShell Lab gateway")},
                         {"Docker": "pass", "OpenShell CLI": "idle", "Linux kernel": "pass",
                          "OpenShell Lab gateway": "idle"})
        connect.assert_not_called()
        self.assertNotRegex(json.dumps(snapshot), r"(?i)nemoclaw|openclaw")

    def test_reset_leaves_module_6_to_the_lab_s_own_reset(self):
        from workshop_support import reset
        for text in ("python -m lab reset", "code/6-agent-safety", "room.py"):
            self.assertIn(text, reset.__doc__)
        self.assertNotIn("Module 6 sandbox", reset.__doc__)
        # The lab reads room.py again for each piece, so restoring it needs no server stopped.
        self.assertNotIn(6, reset.SERVERS)
        self.assertNotIn(6, reset.CONTAINERS)


if __name__ == "__main__":
    unittest.main()
