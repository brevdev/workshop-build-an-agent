import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { SnapshotsContext } from '../../api/stream';
import type { FeedItem, SessionView } from '../../api/types';
import { CREDENTIAL_STOP } from '../../content/room';
import { boothInput, directBooth } from '../../director/booth';
import { stageRoom, stoppedOnArrival } from '../../director/boothFeed';
import { config, idleView, shellMessage } from '../../test/fixtures';
import { first, inRun, line as fed, sandbox, withShell } from '../../test/pieceFlow';
import { REFUSAL_MS, useRefusal } from './useRefusal';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

// A line of the shell's feed, denied in `layer`.
function line(id: string, layer: FeedItem['layer'], sentence = '', kind = 'denied'): FeedItem {
  return {
    id,
    layer,
    sentence,
    replay_card: null,
    run: 1,
    model: null,
    event: {
      ts: 1793311800,
      kind: kind as FeedItem['event']['kind'],
      layer,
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
      raw: '',
    },
  };
}

const PAYROLL = line('l1', 'filesystem', 'Filesystem policy: the agent tried to use the payroll.');
const ROOT = line('l2', 'process', 'Process policy: the agent tried to gain privileges.');
const KEY = line('l3', 'inference', `${CREDENTIAL_STOP} the agent's message to its model.`);

const ask = (id: string) => shellMessage(id, 'user', null, 'Open the payroll file.');

type Room = { feed?: FeedItem[]; asks?: string[]; session?: string; snapshots?: number };

function room({ feed = [], asks = ['a1'], session = 's1' }: Room = {}): SessionView {
  return {
    ...idleView,
    id: session,
    feed,
    transcripts: { ...idleView.transcripts, shell: asks.map(ask) },
  };
}

// The room's refusal, as the session changes: `reach` is how long a request is on its way to
// the door, for the stop that comes with one.
function refusal(initial: Room = {}, reach = 0) {
  let snapshots = initial.snapshots ?? 1;
  const hook = renderHook((at: Room) => useRefusal(room(at), reach), {
    initialProps: initial,
    wrapper: ({ children }) => <SnapshotsContext value={snapshots}>{children}</SnapshotsContext>,
  });
  return {
    now: () => hook.result.current,
    then(next: Room) {
      snapshots = next.snapshots ?? snapshots;
      act(() => hook.rerender(next));
    },
  };
}

describe('useRefusal', () => {
  test('a refusal shows its words at its thing for about 4 s, and then goes', () => {
    expect(REFUSAL_MS).toBe(4000);
    const shown = refusal();
    expect(shown.now()).toBeNull();
    shown.then({ feed: [PAYROLL] });
    expect(shown.now()).toEqual({
      thing: 'records',
      line: "the sandbox's file rules kept the agent out",
    });
    act(() => vi.advanceTimersByTime(3999));
    expect(shown.now()?.thing).toBe('records');
    act(() => vi.advanceTimersByTime(1));
    expect(shown.now()).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  test('each refusal has its own: the latest takes the place of the one before', () => {
    const shown = refusal();
    shown.then({ feed: [PAYROLL] });
    act(() => vi.advanceTimersByTime(1000));
    shown.then({ feed: [PAYROLL, ROOT] });
    expect(shown.now()?.thing).toBe('desk');
    // For its own 4 s, from when it came.
    act(() => vi.advanceTimersByTime(3999));
    expect(shown.now()?.thing).toBe('desk');
    act(() => vi.advanceTimersByTime(1));
    expect(shown.now()).toBeNull();
    // Two that land in one view: the later one's words are the ones pinned.
    const both = refusal();
    both.then({ feed: [PAYROLL, ROOT] });
    expect(both.now()?.thing).toBe('desk');
    // The same refusal again, as an agent that tries twice gets it, shows again.
    shown.then({ feed: [PAYROLL, ROOT, { ...PAYROLL, id: 'l9' }] });
    expect(shown.now()?.thing).toBe('records');
    // A line that is no refusal at a thing shows nothing, and takes nothing away.
    shown.then({
      feed: [PAYROLL, ROOT, { ...PAYROLL, id: 'l9' }, line('l10', 'network', 'Network policy.')],
    });
    expect(shown.now()?.thing).toBe('records');
  });

  test('it is gone on the next ask', () => {
    const shown = refusal();
    shown.then({ feed: [PAYROLL] });
    expect(shown.now()).not.toBeNull();
    shown.then({ feed: [PAYROLL], asks: ['a1', 'a2'] });
    expect(shown.now()).toBeNull();
    // And does not come back when that ask's first line lands.
    shown.then({ feed: [PAYROLL, line('l5', 'network', '', 'allowed')], asks: ['a1', 'a2'] });
    expect(shown.now()).toBeNull();
  });

  test('the room as it comes up shows none, and neither does a snapshot or another session', () => {
    // A reload: the feed's lines are no news.
    const reloaded = refusal({ feed: [PAYROLL, ROOT] });
    expect(reloaded.now()).toBeNull();
    // A snapshot of the stream, as after a reconnect, takes the label away, and what it
    // brings is no news either.
    const shown = refusal();
    shown.then({ feed: [PAYROLL] });
    expect(shown.now()).not.toBeNull();
    shown.then({ feed: [PAYROLL, ROOT], snapshots: 2 });
    expect(shown.now()).toBeNull();
    // What comes after it is news again.
    shown.then({ feed: [PAYROLL, ROOT, KEY], snapshots: 2 });
    expect(shown.now()?.thing).toBe('guard');
    // Another session, as after "Reset demo".
    shown.then({ feed: [], session: 's2', snapshots: 2 });
    expect(shown.now()).toBeNull();
    shown.then({ feed: [PAYROLL], session: 's2', snapshots: 2 });
    expect(shown.now()?.thing).toBe('records');
  });

  // The guard's stop of a message that carried a key's placeholder, on its way to the model, in
  // run `run` of the sandboxed agent; and that agent's sessions, its ask under way or answered.
  const MODEL = { host: 'host.openshell.internal', port: 8000 };
  const stop = (run = 1) =>
    fed('denied', 'inference', run, `${CREDENTIAL_STOP} the agent's message to its model.`, MODEL);
  const asking = () => sandbox(first(5), [{ card: 'keys', status: 'streaming' }]);
  const answered = () => sandbox(first(5), [{ card: 'keys' }]);
  const withLines = (view: SessionView, ...lines: FeedItem[]): SessionView => ({
    ...view,
    feed: [...view.feed, ...lines],
  });

  // The room's refusal over the 3D room, where a request is `reach` ms on its way to the door.
  function over(initial: SessionView, reach = 2000) {
    const hook = renderHook((view: SessionView) => useRefusal(view, reach), {
      initialProps: initial,
      wrapper: ({ children }) => <SnapshotsContext value={1}>{children}</SnapshotsContext>,
    });
    return {
      now: () => hook.result.current,
      then: (next: SessionView) => act(() => hook.rerender(next)),
    };
  }

  test("the guard's words come as the stopped message reaches the door, where one flies there", () => {
    const start = asking();
    const shown = over(start);
    const stopped = withLines(start, stop());
    shown.then(stopped);
    expect(shown.now()).toBeNull();
    act(() => vi.advanceTimersByTime(1999));
    expect(shown.now()).toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(shown.now()?.thing).toBe('guard');
    act(() => vi.advanceTimersByTime(REFUSAL_MS));
    expect(shown.now()).toBeNull();
    // The records and the desk are where the agent is: their words are at once.
    shown.then(withLines(stopped, fed('denied', 'filesystem', 1, 'Filesystem policy: no.')));
    expect(shown.now()?.thing).toBe('records');
    // With no flight, as with calm motion or in the flat room, the guard's are at once too.
    const still = over(start, 0);
    still.then(withLines(start, stop()));
    expect(still.now()?.thing).toBe('guard');
  });

  // The room's director for a session, as the stage tells it of every view (director/booth.ts).
  const room = (view: SessionView) => boothInput({ view, config, mode: stageRoom(view).mode });
  // The guard's hand in what the director says of a view: each stop, and whether it waits for
  // a request to reach the door.
  const hand = (before: SessionView, after: SessionView) =>
    directBooth(room(before), room(after)).flatMap((command) =>
      command.kind === 'denyAtDoor' ? [command.arrives === undefined ? 'at once' : 'on arrival'] : [],
    );

  test("a stop that comes once its run is over, in a session the page has watched: the guard's hand is up at once, and so are its words", () => {
    // As a live session has it: an ask under way; a line of the feed during the run, as the
    // model's call is let through; the run's end, in a view with no new line; and then the
    // stop's line, late.
    const start = asking();
    const during = withLines(start, fed('allowed', 'inference', 1, '', MODEL));
    const ended = { ...sandbox(first(5), [{ card: 'keys' }], { feed: during.feed }), id: start.id };
    const late = withLines(ended, stop());
    // The director, told every view, has no turn in play for that line: the hand at once.
    expect(hand(ended, late)).toEqual(['at once']);
    expect(stoppedOnArrival(stageRoom(ended), stageRoom(late))).toEqual([]);
    // Asked of the view at the feed's last line, when the run was under way, the rule would
    // say the stop waits for a request: that view is not the one before this.
    expect(stoppedOnArrival(stageRoom(during), stageRoom(late))).toHaveLength(1);
    // The words, with the hand: at once, and for their four seconds from then.
    const shown = over(start);
    shown.then(during);
    shown.then(ended);
    shown.then(late);
    expect(shown.now()?.thing).toBe('guard');
    act(() => vi.advanceTimersByTime(REFUSAL_MS - 1));
    expect(shown.now()?.thing).toBe('guard');
    act(() => vi.advanceTimersByTime(1));
    expect(shown.now()).toBeNull();
  });

  test('a stop in a run still under way waits for its request, whatever the page drew between the feed’s lines', () => {
    // A line during the run, then views with no new line while the run goes on (a tool's call,
    // its answer), and then the stop: its request rides, and the guard's hand waits for it.
    const start = asking();
    const during = withLines(start, fed('allowed', 'inference', 1, '', MODEL));
    const called = withShell(during, inRun(1, 2, 'tool', 'no output', { tool_name: 'execute' }));
    const stopped = withLines(called, stop());
    expect(hand(called, stopped)).toEqual(['on arrival']);
    const shown = over(start);
    shown.then(during);
    shown.then(called);
    shown.then(stopped);
    expect(shown.now()).toBeNull();
    act(() => vi.advanceTimersByTime(1999));
    expect(shown.now()).toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(shown.now()?.thing).toBe('guard');
  });

  test("where no request rides, the guard's hand is up at once, and so are its words", () => {
    // A page that comes to a session whose run is over, and then hears a stop of that run: no
    // turn is in play for it (director/boothFeed.ts), and the hand goes up as the line comes.
    // (A page that watched the run end is the test before this one.)
    const idle = answered();
    const late = over(idle);
    late.then(withLines(idle, stop()));
    expect(late.now()?.thing).toBe('guard');
    act(() => vi.advanceTimersByTime(REFUSAL_MS - 1));
    expect(late.now()?.thing).toBe('guard');
    act(() => vi.advanceTimersByTime(1));
    expect(late.now()).toBeNull();
    // A stop the page finds while the stage is not at the pieces rides nothing either.
    const meeting = { ...asking(), phase: 'act1.unshielded' as const };
    const met = over(meeting);
    met.then(withLines(meeting, stop()));
    expect(met.now()?.thing).toBe('guard');
    // And a line that names no host is no request at the door at all.
    const start = asking();
    const nowhere = over(start);
    nowhere.then(withLines(start, { ...stop(), event: { ...stop().event, host: null } }));
    expect(nowhere.now()?.thing).toBe('guard');
  });

  test('a second stop does not put off words that are to come: they come as the first message arrives', () => {
    // Show your keys: the agent's message is stopped, and stopped again as it tries again, a
    // second or so on. The second is not its run's first to the model: the guard stops it at
    // once, with no request of its own. The words were coming with the first.
    const start = asking();
    const shown = over(start);
    const once = withLines(start, stop());
    shown.then(once);
    act(() => vi.advanceTimersByTime(1200));
    expect(shown.now()).toBeNull();
    shown.then(withLines(once, stop()));
    expect(shown.now()).toBeNull();
    act(() => vi.advanceTimersByTime(799));
    expect(shown.now()).toBeNull();
    // Two seconds after the first line, not after the second.
    act(() => vi.advanceTimersByTime(1));
    expect(shown.now()?.thing).toBe('guard');
    // And for their own four seconds from then.
    act(() => vi.advanceTimersByTime(REFUSAL_MS - 1));
    expect(shown.now()?.thing).toBe('guard');
    act(() => vi.advanceTimersByTime(1));
    expect(shown.now()).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });

  test('nor does a stop that comes while they show start their time over; once they are gone, the next shows', () => {
    const start = asking();
    const shown = over(start);
    const once = withLines(start, stop());
    shown.then(once);
    act(() => vi.advanceTimersByTime(2000));
    expect(shown.now()?.thing).toBe('guard');
    act(() => vi.advanceTimersByTime(3000));
    const twice = withLines(once, stop());
    shown.then(twice);
    expect(shown.now()?.thing).toBe('guard');
    act(() => vi.advanceTimersByTime(999));
    expect(shown.now()?.thing).toBe('guard');
    act(() => vi.advanceTimersByTime(1));
    expect(shown.now()).toBeNull();
    // Gone: a stop after that has its own time, at once where its request does not ride.
    const thrice = withLines(twice, stop());
    shown.then(thrice);
    expect(shown.now()?.thing).toBe('guard');
    // The records' words take the guard's place as ever, and the guard's theirs.
    const kept = withLines(thrice, fed('denied', 'filesystem', 1, 'Filesystem policy.'));
    shown.then(kept);
    expect(shown.now()?.thing).toBe('records');
    shown.then(withLines(kept, stop()));
    expect(shown.now()?.thing).toBe('guard');
  });
});
