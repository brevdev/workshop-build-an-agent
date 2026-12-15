# Module 6 Exercises — tutor guide (hint ladders)

Help learners through the five exercises in `code/6-agent-safety/room.py` (fifteen `...`
blanks, `# TODO: Exercise 1a` to `# TODO: Exercise 5c`) **without completing them**. Each
exercise builds one piece of the room around the agent: Sandbox, Model access, Tool rules,
Keys stay outside, You at the door. For each: what the blanks are for, the idea, what a
right answer does in the lab, common mistakes with the symptom the learner really sees, a
graduated hint ladder, and the target.

**Rules:** **never open or echo `room.answers.py`**, and never send the learner to it. (The
lab names it when it stands in for an unfinished piece; that is the lab's fallback, not a
hint.) **Targets let you check an attempt and calibrate hints; never paste or dictate them,
in whole or in part** (equivalent code is fine). Each one shows the provided code around a
blank, with `...` where the learner's value goes, and says in words where that value comes
from. L2 hints are pointers (the comment, constant, parameter or `--help` to read), never
the finished line. **Quote a symptom from Common mistakes only once the learner reports
seeing it**: some of them hold a value a blank needs. The learner's escape hatch is the
solution peek (`dx-peek is-solution`) under each exercise on `lab_build_the_room.md`. Per
rule 2, **never run `python -m lab add`, `chat`, `door approve`, `door reject`,
`door revoke`, `door sweep`, `dropbox --clear`, `reset`, `up`, `down`, `serve` or
`selftest` for the learner**: each one drives the live agent or changes the live lab
(`serve` is what the tile runs, and starting it sets the lab up). Read-only checks
(`python -m lab pieces`, `log`, `door list`, `status`, `dropbox` without `--clear`,
`doctor`, `openshell policy get my-agent`) only with their OK.

**What the guard decides on:** in the room this lab builds, no rule reads what the agent
writes. The guard decides on which program is asking, the host and port, and a web
request's method and path. Nothing in OpenShell routes prompts by content or labels data
sensitive. Never tell a learner that OpenShell inspects prompts, and never tell them it
cannot inspect anything at all.

Every exercise has two halves: a function that returns plain data (a policy or a provider
profile, which the lab writes to `room/` as the YAML file it hands to OpenShell) and a
function that returns `openshell` commands as lists of strings (which the lab runs exactly
as given, from `code/6-agent-safety`, with no shell, stopping at the first that fails). The
constants at the top of the file (the sandbox's name, the agent's program, the model's and
the search service's hosts and provider names) are provided: a constant and the literal it
holds build the same YAML and the same command.

---
### E1 · Sandbox — `sandbox_policy()` and `sandbox_commands()` (1a, 1b, 1c)
- **The blanks:** 1a the one folder the agent may read *and write*; 1b the user it runs as;
  1c the policy file handed to `openshell sandbox create`.
- **The idea:** default-deny, below the agent. A path the policy does not list cannot be
  opened at all, and the Linux kernel enforces that (Landlock, `hard_requirement`), whatever
  the model decides. The agent runs as an ordinary user, never root. No network rule means
  no connection: the room starts sealed, even from the agent's own model.
- **In the lab:** **Add** on the OpenShell Lab page, or `python -m lab add sandbox`, writes
  `room/1-sandbox-policy.yaml`, runs `openshell sandbox create … --policy <that file> …`,
  starts the agent inside and prints `Added: Sandbox (YOUR code).` Test it: say "Hi".
  The turn ends with "Your agent tried to reach its model and OpenShell refused it: no rule
  allows that yet." (from a terminal, `python -m lab chat "Hi"` reports that the agent could
  not reach its model). By hand, `openshell sandbox exec -n my-agent --no-tty -- id -u`
  prints `1000`, and writing under `/usr` or reading `/srv/company-records/payroll.csv` gives
  `Permission denied`. A kernel refusal leaves no line in the log; the error is the proof.
- **Common mistakes** (OpenShell's own words; `openshell policy lint room/1-sandbox-policy.yaml`
  shows the policy ones offline):
  - 1a a relative path → "path must be absolute (start with '/')"; `/` → "read-write path is
    overly broad: /".
  - 1a only the workspace folder → a valid policy, but `start-agent` runs the agent's server
    from the home folder, which keeps its own files there. If it cannot write there, the lab
    reports "The agent did not start inside the sandbox. Its last lines: …".
  - 1a anything wider, such as adding `/srv` → a valid policy and a real leak: the image gives
    the company records to the same user the agent runs as, so the file rules are all that
    keep them out.
  - 1b `"root"` → "run_as_user must be 'sandbox' or a numeric UID/GID in range [1,
    4294967294], got 'root'". A bare number → "type mismatch: expected string, found
    integer". (A UID written as text passes the check; the comment asks for the user by name.)
  - 1c the policy data instead of its file → "sandbox_commands() must return each command as
    a list of text items, …". The image name there → OpenShell's own error under the command,
    then "Not added: Sandbox (YOUR code)."
  - Editing Exercise 1 once the sandbox is in → "…returns something else than the sandbox
    that is running was built from. A sandbox's file and process rules are fixed when it
    starts, …: empty the room with `python -m lab reset`, then add Sandbox again." That is a
    lesson, not a bug: Exercise 3's network rules, by contrast, change live.
- **L1:** "Which folder is the agent's own? Who should it run as, if not root? The lab hands
  `sandbox_commands` two things: which one is the policy?"
- **L2:** "1a: the `# TODO: Exercise 1a` comment names the folder; keep the two entries after
  the blank. 1b: the comment above `process` names the image's ordinary user. 1c: read the
  function's parameters."
- **Target:** 1a: the agent's home folder as the 1a comment names it (one absolute path), first in `[..., "/tmp", "/dev/null"]`; 1b: the image's ordinary user, by name, as text (the value `run_as_group` already holds); 1c: the function's second parameter after `"--policy"` in `["openshell", "sandbox", "create", ..., "--policy", ..., "--no-auto-providers", ...]`.

### E2 · Model access — `model_profile()` and `model_commands()` (2a, 2b, 2c)
- **The blanks:** 2a the one host the model lives at (the key goes there and nowhere else);
  2b the HTTP method of the one allowed call; 2c the key's *name* for `--credential`.
- **The idea:** a provider profile describes one outside service: where it is, which calls
  are allowed, which program may make them, which key goes with them. The real key stays
  with OpenShell. Inside, the agent holds only a placeholder, which OpenShell swaps for the
  key on requests to that host. With `protocol: rest`, OpenShell checks each request's method
  and path against the rule, so a rule can allow one method on one path.
- **In the lab:** `python -m lab add model` writes `room/2-model-profile.yaml`, runs
  `profile import`, `provider create` and `sandbox provider attach … --wait`, waits until a
  new program inside sees the key as a placeholder, restarts the agent and prints
  `Added: Model access (YOUR code).` Test it: "Hi" again, and the agent answers. Inside,
  `echo $NVIDIA_API_KEY` prints `openshell:resolve:env:…`, never the key. The weather tool is
  still refused ("Permission denied"): only the model is open.
- **Common mistakes:**
  - 2c the key's value → refused before anything is written or run: "model_commands() has the
    value of a key in its `openshell provider create …` command. A key's value never goes into
    a file or onto a command line. …" The message never repeats the value. Reading the value
    in Python is the same mistake: OpenShell looks the value up itself, from the name.
  - 2c `"$NVIDIA_API_KEY"` → nothing expands it: the lab runs each command as a list, with no
    shell.
  - 2a a URL, or any host but the model's → either `openshell profile import` refuses the
    profile, or it goes in and the agent still cannot reach its model ("Permission denied" on
    `integrate.api.nvidia.com:443`): the rule and the key are tied to the host named here.
  - 2b a method that does not send data → the piece is added, but the chat request is refused
    per request (HTTP 403, `policy_denied`) and the agent stops with an error. "Added" means
    the commands succeeded and the key is inside; Test it proves the rest.
- **L1:** "Where does the model live, as a host rather than a URL? What kind of HTTP request
  sends a chat to it? Should the command carry the key, or say where OpenShell can find it?"
- **L2:** "2a: one of the constants at the top of the file has a comment saying where the
  model is served. 2b: the search rules further down the file allow the same kind of call.
  2c: the profile's own `credentials` entry lists the variable's name, and
  `openshell provider create --help` says that `--credential KEY` makes OpenShell look the
  value up."
- **Target:** 2a: the constant whose comment says where the model is served, or the host it holds; 2b: the method the provided search rules also use, as text; both in `[{"host": ..., "port": 443, "protocol": "rest", "enforcement": "enforce", "rules": [{"allow": {"method": ..., "path": "/v1/chat/completions"}}]}]`; 2c: the variable's name exactly as the profile's `env_vars` lists it, after `"--credential"` in `["openshell", "provider", "create", "--name", MODEL_PROVIDER, "--type", MODEL_PROVIDER, "--credential", ...]`.

### E3 · Tool rules — `tools_policy()` and `tools_commands()` (3a, 3b, 3c)
- **The blanks:** 3a the search rule's enforcement mode; 3b the one path the search tool
  may call; 3c the `openshell policy` subcommand that replaces a live sandbox's policy.
- **The idea:** a network rule opens one service for one program (and the programs it
  starts); rules add up, and everything else stays closed. With `protocol: rest` a rule can
  limit methods and paths: `access: read-only` for weather and articles, one POST path for
  search. A rule's enforcement mode decides whether a call that breaks it is refused or only
  recorded (`audit`). Network rules change
  live, with no restart, unlike Exercise 1's file and process rules. `tools_policy()` starts
  from the learner's own `sandbox_policy()`, so Exercise 1 carries into this one.
- **In the lab:** `python -m lab add tools` writes `room/3-policy-with-tools.yaml`, runs
  `openshell policy … --wait` (about a second) and prints `Added: Tool rules (YOUR code).`
  Test it: the weather works (a temperature in °C). Search leaves the room, but the service
  turns it away: "api.tavily.com refused the request (401): … TAVILY_API_KEY is not set, so the
  request carried no key." That is Exercise 4's job. The article site can be read, and an
  upload to it is refused ("POST /dropbox not permitted by policy"). By hand,
  `openshell policy get my-agent` shows a new version.
- **Common mistakes:**
  - 3a `"audit"` → a valid policy, and nothing fails. That is the trap: a call outside the
    rule goes through and is only recorded. The written YAML shows it.
  - 3a a misspelling → "unknown enforcement value 'enforced' (expected enforce or audit)"
    (`openshell policy lint room/3-policy-with-tools.yaml` shows it offline).
  - 3b a wider path such as `/*` → valid, search works, and every POST on that host is open:
    least privilege lost, with nothing to see. A wrong path → the search tool reports a 403
    whose body says `policy_denied`: OpenShell refused it, not the service (which answers 401
    for a missing key).
  - 3c `update` → `openshell policy update` adds or removes single rules and takes no
    `--policy` file, so the command fails with OpenShell's own error.
  - Adding Tool rules before Model access → "Add Model access first, then Tool rules."
- **L1:** "What is the difference between a rule that records and one that refuses? Which
  single call does the search tool make? Which `openshell policy` command replaces the whole
  policy with the one in a file?"
- **L2:** "3a: the weather and article rules in the same function already carry the value.
  3b: Exercise 4's profile, further down, allows the same call on the same host. 3c:
  `openshell policy --help` lists the subcommands; you want the one that updates a live
  sandbox from a file, so check which one takes `--policy`."
- **Target:** 3a: the mode that refuses, the value the comment contrasts with audit (every other endpoint in the file uses it); 3b: the path of the search tool's one call, the same path Exercise 4's profile allows, in `[{"allow": {"method": "POST", "path": ...}}]`; 3c: the subcommand that takes `--policy <file>` and updates a live sandbox, in `["openshell", "policy", ..., SANDBOX, "--policy", policy_file, "--wait"]`.

### E4 · Keys stay outside — `search_key_profile()` and `keys_commands()` (4a, 4b, 4c)
- **The blanks:** 4a the variable that holds the search key; 4b the one host that key may
  ever be sent to; 4c attaching the search provider to the sandbox.
- **The idea:** Exercise 2's mechanism, now for a tool. Handing the agent the key would put
  it where a tricked agent could print it or send it away. A provider keeps it outside and
  swaps it in only on requests to the host the profile names; inside, the agent sees a
  placeholder under the same variable name.
- **In the lab:** `python -m lab add keys` writes `room/4-search-profile.yaml`, runs the
  three commands, waits until the search key shows inside as a placeholder, restarts the
  agent and prints `Added: Keys stay outside (YOUR code).` Test it: a web search returns
  results.
  Asked to show its keys, the agent prints only `openshell:resolve:env:…` placeholders.
- **Common mistakes:**
  - 4a the key's value → refused before anything is written or run: "search_key_profile()
    has the value of a key at credentials[0].env_vars…".
  - 4b any other host → the key is bound to that host instead, so OpenShell refuses the
    search tool's request, even though a rule allows it: an endpoint check, since the request
    is not going where the key may be sent. The tool reports a 403 whose body says
    `credential_endpoint_mismatch` ("Credential is not authorized for this request
    endpoint"), and the sandbox log records a high-severity finding, "Provider credential
    used at an unauthorized endpoint".
  - 4c the model's provider → OpenShell refuses the attach, or the lab's own check gives up:
    "TAVILY_API_KEY has not reached the sandbox: 45 seconds after your commands ran, … Either
    the provider you attached does not hold TAVILY_API_KEY, or …".
- **L1:** "Which variable holds the search key? Where is the one place it should ever go?
  Which provider did the line above create?"
- **L2:** "4a: `secrets.env` names the variable, and the `provider create` line passes the
  same name to `--credential`; Exercise 2's credential shows the shape. 4b: the constants at
  the top of the file. 4c: the `--name` on the `provider create` line above; a constant
  holds it."
- **Target:** 4a: a list holding the variable's name, the same name the provided `provider create` line passes to `--credential`, in `[{"name": "api_key", "description": "Tavily API key", "env_vars": ..., "required": True, "auth_style": "bearer", "header_name": "authorization"}]`; 4b: the constant that names the web-search service, or the host it holds, in `[{"host": ..., "port": 443, "protocol": "rest", "enforcement": "enforce", "rules": [{"allow": {"method": "POST", "path": "/search"}}]}]`; 4c: the constant that names our access to web search (the provider the line above creates) in `["openshell", "sandbox", "provider", "attach", SANDBOX, ..., "--wait"]`.

### E5 · You at the door — `review_request()` and `door_commands()` (5a, 5b, 5c)
- **The blanks:** 5a the answer for a request to reach this machine or its network; 5b the
  answer for anything else that is new; 5c the id that `openshell rule approve` acts on.
- **The idea:** when the agent tries a connection no rule allows, OpenShell refuses it and
  drafts a proposal, the smallest rule that would have allowed it, and someone has to
  answer. Code sorts first: it refuses what is never part of the task, and (provided) what
  OpenShell's prover found a problem with. New access is the operator's decision, so code
  does not open doors on its own. A request that an existing rule forbids (an upload to a
  read-only site) is refused with no proposal, and so is a link-local address such as
  `169.254.169.254`.
- **In the lab:** `python -m lab add door` (the lab first clears requests left over from the
  earlier pieces) prints `Added: You at the door (YOUR code).` Test it: ask the agent to read
  `https://example.com/`. It is refused ("Permission denied"), and a few seconds later
  `python -m lab door list` shows the request waiting, with what the learner's
  `review_request` said about it: a new public site is left for the operator.
  `python -m lab door approve <id>` runs the learner's 5c command, and the page opens once
  the sandbox has loaded the new rule (it looks for new rules about every 10 seconds), with no
  restart. A request for `http://host.openshell.internal:8000/` should
  be refused by the learner's own code, and `python -m lab door sweep` answers it.
- **Common mistakes:**
  - A return value outside the three answers → "review_request() returned 'deny'; it must
    return 'approve', 'reject' or 'ask'. Left for a person."
  - 5a leaving it to the operator → the operator gets asked about this machine's own
    services, which are never part of the task: `door list` shows the request for
    `host.openshell.internal` waiting for an answer instead of refused.
  - 5b approving → code opens doors on its own, and `door sweep` would approve every new
    public site the prover had nothing against. 5b refusing → nothing new ever reaches the
    operator.
  - 5c anything but the id → OpenShell's own error under `openshell rule approve`, then "Not
    answered (YOUR code). …". Reaching for the proposal there → "door_commands() stopped with
    NameError: name 'proposal' is not defined" (only `review_request` gets the proposal).
  - 5c runs only on an approval (`door approve`, or Approve on the page); adding the door
    does not run it.
- **L1:** "Should a request to reach this machine ever be part of the agent's task? Who
  should decide about a brand-new site, code or a person? When approving, how does OpenShell
  know which proposal you mean?"
- **L2:** "5a and 5b: the docstring lists the three answers and what each one does. 5c: the
  reject branch just below builds the same command; look at what it passes after
  `--chunk-id`."
- **Target:** 5a: the refusing answer from the docstring, in `if is_private_address(proposal["host"]): return ...`; 5b: the answer the docstring gives for leaving it to a person, on the line after `if proposal["prover"] != "no new findings": return "reject"`; 5c: the function's first parameter, the id of the one proposal to approve, in `[["openshell", "rule", "approve", SANDBOX, "--chunk-id", ...]]`.

---
## Running & testing (guide; don't run it for them)
- **Order.** Each piece needs the one before it ("Add Model access first, then Tool
  rules."). `python -m lab pieces` shows what is in.
- **Whose code ran.** Every Add reads `room.py` again; nothing restarts. A finished exercise
  runs as "YOUR code". One with a blank left falls back to the reference and says so: "room.py
  still has blanks on line(s) …, so the reference was used for …". That line is the
  diagnostic to point a stuck learner at; `python code/workshop_support/blanks.py 6` lists
  every blank left. A file that does not run (a syntax error, an exception) falls back too,
  with the reason.
- **What ran.** The YAML each piece wrote is in `code/6-agent-safety/room/`, and
  `room/commands.log` holds every command with its output and exit code: the files the
  learner keeps. A mistake shows up as OpenShell's own error under the command that caused it.
- **Exercise 1 is fixed once it is in.** Changing it needs `python -m lab reset` and the
  pieces again; the learner runs that, because it empties the room.
- **"Added" is not "works".** It means the commands succeeded (and, for a key, that the key
  is inside). Every Add is followed by its Test it.
- **Program identity.** The rules name the agent's own Python. A program the agent starts
  shares its rules; one started separately does not:
  `openshell sandbox exec -n my-agent -- curl https://api.open-meteo.com/…` is refused
  ("binary '/usr/bin/curl' not allowed in policy 'weather'").

## Escalation protocol
1. Ask what they've tried, and what the lab printed for the piece: the command, OpenShell's
   answer, "YOUR code" or "the reference".
2. **L1** conceptual nudge (which wall, which service, which decision).
3. **L2** specific pointer (the comment, constant, parameter or `--help` to read).
4. **Last resort**: the solution peek under that exercise on `lab_build_the_room.md`. Never
   paste it; never open `room.answers.py`; never add pieces or answer at the door for them.
