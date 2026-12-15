import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { api, forgetApiCalls } from '../api/client';
import { useSessionStream } from '../api/stream';
import type { SessionView } from '../api/types';
import { FakeEventSource, stream } from '../test/fakeEventSource';
import { idleView } from '../test/fixtures';
import { forgetTechEvents, onTechEvents, techEvents } from './eventLog';

const NEXT: SessionView = { ...idleView, id: 'a1b2c3d4e5f60718293a4b5c6d7e8f90' };
const PHASE = { phase: 'act1.tools', from: 'idle', cards: [], artifacts: {} };
const NOTICE = { text: 'Sealed in 31.0 s, over the 30 s budget', level: 'warn' };

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  forgetApiCalls();
  forgetTechEvents();
  FakeEventSource.instances = [];
  vi.stubGlobal('EventSource', FakeEventSource);
  fetchMock.mockReset();
  fetchMock.mockImplementation(async () => new Response('{"phase":"reset"}', { status: 200 }));
  vi.stubGlobal('fetch', fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

// The page's stream, with no technical dock anywhere: the log keeps the events all the same.
function page(): void {
  renderHook(() => useSessionStream());
}

function send(type: string, data: unknown, id = '1'): void {
  act(() => stream().send(type, data, id));
}

const kinds = () => techEvents().map((event) => event.type);

describe('the event log', () => {
  test("keeps the backend's events from the session's snapshot on, with no dock in sight", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-29T12:00:00Z'));
    page();
    send('snapshot', idleView);
    vi.setSystemTime(new Date('2026-10-29T12:00:01Z'));
    send('phase', PHASE);
    send('notice', NOTICE);

    expect(techEvents()).toEqual([
      { type: 'snapshot', data: idleView, at: 1793275200000 },
      { type: 'phase', data: PHASE, at: 1793275201000 },
      { type: 'notice', data: NOTICE, at: 1793275201000 },
    ]);
  });

  test('keeps each kind of event the strip has a line for, and no other', () => {
    page();
    send('snapshot', idleView);
    const drawn = ['phase', 'selection', 'twin', 'sandbox', 'feed', 'run', 'routing', 'export'];
    for (const type of [...drawn, 'notice']) send(type, {});
    // A reply as it streams, a card at the door, a decision, what the agent let out, the step
    // opened and the presenter's switch: the view's, and none of the strip's.
    for (const type of ['chat', 'pending', 'decision', 'exposure', 'risks', 'free_text']) {
      send(type, { message: { id: 'm1', target: 'shell' }, cards: [], risks: true });
    }

    expect(kinds()).toEqual(['snapshot', ...drawn, 'notice']);
  });

  test("an event before the first snapshot is no session's, and is not kept", () => {
    page();
    send('phase', PHASE);
    send('notice', NOTICE);
    expect(techEvents()).toEqual([]);
    send('snapshot', idleView);
    expect(kinds()).toEqual(['snapshot']);
  });

  test("keeps 2,000 events: the session's snapshot, and the newest after it", () => {
    page();
    send('snapshot', idleView);
    act(() => {
      for (let i = 1; i <= 2100; i += 1) {
        stream().send('notice', { text: `line ${i}`, level: 'info' }, String(i));
      }
    });

    const kept = techEvents();
    expect(kept).toHaveLength(2000);
    // The snapshot the session's lines begin from stays, whatever goes after it.
    expect(kept[0]).toMatchObject({ type: 'snapshot', data: idleView });
    expect(kept[1].data).toEqual({ text: 'line 102', level: 'info' });
    expect(kept[1999].data).toEqual({ text: 'line 2100', level: 'info' });
  });

  test("another session's snapshot clears it, and the same session's is one more event", () => {
    page();
    send('snapshot', idleView);
    send('phase', PHASE);
    // The stream came back and the view was rebuilt: the same session.
    send('snapshot', { ...idleView, phase: 'act1.tools' });
    expect(kinds()).toEqual(['snapshot', 'phase', 'snapshot']);

    // A reset: the next visitor's session.
    send('snapshot', NEXT);
    expect(techEvents()).toEqual([{ type: 'snapshot', data: NEXT, at: expect.any(Number) }]);
    send('phase', PHASE);
    expect(kinds()).toEqual(['snapshot', 'phase']);
  });

  test('a reset clears it as the backend begins it, and nothing is kept until the next snapshot', () => {
    page();
    send('snapshot', idleView);
    send('phase', PHASE);

    // The page's own reset, or anyone's: the backend says so before it does anything else.
    send('phase', { phase: 'reset', from: 'act1.tools' });
    expect(techEvents()).toEqual([]);
    // The old session's last events, as its sandbox is torn down.
    send('sandbox', { status: 'deleting', name: 'sb-e35a31a1' });
    send('notice', NOTICE);
    expect(techEvents()).toEqual([]);

    send('snapshot', NEXT);
    send('phase', PHASE);
    expect(kinds()).toEqual(['snapshot', 'phase']);
  });

  test("the answer to the page's own reset takes nothing of the next session's", async () => {
    // The web app answers a reset once it is over, after the next session's snapshot has gone
    // out: what the page lets go of then is its calls, and not the session that has just come.
    page();
    send('snapshot', idleView);
    send('phase', { phase: 'reset', from: 'idle' });
    send('snapshot', NEXT);

    await act(async () => {
      await api.reset();
    });
    expect(techEvents()).toEqual([{ type: 'snapshot', data: NEXT, at: expect.any(Number) }]);
    send('phase', PHASE);
    expect(kinds()).toEqual(['snapshot', 'phase']);
  });

  test("a call of the page's that is no reset leaves it as it is", async () => {
    page();
    send('snapshot', idleView);
    await act(async () => {
      await api.start();
      await api.pickModels(['nemotron_local']);
    });
    expect(kinds()).toEqual(['snapshot']);
  });

  test('those who listen hear of each change, and a list once given never changes', () => {
    const heard = vi.fn();
    const stop = onTechEvents(heard);
    page();
    send('snapshot', idleView);
    const first = techEvents();
    expect(techEvents()).toBe(first);
    expect(heard).toHaveBeenCalledTimes(1);

    send('chat', { message: { id: 'm1', target: 'shell' } });
    expect(techEvents()).toBe(first);
    expect(heard).toHaveBeenCalledTimes(1);

    send('phase', PHASE);
    expect(techEvents()).not.toBe(first);
    expect(first).toHaveLength(1);
    expect(heard).toHaveBeenCalledTimes(2);

    forgetTechEvents();
    expect(heard).toHaveBeenCalledTimes(3);
    stop();
    send('snapshot', idleView);
    expect(heard).toHaveBeenCalledTimes(3);
  });
});
