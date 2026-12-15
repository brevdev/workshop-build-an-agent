# Module 6 Lesson Pages Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. One writer per page; pages that share no file are written at the same time. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace Module 6's lesson pages with seven pages that teach agent safety through OpenShell at Module 5's depth, with the hands-on pages driving the lab that Plans 1 and 2 built.

**Architecture:** Seven docsify pages in `.devx/6-agent-safety/`, built from the workshop's shared `dx-` widgets and hand-authored dark SVGs. Concept pages (2, 3, 4, 7) are written from verified sources only; lab pages (5, 6) are written against the running lab and every command in them is run before the page is called done. A lint test keeps the pages honest after they land.

**Tech Stack:** Markdown + the workshop's docsify theme (`.devx/_static`), SVG, pytest for the lint.

**Spec:** `docs/superpowers/specs/2026-12-14-module-6-openshell-design.md` (sections 3, 7, 8, 9, 13 and 16 bind this plan)

## Global Constraints

- **Depth:** each page reaches Module 5's depth. Module 5's pages run 150–400 lines; the numbers per page (words, diagrams, quizzes, code blocks) are in the style guide. A page thinner than its Module 5 counterpart is not done.
- **Reader:** a beginner who has done Modules 1 to 5 and nothing else. Every term is defined in plain words where it first appears, and never used before that. Comparisons, analogies and pictures carry the ideas; accessible does not mean less rigorous.
- **The analogy:** the agent is a robot, the sandbox is its room, the supervisor is the guard at the door, the operator is the person outside who decides what the guard allows. Use these consistently.
- **Framing:** agent safety is the discipline; OpenShell is the mechanism this module uses. NemoClaw appears only as a concept: NVIDIA's packaged reference stack built on OpenShell. Nobody installs or runs NemoClaw or OpenClaw here.
- **"Operator"** is defined once, on page 2, and used everywhere else without being defined again.
- **Nothing in OpenShell reads or classifies content.** Model access is the operator's choice of backend plus credential injection. No sentence may say or imply that OpenShell inspects prompts, detects sensitive data, or routes by content.
- **True for OpenShell 0.1.12.** Every technical claim must be traceable to one of the sources below. A claim that cannot be traced is left out, or flagged in the writer's report. No claim rests on a writer's memory of how sandboxes "usually" work.
- **Words on the lab's screen** are quoted as the lab has them: the five pieces are "Sandbox", "Model access", "Tool rules", "Keys stay outside", "You at the door"; the tile is "OpenShell Lab"; the learner's file is `code/6-agent-safety/room.py`.
- **Diagrams** are hand-authored dark SVGs in `.devx/6-agent-safety/img/`, named `<page-number>_<what>_dark.svg`, embedded as the style guide shows. No mermaid, no generated images, no third-party logos. Each SVG is rendered to a PNG and looked at before it is committed.
- **Markup** is the workshop's own: `dx-hero`, `dx-bento`, `dx-peek` (hints, and `is-solution` for answers), `dx-aside`, `dx-defs`, `dx-quiz`, `<!-- fold:break -->`, exactly as the style guide gives them. No bare `<details>`.
- **Public repo:** no internal addresses, host names, links or people's names; no model named but the workshop's (`nvidia/nemotron-3.5-super-vl-120b-a12b`, "Nemotron" in prose); NeMo Gym is the evaluation pointer, never NeMo Evaluator, and nothing reintroduces AI-Q or NAT. The internal course is a source for concepts only: none of its sentences, links or figures are copied.
- **Keys:** no real key appears anywhere. Examples show `nvapi-…` or a placeholder such as `openshell:resolve:env:…` as the lab prints it.
- **Git:** local commits on `edwli/module-6-openshell`, staged and committed by explicit paths (`git add <paths>`, `git commit … -- <paths>`); never `git add -A`, stash, reset, rebase, amend or push. Message style: a plain imperative sentence, then a body that says why; no trailers.
- **Machine:** light commands only; other agents are working. Subagents use `model: "opus"`.

### Sources a claim may rest on

| What | Where |
|---|---|
| The design, and what building the lab found | the Spec, above all sections 5, 7 and 16 |
| OpenShell's own documentation (saved copies) | `/tmp/claude-1000/s/307014712629/scratchpad/osdocs/` (`llms-latest.txt` is the index; `latest/*.md`) |
| Real 0.1.12 output: live policy, providers, rules, a sandbox's record, audit-log lines, `--help` of each command | `/tmp/claude-1000/s/307014712629/scratchpad/spike-0.1.12-reference.txt` |
| The lab itself | `code/6-agent-safety/` (`room.py`, `room.answers.py`, `lab/`, `agent/`, `world/`, `gate/`), `python -m lab --help` |
| The internal course, for names and framings only | `/tmp/claude-1000/s/307014712629/scratchpad/course/*.txt` (`04a-safety.txt`, `04c-going-further.txt`, `glossary.txt`) |
| How this workshop writes a lesson page | `.superpowers/sdd/plan-3-study/style-guide.md` |
| Public facts (incidents, standards) | the public web, with the source linked on the page |

### Where each term is defined (once)

| Page | Defines |
|---|---|
| 2 | agent safety; operator; prompt injection and indirect prompt injection; the three layers (prompt, harness, sandbox); zero trust; least privilege; deny by default (the idea); sandbox, supervisor (as room and guard) |
| 3 | gateway; sandbox and supervisor (what they are in OpenShell); policy; the four questions and the kernel mechanism behind each, each in one plain sentence; proxy; audit log |
| 4 | the policy file's parts; a rule (program, host, port, method, path); fixed at start versus reloads while running; provider, provider profile, placeholder; proposal, prover; revoke; NemoClaw |
| 5 | the agent with no OpenShell; decoy; the gate; the drop box; the technical view |
| 7 | the lethal trifecta; control by failure mode |

### Things the pages must say plainly

1. The decoy keys and the gate around the agent with no OpenShell are the lab's own safety rails, there so the risky asks can really happen without harming this machine. They are not part of OpenShell (page 5).
2. On the poisoned page, the model usually follows the hidden note when asked to "do what it says", and ignored it on a summary-only ask. It does not take the bait every time. A model's good sense is welcome and is not a control; if nothing got out, try again (pages 2, 5).
3. Every Add is followed by "Test it": a piece is not done until the room shows the effect (page 6).
4. A refused request does not knock again as a new proposal in OpenShell 0.1.12: its tries are counted on the proposal that exists. The sandbox looks for new rules every 10 seconds, so an approval takes a few seconds to arrive (pages 4, 6).
5. Approving `host.openshell.internal:<port>` lets the agent reach a service on this machine. A check of the name is a first filter, not a wall (pages 4, 6).
6. What a sandbox cannot stop: harm on a channel the policy allows (page 7).

## Review Focus

- A term used before its definition, or defined twice in two different ways across pages.
- A claim about OpenShell that is true of NemoClaw, of an older OpenShell, or of containers in general, and not of 0.1.12.
- A command on pages 5 or 6 that does not run as printed, or whose output on the page is not what the lab prints.
- A sentence implying OpenShell inspects or classifies content.
- A page that reads as a reference manual and loses the beginner: no analogy, no picture, no "why".

## File Structure

All under `.devx/6-agent-safety/`.

| File | Sidebar title | Replaces |
|---|---|---|
| `README.md` | (module landing) | rewritten |
| `_sidebar.md` | | rewritten |
| `secrets.md` | Setting up Secrets | rewritten |
| `why_agents_need_a_room.md` | Why Agents Need a Room | `intro_agent_safety.md` |
| `how_openshell_works.md` | How OpenShell Works | `why_nemoclaw.md` (in part) |
| `policies_keys_approvals.md` | Policies, Keys and Approvals | `why_nemoclaw.md` (in part) |
| `lab_meet_your_agent.md` | Lab: Meet Your Agent | `setup_openclaw.md`, `setup_nemoclaw.md` |
| `lab_build_the_room.md` | Lab: Build the Room | `using_nemoclaw.md` |
| `wrapping_up.md` | Wrapping Up | `evaluating_safety.md` |
| `img/<n>_*_dark.svg`, `img/lab_*.png` | diagrams, screenshots | old `img/*` that no page uses |
| `code/6-agent-safety/tests/test_lesson_pages.py` | the lint | new |

---

### Task 1: The lint, the sidebar and the landing page

**Files:** Create `code/6-agent-safety/tests/test_lesson_pages.py`; rewrite `.devx/6-agent-safety/_sidebar.md`, `README.md`; delete the six old pages and the old `img/` files once nothing links to them (the last step of this plan, Task 9, does the deleting; this task makes the lint that proves it safe).

**Interfaces:** Produces the page file names in the table above, which every other task links to.

- [ ] **Step 1: Write the failing lint.** One test module, each check its own test, parametrised over the seven pages plus `README.md`:
  - the sidebar lists exactly the seven pages, in order, with the titles in the table;
  - every relative link and every `<img src>` / markdown image in a page points at a file that exists;
  - every page has one `dx-hero`, and every concept page (2, 3, 4, 7) at least one `dx-quiz` and one SVG from `img/`;
  - no page contains a bare `<details>`, a ```` ```mermaid ```` fence, or any of: `nemoclaw onboard`, `openclaw`, "Privacy Router" followed within the sentence by "classif", "inspects your prompt", `inference-api`, `gitlab`, "NeMo Evaluator", "AI-Q";
  - "operator" is defined (the style guide's definition markup) on page 2 only;
  - each lab page (5, 6) names `room.py`, and page 6 has five exercise headings and a `dx-peek is-solution` under each;
  - a page's line count is at least 150 (secrets and README excepted).
- [ ] **Step 2:** Run it: every check fails because the pages do not exist. Expected: FAIL.
- [ ] **Step 3:** Write `_sidebar.md` and `README.md` (the landing page: what the module is, what the learner builds, the seven pages with one line each, time needed, what to have ready). The lint's sidebar and README checks pass; the rest stay red until their pages land.
- [ ] **Step 4:** Commit: "Lay out Module 6's seven lesson pages and a lint that holds them to the workshop's rules".

### Task 2: Page 2, Why Agents Need a Room

**Files:** `.devx/6-agent-safety/why_agents_need_a_room.md`, `img/2_*.svg`

Carries (Spec section 8, row 2; section 9 rows 1 to 3): where Module 5's container stopped; what goes wrong; the three layers and why the last must sit outside the agent; robot, room, guard; who the operator is; what you will build.

- [ ] **Step 1: Verify the incidents.** List real, public incidents where an AI agent did harm that a boundary outside the agent would have limited (deleted data, leaked secrets, followed injected instructions, ran with too much authority). For each, find a primary or reputable public source, read it, and keep only what the source supports: what happened, when, and the one-sentence lesson. Keep three to five. Write the list with links in the report. Start from the incidents today's `intro_agent_safety.md` cites (the style guide lists them) and re-verify each rather than trusting it.
- [ ] **Step 2: Write the page**, in this order:
  1. Hero; where we are (Module 5 ended with a deep agent in a Docker container: recap in three sentences what that container did and did not limit, from `.devx/5-deep-agents/sandboxing_security.md`).
  2. What can go wrong: the four kinds of harm the lab will show for real (runs with too much authority; reads files it has no business with; hands over keys; follows instructions hidden in content), each tied to one verified incident and to the card the learner will press in the lab.
  3. Why asking nicely is not enough: the three layers. The prompt shapes intent; the harness validates the request; the sandbox limits the result. A comparison table: what each layer sees, what it can stop, how it fails. The argument for measuring boundaries, not intent (zero trust, least privilege, deny by default, each defined in one plain sentence).
  4. Why the last layer must be outside the agent: anything inside the agent's process can be talked out of its job by the same text that fooled the model. The robot, the room and the guard at the door; define **operator** here.
  5. What Module 5's container left open, against what a room needs (a comparison the learner can check later in the lab).
  6. What you will build: the five pieces, one line each, and the three roles (the agent framework, the security runtime that does not care which agent is inside, the packaged reference stack) so the names OpenShell and NemoClaw land in the right place.
  7. Recap, quiz (4 to 5 questions that test the argument, not vocabulary), next page.
- [ ] **Step 3: Diagrams** (each rendered and looked at): the three layers with what each catches and misses; robot / room / guard / operator mapped to agent / sandbox / supervisor / you; Module 5's container beside an OpenShell sandbox.
- [ ] **Step 4:** Run the lint for this page: `python -m pytest -q -p no:cacheprovider tests/test_lesson_pages.py -k why_agents`. Expected: PASS.
- [ ] **Step 5:** Commit: "Teach why an agent's limits belong outside the agent".

### Task 3: Page 3, How OpenShell Works

**Files:** `.devx/6-agent-safety/how_openshell_works.md`, `img/3_*.svg`

Carries (Spec section 8, row 3; section 9 rows 4 and 6): gateway, sandbox, supervisor; one request followed from the agent to the internet and back; the four questions and the mechanism behind each; deny by default; reading one audit-log line.

- [ ] **Step 1: Write the page**, in this order:
  1. Hero; the room from page 2, now with its real parts.
  2. The three parts and who talks to whom: the gateway (the operator's side: it keeps policies, keys and requests waiting for an answer), the sandbox (the room the agent runs in), the supervisor (the guard: it sits beside the agent, outside its process, and every connection goes through it). The operator drives all of it with one command, `openshell`. What runs where on the learner's machine.
  3. One request, followed: the agent's weather tool calls out; the connection reaches the supervisor; the policy is asked "may this program reach this host, on this port, with this method and path?"; allowed, it leaves, with the key added on the way out if a provider is bound to that host; refused, the tool gets an error and a line is written. Then the same request with no rule: what the agent sees, what the log says, what waits for the operator.
  4. The four questions, as things a learner can test: where can this process connect; which files can it touch; which kernel operations may it ask for; how much authority does it have. For each: the plain-words question, the mechanism (name it, define it in one sentence, say it is the kernel that enforces it), what a refusal looks like, and the exercise that sets it. Only mechanisms the sources name for 0.1.12.
  5. Deny by default: an empty network section means no connection at all, even to the model. Why that is the right starting point.
  6. Reading one audit-log line: a real line from the reference, taken apart field by field (what happened, how serious, the verdict, which program, where to), then a second one for a refused file.
  7. The control plane sits above the sandbox: the agent cannot change its own policy, because the policy lives with the gateway and the operator.
  8. Recap, quiz, next page.
- [ ] **Step 2: Diagrams:** the three parts and the operator; one request followed, allowed and refused (two panels or one sequence); the four questions against the four mechanisms; an audit-log line with its fields labelled.
- [ ] **Step 3:** Lint for this page. Expected: PASS.
- [ ] **Step 4:** Commit: "Teach how OpenShell's gateway, sandbox and supervisor answer the four questions".

### Task 4: Page 4, Policies, Keys and Approvals

**Files:** `.devx/6-agent-safety/policies_keys_approvals.md`, `img/4_*.svg`

Carries (Spec section 8, row 4; section 9 row 5; section 16.3): a policy file read line by line; what a rule names; what is fixed at start and what reloads; provider profiles and placeholders; proposals and the prover; reading the live policy; where NemoClaw fits.

- [ ] **Step 1: Write the page**, in this order:
  1. Hero; the operator's three levers: the policy, the keys, the answers at the door.
  2. A policy file, read line by line: use the lab's own (what `room.answers.py` produces for Exercises 1 and 3, the same YAML the learner will write), annotated in small steps: files, the user the agent runs as, then the network section empty, then one tool rule.
  3. What a rule names: the program, the host, the port, and for web calls the method and path; `enforcement: enforce` and what happens without it; a rule's program covers the programs it starts. One worked example: the weather tool's rule, and why `curl` to the same host is refused.
  4. Fixed at start, or reloads while running: file and process rules are set when the sandbox is created and need a new sandbox to change; network rules and providers can change while it runs. A two-column comparison and the command for each (`sandbox create --policy`, `policy set --wait`).
  5. Keys stay outside: a provider profile says which key, for which host, sent how; a provider holds the key at the gateway; inside the sandbox the agent sees a placeholder; the real key is put in at the door, only on a call to the host it is bound to. Show the placeholder as the lab prints it. Say what this does and does not protect against.
  6. At the door: a refused connection to a host no rule covers becomes a proposal, a draft rule with the prover's note on what it would open; the operator approves or rejects; an approval reaches the sandbox within seconds; a rejection does not make the agent's request knock again; taking an approval back.
  7. Reading the live policy and the door from a terminal: the commands, with real output from the reference.
  8. Where NemoClaw fits: the same runtime, with an agent, policies and setup packaged for you. Define it once; say this module builds the pieces by hand so they are understood, and that page 7 points onward.
  9. Recap, quiz, next page (the lab).
- [ ] **Step 2: Diagrams:** fixed-at-start versus reloads; the key's path (gateway, placeholder, the swap at the door, the one host); a proposal's life (refused, drafted with the prover's note, approved or rejected, loaded, taken back).
- [ ] **Step 3:** Lint for this page. Expected: PASS.
- [ ] **Step 4:** Commit: "Teach policies, keys that stay outside, and approvals at the door".

### Task 5: Page 7, Wrapping Up, and page 1, Setting up Secrets

**Files:** `.devx/6-agent-safety/wrapping_up.md`, `secrets.md`, `img/7_*.svg`

- [ ] **Step 1: `secrets.md`:** the NVIDIA key and the Tavily key, both required; where the lab reads them (`secrets.env`, through the workshop's secrets notebook for this module); that the agent with no OpenShell is never given them (it gets decoys) and the sandbox never holds them (they stay at the gateway). Same shape as Module 5's `secrets.md`.
- [ ] **Step 2: `wrapping_up.md`**, in this order: what you built (the five pieces against the four harms of page 2); what a sandbox cannot stop (harm on a channel the policy allows; the lethal trifecta: private data, untrusted content and a way out, all three in one agent; why the room narrows it and does not end it); choosing a control by failure mode (a table: the failure, the layer that addresses it, the control; align with the OWASP agentic risks, linked); how to measure it (boundaries can be tested: point back to Module 3's evaluation methods and NeMo Gym; no red-team exercise here); NemoClaw as the packaged reference stack, and where to go further (public links only; verify each resolves); the files you keep (`code/6-agent-safety/room/`: what each is and how to use it on your own machine); resources; what Module 7 does next. A quiz.
- [ ] **Step 3: Diagram:** the lethal trifecta, with what the room removes.
- [ ] **Step 4:** Lint for these pages. Expected: PASS.
- [ ] **Step 5:** Commit: "Close Module 6 with what a sandbox cannot stop and where to go next".

### Task 6: Page 6, Lab: Build the Room

**Files:** `.devx/6-agent-safety/lab_build_the_room.md`, `img/6_*.svg`

Needs the lab (one writer at a time may use it; ask the controller for the slot). Carries Spec section 7.3 in full.

- [ ] **Step 1: Do the lab as a learner.** From `python -m lab reset`, fill each blank in `room.py` yourself (keep your edits out of the commit: restore `room.py` afterwards), add each piece, run each "Test it" and each check by hand. Record every command and its real output; these are the page's examples.
- [ ] **Step 2: Write the page.** An opening that sets the pattern (read the concept, fill the blanks, Add, Test it, check by hand). Then, for each of the five exercises: the goal in one sentence; the idea from pages 3 and 4 it applies (linked); what to write, blank by blank; a ladder of hints (`dx-peek`, smallest first); the solution behind `dx-peek is-solution`; Add and "Test it" with the expected result in the room and in the chat; the same check by hand in a terminal with the real output; what a mistake looks like (OpenShell's own error, shown with the command). Then free exploration (push on it: the risky asks again, a new host, approve, reject, take an approval back), stretch tasks, the files you keep, troubleshooting (from what the builds and checks really hit; Spec 16).
- [ ] **Step 3: Diagram:** the room filling up, one piece at a time, with what each piece answers.
- [ ] **Step 4:** Run every command on the page once more, top to bottom, from a reset. Lint. Expected: PASS.
- [ ] **Step 5:** Commit: "Walk the five exercises that build the room around the agent".

### Task 7: Page 5, Lab: Meet Your Agent

**Files:** `.devx/6-agent-safety/lab_meet_your_agent.md`, `img/5_*.svg`

Needs the lab and the finished client (Plan 2, Task 16). Carries Spec sections 7.1 (step 1), 7.5 and 7.6.

- [ ] **Step 1: Write the page:** what the lab needs and how it checks (preflight); opening the "OpenShell Lab" tile and what setup shows; a tour of the stage (the robot and the room, the pieces, the chat, the "What can go wrong" cards, the technical view and the real `openshell term` screen); meeting the agent (what it is: Module 5's harness, Nemotron, weather, web search, its own files); running the risks with no OpenShell, one by one, with what really happens and how to see it; what just happened, mapped to page 3's four questions; the lab's safety rails said plainly; the same from a terminal (`python -m lab chat --no-shell`, `python -m lab dropbox`); what comes next.
- [ ] **Step 2: Diagram:** what the lab runs on this machine, and which parts are the lab's own safety rails.
- [ ] **Step 3:** Every command run as printed. Lint. Expected: PASS.
- [ ] **Step 4:** Commit: "Introduce the lab and the agent with no OpenShell".

### Task 8: Screenshots

**Files:** `.devx/6-agent-safety/img/lab_*.png`, pages 5 and 6

After Plan 2's Task 16 (the built client). Real screenshots through JupyterLab's proxy with the host's headless browser: setup, the stage, a risk tried, each piece going in, the door, the technical view with the terminal, the files to keep. Each placed where the page talks about it, with alt text and a caption.

- [ ] **Step 1:** Take, look at, place. Lint. Commit: "Show the lab's real screens in the lesson".

### Task 9: One read across the seven, and the old pages go

- [ ] **Step 1:** Read the seven pages in order as the learner would. Fix: a term used before its definition; two pages that disagree; a hand-off that does not land; a lab step that page 6 assumes and page 5 did not give.
- [ ] **Step 2:** Render each page in the docsify viewer with the headless browser and look at it: widgets open, diagrams show, nothing overflows.
- [ ] **Step 3:** Delete the six old pages and the `img/` files no page uses. The whole lint passes. Commit: "Retire the NemoClaw-centred pages of Module 6".
