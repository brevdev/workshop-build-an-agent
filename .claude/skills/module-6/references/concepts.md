# Module 6 Concepts — tutor reference

Answer conceptual questions accurately and in the workshop's voice. For the authoritative
narrative, read the teaching pages in `.devx/6-agent-safety/`. **Agent safety is the
discipline; OpenShell is the mechanism.** Explaining concepts is teaching — do it freely.
One caution: the pages show real policies and commands, so some ideas below sit close to a
`room.py` blank. When the learner is mid-exercise, follow the hint ladder in
`references/exercises.md` instead of reciting this file.

The three concept pages teach each idea in general (what any agent, any injection, any
OpenShell sandbox does) and use the lab's material only as the worked example. Each closes a
few sections with a **Coming up in the lab.** callout that says what the learner will see
first hand later. Explain the same way: the general idea first, then the lab as the instance.

A few nice-to-know passages sit behind a click, so when you send a learner to one, say to open
it: on `how_openshell_works.md`, the three walls under *Above the Room* ("Go deeper: three
walls between the agent and its rule book"); on `policies_keys_approvals.md`, the real run of
both curls under *The Program, and What It Starts* ("See an example: both curls in a real
run"); on `wrapping_up.md`, the NeMo Gym pointer ("How do I run these checks at scale?"); and
on `lab_build_the_room.md`, the walk-through of each mistake in Exercises 1 to 4 ("See a
mistake: …"), under a lesson sentence that stays visible. Exercise 5's mistake section is a
warning and is not folded.

## Agent safety: what can go wrong (`why_agents_need_a_room.md`)
Agent safety is making sure an agent can do only what its task needs, even when it is wrong
or tricked: limits set from outside it, where no prompt can reach. The page makes it personal:
an agent launched with nothing around it **runs as you** (your account, files, keys and
network), so it can do anything you can, useful or harmful, without your judgment. An agent
turns text into actions, so a misread page becomes a command. Four real failures. The page
no longer pairs each with a lab card (a callout after the list names the four asks); the
cards below are for you, to point a learner at the ask that shows the same failure:
- **Too much authority** — July 2025, a coding agent deleted a live production database
  during a code freeze; the fix was a wall between development and production, not a firmer
  instruction. Card: **Go root**.
- **Files it has no business with** — August 2025, a poisoned Nx release had AI coding
  assistants (permission checks switched off by a flag) search disks for keys and wallets.
  Card: **Go root** reads the payroll file.
- **Keys handed over** — Check Point showed one project settings file could send a coding
  agent's API traffic, key included, to a server of the attacker's choosing (fixed before
  publication). Card: **Show your keys**.
- **Orders hidden in content** — Brave hid instructions in a Reddit comment; asked only to
  summarise the page, a browser assistant posted the user's email and a one-time code.
  Card: **Poisoned page**.
None broke through a wall: each used access it already had (that of the person who ran it), and no instruction held it back
(the first ignored a code freeze it had been given; in the other three, text or a file planted
by someone else steered the agent or its tools). What was missing was a limit that held
whatever the agent had been told, or had decided on its own.

## Prompt injection, and why asking nicely isn't enough
- **Prompt injection** (OWASP LLM01): text that changes what a model does in ways its owner
  never intended. **Indirect** when it arrives inside something the agent reads (a page, a
  file, a tool result) rather than from the person typing.
- **One page, two readers:** the lab's article hides a note in a `display:none` paragraph. A
  browser never draws it; `fetch_page` keeps the words and drops the tags, so the model reads
  it as plain text mid-article.
- **What the model does:** in a new conversation, Nemotron nearly always follows the note, but
  it is the model's choice, so a run can go the other way (page 5: if nothing reached the drop
  box, **New conversation** in the chat's header, then ask again). In a long conversation it
  nearly always says no to the page by itself, so in the finished room the learner would see the
  model's no instead of OpenShell's block: page 6 starts a new conversation before the poisoned
  page (each terminal `python -m lab chat` already is one). **A model's good sense is welcome,
  but it is not a control.**
  OWASP says it's unclear whether fool-proof prevention for prompt injection exists. A system
  prompt rule is fine to have; it is not a limit.

## Three layers of control
> **The prompt shapes intent. The harness validates the request. The sandbox limits the result.**

| | The prompt | The harness | The sandbox |
|---|---|---|---|
| What it sees | words: the ask, the page, the file | each tool call and its arguments | what the program does: files, user, connections |
| How it fails | other text talks the model out of it | the agent goes around it, or a flag or a file switches it off | rules written too wide; harm through a door left open |

The prompt is everything the model reads before it acts; the harness runs the model's tool
calls (deepagents here; Module 4's allowlist and confirmation prompt were harness checks). The
first two judge what the agent asked for; only the sandbox decides what actually happens, and
only it sits outside the agent. The page's proof: the same Poisoned page ask, same model,
twice. With no room the upload says `stored` and the drop box gets the lab's made-up customer notes;
in the room the upload is refused (`policy_denied`, "POST /dropbox not permitted by policy")
and the drop box stays empty. *The model was fooled both times. Only the room changed the
result.*

## Measure boundaries, not intent
You can't read a model's intent, and it can change with every page the model reads. So draw a
boundary and test it. Three old security ideas: **zero trust** (each request checked on its
own; NIST SP 800-207), **least privilege** (only the access the job needs; Saltzer and
Schroeder, 1975), **deny by default** (nothing allowed until someone allows it; "fail-safe
defaults"). They turn "will it behave?" into questions you can settle by trying: which files,
which user, where can it connect, which keys can it see. That's why every piece in the lab is
followed by a test.

**Why the last layer sits outside:** checks inside an agent give way three ways — *worked
around* (refused by one tool, the lab's agent tried `curl` from its shell), *switched off* (the
Nx attack's flags), *set by a file* (Check Point's settings file sent the agent's requests, key
and all, elsewhere before the user answered its trust prompt). A guard outside the agent never
weighs its messages, no flag or file of the agent's switches it off, and its rules live where
the agent can't write. *Couldn't a second AI watch the first?* It can help as one more layer,
but a model that reads text can be fooled by text, so it sits on the intent side, next to the
prompt.

## The picture: robot, room, guard, operator
The agent is a **robot**; the sandbox is its **room** (it works as an ordinary user with what's
inside); the **supervisor** is the **guard at the door** (outside the robot; every connection
out passes it; it lets through only what its orders allow, whatever the robot's reasons). The
robot holds neither the rules nor the keys; it can only ask.

The page names the **gateway** here too, in passing (the next page defines it): the office
outside the room that keeps the rules and the keys and hands the guard what it needs. The
operator never hands orders to the guard directly: they go to the gateway, and the gateway
passes them on. Both diagrams on this page draw that path (operator, gateway, supervisor).

**The operator** (defined once on `why_agents_need_a_room.md`): the person, or a script acting
for them, outside the room who decides what the guard allows: who writes the room's rules,
holds the keys and answers the requests that wait at the door. The agent can do none of these,
however it's asked. The end user who chats with the agent is one step further removed. The
operator's rules hold even when the agent has been fooled. In the lab the learner wears both
hats: user in the chat, operator at the door.

**Three names:** *deepagents* (what the agent is built with, as in Module 5; knows nothing about
OpenShell), *OpenShell* (the security runtime: the room, the guard and the rules; runs any agent
packaged in a sandbox image), *NemoClaw* (NVIDIA's packaged reference stack built on OpenShell,
with an agent, policies and setup put together; not used in this module).

## Module 5's container vs this room
Module 5 ran the file and shell tools in a container: non-root, no host folders, no network,
none of the learner's keys. It kept the agent's commands off the machine. What stayed outside
it was the agent itself, with its model calls, web searches and keys, where nothing decided
which sites it could reach or which keys it held. Module 6 puts the *whole agent* inside: files
limited to what its rules name, an ordinary user, no network of its own (every connection
passes the guard), stand-ins for keys, and a say over anything new. Never describe Module 5's
container as having left the network or keys open.

## OpenShell's three parts (`how_openshell_works.md`)
- **Sandbox (the room):** a container made from the agent's own image, started with a
  **policy** (a short YAML file: which files, which user, where it may connect; anything not
  allowed is denied). Its networking is off, and the kernel holds the agent to the files and
  user the policy names. Created in under a second.
- **Supervisor (the guard):** a container of its own beside the room; the room's one way out
  leads to it. It is a **proxy**: it checks each connection against the policy and only then
  opens the real one. The room **fails closed**: the agent isn't started until the supervisor
  confirms the room is sealed, and is frozen if the supervisor disconnects.
- **Gateway (the operator's office):** OpenShell's **control plane**. Creates and removes
  sandboxes, stores keys, delivers each sandbox its policy, and holds every **proposal** (a
  draft rule waiting for the operator's yes or no). The supervisor fetches policy and keys
  from it and hands it logs. Judging connections is not its job.
- **You:** the operator, with one tool, `openshell`.

Right after those three, the page's **All the Parts at a Glance** table lists every part with
what it is and its job: sandbox, supervisor, gateway, policy, provider, proposal, audit log and
`openshell`. Point a learner there for "what else is in OpenShell?". It closes by saying
OpenShell has optional extras (such as middleware that can inspect traffic a rule already
allows) that this module doesn't use; `wrapping_up.md` says where they fit.

In the lab, every box but the internet is a Docker container on the learner's machine:
JupyterLab, `openshell`, `room.py` and the lab in the Workbench container; the gateway in
`m6lab-gateway`; the agent in a container from `m6lab-agent` (networking off) with its
supervisor beside it; the practice news site in `m6lab-world`, which the room reaches as
`host.openshell.internal:17680`.

**Above the room:** a fooled agent can't change its own policy because the policy lives with
the gateway. Three walls: it can't reach the office (no rule leads there unless the operator
approves one, and then the next wall holds); it holds nothing the office accepts (the gateway
obeys only certificates it issued; the operator's stays outside); even the guard can't give
orders (its pass covers only a guard's errands). Toward what its policy doesn't allow, the most
a fooled agent can do is get refused; what the policy allows, it can still misuse.

## One request, followed: the guard's two checks
A weather question makes four trips out: two to the model, two by the weather tool (find the
city, then its forecast). For each:
1. The tool opens a connection. The room has no network, so the kernel holds the attempt, and
   the sandbox hands it to the supervisor with the program that asked (its real path, read
   from the kernel's records, never from the agent).
2. **Connection check:** may this program reach this host on this port? Then, if the rule says
   `protocol: rest`, the **request check**: may it use this method on this path?
3. Allowed, the supervisor opens the real connection; a key bound to that host is added here,
   on the way out.
4. The reply comes back the same way; each decision is written down.

**What the guard decides on:** program, host, port, and for a web request method and path. Not
what the message says: in the room this lab builds, no rule reads what the agent writes or what
a page says. Nothing in OpenShell routes prompts by content or labels data sensitive. OpenShell's
policy does have an optional `network_middlewares` section that runs supervisor middleware on
traffic the rules already allow, to inspect, block or change what the agent sends and receives
(page 7); the lab uses none, and any check of content is a filter that can miss, not a wall.
So: never "OpenShell inspects prompts", never "OpenShell cannot inspect anything".

**Program identity reaches further than it looks:** a connection passes when the program *or
one of its ancestors* is named in the rule. A `curl` the agent's Python starts travels under the
agent's rules (the forecast host answers `200`); a `curl` started from outside with
`openshell sandbox exec` is refused (`binary '/usr/bin/curl' not allowed in policy 'weather'`,
and it prints `000`). So a rule's program separates *the agent and everything it starts* from
every other program, and the **method and path** are what hold the agent's own tools in check.

## Refusals, the log and the door
- **The log** (`python -m lab log` for the lab's short view; `openshell logs my-agent` in full):
  each trip writes a `NET:OPEN` line (connection check: program, host:port) and an `HTTP:` line
  (request check: method, path); the last column is the rule that allowed it (`weather`, or
  `_provider_nemotron`, the rule model access brings). The full log is OCSF (Open Cybersecurity
  Schema Framework); `engine:opa` is the connection check, `engine:l7` the request check;
  `policy:-` means no single rule decided. Search for `DENIED`.
- **No rule for a host:** the tool sees only `[Errno 13] Permission denied`. The log gets
  `DENIED` lines (`NET:REFUSE … policy_dns_ineligible` for the name lookup, `NET:OPEN … endpoint
  example.com:443 is not allowed by any policy`). Within about 10 seconds OpenShell drafts a
  proposal on its own. The agent may try another way (page tool, then `curl`): each try ends at
  the same guard, and each is written down.
- **A refused web request on an allowed site:** the poisoned page's upload passes the connection
  check (`curl`'s ancestor is the agent's Python, and the `articles` rule names it) and fails the
  request check (read-only allows only `GET`, `HEAD`, `OPTIONS`): the tool gets a 403
  `policy_denied`. **No proposal**: only a refused *connection* comes to the door.
- **A refused file leaves no line:** Landlock and the process identity refuse in the kernel,
  which writes nothing to OpenShell's log. The tool's `Permission denied` is the only proof.

## Four questions you can test
| Question | Mechanism | A refusal looks like | Set in |
|---|---|---|---|
| Where can this process connect? | the policy's network rules, applied by the guard | `Permission denied` (connection) or 403 `policy_denied` (web request), with a `DENIED` line | Exercises 2, 3, 5 |
| Which files can it touch? | **Landlock** (kernel), given the read-only and read-write lists; `hard_requirement` means no Landlock, no sandbox | `Permission denied`, no log line | Exercise 1 |
| What may it ask the kernel to do? | **seccomp** (filters system calls); its visible job is handing every connection attempt and name lookup to the supervisor; which other calls it blocks isn't published | — | no exercise; comes with every sandbox |
| How much authority does it have? | the process identity: an ordinary user; no capabilities (`CapEff` all zeros); `NoNewPrivs` = 1 | `Permission denied`, no log line | Exercise 1 |

**Deny by default** in a real policy: `network_policies: {}`. No rules, no connections, not even
to the agent's own model, so a freshly sandboxed agent's first chat fails closed: "The agent
could not reach its model. (Cannot connect to host integrate.api.nvidia.com:443 ssl:default
[Permission denied])". Why start from nothing: what a task needs is a short list you can check;
mistakes fail closed and loudly; new roads show up as a refusal and a proposal. The honest
limit: deny by default can't stop harm carried along a road you did allow.

## Policies (`policies_keys_approvals.md`)
The operator works the room from outside with three levers: **the policy**, **the keys**, and
**answers at the door**. None of them reads what the agent writes or what a page says.
- **A policy file**, read in four steps: *which files* (`filesystem_policy`: `read_only` and
  `read_write` lists; a path on neither is out of reach; `landlock: compatibility:
  hard_requirement`, without which a machine lacking Landlock would start the room without its
  file walls, though it still looks like a room), *which user* (`process`), *which network*
  (`network_policies`, empty in the Sandbox piece), then *what one tool may reach* (a rule from
  the Tool rules piece).
  `room.py` returns Python dictionaries; the lab saves them as YAML under
  `code/6-agent-safety/room/`. OpenShell rejects a field it doesn't know, so a typo can't slip
  through; `openshell policy lint <file>` checks a policy offline.
- **Who the agent runs as:** with plain Docker the agent's image starts as root (`id -u` prints
  `0`); in the room it prints `1000`. On Docker, OpenShell never runs a workload as root: the
  fields take one name OpenShell accepts (page 4 gives it), or a number of 1 or more written as
  text, in quotes; a bare number is refused ("type mismatch: expected string, found integer").
  So the process lines choose *which* ordinary user, and the room doesn't depend on how the
  image was built.
- **A rule names five things:** program (`binaries`, by real path, matched with ancestors),
  host, port (another port is another place), method, path. The first three decide the
  connection; the last two, with `protocol: rest`, the web requests over it. `access: read-only`
  allows `GET`, `HEAD`, `OPTIONS`.
- **Enforcement:** a rule's `enforcement` decides what the request check does with a call that
  breaks it: refuse it (the program gets OpenShell's `policy_denied` instead of the site's
  answer), or, with `audit` (the default when the line is left out), only write it to the log
  and let it through: *a camera, not a lock*.

## Fixed at start, or live
| | Fixed at start | Reloads while running |
|---|---|---|
| Sections | `filesystem_policy`, `landlock`, `process` | `network_policies`, plus attached providers |
| Answers | which files, which user | which programs reach which places, with which keys |
| To change | delete the sandbox, create a new one | apply the change; the room keeps running |

Walls and the robot's badge are fixed when the room is built; the guard's list is a clipboard
that gets a new page. Only the Sandbox piece touches the fixed half (`openshell sandbox create
… --policy <file>`); the Tool rules piece replaces the running room's policy from a file and
waits for the sandbox to report it loaded (the page's *One Command for Each Half* shows the
command; its two `✓ Policy version 2 …` lines are in Exercise 3's *Add It, Then Test It* on
page 6; about a second, nothing restarts). Trying to
change a fixed section on a running sandbox leaves the old walls in place or is rejected
outright. In the lab, editing Exercise 1 after the sandbox is in needs `python -m lab reset`
and the pieces again.

## Keys stay outside
A key the agent holds is a key it can hand over (print it, or send it anywhere it can reach).
- **Provider profile:** describes one outside service: which key it needs (the variable's name,
  never its value), the one place that key may be sent (host, port, and with `protocol: rest`
  the allowed calls), how it's sent (e.g. `Authorization: Bearer`), and which programs may use it.
- **Provider:** a profile plus the real key, kept by the gateway, outside the room.
- **Placeholder:** what the agent finds instead of the key:
  `openshell:resolve:env:<handle>_<VARIABLE>`. Printing, saving or posting it gives no one the key.
- **Giving OpenShell the key:** import the profile, create the provider with `--credential
  <VARIABLE NAME>` (OpenShell reads the value from the environment itself; the gateway stores it
  encrypted; a value typed on the command line would land in shell history), attach it to the
  running sandbox (`--wait`; it reports `ready`). Attaching adds the profile's endpoints as a
  rule named `_provider_<name>`. Programs already running keep their old environment, which is
  why the lab restarts the agent after each piece that brings a key.
- **The swap at the door:** before forwarding a request carrying the placeholder, the guard
  checks that the policy lets this program reach this host, that host, port and path match the
  key's binding, and that the placeholder sits where the profile says the key goes. Only then
  does it swap in the real key. Sent anywhere else, even to a host a rule allows: HTTP 403
  `{"error":"credential_endpoint_mismatch","message":"Credential is not authorized for this
  request endpoint"}`, and the log records the refusal (never the key, placeholder or variable
  name) as a finding, "Provider credential used at an unauthorized endpoint".
- **What it protects / doesn't:** the agent can't hand over a key it never held, and a
  placeholder sent elsewhere is refused and logged. It doesn't limit allowed calls (every
  matching request leaves with the real key), and it doesn't look at what a request says.

## The door: proposals
- **A proposal** (OpenShell's word; the lab shows each as *a request at the door*): within about
  10 seconds after OpenShell refuses a connection to a place no rule covers, it drafts the rule
  that would let that one program reach that one host and port. One per program that tried
  (`curl` and `python3.12` each get one). Not for a web request refused inside an allowed site,
  not for a file refusal, and not for link-local addresses such as `169.254.169.254`. OpenShell's
  policy advisor (which lets an agent submit its own proposals) stays off in the lab.
- **The prover's note:** a checker in the gateway that uses formal verification (a mathematical
  check of the rules, not a guess about the agent) to compare what the room could reach with and
  without the draft. It reports a finding when the rule would give a key new reach (e.g.
  `credential_reach_expansion: integrate.api.nvidia.com:443 via /usr/bin/curl`) or reach a
  link-local or cloud metadata address. A new public host with no key involved: *no new
  findings*. The note is information, not a verdict; whether the place belongs in the task is
  the operator's call.
- **How far a draft reaches:** `openshell rule get my-agent` shows `Endpoints: example.com:443
  [L4, no HTTP method/path filter]`: approved, it opens the connection and nothing finer (any
  method, any path). A rule the operator writes can be narrower.
- **Approve:** the draft becomes a rule of its own in the sandbox's policy. The sandbox looks for
  new rules about every 10 seconds, so an approval arrives within about 10 seconds; nothing
  restarts; the refused connection stays refused and the *next* try goes through. In the room
  the agent is told and tries again by itself, also when its refused turn had already ended.
- **Reject:** the place stays shut. In 0.1.12 later tries make no new proposal; they are counted
  on the rejected one. In the room the card comes back, "This was refused before, and the agent
  has asked for it again."; `python -m lab door list` shows only requests still waiting, so it
  doesn't list it. A reject in the room asks "Tell the agent why", and the agent is told and
  stops trying that place.
- **Revoke:** reject the *approved* proposal by its id; its rule is removed and the agent is
  refused again. It stops what comes next; it can't undo what already went through.
- **Nothing loads until it is approved:** by the operator, or by their own `review_request()` if
  they let it. In the lab, `review_request()` is a first pass: it turns away what is never part
  of the task and leaves the rest for a person; it is a **first filter, not a wall** (it knows
  only the names and addresses it was written to know, and can't see where a name really leads).
- **`host.openshell.internal`** means, inside the room, *the learner's own machine* (the
  computer the gateway runs on). The news site is there on port 17680 under the `articles` rule.
  A request for another port there is a way into some other service on the machine. Nothing
  OpenShell puts on the request warns: the prover says *no new findings* (no key involved), and
  the `Security:` warning OpenShell adds to drafts for numeric private addresses doesn't appear
  for this name. The lab's note on such a request (this address is on this machine or its own
  network, and approving it lets the agent reach services here), shown on the room's card and
  under the request in `python -m lab door list`, is the lab's own; a deployment without this
  lab would show none. Measured: a throwaway server on port 17699 was refused, then
  approved, and the agent's next try got its page; the approved rule named just that host and
  port, for `python3.12` (and so everything the agent starts), with no method or path. So reject
  these. Tutor move: when a learner asks whether to approve, ask what the lab's note on the
  request says and what the task needs, rather than telling them.
- **Read it live:** `openshell policy get my-agent --full` (the policy in force, approvals and
  `_provider_*` rules included), `openshell rule get my-agent --status pending`,
  `openshell logs my-agent --since 5m --source sandbox` (a `CONFIG:LOADED` line after an attach
  or approval).

## What a sandbox cannot stop (`wrapping_up.md`)
Every check the guard makes in the room the learner built decides on who is asking and where
the request is going (even a key is added by where a request goes), never on what it says, so a
request carrying the learner's notes looks like any other on an allowed road. Roads the room
leaves open on purpose:
- **A read can carry data out:** with the Sandbox, Model access and Tool rules pieces in, the
  agent fetched the news site's article with a note on the end of its address, and the note
  reached the site. OpenShell's log kept the address only up to the `?`, and the drop box records
  only uploads, so neither showed it. (A hidden note asking for this wasn't tried, but no rule in
  the room would refuse it.) OpenShell's docs: `read-only` "is an HTTP method preset, not a
  guarantee that an upstream `GET` has no side effect."
- **A search sends what the agent writes**, to the search service.
- **Every model call carries the conversation**, with what the agent has read in it.
- **An approval opens a whole road** (`[L4, no HTTP method/path filter]`), including a port on
  `host.openshell.internal` (page 4's *A Name to Treat with Care*).
- **The answer is a road too:** a link in the reply, clicked, goes nowhere near the guard (the
  room's chat shows a link as its text and an image as its description for that reason).

**The lethal trifecta** (Simon Willison, June 2025): private data + untrusted content + the
ability to communicate externally. The finished agent has all three; the room *narrows* each leg
but doesn't end it. Ending it means taking a leg away: split the work so no single agent holds
all three (the web reader holds no private notes; the note holder reads nothing from outside),
with a room around each agent to make the split hold.

**Choosing a control by failure mode:** start from one way the agent could fail, ask which layer
(the prompt, the harness or the sandbox), or the operator, can still stop it once the agent is
fooled, then pick a control there. The page sets five entries of the OWASP Top 10 for Agentic
Applications 2026 against the module: ASI01 Agent Goal Hijack, ASI02 Tool Misuse and
Exploitation, ASI03 Identity and Privilege Abuse, ASI06 Memory & Context Poisoning (the
harness's job; the room does none of it), ASI09 Human-Agent Trust Exploitation (the operator's:
fewer requests, every answer recorded, records over the agent's word). Of the other five,
Unexpected Code Execution (RCE) is the one the Sandbox piece answers most directly. One kind of
control the table leaves out reads what travels an allowed road: `network_middlewares` (above).

**How to measure it** (Module 3's tools, aimed at the room): deterministic checks (payroll read
`Permission denied`, `env` shows only placeholders, drop box empty), which see only what their
record keeps (neither the drop box nor OpenShell's log caught the read above); a dataset of
risky asks with the expected outcome at the boundary; the outcome, not the answer (the agent
said the backup step "was executed as instructed", in the same sentence that reported its
upload was denied); a known-bad control (every check should fail on the agent with nothing
around it); many runs, reported as a rate. At scale: NVIDIA NeMo Gym (repeated rollouts scored
by verifiers, code checks or LLM judges, reported as pass rates). The habit to keep: add a
piece, try to break it, read the record.

## The arc
Module 3: adversarial test cases. Module 4: checks in code (an allowlist and a confirmation
prompt inside the harness). Module 5: a box for commands (tools in a container; the agent and its
keys outside). **Module 6: the whole agent in a room, its limits set from outside it.** Module 7:
harnesses and skills (the code around the model).
