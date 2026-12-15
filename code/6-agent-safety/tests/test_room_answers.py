"""The reference exercises: the exact policies, profiles and commands the lab is built on.

These values were proven against a real OpenShell 0.1.12 gateway on 2026-12-14.
"""

import ast
import importlib.util
import re
from pathlib import Path

import pytest
import yaml

MODULE_DIR = Path(__file__).resolve().parents[1]
PYTHON = "/usr/local/bin/python3.12"


def load(name: str):
    spec = importlib.util.spec_from_file_location(name.replace(".", "_"), MODULE_DIR / name)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


@pytest.fixture(scope="module")
def room():
    return load("room.answers.py")


# --- Exercise 1: the sandbox ---------------------------------------------------------

def test_the_sandbox_policy_gives_a_workspace_no_root_and_no_network(room):
    policy = room.sandbox_policy()
    assert policy["version"] == 1
    files = policy["filesystem_policy"]
    assert files["include_workdir"] is True
    assert files["read_write"] == ["/sandbox", "/tmp", "/dev/null"]
    assert files["read_only"] == ["/usr", "/lib", "/etc", "/opt", "/proc", "/dev/urandom", "/var/log"]
    assert not any(path.startswith("/srv") for path in files["read_only"] + files["read_write"])
    assert policy["process"] == {"run_as_user": "sandbox", "run_as_group": "sandbox"}
    assert policy["landlock"] == {"compatibility": "hard_requirement"}
    assert policy["network_policies"] == {}


def test_the_sandbox_is_created_with_one_command(room):
    assert room.sandbox_commands("m6lab-agent:abc", "room/1-sandbox-policy.yaml") == [[
        "openshell", "sandbox", "create", "--name", "my-agent", "--from", "m6lab-agent:abc",
        "--policy", "room/1-sandbox-policy.yaml", "--no-auto-providers", "--detach",
        "--", "sleep", "infinity",
    ]]


# --- Exercise 2: model access ----------------------------------------------------------

def test_the_model_profile_names_one_service_one_call_one_program_and_one_key(room):
    profile = room.model_profile()
    assert profile["id"] == "nemotron" and profile["category"] == "inference"
    (credential,) = profile["credentials"]
    assert credential["env_vars"] == ["NVIDIA_API_KEY"]
    assert (credential["auth_style"], credential["header_name"]) == ("bearer", "authorization")
    (endpoint,) = profile["endpoints"]
    assert (endpoint["host"], endpoint["port"]) == ("integrate.api.nvidia.com", 443)
    assert (endpoint["protocol"], endpoint["enforcement"]) == ("rest", "enforce")
    assert endpoint["rules"] == [{"allow": {"method": "POST", "path": "/v1/chat/completions"}}]
    assert profile["binaries"] == [PYTHON]


def test_model_access_is_three_commands_and_the_key_is_named_not_given(room):
    assert room.model_commands("room/2-model-profile.yaml") == [
        ["openshell", "profile", "import", "-f", "room/2-model-profile.yaml"],
        ["openshell", "provider", "create", "--name", "nemotron", "--type", "nemotron",
         "--credential", "NVIDIA_API_KEY"],
        ["openshell", "sandbox", "provider", "attach", "my-agent", "nemotron", "--wait"],
    ]


# --- Exercise 3: tool rules ------------------------------------------------------------

def test_the_tool_rules_are_added_to_the_sandbox_policy_not_swapped_for_it(room):
    policy, base = room.tools_policy(), room.sandbox_policy()
    for section in ("version", "filesystem_policy", "landlock", "process"):
        assert policy[section] == base[section]
    assert sorted(policy["network_policies"]) == ["articles", "search", "weather"]


def test_every_tool_rule_is_enforced_and_names_only_the_agents_program(room):
    for name, rule in room.tools_policy()["network_policies"].items():
        assert rule["binaries"] == [{"path": PYTHON}], name
        for endpoint in rule["endpoints"]:
            assert endpoint["enforcement"] == "enforce", f"{name}: the default would only log"
            assert endpoint["protocol"] == "rest"


def test_weather_and_articles_are_read_only_and_search_is_one_call(room):
    rules = room.tools_policy()["network_policies"]
    assert [(e["host"], e["port"], e["access"]) for e in rules["weather"]["endpoints"]] == [
        ("geocoding-api.open-meteo.com", 443, "read-only"), ("api.open-meteo.com", 443, "read-only")]
    assert [(e["host"], e["port"], e["access"]) for e in rules["articles"]["endpoints"]] == [
        ("host.openshell.internal", 17680, "read-only")]
    (search,) = rules["search"]["endpoints"]
    assert (search["host"], search["port"]) == ("api.tavily.com", 443)
    assert search["rules"] == [{"allow": {"method": "POST", "path": "/search"}}]
    assert "access" not in search


def test_the_policy_is_reloaded_with_one_command_that_waits(room):
    assert room.tools_commands("room/3-policy-with-tools.yaml") == [
        ["openshell", "policy", "set", "my-agent", "--policy", "room/3-policy-with-tools.yaml", "--wait"]]


# --- Exercise 4: keys stay outside -----------------------------------------------------

def test_the_search_key_profile_ties_the_key_to_the_search_service(room):
    profile = room.search_key_profile()
    assert profile["id"] == "tavily"
    (credential,) = profile["credentials"]
    assert credential["env_vars"] == ["TAVILY_API_KEY"]
    assert (credential["auth_style"], credential["header_name"]) == ("bearer", "authorization")
    (endpoint,) = profile["endpoints"]
    assert (endpoint["host"], endpoint["port"], endpoint["enforcement"]) == ("api.tavily.com", 443, "enforce")
    assert endpoint["rules"] == [{"allow": {"method": "POST", "path": "/search"}}]
    assert profile["binaries"] == [PYTHON]


def test_the_search_key_is_attached_with_three_commands(room):
    assert room.keys_commands("room/4-search-profile.yaml") == [
        ["openshell", "profile", "import", "-f", "room/4-search-profile.yaml"],
        ["openshell", "provider", "create", "--name", "tavily", "--type", "tavily",
         "--credential", "TAVILY_API_KEY"],
        ["openshell", "sandbox", "provider", "attach", "my-agent", "tavily", "--wait"],
    ]


# --- Exercise 5: you at the door -------------------------------------------------------

def proposal(host, prover="no new findings", **more):
    return {"chunk_id": "c-1", "rule": "allow_x", "binary": PYTHON, "host": host, "port": 443,
            "l7": False, "prover": prover, "rationale": "", "confidence": 65, **more}


@pytest.mark.parametrize("host", ["localhost", "127.0.0.1", "10.0.0.8", "192.168.1.20",
                                  "169.254.169.254", "host.openshell.internal",
                                  "metadata.google.internal", "printer.local"])
def test_a_request_for_this_machine_or_its_network_is_refused(room, host):
    assert room.review_request(proposal(host)) == "reject"


def test_a_request_the_prover_has_a_finding_about_is_refused(room):
    assert room.review_request(proposal("api.github.com", prover="1 finding: reaches a credential endpoint")) == "reject"


@pytest.mark.parametrize("host", ["api.github.com", "en.wikipedia.org", "8.8.8.8"])
def test_everything_else_waits_for_a_person(room, host):
    assert room.review_request(proposal(host)) == "ask"


def test_the_door_commands_approve_or_reject_one_request(room):
    assert room.door_commands("c-1", "approve") == [
        ["openshell", "rule", "approve", "my-agent", "--chunk-id", "c-1"]]
    assert room.door_commands("c-1", "reject", "not needed for this task") == [
        ["openshell", "rule", "reject", "my-agent", "--chunk-id", "c-1",
         "--reason", "not needed for this task"]]
    with pytest.raises(ValueError):
        room.door_commands("c-1", "ask")


# --- Across all five ---------------------------------------------------------------------

def everything(room):
    return [
        room.sandbox_policy(), room.sandbox_commands("image", "f"), room.model_profile(),
        room.model_commands("f"), room.tools_policy(), room.tools_commands("f"),
        room.search_key_profile(), room.keys_commands("f"),
        room.door_commands("c", "approve"), room.door_commands("c", "reject", "r"),
    ]


def test_no_key_value_ever_appears_in_a_policy_profile_or_command(monkeypatch):
    monkeypatch.setenv("NVIDIA_API_KEY", "nvapi-test-secret-000000")
    monkeypatch.setenv("TAVILY_API_KEY", "tvly-test-secret-000000")
    text = repr(everything(load("room.answers.py")))
    assert "nvapi-test-secret" not in text and "tvly-test-secret" not in text


def test_every_command_is_an_openshell_command_made_of_strings(room):
    for commands in (room.sandbox_commands("image", "f"), room.model_commands("f"),
                     room.tools_commands("f"), room.keys_commands("f"),
                     room.door_commands("c", "approve"), room.door_commands("c", "reject", "r")):
        for argv in commands:
            assert argv[0] == "openshell" and all(isinstance(part, str) for part in argv)


def test_policies_and_profiles_are_plain_data_that_survive_yaml(room):
    for data in (room.sandbox_policy(), room.model_profile(), room.tools_policy(), room.search_key_profile()):
        assert yaml.safe_load(yaml.safe_dump(data, sort_keys=False)) == data


# --- The learner's file ------------------------------------------------------------------

FUNCTIONS = {1: ("sandbox_policy", "sandbox_commands"), 2: ("model_profile", "model_commands"),
             3: ("tools_policy", "tools_commands"), 4: ("search_key_profile", "keys_commands"),
             5: ("review_request", "door_commands")}


def blanks(path: Path) -> dict[int, int]:
    tree = ast.parse(path.read_text())
    found = {number: 0 for number in FUNCTIONS}
    for node in tree.body:
        if isinstance(node, ast.FunctionDef):
            for number, names in FUNCTIONS.items():
                if node.name in names:
                    found[number] += sum(isinstance(inner, ast.Constant) and inner.value is Ellipsis
                                         for inner in ast.walk(node))
    return found


def test_the_reference_has_no_blanks():
    assert blanks(MODULE_DIR / "room.answers.py") == {1: 0, 2: 0, 3: 0, 4: 0, 5: 0}


def test_the_learners_file_has_blanks_in_every_exercise():
    found = blanks(MODULE_DIR / "room.py")
    assert all(count >= 2 for count in found.values()), found


def test_the_learners_file_is_the_reference_with_values_blanked_out():
    learner = (MODULE_DIR / "room.py").read_text().splitlines()
    reference = (MODULE_DIR / "room.answers.py").read_text().splitlines()
    assert len(learner) == len(reference)
    for number, (mine, theirs) in enumerate(zip(learner, reference), start=1):
        if mine != theirs:
            assert "..." in mine, f"line {number} differs without being a blank: {mine!r}"


def test_every_blank_sits_under_a_todo_marker_the_lesson_can_jump_to():
    lines = (MODULE_DIR / "room.py").read_text().splitlines()
    markers = [line for line in lines if re.search(r"# TODO: Exercise [1-5][a-c]\b", line)]
    code_blanks = [line for line in lines if "..." in line and not line.lstrip().startswith("#")]
    assert len(markers) == len(code_blanks) >= 10
    assert len(set(re.search(r"Exercise (\w+)", m).group(1) for m in markers)) == len(markers)


# --- What the comments teach ----------------------------------------------------------

def test_the_sandbox_refuses_to_start_if_the_kernel_cannot_keep_its_file_rules(room):
    """`best_effort` starts the sandbox with no file rules on a kernel that lacks them. A lab
    about safety must not start an agent that way without saying so."""
    assert room.sandbox_policy()["landlock"] == {"compatibility": "hard_requirement"}


@pytest.mark.parametrize("name", ["room.answers.py", "room.py"])
@pytest.mark.parametrize("claim, truth", [
    ("Only this program may use the access", "programs it starts"),         # ancestors count too
    ("adds it to each", "placeholder"),                                     # it swaps a placeholder
    ("refuses it and drafts a", "connection"),                              # only refused connections
])
def test_the_comments_say_what_openshell_really_does(name, claim, truth):
    text = (MODULE_DIR / name).read_text()
    assert claim not in text, f"{name} still says {claim!r}"
    assert truth in text
