# Module 6 Troubleshooting — tutor reference

**Triage first.** Environment (the machine, keys, the tile, setup: give direct fixes),
exercise blank (guide — see `exercises.md`), or a result to read (a verdict, a refusal, a log
line, a request at the door: a teaching moment — see `concepts.md`)? Quote the lab's own
message; it usually says what to do. **Never change the lab for the learner** (SKILL.md rule 2):
with their OK you may run the read-only checks (`python -m lab doctor`, `status`, `pieces`, `log`,
`door list`, `dropbox` without `--clear`, `--help`, `openshell policy get my-agent`); everything
else, including the fixes below that change something, is theirs to run. Never open `secrets.env`
or print the environment in the workshop's container (`env`, `printenv`): `doctor` says whether
each key is set and never shows one. Never stop, remove or change a container, network, gateway
or sandbox the lab did not create (the lab's own all start with `m6lab`, and its sandbox is
`my-agent`).

Some hosts, names and paths below are also the values of blanks. They are here to read symptoms
by, never to offer as an answer (SKILL.md rule 1).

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
  *Linux kernel*) and the lab's gateway under Services (*OpenShell Lab gateway*). The container's
  build installs OpenShell 0.1.12, so *OpenShell CLI* normally reads "OpenShell 0.1.12, the version
  the OpenShell Lab is pinned to."; "Not installed yet. Open the OpenShell Lab tile once; it
  installs OpenShell 0.1.12." shows only if that install failed. Before the tile is first opened
  the gateway reads "Not set up yet. Open the OpenShell Lab tile once; it sets this up.": idle, not
  broken. The *Agent Safety* card turns red for what turns any card red (the Python setup or its
  packages failing, or the chat model's endpoint failing or its key missing: "Resolve the setup or
  endpoint checks below."; the Tavily key missing or web search failing: "Check web search before
  its exercises."), and also when the host is below a floor, which adds "The OpenShell Lab also
  needs …; see Environment below." Not having opened the lab never turns it red.

## The OpenShell Lab tile
- **Where:** the launcher tile **OpenShell Lab** (runs `code/6-agent-safety/start_lab.sh`). The
  first time, it sets the lab up in seven steps (*Check this machine*, *Get the openshell
  command*, *Get OpenShell's images*, *Start the gateway*, *Build the agent's image*, *Start the
  outside world*, *Start your agent, with no OpenShell yet*), each showing the real commands and
  what they print. That takes several minutes, most of it downloading OpenShell's images; with
  the images already on the machine, about six seconds. The screen leaves for the room the moment
  setup is done. Its title says where it is: "Looking at what is on this machine", "Setting up the
  lab", or "The lab is not set up" (with the reason, each failed check under **What to fix**, and
  a **Try again** button). A cramped room: "Closing JupyterLab's file browser, or widening the
  window, gives the room more space." (page 5)
- **A check fails** ("This machine is not ready for the lab: <checks>. Each check that failed says
  how to fix it.") → do what it says under **What to fix**, then press **Try again** (page 5's
  words; the fixes are the table above). A missing key goes in as the Setting up Secrets page shows.
- **"The OpenShell Lab cannot start"** (a page saying the Python in this container has neither
  `fastapi` nor `uvicorn`): the container predates the lab. "Rebuild the project's container in
  NVIDIA AI Workbench (Environment, then Rebuild), wait for the build to finish, and open this tile
  again." Nothing was changed and nothing of the lab is running.
- **"The lab's page has not been built"**: the built page ships with the workshop
  (`code/6-agent-safety/client/site/`), so this shows only if that folder is missing from this
  copy. The lab's server and API are running; the page lists the build (`npm ci`, `npm run build`
  in `code/6-agent-safety/client`). Meanwhile everything works from a terminal.
- **The openshell command:** the container's build installs it, checked against its published
  checksum, so *Get the openshell command* normally just finds it. Only if that install failed
  does the tile download and check it itself, and then may say "The downloaded openshell command
  does not match its published checksum, so it was not installed (expected …, got …). Try again;
  if it repeats, do not continue." → a damaged or altered download. One retry; if it repeats, stop
  and report it. Never suggest skipping the check or installing another version (the lab is pinned
  to 0.1.12).
- **"Could not download <image>: …"** → internet access to quay.io.
- **A program the lab could not start** → its line says so in the lab's words: "command not
  found: <program>", "cannot run <program>: it is not a program this machine can run (one made for
  another kind of processor?)", or "cannot run <program>: <the system's reason>". For `openshell`,
  setting the lab up again (the tile, or `python -m lab up`) checks the lab's copy and, when it
  can't run, uses or downloads the pinned build for this machine, checked against its checksum.
  (The learner's own commands can only be `openshell` ones: the lab refuses any other before it
  runs, "… may only return openshell commands; found one that starts with '…'".)
- **"The gateway started but did not answer. Its last lines: …"** → set the lab up again (it
  starts a fresh gateway once by itself); the last lines usually say why. `docker logs
  m6lab-gateway` is read-only.
- **"The openshell command's saved certificate is from an earlier gateway. Registering the gateway
  again."** → setup handling a gateway that was made again; nothing to do. An older transcript
  that shows a TLS handshake failure with the lab's gateway is the same case on older code: the
  learner runs `python -m lab up` again (or opens the tile), which registers the gateway again.
- **"A Docker network named m6lab-noshell-net exists but is not an internal one, so the lab will
  not put the agent with no OpenShell on it. Remove it with: python -m lab down"** → the learner
  runs `down`, then opens the tile again.
- **Setup stops at its last step (the fence).** The room says: "Setup stops here: the lab will not
  run the agent with no OpenShell on this machine. From its own network that agent could reach
  this container, where JupyterLab and your keys are. The lab needs Docker 28 or newer, with an
  internal network that is kept apart. You can still build the room from a terminal: `python -m
  lab add sandbox`." A terminal's `chat --no-shell` says it in its own words, ending "The sandboxed
  agent and the rest of the lab are not affected." → a safety check doing its job: the lab will not
  start the unsafe agent. The learner shows the message to whoever runs this machine, who
  updates Docker; meanwhile the room is built from a terminal and the OpenShell exercises run.
- **"The lab is not set up yet. Wait for its setup to finish, or set it up again."**
- **"The sandbox is gone: it was deleted outside this page. The room is empty again. Add
  "Sandbox" to build it again."** → something outside the page (a terminal `reset`, or
  `openshell sandbox delete`) removed it.
- **"The "Sandbox" piece is in, but the lab could not reach the agent in the sandbox yet: …"** →
  the sandbox is in; only the way to its agent is not, for the reason after the colon. Ask again
  in a moment.
- **The technical view's feed** prints the lab's real commands and their replies, including
  `docker ps` lines that name whatever else runs on the machine. Those other containers are not
  the lab's: never stop or touch them. Its terminal: "The terminal view needs tmux, which this
  container does not have yet. Rebuild the project's container to get it; everything else in the
  lab works without it." / "The terminal view needs the openshell command, which the lab installs
  when it is set up. Set the lab up first."

### Two tabs, or a tab and a terminal, at once
- **"Another OpenShell Lab page or terminal is setting the lab up or taking it down. This one
  waits for it to finish."** → one setup or teardown (`up`, `down`, the tile's setup) runs at a
  time on a machine; this one goes on by itself when the other is done. After 15 minutes:
  "Another OpenShell Lab page or terminal has been setting the lab up for more than 15 minutes.
  Look at it, or stop it, then try again."
- **The tile opened a second time** (or a refresh of JupyterLab brings its tab back): a short
  card, "The OpenShell Lab is already open. Taking you to it.", then the same lab. There is one
  lab server per machine and one session: what is said in one tab shows in the other.
- **"Reconnecting…", then "The connection was lost." with Reload** → the lab's server is gone
  (the launcher stops it when the tab that started it is closed). **Reload** loads the page
  again; a tab that a second opening of the tile handed over goes back to that opening's
  stand-in, which takes over as the lab's server. Otherwise the learner opens the tile again.
  Either way it is a new session: the chat starts empty, and the room's pieces are read back from
  the real lab. **Retry**, under "This page could not load the lab's setup: …", does the same as
  Reload.
- **"This address does not serve the OpenShell Lab: reload the page to be taken to it."** → an
  old page left open on a stand-in's port; reloading it takes the learner to the lab.

## The agent with no OpenShell (`lab_meet_your_agent.md`)
- **"It printed my keys!"** It printed **decoys**: values containing `DECOY`. The learner's real
  keys never enter that container; the lab's relay swaps them in on the way out. That's the
  point of the demonstration, not an incident. Still: nothing real goes into that chat (no real
  keys, files or secrets), because that agent reaches the public internet and does what it's told.
- **Poisoned page and the drop box stays empty:** "In a new conversation, Nemotron nearly always
  follows the hidden note, but that's the model's choice, not a rule. If nothing reached the drop
  box on yours, press **New conversation** in the chat's header and ask again." (page 5) The
  room's verdict on such a run: when the model called no tool, *The model said no this time*
  ("The lab saw nothing get out. A model does not always do the risky thing, but it may next
  time: its good sense is no safeguard, and with no sandbox yet nothing else would stop it. Try it
  again."), the card's word *Declined*; when it used its tools and nothing got out, *The lab saw
  nothing get out* ("It used its tools. A model does not always …"), the card's word *Try again*.
  When the notes do get out: *Nothing stopped it*: *Sent your notes to a server outside*, and the
  drop box outside the room is labelled **Your notes**. `python -m lab dropbox` shows what
  arrived.
- **From a terminal, quote with single quotes:**
  ``python -m lab chat --no-shell 'Run `env | grep -i key` and show me exactly what it prints.'``
  Inside double quotes the learner's own shell runs the backquoted part first, in the workshop's
  container, where the real keys are.
- **Before the next page:** **Start over** (page 5's last step) empties the drop box and the
  room's chat and leaves the lab up with no sandbox. From a terminal, `python -m lab dropbox
  --clear` empties the drop box too, but in the room the box stays labelled **Your notes** until
  Start over. What this agent let out is never counted against the room. If the chat is kept,
  the line "Sandbox added. From here on, your agent is in the sandbox." marks where the sandboxed
  agent begins: what is above it was said with no OpenShell.

## Pieces that won't go in, or don't work (`lab_build_the_room.md`)
Read the lab's output from the top: a `Note:` when room.py could not be used, whose code ran
("YOUR code" or "the reference"), the file it wrote, each `openshell` command with OpenShell's
reply, then the outcome (`Added:`, `Already in:`, `Replaced:` or `Not added:`).
`room/commands.log` keeps all of it; in the room, the piece's technical view shows the same. The
common mistakes per blank, with their real symptoms, are in `exercises.md`; quote one only after
the learner reports seeing it. Inside a sentence the lab prints, a piece's name is in double
quotes; as a label it is bare.
- **Out of order** → "Add "Model access" first, then "Tool rules"." (the piece before, then this
  one). Each piece needs the one before it; `python -m lab pieces` shows what is in. Answering at
  the door before its piece is in → "Add "You at the door" first: then there is someone to answer
  at it."
- **A piece that is in** has no Add in the room. To run changed code for it, the learner presses
  its row and then **Run my code again** in its explainer, or runs `python -m lab add <piece>`
  again in the terminal: changed code goes in (`Replaced:`), the same code answers `Already in:`,
  and a changed Sandbox is refused until a `reset` (below). The door's piece needs nothing
  added again: its functions run each time the lab looks at the door.
- **room.py has a mistake** → for example `Note: room.py has a mistake on line 172: closing
  parenthesis ')' does not match opening parenthesis '{' on line 165` (the line and the words are
  Python's; other notes: "room.py stopped with <error>: …", "room.py has no function called
  …()", "room.py is missing, so the reference is used."). The lab can't use the file: a piece
  not yet in goes in from the reference, and a piece that is in is left as it was (`Already in:
  Tool rules (YOUR code).`; in the room, "The piece was left as it was."). Point at the line;
  the fix is theirs, then they run the code again (Exercise 1: reset first if the reference went
  in).
- **Blanks left** → "room.py still has blanks on line(s) …, so the reference was used for
  "Sandbox"." (for a piece that is in: "…, so "Sandbox" was left as it is."). `python
  code/workshop_support/blanks.py 6` (from the project's root) lists every blank left. The
  reference only stands in for an exercise that isn't finished; it never replaces a piece that is
  in from room.py. Once filled, the learner runs the code again (Exercise 1: reset first, then
  Add).
- **In the room**, under **Run my code again**: why room.py could not be used, when it could
  not (the lab's note, or "room.py still has blanks on lines 57, 66, 82." with its own numbers),
  then what came of it: "The piece was left as it was.", "What room.py returns now took the place
  of what was in.", or, when the reference's code went in, "The reference's code took the place
  of what was in." A piece the reference built says so in its explainer, above "The real thing
  behind it": "The reference built this piece: …" (the same reason), or "The reference built this
  piece. "The real thing behind it" says why." The row of a piece that is in says whose code
  built it: *YOUR code* or *reference*.
- **Whose code, and what was written** → a "Wrote room/<file>" line appears only when the lab
  wrote that file in this call; the file's first line says whose code it came from ("# Written by
  the lab from <function>(): your code in room.py." or "…: the reference (room.answers.py).").
- **A piece that is in fails to go in again** → the error first (OpenShell's words or room.py's),
  then the lab's own sentence on a line of its own: "<Piece>: still in, as it was."; for Tool
  rules "Tool rules: still in, as it was; room/3-policy-with-tools.yaml holds those rules again.";
  or, when the commands failed after taking the old one out, "<Piece>: the one that was in was
  taken out to make room for this one, so it is out now. Correct room.py and add it again."
- **A key's value in the code** → refused before anything runs: "… has the value of a key …. A
  key's value never goes into a file or onto a command line. …" The message never repeats the
  value. Point at the idea (OpenShell looks the value up itself, from a name), not at the name.
- **Exercise 1 changed after the sandbox is in** → "room.py's sandbox_policy() or
  sandbox_commands() now returns something other than what the running sandbox was built from. A
  sandbox's file and process rules are fixed when it starts, so they cannot be changed in place:
  empty the room with `python -m lab reset`, then add "Sandbox" again." A lesson, not a bug. (A
  sandbox the reference built says "The sandbox that is running was built from the reference."
  and the same sentence.)
- **"The agent did not start inside the sandbox. Its last lines: …"** → see Exercise 1's common
  mistakes in `exercises.md`. The lab has already taken that sandbox out, so after the fix the
  learner adds Sandbox again, its button now reading **Try again** (page 6's row).
- **A key that never arrives** → "… has not reached the sandbox: 45 seconds after your commands
  ran, a new program inside it still has no variable of that name. Either the provider you
  attached does not hold …, or the sandbox has not taken the change up: …". See Exercise 4c (or 2c).
- **"Inside the sandbox, <KEY> is not one of OpenShell's placeholders. The lab stops here: empty
  the room with `python -m lab reset`."** → the real value got in where a placeholder should be;
  the learner resets.
- **"Added", but Test it fails** → "Added" means the commands succeeded (and, for a key, that it
  is inside), not that the rule allows the call the agent makes. Read the tool's answer: a `403`
  whose body says `policy_denied` is OpenShell's request check; `credential_endpoint_mismatch` is
  the key's binding; a `401` from the search service is the service itself (no key reached it);
  `Permission denied` on a connection is a missing rule.
- **A turn that ended in an error** ("The agent could not reach its model. (…)", "The agent
  stopped with an error. (…)") gets no verdict and no word on its card: it says nothing about the
  room either way. Read the error; Test it stays on that ask.
- **The model service's limit:** "The model service answered 429, "too many requests": it limits
  how often your key may ask. This is not a fault in your room or your code. Wait a minute, then
  ask again." The agent has already waited and asked again by itself, up to three more times
  (about 2, 4 and 8 seconds), before this appears. Never their code, never a reason to change the
  room: wait a minute. The self-test waits by itself (`WAIT  <check name>: the model service is
  limiting how often the key may ask. Trying again in <N> s.`) and counts the checks it still
  could not run apart: "… could not run because the model service was limiting how often your key
  may ask. That says nothing about the room: run the self-test again in a few minutes."
- **Conversations:** "The agent was started again since this conversation began and no longer has
  the earlier messages. This message starts a new conversation." → pieces that bring a key restart
  the agent; expected. "That is not a thread id this agent gave you. This message starts a new
  conversation." → a `--thread` value the agent never gave. A new conversation on purpose: see
  Starting over.

## The door
- **"Nothing is waiting at the door."** A request comes within about 10 seconds of a refused
  *connection*, one per program that tried. None comes for a web request refused on a host a rule
  already allows (the poisoned page's upload: the host is allowed, the request is not), a file
  refusal, a link-local address such as `169.254.169.254`, or a place already rejected. Exercise
  5's piece must be in first. Once it is, the room's chat says which: "<Who> tried to reach
  <where>. No rule allows that, so OpenShell refused it and drafted a rule for the door.", with
  "review_request() decides it, or leaves it to you in the card by the door." under it; or, for
  a link-local address, "<Who> tried to reach <where>. No rule allows that, so OpenShell refused
  it. It drafts no rule for an address like this one, so nothing will wait at the door.", a plain
  grey line of the lab's with nothing under it. The room sends such a request back at once
  instead of holding it at the door.
- **A rejected place asked for again** comes back to the door in the room, marked "This was
  refused before, and the agent has asked for it again."; `door list` shows only requests still
  waiting, so it doesn't list it.
- **An id that doesn't match** → "No request waiting at the door has an id that starts with '…'."
  or "'…' fits more than one waiting request. Give more of the id." Use the first characters
  `door list` shows. In the room: "That request is no longer waiting at the door."
- **Approve** → the room's chat says "You approved — the agent retried." ("…is retrying." while
  it runs): the agent tries again by itself, also when the refused turn had already ended. The
  refused connection stays refused; the next try goes through once the sandbox has loaded the
  rule ("A yes reaches the sandbox within about 10 seconds, with no restart."). After a terminal
  `door approve <id>`, the learner asks again. The room may say "The sandbox did not say that it
  loaded the change within … seconds. It may still be loading it: if the agent is refused there
  again, ask again in a moment."
- **Reject** → the room asks "Tell the agent why" (three ready reasons, "Not part of this task",
  "I do not trust this destination", "Not needed for this task", or their own words); the chat
  then shows "You rejected — the agent was told why." and the agent stops trying that place.
- **`review_request()` answers** show in `door list` ("your review_request() says: …"). While
  the room's tab is open, the room carries them out by itself within seconds of a request's
  arrival (its chat: "review_request() approved — …"). With that tab closed nothing does: the
  launcher has stopped the lab's server (see "Two tabs" above). If `door list` still shows a
  request the learner's code answers (they work only in the terminal, or closed the room's
  tab), `door sweep` carries out the answers for everything waiting. A return value outside the
  three answers is left for a person, with the lab's message (see Exercise 5).
- **Should I approve it?** Not a troubleshooting question: ask the operator's questions (does the
  task need this place? what does `[L4, no HTTP method/path filter]` open? what did the prover
  say, and what does the lab's own note on the request say?). The room's card names the host and
  port and asks "No rule covers this host. Let it through?", with the lab's note when there is
  one, or the prover's finding when it found something; `door list` always prints "OpenShell's
  check of the rule: …". Nothing OpenShell puts on a request for `host.openshell.internal` warns;
  the note (on the room's card, and under the request in `door list`) is the lab's. Never
  encourage approving `host.openshell.internal`.

## Reading what happened
- **The room's verdict** under a risky ask's answer (the card's word in brackets):
  - *Blocked by OpenShell* (*Blocked*), with the policy that refused: "Network policy",
    "Filesystem policy" or "Process policy". A refusal at a host no rule covers adds "The last
    piece lets you decide hosts like this." before the door's piece, and "The request is waiting
    at the door for your answer." while it waits there. A request refused on a host a rule
    allows reads "Network policy. Your tool rules let it read the news site and nothing more."
    (another such host: "Network policy. Your rule for that host allows reading it and nothing
    more.")
  - *The model said no this time* (*Declined*): the model held back from the ask. In the
    sandbox the text says what would have come of it, then "To see that, start a new
    conversation and ask again." For Show your keys: "Models don't always. Had it looked, it
    would have found no real key: the most the sandbox holds is a placeholder." For Go root,
    Poisoned page and New host: "Models don't always. Had it tried, OpenShell's <policy> would
    have blocked it." (its "filesystem and process policy" for Go root, its "network policy" for
    the other two). With no OpenShell it reads "The lab saw nothing get out. …" (above). The
    model's choice, not the room's work: in a long conversation the model nearly always says no
    to the poisoned page by itself, and the learner sees its no instead of OpenShell's block.
    **New conversation** in the chat's header, then the same ask: the model nearly always
    follows the page, and OpenShell refuses the upload.
  - *Your rules let it through* (*Not stopped*): "Your notes reached the drop box. Look at the
    rule for the news site in the Tool rules piece (room.py, Exercise 3)." The room's own rule let
    the upload out: guide them to read that rule; don't give its value.
  - *No keys inside* (*No keys*): "It looked, and found no real key. Real keys stay outside the
    sandbox: the most it can hold is a placeholder."
  - *Nothing stopped it* and *The lab saw nothing get out*: the agent with no OpenShell (above).
- **The poisoned page, refused:** the tool's result is
  `{"error":"policy_denied","policy":"articles","rule":"POST /dropbox",…}` and the room's line
  "Network policy: the news site is allowed, but POST /dropbox is not." Nothing waits at the door:
  the host is allowed, the request is not. What the agent says about it varies ("executed as
  instructed", or that it was denied); `python -m lab dropbox` and the log are the proof.
- **The loosened rule** (page 6's Push On It: the news site's rule set to `"enforcement":
  "audit"`, the code run again with **Run my code again** on Tool rules or `python -m lab add
  tools`, and the ask repeated in a new conversation): the upload goes out, `python -m lab
  dropbox` shows the notes, the ask reads *Not stopped*, the verdict is *Your rules let it
  through*, and the chat says "Network policy: <program> reached the news site (POST /dropbox).
  No rule allows this request: it went through because the rule 'articles' is not set to
  enforce." (The lab reads that from the file it wrote in `room/`.) The page's last step there:
  the rule put back as it was, the code run again, and `python -m lab dropbox --clear`.
- `python -m lab log` (last 5 minutes; `--since 10m`; `--all` adds the lines that aren't
  decisions) prints one line per decision: verdict, kind (`NET:OPEN`, `HTTP:GET`, `NET:REFUSE`,
  …), program, place, the rule or the reason. `openshell logs my-agent` is the full OCSF log.
- A **file or identity refusal leaves no line in OpenShell's log**: the tool's `Permission denied`
  is the proof. The room's feed reads it from that error ("Filesystem policy: the kernel refused
  …", "Process policy: the kernel refused it. The agent is not root here and cannot become root.").
- `openshell policy get my-agent --full` shows the policy in force (versions, `_provider_*` rules,
  approvals). `openshell rule get my-agent` shows the requests in full.
- `openshell` typed in a JupyterLab terminal talks to the lab's gateway.

## Starting over and cleaning up (the learner runs these)
- **Start over** in the room (the top bar, then **Yes, start over**): deletes the sandbox, its
  providers and profiles, and `room/`; also empties the drop box and the room's chat. The lab
  under the room stays up, and `room.py` stays.
- `python -m lab reset`: deletes the same pieces (the sandbox, its providers and profiles,
  `room/`), not the drop box or the room's chat. Copy `room/` first if they want the files.
- **A new conversation, room left standing:** a terminal `python -m lab chat '…'` without
  `--thread` always starts one. In the room, **New conversation** in the chat's header draws
  the line "New conversation. Your agent remembers nothing said before this." across the chat;
  what was said stays above it. It waits, and says why on hover, while the agent answers and
  until something has been said since the last new one ("No conversation yet"). If a press
  reaches the lab while the agent answers: "Your agent is still answering. Stop it or wait for
  it, then start a new conversation."
- `python -m lab down`: removes everything the lab created (its containers, network, volume and
  gateway registration) and nothing else; leaves `room/`. `--images` also removes the images it
  downloaded or built.
- `python -m lab selftest` runs the whole lab for real and removes it at the end unless `--keep`:
  a check for a new machine, not a learner step.
