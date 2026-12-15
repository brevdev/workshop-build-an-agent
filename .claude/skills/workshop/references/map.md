# Workshop Module Map — tutor reference

The detailed map for routing and orientation. Each entry: what the learner builds, the key
concepts, where the code lives, the dedicated skill, prerequisites, time, and hardware.
Teaching narrative for module N is in `.devx/<N>-<slug>/`; code in `code/<N>-<slug>/`.

## Module 1 — Build an Agent  (`/module-1`, `1-build-an-agent`)
- **Build:** a ReAct Report-Generation agent (researches a topic, writes a cited report).
- **Concepts:** the four components (model/tools/memory/routing), the agentic loop, ReAct,
  system prompts, "tool calling = menu not kitchen."
- **Code:** `intro_to_agents.ipynb` (from scratch), `docgen_client.ipynb`, `docgen_agent.py`, `tools.py`.
- **Prereq:** none — **start here.**  **Time:** 1–2 h.  **Hardware:** none (hosted Nemotron + Tavily).

## Module 2 — Agentic RAG  (`/module-2`, `2-agentic-rag`)
- **Build:** an IT Help-Desk agentic-RAG agent; add web search via MCP and dynamically loaded Skills.
- **Concepts:** chunk/embed/insert, FAISS, reranking, retrieval-as-a-tool, MCP, Agent Skills, local-NIM migration.
- **Code:** `rag_agent.py` (+ `.answers.py`), `mcp_server.py`, `simple_client.py`; run with `langgraph dev`.
- **Prereq:** M1 concepts (ReAct).  **Time:** 2–3 h.  **Hardware:** none for the main path; the optional "Migrate to Local NIM" step needs Docker + a GPU.

## Module 3 — Agent Evaluation  (`/module-3`, `3-agent-evaluation`)
- **Build:** an evaluation pipeline for the M1 + M2 agents (RAGAS + LLM-as-judge + custom metrics + a continuous suite).
- **Concepts:** retrieval-vs-generation 2×2, RAGAS metrics, measurement coverage, the judge problem + calibration, dataset design (SDG), the improvement cycle.
- **Code:** `evaluation_framework.py`, `evaluate_{rag,report}_agent.ipynb`, `generate_*_eval_dataset.ipynb`.
- **Prereq:** **M1 + M2 agents must be built** (it evaluates them).  **Time:** 2–3 h.  **Hardware:** none (all hosted; some steps are slow but CPU/network-bound).

## Module 4 — Agent Customization  (`/module-4`, `4-agent-customization`)
- **Build:** customize a bash agent into a LangGraph-CLI expert via SDG → reward → GRPO training.
- **Concepts:** train-vs-prompt-vs-tools, SFT vs GRPO, SDG (NeMo Data Designer), RLVR (NeMo Gym), reward engineering, HITL.
- **Code:** `bash_agent.ipynb`, `01_synthetic_data_generation.ipynb`, `02_grpo_training.ipynb`, `03_run_agent.ipynb` (+ `answer_key/`).
- **Prereq:** M1–M3 concepts.  **Time:** 3–4 h.  **Hardware:** **GPU required** (A100/H100 80 GB ideal; GB10 needs sufficient free unified memory); Docker + CUDA build. SDG is GPU-free.

## Module 5 — Deep Agents  (`/module-5`, `5-deep-agents`)
- **Build:** a deep-agent prototype (planning, delegation, memory, skills) with Docker sandboxing.
- **Concepts:** the four pillars, shallow vs deep, the deepagents middleware, backends, the security spectrum + patterns, defense in depth.
- **Code:** `deep_agent.py` (+ `.answers.py`); runs via the demo backend + Deep Agents Client.
- **Prereq:** M1–M2 concepts.  **Time:** 1–2 h.  **Hardware:** Docker (for the sandbox backend); no GPU (hosted inference).

## Module 6 — Agent Safety  (`/module-6`, `6-agent-safety`)
- **Build:** a room around a deep agent with NVIDIA OpenShell, one piece per exercise: Sandbox, Model access, Tool rules, Keys stay outside, You at the door. First the same agent runs with nothing around it, and its risky requests really happen (decoy keys, behind the lab's own fence).
- **Concepts:** agent safety as a discipline, prompt injection (indirect), the three layers (prompt, harness, sandbox), measure boundaries not intent, the operator, OpenShell's sandbox/supervisor/gateway, the four questions (network rules, Landlock, seccomp, process identity), fixed-at-start vs live rules, providers and placeholders, proposals at the door, what a sandbox cannot stop (the lethal trifecta).
- **Code:** `room.py` (15 blanks, 5 exercises; + `room.answers.py`); the **OpenShell Lab** tile, or `python -m lab …` from `code/6-agent-safety` (`lab/`, `agent/`, `world/`, `gate/`).
- **Prereq:** M1–M5 concepts (the agent is built like M5's deep agent; the lab brings its own, so M5's code isn't needed).  **Time:** 3–3.5 h.  **Hardware:** no GPU (hosted Nemotron); the host needs **Linux 6.2+ with Landlock and Docker Engine 28+**; OpenShell 0.1.12 is pinned (the container's build installs it; the lab fetches it itself only if that failed); both NVIDIA and Tavily keys are required. No simulated path on machines below the floors.

## Module 7 — Agent Harnesses & Skills  (`/module-7`, `7-agent-harnesses`)
- **Build:** a minimal pi-style harness (4 tools + a loop) around Nemotron, a context-tax meter, a hand-authored portable Agent Skill, a GPU-accelerated NVIDIA Verified Skill (cuDF), and a self-evolving harness.
- **Concepts:** harness vs LLM (engine/car), the five harness responsibilities, the context tax + lazy skill loading, the seven-harness landscape, the open Agent Skills spec, NVIDIA Verified Skills, GPU skills.
- **Code:** `harness_lab.py` / `.ipynb` (5 exercises — `build_bare_agent`, `harness_overhead`, `load_skills_lazily`, `self_evolve_skill`, + author a `SKILL.md`) (+ `.answers.*`); `scripts/install_nvidia_skill.sh`.
- **Prereq:** M1–M6 concepts — the **capstone**; it names the harness layer used in every prior module.  **Time:** 2–3 h.  **Hardware:** none for the main path (hosted Nemotron + `tiktoken`, CPU); **Exercise 4's cuDF path needs an NVIDIA GPU** (cuDF) — without one, `run_gpu_task` prints a warning and the agent should use pandas.

## Routing shorthand
RAG → M2 · evaluation/metrics → M3 · training/GRPO/GPU → M4 · deep agents/planning/sandbox → M5 ·
agent safety/OpenShell/sandbox policies → M6 · harnesses/skills/context-tax/Verified-Skills → M7 · install/launch → setup-workshop · overview/order/connections → this skill.
