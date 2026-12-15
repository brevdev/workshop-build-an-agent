<div class="dx-hero" data-eyebrow="MODULE 06 / AGENT SAFETY" data-title="Agent Safety Workshop" data-meta="EXERCISES::5|MODEL::Nemotron|GPU::Hosted API endpoint"></div>

In Module 5, you gave your deep agent a Docker sandbox for its file and shell tools. The agent itself, with its model calls, its web searches and the keys they need, stayed outside that container, running as you, where nothing decided which websites it could reach or what it could send them. In this module, you'll put the whole agent inside a sandbox and learn the one idea agent safety is built on: an agent's limits have to be enforced from outside the agent, by something no prompt can talk out of its job. The tool you'll use is **NVIDIA OpenShell**, the open-source runtime that does exactly that.

Think of your agent as a robot in a room, with a guard at the door. Whatever the robot wants from the outside world, it has to ask for at that door, and the guard lets through only what you, the operator outside the room, have allowed. OpenShell is also the runtime underneath NVIDIA NemoClaw, a packaged reference stack. Here you'll build the pieces yourself, so you see what each one does.

<div class="dx-bento dx-reveal">
  <div class="dx-cell is-wide is-tall"><h4>YOU WILL BUILD</h4><span class="dx-big">A room around a real agent</span>A sandbox around a small deep agent, in five pieces you write yourself: Sandbox, Model access, Tool rules, Keys stay outside and You at the door - each one tested in the lab as it goes in.</div>
  <div class="dx-cell"><h4>HAVE READY</h4><span class="dx-big">2 keys</span>NVIDIA and Tavily, both required</div>
  <div class="dx-cell"><h4>BUILT WITH</h4>OpenShell - deepagents - NVIDIA Nemotron</div>
  <div class="dx-cell is-wide"><h4>YOU'LL TAKE HOME</h4>Why an agent's limits belong outside it, and the files your own code wrote to set them.</div>
</div>

## Learning Objectives

<img src="_static/robots/supervisor.png" alt="Workshop Robot Character" style="float:right;max-width:300px;margin:25px;" />

At the end of this module, you will take home:

- Why an agent's limits have to be enforced outside the agent, and what a prompt alone can't stop
- How OpenShell decides where an agent can connect, which files it can touch and how much authority it has
- How to read and write a policy, keep keys out of the agent's reach, and answer the requests that wait at the door
- Hands-on experience building a sandbox around a real agent, one piece at a time, and testing each piece as it goes in
- What a sandbox can't stop, and how to choose a control for each kind of failure

<div class="dx-island dx-tutor">
  <p class="dx-island-title">WORK ALONGSIDE AN AI TUTOR</p>

This workshop ships its own tutor as Agent Skills. It explains this module's concepts in the workshop's own framing, gives graduated hints without ever completing your exercises, and helps you troubleshoot when something breaks. Open one and leave it running beside these pages:

<button onclick="launch('Claude Code', 'Workshop Utilities');"><i class="fa-solid fa-robot"></i> Claude Code</button> <button onclick="launch('Codex CLI', 'Workshop Utilities');"><i class="fa-solid fa-robot"></i> Codex CLI</button>

Ask for this module by name — `/module-6` in Claude Code, `$module-6` in Codex — or just describe what you're stuck on and the right skill loads on its own.

```text
/module-6 why does the guard have to sit outside the agent?
```

</div>

> Head over to [Setting up Secrets](secrets) to get started!
