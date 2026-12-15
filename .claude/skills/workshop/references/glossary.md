# Workshop Glossary — tutor reference

Shared definitions for terms that recur across modules. Use for "what does X mean?"
regardless of which module the learner is in. Each entry is a 1–2 line working definition +
where it's central; for depth, see that module's `concepts.md`.

## Agent fundamentals (M1)
- **Agent** — an LLM in a loop that *chooses* what to do (which tool, or to answer), vs a fixed chain.
- **ReAct** — Reason→Act→Observe loop; a common agent pattern. Central M1; recurs everywhere.
- **Agentic loop** — give the model input + tools → it responds or requests a tool → run the tool, append result, repeat.
- **Tool / tool calling** — a function the model *requests* (name + args); **your code runs it** ("the menu, not the kitchen"). The model never executes code.
- **System prompt** — the message defining the agent's role, constraints, and when to use tools.
- **Memory / state** — short-term = conversation state; longer-term = external stores (DBs/files). Persistence depends on storage and lifecycle.
- **Routing** — the control logic orchestrating the loop (hand-rolled in M1; framework-handled by `create_*_agent`).

## RAG & retrieval (M2)
- **RAG** — Retrieval-Augmented Generation: fetch relevant docs, then generate with them as context.
- **Agentic RAG** — retrieval exposed as a *tool* the model calls *when needed* (vs traditional RAG's always-retrieve fixed path).
- **Chunking** — splitting docs into overlapping pieces (`RecursiveCharacterTextSplitter`, size 800 / overlap 120).
- **Embedding** — text → vector; similar meaning → nearby vectors. NVIDIAEmbeddings.
- **Vector DB / FAISS** — stores vectors for similarity search (FAISS = Meta's in-memory lib).
- **Reranking** — uses a model to rescore retrieved candidates by estimated relevance. NVIDIARerank.
- **NeMo Retriever** — NVIDIA's retrieval models and tools; current embedding/reranking choices are in `code/workshop_support/models.json`.
- **MCP (Model Context Protocol)** — an open protocol connecting applications to servers that expose tools, resources and prompts.
- **Agent Skill** — a folder/`.md` of *instructions* (know-how) loaded on demand; complements MCP (tools).

## Evaluation (M3)
- **LLM-as-a-judge** — using an LLM (Nemotron, temp 0) to score outputs against a rubric.
- **Faithfulness** — are the answer's claims grounded in the retrieved context (no hallucination)? (generation)
- **Answer Relevancy** — does the answer address the question (regardless of grounding)? (generation)
- **Context Precision / Recall** — are retrieved chunks relevant & well-ranked / was everything needed retrieved? (retrieval)
- **RAGAS** — open-source RAG evaluation framework. These metrics are mostly 0–1; cosine-based answer relevance can be negative.
- **Calibration** — checking that the judge agrees with human ratings on a sample.
- **SDG (Synthetic Data Generation)** — generating test/training data programmatically (NeMo Data Designer).

## Customization & training (M4)
- **SFT** — Supervised Fine-Tuning: train on input→output examples to learn desired behavior.
- **GRPO** — Group Relative Policy Optimization: generate several candidates, score each, reinforce the above-average ones (RL).
- **RLVR** — Reinforcement Learning with Verifiable Rewards: rewards from *code* checks, not an LLM judge.
- **NeMo Gym** — NVIDIA's environment library for evaluating and training agents (a verifier scores each rollout); here the `/verify` reward server. M3 points to it for agent evaluation at scale.
- **NeMo Data Designer** — NVIDIA's schema-first SDG tool.
- **Reward hacking** — the model maximizes the reward via a shortcut without doing the task (e.g. empty `{}` scoring 1.0).
- **LoRA / PEFT** — parameter-efficient fine-tuning (train small adapters, not all weights).
- **HITL (human-in-the-loop)** — a human approves an action before it executes.

## Deep agents (M5)
- **Deep agent** — a ReAct agent + a middleware pipeline (planning, delegation, memory, skills) for long-horizon tasks.
- **The four pillars** — Planning (`write_todos`), Delegation (sub-agents via `task`), Memory (filesystem + checkpointer), Skills (`.md` procedures).
- **Orchestrator / sub-agent** — the planner delegates sub-tasks to specialized sub-agents with isolated context.
- **Backend** — where file/shell ops run: `FilesystemBackend` (files) / `LocalShellBackend` (host shell) / `DockerSandboxBackend` (container).
- **Sandbox** — a restricted execution environment; here, Docker with no host mounts or network.

## Safety (M6)
- **Agent safety** — keeping what an agent can actually do inside limits you chose, limits that hold even when it is wrong or has been tricked; set from outside the agent, where no prompt can reach.
- **Prompt injection** — text that changes what a model does in ways its owner never intended (OWASP LLM01); **indirect** when it arrives inside something the agent reads (a page, a file, a tool result).
- **Three layers of control** — the prompt shapes intent; the harness validates the request; the sandbox limits the result. Only the sandbox sits outside the agent.
- **Operator** — the person, or a script acting for them, outside the room who decides what the guard allows: who writes the room's rules, holds the keys and answers the requests that wait at the door. (vs the **agent** in the sandbox, vs the **end user** who chats with it.)
- **OpenShell** — NVIDIA's open-source runtime that keeps an agent inside limits set from outside it: a sandbox, a supervisor and a gateway, driven with the `openshell` command (M6 pins 0.1.12).
- **Sandbox (OpenShell)** — the room: a container made from the agent's own image, started with a policy, its networking off. (M5's sandbox was the container its tools ran in.)
- **Supervisor** — the guard at the door: a proxy beside the sandbox that every connection out goes through; it checks program, host and port, then a web request's method and path.
- **Gateway** — OpenShell's control plane (the operator's office): keeps policies, keys and proposals, and takes orders only from the operator.
- **Policy** — the YAML file that says which files, which user and which network rules. Files, Landlock and the user are fixed at start; network rules reload while the sandbox runs.
- **Provider / placeholder** — a provider is a profile (one service, the one place its key may be sent) plus the real key, kept by the gateway. Inside, the agent holds a placeholder (`openshell:resolve:env:…`) that the guard swaps for the key only on a matching request.
- **Proposal** — OpenShell's draft rule after a refused connection, with the prover's note, waiting for the operator to approve or reject it (the M6 lab shows it as a request at the door).
- **Landlock** — a Linux kernel feature limiting which files a program can reach; OpenShell's file rules need Linux 6.2 or newer for it.
- **seccomp** — Linux kernel system-call filtering; in OpenShell it hands every connection attempt to the supervisor.
- **Deny by default** — nothing is allowed until someone allows it, so a gap in the rules leaves a door closed, not open.
- **Defense in depth** — complementary controls that limit different attack paths; no single layer covers every failure.
- **Lethal trifecta** — private data, untrusted content and a way to communicate out, in one agent (Simon Willison). A room narrows each leg; only splitting the work ends it.
- **NemoClaw** — NVIDIA's packaged reference stack built on OpenShell (an agent, policies and setup put together). Named in M6; not installed there.

## Harnesses & skills (M7)
- **Harness** — the layer *around* the LLM: memory, tool execution, planning, the loop, the token budget. The model is stateless; the harness is everything else. Every M1–M6 agent ran in one (named retroactively in M7).
- **Context tax** — tokens used by harness instructions, tool schemas and skill descriptions. The lab measures its own configurations, not vendor rankings.
- **Lazy skill loading** — show skill names and descriptions first; load full instructions only when needed, reducing context used up front.
- **Agent Skills spec** — the open format ([agentskills.io](https://agentskills.io)): a shared `SKILL.md` format; tools, permissions and runtime support vary across harnesses. See also **Agent Skill** (M2).
- **NVIDIA Verified Skills** — signed, security-scanned skills (`github.com/NVIDIA/skills`) teaching agents to use NVIDIA software (cuDF, cuOpt, NeMo…); capability governance via SkillSpector, skill cards, and OpenSSF Model Signing.
- **The harness landscape** — pi · OpenCode · LangChain Deep Agents · Hermes (M7's full harness, needed for Exercise 3) · OpenClaw (the original open harness; NemoClaw packages it) · Claude Code / Codex.

## NVIDIA platform (all modules)
- **NIM (NVIDIA Inference Microservices)** — model-serving software. The workshop uses NVIDIA hosted APIs and optional local NIM containers.
- **NGC (NVIDIA GPU Cloud)** — NVIDIA's registry and software catalog.
- **Nemotron** — NVIDIA's model family. Shared roles select Super/Lightning for hosted calls; M4 trains Nano 9B v2.
- **NVIDIA AI Workbench** — the platform hosting DevX-Lab (see `nvwb` / `setup-workshop`).
