<div class="dx-hero" data-eyebrow="MODULE 06 / SETUP" data-title="Setting up Secrets" data-meta="NEEDS::NVIDIA + Tavily keys|TIME::3 min"></div>

<img src="_static/robots/spyglass.png" alt="Secrets Management Robot" style="float:right; max-width:300px;margin:25px;" />

Before you build a room around an agent, set up the two API keys this module needs. Both are required: the agent's model is NVIDIA Nemotron, reached through NVIDIA's hosted API with your NVIDIA key, and its web search uses Tavily, with your Tavily key. If you saved both for Module 5, they are already in place.

Use the <button onclick="openVoila('code/secrets_management/secrets_management_6.ipynb');"><i class="fas fa-key"></i> Secrets Manager</button> to set up your API Keys. You can also launch the Secrets Manager directly from the Jupyterlab launcher.

<details class="dx-peek is-setup">
<summary>⚠️ Still Need to Set These? Expand for details!</summary>

## NVIDIA API Key <span class="dx-chip is-green">REQUIRED</span>

This key powers the agent's model: NVIDIA Nemotron, which does the agent's reasoning and chooses its tools in every chat you have with it in the lab.

NGC is the NVIDIA GPU Cloud. This is the repository for all NVIDIA software, models, and more. For this workshop, we will need an API Key in order to access models.

<details class="dx-peek is-setup">
<summary>⚠️ Don't have an account?</summary>

You can get free non-commercial access to NVIDIA NIMs with an [NVIDIA Developer Account](https://developer.nvidia.com/developer-program).
</details>

<details class="dx-peek is-setup">
<summary>⚠️ Don't have an API Key?</summary>

Manage your API Keys from the [NGC console](https://org.ngc.nvidia.com/setup/api-keys).

</details>

## Tavily API Key <span class="dx-chip is-green">REQUIRED</span>

Tavily is a search API designed for AI agents. Your agent's web search tool calls it, and keeping this key out of the agent's room is the lab's Exercise 4, Keys stay outside.

<details class="dx-peek is-setup">
<summary>⚠️ Don't have an account?</summary>

You can get free access to Tavily with a [Tavily Developer Account](https://tavily.com/).
</details>

<details class="dx-peek is-setup">
<summary>⚠️ Don't have an API Key?</summary>

Manage your API Keys from the [Tavily Dashboard](https://app.tavily.com/home).

</details>

## LangSmith API Key <span class="dx-chip">OPTIONAL</span>

The Secrets Manager also has a field for a LangSmith key. Nothing in this module uses it, so leave that field as it is.

</details>

## Where Your Keys Go

The lab reads both keys from `secrets.env`, the file the Secrets Manager saves them to. The agent itself never holds either one:

- **With nothing around it**, in [Lab: Meet Your Agent](lab_meet_your_agent), the agent holds fake keys. A small relay inside the workshop's container swaps in your real key on calls to the agent's model and to web search, and on nothing else.
- **Inside its room**, the agent holds a stand-in for each key, which is not a key at all. OpenShell keeps the real key outside the room and adds it on the way out, only on a call to the one host that key belongs to. [Policies, Keys and Approvals](policies_keys_approvals) shows how.
- **In what the lab shows you**, from the commands it runs to what they print, your keys are masked out. The files the lab writes from your code name a key, such as `NVIDIA_API_KEY`, and never hold its value.

## Ready to Go!

The lab needs one more thing, and it checks it for you when it first opens: a machine OpenShell can run on, with Linux 6.2 or newer and Docker Engine 28 or newer. With your keys saved, head over to [Why Agents Need a Room](why_agents_need_a_room) to see what goes wrong when an agent's only limits live inside it.
