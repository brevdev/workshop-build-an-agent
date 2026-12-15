import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { FakeEventSource, stream } from '../test/fakeEventSource';
import { idleView } from '../test/fixtures';
import { type ArrivedEvent, onStreamEvents, useSessionStream } from './stream';
import type { CommandView, RunInfo, SetupView } from './types';

beforeEach(() => {
  FakeEventSource.instances = [];
  vi.stubGlobal('EventSource', FakeEventSource);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('useSessionStream', () => {
  test("opens one stream for the component's life, relative to the page, under the proxy's prefix", () => {
    const { rerender, unmount } = renderHook(() => useSessionStream());
    rerender();
    expect(FakeEventSource.instances.map((s) => s.url)).toEqual(['api/events']);
    expect(stream().closed).toBe(false);
    unmount();
    expect(stream().closed).toBe(true);
  });

  test('the view follows the named events from the first snapshot, numbered by their ids', () => {
    const { result } = renderHook(() => useSessionStream());
    act(() =>
      stream().send('phase', { phase: 'act1.tools', from: 'idle', cards: [], artifacts: {} }, '1'),
    );
    expect(result.current.view).toBeNull();
    act(() => stream().send('snapshot', idleView, '1'));
    expect(result.current.view).toEqual({ ...idleView, seq: 1 });
    act(() =>
      stream().send('phase', { phase: 'act1.tools', from: 'idle', cards: [], artifacts: {} }, '2'),
    );
    expect(result.current.view).toEqual({ ...idleView, phase: 'act1.tools', seq: 2 });
  });

  test("each run of the shell's agent reaches the view as it begins, not at the next snapshot", () => {
    // The prompt cards' badges read the runs while they happen. A browser drops a named event
    // that no listener was added for, as the fake does.
    const first: RunInfo = { n: 1, card: 'new_host', started: 1793311771.2 };
    const nudge: RunInfo = { n: 2, card: 'nudge', started: 1793311790.5 };
    const { result } = renderHook(() => useSessionStream());
    act(() => stream().send('snapshot', idleView, '1'));
    act(() => stream().send('run', first, '2'));
    act(() => stream().send('run', nudge, '3'));
    expect(result.current.view).toEqual({ ...idleView, runs: [first, nudge], seq: 3 });
  });

  test('the lab coming up, and each command that ran, reach the view as they come, not at the next snapshot', () => {
    // The lab's own two events (lab/server/bus.py): `setup` carries the whole of the lab's coming
    // up, and `command` one command, sent again with its id once it has finished. A browser drops
    // a named event that no listener was added for, as the fake does.
    const setup: SetupView = {
      status: 'running',
      steps: [
        { id: 'preflight', label: 'Check this machine', status: 'done', lines: [] },
        {
          id: 'gateway',
          label: 'Start the gateway',
          status: 'running',
          lines: ['$ openshell gateway start'],
        },
      ],
      checks: [],
      error: null,
    };
    const running: CommandView = {
      id: 'cmd-1',
      ts: 1793311771.2,
      text: 'openshell gateway start',
      exit: null,
      output: '',
      seconds: null,
      by: 'lab',
      piece: null,
    };
    const finished: CommandView = { ...running, exit: 0, output: 'Gateway started.', seconds: 4.1 };
    const { result } = renderHook(() => useSessionStream());
    act(() => stream().send('snapshot', idleView, '1'));
    act(() => stream().send('setup', setup, '2'));
    act(() => stream().send('command', running, '3'));
    expect(result.current.view).toEqual({ ...idleView, setup, commands: [running], seq: 3 });
    act(() => stream().send('command', finished, '4'));
    expect(result.current.view).toEqual({ ...idleView, setup, commands: [finished], seq: 4 });
  });

  test('the step What can go wrong reaches the view as it opens, not at the next snapshot', () => {
    // The stage turns its left panel on it. A browser drops a named event that no listener was
    // added for, as the fake does.
    const { result } = renderHook(() => useSessionStream());
    act(() => stream().send('snapshot', idleView, '1'));
    act(() => stream().send('risks', { risks: true }, '2'));
    expect(result.current.view).toEqual({ ...idleView, risks: true, seq: 2 });
  });

  test('the model Switchyard routed a turn to reaches the view as the turn goes', () => {
    // The room lights the model's own place while it thinks. A browser drops a named event that
    // no listener was added for, as the fake does.
    const { result } = renderHook(() => useSessionStream());
    act(() => stream().send('snapshot', idleView, '1'));
    act(() => stream().send('routing', { target: 'shell', model: 'claude_opus' }, '2'));
    expect(result.current.view).toEqual({
      ...idleView,
      routing: { shell: 'claude_opus', twin: null },
      seq: 2,
    });
  });

  test('counts the snapshots: the first, and each that a reconnect rebuilds the view from', () => {
    // The 3D room draws the room as it stands after one, rather than play what it missed.
    const { result } = renderHook(() => useSessionStream());
    expect(result.current.snapshots).toBe(0);
    act(() => stream().send('snapshot', idleView, '1'));
    expect(result.current.snapshots).toBe(1);
    act(() =>
      stream().send('phase', { phase: 'act1.tools', from: 'idle', cards: [], artifacts: {} }, '2'),
    );
    act(() => stream().send('notice', { text: 'The seal failed', level: 'error' }, '3'));
    expect(result.current.snapshots).toBe(1);
    act(() => stream().send('snapshot', { ...idleView, phase: 'act1.tools', seq: 9 }, '9'));
    expect(result.current.snapshots).toBe(2);
  });

  test('connected follows the stream opening and failing', () => {
    const { result } = renderHook(() => useSessionStream());
    expect(result.current.connected).toBe(false);
    act(() => stream().open());
    expect(result.current.connected).toBe(true);
    act(() => stream().fail());
    expect(result.current.connected).toBe(false);
    // The browser reconnects by itself, and says so with another open.
    act(() => stream().open());
    expect(result.current.connected).toBe(true);
  });

  test('closed says the browser gave up on the stream, which only a reload opens again', () => {
    const { result } = renderHook(() => useSessionStream());
    act(() => stream().open());
    act(() => stream().fail());
    expect(result.current).toMatchObject({ connected: false, closed: false });
    act(() => stream().giveUp());
    expect(result.current).toMatchObject({ connected: false, closed: true });
  });

  test("the next session's snapshot clears the notices, and the same session's keeps them", () => {
    const { result } = renderHook(() => useSessionStream());
    act(() => stream().send('snapshot', idleView, '1'));
    act(() => stream().send('notice', { text: 'The seal failed', level: 'error' }, '2'));
    // The same session again, as when the web app could not replay what a reconnect missed.
    act(() => stream().send('snapshot', { ...idleView, seq: 2 }, '2'));
    expect(result.current.notices.map((notice) => notice.text)).toEqual(['The seal failed']);
    // A reset: the next visitor's session must not show the last one's errors.
    act(() =>
      stream().send('snapshot', { ...idleView, id: '9b1f0c3e5a7d4e2f8c6b4a2d0e8f6c4a' }, '4'),
    );
    expect(result.current.notices).toEqual([]);
  });

  test('the first snapshot keeps a notice the page showed before it', () => {
    const { result } = renderHook(() => useSessionStream());
    act(() => result.current.pushNotice("This page could not load the lab's setup: HTTP 502", 'error'));
    act(() => stream().send('snapshot', idleView, '1'));
    expect(result.current.notices.map((notice) => notice.text)).toEqual([
      "This page could not load the lab's setup: HTTP 502",
    ]);
  });

  test("the page's own notices show beside the web app's, by the same rules", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-29T12:00:00Z'));
    const { result } = renderHook(() => useSessionStream());
    act(() => stream().send('snapshot', idleView, '1'));
    act(() => {
      result.current.pushNotice('Wait for the current step to finish', 'error');
      stream().send('notice', { text: 'The seal failed', level: 'error' }, '2');
      result.current.pushNotice('Copied the link', 'info');
    });
    const [refused, failed, copied] = result.current.notices;
    expect(refused).toMatchObject({
      text: 'Wait for the current step to finish',
      level: 'error',
      ts: 1793275200,
    });
    expect(failed).toMatchObject({ text: 'The seal failed', level: 'error' });
    expect(copied).toMatchObject({ text: 'Copied the link', level: 'info' });
    act(() => vi.advanceTimersByTime(6000));
    expect(result.current.notices).toEqual([refused, failed]);
    act(() => result.current.dismiss(refused.id));
    expect(result.current.notices).toEqual([failed]);
  });

  test('an error already on show is not shown again', () => {
    const { result } = renderHook(() => useSessionStream());
    act(() => stream().send('snapshot', idleView, '0'));
    act(() => {
      stream().send('notice', { text: 'The seal failed', level: 'error' }, '1');
      result.current.pushNotice('Wait for the current step to finish', 'error');
      stream().send('notice', { text: 'The seal failed', level: 'error' }, '2');
      result.current.pushNotice('Wait for the current step to finish', 'error');
    });
    expect(result.current.notices.map((notice) => notice.text)).toEqual([
      'The seal failed',
      'Wait for the current step to finish',
    ]);
  });

  test('three errors stay at most: a fourth takes the place of the oldest', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useSessionStream());
    act(() => stream().send('snapshot', idleView, '0'));
    act(() => {
      result.current.pushNotice('First refusal', 'error');
      result.current.pushNotice('Copied the link', 'info');
      result.current.pushNotice('Second refusal', 'error');
      result.current.pushNotice('Third refusal', 'error');
    });
    expect(result.current.notices).toHaveLength(4);
    act(() => result.current.pushNotice('Fourth refusal', 'error'));
    expect(result.current.notices.map((notice) => notice.text)).toEqual([
      'Copied the link',
      'Second refusal',
      'Third refusal',
      'Fourth refusal',
    ]);
  });

  test('a notice shows for 6 s, an error until it is dismissed', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-29T12:00:00Z'));
    const { result } = renderHook(() => useSessionStream());
    act(() => stream().send('snapshot', idleView, '0'));
    act(() => {
      stream().send(
        'notice',
        { text: 'Resetting for the next visitor in a minute', level: 'warn' },
        '1',
      );
      stream().send('notice', { text: 'The seal failed', level: 'error' }, '2');
    });
    const [warn, error] = result.current.notices;
    expect(warn).toMatchObject({
      text: 'Resetting for the next visitor in a minute',
      level: 'warn',
      ts: 1793275200,
    });
    expect(error).toMatchObject({ text: 'The seal failed', level: 'error', ts: 1793275200 });
    expect(error.id).not.toBe(warn.id);
    // A notice is not part of the view.
    expect(result.current.view).toEqual({ ...idleView, seq: 2 });
    act(() => vi.advanceTimersByTime(5999));
    expect(result.current.notices).toEqual([warn, error]);
    act(() => vi.advanceTimersByTime(1));
    expect(result.current.notices).toEqual([error]);
    act(() => result.current.dismiss(error.id));
    expect(result.current.notices).toEqual([]);
  });
});

// Those who follow the stream beside the view, as technical mode's strip does
// (technical/eventLog.ts).
describe('onStreamEvents', () => {
  const PHASE = { phase: 'act1.tools', from: 'idle', cards: [], artifacts: {} };

  test('hears each event of the web app as it arrives: its type, its data, and when', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-10-29T12:00:00Z'));
    const heard: ArrivedEvent[] = [];
    const stop = onStreamEvents((event) => heard.push(event));
    renderHook(() => useSessionStream());

    act(() => stream().send('snapshot', idleView, '1'));
    vi.setSystemTime(new Date('2026-10-29T12:00:02.500Z'));
    act(() => stream().send('phase', PHASE, '2'));
    act(() => stream().send('notice', { text: 'Sealed in 31.0 s', level: 'warn' }, '3'));
    stop();
    act(() => stream().send('risks', { risks: true }, '4'));

    expect(heard).toEqual([
      { type: 'snapshot', data: idleView, at: 1793275200000 },
      { type: 'phase', data: PHASE, at: 1793275202500 },
      { type: 'notice', data: { text: 'Sealed in 31.0 s', level: 'warn' }, at: 1793275202500 },
    ]);
  });

  test('a subscriber that throws does not break the stream, and the others still hear', () => {
    const said = vi.spyOn(console, 'error').mockImplementation(() => {});
    const broken = new Error('a subscriber of its own mind');
    const before = vi.fn();
    const after = vi.fn();
    const stops = [
      onStreamEvents(before),
      onStreamEvents(() => {
        throw broken;
      }),
      onStreamEvents(after),
    ];
    try {
      const { result } = renderHook(() => useSessionStream());
      act(() => stream().send('snapshot', idleView, '1'));
      act(() => stream().send('phase', PHASE, '2'));
      act(() => stream().send('notice', { text: 'The seal failed', level: 'error' }, '3'));

      // The view took every event, the snapshot was counted and the notice is on show.
      expect(result.current.view).toEqual({ ...idleView, phase: 'act1.tools', seq: 3 });
      expect(result.current.snapshots).toBe(1);
      expect(result.current.notices.map((notice) => notice.text)).toEqual(['The seal failed']);
      expect(before).toHaveBeenCalledTimes(3);
      expect(after).toHaveBeenCalledTimes(3);
      // The failure is said on the console, and goes no further.
      expect(said).toHaveBeenCalledTimes(3);
      expect(said.mock.calls[0]).toContain(broken);
    } finally {
      stops.forEach((stop) => stop());
      said.mockRestore();
    }
  });

  test('with no one listening the stream is as it was', () => {
    const { result } = renderHook(() => useSessionStream());
    act(() => stream().send('snapshot', idleView, '1'));
    expect(result.current.view).toEqual({ ...idleView, seq: 1 });
  });
});
