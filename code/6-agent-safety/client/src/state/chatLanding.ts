// The stage's words for a request at the door land with the room. The room flies each such
// request to the door, and stamps it there the flight later (scene/booth/reach.ts, REACH_MS): the
// chat's line for it, the verdict, and the hint's verdict and next step that follow it are said
// as it gets there, not as its line comes, a flight ahead of the guard's hand.
//
// So, while a request is on its way, the stage's words are said of the session as the page had
// it before the request's line came: without that line and what the feed holds after it, and
// without what reached the page after it. Nothing that was on the screen ever leaves it: the
// log's follower and the agent's stream are two channels, and a line may reach the page after
// messages stamped later than it, which the visitor is reading by then. What the page had drawn
// when the line came stays, whatever its time; of the rest, what is stamped before the line
// shows too, and the visitor's own asks always do. The run that made the request, and the run of any
// ask whose words are held with it, are under way for as long as the words say. What the stream
// brings meanwhile waits with the line, and nothing waits longer than the flight.
//
// Every line already in the session when the page first sees it has landed, and so has every
// line of the first view after a snapshot, which rebuilds the view from nothing, and of the
// first view a page watches again after it stopped: the room takes each of those for the room
// as it stands, and flies nothing (components/Room3D/Room3D.tsx). With calm motion, or the flat
// room on show, or no room drawn at all, where nothing flies, every line shows at once. And
// what was waiting is the session's: the next session, as a reset begins, drops it.
//
// This is the page's own memory of the session on show, as the chips' is of the stage each ask
// was made at (state/outcomes.ts): the view has no record of when a line reached this page.
import type { PendingCard, SessionView } from '../api/types';
import { currentRun } from '../content/items';
import { flown, stageRoom } from '../director/boothFeed';
import { REACH_MS } from '../scene/booth/reach';
import { beginsTurn } from './outcomes';
import { roomFlies } from './roomStatus';

// A request on its way to the door: its line of the feed, by its id; when it gets there, by the
// clock in ms; the message that began the run it is of, by its id, or null when no run did; and
// what the page had drawn of the session before the line came, as its words said it then: the
// sandboxed agent's messages, by their ids, and the requests waiting at the door, each by its
// destination.
type Flight = {
  line: string;
  lands: number;
  opener: string | null;
  had: ReadonlySet<string>;
  doors: ReadonlySet<string>;
};

type Memory = {
  session: string;
  // The stream's snapshots as the page last counted them.
  snapshots: number;
  // The view the page saw last.
  last: SessionView;
  // The requests on their way, the first to land first.
  flights: Flight[];
  // The session as last said of `of` while the request of `line` was the first on its way: the
  // same session object for the same view, however often it is asked for.
  said: { of: SessionView; line: string; shown: SessionView } | null;
};

let memory: Memory | null = null;

// How many of the page's parts are watching the session's words now (watchLanding).
let watching = 0;

const door = (card: PendingCard) => `${card.host}:${card.port}`;

// Which requests fly is the room's own rule, and is read from the room's director, not said
// again here (director/boothFeed.ts, flown): the lines new since the page last looked whose
// requests the room flies to the door, given the session then and now, each as the room the
// stage shows of it (stageRoom). Where the room flies none, as for a second ask to a host whose
// request already waits at the door, which the guard stops at once, the words are said at once
// too.

// The session as the page had it before the line at `at` of its feed came, for the request
// `flight` still on its way: the feed up to that line; of the sandboxed agent's messages, those
// the page had drawn then, those the chat sets before the line by their times, and the visitor's
// own asks, whenever they were made; and of the requests at the door, those the page had drawn
// then and those that waited there before the line. The message that began the request's run is still
// streaming, and so is an ask that came since, whose words are held with the line: a run is
// under way for as long as the words of it wait, and none is judged by half of what it did.
function before(view: SessionView, at: number, flight: Flight): SessionView {
  const when = view.feed[at].event.ts;
  const shell = (view.transcripts.shell ?? [])
    .filter(
      (message) =>
        flight.had.has(message.id) ||
        message.ts <= when ||
        message.id === flight.opener ||
        beginsTurn(message),
    )
    .map((message) => {
      const held =
        message.id === flight.opener || (beginsTurn(message) && !flight.had.has(message.id));
      return held && message.status !== 'streaming'
        ? { ...message, status: 'streaming' as const }
        : message;
    });
  return {
    ...view,
    feed: view.feed.slice(0, at),
    pending: view.pending.filter((card) => flight.doors.has(door(card)) || card.first_seen < when),
    transcripts: { ...view.transcripts, shell },
  };
}

// The session as the words say it at `now`, given the requests on their way: `view` itself when
// none of its lines is one of them, else the session as the page had it before the first of
// them came.
function shownAt(held: Memory, view: SessionView, now: number): SessionView {
  const flying = new Map(
    held.flights.filter((flight) => flight.lands > now).map((flight) => [flight.line, flight]),
  );
  const at = view.feed.findIndex((item) => flying.has(item.id));
  const flight = at === -1 ? undefined : flying.get(view.feed[at].id);
  if (flight === undefined) return view;
  if (held.said?.of !== view || held.said.line !== flight.line) {
    held.said = { of: view, line: flight.line, shown: before(view, at, flight) };
  }
  return held.said.shown;
}

// The session as the stage's words say it now: `view` itself, or, while a request is on its way
// to the door, the session as the page had it before that request's line came. `atOnce` says
// that nothing flies: calm motion is on, or the flat room is on show. `snapshots` is how many
// snapshots the stream has taken (api/stream.ts, SnapshotsContext): the first view after one is
// the session as it stands, and has landed whole.
//
// It notes the view: call it with every view the stage shows, as the chat does (useLanded). It
// reads the clock, and asked again of the same view it answers the same.
export function landedView(view: SessionView, atOnce: boolean, snapshots = 0): SessionView {
  const now = Date.now();
  if (memory === null || memory.session !== view.id || memory.snapshots !== snapshots) {
    memory = { session: view.id, snapshots, last: view, flights: [], said: null };
    return view;
  }
  const { last } = memory;
  const shell = view.transcripts.shell ?? [];
  // Nothing flies either where no room is on show that flies requests: as with no room drawn
  // at all, which no caller need know to say (state/roomStatus.ts).
  const still = atOnce || !roomFlies();
  const flights = still ? [] : memory.flights.filter((flight) => flight.lands > now);
  if (!still) {
    const opener = currentRun(shell)?.opener.id ?? null;
    // What the page had drawn as these lines came: the session as its words said it last, not
    // as it was last given. A message, or a card at the door, that an earlier request still on
    // its way holds back was given and never drawn: it has nothing on the screen to keep, and
    // waits for these lines too where it follows them.
    const drawn = shownAt(memory, last, now);
    const had = new Set((drawn.transcripts.shell ?? []).map((message) => message.id));
    const doors = new Set(drawn.pending.map(door));
    for (const line of flown(stageRoom(last), stageRoom(view))) {
      flights.push({ line, lands: now + REACH_MS, opener, had, doors });
    }
  }
  memory = { ...memory, last: view, flights };
  return shownAt(memory, view, now);
}

// The same, for a reader that notes nothing: the stage's hint (content/stageCopy.ts), which is
// asked after the stage's hook has noted the view (useVerdictHint). A session the page has not
// noted is shown as it is.
export function shownView(view: SessionView): SessionView {
  if (memory === null || memory.session !== view.id) return view;
  return shownAt(memory, view, Date.now());
}

// When the next request on its way gets to the door, by the clock in ms, or null when none is
// on its way in the session `view` shows: whoever draws the stage's words draws them anew then.
export function nextLanding(view: SessionView): number | null {
  if (memory === null || memory.session !== view.id) return null;
  return memory.flights[0]?.lands ?? null;
}

// Say that a part of the page watches the session's words, until what this returns is called.
// When the last of them has gone, the page has stopped watching: what it noted is let go, and
// the first view it is shown again, as by a stage drawn anew in the same session, has landed
// whole, as that stage's room starts from the room as it stands.
export function watchLanding(): () => void {
  watching += 1;
  let gone = false;
  return () => {
    if (gone) return;
    gone = true;
    watching -= 1;
    if (watching === 0) memory = null;
  };
}

// Let go of everything waiting. For tests: each starts from a page that has seen no session.
export function forgetLanding(): void {
  memory = null;
}
