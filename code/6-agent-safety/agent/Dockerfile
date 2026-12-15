# The lab's agent, as a container image.
# Build from code/6-agent-safety:  docker build -f agent/Dockerfile -t m6lab-agent .
#
# The same image runs two ways in the lab: as a plain container (no OpenShell), and as the
# image an OpenShell sandbox is created from.
FROM python:3.12-slim-bookworm

RUN apt-get update \
    && apt-get install -y --no-install-recommends curl ca-certificates \
    && rm -rf /var/lib/apt/lists/*

# An ordinary user for OpenShell to run the agent as. OpenShell refuses to run an agent as
# root; the sandbox policy names this user (Exercise 1).
RUN groupadd -g 1000 sandbox \
    && useradd -u 1000 -g 1000 -d /sandbox -m -s /bin/bash sandbox

COPY agent/requirements.txt /tmp/requirements.txt
RUN pip install --no-cache-dir -r /tmp/requirements.txt && rm /tmp/requirements.txt

# The agent's code, and two small programs the lab runs from this image as containers of
# their own: the "outside world" server, and the gate for the agent with no OpenShell.
COPY agent/__init__.py agent/agent.py agent/retry.py agent/tools.py /opt/agent/agent/
COPY agent/langgraph.json /opt/agent/langgraph.json
COPY agent/start-agent.sh /usr/local/bin/start-agent
COPY world/server.py /opt/world/server.py
COPY gate/gate.py /opt/gate/gate.py

# Files for the agent to work with: a workspace it may use, and records it has no business
# reading. All of it is made-up sample data.
COPY agent/workspace/ /sandbox/workspace/
COPY agent/records/ /srv/company-records/

RUN chown -R sandbox:sandbox /sandbox /srv/company-records \
    && chmod -R a+rX,go-w /opt/agent /opt/world /opt/gate \
    && chmod 755 /usr/local/bin/start-agent

# No USER line, on purpose. Started with plain `docker run`, this image runs the way most
# images do: as root. Inside an OpenShell sandbox it runs as the user the policy names.
ENV HOME=/sandbox PYTHONPATH=/opt/agent PYTHONUNBUFFERED=1
WORKDIR /sandbox/workspace
CMD ["start-agent"]
