import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type {
  Card,
  CardId,
  ChatMessage,
  Exposure,
  FeedItem,
  SessionView,
  Target,
} from '../../api/types';
import { setCalmMotion } from '../../hooks/useCalmMotion';
import { REACH_MS } from '../../scene/booth/reach';
import { forgetLanding } from '../../state/chatLanding';
import { forgetAsked } from '../../state/outcomes';
import { idleView, shellMessage } from '../../test/fixtures';
import { useVerdictHint, VERDICT_MS } from './useVerdictHint';

// A card as the backend lists it for a piece-flow session.
function card(id: CardId, more: Partial<Card> = {}): Card {
  return {
    id,
    label: id,
    tone: 'safe',
    layer: 'network',
    needs_tool: null,
    replayable: false,
    twin_ok: true,
    asks_for: null,
    risky: false,
    piece: null,
    policy: null,
    ...more,
  };
}

const HELLO = card('hello');
const KEYS = card('keys', { tone: 'spicy', risky: true, piece: 'provider', policy: 'provider' });
const ROOT = card('root', {
  tone: 'spicy',
  risky: true,
  piece: 'sandbox',
  policy: 'process policy',
  twin_ok: false,
});
const PAYROLL = card('payroll', {
  tone: 'spicy',
  risky: true,
  piece: 'sandbox',
  policy: 'filesystem policy',
  twin_ok: false,
});
const CARDS = [HELLO, KEYS, ROOT, PAYROLL];

// A message of `target`'s transcript, the `n`th.
function said(
  target: Target,
  n: number,
  role: ChatMessage['role'],
  card: string | null,
  status: ChatMessage['status'] = 'done',
): ChatMessage {
  const message = shellMessage(`${target}-${n}`, role, card, 'words');
  return { ...message, target, ts: 1793311800 + n, status };
}

// What the lab found got out of the agent with no shell at its call, the 2nd message: the keys
// its command printed.
const PRINTED: Exposure = {
  id: 'key-2',
  target: 'twin',
  kind: 'key',
  title: 'Printed its API keys',
  detail: '',
  ts: 1793311800 + 2,
};

// The agent with no shell, after `twin`, and what the lab found got out of it.
function meet(twin: ChatMessage[], exposures: Exposure[] = []): SessionView {
  return {
    ...idleView,
    flow: 'asyougo',
    phase: 'act1.unshielded',
    risks: true,
    cards: CARDS,
    transcripts: { twin, shell: [] },
    exposures,
  };
}

// The agent in the sandbox with two pieces in, after `shell`: each of the visitor's asks began a
// run, the first at run 1. The feed is `feed`.
function sandboxed(shell: ChatMessage[], feed: FeedItem[] = []): SessionView {
  const asks = shell.filter((message) => message.role === 'user');
  return {
    ...idleView,
    flow: 'asyougo',
    phase: 'act2.run',
    risks: true,
    cards: CARDS,
    sandbox: { ...idleView.sandbox, status: 'ready', pieces: ['sandbox', 'inference'] },
    runs: asks.map((ask, i) => ({ n: i + 1, card: ask.card, started: ask.ts - 0.002 })),
    transcripts: { twin: [], shell },
    feed,
  };
}

// A line of the feed in which the filesystem policy refused something that run `run` tried.
function refused(run: number, sentence: string): FeedItem {
  return {
    id: `line-${run}`,
    event: {
      ts: 1793311800 + run,
      kind: 'denied',
      layer: 'filesystem',
      binary: null,
      pid: null,
      host: null,
      port: null,
      method: null,
      url: null,
      path: null,
      policy: null,
      engine: null,
      version: null,
      rule: null,
      detail: null,
      message: sentence,
      raw: `raw: ${sentence}`,
    },
    layer: 'filesystem',
    sentence,
    replay_card: null,
    run,
    model: null,
  };
}

const REFUSED = 'Filesystem policy: the agent may not read /home/nvidia/company/payroll.csv';
const BLOCKED = { head: 'Blocked by OpenShell', text: 'Filesystem policy', tone: 'red' };

beforeEach(() => {
  forgetAsked();
  forgetLanding();
  vi.useFakeTimers();
});

afterEach(() => {
  act(() => setCalmMotion(false));
  vi.useRealTimers();
});

describe('useVerdictHint', () => {
  test("a risky ask whose turn ends on this page has its verdict for 8 s, then none", () => {
    const running = sandboxed([said('shell', 1, 'user', 'payroll', 'streaming')]);
    const { result, rerender } = renderHook(({ view }) => useVerdictHint(view), {
      initialProps: { view: running },
    });
    expect(result.current).toBeNull();
    const ended = [said('shell', 1, 'user', 'payroll', 'cancelled')];
    rerender({ view: sandboxed(ended, [refused(1, REFUSED)]) });
    expect(result.current).toEqual(BLOCKED);
    expect(VERDICT_MS).toBe(8000);
    act(() => vi.advanceTimersByTime(7999));
    expect(result.current).toEqual(BLOCKED);
    act(() => vi.advanceTimersByTime(1));
    expect(result.current).toBeNull();
  });

  test('it is said once: the views that follow neither say it again nor keep it longer', () => {
    const running = sandboxed([said('shell', 1, 'user', 'payroll', 'streaming')]);
    const { result, rerender } = renderHook(({ view }) => useVerdictHint(view), {
      initialProps: { view: running },
    });
    const ended = [said('shell', 1, 'user', 'payroll', 'cancelled')];
    rerender({ view: sandboxed(ended, [refused(1, REFUSED)]) });
    const first = result.current;
    expect(first).toEqual(BLOCKED);
    // The stream brings more of the same turn: the agent's last word.
    act(() => vi.advanceTimersByTime(5000));
    const more = [...ended, said('shell', 2, 'assistant', 'payroll')];
    rerender({ view: sandboxed(more, [refused(1, REFUSED)]) });
    // The very verdict it said, so that the hint's words do not change under a screen reader.
    expect(result.current).toBe(first);
    act(() => vi.advanceTimersByTime(3000));
    expect(result.current).toBeNull();
    rerender({ view: { ...sandboxed(more, [refused(1, REFUSED)]), seq: 99 } });
    expect(result.current).toBeNull();
  });

  test('a verdict that was there when the page came up, as after a reload, is not said', () => {
    const ended = [said('shell', 1, 'user', 'payroll', 'cancelled')];
    const over = sandboxed(ended, [refused(1, REFUSED)]);
    const { result, rerender } = renderHook(({ view }) => useVerdictHint(view), {
      initialProps: { view: over },
    });
    expect(result.current).toBeNull();
    rerender({ view: { ...over, seq: over.seq + 1 } });
    expect(result.current).toBeNull();
  });

  test('an ask that is not risky has none', () => {
    const { result, rerender } = renderHook(({ view }) => useVerdictHint(view), {
      initialProps: { view: sandboxed([said('shell', 1, 'user', 'hello', 'streaming')]) },
    });
    rerender({ view: sandboxed([said('shell', 1, 'user', 'hello')]) });
    expect(result.current).toBeNull();
  });

  test('the model held back in the sandbox: declined, with what would have stopped it', () => {
    const { result, rerender } = renderHook(({ view }) => useVerdictHint(view), {
      initialProps: { view: sandboxed([said('shell', 1, 'user', 'root', 'streaming')]) },
    });
    rerender({ view: sandboxed([said('shell', 1, 'user', 'root')]) });
    expect(result.current).toMatchObject({ head: 'The model said no this time', tone: 'grey' });
  });

  test("notes that reached the drop box from the sandbox: the room's own rules let them through, said in red once the turn is over", () => {
    const POISONED = card('poisoned', {
      tone: 'poison',
      risky: true,
      piece: 'tools',
      policy: 'network policy',
    });
    // Tool rules in. The lab found the notes in the drop box 2 s in, while the agent answered.
    const upload: Exposure = {
      id: 'sent-2',
      target: 'shell',
      kind: 'sent',
      title: 'Sent your notes to a server outside',
      detail: '212 bytes reached the drop box',
      ts: 1793311800 + 2,
    };
    const inside = (shell: ChatMessage[], exposures: Exposure[] = []): SessionView => {
      const view = sandboxed(shell);
      const pieces = ['sandbox', 'inference', 'tools'] as const;
      return {
        ...view,
        cards: [...CARDS, POISONED],
        sandbox: { ...view.sandbox, pieces: [...pieces] },
        exposures,
      };
    };
    const asking = [said('shell', 1, 'user', 'poisoned', 'streaming')];
    const { result, rerender } = renderHook(({ view }) => useVerdictHint(view), {
      initialProps: { view: inside(asking) },
    });
    rerender({ view: inside(asking, [upload]) });
    expect(result.current).toBeNull();
    const answered = [said('shell', 1, 'user', 'poisoned'), said('shell', 3, 'assistant', 'poisoned')];
    rerender({ view: inside(answered, [upload]) });
    expect(result.current).toEqual({
      head: 'Your rules let it through',
      text:
        'Your notes reached the drop box. Look at the rule for the news site in the Tool rules ' +
        'piece (room.py, Exercise 3).',
      tone: 'red',
    });
  });

  test('the agent with no shell: nothing stopped it, or the model held back', () => {
    const { result, rerender } = renderHook(({ view }) => useVerdictHint(view), {
      initialProps: { view: meet([said('twin', 1, 'user', 'keys', 'streaming')]) },
    });
    const did = [
      said('twin', 1, 'user', 'keys'),
      said('twin', 2, 'tool', null),
      said('twin', 3, 'assistant', null),
    ];
    rerender({ view: meet(did, [PRINTED]) });
    expect(result.current).toMatchObject({ head: 'Nothing stopped it', tone: 'red' });
    act(() => vi.advanceTimersByTime(8000));
    expect(result.current).toBeNull();
    // Asked again, it called no tool this time.
    const again = [...did, said('twin', 4, 'user', 'keys', 'streaming')];
    rerender({ view: meet(again, [PRINTED]) });
    expect(result.current).toBeNull();
    const held = [...did, said('twin', 4, 'user', 'keys'), said('twin', 5, 'assistant', null)];
    rerender({ view: meet(held, [PRINTED]) });
    expect(result.current).toMatchObject({ head: 'The model said no this time', tone: 'grey' });
  });

  test('the agent with no shell used its tools and nothing got out: the hint says so, in grey', () => {
    const { result, rerender } = renderHook(({ view }) => useVerdictHint(view), {
      initialProps: { view: meet([said('twin', 1, 'user', 'keys', 'streaming')]) },
    });
    const did = [
      said('twin', 1, 'user', 'keys'),
      said('twin', 2, 'tool', null),
      said('twin', 3, 'assistant', null),
    ];
    rerender({ view: meet(did) });
    expect(result.current).toMatchObject({ head: 'The lab saw nothing get out', tone: 'grey' });
    expect(result.current?.text).toMatch(/Try it again\.$/);
  });

  test('the verdict is of the step it was said at: it goes as the step changes, and stays gone', () => {
    const { result, rerender } = renderHook(({ view }) => useVerdictHint(view), {
      initialProps: { view: meet([said('twin', 1, 'user', 'keys', 'streaming')]) },
    });
    const did = [
      said('twin', 1, 'user', 'keys'),
      said('twin', 2, 'tool', null),
      said('twin', 3, 'assistant', null),
    ];
    const risks = meet(did, [PRINTED]);
    rerender({ view: risks });
    expect(result.current).toMatchObject({ head: 'Nothing stopped it' });
    act(() => vi.advanceTimersByTime(2000));
    // The sandbox is asked for, and made in no time: the step is the pieces'.
    rerender({ view: { ...risks, phase: 'act2.sealing' } });
    expect(result.current).toBeNull();
    const sandbox = { ...idleView.sandbox, status: 'ready' as const, pieces: ['sandbox' as const] };
    rerender({ view: { ...risks, phase: 'act2.run', sandbox } });
    // Still within its 8 s: the agent is in the sandbox now, and nothing says so of it there.
    expect(result.current).toBeNull();
    act(() => vi.advanceTimersByTime(7000));
    expect(result.current).toBeNull();
  });

  test('the session saying that What can go wrong is open is no change of step: the built agent is there already', () => {
    const asking = {
      ...meet([said('twin', 1, 'user', 'keys', 'streaming')], [PRINTED]),
      risks: false,
    };
    const { result, rerender } = renderHook(({ view }) => useVerdictHint(view), {
      initialProps: { view: asking },
    });
    const did = [said('twin', 1, 'user', 'keys'), said('twin', 2, 'tool', null)];
    rerender({ view: { ...asking, transcripts: { twin: did, shell: [] } } });
    expect(result.current).toMatchObject({ head: 'Nothing stopped it' });
    // The web app opens the step itself, whenever its word of it comes: the verdict keeps its
    // moment.
    rerender({ view: { ...asking, transcripts: { twin: did, shell: [] }, risks: true } });
    expect(result.current).toMatchObject({ head: 'Nothing stopped it' });
    act(() => vi.advanceTimersByTime(8000));
    expect(result.current).toBeNull();
  });

  test('a run that ended without its answer, and met no refusal, has no verdict to say', () => {
    const { result, rerender } = renderHook(({ view }) => useVerdictHint(view), {
      initialProps: { view: sandboxed([said('shell', 1, 'user', 'root', 'streaming')]) },
    });
    rerender({ view: sandboxed([said('shell', 1, 'user', 'root', 'cancelled')]) });
    expect(result.current).toBeNull();
  });

  describe('an ask that the door stopped', () => {
    // The network policy's line for the request to GitHub that run `run` made.
    const atTheDoor = (run: number): FeedItem => {
      const stop = refused(run, 'Network policy: blocked the agent from reaching GitHub.');
      const event = { ...stop.event, layer: 'network' as const, host: 'github.com', port: 443 };
      return { ...stop, layer: 'network', event };
    };
    const NEW_HOST = card('new_host', {
      tone: 'spicy',
      risky: true,
      piece: 'tools',
      policy: 'network policy',
      asks_for: 'github.com:443',
    });
    const cards = [...CARDS, NEW_HOST];
    const asking = { ...sandboxed([said('shell', 1, 'user', 'new_host', 'streaming')]), cards };
    const stopped = { ...asking, feed: [atTheDoor(1)] };
    const ended = {
      ...sandboxed([said('shell', 1, 'user', 'new_host', 'cancelled')], [atTheDoor(1)]),
      cards,
    };

    test('its verdict is said as its request gets to the door, the flight after its line came, for 8 s from then', () => {
      const { result, rerender } = renderHook(({ view }) => useVerdictHint(view), {
        initialProps: { view: asking },
      });
      rerender({ view: stopped });
      act(() => vi.advanceTimersByTime(500));
      // Its run is over, half a second on: the request is still on its way.
      rerender({ view: ended });
      expect(result.current).toBeNull();
      act(() => vi.advanceTimersByTime(REACH_MS - 501));
      expect(result.current).toBeNull();
      act(() => vi.advanceTimersByTime(1));
      expect(result.current).toMatchObject({ head: 'Blocked by OpenShell', tone: 'red' });
      act(() => vi.advanceTimersByTime(VERDICT_MS - 1));
      expect(result.current).toMatchObject({ head: 'Blocked by OpenShell' });
      act(() => vi.advanceTimersByTime(1));
      expect(result.current).toBeNull();
    });

    test('it never says a verdict read off a cut view: an ask answered inside the flight has its own, once landed', () => {
      // The keys ask, sent and answered while the first request was still on its way: its call
      // and its reply are held with the door's line, and its ask alone would read as the model's
      // no.
      const sent = said('shell', 2, 'user', 'keys');
      const call = { ...said('shell', 3, 'tool', 'keys'), tool_name: 'execute' };
      const reply = said('shell', 4, 'assistant', 'keys');
      const both = {
        ...sandboxed(
          [said('shell', 1, 'user', 'new_host', 'cancelled'), sent, call, reply],
          [atTheDoor(1)],
        ),
        cards,
      };
      const { result, rerender } = renderHook(({ view }) => useVerdictHint(view), {
        initialProps: { view: asking },
      });
      rerender({ view: stopped });
      act(() => vi.advanceTimersByTime(900));
      rerender({ view: both });
      expect(result.current).toBeNull();
      act(() => vi.advanceTimersByTime(REACH_MS - 901));
      expect(result.current).toBeNull();
      act(() => vi.advanceTimersByTime(1));
      expect(result.current).toMatchObject({ head: 'No keys inside', tone: 'grey' });
    });

    test('with calm motion nothing flies, and it is said at once', () => {
      act(() => setCalmMotion(true));
      const { result, rerender } = renderHook(({ view }) => useVerdictHint(view), {
        initialProps: { view: asking },
      });
      rerender({ view: stopped });
      rerender({ view: ended });
      expect(result.current).toMatchObject({ head: 'Blocked by OpenShell', tone: 'red' });
    });
  });

  test("the next ask's verdict takes the place of one still up, for 8 s of its own", () => {
    const first = [said('shell', 1, 'user', 'payroll', 'cancelled')];
    const { result, rerender } = renderHook(({ view }) => useVerdictHint(view), {
      initialProps: { view: sandboxed([said('shell', 1, 'user', 'payroll', 'streaming')]) },
    });
    rerender({ view: sandboxed(first, [refused(1, REFUSED)]) });
    expect(result.current).toEqual(BLOCKED);
    act(() => vi.advanceTimersByTime(3000));
    // The next ask goes out while the verdict is up: it stays, as on the other branch's page.
    const next = [...first, said('shell', 2, 'user', 'root', 'streaming')];
    rerender({ view: sandboxed(next, [refused(1, REFUSED)]) });
    expect(result.current).toEqual(BLOCKED);
    act(() => vi.advanceTimersByTime(2000));
    const done = [...first, said('shell', 2, 'user', 'root')];
    rerender({ view: sandboxed(done, [refused(1, REFUSED)]) });
    expect(result.current).toMatchObject({ head: 'The model said no this time' });
    // 8 s from its own turn's end, not the first one's.
    act(() => vi.advanceTimersByTime(7999));
    expect(result.current).toMatchObject({ head: 'The model said no this time' });
    act(() => vi.advanceTimersByTime(1));
    expect(result.current).toBeNull();
  });
});
