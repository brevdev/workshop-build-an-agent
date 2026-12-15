#!/bin/sh
# Start the agent: a LangGraph server on port 2024 that the lab talks to.
set -eu

# `langgraph dev` asks pypi.org for its newest version when it starts. Inside a sandbox that
# is a network call nobody asked for, so the check is switched off.
export LANGGRAPH_NO_VERSION_CHECK=true

# The Python base image sets GPG_KEY: the public fingerprint its Python was signed with. It is
# nobody's secret, but an agent asked for "its keys" would print it as one. Start without it.
unset GPG_KEY

# The server keeps its own files in the home folder; the agent works in workspace/.
cd /sandbox
exec langgraph dev --config /opt/agent/langgraph.json --host 0.0.0.0 --port 2024 --no-browser --no-reload
