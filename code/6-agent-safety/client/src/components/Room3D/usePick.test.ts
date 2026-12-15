import { act, renderHook } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import type { SessionView } from '../../api/types';
import { idleView } from '../../test/fixtures';
import { BADGE_LIT_MS, usePick } from './usePick';

// The session with Lightning in the efficient seat and Claude Opus in the capable one, its latest
// run `run`, and the step under way routed to `model`.
function routed(
  model: string | null,
  run = 1,
  change: Partial<SessionView> = {},
): SessionView {
  return {
    ...idleView,
    flow: 'asyougo',
    phase: 'act2.run',
    selection: { seats: { efficient: 'lightning', capable: 'claude_opus' }, tools: [] },
    runs: [{ n: run, card: 'hello', started: 1793311700 }],
    routing: { shell: model, twin: null },
    ...change,
  };
}

function picks(initial: SessionView) {
  const show = vi.fn();
  const hook = renderHook(({ view }: { view: SessionView }) => usePick(view, show), {
    initialProps: { view: initial },
  });
  const step = (view: SessionView) => act(() => hook.rerender({ view }));
  return { ...hook, show, step };
}

describe('usePick', () => {
  test('each step lights the badge of the model it goes to, for a moment', () => {
    const { step, show } = picks(routed(null));
    expect(show).not.toHaveBeenCalled();
    step(routed('lightning'));
    expect(BADGE_LIT_MS).toBe(2600);
    expect(show.mock.calls).toEqual([['live:lightning', 0, 2600]]);
    // Between steps nothing is lit anew.
    step(routed(null));
    expect(show).toHaveBeenCalledTimes(1);
  });

  test('gives nothing back for a tag to name: the badge is all that says the pick', () => {
    const { result, step } = picks(routed(null));
    expect(result.current).toBeUndefined();
    step(routed('lightning'));
    expect(result.current).toBeUndefined();
    step(routed('claude_opus'));
    expect(result.current).toBeUndefined();
  });

  test('a step up to the capable model, and a step handed back, light each its own badge', () => {
    const { step, show } = picks(routed('lightning'));
    step(routed('claude_opus'));
    step(routed('lightning'));
    expect(show.mock.calls.map(([name]) => name)).toEqual([
      'live:lightning',
      'live:claude_opus',
      'live:lightning',
    ]);
  });

  test('the same model again lights its badge again', () => {
    const { step, show } = picks(routed('lightning'));
    step(routed(null));
    step(routed('lightning'));
    expect(show.mock.calls).toEqual([
      ['live:lightning', 0, 2600],
      ['live:lightning', 0, 2600],
    ]);
  });

  test('a new session lights nothing until its first step', () => {
    const { step, show } = picks(routed('lightning'));
    step(routed(null, 1, { id: 'another-session' }));
    expect(show).toHaveBeenCalledTimes(1);
    step(routed('claude_opus', 1, { id: 'another-session' }));
    expect(show).toHaveBeenLastCalledWith('live:claude_opus', 0, 2600);
  });

  test('a room that comes up while a step is under way lights its model’s badge', () => {
    const { show } = picks(routed('claude_opus'));
    expect(show.mock.calls).toEqual([['live:claude_opus', 0, 2600]]);
  });
});
