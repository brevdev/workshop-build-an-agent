import { describe, expect, test } from 'vitest';
import {
  PIECES,
  type Card,
  type Phase,
  type PieceName,
  type PieceView,
  type SandboxView,
  type SessionView,
} from '../../api/types';
import { config, idleView, shellMessage } from '../../test/fixtures';
import { CARD } from '../../test/pieceFlow';
import { explainedBuild, nextPiece, piecesIn, rowState } from './pieceState';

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
    ...fields,
    sandbox: { ...idleView.sandbox, ...sandbox },
  };
}

// The agent in its sandbox, with the first `count` pieces in.
function shell(count: number, sandbox: Partial<SandboxView> = {}): SessionView {
  return at('act2.run', { status: 'ready', pieces: PIECES.slice(0, count), ...sandbox });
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
    error: null,
  };
}

// The session while the agent in the sandbox answers.
function answering(view: SessionView): SessionView {
  const asked = { ...shellMessage('m1', 'user', 'hello', 'Hi!'), status: 'streaming' as const };
  return { ...view, transcripts: { twin: [], shell: [asked] } };
}

const kinds = (view: SessionView) => PIECES.map((each) => rowState(view, each).kind);

// The seal done, and the session still sealing for a moment before it runs.
const DWELL = at('act2.sealing', {
  status: 'ready',
  pieces: ['sandbox'],
  piece: piece('sandbox', 'in'),
});

describe('rowState', () => {
  test('a later piece waits until the session runs, and is next once it does', () => {
    expect(kinds(DWELL)).toEqual(['done', 'waiting', 'locked', 'locked', 'locked']);
    expect(kinds(shell(1, { piece: piece('sandbox', 'in') }))).toEqual([
      'done',
      'next',
      'locked',
      'locked',
      'locked',
    ]);
    // On its way out to the take-home, with a piece still to come, nothing is to be added.
    expect(kinds({ ...shell(4), phase: 'act3.export' })).toEqual([
      'done',
      'done',
      'done',
      'done',
      'waiting',
    ]);
  });

  test('the sandbox is to be added at the build alone: the web app takes a seal nowhere else', () => {
    // A session that runs with no piece listed, which no pass makes.
    expect(kinds(shell(0))).toEqual(['waiting', 'locked', 'locked', 'locked', 'locked']);
    expect(nextPiece(shell(0))).toBeNull();
    expect(kinds(at('act2.build'))).toEqual(['next', 'locked', 'locked', 'locked', 'locked']);
  });

  test('at the build the sandbox follows the phase, whatever pieces are listed', () => {
    const listed = { pieces: PIECES.slice(0, 3), piece: piece('tools', 'in') };
    expect(kinds(at('act2.build', listed))).toEqual([
      'next',
      'locked',
      'locked',
      'locked',
      'locked',
    ]);
    expect(
      rowState(
        at('act2.build', { ...listed, piece: piece('sandbox', 'failed', 'why') }),
        'sandbox',
      ),
    ).toEqual({ kind: 'failed' });
    // The seal of it, while the sandbox before is torn down and its list still stands.
    expect(kinds(at('act2.sealing', listed))).toEqual([
      'applying',
      'locked',
      'locked',
      'locked',
      'locked',
    ]);
  });

  test('a seal under way over a failed sandbox piece names no step', () => {
    const failed = piece('sandbox', 'failed', 'Exercise 1 raised NameError');
    for (const step of ['', 'agent', 'ready']) {
      expect(
        rowState(at('act2.sealing', { status: 'failed', step, piece: failed }), 'sandbox'),
      ).toEqual({ kind: 'applying', words: 'Applying', whole: null });
    }
    // With its piece applying, or none yet, the step is said.
    expect(
      rowState(
        at('act2.sealing', { step: 'agent', piece: piece('sandbox', 'applying') }),
        'sandbox',
      ),
    ).toEqual({
      kind: 'applying',
      words: 'Applying: starting the agent inside the sandbox',
      whole: null,
    });
    expect(rowState(at('act2.sealing', { step: 'ready' }), 'sandbox')).toEqual({
      kind: 'applying',
      words: 'Applying: waiting for the sandbox to be ready',
      whole: null,
    });
  });
});

describe('piecesIn', () => {
  test("the session's list, but for one that a sandbox before this one left", () => {
    expect(piecesIn(shell(3))).toEqual(['sandbox', 'inference', 'tools']);
    expect(piecesIn(DWELL)).toEqual(['sandbox']);
    expect(piecesIn({ ...shell(5), phase: 'act3.export' })).toEqual(PIECES);
    // At the build there is no sandbox yet, and while one is made, none until its seal says so.
    expect(piecesIn(at('act2.build', { pieces: PIECES.slice(0, 3) }))).toEqual([]);
    expect(
      piecesIn(at('act2.sealing', { pieces: PIECES.slice(0, 3), piece: piece('tools', 'in') })),
    ).toEqual([]);
    expect(piecesIn(at('act2.sealing', { piece: piece('sandbox', 'applying') }))).toEqual([]);
  });
});

describe('nextPiece', () => {
  test('the piece whose row can be pressed now: the next one, in its order', () => {
    expect(nextPiece(at('act2.build'))).toBe('sandbox');
    expect(nextPiece(shell(1))).toBe('inference');
    expect(nextPiece(shell(2))).toBe('tools');
    expect(nextPiece(shell(3))).toBe('provider');
    expect(nextPiece(shell(4))).toBe('approvals');
  });

  test('a piece that failed is the one to press, to try again', () => {
    expect(nextPiece(at('act2.build', { piece: piece('sandbox', 'failed', 'why') }))).toBe(
      'sandbox',
    );
    expect(nextPiece(shell(2, { piece: piece('tools', 'failed', 'why') }))).toBe('tools');
  });

  test('none while a piece is applying, while the later rows wait, or with all five in', () => {
    expect(nextPiece(at('act2.sealing', { status: 'sealing', step: 'create' }))).toBeNull();
    expect(nextPiece(shell(1, { piece: piece('inference', 'applying') }))).toBeNull();
    expect(nextPiece(DWELL)).toBeNull();
    expect(nextPiece(shell(5))).toBeNull();
    expect(nextPiece({ ...shell(5), phase: 'act3.export' })).toBeNull();
  });

  test('none while the agent in the sandbox answers: the sandbox is not changed under a run', () => {
    expect(nextPiece(answering(shell(1)))).toBeNull();
    expect(nextPiece(answering(shell(2, { piece: piece('tools', 'failed', 'why') })))).toBeNull();
    expect(nextPiece(shell(1))).toBe('inference');
  });
});

describe('explainedBuild', () => {
  // The build with these models in its seats and these tools chosen.
  const build = (efficient: string | null, capable: string | null, tools: string[]) =>
    explainedBuild(
      at('act2.run', {}, { selection: { seats: { efficient, capable }, tools } }),
      config,
    );

  test('two models are a model in each seat, as the stage shows Switchyard for', () => {
    expect(build('lightning', 'claude_opus', []).twoModels).toBe(true);
    expect(build('lightning', null, []).twoModels).toBe(false);
    expect(build(null, 'claude_opus', []).twoModels).toBe(false);
  });

  test('a cloud model is a seated one whose home is not this machine', () => {
    expect(build('lightning', null, []).cloudModel).toBe(false);
    expect(build('lightning', 'claude_opus', []).cloudModel).toBe(true);
    expect(build('super_vl', null, []).cloudModel).toBe(true);
    // A model on the menu that is in no seat has no key held for it.
    expect(build('lightning', null, ['web_search']).cloudModel).toBe(false);
    // Nor has a seat whose model the menu does not list.
    expect(build('lightning', 'gone', []).cloudModel).toBe(false);
  });

  test("a keyed tool is one the provider's own test asks with: the session's cards say it, as they say the test", () => {
    const keyed = [CARD.weather, CARD.search, CARD.keys, CARD.hello, CARD.todo];
    const keyless = [CARD.weather, CARD.keys, CARD.hello, CARD.todo];
    const of = (offered: Card[]) => explainedBuild({ ...shell(4), cards: offered }, config);
    expect(of(keyed).keyedTool).toBe(true);
    expect(of(keyless).keyedTool).toBe(false);
    // Whatever the selection lists: the cards are what the build can play.
    const listed = { seats: { efficient: 'lightning', capable: null }, tools: ['web_search'] };
    expect(explainedBuild({ ...shell(4), selection: listed, cards: keyless }, config).keyedTool).toBe(
      false,
    );
    expect(of([]).keyedTool).toBe(false);
  });

  test('GovInfo makes a build keyed, as Web Search does', () => {
    const of = (offered: Card[]) => explainedBuild({ ...shell(4), cards: offered }, config);
    const rest = [CARD.weather, CARD.keys, CARD.hello, CARD.todo];
    // With GovInfo: its two cards.
    expect(of([...rest, CARD.govinfo, CARD.govinfoLaw]).keyedTool).toBe(true);
    // Web Search, with GovInfo out, as before; and both.
    expect(of([...rest, CARD.search]).keyedTool).toBe(true);
    expect(of([...rest, CARD.govinfo, CARD.govinfoLaw, CARD.search]).keyedTool).toBe(true);
    expect(of(rest).keyedTool).toBe(false);
    // The explainers follow the one keyed ask Test it plays: GovInfo's, where the build has it.
    expect(of([...rest, CARD.govinfo, CARD.govinfoLaw]).toolAsks).toEqual(['weather', 'govinfo']);
    expect(of([...rest, CARD.govinfo, CARD.govinfoLaw, CARD.search, CARD.calendar]).toolAsks).toEqual([
      'weather',
      'calendar',
      'govinfo',
    ]);
    expect(of([...rest, CARD.search]).toolAsks).toEqual(['weather', 'search']);
  });

  test('the key is attached once the Provider is in', () => {
    const cards = [CARD.weather, CARD.search, CARD.keys, CARD.hello, CARD.todo];
    const attached = (count: number) =>
      explainedBuild({ ...shell(count), cards }, config).keyAttached;
    expect([1, 2, 3, 4, 5].map(attached)).toEqual([false, false, false, true, true]);
    // Back at the build with the last sandbox's pieces still listed, none is in.
    expect(explainedBuild({ ...shell(5), phase: 'act2.build', cards }, config).keyAttached).toBe(
      false,
    );
  });

  test("the tools' asks are the ones Test it plays once the tools' policies are in, whichever piece is the latest", () => {
    const cards = [CARD.weather, CARD.search, CARD.calendar, CARD.keys, CARD.hello, CARD.todo];
    const asks = (count: number, offered: Card[]) =>
      explainedBuild({ ...shell(count), cards: offered }, config).toolAsks;
    for (const count of [1, 3, 5]) {
      expect(asks(count, cards)).toEqual(['weather', 'calendar', 'search']);
    }
    // Only what the session offers the build.
    expect(asks(3, [CARD.weather, CARD.hello])).toEqual(['weather']);
    expect(asks(3, [CARD.hello, CARD.todo])).toEqual(['hello']);
    expect(asks(3, [])).toEqual([]);
  });
});
