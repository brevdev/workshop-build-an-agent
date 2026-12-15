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
  address and its caption stay.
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
- `director/boothCalls.ts`: the address of a picture in the agent's folder is relative to the
  page (`api/workspace/...`).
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
  `idleView` is a session as the lab's server opens it: at `act1.unshielded`, not fake, the lab
  up (`labReady`) and no command run.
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
  A repo address in test data now points to `github.com/example/`.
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
  address and no QR code). A repo address now points to `github.com/example/`. A decision says
  who made it.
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
- `director/booth.test.ts`: addresses replaced. A picture in the agent's folder is expected at
  `api/workspace/...`. A piece has the lab's four new fields, and a decision says who made it.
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
- `src/index.test.ts`: the page as JupyterLab serves it: its addresses, its title, the build's
  `base` and its fonts.
- `src/test/fixtures.test.ts`: the base session of the tests is one as the lab's server opens it.
- `src/test/storageKeys.test.ts`: every key the page writes to the browser's storage begins
  `m6lab.`, and only three modules use the storage.
- `src/technical/TuiView.test.tsx`: the TUI's addresses stay under the proxy's prefix.
- `src/components/chat/ChatInput.test.tsx`: the chat's input sends with Enter and with Send, with
  no form.

## Names replaced

- A private address of the demo's kiosk became `10.0.0.5`, in 13 files. Two tests also spell
  it in other ways, which were changed to match: `'10.|0.|0.|5:7778'` and
  `/^10\.0\.0\.5:7778$/`.
- The name of an internal inference host became `inference.example.com`, in 7 files.
- Two GitHub organisation names in test data became `example`, in 2 files.
- A person's name was in five comments. They now say "the demo's design mockup".

These were looked at and kept, as nothing in them is private:

- `192.168.1.23` and `192.168.100.123`: example LAN addresses.
- `integrate.api.nvidia.com`: NVIDIA's public API host.
- `host.openshell.internal`: OpenShell's own name for the host.
- Home folders in test data, such as `/home/attendee/notes.md`: made-up files of a demo agent.
- `shellblocks`, the demo's name, in comments. The storage keys that had it begin `m6lab.` now.
- `blocky-bits`, an earlier app, in a few comments.
- "The owner", "ruling R106", "the Berlin demo" and "mockup 13" in comments. They name no one.
- Paths to the demo's own docs in comments (for example `docs/presenter-script.md`).

## Left as the demo had them, on purpose

A later task changes these. They are not part of this copy.

- The words on screen, and the page's description in `index.html`.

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
- Comments that still name removed files: `content/roomLabels.ts`, `content/models.ts`,
  `content/notices.ts`, `components/Stage.tsx`, `components/ResetButton.tsx`,
  `components/chat/icons.tsx`, `components/ModelBadge.tsx`, `scene/robot/robot.ts`,
  `scene/webgl.ts`, `scene/engine/quality.ts`, `api/types.ts`, `screens/Screen.tsx`,
  `styles/touch.css`, the CSS of the three panels, and the chunk comment in `vite.config.ts`.

## How to check it

Run these in this folder, in order. All must pass.

1. `npm ci`
2. `npx tsc -b`
3. `npx vite build`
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
