import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { ChatMessage, SessionView, Target } from '../api/types';
import { idleView, shellMessage } from '../test/fixtures';
import {
  ASK_BOUND_MS,
  type AskOut,
  beginAsk,
  endAsk,
  forgetAsks,
  useAskOut,
} from './chatAsks';

beforeEach(() => forgetAsks());
afterEach(() => vi.useRealTimers());

// A session of the piece flow whose agents were sent these messages.
function session(id: string, twin: ChatMessage[] = [], shell: ChatMessage[] = []): SessionView {
  return { ...idleView, id, flow: 'asyougo', phase: 'act2.run', transcripts: { twin, shell } };
}

const sent = (id: string, card: string | null = 'hello') => shellMessage(id, 'user', card, 'An ask.');

// Whether an ask is on its way in the session `view` shows, as a control of the stage reads it.
function watch(view: SessionView) {
  const { result, rerender } = renderHook(({ shown }) => useAskOut(shown), {
    initialProps: { shown: view },
  });
  return { out: () => result.current, show: (shown: SessionView) => rerender({ shown }) };
}

// Sends an ask while a control of the stage is drawn, and answers what beginAsk did. The control
// is drawn anew as the ask takes the place, so the ask is sent inside act. Where no control is
// drawn, or no ask can be taken, nothing is drawn for it, and the tests call beginAsk itself.
function begin(view: SessionView, target: Target): AskOut | null {
  let taken: AskOut | null = null;
  act(() => {
    taken = beginAsk(view, target);
  });
  return taken;
}

describe('one ask at a time', () => {
  test('an ask is out from the moment it is sent until the session shows its turn', () => {
    const before = session('one', [], [sent('m1')]);
    const control = watch(before);
    expect(control.out()).toBe(false);
    act(() => void beginAsk(before, 'shell'));
    expect(control.out()).toBe(true);
    // The stream brings other things meanwhile: the ask is still on its way.
    control.show({ ...before, seq: before.seq + 1 });
    expect(control.out()).toBe(true);
    // Its turn shows: a message of the visitor's that was not there when it was sent.
    control.show(session('one', [], [sent('m1'), sent('m2')]));
    expect(control.out()).toBe(false);
  });

  test('no second ask is taken while one is out, from whatever control and to either agent', () => {
    const view = session('one');
    const first = beginAsk(view, 'shell');
    expect(first).not.toBeNull();
    expect(beginAsk(view, 'shell')).toBeNull();
    expect(beginAsk(view, 'twin')).toBeNull();
    // Once the session shows the first, the next is taken.
    const shown = session('one', [], [sent('m1')]);
    expect(beginAsk(shown, 'shell')).not.toBeNull();
  });

  test('an ask whose call failed is out no more', () => {
    const view = session('one');
    const control = watch(view);
    const ask = begin(view, 'twin');
    expect(control.out()).toBe(true);
    act(() => endAsk(ask!));
    expect(control.out()).toBe(false);
    // The place is free: the next ask takes it, and is waited for in its turn.
    expect(begin(view, 'twin')).not.toBeNull();
    expect(control.out()).toBe(true);
  });

  test("a turn is the visitor's own: the shell's asks of the agent, and the other agent's turns, show nothing", () => {
    const view = session('one');
    const control = watch(view);
    act(() => void beginAsk(view, 'shell'));
    control.show(session('one', [], [sent('n1', 'nudge')]));
    expect(control.out()).toBe(true);
    control.show(session('one', [sent('t1')], []));
    expect(control.out()).toBe(true);
    const answer = { ...shellMessage('a1', 'assistant', 'hello', 'Hi.') };
    control.show(session('one', [], [answer]));
    expect(control.out()).toBe(true);
    // Typed words begin a turn as a card's do.
    control.show(session('one', [], [sent('m1', null)]));
    expect(control.out()).toBe(false);
  });

  test("an ask is its session's: the next session waits for none, and a late failure ends no other ask", () => {
    const old = session('one');
    const stale = beginAsk(old, 'shell');
    const next = session('two');
    const control = watch(next);
    expect(control.out()).toBe(false);
    const fresh = begin(next, 'shell');
    expect(fresh).not.toBeNull();
    expect(control.out()).toBe(true);
    // The first session's call fails after the reset: the new session's ask is still out.
    act(() => endAsk(stale!));
    expect(control.out()).toBe(true);
    expect(beginAsk(next, 'shell')).toBeNull();
  });

  test('an ask is waited for 10 s at most: one whose call never answers, or whose turn never shows, frees the controls', () => {
    vi.useFakeTimers();
    expect(ASK_BOUND_MS).toBe(10_000);
    const view = session('one');
    const control = watch(view);
    act(() => void beginAsk(view, 'shell'));
    act(() => void vi.advanceTimersByTime(ASK_BOUND_MS - 1));
    expect(control.out()).toBe(true);
    expect(beginAsk(view, 'shell')).toBeNull();
    // The bound: the controls are live again, by themselves, with no view to bring it.
    act(() => void vi.advanceTimersByTime(1));
    expect(control.out()).toBe(false);
    // And the next ask is taken, and waited for in its turn.
    expect(begin(view, 'shell')).not.toBeNull();
    expect(control.out()).toBe(true);
  });

  test("each ask has its own time: a later one is not freed by the one before it's", () => {
    vi.useFakeTimers();
    const view = session('one');
    const control = watch(view);
    const first = begin(view, 'shell');
    expect(control.out()).toBe(true);
    act(() => void vi.advanceTimersByTime(6_000));
    // The first failed, and the visitor asked again.
    act(() => endAsk(first!));
    act(() => void beginAsk(view, 'shell'));
    act(() => void vi.advanceTimersByTime(4_000));
    expect(control.out()).toBe(true);
    act(() => void vi.advanceTimersByTime(6_000));
    expect(control.out()).toBe(false);
    // No timer is left behind.
    expect(vi.getTimerCount()).toBe(0);
  });
});
