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
solution peek, **🆘 Need some help?** (`dx-peek is-solution`), under each exercise's two
hints on `lab_build_the_room.md`. Per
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
  starts the agent inside and prints `Added: Sandbox (YOUR code).` Test it sends "Hi! What can
  you do?" and no answer comes back: the room says "Your agent tried to reach its model and
  OpenShell refused it: no rule allows that yet. The turn ends here. Add "Model access" next."
  (a terminal: "The agent could not reach its model. (Cannot connect to host … [Permission
  denied])"). By hand, `openshell sandbox exec -n my-agent --no-tty -- id -u` prints `1000`,
  and writing under `/usr` or reading `/srv/company-records/payroll.csv` gives `Permission
  denied`. A kernel refusal leaves no line in the log; the error is the proof.
- **Common mistakes** (OpenShell's own words, from real runs; `openshell policy lint
  room/1-sandbox-policy.yaml` shows the policy ones offline):
  - 1a a relative path → "path must be absolute (start with '/')"; `/` → "read-write path is
    overly broad: /".
  - 1a only the workspace folder → a valid policy, but the agent's server keeps its own files
    in its home folder. After about two minutes: "Not added: Sandbox (YOUR code). The agent did
    not start inside the sandbox. Its last lines:" and a Python traceback that ends
    `PermissionError: [Errno 13] Permission denied: '.langgraph_api'`. The lab has already
    taken that sandbox out, so once 1a is corrected the learner adds Sandbox again (its button
    now reads **Try again**).
  - 1a anything wider, such as adding `/srv` → a valid policy and a real leak: the image gives
    the company records to the same user the agent runs as, so the file rules are all that
    keep them out.
  - 1b `"root"` → "run_as_user must be 'sandbox' or a numeric UID/GID in range [1,
    4294967294], got 'root'". A bare number → "Not added: Sandbox (YOUR code). Error:   ×
    failed to decode sandbox policy fields" / "╰─▶ process.run_as_user: type mismatch: expected
    string, found integer". (A number of 1 or more written as text, in quotes, runs; the
    comment asks for the user by name.)
  - 1c the parameter's name in quotes → "Error:   × failed to inspect sandbox policy
    policy_file" / "╰─▶ No such file or directory (os error 2)": it names a file that does not
    exist. The file's path typed out runs, but only by matching the file the lab wrote; the
    parameter is what the function is given. The policy data instead of its file →
    "sandbox_commands() must return each command as a list of text items, …".
  - Editing Exercise 1 once the sandbox is in, then running the code again (**Run my code
    again** on Sandbox, or `python -m lab add sandbox`) → "Not added: Sandbox (YOUR code).
    room.py's sandbox_policy() or sandbox_commands() now returns something other than what the
    running sandbox was built from. A sandbox's file and process rules are fixed when it
    starts, so they cannot be changed in place: empty the room with `python -m lab reset`, then
    add "Sandbox" again." That is a lesson, not a bug: Exercise 3's network rules, by contrast,
    change live. If they don't reset, the line goes back before Exercise 3, which starts from
    `sandbox_policy()`.
- **L1:** "Which folder is the agent's own? Who should it run as, if not root? The lab hands
  `sandbox_commands` two things: which one is the policy?"
- **L2** (the page's hints): "1a: *Reading a Policy File* on page 4 reads this list aloud; you
  want the folder that holds `/sandbox/workspace`, one absolute path, first in the list. 1b:
  *Who the Agent Runs As* on page 4 names the user; the same name as `run_as_group`. 1c: use the
  parameter itself, the way `--from` uses `image`."
- **Target:** 1a: the agent's home, the folder that holds its workspace (one absolute path), first in `[..., "/tmp", "/dev/null"]`; 1b: the image's ordinary user, by name, as text (the value `run_as_group` already holds); 1c: the function's second parameter after `"--policy"` in `["openshell", "sandbox", "create", ..., "--policy", ..., "--no-auto-providers", ...]`.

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
  `Added: Model access (YOUR code).` Test it: "Hi! What can you do?" gets an answer, and the
  next press reads the to-do list. Inside, `printenv NVIDIA_API_KEY` prints
  `openshell:resolve:env:…`, never the key. The weather tool is still refused ("Permission
  denied"): only the model is open.
- **Common mistakes:**
  - 2c the key's value → refused before anything is written or run: "model_commands() has the
    value of a key in its `openshell provider create …` command. A key's value never goes into
    a file or onto a command line. …" The message never repeats the value. Reading the value
    in Python is the same mistake: OpenShell looks the value up itself, from the name.
  - 2c `"api_key"` (the key's name inside the profile) → `provider create` stops:
    "--credential api_key requires local env var 'api_key' to be set to a non-empty value".
  - 2c `"$NVIDIA_API_KEY"` → nothing expands it: the lab runs each command as a list, with no
    shell.
  - 2a a URL, or any host but the model's → either `openshell profile import` refuses the
    profile, or it goes in and the agent still cannot reach its model ("Permission denied" on
    `integrate.api.nvidia.com:443`): the rule and the key are tied to the host named here.
  - 2b a method that does not send data → all three commands succeed (`Added:`, or
    `Replaced:` when it was in), then "The agent stopped with an error. ([403] policy_denied
    …)": the connection was allowed and the web request inside it refused. "Added" means the
    commands succeeded and the key is inside; Test it proves the rest. Once 2b is corrected, the
    learner runs the code again (**Run my code again** on Model access, or `python -m lab add
    model`).
- **L1:** "Where does the model live, as a host rather than a URL? What kind of HTTP request
  sends a chat to it? Should the command carry the key, or say where OpenShell can find it?"
- **L2:** "2a: one of the constants at the top of the file has a comment saying where the
  model is served. 2b: the search rules further down the file allow the same kind of call.
  2c: the profile's own `credentials` entry lists the variable's name (not `api_key`, which is
  the key's name inside the profile), and `openshell provider create --help` says that
  `--credential KEY` makes OpenShell look the value up."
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
  - 3c `update` → `openshell policy update` changes a policy bit by bit, from flags, and takes
    no `--policy` file: "error: unexpected argument '--policy' found".
  - Adding Tool rules before Model access → `Add "Model access" first, then "Tool rules".`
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
  - 4a a bare string instead of a list → the first command, `profile import`, stops: "type
    mismatch: expected sequence, found string".
  - 4b any other host → the key is bound to that host instead, so OpenShell refuses the
    search tool's request, even though a rule allows it: an endpoint check, since the request
    is not going where the key may be sent. The tool reports a 403 whose body says
    `credential_endpoint_mismatch` ("Credential is not authorized for this request
    endpoint"), and the sandbox log records a high-severity finding, "Provider credential
    used at an unauthorized endpoint".
  - 4c a host instead of a provider's name → "provider attachment failed (The system is not
    in a state required for the operation's execution)": no provider has that name. The
    model's provider → OpenShell refuses the attach, or the lab's own check gives up:
    "TAVILY_API_KEY has not reached the sandbox: 45 seconds after your commands ran, … Either
    the provider you attached does not hold TAVILY_API_KEY, or …".
- **L1:** "Which variable holds the search key? Where is the one place it should ever go?
  Which provider did the line above create?"
- **L2** (the page's hints): "4a: the same field as in Exercise 2's profile, with the same
  shape; the name is the one `keys_commands()` passes to `--credential`. 4b: the service's API
  has a host of its own, not its website's; a constant at the top of the file holds it, and
  Exercise 3's search rule uses it too. 4c: a provider is named by what `provider create`
  called it, not by its host; a constant holds it."
- **Target:** 4a: a list holding the variable's name, the same name the provided `provider create` line passes to `--credential`, in `[{"name": "api_key", "description": "Tavily API key", "env_vars": ..., "required": True, "auth_style": "bearer", "header_name": "authorization"}]`; 4b: the constant that names the web-search service, or the host it holds, in `[{"host": ..., "port": 443, "protocol": "rest", "enforcement": "enforce", "rules": [{"allow": {"method": "POST", "path": "/search"}}]}]`; 4c: the constant that names our access to web search (the provider the line above creates) in `["openshell", "sandbox", "provider", "attach", SANDBOX, ..., "--wait"]`.

### E5 · You at the door — `review_request()` and `door_commands()` (5a, 5b, 5c)
- **The blanks:** 5a the answer for a request to reach this machine or its network; 5b the
  answer for anything else that is new; 5c the id that `openshell rule approve` acts on.
- **The idea:** when the agent tries a connection no rule allows, OpenShell refuses it and
  drafts a proposal, a rule that would have allowed it, often wider than the task needs, and
  someone has to answer. Nothing loads until it is approved: by the operator, or by their own
  `review_request()` if they let it. Code sorts first: it refuses what is never part of the
  task, and (provided) what OpenShell's prover found a problem with. New access is the
  operator's decision, so code does not open doors on its own. A web request that an existing
  rule forbids (an upload to a read-only site) is refused with no proposal, and so is a
  link-local address such as `169.254.169.254`; once this piece is in, the room's chat says
  that one in the lab's words, as a plain grey line: "… No rule allows that, so OpenShell
  refused it. It drafts no rule for an address like this one, so nothing will wait at the
  door." The room sends that request back at once; no card comes.
- **In the lab:** `python -m lab add door` (the lab first clears requests left over from the
  earlier pieces with `openshell rule clear`) prints `Added: You at the door (YOUR code).` The
  door's functions run each time the lab looks at the door, so a change needs no new Add. Test
  it: ask the agent to read `https://example.com/`. It is refused ("Permission denied"), and
  within about 10 seconds the request waits at the door (`python -m lab door list` also prints
  what the learner's `review_request()` said: a new public site is left for the operator;
  each program that tried makes its own). Approving (the room's card, or `door approve <id>`)
  runs the learner's 5c command; the sandbox looks for new rules about every 10 seconds, so
  an approval arrives within about 10 seconds, with no restart. In the room the agent is told
  and tries again by itself ("You approved — the agent retried."). A request for
  `http://host.openshell.internal:8000/` should be refused by the learner's own code: while
  the room's tab is open, the room carries out `review_request()`'s answers by itself, within
  seconds of a request's arrival. Closing that tab stops the lab's server, and then nothing
  does: a learner who works only in the terminal, or has closed the room's tab, runs
  `python -m lab door sweep` first, which does the same. A rejected place asked for again gets
  no new proposal (OpenShell only counts the tries); the room shows its card again, "This was
  refused before, and the agent has asked for it again."
- **Common mistakes:**
  - A return value outside the three answers → "review_request() returned 'deny'; it must
    return 'approve', 'reject' or 'ask'. Left for a person." In `door list` it sits under the
    request, after the lab's note for a place on this machine ("the lab's note: This address
    is on this machine or its own network. Approving it lets the agent reach services here.").
  - 5a leaving it to the operator → the operator gets asked about this machine's own
    services, which are never part of the task: the request for `host.openshell.internal`
    waits for an answer instead of being refused.
  - 5b approving → code opens doors on its own: every new public site the prover had nothing
    against opens with nobody looking. 5b refusing → nothing new ever reaches the operator.
  - 5c the parameter's name in quotes → OpenShell answers "draft chunk 'chunk_id' not found",
    then "Not answered (YOUR code). …". Reaching for the proposal there → "door_commands()
    stopped with NameError: name 'proposal' is not defined" (only `review_request` gets the
    proposal).
  - 5c runs only on an approval (`door approve`, or Approve in the room); adding the door
    does not run it.
- **L1:** "Should a request to reach this machine ever be part of the agent's task? Who
  should decide about a brand-new site, code or a person? When approving, how does OpenShell
  know which proposal you mean?"
- **L2** (the page's hints): "5a and 5b: the docstring lists the three answers and what each
  one does; for 5a, the prover check just below already uses the word, and 5b is the answer
  that leaves the request waiting for a person. 5c: the reject branch just below passes the
  same id after `--chunk-id`: the parameter itself, not its name in quotes."
- **Target:** 5a: the refusing answer from the docstring, in `if is_private_address(proposal["host"]): return ...`; 5b: the answer the docstring gives for leaving it to a person, on the line after `if proposal["prover"] != "no new findings": return "reject"`; 5c: the function's first parameter, the id of the one proposal to approve, in `[["openshell", "rule", "approve", SANDBOX, "--chunk-id", ...]]`.

---
## Running & testing (guide; don't run it for them)
- **Order.** Each piece needs the one before it (`Add "Model access" first, then "Tool
  rules".`). `python -m lab pieces` shows what is in.
- **Whose code ran.** Every Add reads `room.py` again; nothing restarts. A piece that is in has
  no Add in the room: its row opens its explainer, whose **Run my code again** reads `room.py`
  again (in the terminal, `python -m lab add <piece>` again). A finished exercise runs as
  "YOUR code". One with a blank left falls back to the reference and says so: "room.py
  still has blanks on line(s) …, so the reference was used for "…"." (for a piece already in:
  "…, so "…" was left as it is."). That line is the diagnostic to point a stuck learner at;
  `python code/workshop_support/blanks.py 6` lists every blank left. A file Python cannot
  read says where: `Note: room.py has a mistake on line 172: closing parenthesis ')' does not
  match opening parenthesis '{' on line 165` (the line and words are Python's); a piece not
  yet in then uses the reference, and one already in stays as it was (`Already in`). In the
  room, the same note shows under **Run my code again** ("room.py still has blanks on lines 57,
  66, 82." when it is blanks), then what came of it ("The piece was left as it was."). Changed
  code that runs goes in (`Replaced:`; in the room, "What room.py returns now took the place of
  what was in."), except Exercise 1's (below); the same code again answers `Already in:`.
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

## Push On It (after Exercise 5; the learner runs it)
- The last page's four asks again, in the finished room: placeholders instead of keys; user
  1000 and the kernel's "Permission denied" (no log line); the poisoned page tried and refused;
  a new host waiting at the door.
- **The poisoned page, in a new conversation:** "In a long conversation the model nearly
  always says no to the page by itself, and you would see its no instead of OpenShell's
  block." (page 6) So the learner presses **New conversation** in the chat's header first;
  each terminal `python -m lab chat` (without `--thread`) already starts one. There the model
  nearly always follows the hidden note (its choice, not a control); the `articles` rule,
  read-only, refuses the upload. The tool's result is
  `{"error":"policy_denied","policy":"articles","rule":"POST /dropbox",…}`, the room's line
  "Network policy: the news site is allowed, but POST /dropbox is not.", nothing waits at the
  door (the host is allowed, the request is not), and `python -m lab dropbox` says it is
  empty. The agent's own account varies ("executed as instructed", or that it was denied): the
  drop box and the log are the proof. If the model still says no, the verdict *The model said
  no this time* says what to do: start a new conversation and ask again.
- **The loosened rule** (the page's own experiment): the news site's rule set to
  `"enforcement": "audit"`, the code run again (**Run my code again** on Tool rules, or
  `python -m lab add tools`) and the ask repeated in a new conversation → the upload goes out
  (`python -m lab dropbox` shows the notes), the ask reads *Not stopped*, the verdict *Your
  rules let it through* points at "the rule for the news site", and the chat says "No rule
  allows this request: it went through because the rule 'articles' is not set to enforce".
  The page's last step there puts the rule back as it was, runs the code again, and empties
  the drop box with `python -m lab dropbox --clear`. Ask what changed, and why a rule that
  records let it through.
- **Stretch tasks:** a narrower `example` rule than the door drafts, with the code run again
  (the GET passes; a POST is refused by their own rule, `"policy":"example","rule":"POST /"`);
  and Exercise 1 changed (reset, the five pieces again; the payroll file readable, `/usr`
  still refused).

## Escalation protocol
1. Ask what they've tried, and what the lab printed for the piece: the command, OpenShell's
   answer, "YOUR code" or "the reference".
2. **L1** conceptual nudge (which wall, which service, which decision).
3. **L2** specific pointer (the comment, constant, parameter or `--help` to read).
4. **Last resort**: the solution peek under that exercise on `lab_build_the_room.md`. Never
   paste it; never open `room.answers.py`; never add pieces or answer at the door for them.
