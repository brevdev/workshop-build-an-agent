# Cross-Module Connections — tutor reference

Concept *threads* that span modules. Use for synthesis questions ("how does X relate to
Y?", "what's the difference between MCP, Skills, and deep-agent skills?") and to help a
learner see the workshop as one arc rather than seven separate modules. Don't spoil a module the
learner hasn't reached — give a one-line teaser and point forward.

## Thread 1 — The agent core (ReAct everywhere)
The ReAct loop is the spine. **M1** builds it from scratch (LLM ↔ tools until done). **M2**'s
agentic RAG is *the same loop* with a retrieval chain exposed as a tool (`create_react_agent`).
**M5**'s deep agent is *the same loop* wrapped in a middleware pipeline (planning, sub-agents,
filesystem). Same idea, increasing structure. (The `react_agent` diagram literally recurs in
M1 and M2.)

## Thread 2 — Tools → Skills (capability vs know-how)
- **M1:** a tool is a Python function the model *requests* and your code runs.
- **M2:** **MCP** = tools as reusable external services; **Agent Skills** = `.md` instructions
  loaded on demand. MCP provides *tools to do things*; Skills provide *know-how*.
- **M4:** **Superpowers** skills give the bash agent structured workflows.
- **M5:** deep-agent **skills** provide task procedures; their bodies load when selected.
- **M7:** the **open Agent Skills spec** — a shared format with harness-specific tool and runtime requirements, plus NVIDIA Verified Skills. *(Nice: the very
  skills powering this tutor are that format.)*

## Thread 3 — The model thread (hosted → local → trained)
- **Hosted Nemotron** is the default for model calls across the workshop, including M4 SDG. Shared roles select the endpoints.
- **Local NIM** is optional in M2. M6's agent calls hosted Nemotron through an OpenShell provider: the key stays outside the sandbox, and the model is the one the operator chose.
- **Trained model:** M4 fine-tunes `Nemotron-Nano-9B-v2` with GRPO into a CLI expert.
- M5 offers the two configured Nemotron chat roles; the UI uses the backend's actual model list.

## Thread 4 — The safety arc (the workshop's spine)
The controls address different risks and can be combined:
- **M1** tool scoping · **M2** retrieval and evidence · **M3** behavior and quality checks ·
  **M4** HITL + command allowlists (checks in the harness) · **M5** a container for the file and
  shell tools (no host mounts, no network, no keys; the agent itself and its keys outside) ·
  **M6** the whole agent in an OpenShell sandbox: files and user held by the kernel (Landlock, an
  ordinary user), deny-by-default network rules checked by a guard outside the agent, keys kept
  outside as providers, and the operator's yes or no for anything new.
- M6's three layers (*the prompt shapes intent, the harness validates the request, the sandbox
  limits the result*) and its `2_container_vs_room` figure *are* this thread, drawn out; its
  wrap-up adds what a sandbox cannot stop and choosing a control by failure mode.

## Thread 5 — The evaluation thread (quality ↔ safety)
**M3** asks *"is the agent helpful?"* (faithfulness, relevancy, RAGAS). **M6** asks *"does the boundary hold?"* and measures boundaries, not intent: a refusal is a fact you can assert on (a `Permission denied`, an empty drop box, a `DENIED` log line), checked deterministically, against a known-bad control (the agent with nothing around it), over many runs. What the agent *says* it did is not proof. M6's wrap-up applies M3's habits to the room and points to NeMo Gym for doing it at scale.

## Thread 6 — The NVIDIA-tech thread
- **NVIDIA API Catalog** — hosted model calls across the course; local NIM is optional in M2.
- **NeMo Retriever** (embed + rerank) — M2 (RAG), M3 (RAGAS uses embeddings).
- **NeMo Data Designer** (SDG) — M3 (eval datasets), M4 (training data).
- **NeMo Gym** (environments + verifiers) — M3 (explore-next: agent evaluation at scale), M4 (verifiable rewards), M6 (a boundary check as a verifier).
- **OpenShell** (the sandbox runtime: room, guard, office) — M6. **NemoClaw** (NVIDIA's packaged reference stack built on OpenShell) — named in M6 and M7, never installed.
- Per-module specifics + the NVIDIA-vs-third-party split: each module's `references/nvidia-tech.md`.

## Common cross-module questions
- *"MCP vs Skills vs deep-agent skills?"* → MCP = tools/services (do); Skills = instructions
  (how); deep-agent skills = longer operating procedures. Threads 2.
- *"How do M4 HITL, M5's sandbox and M6's room relate?"* → complementary controls in different
  layers: M4's checks live in the harness, M5's container boxes in the commands, and M6's room
  boxes in the whole agent with limits set outside it (files and user by the kernel, connections
  by the guard, keys at the gateway, anything new by the operator). Thread 4.
- *"Is M3 eval the same as M6's measuring?"* → same habits, different target: quality vs whether a
  boundary holds. Thread 5.
- *"Which Nemotron is which?"* → Super/Lightning for hosted calls and Nano 9B v2 for M4 training. Thread 3 + the module `nvidia-tech.md` files.
