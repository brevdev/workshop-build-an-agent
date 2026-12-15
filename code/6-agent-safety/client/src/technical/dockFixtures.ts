// What the dock's tests stand on (TechnicalDock.test.tsx, StepChips.test.tsx): what GET /api/tui
// answers, the piece flow's session at each step of the stage, and what a test says of the stage
// round the dock (testStage.tsx).
import type { PieceName, PieceView, Selection, SessionView } from '../api/types';
import { stageStep } from '../components/stage/stageStep';
import type { PushNotice } from '../hooks/useApiAction';
import { idleView, runView, shellMessage } from '../test/fixtures';

// What the fake backend says of its TUI (shellblocks/server/tui.py, FAKE_WORLD).
export const FAKE_WORLD =
  'The OpenShell TUI is not available: this backend runs the fake world, with no OpenShell ' +
  'gateway to show.';
const KEYS = [
  ...['up', 'down', 'pageup', 'pagedown', 'tab', 'shift-tab', 'esc'],
  ...['policy', 'rules', 'logs', 'top', 'bottom', 'follow'],
];
export const NO_TUI = { available: false, reason: FAKE_WORLD, cols: 116, rows: 42, keys: KEYS };
export const A_TUI = { ...NO_TUI, available: true, reason: null, command: 'openshell term' };

// One model: Local, with Weather and GovInfo.
export const NEMOTRON_LOCAL: Selection = {
  seats: { efficient: 'nemotron_local', capable: null },
  tools: ['weather', 'govinfo'],
};

// The piece flow's session at each step of the stage.
export const BUILD: SessionView = {
  ...idleView,
  flow: 'asyougo',
  phase: 'act1.tools',
  started_at: 1793311750.51,
  selection: NEMOTRON_LOCAL,
};
export const STARTING: SessionView = { ...BUILD, phase: 'act1.building' };
// The agent built, with no shell round it, which is What can go wrong: as the page first sees
// it, and once the session says it has opened the step, which the web app does by itself.
export const BUILT: SessionView = { ...BUILD, phase: 'act1.unshielded' };
export const RISKS: SessionView = { ...BUILT, risks: true };
// The shell is begun and no sandbox asked for yet; and the sandbox being made.
export const BEGUN: SessionView = { ...RISKS, phase: 'act2.build' };
export const SEALING: SessionView = {
  ...RISKS,
  phase: 'act2.sealing',
  sandbox: { ...RISKS.sandbox, name: 'sb-e35a31a1', status: 'sealing', step: 'create' },
};
// What lab/server/behind.py writes behind the sandbox once the page added it from the learner's
// room.py: whose code built it, the file it wrote (shortened here to its first rule), and the
// command that ran, each part after a blank line. A command that failed would end in its exit.
const BEHIND =
  '# YOUR code (room.py, Exercise 1) built this piece.\n\n' +
  '# room/1-sandbox-policy.yaml\n' +
  '# Written by the lab from sandbox_policy(): your code in room.py.\n' +
  'version: 1\nfilesystem_policy:\n  read_only:\n  - /usr\n\n' +
  '$ openshell sandbox create --name my-agent --from m6lab-agent:5f2c9a1e7b30 --policy ' +
  'room/1-sandbox-policy.yaml --no-auto-providers --detach -- sleep infinity';

export function pieces(...names: PieceName[]): SessionView {
  return {
    ...runView,
    flow: 'asyougo',
    risks: true,
    artifacts: { sandbox: BEHIND },
    sandbox: { ...runView.sandbox, pieces: names },
  };
}

export const FIVE = pieces('sandbox', 'inference', 'tools', 'provider', 'approvals');

// The session with `name` the piece asked for last, and how that went.
export function asked(
  view: SessionView,
  name: PieceName,
  status: PieceView['status'],
): SessionView {
  const piece = {
    name,
    status,
    detail: '',
    seconds: null,
    rules: [],
    endpoints: [],
    providers: [],
    which: null,
    outcome: null,
    unfilled: [],
    note: null,
    error: null,
  };
  return { ...view, sandbox: { ...view.sandbox, piece: { ...piece, files: [] } } };
}

// The session while the agent in front of the visitor answers: the one with no shell until the
// sandbox is asked for, then the one in the sandbox.
export function answering(view: SessionView): SessionView {
  const target = stageStep(view) === 'pieces' ? 'shell' : 'twin';
  const ask = {
    ...shellMessage('m1', 'user', 'hello', 'Hi!'),
    target,
    status: 'streaming' as const,
  };
  return { ...view, transcripts: { twin: [], shell: [], [target]: [ask] } };
}

// The same session a moment on, as the stream brings a change: every event moves the seq.
export function later(view: SessionView, fields: Partial<SessionView>): SessionView {
  return { ...view, seq: view.seq + 1, ...fields };
}

export const nothing = () => {};

// What a test says of the stage round the dock.
export type Shown = {
  // Where a failed call says so.
  notice?: PushNotice;
};
