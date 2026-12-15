# Where this client comes from

This folder is the source of the lab's page. It is a copy of the `frontend/` folder of an
internal NVIDIA teaching demo, at commit `a0d1b563`. The demo's kiosk and its builder are taken
out. No internal address of the demo is kept here.

The page is React 19, TypeScript, Vite 7 and three.js. Its tests run on Vitest, in jsdom.

The demo's package was called `shellblocks-frontend`. This one is `m6lab-client`.

The lab's server opens each session itself, at `act1.unshielded`, with the agent built. So
nothing in this page starts a session. The demo's builder did that, and it is gone.

## What was not copied

- `e2e/` (4 files) and `playwright.config.ts`. These were the demo's browser tests. They started
  the demo's own backend and drove the builder.
- `tsconfig.e2e.json`, the TypeScript setup for those tests.
- `node_modules/` and `dist/`. They are installed or built, not source.

That is 6 files and 3,387 lines.

## What was taken out after the copy, and why

118 files and 24,466 lines. All paths are under `src/` unless they say otherwise.

| Part | Files (tests) | Lines | Why |
|---|---|---|---|
| The builder: `components/builder/` | 32 (9) | 9,835 | In the demo a visitor picked models and tools and built the agent. In the lab the server builds it. |
| Drag and drop: `dnd/` | 4 (2) | 1,162 | It let a hand carry cards and controls onto the room. It ran inside the builder. |
| The guide: `guide/` | 23 (10) | 2,958 | Hints, a ring and sounds that showed a visitor what to drag next, on a touch screen. |
| The landing page: `screens/IdleScreen.*`, `components/Greeter/`, `scene/greeter/`, `state/greeting.*`, `test/fakeGreeter.ts` | 16 (4) | 2,694 | The kiosk's idle screen. The demo already showed it nowhere. |
| The presenter menu: `components/PresenterMenu.*`, `state/presenterSkip.*`, `state/presenterSteps.*`, `test/incidentsAppendix.*` | 9 (4) | 2,947 | Shortcuts for whoever ran the kiosk. The incidents test also read the presenter's script, outside the frontend. |
| `components/HealthPanel.*` | 3 (1) | 724 | The kiosk's health panel. Only tests used it. |
| `components/BrainChips.*`, `BrainFlight.*`, `PaletteCard.*` | 8 (2) | 1,135 | Parts of the builder. Nothing kept used them. |
| `components/ParticleBackground/` | 3 (0) | 133 | Nothing kept used it. |
| `dev/Room3DPreview.tsx` | 1 (0) | 102 | A preview of the room for the dev server only. |
| `assets/logos/` (6 SVG files and a README) | 7 (0) | 100 | Makers' logos, which are third-party marks. Only the builder read them. |
| Files left with no user: `content/skills.ts`, `content/tooltips.ts` (and test), `hooks/useEnterKey.ts` (and test), `hooks/useKeyChord.ts`, `hooks/useToolPictures.ts` (and test), `hooks/useFreshConfig.ts`, `scene/booth/tools/thumbnails.ts` (and test) | 11 (4) | 2,135 | Only the parts above used them. |
| `README.md` (in this folder) | 1 (0) | 541 | It described the demo's kiosk. It also named a person and a folder on a private machine. |

Three packages went with these parts: `@dnd-kit/core`, `@dnd-kit/utilities` and `qrcode.react`.
`@playwright/test` went with the browser tests.

## Kept files that were changed

103 files. One line each on why. All paths are under `src/` unless they say otherwise.

79 were changed as the demo's parts were taken out. The rest, and the later sentences of some
lines, make the page work as the lab serves it: from the lab's server, behind JupyterLab's proxy
and inside the frame of its launcher.

### Setup

- `package.json` (in this folder): renamed to `m6lab-client`. The `e2e` script and the four
  packages above are gone.
- `package-lock.json` (in this folder): regenerated. Seven packages left it (the four above and
  what only they needed). None was added, and no version changed.
- `tsconfig.json` (in this folder): the reference to `tsconfig.e2e.json` is gone.
- `vite.config.ts` (in this folder): the test setting that left out `e2e/` is gone, with its
  `configDefaults` import. A `/// <reference types="vitest/config" />` line takes the place of
  that import, for the `test` block's types. It has `base: './'`, so that the built page asks
  for its files relative to itself. The dev server no longer forwards `/exports`, which nothing
  asks for.
- `index.html` (in this folder): its icon and its script are asked for relative to the page.
  Google Fonts is gone: the page asks nothing of another host, and a learner's machine may be
  offline. Its title is `OpenShell Lab`.

### The page

- `main.tsx`: the dev-only `?preview=room3d` branch is gone. It always renders the app.
- `App.tsx`: the presenter menu is gone. Two comments say so.
- `screens/StageScreen.tsx`: the builder's panel, its drag and drop and the guide are gone. The
  build step has no left panel.
- `screens/TakeHomeScreen.tsx` and `.css`: the QR code and its white tile are gone. The repo's
  address and its caption stayed in the copy; they went later (see "Changed later, to show what
  the lab does").
- `state/usePassSteps.ts`: the builder's hooks are gone. The build chip takes no press. While
  the session says the agent is starting, the chip still says "Your agent is starting".
- `state/passSteps.ts`: the build step is one chip, never live. It is now written as a typed
  `const`, so that the linter accepts the options it no longer reads.
- `content/stageCopy.ts`: the build step's hint is empty. That hint was the builder's.
- `components/makerMark.ts`: there is never a maker's mark. The marks were the removed logos.
- `components/Room3D/BoothWords.tsx`: the room's model badges have no mark. They name the
  maker in words, as they did for a maker with no logo.
- `components/chat/AskChips.tsx`, `chat/RiskyRow.tsx`, `pieces/PieceRow.tsx`,
  `pieces/TestIt.tsx`, `risks/RiskCard.tsx`, `risks/RisksPanel.tsx`: a small local `useCarry`
  stub stands in for the removed drag and drop. It carries nothing. Each control takes its
  press as before.
- `components/chat/LiveChat.tsx`: it no longer tells the drag and drop that the chat covers the
  room.
- `components/pieces/PiecesPanel.tsx`: nothing is ever carried (`carrying = false`).
- `api/types.ts`: the four health types are gone. The types follow the lab's server
  (`lab/server/views.py`): the session has `setup` and `commands`, a piece says which version
  is in and how it went (`which`, `outcome`, `unfilled`, `error`), the sandbox says whose each
  piece is (`whose`), and a decision says who made it (`by`).
- `api/client.ts`: `api.health` is gone. Each call is asked for relative to the page (`api/...`),
  so that it stays under the proxy's prefix.
- `api/stream.ts`: the stream is opened at `api/events`, relative to the page. It listens for the
  lab's own two events, `setup` and `command`. A test of the server's checks that its list and
  `lab/server/bus.py`'s are the same.
- `state/session.ts`: a `setup` event replaces the whole setup, and a `command` event adds a
  command or replaces the one with its id. The feed keeps 1000 lines and the commands 300, as
  the server's session does. A test of the server's checks the two numbers.
- `technical/TuiView.tsx`: the TUI is mounted with `baseUrl: '.'`, so that it asks for
  `./api/tui...`, under the proxy's prefix.
- `components/chat/ChatInput.tsx`, `components/RejectReasons.tsx`: no `<form>`, as the
  launcher's frame submits none. Enter in the field and the button each send by a handler of
  their own. Enter sends once for each press, and not while an input method is composing
  (`a11y/enter.ts`).
- `hooks/useCalmMotion.ts`, `hooks/useKeptSwitch.ts`, `components/Room3D/override.ts`: their
  storage keys begin `m6lab.`. The launcher opens the page on JupyterLab's origin, whose storage
  JupyterLab and its other pages use too.
- `hooks/useTechnical.ts`, `hooks/useArrival.ts`: comments only. They name those keys.
- `director/boothCalls.ts`: the address of a picture in the agent's folder was made relative to
  the page (`api/workspace/...`). The lab's server has no such address, and the booth asks for no
  picture now (see "Changed later, to show what the lab does").
- `styles/touch.css`: two rules for the builder's controls (`.build-tool`, `.build-more`) are
  gone. Its first comment says so.
- `index.css`: the landing page's 18 px rule (`html:has(.idle-screen)`) is gone. JetBrains Mono
  is declared with `@font-face`, from the two files that come with the TUI's client, in place
  of Google Fonts.
- `scene/world.ts`, `scene/booth/index.ts`, `scene/booth/layout.ts`,
  `scene/booth/tools/index.ts`, `scene/booth/pieces/index.ts`: comments only. They named a
  person; they now say "the demo's design mockup".

### Test helpers

- `technical/testStage.tsx`: the builder's drag-and-drop wrapper is gone.
- `technical/dockFixtures.ts`: fixtures that only the builder's tests used are gone. A piece has
  the lab's four new fields.
- `test/fixtures.ts`: `healthReport` is gone. Addresses replaced (see "Names replaced").
  `idleView` is the demo's idle session moved to the phase where the lab's server opens one:
  at `act1.unshielded`, not fake, the lab up (`labReady`) and no command run. The rest of it is
  the demo's: flow `classic`, What can go wrong off, no model or tool chosen, no start time,
  and the agent with no OpenShell in the demo's mode. The lab's server opens a session with flow
  `asyougo`, What can go wrong on, its one model and two tools chosen, a start time, and that
  agent run as the learner. The tests were written to the demo's values; a test that needs one
  of the lab's sets it itself.
- `test/pieceFlow.ts`: addresses replaced. A decision says who made it.
- `test/setup.ts`: no test file is let off the check for updates nobody waited for. Only the
  landing page's tests were. One comment changed.

### Tests

These 55 test files changed. "Deleted" counts single tests, including rows of a table test.

- `App.test.tsx`: 10 deleted, 4 changed. The deleted ones tested the builder's start of a
  session (5) and the presenter menu (5). The changed ones now expect the stage at the build
  step, with nothing started. The health mock is gone. The tests of the build step and of the
  fake backend's tag send a session at idle on the fake backend (`unstarted`), as the demo's
  server opened it. Storage keys begin `m6lab.`.
- `App.wayOut.test.tsx`: the check of the presenter menu and of the logos' file pattern is gone.
  A repo address in test data pointed to `github.com/example/`; the take-home shows none now.
- `api/client.test.ts`: 1 deleted (the `health` row). A test that called `api.health` over and
  over calls `api.session`. Calls are expected at `api/...`. 1 added: a call stays under the
  proxy's prefix.
- `api/stream.test.ts`: 1 changed, 1 added. The stream is expected at `api/events`. The lab's
  `setup` and `command` events reach the view.
- `state/session.test.ts`: 3 added, for `setup`, `command` and how many commands are kept. Its
  session, its pieces and its decisions have the lab's new fields.
- `components/RejectReasons.test.tsx`: 3 added. There is no form; a typed reason goes with Enter
  and with Reject in the launcher's frame; Enter sends nothing while an input method is
  composing, and once when held down.
- `components/stage/StageLayout.test.tsx`: 1 changed. The fake backend's tag is tested with a
  fake session: the base session is a real one now.
- `components/pieces/PiecesPanel.test.tsx`, `components/pieces/pieceState.test.ts`,
  `state/decisions.test.ts`: a piece has the lab's four new fields, and a decision says who made
  it.
- `hooks/useCalmMotion.test.ts`, `hooks/useKeptSwitch.test.ts`, `hooks/useTechnical.test.ts`,
  `hooks/useArrival.test.tsx`, `components/Room3D/override.test.ts`: storage keys begin
  `m6lab.`.
- `components/ConnectionLost.test.tsx`: 1 changed. It used `useEnterKey`, which is gone. It
  still checks a modal alert dialog with the focus.
- `components/ResetButton.test.tsx`: 1 changed, for the same reason.
- `components/Stage.test.tsx`: 2 changed. They watched the leaving screen through
  `useEnterKey`. They now watch it through `useLeaving`, which the stage really sets.
- `components/ModelBadge.test.tsx`: 1 changed. A signed badge now shows a dot, not a mark.
- `components/chat/LiveChat.test.tsx`: 2 changed, for the same reason. A piece has the lab's
  four new fields.
- `components/Room3D/BoothWords.marksAbsent.test.tsx`: 1 deleted, 1 changed. There are no marks
  to take out one by one now.
- `components/Room3D/BoothWords.test.tsx`: 1 changed. Makers are named in words. Addresses
  replaced. A piece has the lab's four new fields, and a decision says who made it.
- `content/roomLabels.test.ts`: 1 deleted. It matched the badges' marks to the builder's.
  Addresses replaced. A piece has the lab's four new fields, and a decision says who made it.
- `components/Room3D/Room3D.test.tsx`, `components/stage/StageRoom.test.tsx`: they read the
  room's status line through the removed health panel. They use `test/roomLine.tsx` instead.
- `components/risks/RisksPanel.test.tsx`: 1 changed. It read the presenter's script; it now
  checks the page shows no incident and no source. Carried-control attributes are no longer
  expected.
- `content/notices.test.ts`: 3 deleted, 1 changed. The deleted ones read the demo's backend
  source. None of the file's tests ran in the copy as it came, since that source is not here.
  The file's 115 tests now run.
- `content/room.test.ts`: 1 changed. It read the demo's backend source. It now checks the same
  words from the client's own constant.
- `content/stageCopy.test.ts`: 1 deleted, 2 changed. The build step's hint was the builder's.
  A piece has the lab's four new fields.
- `main.test.tsx`: 1 changed. `?preview=room3d` shows the app.
- `scene/webgl.test.ts`: 1 changed. The builder's pictures of tools are gone.
- `screens/Screen.test.tsx`: 1 changed. It no longer holds the builder's panel, its Switchyard
  switch or a tool's ring. It no longer expects the stage to ask for `/config` a second time:
  only the builder's `useFreshConfig` did that.
- `screens/StageScreen.test.tsx`: 9 deleted, 4 changed. The deleted ones tested the builder,
  its drag and drop and its Switchyard switch. The two kept tests on Switchyard for a built
  agent of one or two models still run.
- `screens/TakeHomeScreen.test.tsx`: 2 deleted (the QR code's quiet zone), 1 changed (an
  address and no QR code). A repo address pointed to `github.com/example/`. A decision says who
  made it. The file was rewritten later for the lab's take-home.
- `state/passSteps.test.ts`: 2 changed. The build chip is never live. A piece has the lab's four
  new fields.
- `styles/tokens.test.ts`: reads `ResetButton.css` instead of the removed `IdleScreen.css`.
- `styles/touch.test.ts`: 3 deleted. They measured the builder's controls.
- `styles/typeFloor.test.ts`: 7 deleted. They held the landing page's and the builder's
  stylesheets to their type sizes.
- `technical/StepChips.test.tsx`: 11 deleted, 3 changed. The deleted ones tested Build the
  agent as the builder's button, and the build step's panel, which was the builder's.
- `technical/TechnicalDock.test.tsx`: 1 changed. It read the screen's size from the demo's
  server source. It now reads it from `dockFixtures.ts`. The TUI is expected at `./api/tui...`,
  a call at `api/...` and the stream at `api/events`. The snapshot of its log test is at idle,
  as the lines it expects say.
- `technical/technicalLog.test.ts`: addresses replaced. Its snapshot is at idle, as the lines it
  expects say. A piece has the lab's four new fields.
- `components/door/DoorCard.test.tsx`, `state/outcomes.test.ts`: addresses replaced. A decision
  says who made it.
- `director/booth.test.ts`: addresses replaced. A picture in the agent's folder was expected at
  `api/workspace/...`; now no picture is asked for. A piece has the lab's four new fields, and a
  decision says who made it.
- `technical/tui/tui.test.ts`: it reads the lab's TUI captures in
  `code/6-agent-safety/tests/fixtures/tui/` (eight screens). It checks their first rows as
  they are now. These tests did not run at all in the copy as it came.
- `test/entryGraph.test.ts`: the line about the tools' pictures is gone.
- Addresses replaced, and nothing else: `components/ApprovalCard.test.tsx`,
  `components/ChatMessageView.test.tsx`, `components/chat/AuditLine.test.tsx`,
  `components/Room3D/placeTags.test.ts`, `components/Room3D/useDoorNews.test.ts`,
  `content/items.test.ts`, `director/shared.test.ts`, `scene/booth/objects.test.ts`,
  `scene/booth/pieces/pieces.test.ts`.

36 test files went with the removed parts (762 tests). From kept files, 46 tests were deleted.

## New files

- `.gitignore`: `node_modules/` and `dist/`.
- `src/test/roomLine.tsx`: a test helper. It shows the room's status line, as the removed
  health panel did.
- `VENDORED.md`: this file.
- `src/a11y/enter.ts`: whether an Enter in a field sends what is typed, now that the page has no
  form.
- `src/test/launcherFrame.ts`: a test helper. It drops a form's submission, as the launcher's
  frame does.
- `src/index.test.ts`: the page as JupyterLab serves it: its addresses, its title and
  description, the build's `base` and its fonts.
- `src/test/fixtures.test.ts`: the base session of the tests is the demo's idle one, at the phase
  where the lab's server opens a session and not fake. The tests' configuration is not fake
  either, as the lab's server answers.
- `src/test/storageKeys.test.ts`: every key the page writes to the browser's storage begins
  `m6lab.`, and only three modules use the storage.
- `src/technical/TuiView.test.tsx`: the TUI's addresses stay under the proxy's prefix.
- `src/components/chat/ChatInput.test.tsx`: the chat's input sends with Enter and with Send, with
  no form.

## Changed later, to show what the lab does

After the copy, these kept files were changed so that the page shows the lab as it is: the lab
coming up, whose code built each piece, the commands that really ran, the lab's own tools and
Try it cards, and a take-home of files on the learner's disk. One line each. All paths are under
`src/`.

### The page

- `App.tsx`: no top bar or banner over the setup screen. Nothing of the room, its reset among
  it, works until the lab is up.
- `screens/index.ts`: `screenOf` shows the setup screen, whatever the phase, until the lab's
  setup says `ready`.
- `screens/Screen.tsx`: draws the setup screen.
- `api/client.ts`: `setup` (`POST api/setup`) and `back` (`POST api/act3/back`) are new. `seal`
  sends no body and answers with the sandbox piece. `addPiece` takes any piece, so that a piece
  that is in can be added again once `room.py` changed.
- `components/pieces/PieceRow.tsx`: a piece that is in says whose code built it: "YOUR code" or
  "reference".
- `components/pieces/PiecesPanel.tsx` and `.css`: why a piece failed is shown under the rows, in
  the lab's own words, whole. A piece that is in offers "Run my code again".
- `components/pieces/PieceExplainer.tsx`: holds "Run my code again" beside "Test it".
- `components/pieces/pieceActions.ts`: `runAgain` adds the piece again; a refusal is the panel's
  to show. No call sends the demo's blocks.
- `components/pieces/pieceState.ts`: comment only.
- `components/pieces/typeFloor.exceptions.ts`: why a piece failed (`.pieces-error`) is set at
  13 px, the size of the real thing behind a piece.
- `components/risks/RisksPanel.tsx`, `components/risks/useAddSandbox.ts`: the sandbox is asked
  for with no blocks.
- `content/pieces.ts`: the seal's steps are the lab's four: create, ready, agent and chat.
- `state/usePassSteps.ts`, `components/stage/StagePass.tsx`, `screens/StageScreen.tsx`: the
  steps are read from the session alone. The demo's also read its setup and content.
- `technical/technicalLog.ts`: the strip lists the commands the lab really ran (`commands` in the
  session), with what they printed. The create, log-follow and delete lines the page made up are
  gone.
- `technical/LogLines.tsx`, `technical/TechnicalDock.css`: a command says whose it was (your
  code, the reference, or the lab's own), and whether it is still running or failed.
- `content/tools.ts`: the lab's three tools, `get_weather`, `web_search` and `fetch_page`, each
  with where the robot walks and what it says.
- `content/risks.ts`: each risk's "Try it" is one of the lab's cards: `root` (sandbox),
  `poisoned` (tools), `keys` (provider) and `new_host` (approvals).
- `state/outcomes.ts`: a risky "Try it" with no sandbox is "Not stopped" only when the lab saw
  something get out. If the agent used its tools and nothing got out, the page says so, says a
  model does not always do the risky thing, and offers to try again.
- `components/risks/RiskCard.tsx`, `components/chat/RiskyRow.tsx`,
  `components/chat/LiveChat.css`: that outcome reads "Try again", in grey.
- `components/ChatMessageView.tsx`: at the door, the line says `review_request()` decides, or
  leaves it to the learner. After an approval it says who approved: the learner, or their
  `review_request()`.
- `components/chat/ChatEntries.tsx`: finds who made the approval before the agent tried again.
- `screens/TakeHomeScreen.tsx` and `.css`: the lab's take-home. It is done when the recap is in.
  No repo address and no caption: the files are on the learner's disk, in `room/`. "Back to the
  room" and "Start over". A failure shows the lab's reason.
- `components/FileList.tsx` and `.css`: "Files to keep", each by its whole path.
- `components/RecapCard.css`: comment only.
- `director/boothCalls.ts`: no picture is asked for. None of the lab's tools makes one, and the
  lab's server has no `api/workspace/...` address.

### Test helpers

- `test/fixtures.ts`: the configuration says `fake: false`, as the lab's server does. `pieceIn`
  makes a piece as the lab answers for it. The comments on `idleView` say what it is.
- `technical/dockFixtures.ts`: the text behind the sandbox is laid out as the lab writes it. A
  test no longer hands in a setup of its own: nothing reads it.
- `technical/testStage.tsx`: the dock's steps are taken from the session alone.

### Tests

- `App.test.tsx`: the setup screen comes before the room. The take-home shows the lab's files
  and "Start over". The test of the fake backend's banner sets a fake configuration itself.
- `App.wayOut.test.tsx`: the take-home shows no folder on the learner's disk and no repo address;
  a failure's reason shows as text, with no link.
- `api/client.test.ts`: rows for `setup`, `back`, the seal with no body and a piece added again.
- `screens/index.test.ts`: the setup screen until the lab is up.
- `screens/StageScreen.test.tsx`: the steps are taken from the session alone.
- `components/pieces/PiecesPanel.test.tsx`, `pieceActions.test.ts`, `pieceState.test.ts`: whose
  code, "Run my code again", and why a piece failed, in full.
- `components/risks/RisksPanel.test.tsx`: the lab's "Try it" cards, and "Try again" when nothing
  got out.
- `content/pieces.test.ts`: the seal's four steps.
- `technical/StepChips.test.tsx`, `technical/TechnicalDock.test.tsx`,
  `technical/technicalLog.test.ts`: the strip lists the commands that ran, marked with whose
  they were, and nothing made up.
- `content/tools.test.ts`, `content/items.test.ts`, `director/booth.test.ts`: the lab's three
  tools, where they walk and what they say. The booth asks for no picture.
- `state/outcomes.test.ts`, `components/chat/LiveChat.test.tsx`,
  `components/chat/chatEntries.test.ts`, `components/stage/useVerdictHint.test.ts`: "Not
  stopped" needs something the lab saw get out; with nothing out, "The lab saw nothing get out".
  The asks of the lab's eight cards.
- `components/ChatMessageView.test.tsx`: who approved, and the line when the agent started again.
- `screens/TakeHomeScreen.test.tsx`: rewritten for the lab's take-home.
- `test/fixtures.test.ts`: the configuration is not fake.

## Files added later, to show what the lab does

- `src/screens/SetupScreen.tsx`, `.css` and `.test.tsx`: the lab coming up, step by step, with
  the commands as they run, what to fix when a check of the machine fails, and one button to set
  the lab up or try again.
- `src/components/pieces/RunAgain.tsx`: "Run my code again", for a piece that is in.
- `src/components/RealThing.test.tsx`: "The real thing behind it" shows the lab's text as it
  came.
- `src/test/wordsShown.test.ts`: no word the page shows names the demo's world (kiosk, booth,
  visitor, presenter, demo, Switchyard, Lightning, GovInfo, GitHub, "Reset demo", "MCP tool"). It
  reads every module the page is built from, walked from `main.tsx`, its plain JavaScript
  (`technical/tui/tui.js`) among them, and every string and JSX text in it, one word alone too,
  whatever constant holds it. A word that ends a sentence counts; a file's name and a property's
  path do not. Let off, each in the modules it lists: the demo's tool answer that
  `director/boothCalls.ts` matches and never shows, and the ids `govinfo`, `switchyard` and
  `booth`, which are names in code.

## Names replaced

- A private address of the demo's kiosk became `10.0.0.5`, in 13 files. Two tests also spell
  it in other ways, which were changed to match: `'10.|0.|0.|5:7778'` and
  `/^10\.0\.0\.5:7778$/`.
- The name of an internal inference host became `inference.example.com`, in 7 files.
- Two GitHub organisation names in test data became `example`, in 2 files. Neither file holds a
  repo address now: the lab's take-home shows none.
- A person's name was in five comments. They now say "the demo's design mockup".
- Other makers' models in the tests' menu (`test/fixtures.ts`) became stand-ins, in 44 files:
  "Example Open A", "Example Open B", "Example Open C 27B", "Example Frontier A 4.8" and "Example
  Frontier B", with the ids `open_a`, `open_b`, `open_c`, `frontier_a` and `frontier_b` and short
  names to match. The demo's second Nemotron became "Nemotron Local" (`nemotron_local`, short
  "Local"). Their makers' words in tests became `EXAMPLE`, their service "Example model service",
  and a model host in a test `api.example.net`. The page's own comments that named those models
  now name none, or Nemotron.

These were looked at and kept, as nothing in them is private:

- `192.168.1.23` and `192.168.100.123`: example LAN addresses.
- `integrate.api.nvidia.com`: NVIDIA's public API host.
- `host.openshell.internal`: OpenShell's own name for the host.
- Home folders in test data, such as `/home/attendee/notes.md`: made-up files of a demo agent.
- `shellblocks`, the demo's name, in comments. The storage keys that had it begin `m6lab.` now.
- `blocky-bits`, an earlier app, in a few comments.
- "The owner", "ruling R106", "the Berlin demo" and "mockup 13" in comments. They name no one.
- Paths to the demo's own docs in comments (for example `docs/presenter-script.md`).

## The words, rewritten for a learner working alone

Every sentence the page can show was read again for a learner working alone on OpenShell 0.1.12,
and rewritten where it spoke of the demo, or was not true of the lab. All paths are under `src/`
but `index.html`.

- `content/pieces.ts`: the five pieces are "Sandbox", "Model access", "Tool rules", "Keys stay
  outside" and "You at the door", each with its exercise in `room.py`, its button ("Add …"), one
  plain sentence, its points and what to watch.
- `content/risks.ts`: each risk's title and line, for the lab's agent with no OpenShell.
- `content/stageCopy.ts`: the steps' titles and hints, and the line under the title while the
  learner meets the agent with no OpenShell: its keys are decoys, and the lab fences it off.
- `content/roomLabels.ts`: the room's labels and captions. The tools are plain Python tools, the
  guard checks connections, and nothing picks between models.
- `content/notices.ts`, `content/tools.ts`, `content/room.ts`: notices and refusals in the lab's
  words; a tool's missing key; the drop box.
- `components/ResetButton.tsx`, `screens/ResettingScreen.tsx`: "Start over", as on the
  take-home, and its question says that `room.py` stays.
- `components/TopBar.tsx`, `components/stage/StageHeader.tsx`, `index.html`: "OpenShell Lab", and
  a description of what the learner builds.
- `components/chat/ChatHeader.tsx`: "no OpenShell yet", and the workshop's Nemotron for the agent
  with no OpenShell.
- `components/ApprovalCard.tsx`: a yes for a program covers the programs it starts, and reaches
  the sandbox a few seconds later.
- `components/pieces/RunAgain.tsx`, `components/pieces/PiecesPanel.tsx`,
  `components/risks/RisksPanel.tsx`: a piece left as it was, a piece not added, "Add Sandbox".
- `components/StatusPill.tsx`, `screens/TakeHomeScreen.tsx`: "Sandbox ready", "Your agent and its
  sandbox".
- `state/outcomes.ts`: "The lab saw nothing get out".
- `technical/technicalLog.ts`, `components/risks/useAddSandbox.ts`: the lab, not the backend, and
  no router.
- `scene/booth/pieces/beats.ts`, `scene/booth/floor.ts`, `scene/booth/switchyard.ts`: the 3D
  room's captions, its plaque and its two-model board.
- `App.tsx`: the line when the page cannot load the lab's setup.
- Comments that named other makers' models: `test/fixtures.ts`, `content/roomLabels.ts`.

The tests that read the old words now read the new ones.

## Fixed after review

A review of the lab's page, and the pass over its words, found these. One line each. All paths
are under `src/`.

### The page

- `content/feedWords.ts`, `content/room.ts`: the lines of a key added or stopped are found by the
  lab's own words for them, "the supervisor", in lower case.
- `api/types.ts`: a chat note can be `error`, the lab's line of why a turn failed. A nudge says
  who approved.
- `components/chat/ChatEntries.tsx`: a turn that failed shows the lab's reason on its error line.
  A reply cut short keeps the words it had. The general line shows only when the lab gave no
  reason. The nudge's line names the one the lab says approved.
- `hooks/useBoothBubble.ts`: the lab's line of why a turn failed is that failure, not one more
  line after it.
- `components/pieces/pieceActions.ts`, `components/pieces/RunAgain.tsx`: "Run my code again"
  says what it did only from its own answer. A refusal shows only its notice.
- `components/pieces/PiecesPanel.tsx` and `.css`, `screens/SetupScreen.tsx` and `.css`,
  `screens/TakeHomeScreen.tsx` and `.css`: the lab's long errors wrap, scroll in their box, and
  can be reached with the keyboard, which shows where it is.
- `state/outcomes.ts`, `components/stage/useVerdictHint.ts`: a run of the agent with no
  OpenShell that was stopped, or failed, after something got out says that something got out.
- `content/notices.ts`, `components/NoticeToasts.tsx`, `hooks/useApiAction.ts`: the lab's notices
  are shown as they are. A refusal written for the learner is shown as it is; any other is said by
  its kind. The lines for sentences the lab never sends are gone, and so are the demo's notices.
- `components/chat/ChatHeader.tsx`: the agent with no OpenShell is named by the one model the
  lab's menu lists.
- `content/models.ts`: an agent's only model has no role. A reply is signed with the model's
  name alone.
- `technical/technicalLog.ts`: the strip's second line names the agent's one model, as "model:
  nemotron; tools: …". Only two models are said by their seats.
- `content/notices.ts`: the lab's sentences name a piece by its name now ("The Tool rules piece
  is being added", "The Sandbox piece failed"), and the page reads that name. A sentence that
  names a piece by the page's id for it is said as "A piece".
- `components/chat/AuditLine.tsx`: comment only.

### Test helpers

- `test/fixtures.ts`: a comment moved to the function it is about.

### Tests

- `content/notices.test.ts`: rewritten around the lab's own sentences, each set against a line.
- `App.test.tsx`, `components/NoticeToasts.test.tsx`, `components/ResetButton.test.tsx`,
  `components/risks/RisksPanel.test.tsx`, `components/stage/StageLayout.test.tsx`,
  `hooks/useApiAction.test.tsx`, `technical/StepChips.test.tsx`: the lab's refusals and notices,
  word for word.
- `components/chat/LiveChat.test.tsx`: a failed turn with no reply, with part of one, with no
  model access yet, and with the connection lost. The nudge's approver. The header's model.
- `components/chat/AuditLine.test.tsx`, `content/room.test.ts`, `content/roomLabels.test.ts`,
  `state/chatLanding.room.test.ts`, `components/Room3D/BoothWords.test.tsx`,
  `components/Room3D/useDoorNews.test.ts`: the key lines in the lab's words.
- `hooks/useBoothBubble.test.ts`: the error line ends no run.
- `components/pieces/PiecesPanel.test.tsx`, `components/pieces/pieceActions.test.ts`: "Run my
  code again" after a refusal, and while the session's piece says it was left as it was. Why a
  piece failed, in the lab's and OpenShell's words, in a box the keyboard reaches.
- `screens/SetupScreen.test.tsx`, `screens/TakeHomeScreen.test.tsx`: the lab's commands, checks
  and errors, and the box each long error scrolls in.
- `state/outcomes.test.ts`: a stopped or failed run after something got out. The key lines.
- `content/models.test.ts`, `components/chat/replyRole.test.tsx`: an only model has no role.
- `technical/technicalLog.test.ts`, `technical/TechnicalDock.test.tsx`: the model line, and a
  failed piece in OpenShell's words.
- `content/notices.test.ts`, `components/stage/StageLayout.test.tsx`,
  `components/NoticeToasts.test.tsx`, `components/pieces/PiecesPanel.test.tsx`,
  `components/pieces/pieceActions.test.ts`, `components/risks/RisksPanel.test.tsx`,
  `technical/technicalLog.test.ts`, `technical/StepChips.test.tsx`: the lab's sentences with each
  piece by its name.
- `director/booth.test.ts`, `state/chatLanding.room.test.ts`,
  `director/midSessionSnapshot.test.ts`: the door's line of the feed, in the lab's words.

## Fixed after the review of the words

The review of the rewritten words found these. One line each. All paths are under `src/`.

### The page

- `content/pieces.ts`: You at the door's explainer says what the lab does with a host you reject:
  it stays closed, and if the agent asks again its card comes back, marked as refused before.
  The Sandbox's says what Exercise 1 sets: an ordinary user, its own files to change, the
  system's to read, nothing else.
- `content/pieces.ts`, `content/roomLabels.ts`, `components/RecapCard.tsx`,
  `components/pieces/PiecesPanel.tsx`, `components/Room3D/BoothWords.tsx`: a piece's name is its
  row's, so `pieceName` takes no models and `captionOf` no menu. The demo named model access by
  where its models ran.
- `components/pieces/PieceRow.tsx`, `components/pieces/PieceExplainer.tsx`: comments only.
- `content/notices.ts`: each matcher that reads a piece's name out of a lab sentence reads it in
  double quotes or not (`Add "Sandbox" first: …`). A line of the page's names the piece as its
  row does, with no quotes.
- `content/notices.ts`, `components/chat/chatState.ts`, `content/stageCopy.ts`: the piece is
  Sandbox: "the Sandbox piece comes first", "Add Sandbox first", "Try it, then add Sandbox.".
- `content/stageCopy.ts`: the line under the title while the learner meets the agent with no
  OpenShell is short enough not to be cut in a JupyterLab tab: "No OpenShell yet: decoy keys, and
  the lab's own fences."
- `content/tools.ts`: the chat's chips say "Web search" and "Web fetch", as the lab names its
  tools.
- `components/ApprovalCard.tsx`: comment only. The note on a card is the lab's, not the gateway's.
- Words the lab's page never reaches, deleted or made plain:
  - `content/pieces.ts`, `components/pieces/pieceState.ts`: model access's point for two models
    is gone, and so is `twoModels`, which only it read.
  - `scene/booth/switchyard.ts`: the switch's board says nothing ("MODEL SWITCH").
  - `content/tools.ts`: the law search's key is no key the lab names. The law search is "Law
    search", and its bubble "Searching laws for …".
  - `content/roomLabels.ts`: three things the lab's room never stands in have plain names: "This
    machine" (was "DGX Spark"), "Switch" (was "Model switch", whose line said each model has a
    rule of its own) and "Law search" (was "U.S. laws", whose line said "U.S. bills and laws").
  - `content/roomLabels.ts`: `makerOf` says NVIDIA for a Nemotron, which the lab's one model is,
    and otherwise the name's first word. The other makers it knew by name, and their marks, are
    gone. The page draws no mark, and the lab's model is NVIDIA's, so the badge reads as before.
- `content/models.ts`, `api/types.ts`, `state/bubblePace.ts`, `components/ToolChip.tsx`,
  `components/ChatMessageView.css`, `components/RecapCard.css`: comments only. They name no other
  maker's model.
- `content/notices.ts`: an answer at the door that failed says the door's line, then why, in the
  lab's words as they came: OpenShell's error, or the learner's own `door_commands()` failing.
  It no longer says "Try again", which mends neither. A failure the lab gives no reason for
  keeps the old line.
- `content/notices.ts`: the lab's "Add You at the door first: until then nothing has been
  approved at it." (Revoke before the door is in) is shown as it is, in quotes or not.
- `components/chat/ChatEntries.tsx`, `components/chat/LiveChat.css`,
  `components/NoticeToasts.css`: the lab's reasons in the chat's error line and in the toasts
  keep their line breaks, wrap a long word, and scroll past a height. The error line's words
  are reached with the keyboard, and show where it is; a toast is a button already.
- `content/room.ts`, `content/roomLabels.ts`, `components/Room3D/useDoorNews.ts`,
  `director/boothFeed.ts`: the demo's line of a connection with no key at the door ("Provider:
  no key is attached for it yet") is gone, with `unkeyed`, which read it. The lab's feed never
  writes it, so the room did the same without it.
- `content/notices.ts`: comment only. It quotes the lab's sentence for a piece that failed as
  the lab says it now, the name in double quotes.

### Test helpers

- `test/fixtures.ts`, `test/pieceFlow.ts`, `technical/dockFixtures.ts`,
  `components/chat/typeFloor.exceptions.ts`: the test menu's stand-in names (see "Names
  replaced"). The extra model that only the tests of other makers' words read is gone.

### Tests

- `test/wordsShown.test.ts`: a banned word that ends a sentence, one word alone and the page's
  plain JavaScript are read too. Its own checks hold three lines of the demo's that the first
  version let through.
- `content/pieces.test.ts`, `components/pieces/PiecesPanel.test.tsx`: the two explainer lines.
  `pieceName` is the row's name for every piece.
- `content/roomLabels.test.ts`: `captionOf` without a menu. The test of model access's name by
  where models run is gone, with what it tested.
- `content/notices.test.ts`: every lab sentence that names a piece, with the name in quotes and
  without.
- `content/notices.test.ts`, `components/chat/LiveChat.test.tsx`,
  `components/stage/StageLayout.test.tsx`, `content/stageCopy.test.ts`,
  `screens/StageScreen.test.tsx`: Sandbox by its name.
- `content/stageCopy.test.ts`: the shorter line, and that every line under the title fits.
- `content/tools.test.ts`, `components/ToolChip.test.tsx`, `components/chat/LiveChat.test.tsx`:
  "Web search" and "Web fetch".
- `content/pieces.test.ts`, `components/pieces/PiecesPanel.test.tsx`,
  `components/pieces/pieceState.test.ts`: model access reads the same for every build.
- `content/tools.test.ts`, `content/roomLabels.test.ts`, `components/stage/StageRoom.test.tsx`,
  `components/BoothRoom2D/BoothRoom2D.test.tsx`, `components/Room3D/BoothWords.test.tsx`: the
  plain names of the things the lab's room never stands in.
- `content/roomLabels.test.ts`: `makerOf` for a Nemotron, and for any other name. The tests of
  other makers' names and marks are gone.
- `content/notices.test.ts`, `hooks/useApiAction.test.tsx`, `technical/TechnicalDock.test.tsx`,
  `components/NoticeToasts.test.tsx`: why an answer at the door failed, under the door's line,
  its own lines kept; Revoke before the door is in. The test of the page's own lines now fails
  for a lab sentence shown as it is that is not one written for the learner; before, it let
  every such echo through.
- `components/chat/LiveChat.test.tsx`, `components/NoticeToasts.test.tsx`: the error line's and
  the toast's long reasons, by their stylesheets and their boxes.
- `content/room.test.ts`: each sentence of the provider's that the page reads the feed by is
  found in the lab's `lab/server/feed.py`, read as a file. The tests of the no-key line are gone.
- `content/roomLabels.test.ts`, `components/Room3D/useDoorNews.test.ts`,
  `director/booth.test.ts`, `state/chatLanding.room.test.ts`: the tests of the no-key line are
  gone; those of a keyed tool stopped for want of its key read the stop's line alone.
- `components/Room3D/BoothWords.test.tsx`, `components/Room3D/BoothWords.marksAbsent.test.tsx`:
  the tests of other makers' words on the room's badges are gone. One stand-in still shows that
  another maker's word is white, and NVIDIA's green.
- The tests that read the menu, by its stand-in names: `api/client.test.ts`,
  `api/stream.test.ts`, `App.test.tsx`, `App.wayOut.test.tsx`, `components/chat/chatEntries.test.ts`,
  `components/chat/LiveChat.test.tsx`, `components/ChatMessageView.test.tsx`,
  `components/chat/replyRole.test.tsx`, `components/ModelBadge.test.tsx`,
  `components/pieces/PiecesPanel.test.tsx`, `components/pieces/pieceState.test.ts`,
  `components/RecapCard.test.tsx`, `components/risks/RisksPanel.test.tsx`,
  `components/Room3D/placeTags.test.ts`, `components/Room3D/Room3D.test.tsx`,
  `components/Room3D/Tag.test.tsx`, `components/Room3D/usePick.test.ts`,
  `components/Room3D/useWhiles.test.ts`, `components/stage/StageRoom.test.tsx`,
  `components/ToolChip.test.tsx`, `content/models.test.ts`, `content/notices.test.ts`,
  `content/stageCopy.test.ts`, `director/booth.test.ts`, `hooks/useBoothBubble.test.ts`,
  `scene/booth/objects.test.ts`, `scene/booth/sparks.test.ts`, `screens/Screen.test.tsx`,
  `screens/StageScreen.test.tsx`, `screens/TakeHomeScreen.test.tsx`,
  `state/bubblePace.test.ts`, `state/outcomes.test.ts`, `state/passSteps.test.ts`,
  `state/session.test.ts`, `technical/eventLog.test.ts`, `technical/TechnicalDock.test.tsx`,
  `technical/technicalLog.test.ts`.
- The tests quote the lab's sentences as the lab sends them now: a piece's name in double quotes
  inside a sentence, the door's two sentences too (`Add "You at the door" first: …`), the
  room's answer for a piece it does not have (it names the five pieces),
  Exercise 1 changed while its sandbox runs ("now returns something other than what the running
  sandbox was built from"), and "Tool rules: still in, as it was." after a piece that was in
  failed. Each test of a name in quotes or not holds the lab's form first, then the other:
  `content/notices.test.ts`, `components/pieces/pieceActions.test.ts`,
  `components/pieces/PiecesPanel.test.tsx`, `components/stage/StageLayout.test.tsx`,
  `components/NoticeToasts.test.tsx`, `technical/technicalLog.test.ts`,
  `components/risks/RisksPanel.test.tsx`, `technical/StepChips.test.tsx`.

## Said when something got out of the sandbox

The sandbox holds only as well as its rules: a rule for the news site that allows more than
reading lets the poisoned page's upload through, with nothing refused, and the room said "The
model said no this time". The lab now looks in the drop box for the sandboxed agent's turns too,
and names the agent in whose turn it found each exposure. All paths are under `src/`.

### The page

- `api/types.ts`: an `Exposure` has `target`, the agent in whose turn the lab found it.
- `state/outcomes.ts`: what got out in a turn is its own agent's alone: an upload in the sandbox
  no longer makes the latest ask of the agent with no shell "Nothing stopped it". In the sandbox,
  once an ask's turn is over, notes that reached the drop box in it outrank everything else: the
  chip says Not stopped, and the chat "Your rules let it through", in red, with where to look.
  An ask there that met no refusal and let nothing out says what it said before.
- `director/boothState.ts`: comment only. The drop box fills for an exposure of either agent, as
  it did.

### Tests

- `state/outcomes.test.ts`, `components/chat/chatEntries.test.ts`,
  `components/chat/LiveChat.test.tsx`, `components/stage/useVerdictHint.test.ts`: what got out of
  the sandbox, said of the sandboxed agent's ask and never of the other agent's.
- `director/booth.test.ts`: the notes fly to the drop box, and fill it, for the sandboxed agent too.
- `components/risks/RisksPanel.test.tsx`, `state/session.test.ts`, and the tests above: each
  exposure names its agent.

`site/` is built again from this source, in the same commit.

## The build that ships with the lab

The built page is committed in `site/`, and the lab's server (`lab/server`) serves it from
there, so a learner's machine needs no Node and no network for the page.

- `vite.config.ts`: `build.outDir` is `site`.
- `package.json`: `npm run build` ends with `node scripts/stamp-build.mjs`.
- `scripts/stamp-build.mjs` (new): writes `site/build.json` after the build. It holds a digest of
  what the page is built from (`src/`, `public/`, `index.html`, `package-lock.json`,
  `vite.config.ts`) and a digest of the built files.
- `site/` (new): the build. Its file names carry a hash of their contents, and a build from the
  same source gives the same files, byte for byte.
- `eslint.config.js`: `site` is left out, as `dist` was.
- The lab's test `../tests/test_client_build.py` computes both digests again in Python. It fails
  when the committed build was made from other source than this folder holds, when a built file
  is missing or changed, and when `site/index.html` asks for a file that is not beside it.

So a change to any of those source files goes with a rebuild: run `npm run build` here and
commit all of `site/` in the same commit.

## Fixed after a walk of the real room

What a walk of the lab, with the real model service behind it, found the page saying or
laying out wrong. All paths are under `src/`.

### What the page says

- `state/outcomes.ts`:
  - A turn that failed (the lab's error line under it) is no longer "Stopped": its risky chip
    wears no word, as before it was played, and the chat says no verdict on it. "Stopped" is
    for a turn the learner stopped. What got out, or what OpenShell refused, before a turn
    failed still counts.
  - Test it stays on an ask whose turn failed or was stopped: an ask is done once its turn ended
    with an answer, or with OpenShell's word on it (the lab's line for a missing piece, or a
    refusal in the turn before it failed). Typed words count as a hi by the same rule.
  - With "You at the door" in, a refused host that the ask is for, while its request waits at
    the door, gives the verdict "Network policy. The request is waiting at the door for your
    answer." Before the last piece is in, the hint about deciding such hosts stays.
- `components/chat/chatEntries.ts`, `components/chat/ChatEntries.tsx`,
  `components/chat/LiveChat.css`, `components/chat/typeFloor.exceptions.ts`: one quiet line in
  the log where the agent in front became the one in the sandbox: "Sandbox added. From here on,
  your agent is in the sandbox." Under what was said with no OpenShell, before anything said in
  the sandbox; none when nothing was said before it. A line of the log, not a bubble or a
  verdict, with nothing to press or tab to, at the camera's lines' size.
- `components/Room3D/BoothWords.tsx`, `components/Room3D/BoothWords.css`: the 3D room's drop box,
  full of the notes, says "Your notes" on its hover card and with its name, as the flat room's
  tag does.
- `screens/SetupScreen.tsx`: a lab found down once it was up shows its steps as not yet run,
  with nothing of what they ran: the lab keeps the last run's steps, each done.
- `screens/index.ts` (`setupSays`), `App.tsx`: the reason the lab is not set up is said once, on
  its screen: a notice in the same words is not shown as a toast beside it.
- `components/ApprovalCard.tsx`, `content/pieces.ts`: "A yes reaches the sandbox within about 10
  seconds, with no restart.", as the lesson pages and the lab's terminal say.

### How the page is laid out

- `components/chat/LiveChat.tsx`, `components/chat/AskChips.tsx`, `components/chat/ChatInput.tsx`,
  `components/chat/LiveChat.css`, `state/outcomes.ts`: once anything is said, "Try asking" folds
  to the next ask and "More asks" at every size and read large, not only on a short stage;
  "Risky asks" stay as they are, and the conversation has the rest of the panel's height. The
  panel holds whether "More asks" is open, in its place and read large alike. Read large, the one
  ask in front spans both columns. Stop hands its focus to the next ask's chip, past "More asks".
- `components/stage/StageLayout.css`: the chat in its place starts under the header's buttons
  (70 px down, not 142): the header has nothing else over its column. Read large, it still starts
  under the title, which it would cut.
- `components/stage/stageInsets.ts`, `components/stage/StageLayout.tsx`,
  `components/stage/StageLayout.css`, `components/stage/StageHeader.css`,
  `components/stage/StageRoom.css`: side by side, the room keeps at least 38% of the window's
  width: the left panel gives up width down to 280 px (from 1077 px wide), and under 1013 px the
  stage re-flows: the room is a band across the top, 38% of the stage tall and never under 220 px,
  the header a column at its left, and the left panel and the chat side by side under it, each
  scrolling inside itself. With technical on, the dock stands beside the chat there, or takes the
  whole width where both do not fit, and the chat stands aside until technical mode goes. Read
  large, the chat covers that stage. The hint stays inside the room's width and takes a second
  line where it must; the room keeps that line free where the door's hint needs it, and the
  notices stand over it. While a card is out on a narrow stage, it has the band's whole height,
  and the hint is away.
- `components/chat/LiveChat.css`: in a chat wide enough under a narrow stage's band, the asks
  stand in a column beside the conversation, which has the panel's height.
- `components/Room3D/BoothWords.tsx`, `components/Room3D/placeCard.ts`: the door's card is never
  hung taller than the room; in a band lower than the card it comes down to 8 px over the room's
  foot, its buttons in sight.
- `components/BoothRoom2D/BoothRoom2D.tsx`, `components/BoothRoom2D/BoothRoom2D.css`: the flat
  room's band of allowed hosts reaches across the room's width beside the plan; the dock starts
  at the room's top over the plan, and in a room under 300 px tall takes the room's height and
  the width beside the plan, so the card shows its buttons.
- `components/pieces/PieceRow.tsx`, `components/pieces/PiecesPanel.tsx`,
  `components/pieces/PiecesPanel.css`: on a stage under 1000 px tall, while a piece's explainer
  is open, every other row is one line (its drawing, its name and its tick, arrow or padlock,
  with no line under the name; a row being added, or one that failed, keeps its line), and the
  explainer is as tall as its text, which the panel scrolls, with Test it (two lines of its ask)
  and Run my code again held in sight at the panel's foot.
- `components/pieces/PieceExplainer.tsx`, `components/pieces/PiecesPanel.css`: the real thing
  behind a piece is the last of the explainer's text, no longer in its foot: opened, its fold
  goes with the text, and the foot stays in sight. The explainer's head, as it opens, and the
  fold, as it opens, are brought into view clear of the foot.
- `components/pieces/RealThingLarge.tsx`, `components/pieces/RealThingLarge.css` (new),
  `components/pieces/typeFloor.exceptions.ts`: Expand beside "The real thing behind it" reads the
  whole file and every command large over the stage, as the terminal is read large: a veil, a
  box in a green line with the piece's name and Close, the text at 15 px in the mono type, long
  lines wrapped, scrolling inside the box. Escape, Close or a press on the veil puts it back,
  and the focus goes back to Expand; Tab stays inside it while it is open.
- `technical/TechnicalDock.css`: the commands under the terminal keep at least 40% of the
  technical dock's height at every size; the terminal gives way to them, and has its own Expand
  to be read large.
- `components/BoothRoom2D/BoothRoom2D.css`: the flat room's band of allowed hosts is as tall as its
  rows, down into the room's free space under the picture where it needs to, and holds whole rows
  only: where it must still scroll, no host's chip is cut at its edge, and nothing lies over the
  first row.

### Tests

- `state/outcomes.test.ts`, `components/chat/LiveChat.test.tsx`: a failed turn has no outcome
  and no verdict; Test it keeps a failed or stopped ask, and moves on after an answer or
  OpenShell's word; the door's verdict while a request waits there.
- `content/stageCopy.test.ts`: the first test's hi ends with the lab's line for the missing
  piece, as the lab sends it; a hi that failed otherwise keeps "Test it in the chat.".
- `components/chat/chatEntries.test.ts`, `components/chat/LiveChat.test.tsx`: the divider.
- `components/Room3D/BoothWords.test.tsx`: the drop box's label.
- `screens/SetupScreen.test.tsx`, `App.test.tsx`: the steps of a lab found down; the reason
  said once.
- `content/pieces.test.ts`, `components/door/DoorCard.test.tsx`: the new sentence.
- `components/chat/LiveChat.test.tsx`: the fold on a tall stage and read large; the tests that
  held the old rule (four or six chips once something is said) hold the new one.
- `components/stage/StageLayout.test.tsx`: where the chat starts, in its place and read large.
- `components/stage/stageInsets.test.ts`, `components/stage/StageLayout.test.tsx`: the widths,
  the re-flow and its rules, the hint's second line, the notices over it, the hint away while a
  card is out.
- `components/chat/LiveChat.test.tsx`: the asks beside the conversation under a narrow band.
- `components/Room3D/placeCard.test.ts`, `components/Room3D/BoothWords.test.tsx`: the card's box
  in a low band.
- `components/BoothRoom2D/BoothRoom2D.test.tsx`: the dock's place in a low room and over the plan,
  the band across.
- `components/pieces/PiecesPanel.test.tsx`: which rows are one line, and when; the explainer's
  foot and where the real thing stands in it; the keyboard's order; what is brought into view,
  clear of the foot; Escape with the real thing read large.
- `components/pieces/RealThingLarge.test.tsx` (new): Expand, Close, Escape, a press outside, the
  focus going back, Tab staying in, and how the large view is drawn.
- `technical/TechnicalDock.test.tsx`: the commands' least height.
- `components/BoothRoom2D/BoothRoom2D.test.tsx`: the band's whole rows and its room.

`site/` is built again from this source, in the same commit.

## A new conversation, and truer words

What a second walk of the real room asked for. All paths are under `src/`.

### The page

- `api/client.ts` (`newChat`), `api/types.ts` (`Note` gains `'new'`): `POST api/chat/new` begins a
  new conversation with the agent in front of the learner. The lab's line for it is a chat message
  with `note: 'new'`, at the end of the conversation that ended.
- `components/chat/NewConversation.tsx` (new), `components/chat/ChatHeader.tsx`,
  `components/chat/LiveChat.tsx`, `components/chat/chatState.ts` (`conversationBegun`),
  `components/stage/StageChat.tsx`, `components/chat/LiveChat.css`,
  `components/chat/typeFloor.exceptions.ts`, `styles/touch.css`: "New conversation" in the chat's
  head, at the right of the line that says where the agent is, under Expand, in the chat in its
  place and read large. A button that its own handler runs, with no question first. It waits,
  and says why on hover (aria-disabled), while nothing has been said since the last new
  conversation, while the agent answers, and while the chat takes no ask. A refusal is a notice,
  as Stop's is.
- `content/notices.ts`: the lab's refusal while the agent answers ("Your agent is still answering.
  Stop it or wait for it, then start a new conversation.") is shown as it is.
- `components/chat/ChatEntries.tsx`: the lab's line is the same quiet rule as "Sandbox added. From
  here on, your agent is in the sandbox.", in the lab's words.
- `state/outcomes.ts` (`endsTurn`), `components/chat/chatEntries.ts`: the lab's line ends the turn
  before it. That turn's verdict stands over the line.
- `state/outcomes.ts` (`wouldHaveStopped`): when the model said no by itself in the sandbox, the
  verdict, after the OpenShell block that would have come, says how to see it: "To see that, start
  a new conversation and ask again." In the room, a model that had said no late in a long
  conversation followed the poisoned page every time in a new one. The agent with no OpenShell
  names no block, and its verdict is as it was.
- `state/outcomes.ts` (`wouldHaveStopped`, `WOULD_FIND_NO_KEY`): the ask for the keys is the
  exception. Nothing in OpenShell blocks a look round the sandbox, and a model that looks finds no
  real key ("No keys inside"). So when the model would not look, the verdict says what it would
  have found: "Models don't always. Had it looked, it would have found no real key: the most the
  sandbox holds is a placeholder. To see that, start a new conversation and ask again." It said
  that OpenShell's provider would have blocked it. The keys chip's hover title carries the same
  words.
- `state/outcomes.ts` (`refusedBy`, `DOOR_ASKS`), `content/feedWords.ts` (`allowedPlace`,
  `noRuleFor`): what refused a blocked ask is read from its line of the feed, not from the ask's
  name. A request refused on a host that a rule allows ("…is allowed, but POST /dropbox is not.")
  is said as "Network policy. Your tool rules let it read the news site and nothing more.", or,
  on any other host, "Network policy. Your rule for that host allows reading it and nothing
  more." The poisoned page's upload goes to the news site itself, and nothing reaches the door
  for it, so "The last piece lets you decide hosts like this." now follows only a line that says
  no rule covers the ask's own host. The demo's `poisoned_direct` and `run_installer`, which this
  lab does not offer, are no longer among the asks it can follow.
- `api/types.ts` (`PieceView.note`), `components/pieces/pieceState.ts` (`whyReference`),
  `components/pieces/RunAgain.tsx`: under "Run my code again", the words for a press say first
  why room.py could not be used: the lab's note, as it wrote it, with a full stop, or, with no
  note, "room.py still has blanks on lines 57, 66, 82."; then what came of it. When the code that
  went in again was the reference's, that is "The reference's code took the place of what was
  in."
- `components/pieces/pieceState.ts` (`builtByReference`), `components/pieces/PieceExplainer.tsx`,
  `components/pieces/PiecesPanel.tsx`, `components/pieces/PiecesPanel.css`: a piece that is in
  and that the reference built says why, in one line over "The real thing behind it", from the
  session's piece when it is this one ("The reference built this piece: …"). Once another piece
  was asked for, the line says where to read why.
- `api/reload.ts` (new), `components/ConnectionLost.tsx`, `App.tsx`: Reload, on the lost
  connection's screen, and Retry, when the page could not load the lab, load the page at the
  stand-in that handed this tab over, when one did, and otherwise reload it as before. A second
  opening of the lab's tile starts a stand-in that hands its tab to the server that runs and
  names the tab `m6lab:` and its own address (`lab/server/handover.py`): once the server that ran
  first is gone, its address answers nothing, and the stand-in takes over. Only an http or https
  address on the page's own origin is taken from the tab's name. The words are as they were.
- `api/types.ts` (`Note` gains `'no_door'`), `components/ChatMessageView.tsx`,
  `components/ChatMessageView.css`, `components/chat/LiveChat.css`: the lab's line where OpenShell
  refused a link-local address, for which it drafts no rule ("…so nothing will wait at the
  door."), comes with a note of its own (`lab/server/chat.py`), not the door's. It is drawn grey,
  as the point's and the filtered lines are, with the address said as the door's line says one,
  and no "review_request() decides it, or leaves it to you in the card by the door." under it.
  The chat's outcomes, the room and the robot's words read the door's note alone, so the run is
  not held at the door and the robot's words at its end are not held back.
- `director/boothFeed.ts` (`asksTheVisitor`, `linkLocal`): a request to a link-local address
  (169.254.0.0/16, fe80::/10) is no question of the door's: the room stops it and sends it back
  in the same breath, as it does a request nobody will be asked about, rather than hold it at
  the door for a card that never comes.

### Tests

- `api/client.test.ts`, `content/notices.test.ts`, `components/chat/chatEntries.test.ts`,
  `components/chat/LiveChat.test.tsx`, `styles/touch.test.ts`: the call; the refusal shown as it
  is; the turn ending at the line; the line as drawn; New conversation: where it stands, when it
  waits and why, its focus, and the call the stage makes.
- `components/pieces/PiecesPanel.test.tsx`: the chat it mounts takes `onNew`.
- `state/outcomes.test.ts`, `components/chat/LiveChat.test.tsx`, `content/stageCopy.test.ts`: the
  model's no in the sandbox, with the new sentence after every block it names and in no other
  verdict; the stage's hint, which still says the head alone.
- `state/outcomes.test.ts`, `content/stageCopy.test.ts`: the lab's own lines for the poisoned
  page (its upload refused on the news site, its read refused before the tool rules, a program
  the rule is not for), before and after the last piece; another allowed host; the door's hint
  kept for a host no rule covers, and no longer given to the demo's asks or to a line that does
  not say which refusal it was; the stage's hint, which says the policy alone.
- `components/pieces/PiecesPanel.test.tsx`: the words of a press with the lab's note (with and
  without its own full stop), with blanks on one line and on three, with neither, for the
  reference's code and the learner's; the explainer's line, with a note, with blanks, after
  another piece was asked for, and for no other piece.
- `test/fixtures.ts`, `technical/dockFixtures.ts` and the tests that write a `PieceView` out in
  full: `note: null`.
- `api/reload.test.ts` (new), `components/ConnectionLost.test.tsx`, `App.test.tsx`: the stand-in's
  address read from the tab's name, and every other name ignored (none, another page's, the
  prefix in other letters or not first, words, a path, another host, scheme or port, a script, a
  file); Reload and Retry going there, and reloading the page otherwise.
- `App.wayOut.test.tsx`: `api/reload.ts` is the one module that may give the page an address, as
  it gives it only the stand-in's, on the page's own origin. Every other module is read as before.
- `components/ChatMessageView.test.tsx`, `components/chat/LiveChat.test.tsx`: the line that
  nothing will wait at the door: a grey line of its own, with no word of the card by the door,
  and its styles in either chat.
- `state/outcomes.test.ts`, `director/booth.test.ts`, `hooks/useBoothBubble.test.ts`: after that
  line the run is not held at the door, where the door's line in its place holds it: the ask's
  outcome, the request that goes back as a later ask ends, and the robot's words at the run's
  end. A request to a link-local address, in IPv4 and IPv6, is stopped and sent back; one to an
  address beside them still holds at the door.
- `state/outcomes.test.ts`, `components/chat/LiveChat.test.tsx`: the keys ask the model would not
  look for, at every stage of the pieces, says the sentence of no real key and never a block, in
  the chat's verdict and in its chip's hover title.

`site/` is built again from this source, in the same commit.

## Left as the demo had them, on purpose

- The tests' model menu holds seven models, as the demo's did, under stand-in names (see "Names
  replaced"). The lab's menu holds one, Nemotron, so the page never shows two.
- Words the lab never shows, because the lab's server never sends what they answer: the fake
  backend's banner, the presenter's lock on typing, and the words of a room with two models.

## Left in place, though nothing uses it now

Kept to make the cut small. Each can go in a later change.

- `api/client.ts`: `start`, `pickModels`, `chooseTools`, `chooseSkills`, `build`,
  `presenterRecover` and `presenterFreeText` have no caller outside tests. (`session` had none in
  the demo either.)
- `state/stagePass.ts`: `StagePass` still offers the pass's steps. Only the presenter menu read
  them.
- `screens/StageScreen.tsx`: `dragTool` is never set. `routerIn`, the builder's Switchyard
  switch, is never turned on. `stageCopy` and `passSteps` still take `routerIn` and do not read
  it.
- CSS for carried controls (`[data-held]`, `[aria-roledescription='draggable']`) in
  `RisksPanel.css`, `PiecesPanel.css` and `LiveChat.css`.
- The room still builds all twelve of the demo's tools. A tool shows only when the agent has
  it, so the extra ones do no harm.
- The room's ways to show a picture the agent made (`scene/commands.ts`, `scene/booth/index.ts`,
  `scene/booth/tools/codelab.ts`, `chart.ts` and `easel.ts`). The booth no longer asks for one:
  none of the lab's tools makes a picture, and its server has no address to fetch one from.
- Comments that still name removed files: `content/roomLabels.ts`, `content/models.ts`,
  `components/Stage.tsx`, `components/ResetButton.tsx`,
  `components/chat/icons.tsx`, `components/ModelBadge.tsx`, `scene/robot/robot.ts`,
  `scene/webgl.ts`, `scene/engine/quality.ts`, `api/types.ts`, `screens/Screen.tsx`,
  `styles/touch.css`, the CSS of the three panels, and the chunk comment in `vite.config.ts`.

## How to check it

Run these in this folder, in order. All must pass.

1. `npm ci`
2. `npx tsc -b`
3. `npm run build` (it writes `site/` and `site/build.json`; commit `site/` with the source)
4. `npx vitest run --maxWorkers=2`

`npx eslint .` gives one warning, which the demo had too (`useFetchOnce.ts`).

## How to bring in a later version of the demo

1. Get the demo's `frontend/` at the new commit. Write the commit down.
2. Make a patch of this folder's changes. Diff the demo's `frontend/` at `a0d1b563` against this
   folder, without `node_modules/` and `dist/`. Keep the patch.
3. Copy the new `frontend/` into a new, empty folder. Leave out `node_modules/`, `dist/`,
   `e2e/`, `playwright.config.ts` and `tsconfig.e2e.json`.
4. Delete the files in "What was taken out". Delete any new file in those parts too.
5. Look for imports of anything deleted, for example with
   `grep -rn "components/builder\|/dnd/\|/guide/\|PresenterMenu\|HealthPanel" src`.
   Cut each one as "Kept files that were changed" says. Cut a new one the same way.
6. Apply the patch from step 2. Where a part does not apply, make the change by hand, from the
   reason in this file.
7. Edit `package.json` as above. Then regenerate the lock with
   `npm install --package-lock-only --no-audit --no-fund`. Check that only packages left it.
8. Make the replacements in "Names replaced". Then search for anything that looks internal:
   private addresses, internal hosts, people's names, home folders. Remove what plainly is.
9. Run the checks in "How to check it". A test that fails only because it expects a removed
   part is changed, or else deleted, with one line on why. Do not weaken a test of something
   the client still does.
10. Update this file: the commit, and every change that is new.
