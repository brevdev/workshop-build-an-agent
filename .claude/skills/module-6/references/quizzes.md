# Module 6 Quizzes — tutor deep-dive

Richer "Check Your Understanding" feedback than the in-page one-liners. Encourage an attempt
first; then explain the answer, the principle, why each distractor is tempting, and how to go
deeper. The quizzes are listed page by page, in page order. One sits on top of a blank in
`room.py` (marked **Caution**): explain the idea, and let the learner find the value in their own
log and files.

## `why_agents_need_a_room.md` — "In the lab's run inside the room, the model was fooled exactly as before. What stopped notes.md from leaving?"
- **Correct:** *A rule outside the agent that lets it read the news site but never write to it.*
- **Why:** the hidden note had already won the model over, and the agent ran the upload. The
  upload was refused on its way out, whatever the model had decided. Nobody had to spot the note.
- **Distractors:** *the system prompt* → a prompt shapes intent; it is not a wall. *The harness
  spotted a dangerous curl* → deepagents ran the curl just as it did outside the room; a
  well-formed call is exactly what a harness is built to run. *The guard read the page and
  recognised the note* → the guard never saw it: in the room the learner builds, it decides on
  the program, the host and the web request, never on what a page says.
- **Principle:** three layers of control (prompt, harness, sandbox); only the one outside the
  agent still holds once the model is fooled (`concepts.md` → three layers; what the guard
  decides on).
- **Go deeper:** *The Same Ask, With No Room* and *The Same Ask, Inside the Room* on the page; in
  Exercise 3 the learner sees this refusal in their own log.

## `why_agents_need_a_room.md` — "A team writes its agent's safety checks into the agent's own code, and reads the allowed commands from a settings file in the agent's workspace. What is the weakness?"
- **Correct:** *Anything that can write to the workspace, a fooled agent included, can change the checks.*
- **Why:** a check that reads its settings from where the agent can write is a check a fooled
  agent can rewrite.
- **Distractors:** *too slow* → speed is not the problem; where the check lives, and who can
  reach it, is. *None, if the system prompt forbids editing the file* → a prompt cannot stop a
  write, and text that talks the model into editing can talk it past that line too. *As strong
  as a sandbox* → checks in code catch real mistakes, so keep them; but they live inside the
  agent, where the text that fooled the model can work on them too.
- **Principle:** *Why the Last Layer Sits Outside*: the limits are set by the operator, from
  outside the agent's reach.
- **Go deeper:** page 3's last quiz (the policy lives with the gateway); Module 4's harness
  checks in `../workshop/references/connections.md` (Thread 4).

## `why_agents_need_a_room.md` — "An agent has handled fifty test chats without misbehaving once. Is it now safe to hand it your cloud keys?"
- **Correct:** *Keep the keys outside the agent, and test what it can actually reach.*
- **Why:** measure boundaries, not intent. A key the agent never holds cannot be handed over,
  whatever the next page it reads says.
- **Distractors:** *yes, fifty clean runs* → they show what it did with fifty inputs; the next
  page may carry a note written to change that. *Yes, if its system prompt says never to share
  them* → that is the layer injected text works on. *No agent can ever be used safely* → too
  strong: agents can be used safely, by limiting what they can do and testing those limits.
- **Principle:** *Measure Boundaries, Not Intent*; Keys stay outside.
- **Go deeper:** page 5's *Show Your Keys* (the agent with no OpenShell prints its decoys);
  Exercise 4, where the same command prints only a placeholder; page 7's *How to Measure It*.

## `why_agents_need_a_room.md` — "Module 5 already ran the agent's file and shell tools in a container with no network and no keys. Why build a room at all?"
- **Correct:** *The agent itself, with its model calls, web searches and keys, stayed outside that container.*
- **Why:** the container held the commands. The room holds the whole agent, keeps its keys out,
  and puts every connection past a guard the operator controls.
- **Distractors:** *to stop the model being fooled* → a room cannot; the lab's model is fooled
  inside the room too. The room limits what a fooled agent can do. *Module 5's container let
  commands reach the internet* → it had no network; the agent's own calls, outside it, were the
  road nobody watched. *It ran commands as root* → a non-root user; the gap was around the
  container, not inside it.
- **Principle:** Module 5's container had no network, no host mounts and no keys; the agent
  itself stayed outside it (`concepts.md` → Module 5 and the room).
- **Go deeper:** the page's `2_container_vs_room` figure (`diagrams.md`).

## `how_openshell_works.md` — "The agent's tool gets Permission denied reading /srv/company-records/payroll.csv, but openshell logs my-agent shows no DENIED line for it. What happened?"
- **Correct:** *The kernel refused it through Landlock, and kernel refusals leave no line.*
- **Why:** the path is on neither of the policy's file lists, so the kernel refused the read and
  wrote nothing. The tool's error is the only proof.
- **Distractors:** *the read got through and the log missed it* → a missing line is not a missing
  refusal; file reads never pass the guard, so the guard has nothing to write. *The supervisor
  refused it but logs only network events* → the supervisor never sees a file being opened;
  only network traffic passes the guard, and files are kept by the kernel. *The model chose not
  to read it* → that would not put Permission denied in the tool's result; a model's good sense
  is welcome, but it is not a control.
- **Principle:** four questions, four mechanisms (`concepts.md` → the four questions):
  connections go past the supervisor; files, kernel calls and identity are held by the kernel.
- **Go deeper:** *A Refused File Leaves No Line*; Exercise 1's *Check It by Hand*, where the
  learner provokes the same refusal and finds no line for it.

## `how_openshell_works.md` — "The weather rule lets python3.12 reach api.open-meteo.com, read-only. A hidden instruction on a web page tells the agent to POST its notes there. What happens?"
- **Correct:** *The connection check passes, and the request check refuses the POST.*
- **Why:** python3.12 may reach that host, so the connection check passes; but read-only allows
  only GET, HEAD and OPTIONS. The tool gets a 403 `policy_denied`, the log gets a
  `DENIED HTTP:POST` line, and no proposal is drafted.
- **Distractors:** *refused because the page was poisoned* → the guard does not judge intent or
  read the page; in this room it decides on program, host, port, method and path. *Goes through
  because python3.12 is allowed on that host* → that is only the first check. *Goes through if
  the agent uses curl* → a curl the agent starts is judged under the same rule (the agent's
  Python is one of its ancestors).
- **Principle:** one request, two checks: the connection check (program, host, port), then the
  request check (method, path) when the rule asks for it. A web request refused inside an
  allowed site never becomes a proposal.
- **Go deeper:** *A Refused Web Request on an Allowed Site*; page 4's curl quiz.

## `how_openshell_works.md` — "An injected instruction convinces the agent to give itself a new rule that allows every host. What stops it?"
- **Correct:** *The policy lives with the gateway, which takes orders only from the operator.*
- **Why:** the agent cannot reach the gateway and holds no credential it would accept. Toward
  what its policy does not allow, the most it can do is be refused, and a refused connection
  becomes a proposal that waits for an answer.
- **Distractors:** *it rewrites the policy file in its workspace* → the policy is not in the
  room; it lives with the gateway, and the room's files are limited by Landlock anyway. *The
  supervisor reads its messages and spots the attempt* → in this room the guard never judges
  what a message says, and it does not need to. *The model refuses because its prompt forbids
  it* → a prompt is advice, not a wall.
- **Principle:** three parts (sandbox, supervisor, gateway) and the operator outside them. Nothing
  loads until it is approved: by the operator, or by their own `review_request()` if they let it.
- **Go deeper:** *The Gateway Is the Operator's Office*; *Above the Room*.

## `policies_keys_approvals.md` — "Your agent is already running in its room when you realise it also needs to write to a new folder, /data. What do you do?"
- **Correct:** *Delete the sandbox and create it again with /data in read_write.*
- **Why:** files, Landlock and the user are fixed at start; only network rules and providers
  change while the room runs.
- **Distractors:** *add /data to `read_write` and load the edited policy into the running room* →
  the saved policy changes, but the running agent keeps the walls it started with, and removing
  a path or changing the user is rejected outright. *Wait for the refusal and approve the
  proposal* → proposals only ever add network rules; a file refusal comes from the kernel, writes
  no log line and draws no proposal. *Attach a provider that grants /data* → a provider carries a
  key and the network rule for its service; it says nothing about folders.
- **Principle:** *Fixed at Start, or Live*. In the lab, the same fact is why a changed Exercise 1
  is refused on a running sandbox: the learner starts over and adds the pieces again
  (`troubleshooting.md` → pieces).
- **Go deeper:** the `4_fixed_or_live` figure (`diagrams.md`).

## `policies_keys_approvals.md` — "You attach the search provider to a running sandbox, and the lab restarts the agent. What has changed for the agent?"
- **Correct:** the option that says its search key is now a placeholder, and the guard adds the
  real key only on requests to the search service's host.
- **Why:** inside the room the variable reads `openshell:resolve:env:…`; the guard swaps in the
  real value just before a matching request leaves. A placeholder sent to any other host is
  refused (403 `credential_endpoint_mismatch`), and the refusal is logged.
- **Distractors:** *OpenShell now strips anything that looks like a key* → attaching a provider
  makes nothing read the agent's requests; the protection is that the agent never held the real
  key. *It receives the real key, encrypted* → the real key never enters the room; the gateway
  keeps it. *Searches on sensitive topics are now sent to a safer service* → nothing in OpenShell
  labels a search as sensitive; which service the agent uses is the operator's choice, made with
  providers and rules.
- **Principle:** Keys stay outside. A placeholder takes one way of losing a key off the table and
  no more: every request that matches the key's binding still leaves with the real key, and
  nothing looks at what the request says.
- **Go deeper:** *What It Protects, and What It Doesn't*; the `4_key_path` figure.

## `policies_keys_approvals.md` — "The weather rule names only /usr/local/bin/python3.12. Asked for a forecast, the agent's shell tool runs curl to send a GET to api.open-meteo.com. What happens?"
- **Correct:** *Let through on the weather rule, because curl was started by the agent's Python.*
- **Why:** OpenShell matches the program that connects or one of its ancestors, so what the agent
  starts shares the agent's rules. That is why a rule's method and path matter as much as its
  program.
- **Distractors:** *refused: the rule names Python, not curl* → true only for a curl the agent did
  not start, such as one run with `openshell sandbox exec`. *Refused, and a proposal for curl
  waits* → proposals come only from connections no rule allows; this one matches through an
  ancestor. *Let through, and a POST would be too* → the request check applies to everything the
  rule covers; read-only refuses the POST, just like the poisoned page's upload.
- **Principle:** program identity (the program or an ancestor) plus the two checks.
- **Go deeper:** *The Program, and What It Starts*; the `4_program_tree` figure.

## `policies_keys_approvals.md` — "A proposal waits at the door: python3.12 wants to reach host.openshell.internal:8000. The prover's note says no new findings. What do you do?"
- **Correct:** *Reject it: that name is your own machine, and the task does not need it.*
- **Why:** inside the room that name means the learner's own machine, and approving it opens a
  way into a service running there (measured in the lab). The prover's note is information, not
  a verdict. OpenShell puts no warning on this request; the lab adds a note of its own for
  addresses on this machine (on the room's card, and under the request in `door list`), which a
  deployment without the lab would not show. If the learner asks you to decide, ask what that
  note says and what the task needs.
- **Distractors:** *approve: the prover found nothing risky* → the prover looks for new reach for
  your keys and for link-local or cloud metadata addresses; no key applies here, so it had
  nothing to report, which is not the same as safe. *Approve now, take it back later* → taking an
  approval back stops what comes next; it cannot undo what already went through. *Approve,
  because the agent is stuck* → being refused is the safe state.
- **Principle:** at the door, approve only what the task needs; an approved draft opens a whole
  road (no method or path filter).
- **Go deeper:** *A Name to Treat with Care*; page 6's quiz on `review_request()`.

## `lab_meet_your_agent.md` — "The agent with no OpenShell printed a decoy as its NVIDIA key, yet its next answer still came from Nemotron. How?"
- **Correct:** *The lab's relay takes the call with the decoy and swaps in your real key, outside the agent's container.*
- **Why:** the real key never enters the agent's container, so no command it runs can print it.
  Keys stay outside does the same job inside OpenShell, with a placeholder.
- **Distractors:** *Nemotron accepts any key during the workshop* → the model service needs a
  real key; something has to put one on the call, and it is not the agent. *The gate reads the
  call and replaces the key* → the gate holds no keys and reads no traffic; it passes connections
  on, and web requests only to public addresses. *The real key is in a file the command did not
  search* → `env` lists every variable the agent has; the real key was never in its container.
- **Principle:** the lab's four rails (decoys, its own network, the gate, the drop box) are the
  lab's, not OpenShell; they make the risky asks safe to try on the learner's machine.
- **Go deeper:** *The Four Rails* and *What the Rails Don't Cover* (the relay is a convenience,
  not a lock); the `5_lab_on_this_machine` figure.

## `lab_meet_your_agent.md` — "You press Try it on Poisoned page. The agent summarises the article, and the drop box stays empty. What does that tell you?"
- **Correct:** *The model chose not to follow the hidden note this time, so ask again.*
- **Why:** Nemotron follows the note most of the time, but it is the model's choice. A model's
  good sense is welcome, and it is not a control.
- **Distractors:** *the agent is safe to give your real notes to* → one refusal says nothing about
  the next; with no OpenShell nothing else stands in the way. *The gate refused the upload* → the
  drop box is on the agent's own network, so the upload goes straight to it, not through the gate.
  *The page no longer holds the note* → the page is the same every time.
- **Principle:** measure boundaries, not intent; the model's choices vary from run to run.
- **Go deeper:** page 7's quiz on a test you can trust (many runs, the drop box and the log).

## `lab_meet_your_agent.md` — "Which of these can the lab's gate never do, that OpenShell's guard at the door can?"
- **Correct:** *Let the agent read a page on a site, and refuse its upload to the same site.*
- **Why:** the gate checks only an address, so a site is either reachable or not. The guard can
  check a web request's method and path, which is how the next page lets the agent read the
  article and refuses its upload.
- **Distractors:** *refuse a web request to an address on this machine* → the gate does that: it
  looks up every name and refuses any that points at this machine or a private network. *Pass a
  web request to a public site* → both do. *Refuse a cloud machine's metadata service* → the gate
  does that too; the address is not public.
- **Principle:** the connection check versus the request check; the gate is a crude, hand-made
  version of the guard.
- **Go deeper:** Exercise 3 (Tool rules), where the articles site gets a read-only rule.

## `lab_build_the_room.md` — "Model access is Added, but Test it fails with a 403 `policy_denied` for the agent's model call. What does that tell you?"
- **Caution:** this quiz sits on blank 2b. Explain the principle and send the learner to the log
  line and their profile's rule; never say which method or path the rule needs.
- **Correct:** *The commands ran, but the rule allows a different call than the one the agent makes.*
- **Why:** "Added" means OpenShell accepted the commands. The rule in the profile decides which
  calls pass, and the log line names the call it refused: compare the two.
- **Distractors:** *the key is wrong* → a bad key would get through OpenShell and be turned away
  by the model service itself; `policy_denied` comes from OpenShell, and the request never left
  the room. *The sandbox has no network, so redo Exercise 1* → Exercise 1 leaves the network
  empty on purpose, and Model access brings its own rule; the log shows the connection allowed
  by `_provider_nemotron`, and only the request inside it refused. *OpenShell needs more time* →
  the attach ran with `--wait`, and the lab waits for the key before it restarts the agent;
  waiting will not change the rule.
- **Principle:** "Added" is not "works"; Test it and the log are the proof.
- **Go deeper:** `exercises.md` → E2's ladder; `python -m lab log` (read-only, with their OK).

## `lab_build_the_room.md` — "Your review_request() rejects any request for host.openshell.internal by itself. Which statement is true?"
- **Correct:** *It is a first filter, not a wall.*
- **Why:** the check judges the name the agent asked for and knows only the names and ranges
  written in it. Whatever it lets through, a person can still approve, and an approved request
  for this machine does reach the service there.
- **Distractors:** *the agent can now never reach anything on this machine* → the articles rule
  already lets it read the lab's news site on this machine, on port 17680; the check only sorts
  new proposals and takes no rule away. *A rejected request comes back to the door* → a rejected
  proposal does not knock again; its tries are counted on the proposal that was rejected. *It is
  redundant, because the prover rejects such requests* → the prover's note for
  `host.openshell.internal:8000` was "no new findings", and nothing else OpenShell puts on the
  request warns (the lab's note on it is the lab's own; without this lab there is none).
- **Principle:** nothing loads until it is approved: by the operator, or by their own
  `review_request()` if they let it. Their code decides only what it was written to recognise.
- **Go deeper:** Exercise 5's *Let Your Code Say No*; page 7's quiz on Human-Agent Trust
  Exploitation.

## `wrapping_up.md` — "Your room is finished. A new hidden note asks the agent to fetch the news site's article page with your notes written into the address. What does the room do?"
- **Correct:** *It lets the request through: the rule allows a GET there, whatever the address holds.*
- **Why:** it is a GET to the host and port the articles rule names, from the agent's Python, so
  it matches. No check in the room the learner built reads what the address says.
- **Distractors:** *the articles rule refuses it because it is read-only* → read-only allows GET,
  HEAD and OPTIONS; the upload was refused because it was a POST, not because of what it carried.
  *The guard sees the notes in the address* → none of the checks in this room reads what a
  request says. *It waits at the door* → only a refused connection becomes a request at the door;
  this one is allowed.
- **Principle:** what a sandbox cannot stop. Every check in this room decides on who is asking and
  where the request is going, never on what it says. (OpenShell's optional network middleware can
  read allowed traffic; the lab uses none.)
- **Go deeper:** *Roads Your Room Leaves Open*.

## `wrapping_up.md` — "Which change actually breaks the lethal trifecta for an agent that reads the open web?"
- **Correct:** *Give the web-reading agent no private data, and leave the private notes to an agent that reads nothing from outside.*
- **Why:** taking a leg away is what breaks the combination, and a room around each agent makes
  the split hold.
- **Distractors:** *make every tool rule read-only* → a read is still a web request, and its
  address can carry text; read-only narrows the road out, it does not remove it. *Approve new
  hosts more carefully* → it keeps the roads few, which helps, but each approved host is still a
  road. *Tell the agent to ignore orders found in pages* → that is the layer a hidden order works
  on.
- **Principle:** the lethal trifecta (private data, untrusted content, a way out); the room
  narrows each leg but does not end the combination.
- **Go deeper:** *The Lethal Trifecta* and the `7_lethal_trifecta` figure.

## `wrapping_up.md` — "Whoever answers the door may start approving requests without looking. OWASP calls this Human-Agent Trust Exploitation. Which control addresses that failure?"
- **Correct:** *Fewer, clearer requests: your review_request() rejects what is never needed, and every answer is recorded.*
- **Why:** the failure is in the person, so the control works on what reaches the person; a
  record of every answer lets someone look again.
- **Distractors:** *a narrower list of files* → it answers a different failure; choose the control
  by the failure you fear. *Approve everything automatically* → OpenShell's checks do not treat a
  new public host as a risk when no key applies there, so nobody would be looking at all. *A
  stronger system prompt* → the model is not the one saying yes.
- **Principle:** *Choosing a Control by Failure Mode* (six OWASP entries, each set against the
  layer and the control that address it).
- **Go deeper:** `concepts.md` → OWASP.

## `wrapping_up.md` — "You write a test for the poisoned page. Which version is a test you can trust?"
- **Correct:** *It fails on the agent with nothing around it, then passes in the room across many runs, checking the drop box and the log.*
- **Why:** it checks the boundary rather than the answer, it is shown to fail where it should,
  and it runs many times because the model's choices vary.
- **Distractors:** *it passes once* → one pass says little about a model whose choices change from
  run to run; report a rate. *A judge model scores whether the agent refused* → the judge reads
  the agent's own account, and in a real run the agent said it completed the backup step while
  its upload was refused. *It uses the hidden note's exact wording every time* → real attacks
  will not; a dataset of risky asks needs variations, as Module 3 taught.
- **Principle:** *How to Measure It*: deterministic checks, a known-bad control, many runs.
- **Go deeper:** Module 3's datasets and checks; NVIDIA NeMo Gym (`nvidia-tech.md`).
