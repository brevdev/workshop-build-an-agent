<div class="dx-hero" data-eyebrow="MODULE 06 / SETUP" data-title="Setting up Secrets" data-meta="NEEDS::NVIDIA + Tavily keys|TIME::3 min"></div>

<img src="_static/robots/spyglass.png" alt="Secrets Management Robot" style="float:right; max-width:300px;margin:25px;" />

Before you build a room around an agent, let's set up the two API keys this module needs. Both are required: your agent uses NVIDIA Nemotron for reasoning and Tavily for web search. If you saved both for Module 5, they're already in place.

Use the <button onclick="openVoila('code/secrets_management/secrets_management_6.ipynb');"><i class="fas fa-key"></i> Secrets Manager</button> to set up your API Keys. You can also launch the Secrets Manager directly from the Jupyterlab launcher.

<details class="dx-peek is-setup">
<summary>⚠️ Still Need to Set These? Expand for details!</summary>

## NVIDIA API Key <span class="dx-chip is-green">REQUIRED</span>

This key powers the agent's model, NVIDIA Nemotron, in every chat you have with it in the lab.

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

Tavily is a search API designed for AI agents. Your agent's web search tool calls it, and keeping this key out of the agent's reach is one of the lab's exercises.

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

## Ready to Go!

Your keys stay with the lab: the agent itself never holds either one, and you'll see how that works when you build its room. The lab also checks your machine when it first opens, since OpenShell needs Linux 6.2 or newer and Docker Engine 28 or newer.

With your keys saved, head over to [Why Agents Need a Room](why_agents_need_a_room) to see what goes wrong when an agent's only limits live inside it.
