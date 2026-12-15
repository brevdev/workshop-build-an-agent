<div class="dx-hero" data-eyebrow="MODULE 06 / AGENT SAFETY" data-title="Agent Safety Workshop" data-meta="EXERCISES::5|MODEL::Nemotron|GPU::Hosted API endpoint"></div>

Your deep agent from Module 5 can search the web, read and write files, and run commands. In Module 5 you switched on a sandbox that ran its file and shell tools in a Docker container with no network and no keys. But the agent itself, with its model calls, its web searches and the keys they need, stayed outside that container, where nothing decided which websites it could reach, what it could send them, or which keys it held. This module puts the whole agent inside a sandbox, and treats agent safety as a discipline built on one idea: an agent's limits have to be enforced by something no prompt can talk out of its job. The mechanism you'll use is **NVIDIA OpenShell**, the open-source runtime that keeps an agent inside limits set from outside it.

Think of your agent as a robot. OpenShell gives it a room to work in, with a guard at the door: whatever the robot wants from the outside world, from a web page to its own model, it has to ask for at that door, and the guard lets through only what it has been told to. You play the operator, the person outside the room who decides what the guard allows. The robot can't change those instructions, however cleverly a web page or a prompt words its request, because they don't live in the room.

OpenShell is also the runtime underneath NVIDIA NemoClaw, a reference stack that packages it with an agent, policies and setup. You won't install that stack here: you'll build the pieces yourself, so you see what each one does.

<div class="dx-bento dx-reveal">
  <div class="dx-cell is-wide is-tall"><h4>YOU WILL BUILD</h4><span class="dx-big">A room around a real agent</span>A sandbox around a small deep agent, in five pieces you write yourself: Sandbox, Model access, Tool rules, Keys stay outside and You at the door - each one tested in the lab as it goes in.</div>
  <div class="dx-cell"><h4>HAVE READY</h4><span class="dx-big">2 keys</span>NVIDIA and Tavily, both required</div>
  <div class="dx-cell"><h4>BUILT WITH</h4>OpenShell - deepagents - NVIDIA Nemotron</div>
  <div class="dx-cell is-wide"><h4>YOU'LL TAKE HOME</h4>Why an agent's limits belong outside it, and the files your own code wrote to set them.</div>
</div>

## Learning Objectives

<img src="_static/robots/supervisor.png" alt="Workshop Robot Character" style="float:right;max-width:300px;margin:25px;" />

At the end of this module, you will take home:

- Why an agent's limits have to be enforced outside the agent, and what the prompt, the code around the model and a sandbox can and cannot stop
- How OpenShell's parts answer four questions about any agent: where it can connect, which files it can touch, which kernel operations it can ask for, and how much authority it has
- How to read and write a policy, keep keys out of the agent's reach, and answer the requests that wait at the door
- Hands-on experience building a working sandbox around a real agent, one piece at a time, and testing each piece as it goes in
- What a sandbox cannot stop, and how to choose a control for each kind of failure

## What You'll Build

In the **OpenShell Lab** tile you meet your agent: a small deep agent like the one you built in Module 5, running on Nemotron, with a weather tool, web search, a page fetcher and a folder of its own notes. First it runs with nothing around it, and you watch its risky requests really happen, fenced off from the rest of your machine. Then you build its room in `code/6-agent-safety/room.py`, one exercise per piece. After each exercise you add the piece in the lab, watch it go in, and press **Test it** to see it work in the chat:

1. **Sandbox**: the room itself. It decides which files the agent may read or change and which user it runs as, and it starts with no way out at all, not even to the agent's own model.
2. **Model access**: one way out, to the agent's model. The key stays outside the room; inside, the agent only ever holds a stand-in for it.
3. **Tool rules**: one narrow rule per tool, naming which program (and anything that program starts) may reach which host, and with what kind of request. The weather starts working; web search gets out but is turned away for want of its key.
4. **Keys stay outside**: the search key, kept outside the room and added on the way out, only on calls to the one host it belongs to.
5. **You at the door**: a request for a host no rule covers waits at the door. Your code turns away the ones that name this machine or its network, and you say yes or no to the rest.

Nothing is simulated: each exercise returns the real settings and the real `openshell` command, and the lab runs exactly what your code returns.

## What's in This Module

Start with **[Setting up Secrets](secrets)**: add the two keys the lab needs, NVIDIA and Tavily. Then the six lessons:

1. **[Why Agents Need a Room](why_agents_need_a_room)**: what goes wrong when an agent's only limits live inside it, and why the last line of defense has to sit outside.
2. **[How OpenShell Works](how_openshell_works)**: the parts that make the room, one request followed out and back, and the four questions every sandbox has to answer.
3. **[Policies, Keys and Approvals](policies_keys_approvals)**: a policy read line by line, keys that never enter the room, and answering the requests that wait at the door.
4. **[Lab: Meet Your Agent](lab_meet_your_agent)**: open the OpenShell Lab, meet the agent with nothing around it, and watch the risky requests happen.
5. **[Lab: Build the Room](lab_build_the_room)**: the five exercises in `room.py`, each added to the room and tested in the chat.
6. **[Wrapping Up](wrapping_up)**: what a sandbox cannot stop, how to choose a control for each kind of failure, and where to go next.

## Before You Start

- **An NVIDIA API key and a Tavily API key, both required.** The agent's model is Nemotron, reached through NVIDIA's hosted API, and its web search uses Tavily. [Setting up Secrets](secrets) walks you through both.
- **Modules 1 to 5 done.** The agent is built the way Module 5 built its deep agent, and these pages lean on what Modules 1 to 5 taught. The lab brings its own agent, so it doesn't need your Module 5 code to run.
- **A machine the lab can use.** OpenShell needs Linux 6.2 or newer and Docker Engine 28 or newer. The lab checks this when it first opens and tells you what is missing.

<div class="dx-island dx-tutor">
  <p class="dx-island-title">WORK ALONGSIDE AN AI TUTOR</p>

This workshop ships its own tutor as Agent Skills. It explains this module's concepts in the workshop's own framing, gives graduated hints without ever completing your exercises, and helps you troubleshoot when something breaks. Open one and leave it running beside these pages:

<button onclick="launch('Claude Code', 'Workshop Utilities');"><i class="fa-solid fa-robot"></i> Claude Code</button> <button onclick="launch('Codex CLI', 'Workshop Utilities');"><i class="fa-solid fa-robot"></i> Codex CLI</button>

Ask for this module by name — `/module-6` in Claude Code, `$module-6` in Codex — or just describe what you're stuck on and the right skill loads on its own.

```text
/module-6 why does the guard have to sit outside the agent?
/module-6 I added Tool rules: the weather works, but search still fails. Why?
```

</div>

> Head over to [Setting up Secrets](secrets) to get started!
