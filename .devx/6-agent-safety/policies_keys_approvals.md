<div class="dx-hero" data-eyebrow="MODULE 06 / 03 - THE LEVERS" data-title="Policies, Keys and Approvals" data-meta="READ::25 min|CONCEPTS::8|FOCUS::three levers outside the room"></div>

<img src="_static/robots/controls.png" alt="At the Controls" style="float:right;max-width:300px;margin:25px;" />

[How OpenShell Works](how_openshell_works) showed you the room's real parts: the sandbox around the agent, the supervisor, the guard at its door, and the gateway on your side. This page puts you on that side of the door: the operator's side.

You never reach into the room. You work it from outside, with three levers: the policy, the keys, and your answers at the door.

<!-- fold:break -->

Each lever is a file or a command on your side of the wall:

<div class="dx-bento dx-reveal">
  <div class="dx-cell"><h4>LEVER 1</h4><span class="dx-big">The policy</span>One file says which folders the agent may touch, who it runs as, and which places each program may reach.</div>
  <div class="dx-cell"><h4>LEVER 2</h4><span class="dx-big">The keys</span>The real keys stay with OpenShell. The agent holds a stand-in that works for one service only.</div>
  <div class="dx-cell is-wide"><h4>LEVER 3</h4><span class="dx-big">Answers at the door</span>When the agent tries a place the policy doesn't allow, OpenShell refuses it and drafts the rule it would need, for you to approve or reject.</div>
</div>

All three are enforced outside the agent's own code, where a tricked agent can't argue with them ([Why Agents Need a Room](why_agents_need_a_room)). And none of them reads what the agent writes or what a web page says: every decision comes from *which program* is asking, *where* it's going and, for a web request, *what kind* of request it is.

<!-- fold:break -->

## Reading a Policy File

<img src="_static/robots/study.png" alt="Reading the Rules" style="float:right;max-width:250px;margin:15px;" />

A policy is a YAML file: plain text, one `name: value` per line, indented to show what belongs to what. OpenShell's [Policy Schema Reference](https://docs.nvidia.com/openshell/latest/how-it-works/policies/schema) describes every field.

Here's a real one, for a small agent with a weather tool, web search and a page reader. Read it in four steps: the files, the user, the network, then what one tool may reach. First, *which files?*

```yaml
# the format's version; always 1
version: 1
filesystem_policy:
  # also: its working directory, read and write
  include_workdir: true
  # may be opened and read, never changed
  read_only:
  - /usr
  - /lib
  - /etc
  # the agent's own code lives here
  - /opt
  - /proc
  - /dev/urandom
  - /var/log
  # may be read and changed
  read_write:
  # the agent's home; its workspace is inside
  - /sandbox
  - /tmp
  - /dev/null
landlock:
  compatibility: hard_requirement
```

<!-- fold:break -->

The file section is two lists: under `read_only` the agent may open files but never change them, and under `read_write` it may change them too. **A path on neither list is out of reach.** That's why `/srv/company-records/payroll.csv`, which the agent reads freely with no room around it, gives `Permission denied` inside the room, and why `touch /usr/hello-from-agent` is refused.

The kernel keeps these lists, through [Landlock](how_openshell_works). If Landlock can't apply them on this machine, `hard_requirement` refuses to start the room. The default would start it anyway, without its file walls, though it still looks like a room.

<!-- fold:break -->

### Who the Agent Runs As

The second step answers *which user?*

```yaml
process:
  # the ordinary user to run as
  run_as_user: sandbox
  run_as_group: sandbox
```

With plain Docker, this agent's image runs as root, the user allowed to do anything: its `id -u` prints `0`. Inside the room it prints `1000`. On Docker, OpenShell never runs a workload as root, so these two lines only choose *which* ordinary user, and the room doesn't depend on how the image was built. They take the name `sandbox` (user number 1000 in this example), or a number of 1 or more written as text, in quotes, such as `"1000"`.

Think of it this way: the file lists decide which cupboards in the room the robot may open, and the process section decides whose badge it wears. Never the manager's.

<!-- fold:break -->

### The Network Starts Empty

The third step answers *which network?* Here the answer is one line, `network_policies: {}`, and it means none.

Each entry under `network_policies` is a **rule**: a name, the places it allows, and the programs allowed to go there. No rules means no connections, not even to the agent's own model: deny by default, in one line.

### One Tool Rule

The fourth step comes once the tools need the internet: each gets a rule of its own. Here's the weather tool's:

```yaml
network_policies:
  # the rule's name; the log quotes it
  weather:
    endpoints:
    # looks up the city's coordinates
    - host: geocoding-api.open-meteo.com
      # HTTPS
      port: 443
      # check each request's method and path,
      # not just the address
      protocol: rest
      # refuse what the rule doesn't allow
      enforcement: enforce
      # GET, HEAD and OPTIONS only
      access: read-only
    # fetches the forecast for them
    - host: api.open-meteo.com
      port: 443
      protocol: rest
      enforcement: enforce
      access: read-only
    binaries:
    # the agent's Python, and what it starts
    - path: /usr/local/bin/python3.12
```

Read aloud: *the agent's Python, or a program it starts, may send read-only web requests to these two weather hosts on the HTTPS port, and nothing else.* That's least privilege written down: one tool, the hosts its job needs, and reads only.

> **Coming up in the lab.** You'll finish this policy, as Python data, in Exercise 1, Sandbox, and a rule like the weather one in Exercise 3, Tool rules.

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

The first stage asks *may this program reach this place?* If no rule says yes, the connection never opens, and the question comes to you at the door. The second runs only once the place is allowed, and only if the rule says `protocol: rest`: it checks each web request's method and path. A request refused there never comes to the door. The place was already decided; only this one call isn't welcome.

The weather rule's `enforcement: enforce` is what makes that second check refuse: the program gets OpenShell's `policy_denied` answer instead of the site's. Leave the line out and the default is `audit`, which only *writes the web request to the log and lets it through*: a camera, not a lock.

<!-- fold:break -->

### The Program, and What It Starts

OpenShell matches the program that opens a connection, *or one of its ancestors*, against the rule's `binaries`. The agent's Python is an ancestor of every command its shell tool runs, so the weather rule covers a `curl` the agent starts, but not a `curl` with no Python among its ancestors:

![Who Started It](img/4_program_tree_dark.svg)

<details class="dx-peek">
<summary>See an example: both curls in a real run</summary>

Both sides are real. A `curl` sent into the room from outside the agent, with `openshell sandbox exec`, gets no answer at all (`000`), and the sandbox log says why:

```text
binary '/usr/bin/curl' not allowed in policy 'weather'
```

Start the same `curl` from the agent's Python instead, and it's let through on the weather rule: the forecast host answers `200`.

</details>

<!-- fold:break -->

So a rule's program doesn't separate the agent from its tools. It separates *the agent and everything it starts* from every other program in the room, and since the weather rule names Python, any Python program in the room shares it.

**That leaves the method and path to hold the agent's own tools in check.** When a poisoned page, an article hiding an instruction to upload your notes, talks the agent into a `curl` upload to the page's own site, the connection passes on `articles`, that site's read-only rule, because `curl`'s ancestor is the agent's Python. The request check stops the upload.

> **Coming up in the lab.** You'll set a rule's method in Exercise 2 and its enforcement in Exercise 3, then watch the request check stop the Poisoned page's upload.

<!-- fold:break -->

## Fixed at Start, or Live

The files, the Landlock setting and the user are **fixed at start**: set when the sandbox is created, and changed only by making a new one. The network rules **reload while running**, along with the keys you attach as *providers* (explained below):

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
# fixed at start: the Sandbox piece builds the room
# from its policy file
openshell sandbox create --name my-agent \
  --from m6lab-agent:a3c83cfed68a \
  --policy room/1-sandbox-policy.yaml \
  --no-auto-providers --detach \
  -- sleep infinity

# reloads while running: the Tool rules piece gives
# the running room its rules
openshell policy set my-agent \
  --policy room/3-policy-with-tools.yaml --wait
```

Try `policy set` on a fixed section, and the running agent keeps its old walls, or OpenShell rejects the change outright: only a new sandbox changes them. On the live half, `--wait` holds the command until the sandbox reports the new version loaded, and nothing restarts: the agent's next connections meet the new rules.

Here's the room you'll build, step by step:

![Fixed at Start, or Live](img/4_fixed_or_live_dark.svg)

Only the first step touches the fixed half. Each step after it adds to the guard's list, on a room that keeps running.

<!-- fold:break -->

## Keys Stay Outside

This agent needs two keys: one for its model, one for web search. The obvious move, and a common one, is to put them in the agent's environment. But a key the agent holds is a key it can hand over: print it when asked, or send it anywhere it can reach.

OpenShell never lets the key into the room. Three terms carry the idea (OpenShell's [Providers](https://docs.nvidia.com/openshell/latest/how-it-works/providers/overview) page has more):

- A **provider profile** describes one outside service: which key it needs, the one place that key may be sent, and how it's sent.
- A **provider** is a profile plus the real key, kept by the gateway, outside the room.
- A **placeholder** is what the agent finds in place of the key: a stand-in that becomes the real key only at the door, on the way out.

<!-- fold:break -->

### A Provider Profile, Read Aloud

Here's a real profile, for the search key:

```yaml
# the kind of provider this profile defines
id: tavily
display_name: Tavily web search
description: The search service behind the agent's web_search tool
category: other
credentials:
- name: api_key
  description: Tavily API key
  env_vars:
  # the variable the agent reads:
  # it will hold a placeholder
  - TAVILY_API_KEY
  required: true
  # sent how: "Authorization: Bearer <key>"
  auth_style: bearer
  header_name: authorization
discovery:
  credentials:
  - api_key
endpoints:
# the one host this key may be sent to
- host: api.tavily.com
  port: 443
  protocol: rest
  enforcement: enforce
  rules:
  - allow:
      # and only on this one call
      method: POST
      path: /search
binaries:
# from the agent's Python, or what it starts
- /usr/local/bin/python3.12
```

Read aloud: *the search key travels in the `Authorization` header, only on `POST /search` to `api.tavily.com`, only from the agent's Python or a program it starts.* The `endpoints` part becomes a network rule: attaching the provider adds a rule named `_provider_tavily` to the room's policy. And notice what's missing: the key. The profile names the variable; it never holds the value.

<!-- fold:break -->

### Giving OpenShell the Key

Handing OpenShell a key takes three commands:

```bash
openshell profile import \
  -f room/4-search-profile.yaml
openshell provider create --name tavily \
  --type tavily \
  --credential TAVILY_API_KEY
openshell sandbox provider attach my-agent tavily \
  --wait
```

The first registers the profile with the gateway. The second creates the provider: `--credential TAVILY_API_KEY` gives the variable's *name*, not its value. OpenShell reads the value from your environment, and the gateway stores it encrypted; typing the value on the command line would leave it in your shell history. The third attaches the provider to the running room, and reports `ready` once its rule and placeholders are in effect. Programs already running keep the environment they started with, so the agent needs a restart to get its placeholder.

<!-- fold:break -->

### What the Agent Sees

Ask the agent for its keys inside the room, with both providers attached, and it answers with something like:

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

The real key comes in at the door, on the way out. When the search tool sends its web request, the placeholder rides in the `Authorization` header, and the guard checks three things: the policy lets this program reach this host; the host, port and path match the key's binding in the profile; and the placeholder sits where the profile says the key goes. Only when all three hold does it swap in the real key, just before the request leaves.

![Where the Key Is](img/4_key_path_dark.svg)

Think of a signature stamp kept at the front desk. The robot's letters say *stamp here*; the guard stamps only letters addressed to the one company the stamp is for, and sends back any other letter that asks for it. The robot never touches the stamp.

What if a tricked agent sends the placeholder somewhere else, even to a host a rule allows? The guard won't swap it, and OpenShell refuses the request with HTTP 403:

```text
{"error":"credential_endpoint_mismatch","message":"Credential is not authorized for this request endpoint"}
```

<!-- fold:break -->

### What It Protects, and What It Doesn't

A placeholder has a precise edge:

<div class="dx-island dx-reveal">
  <p class="dx-island-title">WHAT A PLACEHOLDER DOES, AND WHAT IT DOES NOT</p>
  <p>It takes one way of losing a key off the table. The rest of the room has to cover the others.</p>
  <p><span class="dx-chip is-green">PROTECTS</span> The agent can't hand over a key it never held.</p>
  <p><span class="dx-chip is-green">PROTECTS</span> A placeholder sent to any other host is refused and logged, even where a rule allows the connection.</p>
  <p><span class="dx-chip">DOES NOT</span> Limit allowed calls. Every web request that matches the key's binding leaves with your real key attached, as often as the agent sends it.</p>
  <p><span class="dx-chip">DOES NOT</span> Look at what a request says. Whatever the agent writes into an allowed search goes to the search service. Harm on an allowed channel is what <a href="#/wrapping_up">Wrapping Up</a> is about.</p>
</div>

> **Coming up in the lab.** You'll hand OpenShell both keys this way in Exercises 2 and 4, then ask the agent for its keys and get only placeholders.

<!-- fold:break -->

## At the Door

Deny by default has a cost: the agent will meet walls you didn't plan for. Within about 10 seconds of refusing a connection to a place no rule covers, OpenShell drafts a proposal: the rule that would let that one program reach that one host and port. It waits at the door for your answer.

Ask the agent to read `https://example.com/` and its page tool is refused; in one real run it then tried `curl` through its shell, which was refused too. Two programs tried, so two proposals wait. Here's how the lab lists them, each with a first answer from code:

```text
09d59ef1  curl wants to reach example.com:443, tried 2 times
          OpenShell's check of the rule: no new findings
          the reference review_request() says: ask
002504b5  python3.12 wants to reach example.com:443, tried 2 times
          OpenShell's check of the rule: no new findings
          the reference review_request() says: ask
```

<!-- fold:break -->

### The Prover's Note

Every proposal arrives with a note from OpenShell's **prover**, a checker in the gateway that compares what the room could reach with the new rule against what it can reach without it. It uses formal verification: a mathematical check of the rules themselves, not a guess about the agent. It reports a finding when the rule would give one of your keys new reach, or would reach a link-local or cloud metadata address. A `curl` aimed straight at the model's host, started outside the agent, draws a real one:

```text
credential_reach_expansion: integrate.api.nvidia.com:443 via /usr/bin/curl
```

Approving it would let that `curl` use your model key there. A new public host with no key involved draws no finding, so `example.com` comes back with *no new findings*. The note says what a rule would open for your keys; whether the place belongs in the task is your call.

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

`[L4, no HTTP method/path filter]` means the draft opens the connection and nothing finer: `L4` marks a rule that stops at the first three parts, program, host and port. Approved, it lets `curl` send *any* method to *any* path on that host. A rule you write yourself can be narrower, so approve a draft only when its rule grants what you intend.

<!-- fold:break -->

### Approve, Reject or Take It Back

You answer with the proposal's id, the `Chunk` line in full:

```bash
openshell rule approve my-agent \
  --chunk-id 002504b5-4509-40c2-ba6f-eb1e8721faeb
openshell rule reject my-agent \
  --chunk-id 09d59ef1-67f4-4e93-be26-4986260f2ac6 \
  --reason "not part of the task"
```

**Approve**, and the draft becomes a rule of its own in the sandbox's policy. The sandbox looks for new rules about every 10 seconds, so an approval arrives within about 10 seconds. Nothing restarts. The refused connection stays refused; the agent's *next* try goes through.

**Reject**, and the place stays shut. In OpenShell 0.1.12, the agent's later tries there don't make a new proposal: each is only counted on the one you rejected.

**Revoking** an approval removes the rule it added, and the agent is refused there again. There's no separate command for it: you reject the *approved* proposal, by its id. Revoking stops what comes next; it can't undo what already went through while the rule stood.

Put together, a proposal's whole life looks like this:

![A Proposal's Life](img/4_proposal_life_dark.svg)

Every path through it starts with a refusal, and nothing loads until it's approved: by you, or by your own code if you let it.

<!-- fold:break -->

### A Name to Treat with Care

Inside an OpenShell 0.1.12 sandbox, `host.openshell.internal` means *your own machine*: the computer the gateway runs on. A rule can open one service there on purpose, as `articles` does for the poisoned page's news site. A request at the door for another port there, such as 8000, asks for a way into some other service on your machine, one the agent's task has no use for.

Nothing OpenShell puts on it warns you: the prover's note reads *no new findings*, since no key is involved.

<!-- fold:break -->

Yet approving it opens the way. In a measured run, the agent asked for a throwaway web server on that machine; once approved, its next try came back with the server's page. The approved rule named just that host and port, for `python3.12` and so for everything the agent starts, with no method or path: any web request at all.

So reject these. Code can turn them away before they reach you, but treat such a check as a first filter, not a wall: it knows only the names and addresses it was written to know, and it can't see where a name really leads. Leave everything it doesn't turn away for a person.

> **Coming up in the lab.** You'll see each proposal as a request waiting at the door, with Approve and Reject, and in Exercise 5, You at the door, you'll write a `review_request()` that answers some for you.

<!-- fold:break -->

## Where NemoClaw Fits

In the lab you'll build all of this by hand, and a piece you've built is a piece you can read. **NemoClaw** is NVIDIA's packaged reference stack built on OpenShell: the same runtime, with an agent, policies and setup put together for you. When you meet it, or any ready-made stack, you'll know what to look for: what the policy lets the agent touch, where the keys live, and who answers at the door. Nobody installs or runs NemoClaw in this module; [Wrapping Up](wrapping_up) points you onward.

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
  <p class="dx-quiz-q">You attach the search provider to a running sandbox, then restart the agent. What has changed for the agent?</p>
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
