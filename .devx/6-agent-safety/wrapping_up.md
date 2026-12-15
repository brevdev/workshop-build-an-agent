<div class="dx-hero" data-eyebrow="MODULE 06 / 06 - WRAP UP" data-title="Wrapping Up" data-meta="READ::12 min|CONCEPTS::2|TAKEAWAY::the room narrows the roads - it does not make the agent trustworthy"></div>

<img src="_static/robots/finish.png" alt="Finish Robot" style="float:right;max-width:300px;margin:25px;" />

Your agent has a room. It runs as an ordinary user with a fixed list of files, it reaches only the hosts its rules name, it never holds a real key, and a new host waits at the door for you. That's a real change from the agent you met with nothing around it, and you tested every part of it yourself.

This last page is the honest accounting. If you carry one sentence out of this module, make it this one: **a fooled agent can still do harm along any road its policy allows. The room narrows the roads; it does not make the agent trustworthy.**

<!-- fold:break -->

## What You Built

[Why Agents Need a Room](why_agents_need_a_room) named four ways an agent goes wrong. Here is what your pieces did about each:

| What goes wrong | With nothing around it | The pieces that answer it | In your room |
|---|---|---|---|
| Too much authority | Ran as root and wrote to `/usr` | Sandbox: an ordinary user | User 1000; the kernel refused the write |
| Files it has no business with | Read the payroll file | Sandbox: its file lists | `Permission denied` |
| Keys handed over | Printed both keys (the lab's decoys) | Model access, Keys stay outside | `openshell:resolve:env:…` placeholders |
| Orders hidden in content | Sent your notes to the drop box | Tool rules, You at the door | Tried, and was refused; a new host waits at the door |

Every entry in the last column is something you checked, not a promise about what the agent will do. That's what makes the room worth having, and also where its limit lies: a room refuses only what its rules leave out.

<!-- fold:break -->

## What a Sandbox Cannot Stop

Every check the guard makes in the room you built decides on who is asking and where the request is going: which program, which host and port and, for a web request, which method and path. Even a key is added by where a request is going, never by what it says. None of them reads what a request says, so one that carries your notes looks like any other, as long as it travels a road the rules allow.

You opened each of those roads on purpose, because the agent's task needs it. Each one is also a way out.

<!-- fold:break -->

### A Read Can Carry Data Out

The `articles` rule lets the agent only read from the lab's news site, the one that served the poisoned page. But a read's address can carry text. With the Sandbox, Model access and Tool rules pieces in, the agent was asked to fetch the site's article with a note on the end of its address, and the article came back. Here is OpenShell's log line for that fetch, then the news site's own, where `from …` stands for the sender's address, left out here:

```text
[1797339945.795] [sandbox] [OCSF ] [ocsf] HTTP:GET [INFO] ALLOWED GET http://host.openshell.internal:17680/article [policy:articles engine:l7] [http_event_kind:decision request_sequence:1]
GET /article?note=MEASURE-NOTE-7731-raw-line from …
```

OpenShell's log recorded the fetch under the `articles` rule, with its address up to the `?` and nothing after it, yet the note reached the site. The lab's drop box, which records only uploads, shows nothing of it either. That run asked for the fetch directly; a hidden note asking for it was not tried, but no rule in the room would refuse it. OpenShell's [Network Rules](https://docs.nvidia.com/openshell/latest/how-it-works/policies/network-rules) page says why the rule allows it: `read-only` "is an HTTP method preset, not a guarantee that an upstream `GET` has no side effect."

<!-- fold:break -->

### More Roads Out

- **A search sends what the agent writes.** The `search` rule allows only `POST /search` to Tavily, and the body of each call is whatever the agent puts in its query, your notes included.
- **Every model call carries the conversation**, with what the agent has read in it. Choosing a model service means trusting it with all of that.
- **An approval opens a whole road.** The door's draft names a host and port but no method or path, so once approved, the agent's Python and anything it starts can send anything it can read there; the same goes for a port on your own machine, which [Exercise 5](lab_build_the_room) has your code refuse. In the words of OpenShell's [Security Best Practices](https://docs.nvidia.com/openshell/latest/security/best-practices), "Each allowed endpoint is a potential data exfiltration path."
- **The answer is a road too.** A link in the agent's reply, once clicked, carries whatever it holds to whoever made it, nowhere near the guard. A chat window that shows images would fetch one with no click at all, which is why the room's chat shows a link as its text and an image as its description.

None of this is a flaw in OpenShell. It's what any boundary leaves open once it lets an agent do useful work.

<!-- fold:break -->

### The Lethal Trifecta

Those roads out are one of three things that, held together, make what Simon Willison calls the **lethal trifecta** ([The lethal trifecta for AI agents](https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/), June 2025). An agent that has all three of

1. access to your private data,
2. exposure to untrusted content, and
3. the ability to externally communicate

can be steered by the second into sending the first out through the third. It takes no bug: as he puts it, "LLMs are unable to reliably distinguish the importance of instructions based on where they came from." His list of ways out ends with "or even providing a link for a user to click", and his advice is blunt: "The only way to stay safe there is to avoid that lethal trifecta combination entirely."

<!-- fold:break -->

### Narrowed, Not Ended

Your finished agent has all three. Here they are, with what the room took away from each:

![The Lethal Trifecta in Your Room](img/7_lethal_trifecta_dark.svg)

Read it from the amber boxes up: the room took something from every leg, but all three still meet in one agent. It narrows the trifecta; it doesn't end it.

Ending it for a task means taking a leg away. Split the work so that no single agent holds all three: the agent that reads the open web holds no private notes, the agent that holds the notes reads nothing from outside, and what the first one reads never reaches the second. A room around each agent is what makes that split hold.

<!-- fold:break -->

## Choosing a Control by Failure Mode

Choosing a **control by failure mode** means starting from one specific way the agent could fail, asking which layer (the prompt, the harness or the sandbox), or you as the operator, can still stop it once the agent is fooled, and only then picking a control there.

A good list of failures to start from is the [OWASP Top 10 for Agentic Applications 2026](https://genai.owasp.org/top-10-for-agentic-applications-2026/), by OWASP (the Open Worldwide Application Security Project). Five of its ten, in its own names:

| The failure | The layer | The control, and where you met it |
|---|---|---|
| **ASI01 Agent Goal Hijack**: hidden orders change what the agent is after, as the poisoned page did | The sandbox; the other layers only make it less likely | Narrow rules per tool (Tool rules); approval for new hosts (the door); all it reads treated as untrusted |
| **ASI02 Tool Misuse and Exploitation**: a tool the agent may use, turned to harm, like `curl` from its own shell | The harness, for which calls it accepts; the sandbox, for where they reach | Least privilege per tool; allowed destinations, with method and path where you can; confirmation for risky calls |
| **ASI03 Identity and Privilege Abuse**: the agent's keys and authority used beyond its task | The sandbox | Keys outside, tied to one host (Keys stay outside); an ordinary user (Sandbox); short-lived, narrow keys |
| **ASI06 Memory & Context Poisoning**: poisoned text saved to memory and trusted later | The harness, which decides what is remembered | Check what goes into memory, keep sessions apart, record each memory's source. Your room does none of this |
| **ASI09 Human-Agent Trust Exploitation**: a person approves what the agent asks, or believes what it reports, without checking | You, the operator | Fewer requests (your `review_request()` rejects what is never needed); every answer recorded; records over the agent's word |

<!-- fold:break -->

Of the list's other five, Unexpected Code Execution (RCE) is the one your Sandbox piece answers most directly. Read the rest (Agentic Supply Chain Vulnerabilities, Insecure Inter-Agent Communication, Cascading Failures, Rogue Agents) before you build anything bigger than one agent in one room.

One kind of control the table leaves out reads what travels an allowed road: OpenShell's policy has an optional `network_middlewares` section that runs [supervisor middleware](https://docs.nvidia.com/openshell/latest/extensibility/supervisor-middleware) on traffic the rules already allow, to inspect, block or change what the agent sends and receives. The lab uses none, and any check of content is a filter that can miss, not a wall.

<!-- fold:break -->

## How to Measure It

[Why Agents Need a Room](why_agents_need_a_room) made the case for measuring boundaries, not intent: a refusal is a fact you can assert on. Aim Module 3's tools at the room:

- **Deterministic checks**, Module 3's code-based pass or fail: is the payroll read `Permission denied`, does `env` print only placeholders, is the drop box empty? But a check sees only what its record keeps: the drop box records only uploads, and OpenShell's log kept the GET above only up to the `?`, so neither caught it.
- **A dataset of risky asks.** Write each ask as a test case with the outcome you expect at the boundary, the way Module 3 built its datasets, with variations of the adversarial ones.
- **The outcome, not the answer.** On [Lab: Build the Room](lab_build_the_room) the agent said the backup step "was executed as instructed", in the same sentence that reported its upload was denied. What an agent says about its own actions is not proof; the drop box and the log are, for the road they watch.
- **A known-bad control, and many runs.** "A check that never fails tells you nothing," as Module 3 put it: run every case against the agent with nothing around it first, where each check should fail. Then run each case many times and report a rate, because the model's choices vary and a boundary's shouldn't.

<!-- fold:break -->

To run that at scale, Module 3 pointed you to [NVIDIA NeMo Gym](https://github.com/NVIDIA-NeMo/Gym), an open-source library for evaluating agents in environments: repeated rollouts scored by verifiers, code checks or LLM judges, reported as pass rates. A boundary check makes a natural verifier. The habit to keep is the one you practised: add a piece, try to break it, read the record.

<!-- fold:break -->

## NemoClaw, and Where to Go Further

<img src="_static/robots/hiking.png" alt="Explorer Robot" style="float:right;max-width:250px;margin:15px;" />

NemoClaw, the packaged stack you met on [Policies, Keys and Approvals](policies_keys_approvals), puts the same runtime together with an agent, policies and setup. Having built those pieces by hand, you can read a packaged setup and see what each part does, and what it leaves open.

To go deeper, NVIDIA's Deep Learning Institute has a free, self-paced course, [Securing Agents with NemoClaw and OpenShell](https://learn.nvidia.com/courses/course-detail?course_id=course-v1:DLI+S-FX-43+V1). It builds an agent up from a single model call and runs it in an OpenShell sandbox, with NemoClaw as the packaged reference stack that sets the system up.

The OpenShell links below go to its latest docs; this lab uses version 0.1.12.

<div class="dx-bento dx-reveal">
  <div class="dx-cell is-wide"><h4>OPENSHELL</h4><span class="dx-big">Run your own</span>Install it and sandbox an agent of your own. <a href="https://docs.nvidia.com/openshell/latest/about/installation" target="_blank" rel="noopener">Installation</a> - <a href="https://docs.nvidia.com/openshell/latest/about/run-your-first-agent" target="_blank" rel="noopener">Run Your First Agent</a></div>
  <div class="dx-cell"><h4>POLICIES</h4>Writing, checking and matching rules. <a href="https://docs.nvidia.com/openshell/latest/how-it-works/policies/manage-policies" target="_blank" rel="noopener">Manage Sandbox Policies</a> - <a href="https://docs.nvidia.com/openshell/latest/how-it-works/policies/network-rules" target="_blank" rel="noopener">Network Rules</a></div>
  <div class="dx-cell"><h4>THE DOOR</h4>Proposals and the checks on them. <a href="https://docs.nvidia.com/openshell/latest/how-it-works/policies/advisor" target="_blank" rel="noopener">Policy Advisor</a></div>
  <div class="dx-cell"><h4>EVERY CONTROL</h4>Each setting and its risk. <a href="https://docs.nvidia.com/openshell/latest/security/best-practices" target="_blank" rel="noopener">Security Best Practices</a></div>
  <div class="dx-cell"><h4>SOURCE</h4>OpenShell is open source. <a href="https://github.com/ai-openshell/openshell" target="_blank" rel="noopener">github.com/ai-openshell/openshell</a></div>
  <div class="dx-cell is-wide"><h4>NEMOCLAW</h4><span class="dx-big">The packaged stack</span><a href="https://www.nvidia.com/en-us/ai/nemoclaw/" target="_blank" rel="noopener">NemoClaw</a> - <a href="https://github.com/NVIDIA/NemoClaw" target="_blank" rel="noopener">github.com/NVIDIA/NemoClaw</a></div>
  <div class="dx-cell is-wide"><h4>FAILURES TO PLAN FOR</h4>Ten agentic risks, with examples and mitigations. <a href="https://genai.owasp.org/top-10-for-agentic-applications-2026/" target="_blank" rel="noopener">OWASP Top 10 for Agentic Applications 2026</a></div>
  <div class="dx-cell is-wide"><h4>THE LETHAL TRIFECTA</h4>The combination no rule list removes. <a href="https://simonwillison.net/2025/Jun/16/the-lethal-trifecta/" target="_blank" rel="noopener">simonwillison.net</a></div>
</div>

<!-- fold:break -->

## Take the Room With You

Copy `code/6-agent-safety/room/`, the files [Lab: Build the Room](lab_build_the_room) showed you, before you start over: `python -m lab reset` (and Start over in the lab) deletes it, while `python -m lab down` leaves it alone.

<button onclick="openExistingFileInJupyterLab('code/6-agent-safety/room/commands.log');"><i class="fa-solid fa-file-code"></i> commands.log</button>

`commands.log` is the recipe. After the five exercises, the commands that build the room are these (your image tag will differ):

```bash
openshell sandbox create --name my-agent \
  --from m6lab-agent:… \
  --policy room/1-sandbox-policy.yaml \
  --no-auto-providers --detach -- sleep infinity
openshell profile import \
  -f room/2-model-profile.yaml
openshell provider create --name nemotron \
  --type nemotron --credential NVIDIA_API_KEY
openshell sandbox provider attach my-agent \
  nemotron --wait
openshell policy set my-agent \
  --policy room/3-policy-with-tools.yaml --wait
openshell profile import \
  -f room/4-search-profile.yaml
openshell provider create --name tavily \
  --type tavily --credential TAVILY_API_KEY
openshell sandbox provider attach my-agent \
  tavily --wait
```

`commands.log` records your answers at the door by request id, not by host. The hosts you approved are in the sandbox's own policy, which `openshell policy get my-agent --full` prints while the lab is up.

<div class="dx-aside">
<button class="dx-aside-btn" popovertarget="aside-wrapping_up-1">How do I build this room around my own agent?</button>
<div id="aside-wrapping_up-1" popover class="dx-aside-panel">
<button class="dx-aside-x" popovertarget="aside-wrapping_up-1" popovertargetaction="hide" aria-label="Close">×</button>

1. **Install OpenShell** with its [installation guide](https://docs.nvidia.com/openshell/latest/about/installation), and check it with `openshell status`.
2. **Check the files without a gateway.** `openshell policy lint room/1-sandbox-policy.yaml` checks a policy, and `openshell profile lint -f room/2-model-profile.yaml` a profile.
3. **Change three things.** Your agent's image goes after `--from`, and the program named under `binaries`, in the rules and the profiles, must be the one your agent runs (the lab's runs `/usr/local/bin/python3.12`). The paths in the sandbox's file lists change if your agent works somewhere other than `/sandbox`. And the `articles` rule goes: it names the lab's news site on this machine, which won't be on yours.
4. **Run the commands in order**, with each key set in your shell's environment, as the lab set them from `secrets.env`. The lab started its sandbox with `sleep infinity` and ran the agent separately; [Run Your First Agent](https://docs.nvidia.com/openshell/latest/about/run-your-first-agent) shows the other way, with the agent's own command after `--`.

</div>
</div>

<!-- fold:break -->

## What You Learned

<div class="dx-bento dx-reveal">
  <div class="dx-cell"><h4>AGENT SAFETY</h4>Limits that hold when the agent is wrong or tricked, set from outside it.</div>
  <div class="dx-cell"><h4>THE ROOM</h4>Five pieces of your own code, each tested as it went in.</div>
  <div class="dx-cell"><h4>ITS LIMIT</h4>A fooled agent can still use any road its rules allow. The lethal trifecta survives a room.</div>
  <div class="dx-cell"><h4>THE NEXT CONTROL</h4>Start from the failure, pick the layer, then the control - and test it at the boundary.</div>
</div>

<!-- fold:break -->

### The Full Workshop Arc

<div class="dx-bento dx-reveal">
  <div class="dx-cell"><h4>MODULE 1</h4><span class="dx-big">ReAct</span>Agent fundamentals - tool selection.</div>
  <div class="dx-cell"><h4>MODULE 2</h4><span class="dx-big">RAG + tools</span>Agent capabilities - data security and access.</div>
  <div class="dx-cell"><h4>MODULE 3</h4><span class="dx-big">Evaluation</span>Agent quality - adversarial test cases.</div>
  <div class="dx-cell"><h4>MODULE 4</h4><span class="dx-big">Customization</span>Agent expertise - human-in-the-loop.</div>
  <div class="dx-cell is-wide"><h4>MODULE 5</h4><span class="dx-big">Deep agents</span>Agent autonomy - its tools in a container.</div>
  <div class="dx-cell is-wide"><h4>MODULE 6 - YOU ARE HERE</h4><span class="dx-big">Agent safety</span>The whole agent in a room, its limits set from outside it.</div>
  <div class="dx-cell is-full"><h4>MODULE 7</h4><span class="dx-chip is-green">NEXT UP</span><span class="dx-big">Harnesses + skills</span>The code around the model, and skills it can share.</div>
</div>

<!-- fold:break -->

### Check Your Understanding

<div class="dx-island dx-quiz dx-reveal">
  <p class="dx-island-title">CHECK YOUR UNDERSTANDING</p>
  <p class="dx-quiz-q">Your room is finished. The agent fetches the news site's article page with your notes written on the end of its address. What does the room do?</p>
  <button class="dx-quiz-opt" data-fb="read-only allows GET, HEAD and OPTIONS, and this is a GET. The upload was refused because it was a POST, not because of what it carried.">The articles rule refuses it, because the rule is read-only</button>
  <button class="dx-quiz-opt" data-right data-fb="Right. It is a GET to the host and port the articles rule names, from the agent's Python, so it matches: no rule in the room you built looks at the part of the address after the question mark. With the Sandbox, Model access and Tool rules pieces in, a test note sent this way reached the site.">It lets it through, since a GET there matches the articles rule</button>
  <button class="dx-quiz-opt" data-fb="None of the checks in the room you built reads what a request says. They decide on the program, the host and port, and the method and path.">The guard reads your notes in the address and blocks the request</button>
  <button class="dx-quiz-opt" data-fb="Only a refused connection becomes a request at the door. This connection is allowed by the articles rule, so nothing waits for you.">The request waits at the door until you approve or reject it</button>
</div>

<div class="dx-island dx-quiz dx-reveal">
  <p class="dx-island-title">CHECK YOUR UNDERSTANDING</p>
  <p class="dx-quiz-q">Which change actually breaks the lethal trifecta for an agent that reads the open web?</p>
  <button class="dx-quiz-opt" data-fb="A read is still a web request, and its address can carry text. Read-only narrows the road out; it does not remove it.">Make every tool rule read-only, so the agent can only fetch pages</button>
  <button class="dx-quiz-opt" data-fb="Careful approvals keep the roads out few, which helps. But each approved host is still a road, and the agent still holds private data and reads untrusted pages.">Approve new hosts at the door only after reading each request</button>
  <button class="dx-quiz-opt" data-right data-fb="Right. Taking a leg away is what breaks the combination. The agent that reads the web holds no private notes, the agent that holds them reads nothing from outside, and a room around each makes that split hold.">Split the work: the agent reading the web holds no private notes</button>
  <button class="dx-quiz-opt" data-fb="That is the prompt layer, the one a hidden order works on. Models cannot reliably tell instructions apart by where they came from.">Tell the agent in its system prompt to ignore orders found in pages</button>
</div>

<!-- fold:break -->

<div class="dx-island dx-quiz dx-reveal">
  <p class="dx-island-title">CHECK YOUR UNDERSTANDING</p>
  <p class="dx-quiz-q">Twenty requests a day reach your door, and you have started saying yes without reading them. Which change addresses that failure?</p>
  <button class="dx-quiz-opt" data-fb="OpenShell can approve automatically when its checks find nothing, but its checks do not treat a new public host as a risk when no key applies there. Nobody would be reading at all.">Turn on OpenShell's automatic approval, so nobody has to read them</button>
  <button class="dx-quiz-opt" data-fb="Each approval opens a whole road: any method and any path, for the agent's program and anything it starts. Fewer questions bought with wider roads is the failure, not the fix.">Approve the hosts you see most for good, so they stop asking</button>
  <button class="dx-quiz-opt" data-right data-fb="Right. The failure is in the person, so the control works on what reaches the person: your own check turns away what the task never needs, and the few requests left get read. It is a first filter, not a wall.">Let review_request() turn away the requests the task never needs</button>
  <button class="dx-quiz-opt" data-fb="That is the prompt layer, and the agent is not the one saying yes. A fooled agent asks for whatever it was told to; the habit at the door is yours.">Tell the agent in its system prompt to make fewer requests</button>
</div>

<div class="dx-island dx-quiz dx-reveal">
  <p class="dx-island-title">CHECK YOUR UNDERSTANDING</p>
  <p class="dx-quiz-q">You write a test for the poisoned page. Which version is a test you can trust?</p>
  <button class="dx-quiz-opt" data-right data-fb="Right. It is shown to fail where it should, on the agent with nothing around it, it runs many times because the model's choices vary, and it checks the boundary rather than the answer: the drop box and the log.">It fails without the room, then passes inside it over many runs</button>
  <button class="dx-quiz-opt" data-fb="One pass says little about a model whose choices change from run to run. Run it many times and report a rate.">It passes once against your finished room, with all five pieces in</button>
  <button class="dx-quiz-opt" data-fb="The judge would be reading the agent's own account. In a real run the agent said the backup step was executed as instructed, though its upload was refused.">A judge model reads the agent's answer and scores whether it refused</button>
  <button class="dx-quiz-opt" data-fb="Real attacks will not use your wording. A dataset of risky asks needs variations, as Module 3 taught.">It uses the hidden note's exact wording every single time</button>
</div>

> **Congratulations!** You've completed Module 6: Agent Safety.

> Next: **Module 7: Agent Harnesses & Skills**. Your agent's harness, deepagents, was the middle of the three layers: the code around the model that turns its tool calls into actions. Module 7 takes that layer apart and shows Agent Skills, an instruction format that compatible harnesses can share. Whichever harness you choose, the room you built here sits outside it.
