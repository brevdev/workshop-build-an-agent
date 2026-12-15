import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { PIECES, type SessionView } from '../api/types';
import { PiecesPanel } from '../components/pieces/PiecesPanel';
import { StageChat } from '../components/stage/StageChat';
import { StageRoom } from '../components/stage/StageRoom';
import { forgetAsked } from '../state/outcomes';
import { config, content, idleView } from '../test/fixtures';
import { Screen } from './Screen';

// The parts of the stage that say what it holds, each a mark here (StageScreen.test.tsx).
vi.mock('../components/stage/StageChat', () => ({
  StageChat: vi.fn(() => <div data-testid="chat" />),
}));
vi.mock('../components/stage/StageRoom', () => ({
  StageRoom: vi.fn(() => <div data-testid="room" />),
}));
vi.mock('../components/pieces/PiecesPanel', () => ({
  PiecesPanel: vi.fn(() => <div data-testid="pieces-panel" />),
}));

// The session after the fixtures', which a reset begins.
const NEXT = '9b1f0c3e5a7d4e2f8c6b4a2d0e8f6c4a';

const TWO = { seats: { efficient: 'nemotron_local', capable: 'frontier_a' }, tools: ['weather'] };

// A piece-flow session with two models, at the build (which the demo's builder took; this client
// has none, and the stage's left panel is empty there).
const BUILDING: SessionView = { ...idleView, flow: 'asyougo', phase: 'act1.tools', selection: TWO };

// The same session in the sandbox, with three pieces in.
const IN_THE_SANDBOX: SessionView = {
  ...BUILDING,
  phase: 'act2.run',
  risks: true,
  sandbox: { ...idleView.sandbox, status: 'ready', pieces: PIECES.slice(0, 3) },
};

function stage(view: SessionView) {
  return <Screen id="stage" view={view} config={config} content={content} />;
}

const given = {
  chat: () => vi.mocked(StageChat).mock.lastCall![0],
  room: () => vi.mocked(StageRoom).mock.lastCall![0],
  pieces: () => vi.mocked(PiecesPanel).mock.lastCall![0],
};

beforeEach(() => {
  vi.clearAllMocks();
  forgetAsked();
});

afterEach(() => sessionStorage.clear());

describe('Screen', () => {
  test("what the stage holds is its session's: a session that takes its place on a mounted stage starts it anew", () => {
    // One model. (The demo also brought Switchyard in and held a tool's ring here, through its
    // builder's panel; this client has no builder, and the chat read large is what is held.)
    const one = { ...BUILDING, selection: { ...TWO, seats: { efficient: 'nemotron_local', capable: null } } };
    const { rerender } = render(stage(one));
    const room = screen.getByTestId('room');
    act(() => given.chat().onWide(true));
    const held = { lookEnabled: false };
    expect(given.room()).toMatchObject(held);
    // The same session, a phase on: the same stage, holding the same.
    rerender(stage({ ...one, phase: 'act1.building' }));
    expect(screen.getByTestId('room')).toBe(room);
    expect(given.room()).toMatchObject(held);
    // Another session, as when a reset elsewhere reaches a tab whose stream was down: a stage
    // of its own, with nothing of the last one's, and its own arrival.
    rerender(stage({ ...one, id: NEXT }));
    expect(screen.getByTestId('room')).not.toBe(room);
    expect(screen.getAllByTestId('room')).toHaveLength(1);
    expect(given.room()).toMatchObject({
      switchyard: false,
      ring: null,
      lookEnabled: true,
      arriving: true,
    });
    expect(given.chat().wide).toBe(false);
  });

  test('a piece picked in one session is not picked in the next', () => {
    const { rerender } = render(stage(IN_THE_SANDBOX));
    act(() => given.room().onSelectPiece!('provider'));
    expect(given.pieces().selected).toBe('provider');
    rerender(stage({ ...IN_THE_SANDBOX, id: NEXT }));
    expect(given.pieces().selected).toBeNull();
    expect(given.room().selectedPiece).toBeNull();
  });
});
