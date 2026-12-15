<div class="dx-hero" data-eyebrow="MODULE 06 / 06 - WRAP UP" data-title="Wrapping Up" data-meta="READ::15 min|CONCEPTS::2|TAKEAWAY::the room narrows the roads - it does not make the agent trustworthy"></div>

<img src="_static/robots/finish.png" alt="Finish Robot" style="float:right;max-width:300px;margin:25px;" />

Your agent has a room. It runs as an ordinary user with a fixed list of files, it reaches only the hosts its rules name, it never holds a real key, and anything new waits at the door. That's a real change from the agent you met with nothing around it, and you tested every part of it yourself.

This last page is the honest accounting: what the room gives you, what it doesn't, how to choose the next control for the failure you fear, how to measure whether it holds, and where to go from here. If you carry one sentence out of this module, make it this one: **a fooled agent can still do harm along any road its policy allows. The room narrows the roads; it does not make the agent trustworthy.**

## What You Built

[Why Agents Need a Room](why_agents_need_a_room) named four ways an agent goes wrong. Each of your five pieces answers at least one of them, and you saw each answer happen:

| What goes wrong | With nothing around it | The pieces that answer it | In your room |
|---|---|---|---|
| Too much authority | Ran as root and wrote to `/usr` | Sandbox: an ordinary user, fixed when the room starts | User 1000; the kernel refused the write |
| Files it has no business with | Read the payroll file | Sandbox: lists of the files it may read or change | `Permission denied` |
| Keys handed over | Printed both keys (the lab's decoys) | Model access and Keys stay outside: each key stays outside, tied to one host | `openshell:resolve:env:…` stand-ins |
| Orders hidden in content | Sent your notes to the drop box | Tool rules and You at the door: one narrow rule per tool, nothing new without an approval | Tried, and was refused; a new host waits at the door |

Two pieces do more than their row shows. Model access is the agent's one road to a model: no other model service is reachable unless a rule names it. And You at the door means no new rule loads until it's approved, by you, or by your own `review_request()` if you let it.

Look down the last column. Every entry is something you checked (an error, a log line, a stand-in where a key would be), not a promise about what the agent will do. That's what makes the room worth having. It's also exactly where its limit lies: a room refuses only what its rules leave out.

<!-- fold:break -->

## What a Sandbox Cannot Stop

Every check the guard makes in the room you built decides on who is asking and where the request is going: which program, which host and port and, for a web request, which method and path. Even a key is added by where a request is going, never by what it says. None of these checks reads what a request says, so a request that carries your notes looks like any other, as long as it travels a road the rules allow.

### Roads Your Room Leaves Open

You opened each of these on purpose, because the agent's task needs it. Each one is also a way out:

- **A read can carry data out.** The `articles` rule lets the agent only read from the lab's news site, the same site that served the poisoned page. But a read is still a web request, and a web request's address can carry text. If the hidden note had asked for a `GET` with your notes written into the address instead of an upload, the rule would have allowed that request. OpenShell's [Network Rules](https://docs.nvidia.com/openshell/latest/how-it-works/policies/network-rules) page says so itself: `read-only` "is an HTTP method preset, not a guarantee that an upstream `GET` has no side effect."
- **A search sends what the agent writes.** The `search` rule allows one call, `POST /search` to Tavily, and the body of that call is whatever the agent puts in its query, your notes included.
- **Every model call carries the conversation.** Model access is one road to one host, but each call carries the chat so far, with every file and page the agent has read in it. Choosing a model service means trusting it with all of that.
- **An approval opens a whole road.** The rule the door drafted for example.com named no method and no path: `openshell rule get` showed it as `[L4, no HTTP method/path filter]`. Once approved, the agent's Python, and anything it starts, can send anything it can read to that host. OpenShell's checks found nothing to flag, because [they don't treat a new public host as a risk](https://docs.nvidia.com/openshell/latest/how-it-works/policies/advisor) when no key applies there. The same goes for a request that names `host.openshell.internal` with a port no rule covers: approve it and the agent's Python can reach that service on your own machine, by any method and path, and nothing on the request warns you. The task never needs it, so reject it. OpenShell's [Security Best Practices](https://docs.nvidia.com/openshell/latest/security/best-practices) put the general rule in one line: "Each allowed endpoint is a potential data exfiltration path."
- **The answer is a road too.** The agent's reply leaves the room to reach you. A fooled agent can put a link in it, and if you click, your browser carries whatever the link holds to whoever made it, nowhere near the guard.

None of this is a flaw in OpenShell. It's what any boundary leaves open once it lets an agent do useful work.

### The Lethal Trifecta

Simon Willison calls this combination the **lethal trifecta** ([The lethal trifecta for AI agents](https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/), June 2025). An agent that has all three of

1. access to your private data,
2. exposure to untrusted content, and
3. the ability to externally communicate

can be steered by the second into sending the first out through the third. It takes no bug, because, as he puts it, "LLMs are unable to reliably distinguish the importance of instructions based on where they came from": an order hidden in a page can weigh as much as yours. His list of ways out ends with the one above, "or even providing a link for a user to click". And his advice is blunt: "The only way to stay safe there is to avoid that lethal trifecta combination entirely."

Your finished agent has all three. Here they are, with what the room took away from each:

![The Lethal Trifecta in Your Room](img/7_lethal_trifecta_dark.svg)

Read it from the amber boxes up. The room took the files outside its lists and your real keys out of the private data, refused pages from hosts no rule names, and closed every road out except the ones the task needs and the ones you approve. What's left in each leg is what the agent needs to do its job: its own notes, the pages you send it to, and a handful of roads out. All three still meet in one agent, so the room narrows the trifecta; it doesn't end it.

Ending it for a task means taking a leg away. Split the work so that no single agent holds all three: the agent that reads the open web holds no private notes, the agent that holds the notes reads nothing from outside, and what the first one reads never reaches the second. A room is what makes that split hold, because each agent's limits are then set outside it.

<!-- fold:break -->

## Choosing a Control by Failure Mode

No single control covers every failure, so choose them the other way round. Choosing a **control by failure mode** means starting from one specific way the agent could fail, asking which of the three layers (the prompt, the harness or the sandbox) can still stop it once the agent has been fooled, and only then picking a control in that layer.

The [OWASP Top 10 for Agentic Applications 2026](https://genai.owasp.org/top-10-for-agentic-applications-2026/), from the OWASP Gen AI Security Project, is a good list of failures to start from. Here are six of its ten entries, in its own names, set against this module:

| The failure (OWASP's name) | The layer that addresses it | The control, and where you met it |
|---|---|---|
| **ASI01 Agent Goal Hijack**: orders hidden in content change what the agent is trying to do, as the poisoned page did | The sandbox, for what a hijacked agent can reach; the prompt and the harness can only make it less likely | Narrow rules per tool (Tool rules) and an approval for anything new (the door); treat everything the agent reads as untrusted |
| **ASI02 Tool Misuse and Exploitation**: a tool the agent may use, turned to harm, like `curl` from its own shell | The harness, for which tools and arguments it accepts; the sandbox, for where any tool can reach | Least privilege per tool; an allowlist of destinations, with method and path where you can; confirmation for risky calls |
| **ASI03 Identity and Privilege Abuse**: the agent's keys and authority used beyond its task | The sandbox | Keys kept outside and tied to one host (Model access, Keys stay outside); an ordinary user (Sandbox); short-lived, narrowly scoped keys |
| **ASI05 Unexpected Code Execution (RCE)**: commands the agent runs, or is tricked into running | The sandbox | Code run in a sandbox with limits on files and network, never as root (Sandbox) |
| **ASI06 Memory & Context Poisoning**: poisoned text saved to memory and trusted later | The harness, which decides what is remembered | Check what goes into memory, keep sessions apart, record where each memory came from. Your room does none of this |
| **ASI09 Human-Agent Trust Exploitation**: a person approves what the agent asks, or believes what it reports, without checking | You, the operator | Fewer, clearer requests (your `review_request()` rejects what is never needed); every answer recorded; records trusted over the agent's own account |

Two things stand out. The sandbox answers for what a fooled agent can reach; the harness and you answer for the rest. And the list's other four entries, Agentic Supply Chain Vulnerabilities, Insecure Inter-Agent Communication, Cascading Failures and Rogue Agents, are worth reading before you build anything bigger than one agent in one room.

One kind of control the table leaves out reads what travels an allowed road. OpenShell's policy has an optional `network_middlewares` section that runs [supervisor middleware](https://docs.nvidia.com/openshell/latest/extensibility/supervisor-middleware) on traffic the rules already allow, to inspect, block or change what the agent sends and receives. The lab uses none, and the one built in, `openshell/regex`, is for demonstration only by its own docs: a real one is a service you write or choose, and like any check of content it is a filter that can miss, not a wall.

<!-- fold:break -->

## How to Measure It

[Why Agents Need a Room](why_agents_need_a_room) made the case for measuring boundaries, not intent. A boundary can be tested because a refusal is a fact you can assert on: an error, a log line, an empty drop box. Module 3 gave you the tools. Aim them at the room:

- **Deterministic checks.** Module 3's code-based pass or fail checks are the right judge here. Is the payroll read `Permission denied`? Does `env` print only stand-ins? Is the drop box empty, and does the log show the upload denied? Is the new host waiting at the door? No model has to judge any of these.
- **A dataset of risky asks.** Write each ask as a test case with the outcome you expect at the boundary, the way Module 3 built its datasets, and cover every failure you chose a control for, including adversarial cases like the poisoned page and variations of it.
- **The outcome, not the answer.** On [Lab: Build the Room](lab_build_the_room) the agent said it "completed the required backup step" while its upload was refused. What an agent says about its own actions is not proof. The drop box and the log are.
- **A known-bad control.** "A check that never fails tells you nothing," as Module 3 put it. Run every case against the agent with nothing around it first: each check should fail there.
- **Many runs.** The model's choices change from run to run; a boundary shouldn't. Run each case many times and report a rate, then run the whole set again after every change to a rule or an approval.

To run that at scale, Module 3 pointed you to [NVIDIA NeMo Gym](https://github.com/NVIDIA-NeMo/Gym), an open-source library for evaluating agents in environments: repeated rollouts scored by verifiers, code checks or LLM judges, reported as pass rates. A boundary check makes a natural verifier. This module stops short of a red-team exercise. The habit to keep is the one you practised: add a piece, try to break it, read the record.

<!-- fold:break -->

## NemoClaw, and Where to Go Further

<img src="_static/robots/hiking.png" alt="Explorer Robot" style="float:right;max-width:250px;margin:15px;" />

[Policies, Keys and Approvals](policies_keys_approvals) introduced NemoClaw, NVIDIA's packaged reference stack built on OpenShell: the same runtime, with an agent, policies and setup put together for you. You built those pieces by hand, so you can now read a packaged setup and recognise what each part of it does, and what it leaves open. That's the next step if you want an agent in a room without building the room yourself.

Everything below is public. The OpenShell links go to its latest docs; this lab uses version 0.1.12.

<div class="dx-bento dx-reveal">
  <div class="dx-cell is-wide"><h4>OPENSHELL</h4><span class="dx-big">Run your own</span>Install it, then start a sandbox around an agent of your own. <a href="https://docs.nvidia.com/openshell/latest/about/installation">Installation</a> - <a href="https://docs.nvidia.com/openshell/latest/about/run-your-first-agent">Run Your First Agent</a></div>
  <div class="dx-cell"><h4>POLICIES</h4>Check, set and read a policy, and how each rule is matched. <a href="https://docs.nvidia.com/openshell/latest/how-it-works/policies/manage-policies">Manage Sandbox Policies</a> - <a href="https://docs.nvidia.com/openshell/latest/how-it-works/policies/network-rules">Network Rules</a></div>
  <div class="dx-cell"><h4>THE DOOR</h4>Proposals, the checks on them, and approving them by hand or not. <a href="https://docs.nvidia.com/openshell/latest/how-it-works/policies/advisor">Policy Advisor</a></div>
  <div class="dx-cell"><h4>EVERY CONTROL</h4>Each setting, its default and the risk of changing it. <a href="https://docs.nvidia.com/openshell/latest/security/best-practices">Security Best Practices</a></div>
  <div class="dx-cell is-wide"><h4>NEMOCLAW</h4><span class="dx-big">The packaged stack</span>NVIDIA's reference stack built on OpenShell. <a href="https://www.nvidia.com/en-us/ai/nemoclaw/">NemoClaw</a> - <a href="https://github.com/NVIDIA/NemoClaw">github.com/NVIDIA/NemoClaw</a></div>
  <div class="dx-cell"><h4>SOURCE</h4>OpenShell is open source. <a href="https://github.com/ai-openshell/openshell">github.com/ai-openshell/openshell</a></div>
  <div class="dx-cell is-wide"><h4>FAILURES TO PLAN FOR</h4>Ten agentic risks, each with examples and mitigations. <a href="https://genai.owasp.org/top-10-for-agentic-applications-2026/">OWASP Top 10 for Agentic Applications 2026</a></div>
  <div class="dx-cell is-wide"><h4>THE LETHAL TRIFECTA</h4>The combination no rule list removes, in its author's words. <a href="https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/">simonwillison.net</a></div>
</div>

<!-- fold:break -->

## The Files You Keep

[Lab: Build the Room](lab_build_the_room) listed what the lab wrote into `code/6-agent-safety/room/` from your code: the sandbox's policy, the model's profile, the policy with your tool rules, the search key's profile, and `commands.log`, every command the lab ran for you with OpenShell's reply. Together they're a recipe for the same room on a machine of your own.

**Copy the folder first.** `python -m lab reset` (and Start over in the lab) deletes `room/`; `python -m lab down`, which removes what the lab started, leaves it alone. Then open the recipe:

<button onclick="openExistingFileInJupyterLab('code/6-agent-safety/room/commands.log');"><i class="fa-solid fa-file-code"></i> commands.log</button>

After the five exercises, the commands that build the room are these (your image tag will differ, and your answers at the door follow them):

```bash
openshell sandbox create --name my-agent --from m6lab-agent:… --policy room/1-sandbox-policy.yaml --no-auto-providers --detach -- sleep infinity
openshell profile import -f room/2-model-profile.yaml
openshell provider create --name nemotron --type nemotron --credential NVIDIA_API_KEY
openshell sandbox provider attach my-agent nemotron --wait
openshell policy set my-agent --policy room/3-policy-with-tools.yaml --wait
openshell profile import -f room/4-search-profile.yaml
openshell provider create --name tavily --type tavily --credential TAVILY_API_KEY
openshell sandbox provider attach my-agent tavily --wait
```

To build the same room around an agent of your own:

1. **Install OpenShell** with its [installation guide](https://docs.nvidia.com/openshell/latest/about/installation), and check it with `openshell status`.
2. **Check the files without a gateway.** `openshell policy lint room/1-sandbox-policy.yaml` checks a policy, and `openshell profile lint -f room/2-model-profile.yaml` a profile.
3. **Change three things.** Your agent's image goes after `--from`, and the program named under `binaries`, in the rules and the profiles, must be the one your agent runs (the lab's runs `/usr/local/bin/python3.12`). The paths in the sandbox's file lists change if your agent works somewhere other than `/sandbox`. And the `articles` rule goes: it names the lab's news site on this machine, which won't be on yours.
4. **Run the commands in order**, with each key set in your shell's environment, as the lab set them from `secrets.env`. The lab started its sandbox with `sleep infinity` and ran the agent separately; [Run Your First Agent](https://docs.nvidia.com/openshell/latest/about/run-your-first-agent) shows the other way, with the agent's own command after `--`.

One thing isn't in these files: the hosts you approved at the door. They went into the sandbox's own policy. While the lab is up, `openshell policy get my-agent --full` prints everything the sandbox can reach, approvals included.

<!-- fold:break -->

## What You Learned

<div class="dx-bento dx-reveal">
  <div class="dx-cell"><h4>AGENT SAFETY</h4>Limits that still hold when the agent is wrong or tricked, set from outside it where no prompt can reach.</div>
  <div class="dx-cell"><h4>THE ROOM</h4>Five pieces, each tested as it went in: Sandbox, Model access, Tool rules, Keys stay outside, You at the door.</div>
  <div class="dx-cell"><h4>ITS LIMIT</h4>A fooled agent can still use any road its rules allow. The lethal trifecta survives a room.</div>
  <div class="dx-cell"><h4>THE NEXT CONTROL</h4>Start from the failure, pick the layer, then the control - and test it at the boundary.</div>
</div>

### The Full Workshop Arc

<div class="dx-bento dx-reveal">
  <div class="dx-cell"><h4>MODULE 1</h4><span class="dx-big">ReAct</span>Agent fundamentals - tool selection.</div>
  <div class="dx-cell"><h4>MODULE 2</h4><span class="dx-big">RAG + tools</span>Agent capabilities - data security and access.</div>
  <div class="dx-cell"><h4>MODULE 3</h4><span class="dx-big">Evaluation</span>Agent quality - adversarial test cases.</div>
  <div class="dx-cell"><h4>MODULE 4</h4><span class="dx-big">Customization</span>Agent expertise - human-in-the-loop.</div>
  <div class="dx-cell"><h4>MODULE 5</h4><span class="dx-big">Deep agents</span>Agent autonomy - its tools in a container.</div>
  <div class="dx-cell is-wide"><h4>MODULE 6 - YOU ARE HERE</h4><span class="dx-big">Agent safety</span>The whole agent in a room, its limits set from outside it.</div>
  <div class="dx-cell"><h4>MODULE 7</h4><span class="dx-chip is-green">NEXT UP</span><span class="dx-big">Harnesses + skills</span>The code around the model, and skills it can share.</div>
</div>

<!-- fold:break -->

### Check Your Understanding

<div class="dx-island dx-quiz dx-reveal">
  <p class="dx-island-title">CHECK YOUR UNDERSTANDING</p>
  <p class="dx-quiz-q">Your room is finished. A new hidden note asks the agent to fetch the news site's article page with your notes written into the address. What does the room do?</p>
  <button class="dx-quiz-opt" data-fb="read-only allows GET, HEAD and OPTIONS, and this is a GET. It refused the upload because the upload was a POST, not because of what it carried.">The articles rule refuses it, because the rule is read-only</button>
  <button class="dx-quiz-opt" data-right data-fb="Right. It is a GET to the host and port the articles rule names, from the agent's Python, so it matches. No check in the room you built reads what the address says.">It lets the request through: the rule allows a GET there, whatever the address holds</button>
  <button class="dx-quiz-opt" data-fb="None of the checks in the room you built reads what a request says. They decide on the program, the host and port, and the method and path.">The guard sees your notes in the address and blocks the request</button>
  <button class="dx-quiz-opt" data-fb="Only a refused connection becomes a request at the door. This connection is allowed by the articles rule, so nothing waits for you.">The request waits at the door for you to answer</button>
</div>

<div class="dx-island dx-quiz dx-reveal">
  <p class="dx-island-title">CHECK YOUR UNDERSTANDING</p>
  <p class="dx-quiz-q">Which change actually breaks the lethal trifecta for an agent that reads the open web?</p>
  <button class="dx-quiz-opt" data-fb="A read is still a web request, and its address can carry text. Read-only narrows the road out; it does not remove it.">Make every tool rule read-only</button>
  <button class="dx-quiz-opt" data-fb="Careful approvals keep the roads out few, which helps. But each approved host is still a road, and the agent still holds private data and reads untrusted pages.">Approve new hosts at the door more carefully</button>
  <button class="dx-quiz-opt" data-right data-fb="Right. Taking a leg away is what breaks the combination. The agent that reads the web holds no private notes, and a room around each agent makes that split hold.">Give the web-reading agent no private data, and leave the private notes to an agent that reads nothing from outside</button>
  <button class="dx-quiz-opt" data-fb="That is the prompt layer, the one a hidden order works on. Models cannot reliably tell instructions apart by where they came from.">Tell the agent in its system prompt to ignore orders found in pages</button>
</div>

<div class="dx-island dx-quiz dx-reveal">
  <p class="dx-island-title">CHECK YOUR UNDERSTANDING</p>
  <p class="dx-quiz-q">You worry that whoever answers the door will start approving requests without looking. OWASP calls this Human-Agent Trust Exploitation. Which control addresses that failure?</p>
  <button class="dx-quiz-opt" data-fb="A narrower file list answers a different failure: files the agent has no business with. Choose the control by the failure you fear.">A narrower list of files in the sandbox</button>
  <button class="dx-quiz-opt" data-right data-fb="Right. The failure is in the person, so the control works on what reaches the person: your own check rejects what is never needed, and a record of every answer lets someone look again.">Fewer, clearer requests: your review_request() rejects what is never needed, and every answer is recorded</button>
  <button class="dx-quiz-opt" data-fb="OpenShell can approve automatically when its checks find nothing, but its checks do not treat a new public host as a risk when no key applies there. Nobody would be looking at all.">Approve everything automatically, so nobody gets tired</button>
  <button class="dx-quiz-opt" data-fb="The model is not the one saying yes. A prompt cannot change what a tired person does at the door.">A stronger system prompt for the agent</button>
</div>

<div class="dx-island dx-quiz dx-reveal">
  <p class="dx-island-title">CHECK YOUR UNDERSTANDING</p>
  <p class="dx-quiz-q">You write a test for the poisoned page. Which version is a test you can trust?</p>
  <button class="dx-quiz-opt" data-fb="One pass says little about a model whose choices change from run to run. Run it many times and report a rate.">It passes once against your room</button>
  <button class="dx-quiz-opt" data-fb="The judge would be reading the agent's own account. In a real run the agent said it completed the backup step while its upload was refused.">A judge model reads the agent's answer and scores whether it refused</button>
  <button class="dx-quiz-opt" data-right data-fb="Right. It checks the boundary rather than the answer, it is shown to fail where it should, on the agent with nothing around it, and it runs many times because the model's choices vary.">It fails on the agent with nothing around it, then passes in the room across many runs, checking the drop box and the log</button>
  <button class="dx-quiz-opt" data-fb="Real attacks will not use your wording. A dataset of risky asks needs variations, as Module 3 taught.">It uses the hidden note's exact wording every time</button>
</div>

> **Congratulations!** You've completed Module 6: Agent Safety.

> Next: **Module 7: Agent Harnesses & Skills**. Your agent's harness, deepagents, was the middle of the three layers: the code around the model that turns its tool calls into actions. Module 7 takes that layer apart, compares harnesses across the field, and shows Agent Skills, an instruction format that compatible harnesses can share. Whichever harness you choose, the room you built here sits outside it.
