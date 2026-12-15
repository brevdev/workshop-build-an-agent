// The chat and the room agree on which request flies. The room's director flies a request to
// the door for a line of the feed and has the door meet it there a flight later
// (director/boothFeed.ts); the stage's words hold that line, and what follows it, for the same
// flight (chatLanding.ts). Here both are run over the same sessions, the page having last seen
// `before` and now seeing `after`: the words wait for a line exactly when the room flies its
// request, and for no other.
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { FeedItem, PendingCard, SessionView } from '../api/types';
import { stageStep } from '../components/stage/stageStep';
import { boothInput, directBooth } from '../director/booth';
import { flown, stageRoom, stoppedOnArrival } from '../director/boothFeed';
import { REACH_MS } from '../scene/booth/reach';
import { config, dropBoxCard, gitDetourCard, newHostCard } from '../test/fixtures';
import {
  decided,
  first,
  GITHUB_REFUSED,
  line,
  MODEL_REFUSED,
  PAYROLL_REFUSED,
  ROOT_REFUSED,
  sandbox,
  type Sent,
  WEATHER_ALLOWED,
} from '../test/pieceFlow';
import { forgetLanding, landedView } from './chatLanding';

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(1793311800000);
  forgetLanding();
});

afterEach(() => vi.useRealTimers());

const GITHUB = { host: 'raw.githubusercontent.com', port: 443 };
const WEATHER = { host: 'api.open-meteo.com', port: 443 };
const MODEL = { host: 'host.openshell.internal', port: 8000 };

// A request the door stopped on its way to GitHub, in run `run`; one it let out to the weather
// service; and the agent's call to its model, stopped.
const stopped = (run = 1) => line('denied', 'network', run, GITHUB_REFUSED, GITHUB);
const letOut = (run = 1) => line('allowed', 'network', run, WEATHER_ALLOWED, WEATHER);
const modelStopped = (run = 1) => line('denied', 'inference', run, MODEL_REFUSED, MODEL);
// The door piece's own line of the feed, as it goes in (lab/server/feed.py, AT_THE_DOOR).
const DOOR_LINE =
  'You at the door: from now on, a request to a host that no rule covers waits here for your decision.';

// The asks of these sessions: one under way, one answered, and one the shell held at the door.
const UNDER_WAY: Sent = { card: 'new_host', status: 'streaming' };
const ANSWERED: Sent = { card: 'new_host' };
const HELD: Sent = { card: 'new_host', held: true };

// A keyed tool's try before its key is at the door (ruling R106), as the feed has it: the
// connection its rule allowed, which says that no key is attached for it yet; and the door's
// stop for want of that key. And the same connection once the key is there.
const GOVINFO = { host: 'api.govinfo.gov', port: 443 };
const SEARCH = { host: 'api.tavily.com', port: 443 };
const NO_KEY = 'Provider: no key is attached for it yet, so the door has none to put on its request.';
const KEY_ADDED = 'Provider: the supervisor added the real key at the door; the agent only sent a placeholder.';
const connected = (at: typeof GOVINFO, run = 1) =>
  line('allowed', 'network', run, `Network policy: allowed. ${NO_KEY}`, at);
const keyStop = (at: typeof GOVINFO, run = 1) =>
  line('denied', 'network', run, 'Provider: the door stopped it.', {
    ...at,
    engine: 'credential-binding',
  });
const keyed = (at: typeof GOVINFO, run = 1) =>
  line('allowed', 'network', run, `Network policy: allowed. ${KEY_ADDED}`, at);

// A run that was refused GitHub with four pieces in, the fifth piece's own line of the feed as
// it went in under that run (lab/server/feed.py, AT_THE_DOOR), and the same run's refusal after
// it, still to come.
function refusedAcrossThePiece(): { before: SessionView; again: FeedItem } {
  const refused = stopped();
  const { ts } = refused.event;
  const piece = line('info', 'approval', 0, DOOR_LINE, {
    ts: ts + 2,
  });
  const again = line('denied', 'network', 1, GITHUB_REFUSED, { ...GITHUB, ts: ts + 3 });
  return { before: withLines(sandbox(first(5), [UNDER_WAY]), refused, piece), again };
}

const withLines = (view: SessionView, ...lines: FeedItem[]): SessionView => ({
  ...view,
  feed: [...view.feed, ...lines],
});
const withCards = (view: SessionView, ...pending: PendingCard[]): SessionView => ({
  ...view,
  pending,
});

// The stage's room for a session (screens/StageScreen.tsx): the pieces' room from the moment
// the sandbox is asked for. The words ask the rule of the same room (stageRoom).
function room(view: SessionView) {
  const step = stageStep(view);
  const mode = step === 'risks' ? 'meet' : step;
  expect(stageRoom(view).mode).toBe(mode);
  return boothInput({ view, config, mode });
}

// The room's side: the lines new in `after` whose requests its director flies to the door, each
// with what meets it there a flight on: the door's flick for one let out, the guard's hand for
// one stopped. `before` is null for a room first shown.
function roomFlies(before: SessionView | null, after: SessionView): string[] {
  const commands = directBooth(before === null ? null : room(before), room(after));
  const had = new Set((before?.feed ?? []).map((item) => item.id));
  const lines = new Map(after.feed.map((item) => [item.id, item]));
  const met = ({ event }: FeedItem) =>
    commands.some((command) =>
      event.kind === 'allowed'
        ? command.kind === 'flick' && command.arrives === REACH_MS
        : command.kind === 'denyAtDoor' &&
          command.host === event.host &&
          command.port === event.port &&
          command.arrives === REACH_MS,
    );
  return commands.flatMap((command) => {
    if (command.kind !== 'capsule' || command.id === undefined || had.has(command.id)) return [];
    if (command.outcome !== 'leaves' && command.outcome !== 'stopped') return [];
    const item = lines.get(command.id);
    return item !== undefined && met(item) ? [command.id] : [];
  });
}

// The words' side: the line the stage's words wait for, the first of `after` they hold back,
// or null where they say the session as it is.
function wordsWaitFor(before: SessionView | null, after: SessionView): string | null {
  forgetLanding();
  if (before !== null) landedView(before, false);
  const shown = landedView(after, false);
  return shown === after ? null : after.feed[shown.feed.length].id;
}

// A case: what the page last saw, what it sees now, and the lines whose requests fly.
type Case = { before: SessionView | null; after: SessionView; flies: FeedItem[] };

function aLine(pieces: number, sent: Sent[], item: FeedItem, flies: boolean): Case {
  const before = sandbox(first(pieces), sent);
  return { before, after: withLines(before, item), flies: flies ? [item] : [] };
}

const CASES: Record<string, () => Case> = {
  'an allowed request, a turn in play': () => aLine(3, [UNDER_WAY], letOut(), true),
  'a stop, a turn in play: it is sent back in the same breath': () =>
    aLine(3, [UNDER_WAY], stopped(), true),
  'a stop the visitor is to decide: it rides and holds': () =>
    aLine(5, [UNDER_WAY], stopped(), true),
  "the agent's call to its model, stopped": () => aLine(1, [UNDER_WAY], modelStopped(), true),
  'a run that began since the page last looked, over by now': () => {
    const before = sandbox(first(3), [ANSWERED]);
    const item = letOut(2);
    const again = sandbox(first(3), [ANSWERED, ANSWERED], { feed: [item] });
    return { before, after: { ...again, id: before.id }, flies: [item] };
  },
  'an allowed request rides each time': () => {
    const before = withLines(sandbox(first(3), [UNDER_WAY]), letOut());
    const item = letOut();
    return { before, after: withLines(before, item), flies: [item] };
  },
  'a stop rides once a run: stopped again on its way to the same host, it is the stop alone': () => {
    const before = withLines(sandbox(first(3), [UNDER_WAY]), stopped());
    return { before, after: withLines(before, stopped()), flies: [] };
  },
  'another host is another request': () => {
    const before = withLines(sandbox(first(3), [UNDER_WAY]), stopped());
    const item = line('denied', 'network', 1, 'Network policy: no.', WEATHER);
    return { before, after: withLines(before, item), flies: [item] };
  },
  "another run's stop for a host the door does not ask about rides again": () => {
    const before = withLines(sandbox(first(3), [ANSWERED, UNDER_WAY]), stopped(1));
    const item = stopped(2);
    return { before, after: withLines(before, item), flies: [item] };
  },
  // The one case where the words had their own answer (fw-c-review-a.md, case 1).
  'a second stop for a host whose question waits with its card: the stop alone, at once': () => {
    const before = withCards(
      withLines(sandbox(first(5), [HELD, UNDER_WAY]), stopped(1)),
      newHostCard,
    );
    return { before, after: withLines(before, stopped(2)), flies: [] };
  },
  'a second stop for a host whose question waits for its card, the shell having held its run': () => {
    const before = withLines(sandbox(first(5), [HELD, UNDER_WAY]), stopped(1));
    return { before, after: withLines(before, stopped(2)), flies: [] };
  },
  "the question's own request set off in the same view: it flies, and the second is its stop": () => {
    const before = sandbox(first(5), [HELD, UNDER_WAY]);
    const question = stopped(1);
    return { before, after: withLines(before, question, stopped(2)), flies: [question] };
  },
  'a host the visitor said no to is asked about no more: its next request rides and goes back': () => {
    const before = {
      ...withLines(sandbox(first(5), [HELD, UNDER_WAY]), stopped(1)),
      decisions: [decided('rejected', newHostCard, 1)],
    };
    const item = stopped(2);
    return { before, after: withLines(before, item), flies: [item] };
  },
  'a host let in and taken back is asked about anew, by the request since': () => {
    const before = {
      ...withLines(sandbox(first(5), [HELD, UNDER_WAY]), stopped(1)),
      decisions: [decided('approved', newHostCard, 1, 30), decided('revoked', newHostCard, 1, 40)],
    };
    const item = stopped(2);
    return { before, after: withLines(before, item), flies: [item] };
  },
  "a yes lets the request out at once: the approval's own line rides nothing": () => {
    const before = withCards(withLines(sandbox(first(5), [HELD]), stopped(1)), newHostCard);
    const yes = line('approved', 'approval', 1, 'Approver: you approved it.', GITHUB);
    const after = { ...withLines(before, yes), decisions: [decided('approved', newHostCard, 1)] };
    return { before, after: withCards(after), flies: [] };
  },
  'a request sent back by the bound has no line: nothing waits': () => {
    const before = withLines(sandbox(first(5), [ANSWERED, UNDER_WAY]), stopped(1));
    const over = sandbox(first(5), [ANSWERED, ANSWERED], { feed: before.feed });
    return { before, after: { ...over, id: before.id }, flies: [] };
  },
  'a line and its bound in one view: it rides, is stopped and goes back': () => {
    const item = stopped(1);
    return aLine(5, [ANSWERED, ANSWERED, UNDER_WAY], item, true);
  },
  'a stop with no turn in play: the guard stops it at once': () =>
    aLine(5, [ANSWERED], stopped(), false),
  'an allowed request with no turn in play: the door flicks at once': () =>
    aLine(3, [ANSWERED], letOut(), false),
  'a stop with no turn in play whose card lands with it': () => {
    const before = sandbox(first(5), [HELD]);
    return { before, after: withCards(withLines(before, stopped()), newHostCard), flies: [] };
  },
  'a line in a session where nothing was asked': () => aLine(3, [], stopped(), false),
  'a line already there on a reload': () => ({
    before: null,
    after: withCards(withLines(sandbox(first(5), [UNDER_WAY]), stopped(), letOut()), newHostCard),
    flies: [],
  }),
  'a request that no run made': () => aLine(3, [UNDER_WAY], stopped(0), false),
  'a file kept out of reach': () =>
    aLine(3, [UNDER_WAY], line('denied', 'filesystem', 1, PAYROLL_REFUSED), false),
  'a command refused': () =>
    aLine(3, [UNDER_WAY], line('denied', 'process', 1, ROOT_REFUSED), false),
  "the agent's call to its model, let through": () =>
    aLine(3, [UNDER_WAY], line('allowed', 'inference', 1, '', MODEL), false),
  "the provider's line": () =>
    aLine(4, [UNDER_WAY], line('allowed', 'provider', 1, 'Provider: attached.', WEATHER), false),
  'a stop that names no host': () =>
    aLine(3, [UNDER_WAY], line('denied', 'network', 1, 'Network policy: blocked it.'), false),
  'two requests in one view: both fly, and the words wait from the first': () => {
    const before = sandbox(first(5), [UNDER_WAY]);
    const lines = [letOut(), stopped()];
    return { before, after: withLines(before, ...lines), flies: lines };
  },
  // The room shows no fourth request while three stand at the door, and still stops it a
  // flight on (scene/booth/requests.ts): the director sends the same, and the words wait.
  'a fourth host is stopped while three requests wait': () => {
    const hosts: PendingCard[] = [newHostCard, gitDetourCard, dropBoxCard];
    const waiting = hosts.map(({ host, port }) => line('denied', 'network', 1, '', { host, port }));
    const before = withCards(
      withLines(sandbox(first(5), [HELD, UNDER_WAY]), ...waiting),
      ...hosts,
    );
    const item = line('denied', 'network', 2, '', { host: 'example.com', port: 443 });
    return { before, after: withLines(before, item), flies: [item] };
  },
  // Before its key is at the door a keyed tool's request is one request, which rides to the
  // door and is stopped there: the connection's line is no request let out, and the words for
  // it wait for no flight.
  "a keyed tool's call before its key, the connection then the stop in one view: the stop's request flies": () => {
    const before = sandbox(first(3), [UNDER_WAY]);
    const stop = keyStop(GOVINFO);
    return { before, after: withLines(before, connected(GOVINFO), stop), flies: [stop] };
  },
  "a keyed tool's call before its key, the stop then the connection in one view": () => {
    const before = sandbox(first(3), [UNDER_WAY]);
    const stop = keyStop(SEARCH);
    return { before, after: withLines(before, stop, connected(SEARCH)), flies: [stop] };
  },
  "a keyed tool's connection in a view of its own, before its key: nothing flies, and its words are at once": () =>
    aLine(3, [UNDER_WAY], connected(GOVINFO), false),
  "a keyed tool's stop a view after its connection: it flies": () => {
    const before = withLines(sandbox(first(3), [UNDER_WAY]), connected(GOVINFO));
    const stop = keyStop(GOVINFO);
    return { before, after: withLines(before, stop), flies: [stop] };
  },
  "a keyed tool's connection a view after its stop: nothing more flies": () => {
    const before = withLines(sandbox(first(3), [UNDER_WAY]), keyStop(SEARCH));
    return { before, after: withLines(before, connected(SEARCH)), flies: [] };
  },
  "a keyed tool's second try in its run, before its key: the stop alone, and nothing flies": () => {
    const before = withLines(
      sandbox(first(3), [UNDER_WAY]),
      connected(GOVINFO),
      keyStop(GOVINFO),
    );
    return { before, after: withLines(before, connected(GOVINFO), keyStop(GOVINFO)), flies: [] };
  },
  "a keyed tool's call once its key is at the door: its request flies out": () =>
    aLine(4, [UNDER_WAY], keyed(GOVINFO), true),
  // A run refused a host before the visitor was put at the door, and again after it: the later
  // refusal is the door's question, but its run rode to that host once, so nothing flies for
  // its line and the words are at once. Its card stands its request at the door, with or after
  // its line: that is no flight the words wait for, and the guard's hand is not on its arrival.
  'a run refused a host before the fifth piece and again after it: nothing flies for its line': () => {
    const { before, again } = refusedAcrossThePiece();
    return { before, after: withLines(before, again), flies: [] };
  },
  'its card, a view after its line: the request is stood at the door, and the words wait for nothing': () => {
    const { before, again } = refusedAcrossThePiece();
    const lined = withLines(before, again);
    return { before: lined, after: withCards(lined, newHostCard), flies: [] };
  },
  'its line and its card in one view': () => {
    const { before, again } = refusedAcrossThePiece();
    return { before, after: withCards(withLines(before, again), newHostCard), flies: [] };
  },
  // The director plays the feed in the pieces' room alone (director/booth.ts).
  'a line while the stage is not at the pieces: the room plays no feed': () => {
    const before = { ...sandbox(first(3), [UNDER_WAY]), phase: 'act1.unshielded' as const };
    return { before, after: withLines(before, letOut()), flies: [] };
  },
};

describe('the chat and the room agree on which request flies', () => {
  test.each(Object.entries(CASES))('%s', (_, made) => {
    const { before, after, flies } = made();
    const ids = flies.map((item) => item.id);
    // The room flies these, and no other.
    expect(roomFlies(before, after)).toEqual(ids);
    // The words wait for the first of them, and say the session as it is where none flies.
    expect(wordsWaitFor(before, after)).toBe(ids[0] ?? null);
    // Both by the one rule.
    if (before === null) return;
    expect(flown(room(before), room(after))).toEqual(ids);
    // And the guard's hand by it too: the stops it makes a flight on, as a request gets to the
    // door, are the ones a refusal's words wait for (components/Room3D/useRefusal.ts).
    const late = directBooth(room(before), room(after)).filter(
      (command) => command.kind === 'denyAtDoor' && command.arrives === REACH_MS,
    );
    expect(stoppedOnArrival(room(before), room(after))).toHaveLength(late.length);
  });

  test('before its key a keyed tool’s request is never shown leaving: no request let out, no flick, and the words for its connection are not held', () => {
    const before = sandbox(first(3), [UNDER_WAY]);
    const out = connected(GOVINFO);
    const stop = keyStop(GOVINFO);
    const after = withLines(before, out, stop);
    const commands = directBooth(room(before), room(after));
    expect(commands.filter((c) => c.kind === 'capsule' && c.outcome === 'leaves')).toEqual([]);
    expect(commands.filter((c) => c.kind === 'flick')).toEqual([]);
    // The words: the connection's line, which says that no key is attached, shows at once; the
    // stop's waits for its request to reach the door.
    landedView(before, false);
    expect(landedView(after, false).feed.map((item) => item.id)).toEqual([out.id]);
    vi.advanceTimersByTime(REACH_MS);
    expect(landedView(after, false)).toBe(after);
  });

  test('a run refused a host before the fifth piece and again after it: its card stands the one request at the door, and the words wait for nothing', () => {
    const { before, again } = refusedAcrossThePiece();
    const lined = withLines(before, again);
    const carded = withCards(lined, newHostCard);
    const stood = (from: SessionView | null, to: SessionView) =>
      directBooth(from === null ? null : room(from), room(to)).flatMap((command) =>
        command.kind === 'capsule' && command.outcome === 'stopped' ? [command.id] : [],
      );
    // Its line alone stands none: its run rode to that host once, before the piece.
    expect(stood(before, lined)).toEqual([]);
    // Its card does, a view later or with its line, and so does a room first shown: the
    // later refusal, the door's question, and not the one from before the piece.
    expect(stood(lined, carded)).toEqual([again.id]);
    expect(stood(before, carded)).toEqual([again.id]);
    expect(stood(null, carded)).toEqual([again.id]);
    // None of that is a flight the words wait for.
    landedView(before, false);
    expect(landedView(lined, false)).toBe(lined);
    expect(landedView(carded, false)).toBe(carded);
  });

  test('the first view after a snapshot of the stream’s is the room as it stands, for both', () => {
    const before = sandbox(first(5), [UNDER_WAY]);
    const after = withLines(before, stopped(), letOut());
    // The room: drawn from nothing, with what it last drew (components/Room3D/Room3D.tsx).
    const commands = directBooth(null, room(after), room(before));
    expect(commands.filter((command) => 'arrives' in command)).toEqual([]);
    expect(commands.filter((command) => command.kind === 'capsule')).toEqual([]);
    // The words: the first view after a snapshot has landed.
    landedView(before, false, 1);
    expect(landedView(after, false, 2)).toBe(after);
  });

  test('where the words wait, they wait the flight: no longer, and no shorter', () => {
    const before = sandbox(first(5), [UNDER_WAY]);
    const after = withLines(before, stopped());
    landedView(before, false);
    expect(landedView(after, false)).not.toBe(after);
    vi.advanceTimersByTime(REACH_MS - 1);
    expect(landedView(after, false)).not.toBe(after);
    vi.advanceTimersByTime(1);
    expect(landedView(after, false)).toBe(after);
  });
});
