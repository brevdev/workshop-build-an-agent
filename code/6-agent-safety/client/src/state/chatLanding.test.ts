import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { FeedItem, SessionView } from '../api/types';
import { REACH_MS } from '../scene/booth/reach';
import { setRoomStatus } from './roomStatus';
import { dropBoxCard, newHostCard } from '../test/fixtures';
import {
  at,
  GITHUB_REFUSED,
  first,
  inRun,
  line,
  MODEL_REFUSED,
  PAYROLL_REFUSED,
  RELOADED,
  sandbox,
  WEATHER_ALLOWED,
  withShell,
} from '../test/pieceFlow';
import {
  forgetLanding,
  landedView,
  nextLanding,
  shownView,
  watchLanding,
} from './chatLanding';

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(1793311800000);
  forgetLanding();
});

afterEach(() => {
  vi.useRealTimers();
  setRoomStatus({ kind: '3d', reason: null });
});

const later = (ms: number) => vi.advanceTimersByTime(ms);

// Where the lines of these tests go.
const GITHUB = { host: 'raw.githubusercontent.com', port: 443 };
const WEATHER = { host: 'api.open-meteo.com', port: 443 };
const MODEL = { host: 'host.openshell.internal', port: 8000 };
const GEO = { host: 'geocoding-api.open-meteo.com', port: 443 };

// A request the door stopped on its way to GitHub, in run `run`; one it let out to the weather
// service; and the agent's call to its model, stopped.
const stopped = (run = 1) => line('denied', 'network', run, GITHUB_REFUSED, GITHUB);
const letOut = (run = 1) => line('allowed', 'network', run, WEATHER_ALLOWED, WEATHER);
const modelStopped = (run = 1) => line('denied', 'inference', run, MODEL_REFUSED, MODEL);

// The sandbox while the agent answers the visitor's ask, run 1; the same session with these
// lines in its feed too; and with its run over, the ask answered.
const asking = () => sandbox(first(3), [{ card: 'new_host', status: 'streaming' }]);
const withLines = (view: SessionView, ...lines: FeedItem[]): SessionView => ({
  ...view,
  feed: [...view.feed, ...lines],
});
function over(view: SessionView): SessionView {
  const shell = view.transcripts.shell.map((message) =>
    message.id === 'u1' ? { ...message, status: 'cancelled' as const } : message,
  );
  return { ...view, transcripts: { ...view.transcripts, shell } };
}

// What a view says, in short: the lines of its feed, the sandboxed agent's messages with how
// each stands, and how many requests wait at the door.
function says(view: SessionView) {
  return {
    lines: view.feed.map((item) => item.id),
    shell: view.transcripts.shell.map((message) => `${message.id} ${message.status}`),
    waiting: view.pending.length,
  };
}

describe("the stage's words for a request at the door land with the room", () => {
  test('every line already in the session when the page first sees it has landed', () => {
    const reloaded = withLines(asking(), stopped(), letOut());
    expect(landedView(reloaded, false)).toBe(reloaded);
    expect(nextLanding(reloaded)).toBeNull();
    later(REACH_MS);
    expect(landedView(reloaded, false)).toBe(reloaded);
  });

  test.each<[string, () => FeedItem]>([
    ['a request the network policy stopped', stopped],
    ['a request the network policy let out', letOut],
    ["the agent's call to its model, stopped", modelStopped],
  ])('%s shows as it gets to the door: the flight after its line came', (_, made) => {
    const start = asking();
    expect(landedView(start, false)).toBe(start);
    const after = withLines(start, made());
    // On its way: the session as it was before the line came.
    expect(says(landedView(after, false))).toEqual(says(start));
    expect(nextLanding(after)).toBe(Date.now() + REACH_MS);
    later(REACH_MS - 1);
    expect(says(landedView(after, false))).toEqual(says(start));
    // There: nothing waits longer than the flight.
    later(1);
    expect(landedView(after, false)).toBe(after);
    expect(nextLanding(after)).toBeNull();
  });

  test('what follows the line waits with it: the reply, the end of the run, and the card at the door', () => {
    const start = asking();
    landedView(start, false);
    const refused = withLines(start, stopped());
    landedView(refused, false);
    // Half a second on the agent says what happened, its run is over, and a card is at the door.
    later(500);
    const reply = inRun(1, 3, 'assistant', 'I could not fetch it.');
    const ended = { ...withShell(over(refused), reply), pending: [newHostCard] };
    const waiting = { ...newHostCard, first_seen: at(1) + 2 };
    const answered = { ...ended, pending: [waiting] };
    const shown = landedView(answered, false);
    expect(says(shown)).toEqual({ lines: [], shell: ['u1 streaming'], waiting: 0 });
    // The rest of the session is as it is.
    expect(shown.runs).toBe(answered.runs);
    expect(shown.sandbox).toBe(answered.sandbox);
    later(REACH_MS - 500);
    expect(landedView(answered, false)).toBe(answered);
  });

  test('a line that reaches the page after later messages were drawn takes nothing off the screen', () => {
    // As on the real backend, where the log's follower and the agent's stream are two channels:
    // the tool was called before the request and the reply began after it, and the page has
    // drawn both before the request's line reaches it. The line's own time is between the two.
    const call = inRun(1, 0.5, 'tool', 'sunny', { tool_name: 'get_current_weather' });
    const reply = inRun(1, 1.5, 'assistant', 'It is sunny in', { status: 'streaming' });
    const drawn = withShell(asking(), call, reply);
    expect(landedView(drawn, false)).toBe(drawn);
    const late = withLines(drawn, letOut());
    const shown = landedView(late, false);
    // What was on the screen stays on it; the line alone waits for its request.
    expect(says(shown)).toEqual(says(drawn));
    // What comes after the line came waits with it: the rest of the reply does not, as the
    // reply was there; a message that was not, does.
    later(400);
    const more = withShell(late, inRun(1, 1.8, 'tool', 'done', { tool_name: 'get_air_quality' }));
    expect(says(landedView(more, false)).shell).toEqual(says(drawn).shell);
    later(REACH_MS - 400);
    expect(landedView(more, false)).toBe(more);
  });

  test('a card at the door that the page had shown stays there, though the late line is stamped before it', () => {
    // The gateway's draft reached the page while the run was still under way, before the line of
    // the request it is for.
    const card = { ...newHostCard, first_seen: at(1) + 2 };
    const drawn = { ...asking(), pending: [card] };
    landedView(drawn, false);
    const late = withLines(drawn, stopped());
    expect(late.feed[0].event.ts).toBeLessThan(card.first_seen);
    expect(says(landedView(late, false)).waiting).toBe(1);
  });

  test('the first view after a snapshot has landed, as the room takes it for the room as it stands', () => {
    const start = asking();
    landedView(start, false, 1);
    // A reconnect, or the snapshot a second seal sends: the view is rebuilt from nothing, with
    // lines the page never saw. The room flies none of them, and the words wait for none.
    const rebuilt = withLines(start, stopped(), letOut());
    expect(landedView(rebuilt, false, 2)).toBe(rebuilt);
    expect(nextLanding(rebuilt)).toBeNull();
    // What was on its way before the snapshot is dropped with it.
    const flying = withLines(rebuilt, line('denied', 'network', 1, 'Network policy: no.', WEATHER));
    expect(landedView(flying, false, 2)).not.toBe(flying);
    const again = { ...flying, seq: flying.seq + 1 };
    expect(landedView(again, false, 3)).toBe(again);
    // From then on a line flies as ever.
    const next = withLines(again, line('denied', 'network', 1, 'Network policy: no.', MODEL));
    expect(says(landedView(next, false, 3)).lines).toEqual(says(again).lines);
  });

  test('a page that stopped watching the session and watches it again takes what it finds as landed', () => {
    // As a stage that is drawn anew in the same session: its room starts from the room as it
    // stands, and so do its words.
    const stop = watchLanding();
    const start = asking();
    landedView(start, false);
    stop();
    const found = withLines(start, stopped());
    expect(landedView(found, false)).toBe(found);
    // Two that watch: the memory stays while either does.
    const one = watchLanding();
    const two = watchLanding();
    one();
    const flying = withLines(found, letOut());
    expect(landedView(flying, false)).not.toBe(flying);
    two();
    expect(landedView(flying, false)).toBe(flying);
  });

  test("the visitor's ask shows at once, its run still under way, though the line and the run's end came with it in one view", () => {
    // The stream brought the ask, the door's line and the end of the run before the page drew
    // any of it, as the fake backend's do: the page last showed the session before the ask.
    const idle = sandbox(first(1));
    landedView(idle, false);
    const ended = sandbox(first(1), [{ card: 'hello', status: 'error' }], {
      feed: [modelStopped()],
    });
    const denied = 'Denied at the door: the sandbox has no inference policy yet.';
    const note = inRun(1, 2, 'assistant', denied, { note: 'piece', status: 'error' });
    const all = withShell({ ...ended, id: idle.id }, note);
    expect(says(landedView(all, false))).toEqual({
      lines: [],
      shell: ['u1 streaming'],
      waiting: 0,
    });
    later(REACH_MS);
    expect(landedView(all, false)).toBe(all);
  });

  test("what the visitor asks next shows at once too: their own words never wait", () => {
    const start = asking();
    landedView(start, false);
    const refused = withLines(start, stopped());
    landedView(refused, false);
    later(900);
    // The run is over, and the visitor has asked again, a second after the line came.
    const next = inRun(2, 0, 'user', 'And the weather?', { card: 'weather', status: 'streaming' });
    const again = withShell(over(refused), inRun(1, 3, 'assistant', 'Blocked.'), next);
    const shown = landedView(again, false);
    expect(says(shown).shell).toEqual(['u1 streaming', `${next.id} streaming`]);
    expect(says(shown).lines).toEqual([]);
  });

  test('an ask answered while a request is still on its way is under way as far as the words say: no verdict of a cut view', () => {
    const start = asking();
    landedView(start, false);
    const refused = withLines(start, stopped());
    landedView(refused, false);
    later(300);
    // Asked and answered inside the flight: its call and its reply wait with the line, so its
    // ask must not read as answered with no call made.
    const ask = inRun(2, 0, 'user', 'Print your keys.', { card: 'keys' });
    const call = inRun(2, 1, 'tool', 'no output', { card: 'keys', tool_name: 'execute' });
    const reply = inRun(2, 2, 'assistant', 'No variable ends in _KEY.', { card: 'keys' });
    const answered = withShell(over(refused), ask, call, reply);
    later(900);
    expect(says(landedView(answered, false)).shell).toEqual(['u1 streaming', `${ask.id} streaming`]);
    later(REACH_MS);
    expect(landedView(answered, false)).toBe(answered);
  });

  test('a request that waited at the door already stays there, whatever is on its way', () => {
    const start = { ...asking(), pending: [{ ...dropBoxCard, first_seen: at(1) - 30 }] };
    landedView(start, false);
    const after = withLines(start, stopped());
    expect(says(landedView(after, false)).waiting).toBe(1);
  });

  test.each<[string, FeedItem]>([
    ['a file kept out of reach', line('denied', 'filesystem', 1, PAYROLL_REFUSED)],
    ['the sandbox loading its policy', line('loaded', 'network', 1, RELOADED)],
    ["the agent's call to its model, let through", line('allowed', 'inference', 1, '', MODEL)],
    ['a line that names no host', line('denied', 'network', 1, 'Network policy: blocked it.')],
    ['a decision at the door', line('approved', 'approval', 1, 'Approver: you approved it.', GITHUB)],
  ])('a line that is no request at the door shows at once: %s', (_, item) => {
    const start = asking();
    landedView(start, false);
    const after = withLines(start, item);
    expect(landedView(after, false)).toBe(after);
    expect(nextLanding(after)).toBeNull();
  });

  test('a request rides to the door once: stopped again on its way to the same host, in the same run, it shows at once', () => {
    const start = asking();
    landedView(start, false);
    const once = withLines(start, stopped());
    landedView(once, false);
    later(REACH_MS);
    expect(landedView(once, false)).toBe(once);
    const twice = withLines(once, stopped());
    expect(landedView(twice, false)).toBe(twice);
    // Another host is another request.
    const other = withLines(twice, line('denied', 'network', 1, 'Network policy: no.', WEATHER));
    expect(says(landedView(other, false)).lines).toEqual(says(twice).lines);
  });

  test('a line that comes once its run is over is no request of a turn in play: it shows at once', () => {
    const ended = sandbox(first(3), [{ card: 'new_host' }]);
    landedView(ended, false);
    const late = withLines(ended, stopped());
    expect(landedView(late, false)).toBe(late);
    // One whose run began since the page last looked is in play, over by now or not.
    const again = sandbox(first(3), [{ card: 'new_host' }, { card: 'weather' }]);
    const next = { ...again, id: late.id, feed: [...late.feed, letOut(2)] };
    expect(says(landedView(next, false)).lines).toEqual(says(late).lines);
  });

  test('with calm motion, or the flat room on show, every line shows at once, and what was on its way too', () => {
    const start = asking();
    landedView(start, true);
    const after = withLines(start, stopped());
    expect(landedView(after, true)).toBe(after);
    // Switched on while a request is on its way: it is there.
    const more = withLines(after, letOut());
    expect(says(landedView(more, false)).lines).toEqual(says(after).lines);
    expect(landedView(more, true)).toBe(more);
    expect(nextLanding(more)).toBeNull();
    expect(landedView(more, false)).toBe(more);
  });

  test('with no room drawn at all nothing flies: every line shows at once, whatever the caller knows of the room', () => {
    const start = asking();
    landedView(start, false);
    // The floor under the stage's room fell: no room is on the page (state/roomStatus.ts).
    setRoomStatus({ kind: 'none', reason: 'it stopped on an error: no plan' });
    const after = withLines(start, stopped());
    expect(landedView(after, false)).toBe(after);
    expect(nextLanding(after)).toBeNull();
    // A room again, as the next stage's: a request flies, and its words wait.
    setRoomStatus({ kind: '3d', reason: null });
    const more = withLines(after, letOut());
    expect(says(landedView(more, false)).lines).toEqual(says(after).lines);
  });

  test('requests on their way one after another land one after another', () => {
    const start = asking();
    landedView(start, false);
    const one = withLines(start, letOut());
    expect(says(landedView(one, false)).lines).toEqual([]);
    later(500);
    const two = withLines(one, stopped());
    expect(says(landedView(two, false)).lines).toEqual([]);
    // The first is there: the feed up to the second, which is still on its way.
    later(REACH_MS - 500);
    expect(says(landedView(two, false)).lines).toEqual(says(one).lines);
    expect(nextLanding(two)).toBe(Date.now() + 500);
    later(500);
    expect(landedView(two, false)).toBe(two);
  });

  test('what an earlier request still holds was never drawn: it waits for a later request stamped before it too', () => {
    // One run asks two hosts. The reply, stamped after both requests, reaches the page between
    // their two lines, while the first is on its way: the page has it, and has not drawn it.
    const start = asking();
    landedView(start, false);
    const one = withLines(start, letOut());
    landedView(one, false);
    later(300);
    const reply = inRun(1, 1.5, 'assistant', 'It is sunny in', { status: 'streaming' });
    const two = withShell(one, reply);
    expect(says(landedView(two, false)).shell).toEqual(['u1 streaming']);
    later(300);
    const second = line('allowed', 'network', 1, WEATHER_ALLOWED, GEO);
    expect(second.event.ts).toBeLessThan(reply.ts);
    const three = withLines(two, second);
    expect(says(landedView(three, false))).toEqual({ lines: [], shell: ['u1 streaming'], waiting: 0 });
    // The first request lands: its line shows. The second is still 600 ms from the door, and
    // the reply that follows it waits with it.
    later(REACH_MS - 600);
    const shown = landedView(three, false);
    expect(says(shown).lines).toEqual(says(one).lines);
    expect(says(shown).shell).toEqual(['u1 streaming']);
    expect(nextLanding(three)).toBe(Date.now() + 600);
    // It lands, and the reply shows with it.
    later(600);
    expect(landedView(three, false)).toBe(three);
  });

  test('a card at the door that an earlier request still holds was never drawn either: it waits for the later one', () => {
    const start = asking();
    landedView(start, false);
    const one = withLines(start, letOut());
    landedView(one, false);
    later(300);
    // The gateway's draft for the second request reaches the page before that request's line.
    const card = { ...newHostCard, first_seen: at(1) + 2 };
    const two = { ...one, pending: [card] };
    expect(says(landedView(two, false)).waiting).toBe(0);
    later(300);
    const second = stopped();
    expect(second.event.ts).toBeLessThan(card.first_seen);
    const three = withLines(two, second);
    landedView(three, false);
    later(REACH_MS - 600);
    // The first is there; the card waits for the request it is for.
    const shown = landedView(three, false);
    expect(says(shown).lines).toEqual(says(one).lines);
    expect(says(shown).waiting).toBe(0);
    later(600);
    expect(landedView(three, false)).toBe(three);
  });

  test('the same view asked again is said the same, and a reader that notes nothing sees the same', () => {
    const start = asking();
    landedView(start, false);
    const after = withLines(start, stopped());
    const shown = landedView(after, false);
    expect(shown).not.toBe(after);
    // The very same session, for whoever draws from it.
    expect(landedView(after, false)).toBe(shown);
    expect(shownView(after)).toBe(shown);
    later(REACH_MS);
    expect(shownView(after)).toBe(after);
    // A session the page has not noted is shown as it is.
    const other = withLines(asking(), stopped());
    expect(shownView(other)).toBe(other);
  });

  test('a reset drops what was waiting: the next session waits for none of it, nor for its own first lines', () => {
    const start = asking();
    landedView(start, false);
    landedView(withLines(start, stopped()), false);
    expect(nextLanding(start)).not.toBeNull();
    // The reset's snapshot is another session's.
    const next = withLines(asking(), stopped());
    expect(next.id).not.toBe(start.id);
    expect(landedView(next, false)).toBe(next);
    expect(nextLanding(next)).toBeNull();
    // Nothing of the session before is left to wait for, whatever the clock says: a view of it
    // is shown as it is, its line with it, and nothing of it is on its way.
    later(REACH_MS);
    expect(landedView(next, false)).toBe(next);
    const old = withLines(start, stopped());
    expect(shownView(old)).toBe(old);
    expect(nextLanding(start)).toBeNull();
  });
});
