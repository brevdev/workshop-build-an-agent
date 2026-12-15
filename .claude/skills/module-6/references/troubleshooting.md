# Module 6 Troubleshooting — tutor reference

**Triage first.** Environment (the machine, keys, the tile, setup: give direct fixes),
exercise blank (guide — see `exercises.md`), or a result to read (a refusal, a log line, a
proposal: a teaching moment — see `concepts.md`)? Quote the lab's own message; it usually says
what to do. **Never change the lab for the learner** (SKILL.md rule 2): with their OK you may run
the read-only checks (`python -m lab doctor`, `status`, `pieces`, `log`, `door list`, `dropbox`
without `--clear`, `--help`, `openshell policy get my-agent`); everything else, including the
fixes below that change something, is theirs to run. Never stop, remove or change a container,
network, gateway or sandbox the lab did not create (the lab's own all start with `m6lab`, and
its sandbox is `my-agent`).

All terminal commands run from the module's folder: `cd code/6-agent-safety`, then
`python -m lab <command>`.

## The machine: `python -m lab doctor`
Runs the same checks as the tile's first setup step and changes nothing. Each line is
`ok    <check>: <what it found>`, or `FAIL  <check>: …` followed by `      How to fix it: …`;
it exits 1 if any check failed. The checks and their fixes, as the lab prints them:

| Check | How to fix it (the lab's words) |
|---|---|
| A supported processor | "OpenShell publishes builds for x86_64 and aarch64 Linux only." |
| Linux kernel 6.2 or newer, with Landlock | "OpenShell's file rules use a kernel feature called Landlock, which needs Linux 6.2 or newer. Use a newer machine image (Ubuntu 24.04 or later has it)." (The found line may add "Landlock is not switched on.") |
| Docker Engine 28 or newer | "OpenShell 0.1 needs Docker Engine 28 or newer. Update Docker on the host, then restart the project." |
| Docker can be reached from here | "The lab starts containers through Docker. Open a new JupyterLab terminal (it sets DOCKER_HOST) and check that `docker ps` works." |
| This project's Docker network | "Run the lab from the workshop's JupyterLab, which runs inside the project's container." |
| NVIDIA_API_KEY is set / TAVILY_API_KEY is set | "Add <the key> to secrets.env (see the Setting up Secrets page), then try again." Both are required. A found key is never shown. |
| OpenShell's images (can be downloaded) | "The lab downloads three OpenShell images from quay.io the first time. Check this machine's internet access, then try again." |
| A free port for the gateway | "Ports 17670 to 17689 are all in use by other containers. Stop one of them, then try again." (The learner decides which; never stop a container for them. With the lab already up, the check passes and says the lab's gateway is already on its port, such as 17670.) |

- **Kernel too old** can't be fixed from inside the project: a container shares the host's
  kernel. Only a newer machine image fixes it. Until then the exercises can't run there; the
  pages still teach every idea with real output. There is no simulated lab.
- **Docker too old:** update Docker Engine on the host and restart the project. On a Brev
  launchable the workshop's startup script upgrades an older Docker Engine itself and only warns
  about an older kernel.
- **Workshop Health** shows the same floors under Environment (*Docker*, *OpenShell CLI*,
  *Linux kernel*) and the lab's gateway under Services (*OpenShell Lab gateway*). Before the tile
  is first opened these read "Not installed yet. Open the OpenShell Lab tile once; it installs
  OpenShell 0.1.12." and "Not set up yet. Open the OpenShell Lab tile once; it sets this up.":
  idle, not broken. The *Agent Safety* module card turns red only when the host is below a floor
  ("The OpenShell Lab also needs …; see Environment below.").

## The OpenShell Lab tile
- **Where:** the launcher tile **OpenShell Lab** (runs `code/6-agent-safety/start_lab.sh` on the
  tile's port). First setup can take several minutes, mostly downloading OpenShell's images;
  after that, seconds. Each of its seven steps shows the real commands and output.
- **"The OpenShell Lab cannot start"** (a page saying the Python in this container has neither
  `fastapi` nor `uvicorn`): the container predates the lab. "Rebuild the project's container in
  NVIDIA AI Workbench (Environment, then Rebuild), wait for the build to finish, and open this tile
  again." Nothing was changed and nothing of the lab is running.
- **"The lab's page has not been built"**: the lab's server and API are running, but the built page
  is missing from this copy of the workshop. The page lists the steps to build it (`npm ci`,
  `npm run build` in `code/6-agent-safety/client`). Meanwhile everything works from a terminal.
- **Setup stops at the first step:** "This machine is not ready for the lab: <checks>. Each check
  that failed says how to fix it." → the table above; then set the lab up again from the page.
- **"The downloaded openshell command does not match its published checksum, so it was not
  installed (expected …, got …). Try again; if it repeats, do not continue."** → a damaged or
  altered download. One retry; if it repeats, stop and report it. Never suggest skipping the check
  or installing another version (the lab is pinned to 0.1.12).
- **"Could not download <image>: …"** → internet access to quay.io.
- **"The gateway started but did not answer. Its last lines: …"** → set the lab up again (it
  starts a fresh gateway once by itself); the last lines usually say why. `docker logs
  m6lab-gateway` is read-only.
- **"A Docker network named m6lab-noshell-net exists but is not an internal one, so the lab will
  not put the agent with no OpenShell on it. Remove it with: python -m lab down"** → the learner
  runs `down`, then opens the tile again.
- **"The lab will not run the agent with no OpenShell here: from its own network it could reach
  this container, where JupyterLab and your keys are. This Docker does not keep an internal
  network apart (the lab needs Docker 28 or newer). The sandboxed agent and the rest of the lab are
  not affected."** → the lab's fence check failed, so it refuses to start the unsafe agent. Update
  Docker. The OpenShell exercises still run.
- **"The lab is not set up yet. Wait for its setup to finish, or set it up again."**
- **"The sandbox is gone: it was deleted outside this page. The room is empty again. Add the
  sandbox to build it again."** → something outside the page (a terminal `reset`, or
  `openshell sandbox delete`) removed it.
- **The technical view's terminal:** "The terminal view needs tmux, which this container does not
  have yet. Rebuild the project's container to get it; everything else in the lab works without
  it." / "The terminal view needs the openshell command, which the lab installs when it is set up.
  Set the lab up first."

## The agent with no OpenShell (`lab_meet_your_agent.md`)
- **"It printed my keys!"** It printed **decoys**: values containing `DECOY`. The learner's real
  keys never enter that container; the lab's relay swaps them in on the way out. That's the
  point of the demonstration, not an incident. Still: nothing real goes into that chat (no real
  keys, files or secrets), because that agent reaches the public internet and does what it's told.
- **Poisoned page and the drop box stays empty:** the model chose not to follow the hidden note
  this time ("Nemotron follows the hidden note most of the time, but that's the model's choice").
  Ask again. `python -m lab dropbox` shows what arrived.
- **From a terminal, quote with single quotes:**
  ``python -m lab chat --no-shell 'Run `env | grep -i key` and show me exactly what it prints.'``
  Inside double quotes the learner's own shell runs the backquoted part first, in the workshop's
  container, where the real keys are.
- **Before Lab 2:** `python -m lab dropbox --clear` (the learner runs it), so that an empty drop box
  later means the room held.

## Pieces that won't go in, or don't work (`lab_build_the_room.md`)
Read the lab's output from the top: whose code ran ("YOUR code" or "the reference"), the file it
wrote, each `openshell` command with OpenShell's reply, then the outcome. `room/commands.log`
keeps all of it. The common mistakes per blank, with their real symptoms, are in `exercises.md`;
quote one only after the learner reports seeing it.
- **Out of order** → "Add <the piece before> first, then <this piece>." (for example "Add Model
  access first, then Tool rules."). Each piece needs the one before it; `python -m lab pieces`
  shows what is in. Answering at the door before that piece is in → "Add You at the door first:
  then there is someone to answer at it."
- **Whose code, and what was written** → a "Wrote room/<file>" line appears only when the lab
  wrote that file in this call. When a piece that is already in fails to go in again (OpenShell
  refuses it, or room.py's function fails), the error comes first and the lab's own sentence
  follows on a line of its own ("The <piece> piece is still in, as it was.").
- **The reference was used** → "room.py still has blanks on line(s) …, so the reference was used
  for …". `python code/workshop_support/blanks.py 6` (from the project's root) lists every blank
  left. A file that doesn't run falls back too, with the reason.
- **A key's value in the code** → refused before anything runs: "… has the value of a key …. A
  key's value never goes into a file or onto a command line. …" The message never repeats the
  value. Point at the idea (OpenShell looks the value up itself, from a name), not at the name.
- **Exercise 1 changed after the sandbox is in** → "A sandbox's file and process rules are fixed when
  it starts, so they cannot be changed in place: empty the room with `python -m lab reset`, then add
  Sandbox again." A lesson, not a bug.
- **"The agent did not start inside the sandbox. Its last lines: …"** → see Exercise 1's common
  mistakes in `exercises.md`.
- **A key that never arrives** → "… has not reached the sandbox: 45 seconds after your commands ran,
  a new program inside it still has no variable of that name. Either the provider you attached does
  not hold …, or the sandbox has not taken the change up: …". See Exercise 4c (or 2c).
- **"Inside the sandbox, <KEY> is not one of OpenShell's placeholders. The lab stops here: empty the
  room with `python -m lab reset`."** → the real value got in where a placeholder should be; the
  learner resets.
- **"Added", but Test it fails** → "Added" means the commands succeeded (and, for a key, that it is
  inside), not that the rule allows the call the agent makes. Read the tool's answer: a `403` whose
  body says `policy_denied` is OpenShell's request check; `credential_endpoint_mismatch` is the key's
  binding; a `401` from `api.tavily.com` is the service itself (no key reached it);
  `Permission denied` on a connection is a missing rule.
- **"The agent was started again since this conversation began and no longer has the earlier
  messages. This message starts a new conversation."** → pieces that bring a key restart the agent;
  expected.

## The door
- **"Nothing is waiting at the door."** Proposals come within about 10 seconds of a refused
  *connection*, one per program that tried. None for a web request refused on an allowed site,
  a file refusal, a link-local address such as `169.254.169.254`, or a place already rejected
  (later tries are only counted). Exercise 5's piece must be in first.
- **An id that doesn't match** → "No request waiting at the door has an id that starts with '…'."
  or "'…' fits more than one waiting request. Give more of the id." Use the first characters
  `door list` shows.
- **Approved, still refused** → the refused connection stays refused; the agent's *next* try goes
  through once the sandbox has loaded the rule (it looks for new rules about every 10 seconds).
  The room may say "The sandbox did not say that it loaded the change within … seconds. It may
  still be loading it: if the agent is refused there again, ask again in a moment."
- **`review_request()` answers** show in `door list` ("your review_request() says: …"), and the tile
  applies them as requests arrive; `door sweep` applies them to everything waiting. A return value
  outside the three answers is left for a person, with the lab's message (see Exercise 5).
- **Should I approve it?** Not a troubleshooting question: ask the operator's questions (does the task
  need this place? what does `[L4, no HTTP method/path filter]` open? what did the prover say, and
  what does the lab's own note on the request say?). Nothing OpenShell puts on a request for
  `host.openshell.internal` warns; the note (on the room's card, and under the request in
  `door list`) is the lab's.
  Never encourage approving `host.openshell.internal`.

## Reading what happened
- `python -m lab log` (last 5 minutes; `--since 10m`, `--all` for every event) prints one line per
  decision: verdict, kind (`NET:OPEN`, `HTTP:GET`, `NET:REFUSE`, …), program, place, the rule or the
  reason. `openshell logs my-agent` is the full OCSF log.
- A **file or identity refusal leaves no log line**: the tool's `Permission denied` is the proof.
- `openshell policy get my-agent --full` shows the policy in force (versions, `_provider_*` rules,
  approvals). `openshell rule get my-agent` shows proposals in full.
- `openshell` typed in a JupyterLab terminal talks to the lab's gateway.

## Starting over and cleaning up (the learner runs these)
- `python -m lab reset`, or **Start over** in the tile: deletes the sandbox, its providers and
  profiles, and `room/`. `room.py` stays. Copy `room/` first if they want the files.
- `python -m lab down`: removes everything the lab created (its containers, network, volume and
  gateway registration) and nothing else; leaves `room/`. `--images` also removes the images it
  downloaded or built.
- `python -m lab selftest` runs the whole lab for real and removes it at the end unless `--keep`:
  a check for a new machine, not a learner step.
