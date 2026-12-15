# Module 6 NVIDIA technologies — tutor reference

NVIDIA vs third-party for the agent-safety module. Be precise: this module mixes an NVIDIA
runtime, a third-party agent framework, Linux kernel features and public security references.
Lead with the discipline (agent safety); the products are how it is done here. Hosts and key
names below are environment facts; some are also the values of `room.py` blanks, so never offer
one as a blank's answer (SKILL.md rule 1).

## NVIDIA
- **NVIDIA OpenShell** — the open-source runtime that keeps an agent inside limits set from
  outside it: the sandbox (the room), the supervisor (the guard at the door, a proxy every
  connection passes), and the gateway (the operator's office: policies, keys, proposals),
  driven with the `openshell` command. It uses Linux kernel features (Landlock, seccomp) for
  files and system calls, and checks network rules at the supervisor (its log names
  `engine:opa` for the connection check and `engine:l7` for the request check). The lab pins
  **0.1.12** (`code/6-agent-safety/lab/settings.py`): the container's build installs the CLI from
  OpenShell's GitHub releases, checked by checksum (the lab fetches and checks it itself only if
  that failed), and the tile downloads the gateway, sandbox and supervisor images from quay.io
  on first open. Optional `network_middlewares` can inspect, block or change traffic the rules
  already allow; the lab uses none. Docs: docs.nvidia.com/openshell; source:
  github.com/ai-openshell/openshell.
- **NVIDIA NemoClaw** — NVIDIA's **packaged reference stack built on OpenShell**: the same
  runtime with an agent, policies and setup put together. The module names it so learners can
  recognise it and read a packaged setup; **nobody installs or runs NemoClaw in this module**,
  and the learner did not. (Module 7 notes that NemoClaw runs open harnesses such as OpenClaw
  and Hermes inside an OpenShell sandbox.) nvidia.com/en-us/ai/nemoclaw;
  github.com/NVIDIA/NemoClaw.
- **NVIDIA Nemotron** — the agent's model, `nvidia/nemotron-3.5-super-vl-120b-a12b`, hosted at
  `integrate.api.nvidia.com` and called through `ChatNVIDIA` with `NVIDIA_API_KEY`. Inside the
  room the key is a placeholder (Model access makes it one); the guard swaps the real key in at
  the door, only on requests to that host. The model is the one the operator chose: nothing in
  OpenShell picks a model by what a prompt says.
- **NIM / API Catalog (build.nvidia.com)** — where the hosted model and the NVIDIA key come from.
- **NVIDIA NeMo Gym** — the evaluation pointer on `wrapping_up.md` (first met in Module 3): an
  open-source library for evaluating agents in environments, repeated rollouts scored by
  verifiers, code checks or LLM judges, reported as pass rates. A boundary check makes a natural
  verifier. github.com/NVIDIA-NeMo/Gym.

## Third-party (NOT NVIDIA — clarify)
- **deepagents** (LangChain) — what the lab's agent is built with (`create_deep_agent`), as in
  Module 5; its code knows nothing about OpenShell. **LangGraph** serves it (`langgraph dev`
  inside the sandbox).
- **Docker** — runs every part of the lab as containers (the gateway, the sandbox and its
  supervisor, the agent with no OpenShell, the lab's gate and news site). OpenShell 0.1
  needs Docker Engine 28 or newer.
- **Landlock** — a Linux kernel feature limiting which files a program can reach; OpenShell
  hands it the policy's file lists. Needs Linux 6.2 or newer for what OpenShell uses.
- **seccomp** — Linux kernel system-call filtering; in OpenShell it hands every connection
  attempt and name lookup to the supervisor.
- **OPA** (Open Policy Agent) — the policy engine named in the connection check's log lines
  (`engine:opa`).
- **OCSF** — the Open Cybersecurity Schema Framework, the open standard OpenShell's audit-log
  lines follow.
- **Tavily** (web search, `TAVILY_API_KEY`) and **Open-Meteo** (weather, no key) — the
  services behind the agent's `web_search` and `get_weather` tools.
- **OWASP** — LLM01 Prompt Injection (`why_agents_need_a_room.md`) and the OWASP Top 10 for
  Agentic Applications 2026 (`wrapping_up.md`, ASI01–ASI10).
- **The lethal trifecta** — Simon Willison's name (June 2025) for private data + untrusted
  content + external communication in one agent.
- **OpenClaw** — an open agent harness, covered in Module 7; NemoClaw packages it. It plays no
  part in Module 6's lab.

> Clarifications learners ask: *"Is OpenShell the same as NemoClaw?"* → no: OpenShell is the
> runtime (room, guard, office); NemoClaw is NVIDIA's packaged stack built on it. *"Do I need to
> install NemoClaw for this module?"* → no; the module uses only the pinned `openshell` command
> (installed when the container is built) and its images. *"Are Landlock and seccomp NVIDIA?"* → no, Linux kernel features OpenShell
> uses. *"Is deepagents NVIDIA?"* → no, it's LangChain's; NVIDIA provides the Nemotron model and
> OpenShell.
