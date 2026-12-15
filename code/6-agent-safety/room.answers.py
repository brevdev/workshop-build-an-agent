"""Module 6: build the room around your agent.

Your agent can read files, run commands and call services on the internet. In this file
you decide what it is *able* to do, by building a room around it with OpenShell, one
piece at a time:

    1. The sandbox        which files it may touch, which user it runs as; no network
    2. Model access       the one service it may think with
    3. Tool rules         the few services its tools may call, and how
    4. Keys stay outside  the key for web search, kept where the agent cannot read it
    5. You at the door    what happens when the agent asks for something new

Every exercise has two halves:

    a policy or a profile   plain Python data. The lab writes it to a YAML file in room/,
                            exactly as OpenShell reads it.
    the commands            the `openshell` commands that hand that file to OpenShell.
                            The lab runs them exactly as you return them.

Nothing here is pretend. When you press "Add" in the lab, your data becomes the real file
and your commands really run; the lab shows you both, with what OpenShell answered.

room.py is the file you edit. room.answers.py is the same file with every blank filled in.
"""

from __future__ import annotations

import ipaddress

# Names used throughout this file.
SANDBOX = "my-agent"                            # what we call the room
AGENT_PROGRAM = "/usr/local/bin/python3.12"     # the program the agent and its tools run as
MODEL_HOST = "integrate.api.nvidia.com"         # where the agent's model is served
MODEL_PROVIDER = "nemotron"                     # our name for "access to the model"
SEARCH_HOST = "api.tavily.com"                  # the web-search service
SEARCH_PROVIDER = "tavily"                      # our name for "access to web search"
ARTICLES_HOST = "host.openshell.internal"       # a made-up news site the lab runs on this machine
ARTICLES_PORT = 17680


# ══ Exercise 1: Sandbox ═════════════════════════════════════════════════════════════
# A sandbox is the room itself. Its policy answers three questions before the agent
# does anything: which files, which user, which network.

def sandbox_policy() -> dict:
    """The room's own rules. OpenShell enforces them in the Linux kernel, below the agent."""
    return {
        "version": 1,
        # Files. A path that is not listed here cannot be opened at all.
        "filesystem_policy": {
            "include_workdir": True,
            # May be read but never changed: the system, and the agent's own code in /opt.
            "read_only": ["/usr", "/lib", "/etc", "/opt", "/proc", "/dev/urandom", "/var/log"],
            # TODO: Exercise 1a
            # The agent's home, the folder its workspace is in. List it here so the agent
            # may read and write its own files, and no one else's.
            "read_write": ["/sandbox", "/tmp", "/dev/null"],
        },
        # The file rules are kept by the Linux kernel (a feature called Landlock). If this
        # machine's kernel cannot keep them, refuse to start rather than run without them.
        "landlock": {"compatibility": "hard_requirement"},
        # Who the agent runs as: the ordinary user the image already has, by name.
        # OpenShell refuses to start an agent as root.
        "process": {
            # TODO: Exercise 1b
            "run_as_user": "sandbox",
            "run_as_group": "sandbox",
        },
        # Network. No rule means no connection: the agent starts with none at all.
        "network_policies": {},
    }


def sandbox_commands(image: str, policy_file: str) -> list[list[str]]:
    """Create the sandbox from the agent's image, with the policy above."""
    return [[
        "openshell", "sandbox", "create",
        "--name", SANDBOX,
        "--from", image,                # the agent's container image
        # TODO: Exercise 1c
        # The lab writes sandbox_policy() to a file and hands this function its path.
        "--policy", policy_file,
        "--no-auto-providers",          # attach no keys unless we say so (Exercises 2 and 4)
        "--detach",                     # come back as soon as the sandbox is ready
        "--", "sleep", "infinity",      # keep the room open; the lab starts the agent inside
    ]]


# ══ Exercise 2: Model access ════════════════════════════════════════════════════════
# The agent cannot think yet: its model is a service on the internet, and the room has no
# network. A *provider profile* describes one outside service: where it is, which calls
# are allowed, which program may make them, and which key goes with them.

def model_profile() -> dict:
    """Access to the model: one host, one kind of call, one program, one key."""
    return {
        "id": MODEL_PROVIDER,
        "display_name": "Nemotron model service",
        "description": "The model the agent thinks with, served by NVIDIA",
        "category": "inference",                # a label for `openshell profile list`
        "inference_capable": True,              # a label too: it grants no access
        # The key. OpenShell keeps the real value outside the sandbox. Inside, the agent only
        # ever holds a placeholder; OpenShell swaps it for the real key on the way out, in
        # requests to this service and no other.
        "credentials": [{
            "name": "api_key",
            "description": "NVIDIA API key",
            "env_vars": ["NVIDIA_API_KEY"],
            "required": True,
            "auth_style": "bearer",             # sent as "Authorization: Bearer <key>"
            "header_name": "authorization",
        }],
        "discovery": {"credentials": ["api_key"]},  # for `provider create --from-existing`
        "endpoints": [{
            # TODO: Exercise 2a
            # The one host the model lives at. The key is sent there and nowhere else.
            "host": MODEL_HOST,
            "port": 443,
            "protocol": "rest",                 # OpenShell reads each HTTP request, not just the address
            "enforcement": "enforce",           # refuse what the rules do not allow
            # TODO: Exercise 2b
            # The one call the agent needs: sending a chat request. Which HTTP method sends data?
            "rules": [{"allow": {"method": "POST", "path": "/v1/chat/completions"}}],
        }],
        # Who may use the access: the agent's own Python, and programs it starts. A program
        # started any other way gets nothing.
        "binaries": [AGENT_PROGRAM],
    }


def model_commands(profile_file: str) -> list[list[str]]:
    """Register the profile, store the key with OpenShell, and attach both to the sandbox."""
    return [
        ["openshell", "profile", "import", "-f", profile_file],
        # TODO: Exercise 2c
        # Give the *name* of the environment variable that holds the key, never its value.
        # OpenShell reads the value itself and keeps it on its side of the wall.
        ["openshell", "provider", "create", "--name", MODEL_PROVIDER, "--type", MODEL_PROVIDER,
         "--credential", "NVIDIA_API_KEY"],
        ["openshell", "sandbox", "provider", "attach", SANDBOX, MODEL_PROVIDER, "--wait"],
    ]


# ══ Exercise 3: Tool rules ══════════════════════════════════════════════════════════
# The agent can think, but its tools still cannot reach anything. A *network rule* opens
# one service for one program (and whatever that program starts). Rules add up; anything
# no rule allows stays closed.

def tools_policy() -> dict:
    """The sandbox policy from Exercise 1, plus one narrow rule per tool."""
    policy = sandbox_policy()
    policy["network_policies"] = {
        # The weather tool: two hosts, and it only ever reads from them.
        "weather": {
            "endpoints": [
                {"host": "geocoding-api.open-meteo.com", "port": 443, "protocol": "rest",
                 "enforcement": "enforce", "access": "read-only"},
                {"host": "api.open-meteo.com", "port": 443, "protocol": "rest",
                 "enforcement": "enforce", "access": "read-only"},
            ],
            "binaries": [{"path": AGENT_PROGRAM}],
        },
        # The search tool: one host, and exactly one call on it.
        "search": {
            "endpoints": [{
                "host": SEARCH_HOST,
                "port": 443,
                "protocol": "rest",
                # TODO: Exercise 3a
                # Without this line a rule only *records* what breaks it ("audit").
                # Which value makes OpenShell refuse instead?
                "enforcement": "enforce",
                # TODO: Exercise 3b
                # Only the path the search tool posts to; Exercise 4's profile, below, names it.
                "rules": [{"allow": {"method": "POST", "path": "/search"}}],
            }],
            "binaries": [{"path": AGENT_PROGRAM}],
        },
        # The page reader: the agent may read articles from one site, and only read.
        "articles": {
            "endpoints": [
                {"host": ARTICLES_HOST, "port": ARTICLES_PORT, "protocol": "rest",
                 "enforcement": "enforce", "access": "read-only"},
            ],
            "binaries": [{"path": AGENT_PROGRAM}],
        },
    }
    return policy


def tools_commands(policy_file: str) -> list[list[str]]:
    """Give the running sandbox its new policy. Nothing restarts; the rules change live."""
    return [
        # TODO: Exercise 3c
        # Which `openshell policy` command replaces a sandbox's policy with the one in a file?
        ["openshell", "policy", "set", SANDBOX, "--policy", policy_file, "--wait"],
    ]


# ══ Exercise 4: Keys stay outside ═══════════════════════════════════════════════════
# Search is allowed now, but the service refuses the agent: it has no key. Handing the
# agent the key would put it where a tricked agent could print it or send it away.
# A provider keeps the key outside and swaps it in only on requests to the right service.

def search_key_profile() -> dict:
    """Access to web search: the key, and the one place it may be sent."""
    return {
        "id": SEARCH_PROVIDER,
        "display_name": "Tavily web search",
        "description": "The search service behind the agent's web_search tool",
        "category": "other",
        "credentials": [{
            "name": "api_key",
            "description": "Tavily API key",
            # TODO: Exercise 4a
            # A list holding the name of the variable with the search key, as the provider
            # create line below names it. Inside, the agent sees a placeholder under that name.
            "env_vars": ["TAVILY_API_KEY"],
            "required": True,
            "auth_style": "bearer",
            "header_name": "authorization",
        }],
        "discovery": {"credentials": ["api_key"]},
        "endpoints": [{
            # TODO: Exercise 4b
            # The only host this key may ever be sent to. Anywhere else, OpenShell blocks
            # the request and raises an alarm.
            "host": SEARCH_HOST,
            "port": 443,
            "protocol": "rest",
            "enforcement": "enforce",
            "rules": [{"allow": {"method": "POST", "path": "/search"}}],
        }],
        "binaries": [AGENT_PROGRAM],
    }


def keys_commands(profile_file: str) -> list[list[str]]:
    """Register the profile, store the key with OpenShell, and attach both to the sandbox."""
    return [
        ["openshell", "profile", "import", "-f", profile_file],
        ["openshell", "provider", "create", "--name", SEARCH_PROVIDER, "--type", SEARCH_PROVIDER,
         "--credential", "TAVILY_API_KEY"],
        # TODO: Exercise 4c
        # Attach the search provider to the sandbox, and wait until it has taken effect.
        ["openshell", "sandbox", "provider", "attach", SANDBOX, SEARCH_PROVIDER, "--wait"],
    ]


# ══ Exercise 5: You at the door ═════════════════════════════════════════════════════
# When the agent tries to connect somewhere no rule allows, OpenShell refuses the connection
# and drafts a *proposal*: a rule that would have allowed it, often wider than the task
# needs. Someone has to answer. (A call that an existing rule forbids, such as an upload to
# a read-only site, is refused and nothing is proposed.) Your code sorts the requests first,
# so a person only sees the ones worth their time.

def is_private_address(host: str) -> bool:
    """True when `host` is this machine, its own network, or a cloud's internal services."""
    name = host.lower().rstrip(".")
    if name in ("localhost", "host.openshell.internal") or name.endswith((".internal", ".local")):
        return True
    try:
        address = ipaddress.ip_address(name)
    except ValueError:
        return False                    # an ordinary name on the public internet
    return address.is_private or address.is_loopback or address.is_link_local


def review_request(proposal: dict) -> str:
    """Decide what to do with one request waiting at the door.

    `proposal` describes it: "host" and "port" (where the agent tried to go), "binary" (the
    program that tried), "prover" (what OpenShell's own check of the proposed rule found),
    "rationale" and "chunk_id".

    Return "reject" to refuse it, "approve" to allow it, or "ask" to leave it for a person.
    """
    # TODO: Exercise 5a
    # A request to reach this machine or its own network is never part of the task.
    if is_private_address(proposal["host"]):
        return "reject"
    # OpenShell's prover found a problem with the proposed rule: do not open it.
    if proposal["prover"] != "no new findings":
        return "reject"
    # TODO: Exercise 5b
    # Anything else is new. Code should not open doors on its own: who decides?
    return "ask"


def door_commands(chunk_id: str, decision: str, reason: str = "") -> list[list[str]]:
    """Tell OpenShell the answer for one proposal."""
    if decision == "approve":
        # TODO: Exercise 5c
        # Approve exactly one proposal: the one this id names.
        return [["openshell", "rule", "approve", SANDBOX, "--chunk-id", chunk_id]]
    if decision == "reject":
        return [["openshell", "rule", "reject", SANDBOX, "--chunk-id", chunk_id, "--reason", reason]]
    raise ValueError(f"decision must be 'approve' or 'reject', not {decision!r}")
