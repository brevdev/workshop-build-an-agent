# Module 6 Workshop Integration Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Tasks 1 to 4 share no file and may run at the same time; Task 5 needs the lesson pages; Task 6 is last. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the rest of the workshop agree with the new Module 6: the launcher opens the OpenShell Lab, the container can run it, health and reset know it, other modules and the tutor skills describe it, and nothing of the NemoClaw-centred module is left behind.

**Architecture:** No new mechanism. Each task edits one group of files that the others do not touch, and ends with the tests that guard that group. The exact places, with line numbers and quotes, are in the inventory (scratch, not committed): `.superpowers/sdd/plan-4-study/inventory.md`; its section numbers are given per task. Line numbers there are from a snapshot at `ab8f87c`: find each place by its quoted text.

**Tech Stack:** YAML, bash, Python (pytest), Markdown, the skills' sync script.

**Spec:** `docs/superpowers/specs/2026-12-14-module-6-openshell-design.md` (sections 7.6, 7.7, 10, 11, 12)

## Global Constraints

- The module is about agent safety; OpenShell is its mechanism; NemoClaw is named only as the packaged reference stack built on OpenShell. Nothing in the workshop tells a learner to install or run NemoClaw or OpenClaw for Module 6, and nothing says a learner did so.
- "Operator" is the one word for the person outside the sandbox. Nothing says OpenShell reads or classifies content; "Privacy Router" does not appear as a thing Module 6 teaches.
- The lab's names, used exactly: tile "OpenShell Lab"; learner file `code/6-agent-safety/room.py`, reference `room.answers.py`; pieces "Sandbox", "Model access", "Tool rules", "Keys stay outside", "You at the door"; lesson pages `secrets.md`, `why_agents_need_a_room.md`, `how_openshell_works.md`, `policies_keys_approvals.md`, `lab_meet_your_agent.md`, `lab_build_the_room.md`, `wrapping_up.md`.
- Both keys are required for Module 6: the NVIDIA key and the Tavily key.
- The lab needs Linux 6.2 or newer and Docker Engine 28 or newer on the host. OpenShell is pinned to 0.1.12 by version and checksum (`code/6-agent-safety/lab/settings.py`).
- Other modules change only where their text hands off to Module 6 or refers back to it.
- Skills are edited in `.claude/skills/` and regenerated with `bash .agents/sync-codex-skills.sh`; `--check` must pass; `.agents/skills/` is never edited by hand. A file removed from `.claude/skills/` is removed from `.agents/skills/` with `git rm` (the script does not delete).
- The tutor rules stay: guide, do not solve; never reveal answer keys. `room.answers.py` is an answer key.
- NeMo Gym is the evaluation pointer, never NeMo Evaluator; nothing reintroduces AI-Q or NAT. No internal names, links or people. No real key anywhere.
- Only what the lab created is ever stopped or removed. The owner's own gateways, sandboxes, model server and proxy on this host are never touched.
- Git: local commits on `edwli/module-6-openshell`, staged and committed by explicit paths; never `git add -A`, stash, reset, rebase, amend or push. Message: a plain imperative sentence, then a body that says why; no trailers.
- Machine: light commands only while other agents work; never stop, restart or rebuild the Workbench container except in Task 6, and then only when no other agent is running. Subagents use `model: "opus"`.

## Review Focus

- A place that still tells a learner they installed, ran or will run OpenClaw or NemoClaw in Module 6 (Module 7's text and exercise comments above all).
- A test that passed only because an old file was still on disk (`__pycache__`, ignored folders): the suites must pass from a fresh clone.
- The pin of the OpenShell CLI in `postBuild.bash` drifting from `lab/settings.py`.
- A Health row that turns red on a machine where the module simply has not been started.
- A skill file in `.agents/skills/` that no longer has a source in `.claude/skills/`.

## File Structure

| Task | Files (nobody else's) | Inventory |
|---|---|---|
| 1 | old files under `code/6-agent-safety/` (code, `policies/`, `scripts/`, `test_data/`, five old tests); `code/workshop_support/blanks.py`; `tests/test_workshop.py`; `tests/e2e/*`; `.claude/skills/module-6/references/exercises.md` and its mirror | 1.1–1.3, 3.1, 4.1–4.4 |
| 2 | `jp_app_launcher.yaml`, `apt.txt`, `postBuild.bash`, `requirements.txt`, `variables.env`, `.project/spec.yaml`, `.project/brev.nvwb-startup.sh`, `code/6-agent-safety/tests/test_container_setup.py` (new) | 2.1–2.11 |
| 3 | `code/workshop_support/health.py`, `reset.py`, `models.json`, `tests/test_shared_setup.py`; `code/secrets_management/secrets_management_6.ipynb` | 3.2–3.5 |
| 4 | `README.md`, `CONTRIBUTING.md`, `.devx/7-agent-harnesses/*.md`, `code/7-agent-harnesses/harness_lab.{py,ipynb}`, `.devx/3-agent-evaluation/continuous_improvement.md`, `.devx/4-agent-customization/run_customized.md`, `.devx/5-deep-agents/sandboxing_security.md`, `.gitignore` | 5.1–5.9 |
| 5 | `.claude/skills/**` except `module-6/references/exercises.md`, and the mirror | 6.1–6.8 |
| 6 | none of its own: verification, and fixes it finds | Spec 12 |

---

### Task 1: Retire the old module's code, and point the workshop's tests at the room

These land together because the tests tie them: `tests/test_workshop.py` runs the module's own `pytest tests`, reads the module's answer keys, and reads the tutor skill's `references/exercises.md` by that name, checking its Targets against the answer key.

- [ ] **Step 1: Tests first.** In `tests/test_workshop.py` change the Module 6 entry to `room.py` / `room.answers.py` (inventory 4.1) and in `code/workshop_support/blanks.py` the Module 6 entry to `room.py` (3.1). Run `python -m pytest -q tests/test_workshop.py code/workshop_support/tests`. Expected: FAIL on Module 6 (the skill's `exercises.md` still describes the old exercises; old tests import files about to go).
- [ ] **Step 2:** Rewrite `.claude/skills/module-6/references/exercises.md` for the five exercises of `room.py` in the format the test reads (keep the file name; Targets from `room.answers.py`, as hints a tutor may give, never the answers themselves, following Module 5's `exercises.md`). Regenerate the mirror.
- [ ] **Step 3:** `git rm` the 23 old code and data files and the 5 old tests (1.1, 1.2); delete the leftover folders on disk (1.3). Rewrite `tests/e2e/run_e2e.py`'s Module 6 block to run `python -m lab doctor` and `python -m lab selftest`, remove `tests/e2e/nemoclaw_install.py`, update `tests/e2e/README.md` (4.2–4.4).
- [ ] **Step 4:** Run: `python -m pytest -q tests/test_workshop.py code/workshop_support/tests`; in the container `cd /project/code/6-agent-safety && python -m pytest -q -p no:cacheprovider tests`; `bash .agents/sync-codex-skills.sh --check`. Expected: all pass. `grep -rIl -i "nemoclaw_client\|agent_safety\.py\|safety_eval_framework\|openclaw_wrapper" --exclude-dir=.git --exclude-dir=node_modules --exclude-dir=docs --exclude-dir=.superpowers .` lists only files that Tasks 4 and 5 and Plan 3 own.
- [ ] **Step 5:** Commit: "Retire the NemoClaw exercises and point the workshop's tests at room.py".

### Task 2: The launcher tile and the container

- [ ] **Step 1: Test first.** `code/6-agent-safety/tests/test_container_setup.py`: the launcher has a tile titled "OpenShell Lab" in the catalog "NVIDIA DevX Learning Path" whose command is `bash /project/code/6-agent-safety/start_lab.sh $PORT`, and no tile runs `nemoclaw_client.py`; `apt.txt` lists `tmux`; `postBuild.bash` names the same OpenShell version and the same two checksums as `lab/settings.py`, and the install cannot fail the build (it ends in `|| echo "WARNING: …"`, the script's own pattern). Run. Expected: FAIL.
- [ ] **Step 2:** Rewrite the tile in place, in the shape the inventory gives (2.1). Add `tmux` (2.2). Add the pinned, non-fatal CLI install to `postBuild.bash`, into a folder on every user's PATH, verifying the checksum before installing, for x86_64 and aarch64 (2.3). Add `uvicorn` to `requirements.txt` if it is only there by way of another package (2.5). Set `OPENSHELL_TELEMETRY_ENABLED=false` in `variables.env` (2.6). Correct the mount's description in `.project/spec.yaml` (2.8). In `.project/brev.nvwb-startup.sh` add the Docker Engine 28 check with its upgrade and a warning for a kernel older than 6.2, written to survive the script's heredoc (2.10).
- [ ] **Step 3:** Run the new test and `bash -n postBuild.bash .project/brev.nvwb-startup.sh`. Run the CLI-install lines by hand in a scratch folder (download, checksum, `--version` prints 0.1.12) without installing over anything. Expected: PASS.
- [ ] **Step 4:** Commit: "Open the OpenShell Lab from the launcher and give the container what it needs".

### Task 3: Health, reset, models and the secrets notebook

- [ ] **Step 1: Tests first** in `code/workshop_support/tests/test_shared_setup.py`: Module 6 needs search; its Health rows are the OpenShell CLI at the pinned version, the lab's gateway, Docker Engine 28+, Linux 6.2+, and the hosts the lab needs; every NemoClaw row and installer host is gone; each new row is "idle", not red, when the module has not been started or `shutil.which` finds nothing; `models.json` no longer lists Module 6 under the fast or the judge model. Run. Expected: FAIL.
- [ ] **Step 2:** Implement in `health.py` (3.3; append rows only where the inventory says, so indexes other code relies on do not move), `models.json` (3.4), `reset.py` (3.2: the docstring; a Module 6 reset is `python -m lab reset` and needs no server restart). In `secrets_management_6.ipynb` mark Tavily required (3.5), editing the notebook's JSON in place and nothing else in it.
- [ ] **Step 3:** `python -m pytest -q code/workshop_support/tests`. Expected: PASS. Open the Health check as the dashboard does (the function the tile calls) and read the Module 6 rows it prints on this machine.
- [ ] **Step 4:** Commit: "Teach the health check, reset and model list about the OpenShell Lab".

### Task 4: The rest of the workshop's words

- [ ] **Step 1:** `README.md` and `CONTRIBUTING.md`: Module 6's row and description, the two host floors, the tile's name (5.1, 5.2).
- [ ] **Step 2:** Module 7 (5.5, 5.6): every place that says the learner ran OpenClaw or NemoClaw in Module 6 now says what they did do (built an OpenShell sandbox around a deep agent, piece by piece); the offer to reuse "the sandboxed OpenClaw agent from Module 6" goes; comments in `harness_lab.py` and `harness_lab.ipynb` change and their blanks do not (the notebook edited as JSON, cell sources only).
- [ ] **Step 3:** The Module 6 cards in Modules 3 and 4, and the Module 5 hand-off (5.3, 5.4): one or two sentences each, pointing at what Module 6 now is.
- [ ] **Step 4:** `.gitignore`: remove the entries that only the old module needed (5.8); keep the `workspace` rule and its exception for the agent's sample files. Leave `jupyter-link.js` and the `.devx-module` markers alone (5.7): they are shared and unused, and removing them is not this module's change.
- [ ] **Step 5:** `python -m pytest -q tests/test_workshop.py`; `grep -rIn -i "nemoclaw\|openclaw" README.md CONTRIBUTING.md .devx/[1-5]* .devx/7* code/7-agent-harnesses` shows only sentences that name NemoClaw as the packaged reference stack or OpenClaw as a harness in Module 7's own landscape. Commit: "Bring the other modules' words in line with the new Module 6".

### Task 5: The tutor skills

After Plan 3's pages exist: the skill teaches from them.

- [ ] **Step 1:** Rewrite `.claude/skills/module-6/` (`SKILL.md`, `references/{concepts,diagrams,nvidia-tech,quizzes,troubleshooting}.md`) for the new module (6.2): the framing (agent safety is the discipline; the room, the guard, the operator), the seven pages and what each teaches, the lab's flow and commands (`python -m lab …`), the five exercises by blank with graduated hints and no answers, real troubleshooting from the build (Spec 16 and the ledgers), and the environment block (kernel, Docker, both keys). Same structure and depth as the `module-5` skill.
- [ ] **Step 2:** The hub and the neighbours (6.3–6.7): `workshop` (map, connections, glossary, progress, tutor-policy's answer-key list), `module-5`, `module-7`, `setup-workshop` (preflight floors, troubleshooting).
- [ ] **Step 3:** `setup-workshop-nemoclaw` and `-operator` (6.8): these run the whole workshop inside a NemoClaw sandbox and stay. Their launcher template's old tile, tile counts, content notes and policy block for the old Module 6 are updated; say plainly in them that Module 6's lab needs Docker and a kernel sandbox of its own and so does not run inside that sandbox, if that is what the inventory's reading of them shows.
- [ ] **Step 4:** `bash .agents/sync-codex-skills.sh`; `git rm` mirror files with no source; `bash .agents/sync-codex-skills.sh --check`; `python -m pytest -q tests/test_workshop.py`. Expected: PASS. Commit: "Rewrite the Module 6 tutor and its mentions in the other skills".

### Task 6: Prove it whole

Alone on the machine: no other agent running.

- [ ] **Step 1: A fresh clone builds.** `git clone` the branch into a scratch folder; build the agent's image from it (`docker build -f agent/Dockerfile` with a throwaway tag beginning `m6lab-`, removed afterwards); run the module's tests there. Expected: pass.
- [ ] **Step 2: A rebuilt container.** `nvwb build` (or the project's equivalent), reopen: `tmux` and `openshell --version` (0.1.12) are there; the lab's gateway is found again or brought back by opening the tile; the tile opens the page through the proxy.
- [ ] **Step 3: Everything.** `python -m pytest -q tests/test_workshop.py code/workshop_support/tests`; the module's Python suite; the client's vitest; `python -m lab selftest`; `bash .agents/sync-codex-skills.sh --check`; the Health dashboard's Module 6 rows green.
- [ ] **Step 4:** The owner's containers, volumes, networks and images against the baseline (leaving out the lab's own by name and by the label `openshell.ai/sandbox-namespace=m6lab`). Expected: identical.
- [ ] **Step 5:** Commit what the proof changed: "Fix what a fresh clone and a rebuilt container found".
