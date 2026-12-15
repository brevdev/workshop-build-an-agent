# Build An Agent Workshop  [![ Click here to deploy.](https://brev-assets.s3.us-west-1.amazonaws.com/nv-lb-dark.svg)](https://brev.nvidia.com/launchable/deploy?launchableID=env-32kC34ErT9wsqTcJyaKMxBEuhr2) [![Open In AI Workbench](https://img.shields.io/badge/Open_In-AI_Workbench-76B900)](https://ngc.nvidia.com/open-ai-workbench/aHR0cHM6Ly9naXRodWIuY29tL2JyZXZkZXYvd29ya3Nob3AtYnVpbGQtYW4tYWdlbnQ=)

The Build An Agent Workshop is a comprehensive, hands-on learning experience that teaches you how to create, deploy, and evaluate AI agents using NVIDIA technology. Through seven progressive modules, you'll build intelligent systems that can perform complex tasks, learn to implement Retrieval Augmented Generation (RAG), and master the art of evaluating, improving, and securing agent performance.

**Who this is for:** developers comfortable with Python who have called an API and read a JSON response. No experience building agents is needed.

This workshop provides everything you need to become proficient in agentic AI development:

* **Module 1 - Build an Agent**: Create a Report Generation Agent that researches topics and writes comprehensive reports
* **Module 2 - Agentic RAG**: Build an IT Help Desk agent using RAG with NVIDIA NeMo Retriever
* **Module 3 - Agent Evaluation**: Learn to measure and improve agent quality using RAGAS metrics and LLM-as-a-judge techniques
* **Module 4 - Agent Customization**: Customize your agent beyond prompt engineering and tools with agent skills and reinforcement learning (RL).
* **Module 5 - Deep Agents**: Build deep agents that autonomously handle complex, multi-step tasks—and use sandboxing to restrict their access.
* **Module 6 - Agent Safety**: Build an NVIDIA OpenShell sandbox around a deep agent, piece by piece, so the agent's limits are enforced from outside it.
* **Module 7 - Agent Harnesses & Skills**: Separate the harness layer from the LLM, survey harness architectures from OpenClaw to pi to Claude Code, and supercharge any of them with portable, GPU-accelerated NVIDIA Verified Skills.

At the end of this workshop, you will take home:

* Deep understanding of agent architecture and design patterns
* Working agents and evaluation workflows demonstrating different capabilities
* Knowledge of NVIDIA NIM, NeMo models, and evaluation tools
* Comprehensive evaluation framework for production agents
* A turn-key, portable development environment
* Best practices for continuous agent improvement

The entire workshop can take anywhere from 14 to 21 hours to complete, depending on depth of exploration.

## Check your setup

Open **Workshop Utilities → Workshop Health** in the JupyterLab launcher to check your environment, keys, model endpoints, and local services. Use **Secrets Manager** in the same section to save or update keys.

Module 6's hands-on lab, the **OpenShell Lab**, needs Linux 6.2 or newer and Docker Engine 28 or newer on the host; Workshop Health checks both. On an older host you can still work through every other module and read Module 6's concept pages. A kernel older than 6.2 needs a newer operating system or machine image (Ubuntu 24.04 ships Linux 6.8).

To start a module over, close its notebooks and run `python code/workshop_support/reset.py <module number>` in a terminal. It copies your exercise files to `~/workshop-backups/`, restores them from git, and stops the module's servers. It shows what it will do and asks first.

## Workshop Modules

### Module 1: Build an Agent (1-2 hours)

Learn the fundamentals of AI agents by building a Report Generation Agent from scratch.

**What you'll build**: An intelligent system that researches any topic, creates outlines, writes detailed sections, and compiles professional reports automatically.

**Key concepts**:
- The four core components of any AI agent (Model, Tools, Memory, Routing)
- ReAct architecture for tool-calling agents
- Building agents from scratch and with LangChain
- Using NVIDIA Nemotron models

### Module 2: Agentic RAG (2-3 hours)

Evolve from basic RAG to intelligent agentic RAG systems.

**What you'll build**: An IT Help Desk agent that dynamically decides when and how to search knowledge bases to answer user queries.

**Key concepts**:
- Traditional RAG limitations and how agents solve them
- NVIDIA NeMo Retriever (embeddings and reranking)
- Vector databases with FAISS
- ReAct agents with retrieval tools

### Module 3: Agent Evaluation (2-3 hours)

Master the art of measuring and improving agent performance.

**What you'll learn**: How to systematically evaluate agents using industry-standard metrics, LLM-as-a-judge techniques, and NVIDIA models.

**Key concepts**:
- RAGAS metrics for RAG evaluation (faithfulness, relevancy, context precision/recall)
- LLM-as-a-judge with NVIDIA models
- Building automated evaluation pipelines
- Continuous improvement strategies
- Production monitoring best practices

### Module 4: Agent Customization (3-4 hours)

Specialize agents for specific domains using synthetic data and reinforcement learning.

**What you'll build**: A bash agent customized into a LangGraph CLI expert using NVIDIA NeMo Data Designer for synthetic data generation and GRPO (Group Relative Policy Optimization) for training.

**Key concepts**:
- When to use training vs. prompt engineering vs. tools
- Synthetic data generation with NeMo Data Designer
- Verifiable reward functions with NeMo Gym
- GRPO training for exploration-based learning
- Human-in-the-loop safety for command execution agents

### Module 5: Deep Agents (1-2 hours)

Build autonomous agents that handle complex, multi-step tasks with planning and delegation.

**What you'll build**: A deep-agent prototype with planning, sub-agent delegation, file-backed memory, and Docker sandboxing.

**Key concepts**:
- The four pillars of deep agents (planning, delegation, memory, skills)
- Shallow vs. deep agent architectures
- Sandboxing and security for autonomous agents
- Using NVIDIA NIM models with the deepagents library
- Production isolation patterns (Docker, resource limits)

### Module 6: Agent Safety (2-2.5 hours)

Keep an autonomous agent within limits it cannot change, enforced from outside it with NVIDIA OpenShell.

**What you'll build**: An OpenShell sandbox around a small deep agent (Nemotron, a weather tool, web search, a page fetcher and a folder of its own notes), in five pieces you write yourself in `room.py`: Sandbox, Model access, Tool rules, Keys stay outside, and You at the door. In the **OpenShell Lab** you first watch the agent's risky requests happen with nothing around it, then add each piece and test it in the chat.

**Key concepts**:
- Why an agent's limits belong outside the agent, and what the prompt, the harness and a sandbox can each stop
- OpenShell's gateway, sandbox and supervisor, and the four questions they answer: where an agent can connect, which files it can touch, which kernel operations it can ask for, and how much authority it has
- Policies: one narrow network rule per tool, everything else denied by default, and which rules are fixed at start and which reload while the agent runs
- Keys the agent never holds: it sees a placeholder, and the real key is added on the way out
- Answering the requests that wait at the door, as the operator outside the sandbox
- What a sandbox cannot stop, and how to choose a control for each kind of failure
- Where NVIDIA NemoClaw fits: a reference stack that packages OpenShell with an agent, policies and setup

**You'll need**: an NVIDIA API key and a Tavily API key (both required), and a host that meets the lab's requirements in [Check your setup](#check-your-setup).

### Module 7: Agent Harnesses & Skills (2-3 hours)

Understand the harness layer that turns a stateless LLM into a capable agent — and the open skills format that makes capability portable across every harness.

**What you'll build**: A minimal pi-style harness from scratch (four tools, sub-1k-token prompt), a context-tax measurement suite with lazy skill loading, a portable skill that runs unchanged in your harness and Hermes, and a GPU-accelerated agent powered by the NVIDIA-verified cuDF skill.

**Key concepts**:
- The harness vs. LLM separation, and the five things harnesses own (memory, self-evolution, skills, tool calling, token efficiency)
- The harness landscape and philosophies: OpenClaw, Hermes, OpenCode, LangChain Deep Agents, pi, Claude Code, and Codex
- The context tax, and lazy skill loading as token efficiency in action
- The open Agent Skills specification and skill authoring
- NVIDIA Verified Skills (github.com/NVIDIA/skills): signature verification, skill cards, and capability governance
- Driving your local GPU from inside any harness — open source or closed

## Learning Objectives

By the end of this workshop, you'll know how to:
- **Build agents** that use tools, maintain context, and make intelligent decisions
- **Implement RAG systems** that dynamically retrieve and use information
- **Evaluate agent quality** using quantitative metrics and qualitative assessment
- **Use NVIDIA technology** including NIM, Nemotron models, and NeMo Retriever
- **Customize agents** through synthetic data generation and reinforcement learning
- **Build deep agents** with planning, delegation, and sandboxed execution
- **Secure agents** with an OpenShell sandbox: policies enforced outside the agent, keys it never holds, and requests you approve at the door
- **Choose and extend agent harnesses** using the context-tax framework and portable, NVIDIA-verified skills
- **Deploy and monitor** agents in production environments
- **Continuously improve** agent performance through systematic evaluation

## 🤖 Learn with an AI tutor (optional)

The workshop includes an optional AI tutor. It runs inside a coding assistant, either Claude Code or Codex, both preinstalled. It explains each module's concepts, gives graduated hints without completing your exercises or revealing answer keys, and helps troubleshoot the environment. You need your own Anthropic or OpenAI account to use it; the workshop itself does not require one.

Use whichever assistant you have an account for. The tutor is packaged as *skills*: small instruction sets, one per module, that the assistant loads when you ask for one. It behaves the same in both assistants; only the command you type differs:

- **Claude Code** reads them from `.claude/skills/` — invoke with a slash, e.g. `/workshop`, `/module-3`.
- **Codex** reads them from `.agents/skills/` — invoke with a dollar sign, e.g. `$workshop`, `$module-3` (or run `/skills` to pick from a menu).

In **both**, you can also just describe what you need (e.g. "help me with Module 3") and the matching skill loads automatically.

**Available skills:** `workshop` (overview + router), `module-1` … `module-7` (one per module), and `setup-workshop` (local install helper) — prefix with `/` in Claude Code or `$` in Codex.

**Two ways to use it — pick whichever fits how you're running the workshop:**

1. **Inside DevX-Lab (nothing to install).** Both `claude` and `codex` are preinstalled in the workshop container. Open a **Terminal** in JupyterLab — or, on desktop AI Workbench, the bundled **VS Code** app — and run **either** assistant:
   - `claude` — on first launch paste an **Anthropic API key** (get one at <https://console.anthropic.com>), or
   - `codex` — on first launch sign in with `codex login` (ChatGPT account) or set `OPENAI_API_KEY`.

   This assistant credential is separate from your NVIDIA key. Then start the tutor — in **Claude Code** type `/workshop` to get oriented (or `/module-3`); in **Codex** type `$workshop` (or `$module-3`, or run `/skills` to pick from a menu). The skills load automatically because you're running inside the project. *(If a CLI isn't found — e.g. an older build — run `sudo npm install -g @anthropic-ai/claude-code` or `sudo npm install -g @openai/codex` once.)*
2. **Against a local clone.** Prefer your own machine/editor? Install your assistant (`npm install -g @anthropic-ai/claude-code` **or** `npm install -g @openai/codex`), clone this repo, and run `claude` or `codex` from the repo root — the skills load automatically.

> **What the tutor will and won't do:** it's *guide-only* by design — it won't run GPU training, drive the live agent or sandbox, or fill in exercise blanks for you. Genuine setup/environment problems (keys, Docker, a broken control plane, OOM) it *will* help you fix directly.
>
> *Persistence:* your assistant's settings and memory are kept when the workshop environment is rebuilt. Claude Code keeps credentials outside its volume, so you'll re-enter the Anthropic API key after a rebuild; Codex stores auth inside `~/.codex/`, so a single `codex login` persists across rebuilds.
