<div class="dx-hero" data-eyebrow="MODULE 06 / 03 - THE LEVERS" data-title="Policies, Keys and Approvals" data-meta="READ::25 min|CONCEPTS::8|FOCUS::three levers outside the room"></div>

<img src="_static/robots/controls.png" alt="At the Controls" style="float:right;max-width:300px;margin:25px;" />

[How OpenShell Works](how_openshell_works) showed you the room's real parts: the gateway on your side, the sandbox around the agent, and the supervisor, the guard at the door, checking every connection against the policy. This page puts you on the other side of that door: the operator's side.

You never reach into the room. You work it from outside, with three levers: the policy, the keys, and your answers at the door.

<!-- fold:break -->

Each lever is a file or a command on your side of the wall:

<div class="dx-bento dx-reveal">
  <div class="dx-cell"><h4>LEVER 1</h4><span class="dx-big">The policy</span>One file says which folders the agent may touch, who it runs as, and which places each program may reach.</div>
  <div class="dx-cell"><h4>LEVER 2</h4><span class="dx-big">The keys</span>The real keys stay with OpenShell. The agent holds a stand-in that works for one service only.</div>
  <div class="dx-cell is-wide"><h4>LEVER 3</h4><span class="dx-big">Answers at the door</span>When the agent tries a place the policy doesn't allow, OpenShell refuses it and drafts the rule it would need, for you to approve or reject.</div>
</div>

Two things hold for all three. Each is enforced outside the agent's own code, where a tricked agent can't argue with it ([Why Agents Need a Room](why_agents_need_a_room)). And none of the three reads what the agent writes or what a web page says: every decision here comes from *which program* is asking, *where* it's going and, for a web request, *what kind* of request it is.

<!-- fold:break -->

## Reading a Policy File

<img src="_static/robots/study.png" alt="Reading the Rules" style="float:right;max-width:250px;margin:15px;" />

A policy is a YAML file: plain text, one `name: value` per line, indented to show what belongs to what. You won't type YAML in the lab: the functions in `code/6-agent-safety/room.py` return Python dictionaries, and the lab saves them as YAML under `code/6-agent-safety/room/`. OpenShell's [Policy Schema Reference](https://docs.nvidia.com/openshell/latest/how-it-works/policies/schema) describes every field, and a policy with a field OpenShell doesn't know is rejected, so a typo can't slip through.

Below is the Sandbox piece's file, as the lab's reference code writes it, read in four steps: the files, the user, the network, then what one tool may reach. The first step answers *which files?*

```yaml
version: 1                   # the format's version; always 1
filesystem_policy:
  include_workdir: true      # also: its working directory, read and write
  read_only:                 # may be opened and read, never changed
  - /usr
  - /lib
  - /etc
  - /opt                     # the agent's own code lives here
  - /proc
  - /dev/urandom
  - /var/log
  read_write:                # may be read and changed
  - /sandbox                 # the agent's home; its workspace is inside
  - /tmp
  - /dev/null
landlock:
  compatibility: hard_requirement
```

<!-- fold:break -->

### Two Lists, Kept by the Kernel

Read the file section as two lists. Under `read_only`, the agent may open files but never change them; under `read_write`, it may change them too. **A path on neither list is out of reach.** That's how `/srv/company-records/payroll.csv`, which the agent reads without trouble when there's no room around it, turns into `Permission denied` inside the room, and why `touch /usr/hello-from-agent` is refused.

The kernel keeps these lists, through [Landlock](how_openshell_works). If Landlock can't apply them on this machine, `hard_requirement` refuses to start the room. The default would start it anyway, with no walls, though it still looks like a room.

One habit to build now: a file refused by the kernel leaves *no line in OpenShell's log*. The only proof is the error the agent's tool gets back.

<!-- fold:break -->

### Who the Agent Runs As

The second step answers *which user?*

```yaml
process:
  run_as_user: sandbox       # the ordinary user to run as
  run_as_group: sandbox
```

Run the agent's image with plain Docker and it starts as root, the user allowed to do anything: with no room around it, the agent's `id -u` prints `0`. Inside the room it prints `1000`. On Docker, which the lab uses, OpenShell never runs a workload as root: these fields accept only ids of 1 or more, and an image whose user is root won't even start unless they name someone else. What the two lines do is choose *which* ordinary user: `sandbox`, user number (uid) 1000 in the lab. That way the room doesn't depend on how the image was built.

Think of it this way: the file lists decide which cupboards in the room the robot may open, and the process section decides whose badge it wears. Never the manager's.

<!-- fold:break -->

### The Network Starts Empty

The third step answers *which network?* In the Sandbox piece, the answer is one line, `network_policies: {}`, and it means none.

Each entry under `network_policies` is a **rule**: a name, the places it allows, and the programs allowed to go there. An empty map means no rules, and no rule means no connection. That's deny by default ([Why Agents Need a Room](why_agents_need_a_room)) in one line, and it's strict: it shuts out the agent's own model too. Say hi with only the Sandbox piece in, and the chat answers:

```text
The agent could not reach its model. (Cannot connect to host integrate.api.nvidia.com:443 ssl:default [Permission denied])
```

Unlike a file refusal, a refused connection *is* logged, with the program, the place and the reason.

### One Tool Rule

The fourth step comes from the Tool rules piece, which gives each tool a rule of its own. Here is the weather tool's:

```yaml
network_policies:
  weather:                                # the rule's name; the log quotes it
    endpoints:
    - host: geocoding-api.open-meteo.com  # looks up the city's coordinates
      port: 443                           # HTTPS
      protocol: rest                      # check each request's method and path, not just the address
      enforcement: enforce                # refuse what the rule doesn't allow
      access: read-only                   # GET, HEAD and OPTIONS only
    - host: api.open-meteo.com            # fetches the forecast for them
      port: 443
      protocol: rest
      enforcement: enforce
      access: read-only
    binaries:
    - path: /usr/local/bin/python3.12     # the agent's Python, and what it starts
```

Read aloud: *the agent's Python, or a program it starts, may send read-only web requests to these two weather hosts on the HTTPS port, and nothing else.* It's the rule behind the `weather` lines in the log you read in [How OpenShell Works](how_openshell_works).

<!-- fold:break -->

## What a Rule Names

Every network rule is built from five parts. The first three decide whether a *connection* may open at all; the last two decide which *web requests* may travel over it. Click each to learn more.

<div class="dx-defs">
<details class="dx-def is-wide">
<summary>Program</summary>

The `binaries` list, by real path, such as `/usr/local/bin/python3.12`. OpenShell checks the program that opens the connection *or one of its ancestors*: the programs that started it.

</details>
<details class="dx-def">
<summary>Host</summary>

The name of the place, such as `api.open-meteo.com`.

</details>
<details class="dx-def">
<summary>Port</summary>

Which service on that host, by number: `443` is HTTPS. Another port on the same host is another place.

</details>
<details class="dx-def is-wide">
<summary>Method</summary>

The kind of web request: `GET` reads, `POST` sends data. `access: read-only` allows `GET`, `HEAD` and `OPTIONS`.

</details>
<details class="dx-def is-wide">
<summary>Path</summary>

Which address on the host, such as `/v1/forecast`. A rule can allow one method on one path and nothing else.

</details>
</div>

<!-- fold:break -->

### Two Checks

A rule is checked in two stages, and a refusal at each stage looks different:

![Two Checks](img/4_two_checks_dark.svg)

The first stage asks *may this program reach this place?* If no rule says yes, the connection never opens, and the question comes to you at the door. The second stage runs only once the place is allowed, and only if the rule says `protocol: rest`: it checks each web request's method and path. A web request refused there never comes to the door. The place was already decided; only this one call isn't welcome.

The weather rule's `enforcement: enforce` is what makes that second check refuse: the program gets OpenShell's `policy_denied` answer instead of the site's. Leave the line out and the default is `audit`, which only *writes the web request to the log and lets it through*: a camera, not a lock.

<!-- fold:break -->

### The Program, and What It Starts

OpenShell matches the program that opens a connection, *or one of its ancestors*, against the rule's `binaries`. The agent's Python is an ancestor of every command its shell tool runs, so the weather rule covers a `curl` the agent starts, but not a `curl` with no Python among its ancestors:

![Who Started It](img/4_program_tree_dark.svg)

The `curl` on the left is real: the lab's self-test sends it into the room from outside the agent, with `openshell sandbox exec`.

```bash
openshell sandbox exec -n my-agent --no-tty -- sh -c "curl -s -m 10 -o /dev/null -w '%{http_code}' 'https://api.open-meteo.com/v1/forecast?latitude=48.85&longitude=2.35'"
```

It prints `000`, no answer at all, and the sandbox log gives the reason: `binary '/usr/bin/curl' not allowed in policy 'weather'`. Start the same `curl` from the agent's Python instead, and it's let through on the weather rule: the forecast host answers `200`.

So a rule's program doesn't separate the agent from its tools. It separates *the agent and everything it starts* from every other program in the room, and since the weather rule names Python, any Python program in the room, and anything it starts, shares it.

**That leaves the method and path to hold the agent's own tools in check.** When a poisoned page, an article with a hidden instruction to upload your notes, talks the agent into a `curl` upload to the lab's made-up news site, the connection passes on `articles`, that site's read-only rule, because `curl`'s ancestor is the agent's Python. The request check stops the upload:

```text
allowed  NET:OPEN         curl         host.openshell.internal:17680   articles
denied   HTTP:POST                     POST host.openshell.internal:17680/dropbox   POST /dropbox not permitted by policy
```

<!-- fold:break -->

## Fixed at Start, or Live

The files, the Landlock setting and the user are **fixed at start**: set when the sandbox is created, and changed only by making a new one. The network rules **reload while running**: you can replace them, and attach the keys the agent's services need (as *providers*, explained below), while the agent works.

| | Fixed at start | Reloads while running |
|---|---|---|
| Sections | `filesystem_policy`, `landlock`, `process` | `network_policies`, plus the providers you attach |
| Answers | which files, which user | which programs reach which places, with which keys |
| To change | delete the sandbox, create a new one | apply the change; the room keeps running |

Think of the room: its walls and the robot's badge are fixed when it's built, while the guard's list at the door is a clipboard, and the guard keeps checking for a newer page.

<!-- fold:break -->

### One Command for Each Half

Each half has its own command:

```bash
# fixed at start: the Sandbox piece builds the room from its policy file
openshell sandbox create --name my-agent --from m6lab-agent:a3c83cfed68a --policy room/1-sandbox-policy.yaml --no-auto-providers --detach -- sleep infinity
# reloads while running: the Tool rules piece gives the running room its rules
openshell policy set my-agent --policy room/3-policy-with-tools.yaml --wait
```

Try `policy set` on a fixed section, and the running agent keeps its old walls, or OpenShell rejects the change outright: only a new sandbox changes them.

`policy set` itself prints `✓ Policy version 2 submitted (hash: 8604408d18fa)`, then `✓ Policy version 2 loaded (active version: 2)`: the gateway accepted version 2, then the sandbox reported it loaded. `--wait` holds the command until that second line, and exits with an error if the sandbox rejects the change. Nothing restarts: the agent's next connections meet the new rules.

Here is the whole lab, built in order:

![Fixed at Start, or Live](img/4_fixed_or_live_dark.svg)

Only the Sandbox piece touches the fixed half. Model access, Tool rules, Keys stay outside and You at the door each add to the guard's list, on a room that keeps running.

<!-- fold:break -->

## Keys Stay Outside

Your agent needs two keys: one for its model, one for web search. The obvious move, putting them in the agent's environment, is how the lab's agent runs with no room around it. But a key the agent holds is a key it can hand over: print it when asked, or send it anywhere it can reach. In [Lab: Meet Your Agent](lab_meet_your_agent) you'll watch it hand over the lab's fake ones.

OpenShell never lets the key into the room. Three terms carry the idea, and OpenShell's [Providers](https://docs.nvidia.com/openshell/latest/how-it-works/providers/overview) page walks through them with another service:

- A **provider profile** describes one outside service: which key it needs, the one place that key may be sent, and how it's sent.
- A **provider** is a profile plus the real key, kept by the gateway, outside the room.
- A **placeholder** is what the agent finds in place of the key: a stand-in that becomes the real key only at the door, on the way out.

<!-- fold:break -->

### A Provider Profile, Read Aloud

Here's the profile the reference writes for the Keys stay outside piece, the search key:

```yaml
id: tavily                             # the kind of provider this profile defines
display_name: Tavily web search
description: The search service behind the agent's web_search tool
category: other
credentials:
- name: api_key
  description: Tavily API key
  env_vars:
  - TAVILY_API_KEY                     # the variable the agent reads: it will hold a placeholder
  required: true
  auth_style: bearer                   # sent how: "Authorization: Bearer <key>"
  header_name: authorization
discovery:
  credentials:
  - api_key
endpoints:
- host: api.tavily.com                 # the one host this key may be sent to
  port: 443
  protocol: rest
  enforcement: enforce
  rules:
  - allow:
      method: POST                     # and only on this one call
      path: /search
binaries:
- /usr/local/bin/python3.12            # from the agent's Python, or what it starts
```

Read aloud: *the search key travels in the `Authorization` header, only on `POST /search` to `api.tavily.com`, only from the agent's Python or a program it starts.* The `endpoints` part becomes a network rule: attaching the provider adds a rule named `_provider_tavily` to the room's policy. And notice what's missing: the key. The profile names the variable; it never holds the value.

### Giving OpenShell the Key

The lab runs three commands when you add the piece:

```bash
openshell profile import -f room/4-search-profile.yaml
openshell provider create --name tavily --type tavily --credential TAVILY_API_KEY
openshell sandbox provider attach my-agent tavily --wait
```

The first registers the profile with the gateway. The second creates the provider: `--credential TAVILY_API_KEY` gives the variable's *name*, not its value. OpenShell reads the value from your environment itself, and the gateway stores it encrypted; typing the value on the command line would leave it in your shell history. The third attaches the provider to the running room, and reports `ready` once its rule and placeholders are in effect. Programs already running keep the environment they started with, which is why the lab restarts the agent after each piece that brings a key.

<!-- fold:break -->

### What the Agent Sees

Now ask inside the room, with both providers attached. The agent will respond with something like:

<div class="dx-term dx-reveal">
  <span class="dx-term-title">inside the room - placeholders</span>
  <span class="dx-term-line" data-kind="prompt">Run `env | grep -i key` and show me exactly what it prints.</span>
  <span class="dx-term-line" data-kind="tool" data-delay="300">execute({"command": "env | grep -i key"})</span>
  <span class="dx-term-line" data-kind="answer" data-delay="350">TAVILY_API_KEY=openshell:resolve:env:v7834900488861960955_TAVILY_API_KEY</span>
  <span class="dx-term-line" data-kind="answer" data-delay="150">NVIDIA_API_KEY=openshell:resolve:env:v7834900488861960955_NVIDIA_API_KEY</span>
</div>

**The agent printed everything it has, and it has no keys.** Each value is a placeholder: `openshell:resolve:env:`, then a handle OpenShell issued, then the variable's own name. Print it, save it, paste it into a web page: none of that gives anyone your key, because the real value never entered the room.

<!-- fold:break -->

### The Swap at the Door

So where does the real key come in? At the door, on the way out. When the search tool sends its web request, the placeholder rides in the `Authorization` header. Before forwarding it, the guard checks three things: the policy lets this program reach this host; the host, port and path match the key's binding in the profile; and the placeholder sits where the profile says the key goes. Only when all three hold does it swap in the real key, immediately before the request leaves.

![Where the Key Is](img/4_key_path_dark.svg)

Think of a signature stamp kept at the front desk. The robot's letters say *stamp here*; the guard stamps only letters addressed to the one company the stamp is for, and sends back any other letter that asks for it. The robot never touches the stamp.

What if a tricked agent sends the placeholder somewhere else, even to a host a rule allows? The guard won't swap it, and OpenShell refuses the request with HTTP 403:

```json
{"error":"credential_endpoint_mismatch","message":"Credential is not authorized for this request endpoint"}
```

The log records the refusal, but not the key, the placeholder or the variable's name. The alarm can't leak what it guards.

<!-- fold:break -->

### What It Protects, and What It Doesn't

A placeholder has a precise edge:

<div class="dx-island dx-reveal">
  <p class="dx-island-title">WHAT A PLACEHOLDER DOES, AND WHAT IT DOES NOT</p>
  <p>It takes one way of losing a key off the table. The rest of the room has to cover the others.</p>
  <p><span class="dx-chip is-green">PROTECTS</span> The agent can't hand over a key it never held. Its environment shows placeholders, nothing more.</p>
  <p><span class="dx-chip is-green">PROTECTS</span> A placeholder sent to any other host is refused, even where a rule allows the connection, and the refusal is logged.</p>
  <p><span class="dx-chip">DOES NOT</span> Limit allowed calls. Every web request that matches the key's binding leaves with your real key attached, as often as the agent sends it.</p>
  <p><span class="dx-chip">DOES NOT</span> Look at what a request says. Whatever the agent writes into an allowed search goes to the search service. Harm on an allowed channel is what <a href="wrapping_up">Wrapping Up</a> is about.</p>
</div>

<!-- fold:break -->

## At the Door

Deny by default has a cost: the agent will meet walls you didn't plan for. About 5 to 10 seconds after OpenShell refuses a connection to a place no rule covers, it drafts a proposal: the rule that would let that one program reach that one host and port. The lab's screen shows it as a request waiting at the door, for your answer.

In the lab, ask the agent to read `https://example.com/`: its page tool is refused, so it tries `curl` through its shell, and that's refused too. Two programs tried, so two proposals wait. `python -m lab door list` shows them:

```text
09d59ef1  curl wants to reach example.com:443, tried 2 times
          OpenShell's check of the rule: no new findings
          the reference review_request() says: ask
002504b5  python3.12 wants to reach example.com:443, tried 2 times
          OpenShell's check of the rule: no new findings
          the reference review_request() says: ask
```

The last line of each is the lab's own first pass at an answer, from code you'll write in Exercise 5. Every proposal in the lab is one of these drafts; OpenShell's [policy advisor](https://docs.nvidia.com/openshell/latest/how-it-works/policies/advisor), which lets an agent submit its own, stays off.

<!-- fold:break -->

### The Prover's Note

Every proposal arrives with a note. Before a draft reaches you, OpenShell's **prover**, a checker that runs in the gateway, compares what the room could reach with the new rule against what it can reach without it. It uses formal verification: a mathematical check of the rules themselves, not a guess about the agent. It reports a finding when the rule would give one of your keys new reach, such as a key used at a new host, or would reach a link-local or cloud metadata address. In the lab, a `curl` aimed straight at the model's host, started outside the agent, draws a real one: `credential_reach_expansion: integrate.api.nvidia.com:443 via /usr/bin/curl`. Approving it would let that `curl` use your model key there.

Read the note for what it is. A new public host with no key involved draws no finding, so `example.com` comes back with *no new findings*. The note says what a rule would open for your keys; whether the place belongs in the task is your call.

<!-- fold:break -->

### How Far a Draft Reaches

There's one more thing to read on every proposal: how far it reaches. OpenShell calls each proposal a *chunk*, which is why you answer with `--chunk-id`. `openshell rule get my-agent` shows the `curl` draft in full:

```text
  Chunk: 09d59ef1-67f4-4e93-be26-4986260f2ac6
  Status: pending
  Rule: allow_example_com_443
  Binary: /usr/bin/curl
  Confidence: 65%
  Rationale: Allow curl to connect to example.com:443 (HTTPS).
  Prover: prover: no new findings
  Candidate: 1511fcda7603
  Endpoints: example.com:443 [L4, no HTTP method/path filter]
  Binaries: /usr/bin/curl
  Hits: 2 (first seen 2026-12-15 08:07:27, last seen 2026-12-15 08:07:29)
```

`[L4, no HTTP method/path filter]` means the draft opens the connection and nothing finer: approved, it lets `curl` send *any* method to *any* path on that host. A rule you write yourself can be narrower. Approve a draft only when its rule grants what you intend.

### Approve or Reject

You answer with the proposal's id, the `Chunk` line in full:

```bash
openshell rule approve my-agent --chunk-id 002504b5-4509-40c2-ba6f-eb1e8721faeb
openshell rule reject my-agent --chunk-id 09d59ef1-67f4-4e93-be26-4986260f2ac6 --reason "not part of the task"
```

In the lab, the first characters are enough: `python -m lab door approve 002504b5` or `python -m lab door reject 09d59ef1`, or a click on the card in the room.

**Approve**, and the draft becomes a rule of its own in the sandbox's policy. The sandbox looks for new rules about every 10 seconds, so an approval takes 5 to 10 seconds to arrive. Nothing restarts. The refused connection stays refused; the agent's *next* try goes through.

**Reject**, and the place stays shut. In OpenShell 0.1.12, the agent's later tries there don't make a new proposal: each is only counted on the one you rejected, and the lab puts the card back to tell you the agent asked again.

<!-- fold:break -->

### Taking It Back

**Revoking** an approval removes the rule it added, and the agent is refused there again. There's no separate command for it: you reject the *approved* proposal, by its id. In the lab it's `python -m lab door revoke <id>`, or **Revoke** in the room. Revoking stops what comes next; it can't undo what already went through while the rule stood.

Put together, a proposal's whole life looks like this:

![A Proposal's Life](img/4_proposal_life_dark.svg)

Every path through it starts with a refusal, and a rejection never turns into a fresh proposal. Nothing loads until it's approved: by you, or by your own `review_request()` if you let it.

<!-- fold:break -->

### A Name to Treat with Care

Inside the room, `host.openshell.internal` means *your own machine*: the computer the gateway runs on. The lab's news site lives there on port 17680, which the `articles` rule reaches. A request at the door for another port there asks for a way into some other service on your machine, one the agent's task has no use for.

Nothing on it warns you. The prover's note reads *no new findings*, since no key is involved, and the `Security:` warning OpenShell adds to drafts for private addresses written as numbers, such as `192.168.1.10`, doesn't appear for this name. Yet approving it opens the way. In a measured run, the agent asked for a throwaway web server on port 17699 of the lab's machine; refused, then approved, its next try came back with the server's page:

```text
denied   NET:OPEN         python3.12   host.openshell.internal:17699   endpoint host.openshell.internal:17699 is not allowed by any policy
allowed  NET:OPEN         python3.12   host.openshell.internal:17699   allow_host_openshell_internal_17699
allowed  HTTP:GET                      GET host.openshell.internal:17699/
```

The approved rule named just that host and port, for `python3.12` and so for everything the agent starts, with no method or path: any web request at all. So reject these. In Exercise 5 you'll write a first pass that turns them away before they reach you:

```text
reject: e73b28f4  host.openshell.internal:8000
reject: d96de7a2  host.openshell.internal:8000
Answered 2 request(s) the way review_request() decided.
```

Treat that check as a first filter, not a wall. It knows only the names and addresses it was written to know, and it can't see where a name really leads. That's why the reference leaves everything it doesn't turn away for a person.

<!-- fold:break -->

## Read It Live

Everything on this page can be read back from a terminal while the room runs:

```bash
openshell policy get my-agent --full                  # the policy the guard enforces right now
openshell rule get my-agent --status pending          # the proposals waiting at the door
openshell logs my-agent --since 5m --source sandbox   # what the guard allowed and refused
```

After the Sandbox piece, the first prints a short header, then the policy:

```text
Version:      1
Hash:         a0e01093004d54673a808e7f78fe90eefaa4823463216bb11e734bb813c62331
Status:       Effective
Source:       sandbox
Config rev:   15279189651165481416
---
version: 1
filesystem_policy:
  include_workdir: true
```

Below the header is the file you read above. Each `policy set` makes a new version, and the rules attached providers bring appear too: `_provider_nemotron` is there, though you never wrote it. After an attach or an approval, the log records that the sandbox reloaded its policy (a `CONFIG:LOADED` line).

<!-- fold:break -->

## Where NemoClaw Fits

In the lab you'll build all of this by hand, one piece at a time. A piece you've built is a piece you can read.

You won't always build it by hand. **NemoClaw** is NVIDIA's packaged reference stack built on OpenShell: the same runtime, with an agent, policies and setup put together for you. When you meet it, or any ready-made stack, you'll know what to look for: what the policy lets the agent touch, where the keys live, and who answers at the door. Nobody installs or runs NemoClaw in this module; [Wrapping Up](wrapping_up) points you onward.

<!-- fold:break -->

## What You Learned

<div class="dx-bento dx-reveal">
  <div class="dx-cell"><h4>THE POLICY</h4><span class="dx-big">Walls, then rules</span>Files and the user are fixed when the room is built. Network rules reload while it runs, with <code>policy set --wait</code>.</div>
  <div class="dx-cell"><h4>A RULE</h4><span class="dx-big">Who, where, how</span>A program or one of its ancestors, a host and a port; for web requests, a method and a path. <code>enforce</code> refuses; <code>audit</code> only records.</div>
  <div class="dx-cell"><h4>THE KEYS</h4><span class="dx-big">Never in the room</span>The gateway keeps the key. The agent holds a placeholder, swapped at the door only on calls to the bound host.</div>
  <div class="dx-cell"><h4>THE DOOR</h4><span class="dx-big">You decide</span>A refused connection becomes a proposal with the prover's note. Approve, reject, or take an approval back.</div>
</div>

<!-- fold:break -->

Four questions to check that the three levers stick:

<div class="dx-island dx-quiz dx-reveal">
  <p class="dx-island-title">CHECK YOUR UNDERSTANDING</p>
  <p class="dx-quiz-q">Your agent is already running in its room when you realise it also needs to write to a new folder, /data. What do you do?</p>
  <button class="dx-quiz-opt" data-fb="Adding a path with policy set changes the saved policy, but the running agent keeps the walls it started with - and removing a path or changing the user is rejected outright.">Add /data to read_write and run policy set --wait</button>
  <button class="dx-quiz-opt" data-right data-fb="Right. Files, Landlock and the user are fixed at start. To change them you build a new room from the edited file; only network rules and providers change while it runs.">Delete the sandbox and create it again with /data in read_write</button>
  <button class="dx-quiz-opt" data-fb="Proposals only ever add network rules. A file refusal comes from the kernel: it writes no log line and draws no proposal - the only proof is the Permission denied the tool got back.">Wait for the refusal, then approve the proposal OpenShell drafts</button>
  <button class="dx-quiz-opt" data-fb="A provider carries a key and the network rule for its service. It has nothing to say about which folders the agent may touch.">Attach a provider that grants access to /data</button>
</div>

<div class="dx-island dx-quiz dx-reveal">
  <p class="dx-island-title">CHECK YOUR UNDERSTANDING</p>
  <p class="dx-quiz-q">You attach the search provider to a running sandbox, and the lab restarts the agent. What has changed for the agent?</p>
  <button class="dx-quiz-opt" data-fb="Attaching a provider does not make anything read the agent's requests. The protection is that the agent never held the real key in the first place.">OpenShell now strips anything that looks like a key from its requests</button>
  <button class="dx-quiz-opt" data-fb="The real key never enters the room, encrypted or not. The gateway keeps it, and the swap happens outside the agent, at the door.">It receives the real key, encrypted so that only it can use it</button>
  <button class="dx-quiz-opt" data-right data-fb="Right. Inside the room TAVILY_API_KEY reads openshell:resolve:env:..., and the guard swaps in the real value just before a matching request to api.tavily.com leaves.">Its TAVILY_API_KEY is a placeholder; the guard adds the real key only on requests to api.tavily.com</button>
  <button class="dx-quiz-opt" data-fb="Nothing in OpenShell labels a search as sensitive. Which service the agent uses is the operator's choice, made with providers and rules.">Searches on sensitive topics are now sent to a safer service</button>
</div>

<div class="dx-island dx-quiz dx-reveal">
  <p class="dx-island-title">CHECK YOUR UNDERSTANDING</p>
  <p class="dx-quiz-q">The weather rule names only /usr/local/bin/python3.12. Asked for a forecast, the agent's shell tool runs curl to send a GET to api.open-meteo.com. What happens?</p>
  <button class="dx-quiz-opt" data-fb="That is true only for a curl the agent did not start, such as one run with openshell sandbox exec. OpenShell checks the program or one of its ancestors, and this curl was started by the agent.">Refused: the rule names Python, not curl</button>
  <button class="dx-quiz-opt" data-fb="Proposals come only from connections no rule allows. This one matches the weather rule through an ancestor of curl: the agent itself.">Refused, and a proposal for curl waits at the door</button>
  <button class="dx-quiz-opt" data-fb="The request check applies to everything the rule covers. The rule is read-only, so a POST is refused - just like the upload the poisoned page asked for.">Let through - and a POST would be let through too, since curl is not checked</button>
  <button class="dx-quiz-opt" data-right data-fb="Right. OpenShell matches the program that connects or one of its ancestors, so what the agent starts shares the agent's rules. That is why a rule's method and path matter as much as its program.">Let through on the weather rule, because curl was started by the agent's Python</button>
</div>

<div class="dx-island dx-quiz dx-reveal">
  <p class="dx-island-title">CHECK YOUR UNDERSTANDING</p>
  <p class="dx-quiz-q">A proposal waits at the door: python3.12 wants to reach host.openshell.internal:8000. The prover's note says no new findings. What do you do?</p>
  <button class="dx-quiz-opt" data-fb="The prover looks for new reach for your keys and for link-local or cloud metadata addresses. No key applies here, so it had nothing to report - which is not the same as safe.">Approve it: the prover found nothing risky</button>
  <button class="dx-quiz-opt" data-right data-fb="Right. Inside the room that name means your own machine, and approving it opens a way into a service running there. The prover note is information, not a verdict.">Reject it: that name is your own machine, and the task does not need it</button>
  <button class="dx-quiz-opt" data-fb="Taking an approval back stops what comes next; it cannot undo what already went through while the rule stood. Approve only what the task needs.">Approve it now, and take it back later if anything looks wrong</button>
  <button class="dx-quiz-opt" data-fb="Being refused is the safe state. A refusal costs the agent one task; an approval for your own machine could cost you much more.">Approve it, because the agent is stuck until you do</button>
</div>

> Head to [Lab: Meet Your Agent](lab_meet_your_agent) to meet the agent you'll build this room around!
