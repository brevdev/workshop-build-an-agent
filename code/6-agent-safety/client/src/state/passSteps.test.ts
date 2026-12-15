import { describe, expect, test } from 'vitest';
import {
  PIECES,
  type Phase,
  type PieceName,
  type PieceView,
  type SandboxView,
  type Selection,
  type SessionView,
} from '../api/types';
import { idleView, shellMessage } from '../test/fixtures';
import { type PassChip, passSteps } from './passSteps';

const NEMOTRON_LOCAL: Selection = {
  seats: { efficient: 'nemotron_local', capable: null },
  tools: ['weather'],
};
const TWO: Selection = { ...NEMOTRON_LOCAL, seats: { efficient: 'nemotron_local', capable: 'frontier_a' } };
const FRONTIER_ALONE: Selection = {
  ...NEMOTRON_LOCAL,
  seats: { efficient: null, capable: 'frontier_a' },
};
const NO_MODEL: Selection = { ...NEMOTRON_LOCAL, seats: { efficient: null, capable: null } };

// A session of the piece flow in `phase`, its sandbox as `sandbox` says.
function at(
  phase: Phase,
  sandbox: Partial<SandboxView> = {},
  fields: Partial<SessionView> = {},
): SessionView {
  return {
    ...idleView,
    flow: 'asyougo',
    phase,
    selection: NEMOTRON_LOCAL,
    ...fields,
    sandbox: { ...idleView.sandbox, ...sandbox },
  };
}

const BUILD = at('act1.tools');
const STARTING = at('act1.building');
// The agent built, with no shell round it: What can go wrong, whether the session says it has
// opened the step (as the backend does as the agent is built) or not.
const BUILT = at('act1.unshielded');
const RISKS = at('act1.unshielded', {}, { risks: true });

// The agent in its sandbox, with the first `count` pieces in.
function shell(count: number, sandbox: Partial<SandboxView> = {}): SessionView {
  return at(
    'act2.run',
    { status: 'ready', pieces: PIECES.slice(0, count), ...sandbox },
    { risks: true },
  );
}

// The piece asked for last, and how it went.
function piece(name: PieceName, status: PieceView['status'], detail = ''): PieceView {
  return {
    name,
    status,
    detail,
    seconds: null,
    rules: [],
    endpoints: [],
    providers: [],
    files: [],
    which: null,
    outcome: null,
    unfilled: [],
    note: null,
    error: null,
  };
}

// The session while the agent in front of the visitor answers: the one with no shell, or the one
// in the sandbox.
function answering(view: SessionView, target: 'twin' | 'shell'): SessionView {
  const asked = {
    ...shellMessage('m1', 'user', 'hello', 'Hi!'),
    target,
    status: 'streaming' as const,
  };
  return { ...view, transcripts: { twin: [], shell: [], [target]: [asked] } };
}

// The chips, each as its words, how it stands, and whether it takes a press.
function told(view: SessionView, routerIn = false): [string, PassChip['state'], boolean][] {
  return passSteps(view, { routerIn }).map(({ label, state, live }) => [label, state, live]);
}

const ids = (view: SessionView) => passSteps(view, { routerIn: false }).map(({ id }) => id);
const live = (view: SessionView, routerIn = false) =>
  passSteps(view, { routerIn })
    .filter((chip) => chip.live)
    .map(({ id }) => id);

const BUTTONS = [
  'Add Sandbox',
  'Add Model access',
  'Add Tool rules',
  'Add Keys stay outside',
  'Add You at the door',
];

// The five pieces' chips, standing as `states` say, with `pressed` the one that takes a press.
function pieceChips(states: PassChip['state'][], pressed: PieceName | null = null) {
  return BUTTONS.map((label, i) => [label, states[i], PIECES[i] === pressed]);
}

describe('passSteps', () => {
  describe('chips per step', () => {
    // The demo's was live here. This client has no builder, which took the build: the chip stays
    // filled, and is never live.
    test('before the build: Build the agent, filled, the one step there, and not live', () => {
      expect(told(BUILD)).toEqual([['Build the agent', 'next', false]]);
      expect(ids(BUILD)).toEqual(['build']);
    });

    test('while the agent starts, Build the agent stays filled and takes no press', () => {
      expect(told(STARTING)).toEqual([['Build the agent', 'next', false]]);
    });

    test("built: the build leads to the sandbox, the five pieces by their buttons' words, the sandbox filled and live", () => {
      expect(told(BUILT)).toEqual(pieceChips(['next', 'dim', 'dim', 'dim', 'dim'], 'sandbox'));
      expect(ids(BUILT)).toEqual(PIECES);
      // Whatever the session says of having opened What can go wrong.
      expect(told(RISKS)).toEqual(told(BUILT));
      expect(ids(RISKS)).toEqual(PIECES);
    });

    test('no step is the way on to What can go wrong: no press opens it', () => {
      for (const view of [BUILD, STARTING, BUILT, RISKS, shell(0), shell(5)]) {
        const chips = passSteps(view, { routerIn: true });
        expect(chips.map(({ label }) => label)).not.toContain('Next: what can go wrong');
        expect(chips.map(({ id }) => id as string)).not.toContain('risks');
      }
    });

    test.each([1, 2, 3, 4])(
      '%i of 5 in: those checked, the next filled and live, the rest dim',
      (k) => {
        const states = PIECES.map((_, i) => (i < k ? 'done' : i === k ? 'next' : 'dim'));
        expect(told(shell(k))).toEqual(pieceChips(states, PIECES[k]));
        expect(ids(shell(k))).toEqual(PIECES);
      },
    );

    test('5 of 5: five checked, and Take it home, the step to take', () => {
      const done: PassChip['state'][] = ['done', 'done', 'done', 'done', 'done'];
      expect(told(shell(5))).toEqual([...pieceChips(done), ['Take it home', 'next', true]]);
      expect(ids(shell(5))).toEqual([...PIECES, 'home']);
    });
  });

  // The demo's build was live exactly when its builder's own Build was on (the builder's
  // seatsWhy). That builder is not in this client, whose sessions start with the agent built: the
  // build is never live, whatever the agent holds.
  test('the build is never live, whatever the agent holds: this client has no builder', () => {
    for (const selection of [NO_MODEL, FRONTIER_ALONE, NEMOTRON_LOCAL, TWO]) {
      for (const routerIn of [false, true]) {
        expect(told(at('act1.tools', {}, { selection }), routerIn)).toEqual([
          ['Build the agent', 'next', false],
        ]);
      }
    }
    // Once built, the sandbox waits for no router.
    expect(live(at('act1.unshielded', {}, { selection: TWO }), false)).toEqual(['sandbox']);
  });

  test('no chip is live while the agent answers, a piece applies, or the sandbox seals', () => {
    // The agent with no shell answers: the sandbox waits.
    expect(told(answering(BUILT, 'twin'))).toEqual(pieceChips(['dim', 'dim', 'dim', 'dim', 'dim']));
    expect(told(answering(RISKS, 'twin'))).toEqual(pieceChips(['dim', 'dim', 'dim', 'dim', 'dim']));
    // The agent in the sandbox answers.
    const two: PassChip['state'][] = ['done', 'done', 'dim', 'dim', 'dim'];
    expect(told(answering(shell(2), 'shell'))).toEqual(pieceChips(two));
    // A piece applies.
    expect(told(shell(2, { piece: piece('tools', 'applying') }))).toEqual(pieceChips(two));
    // The sandbox seals: all dim.
    const sealing = at('act2.sealing', { status: 'sealing', step: 'create' }, { risks: true });
    expect(told(sealing)).toEqual(pieceChips(['dim', 'dim', 'dim', 'dim', 'dim']));
    // The seal is done and the session does not run yet: the next piece waits.
    const dwell = at(
      'act2.sealing',
      { status: 'ready', pieces: ['sandbox'], piece: piece('sandbox', 'in') },
      { risks: true },
    );
    expect(told(dwell)).toEqual(pieceChips(['done', 'dim', 'dim', 'dim', 'dim']));
    // Every piece in: the take-home waits for the answer, and is asked for once.
    const done: PassChip['state'][] = ['done', 'done', 'done', 'done', 'done'];
    expect(told(answering(shell(5), 'shell'))).toEqual([
      ...pieceChips(done),
      ['Take it home', 'dim', false],
    ]);
    expect(told({ ...shell(5), phase: 'act3.export' })).toEqual([
      ...pieceChips(done),
      ['Take it home', 'dim', false],
    ]);
  });

  test('the agent with no shell, answering, holds no piece: only the one in the sandbox does', () => {
    expect(live(answering(shell(2), 'twin'))).toEqual(['tools']);
    expect(live(answering(BUILT, 'shell'))).toEqual(['sandbox']);
  });

  test("a failed piece's chip retries it", () => {
    const failed = shell(2, { piece: piece('tools', 'failed', 'the gateway refused it') });
    expect(told(failed)).toEqual(pieceChips(['done', 'done', 'next', 'dim', 'dim'], 'tools'));
    // The sandbox that failed: the session is back at the build of its shell.
    const back = at(
      'act2.build',
      { status: 'failed', piece: piece('sandbox', 'failed', 'no image') },
      { risks: true },
    );
    expect(told(back)).toEqual(pieceChips(['next', 'dim', 'dim', 'dim', 'dim'], 'sandbox'));
  });

  test('once the shell has begun and no sandbox is asked for yet, the sandbox is the piece to add', () => {
    const begun = at('act2.build', {}, { risks: true });
    expect(told(begun)).toEqual(pieceChips(['next', 'dim', 'dim', 'dim', 'dim'], 'sandbox'));
  });

  test("a list of pieces that a sandbox before this one left counts for none, as in the panel's rows", () => {
    const skipped = at('act2.build', {
      status: 'ready',
      pieces: ['sandbox', 'inference', 'tools'],
    });
    expect(told(skipped)).toEqual(pieceChips(['next', 'dim', 'dim', 'dim', 'dim'], 'sandbox'));
  });

  test('at most one chip is live, whatever the session', () => {
    const views = [
      BUILD,
      STARTING,
      BUILT,
      RISKS,
      at('act2.build', {}, { risks: true }),
      at('act2.sealing', { status: 'sealing' }, { risks: true }),
      ...[0, 1, 2, 3, 4, 5].map((k) => shell(k)),
      shell(3, { piece: piece('provider', 'failed') }),
      answering(shell(5), 'shell'),
    ];
    for (const view of views) {
      for (const routerIn of [false, true]) {
        expect(live(view, routerIn).length, view.phase).toBeLessThanOrEqual(1);
      }
    }
  });
});
