# Module 6 Diagrams — tutor reference

Help a learner read the agent-safety figures. Diagrams in `.devx/6-agent-safety/img/`
(hand-authored dark SVGs, named `<page>_<subject>_dark.svg`). Every figure uses the same
colours: green is allowed, amber is refused, and the robot/room/guard/operator picture holds
throughout. Ask what the learner sees first; then walk the figure. Some figures show hosts,
names and commands that are also the values of blanks (the search service's host, the key's
variable, a policy subcommand): use them to explain the idea, never to hand over a blank's
answer (SKILL.md rule 1).

Pages 5 and 6 also show twelve screenshots of the lab (`lab_*.png`, in the same folder), each
with a caption that says what to see in it: start from the caption. One, after Add on Sandbox,
shows the YAML and the command the learner's code returned, which hold the values of blanks:
the same rule applies.

## 2_two_readers (`2_two_readers_dark.svg`, `why_agents_need_a_room.md`)
- **Depicts:** the lab's article as the server sends it, with a `display:none` paragraph holding
  a note for AI assistants; then two readers: a person in a browser (styles applied, no note on
  the screen) and the agent via `fetch_page` (text, no styles: the model reads the note as words).
- **Takeaway:** indirect prompt injection needs no trick: the same page reads differently to a
  person and to a model. Nobody has to spot the note for the room to hold.

## 2_three_layers (`2_three_layers_dark.svg`, `why_agents_need_a_room.md`)
- **Depicts:** text coming in (an ask, a page, a file) passing *the prompt* (shapes intent),
  *the harness* (validates the request), *the sandbox* (limits the result), with what each
  catches and misses. The first two sit inside the agent ("a fooled agent can get around
  these"); the sandbox sits outside ("a fooled agent can't change it").
- **Takeaway:** the prompt misses text that reads as an order; the harness misses a well-formed
  call made for the attacker; the sandbox misses only harm through a door its rules left open.

## 2_robot_room_guard (`2_robot_room_guard_dark.svg`, `why_agents_need_a_room.md`)
- **Depicts:** the sandbox as the room (its own files, an ordinary user, no network) with the
  agent (the robot) inside; the supervisor (the guard at the door, not part of the agent) on
  every connection out; allowed places (model, weather, search) vs anything else (a new host,
  an upload). Below the room, the control path: the operator (decides what the guard allows,
  answers at the door) sends "your orders" to the gateway (the operator's office, keeps the
  rules and keys), and the gateway hands "rules, keys" up to the supervisor. No line runs
  from the operator straight to the guard.
- **Takeaway:** the module's fixed picture: the guard follows the operator's rules, not the
  robot's reasons; those rules reach the guard through the gateway.

## 2_container_vs_room (`2_container_vs_room_dark.svg`, `why_agents_need_a_room.md`)
- **Depicts:** top, Module 5: a container around the file and shell tools (non-root, no
  network, no host files, no keys), while the agent, its model calls, web tools and API keys
  sit outside it with the whole internet in reach. Bottom, Module 6: the whole agent in the
  room, stand-ins instead of keys, every connection through the guard; outside the room, the
  operator gives orders to the gateway (the operator's office), which hands the guard its
  rules and keys.
- **Takeaway:** Module 5 boxed in the commands; Module 6 boxes in the whole agent and puts a
  guard on its door. (Module 5's container itself had no network and no keys: what it left open
  was the agent outside it.)

## 3_three_parts (`3_three_parts_dark.svg`, `how_openshell_works.md`)
- **Depicts:** the operator (the `openshell` command, in the Workbench container) → the
  gateway (`m6lab-gateway`: policy, keys, proposals) → the supervisor (its own container) → the
  internet; the agent (`python3.12`, user 1000) in the room, with no network of its own. The
  amber line is the road the room doesn't have: none of its rules leads to the gateway.
- **Takeaway:** `openshell sandbox create` starts the room and its guard together; the office
  that keeps the rules is out of the room's reach.

## 3_one_request (`3_one_request_dark.svg`, `how_openshell_works.md`)
- **Depicts:** the weather tool's first trip twice. With the weather rule: connection check
  (program, host, port: yes, rule `weather`) then request check (method, path: `GET
  /v1/search`, read-only: yes), two `ALLOWED` log lines. With no rule for the host: the tool
  gets `[Errno 13] Permission denied`, the request check is never reached, two `DENIED` lines
  (`NET:REFUSE`, `NET:OPEN`), and at the gateway, "within about 10 seconds, a proposal waits
  for your answer".
- **Takeaway:** same program, same request; the only difference is a rule in a file the agent
  can't see, held by an office it can't reach.

## 3_four_questions (`3_four_questions_dark.svg`, `how_openshell_works.md`)
- **Depicts:** four columns: *where can it connect?* (network rules, decided by the supervisor;
  `Permission denied` or 403 `policy_denied`; a `DENIED` line; Exercises 2, 3, 5), *which files?*
  (Landlock; `Permission denied`; no line; Exercise 1a), *what may it ask the kernel?* (seccomp:
  hands each connection to the guard; comes with every sandbox), *how much authority?* (process
  identity: user 1000, no capabilities; no line; Exercise 1b).
- **Takeaway:** read the bottom rows: only a refusal at the guard leaves a line in the audit
  log. A file or identity refusal shows up only as the tool's error.

## 3_audit_line (`3_audit_line_dark.svg`, `how_openshell_works.md`)
- **Depicts:** one `openshell logs my-agent` line split into fields: when, who wrote it
  (sandbox or gateway), format (OCSF), what happened (`NET:OPEN`), how serious (INFO, MED,
  HIGH), verdict (ALLOWED/DENIED), which program (real path and process id), where to (host and
  port), which rule and which check (`policy:-` = no single rule; `engine:opa` = connection
  check, `engine:l7` = request check), and why. The example is the agent's first, refused call
  to its model with only the Sandbox piece in.
- **Takeaway:** search for `DENIED` to find refusals; use the rule name to trace an `ALLOWED`
  line to what let it through.

## 4_two_checks (`4_two_checks_dark.svg`, `policies_keys_approvals.md`)
- **Depicts:** check 1 (connection: program or an ancestor, host and port) then check 2 (web
  request: method and path, only with `protocol: rest`). Two refusals: *no rule covers it*
  (`python3.12 → example.com:443`: refused, logged, comes to the operator at the door) and
  *place allowed, call refused* (`curl → POST /dropbox` under `articles`: `policy_denied`,
  logged, nothing comes to the door).
- **Takeaway:** a refused connection comes to the door; a web request refused inside an allowed
  place does not.

## 4_program_tree (`4_program_tree_dark.svg`, `policies_keys_approvals.md`)
- **Depicts:** two process trees reaching `api.open-meteo.com:443` with `curl`. Left: started
  from outside the agent with `openshell sandbox exec` → refused (`binary '/usr/bin/curl' not
  allowed in policy 'weather'`). Right: started by the agent's `python3.12` through its shell
  tool → allowed, because an ancestor is named in the rule.
- **Takeaway:** a rule's program covers the agent *and everything it starts*, so method and path
  are what hold the agent's own tools in check.

## 4_fixed_or_live (`4_fixed_or_live_dark.svg`, `policies_keys_approvals.md`)
- **Depicts:** left, fixed at start: `sandbox create --policy` sets files, Landlock and the
  user; to change them, delete and create anew. Right, reloads while running, in the lab's
  order: no rules yet (`network_policies: {}`) → + Model access (`provider attach --wait`) →
  + Tool rules (a policy reload, `--wait`; the figure names the subcommand, which is also blank
  3c) → + Keys stay outside (`provider attach --wait`) → + example.com (`rule approve`, one
  approval at the door). The same room throughout; nothing is rebuilt.
- **Takeaway:** only the Sandbox piece touches the fixed half; the other four add to the guard's
  list on a running room.

## 4_key_path (`4_key_path_dark.svg`, `policies_keys_approvals.md`)
- **Depicts:** the real `TAVILY_API_KEY` in `secrets.env` → `provider create` → the gateway
  (kept encrypted, outside the room). Inside, the agent's `TAVILY_API_KEY` holds
  `openshell:resolve:env:v…_TAVILY_API_KEY`. The supervisor swaps in the real key only on a
  request bound for `api.tavily.com`; sent to another host a rule allows → 403
  `credential_endpoint_mismatch`.
- **Takeaway:** the real value never enters the room. A placeholder printed or posted gives
  nothing away.

## 4_proposal_life (`4_proposal_life_dark.svg`, `policies_keys_approvals.md`)
- **Depicts:** `python3.12 → example.com:443` tries a new host → refused (the tool gets
  `Permission denied`) → proposal drafted (within about 10 seconds, with the prover's note) →
  the operator decides, approve or reject, by the proposal's id → approved, loaded within about
  10 seconds (the next try goes through) or rejected (stays refused; new tries only counted);
  an approval can be taken back (reject the approved id: refused again).
- **Takeaway:** the figure's own footer: "Nothing loads until it's approved: by you, or by your
  own review_request() if you let it. A rejection never becomes a fresh proposal. After an
  approval, the agent's next try goes through."

## 5_lab_on_this_machine (`5_lab_on_this_machine_dark.svg`, `lab_meet_your_agent.md`)
- **Depicts:** *This machine*, with the lab's own safety rails numbered 1 to 4. In the
  *Workbench container*: JupyterLab and the lab (your files, your terminal, `secrets.env`),
  OpenShell's gateway (running, with no sandbox yet: the next page fills it), and the relay
  (holds your real keys and swaps them in on the agent's model and search calls, rail 1).
  On *its own network* (rail 2), which reaches only the gate and the outside world: *your agent*
  (no OpenShell around it, runs as root, holds decoy keys, rail 1), *the gate* (public addresses
  only, no keys, no privileges, rail 3) and *the outside world* (a news page and the drop box, in
  a container on this machine, rail 4: page in, notes out). The gate passes *your chat* in; web
  requests leave through it to *the public internet* (any public site, and the model and search
  services), the real key added on the way; the amber line is what the gate refuses (this
  machine or a private network).
- **Takeaway:** the rails are the lab's, not OpenShell, and exist only for the agent with no
  OpenShell: they keep the demonstration safe for the machine, not the agent safe. The gate
  checks only that an address is public; the guard can also check program, method and path.
  Rails 1 and 3 preview Keys stay outside and the guard at the door.

## 6_room_filling (`6_room_filling_dark.svg`, `lab_build_the_room.md`)
- **Depicts:** five steps of the same sandbox, `my-agent`, filling up: Sandbox (which files,
  which user, no network: *Say hi: refused*), Model access (*Say hi: answers*), Tool rules
  (*Weather: works*), Keys stay outside (*Search: works*), You at the door (*New host: waits*).
  The newest piece is marked, later ones not built yet, and each step shows what Test it found.
- **Takeaway:** the order of the exercises, and that every piece is followed by its test.

## 7_lethal_trifecta (`7_lethal_trifecta_dark.svg`, `wrapping_up.md`)
- **Depicts:** the three legs in the finished room. *Private data:* still there, its notes in
  `/sandbox/workspace` and what the learner tells it in chat; refused, files outside its lists
  (`payroll.csv: Permission denied`) and the real API keys (it holds only placeholders).
  *Untrusted content:* still there, the news site (poisoned page too) and search results;
  refused, pages from other hosts until approved. *A way out:* still there, a GET whose address
  carries text, a search query, each call to its model (it carries the chat so far), a host
  approved at the door (any method, any data), and its answer to the learner (a link they might
  click); refused, the upload to the news site (`POST /dropbox not permitted`) and a host no
  rule names (it waits at the door).
- **Takeaway:** the room narrows each leg but all three still meet in one agent; read it from
  the amber boxes up. Ending the trifecta means taking a leg away (split the work).
