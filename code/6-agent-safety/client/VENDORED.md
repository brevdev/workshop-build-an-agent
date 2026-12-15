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

79 files. One line each on why. All paths are under `src/` unless they say otherwise.

### Setup

- `package.json` (in this folder): renamed to `m6lab-client`. The `e2e` script and the four
  packages above are gone.
- `package-lock.json` (in this folder): regenerated. Seven packages left it (the four above and
  what only they needed). None was added, and no version changed.
- `tsconfig.json` (in this folder): the reference to `tsconfig.e2e.json` is gone.
- `vite.config.ts` (in this folder): the test setting that left out `e2e/` is gone, with its
  `configDefaults` import. A `/// <reference types="vitest/config" />` line takes the place of
  that import, for the `test` block's types.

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
- `api/types.ts`: the four health types are gone.
- `api/client.ts`: `api.health` is gone.
- `styles/touch.css`: two rules for the builder's controls (`.build-tool`, `.build-more`) are
  gone. Its first comment says so.
- `index.css`: the landing page's 18 px rule (`html:has(.idle-screen)`) is gone.
- `scene/world.ts`, `scene/booth/index.ts`, `scene/booth/layout.ts`,
  `scene/booth/tools/index.ts`, `scene/booth/pieces/index.ts`: comments only. They named a
  person; they now say "the demo's design mockup".

### Test helpers

- `technical/testStage.tsx`: the builder's drag-and-drop wrapper is gone.
- `technical/dockFixtures.ts`: fixtures that only the builder's tests used are gone.
- `test/fixtures.ts`: `healthReport` is gone. Addresses replaced (see "Names replaced").
- `test/pieceFlow.ts`: addresses replaced.
- `test/setup.ts`: no test file is let off the check for updates nobody waited for. Only the
  landing page's tests were. One comment changed.

### Tests

These 43 test files changed. "Deleted" counts single tests, including rows of a table test.

- `App.test.tsx`: 10 deleted, 4 changed. The deleted ones tested the builder's start of a
  session (5) and the presenter menu (5). The changed ones now expect the stage at the build
  step, with nothing started. The health mock is gone.
- `App.wayOut.test.tsx`: the check of the presenter menu and of the logos' file pattern is gone.
  A repo address in test data now points to `github.com/example/`.
- `api/client.test.ts`: 1 deleted (the `health` row). A test that called `api.health` over and
  over calls `api.session`.
- `components/ConnectionLost.test.tsx`: 1 changed. It used `useEnterKey`, which is gone. It
  still checks a modal alert dialog with the focus.
- `components/ResetButton.test.tsx`: 1 changed, for the same reason.
- `components/Stage.test.tsx`: 2 changed. They watched the leaving screen through
  `useEnterKey`. They now watch it through `useLeaving`, which the stage really sets.
- `components/ModelBadge.test.tsx`: 1 changed. A signed badge now shows a dot, not a mark.
- `components/chat/LiveChat.test.tsx`: 2 changed, for the same reason.
- `components/Room3D/BoothWords.marksAbsent.test.tsx`: 1 deleted, 1 changed. There are no marks
  to take out one by one now.
- `components/Room3D/BoothWords.test.tsx`: 1 changed. Makers are named in words. Addresses
  replaced.
- `content/roomLabels.test.ts`: 1 deleted. It matched the badges' marks to the builder's.
  Addresses replaced.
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
- `main.test.tsx`: 1 changed. `?preview=room3d` shows the app.
- `scene/webgl.test.ts`: 1 changed. The builder's pictures of tools are gone.
- `screens/Screen.test.tsx`: 1 changed. It no longer holds the builder's panel, its Switchyard
  switch or a tool's ring. It no longer expects the stage to ask for `/config` a second time:
  only the builder's `useFreshConfig` did that.
- `screens/StageScreen.test.tsx`: 9 deleted, 4 changed. The deleted ones tested the builder,
  its drag and drop and its Switchyard switch. The two kept tests on Switchyard for a built
  agent of one or two models still run.
- `screens/TakeHomeScreen.test.tsx`: 2 deleted (the QR code's quiet zone), 1 changed (an
  address and no QR code). A repo address now points to `github.com/example/`.
- `state/passSteps.test.ts`: 2 changed. The build chip is never live.
- `styles/tokens.test.ts`: reads `ResetButton.css` instead of the removed `IdleScreen.css`.
- `styles/touch.test.ts`: 3 deleted. They measured the builder's controls.
- `styles/typeFloor.test.ts`: 7 deleted. They held the landing page's and the builder's
  stylesheets to their type sizes.
- `technical/StepChips.test.tsx`: 11 deleted, 3 changed. The deleted ones tested Build the
  agent as the builder's button, and the build step's panel, which was the builder's.
- `technical/TechnicalDock.test.tsx`: 1 changed. It read the screen's size from the demo's
  server source. It now reads it from `dockFixtures.ts`.
- `technical/tui/tui.test.ts`: it reads the lab's TUI captures in
  `code/6-agent-safety/tests/fixtures/tui/` (eight screens). It checks their first rows as
  they are now. These tests did not run at all in the copy as it came.
- `test/entryGraph.test.ts`: the line about the tools' pictures is gone.
- Addresses replaced, and nothing else: `components/ApprovalCard.test.tsx`,
  `components/ChatMessageView.test.tsx`, `components/chat/AuditLine.test.tsx`,
  `components/door/DoorCard.test.tsx`, `components/Room3D/placeTags.test.ts`,
  `components/Room3D/useDoorNews.test.ts`, `content/items.test.ts`, `director/booth.test.ts`,
  `director/shared.test.ts`, `scene/booth/objects.test.ts`,
  `scene/booth/pieces/pieces.test.ts`, `state/outcomes.test.ts`,
  `technical/technicalLog.test.ts`.

36 test files went with the removed parts (762 tests). From kept files, 46 tests were deleted.

## New files

- `.gitignore`: `node_modules/` and `dist/`.
- `src/test/roomLine.tsx`: a test helper. It shows the room's status line, as the removed
  health panel did.
- `VENDORED.md`: this file.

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
- `shellblocks`, the demo's name, in storage keys and comments. The keys are for a later task.
- `blocky-bits`, an earlier app, in a few comments.
- "The owner", "ruling R106", "the Berlin demo" and "mockup 13" in comments. They name no one.
- Paths to the demo's own docs in comments (for example `docs/presenter-script.md`).

## Left as the demo had them, on purpose

Later tasks change these. They are not part of this copy.

- The page's URLs start at the root (`/api/...`), and `vite.config.ts` has no `base`.
- `index.html`: its title, its icon path and Google Fonts.
- The two `<form>` elements (`ChatInput.tsx`, `RejectReasons.tsx`).
- Storage keys (`shellblocks.*`), the words on screen and the list of event types.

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
