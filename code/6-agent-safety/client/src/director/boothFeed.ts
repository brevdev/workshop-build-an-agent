// The shell's feed in the booth room (the live page's lvOnFeed): what each new line does at the
// door, in the room and at the safe, where a request leaves from, and which request stopped at
// the door waits there for the visitor.
//
// Which request the room flies to the door is said here once (flies), for the director, which
// flies it (feed), and for the stage's words, which wait for it to get there (flown, read by
// state/chatLanding.ts). So nothing here may import what reaches three: this is in the page's
// first chunk (test/entryGraph.test.ts).
import type { ChatMessage, ConfigResponse, FeedItem, SessionView } from '../api/types';
import { KEY_ADDED } from '../content/feedWords';
import { currentRun } from '../content/items';
import { CREDENTIAL_STOP } from '../content/room';
import { atTheDoor, SERVICES } from '../content/roomLabels';
import { REACH_MS } from '../scene/booth/reach';
import { isTool } from '../scene/booth/slots';
import type { SceneCommand, ToolId } from '../scene/commands';
import { standing } from '../state/decisions';
import { piecesIn } from '../state/pieces';
import { stageStep } from '../components/stage/stageStep';
import { spotOf } from './boothCalls';
import { capsule, flick, mood, safe } from './boothCommands';
import { type BoothInput, transcript } from './boothState';

// What the door's rule reads of a session: its view, and what the room shows of it. The room's
// director hands its own input; the stage's words say the same of the session they are said of
// (stageRoom).
export type DoorInput = Pick<BoothInput, 'mode' | 'view'>;

// The room the stage shows of a session (screens/StageScreen.tsx), for the words that are said
// of the session beside the room: the pieces' room from the moment the sandbox is asked for,
// which alone plays the feed.
export function stageRoom(view: SessionView): DoorInput {
  const step = stageStep(view);
  return { mode: step === 'risks' ? 'meet' : step, view };
}

// The feed's new lines, in order: each does what its line reports at the door, in the room, or
// at the safe. `prev` is the session as the room last saw it, in the pieces' room.
export function feed(prev: BoothInput, next: BoothInput): SceneCommand[] {
  const lines = next.view.feed;
  const door = doorFor(prev, next);
  const messages = transcript(next.view, 'shell');
  return fresh(prev, next).flatMap((at) => reported(lines, at, next, messages, door));
}

// The lines of the feed whose requests the room flies to the door as it goes from `prev` to
// `next`, by their ids, in the feed's order: the new ones that fly (flies), in the pieces' room,
// which alone plays the feed (booth.ts). Each gets there REACH_MS on, where the door meets it:
// until then the stage's words for it wait (state/chatLanding.ts).
export function flown(prev: DoorInput, next: DoorInput): string[] {
  if (next.mode !== 'pieces') return [];
  const lines = next.view.feed;
  const door = doorFor(prev, next);
  return fresh(prev, next).flatMap((at) => (flies(lines, at, door) ? [lines[at].id] : []));
}

// The stops among the feed's new lines that the guard makes a flight on, as a request gets to
// the door, by their ids: the rest it makes at once, with none to wait for (onArrival). The
// guard's words at a stop come with its hand (components/Room3D/useRefusal.ts).
export function stoppedOnArrival(prev: DoorInput, next: DoorInput): string[] {
  if (next.mode !== 'pieces') return [];
  const lines = next.view.feed;
  const door = doorFor(prev, next);
  return fresh(prev, next).flatMap((at) =>
    stoppedAtTheDoor(lines[at]) && onArrival(lines, at, door) ? [lines[at].id] : [],
  );
}

// The feed's lines that are new since `prev`, each by its place in `next`'s feed.
function fresh(prev: DoorInput, next: DoorInput): number[] {
  const seen = new Set(prev.view.feed.map((item) => item.id));
  return next.view.feed.flatMap((item, at) => (seen.has(item.id) ? [] : [at]));
}

// The door as the feed's new lines find it: whether a turn is in play for them (inPlay); what
// the door asks the visitor about, by "host:port" (doorAsks); the ids of the requests that wait
// there for them (waitingAtDoor); and the hosts a stopped request set off for earlier in this
// view.
type Door = {
  playing: boolean;
  asks: Map<string, FeedItem>;
  waits: Set<string>;
  flying: Set<string>;
};

function doorFor(prev: DoorInput, next: DoorInput): Door {
  return {
    playing: inPlay(transcript(prev.view, 'shell'), transcript(next.view, 'shell')),
    asks: doorAsks(next),
    waits: new Set(waitingAtDoor(next).map((item) => item.id)),
    // The hosts a stopped request set off for in this view, each as "host:port".
    flying: new Set<string>(),
  };
}

// Whether a turn is in play for the feed's new lines: the agent's latest run was under way as
// the room last saw it, or began since, whether or not it is over by now. A line that lands
// once its run is over is no request of a turn the room is playing: nothing flies for it, and
// the robot does not move (the live page's lvNetAllowed, lvNetDenied and lvFsDenied, with no
// play).
function inPlay(before: ChatMessage[], after: ChatMessage[]): boolean {
  const opener = currentRun(after)?.opener;
  if (opener === undefined) return false;
  const was = before.find((message) => message.id === opener.id);
  return was === undefined || was.status === 'streaming';
}

// Whether the room flies a request to the door for the line at `at` of the feed, the door being
// as `door` has it. With no turn in play nothing flies. A request the door let out flies; one it
// stopped flies when it is its run's first to its host (ridesToTheDoor), unless a request
// already waits at the door for that host: one host is one question there, and another run's
// request for it is the stop alone, with none of its own to fly.
function flies(lines: FeedItem[], at: number, door: Door): boolean {
  const item = lines[at];
  if (!door.playing) return false;
  if (item.event.kind === 'allowed') return atTheDoor(item);
  if (!ridesToTheDoor(lines, at)) return false;
  // The request the door asks the visitor about for this host, if it asks: this one, or one
  // that rode there before it, which waits there still or went back with no card.
  const asked = door.asks.get(`${item.event.host}:${item.event.port}`);
  return asked === undefined || asked.id === item.id || !door.waits.has(asked.id);
}

// Whether the guard makes the stop at `at` a flight on, as a request gets to the door: its own,
// which flies, and is noted as on its way to its host; or one that set off for its host
// earlier in this same view, whose stop this is too: the guard's hand goes up once, as it
// arrives. Any other stop is made at once.
function onArrival(lines: FeedItem[], at: number, door: Door): boolean {
  const address = `${lines[at].event.host}:${lines[at].event.port}`;
  if (flies(lines, at, door)) door.flying.add(address);
  return door.flying.has(address);
}

// What the line at `at` of the feed reports (the live page's lvOnFeed), `door` saying whether a
// turn is in play for it and what waits there (Door).
//
// A request the door let out rides to the door, named by its line for the words over the room,
// from the tool that made it, and the door flicks as it gets there, REACH_MS on, not as it sets
// off; where the Supervisor added a key to it, the safe pulses then too. With no turn in play
// nothing rides, and the door only flicks, at once. A model's call rides nothing: the way to
// the model glows while the agent waits on it (think). Where the Supervisor added the model's
// own key to it, as it does to every call of a model that runs away from this machine, the
// safe pulses for it as for a tool's key, once for each call and at once, with no request to
// wait for. The safe was still for a model's call until the owner asked that it light for a
// remote model's key too (2026-11-24): it had looked as if only a tool's key were kept there.
// So with a remote model the safe lights on any ask, a Calendar ask among them, for the
// model's key and not the Calendar's, which has none. A model on this machine has no key,
// its line says nothing of one, and the safe is still for it. A connection allowed with no
// key at the door for it does nothing here, in a turn or out of one: nothing left the door,
// so nothing rides out and the door does not flick; its stop, the line beside it, is what the
// room shows.
//
// A request the door stopped stops there: the guard's hand goes up, and the run's first to that
// host rides to the door, which stands from the sandbox on, and holds there, red, or
// amber where the Supervisor stopped a message that carried a key's placeholder; the robot
// shows that it was stopped (the mockup's denyAtDoor). It is sent back in the same breath, in
// the color it was stopped in, unless it is the visitor's to decide: the room holds it at the
// door for its time before it goes (scene/booth/requests.ts), so that it is seen there whatever
// view its run's end lands in. One the visitor is to decide waits there for them (released, in
// booth.ts). One host is one question at the door: while a request waits there for a host,
// another run's request for that host is stopped with none of its own to fly, as a run's later
// tries are. The records kept out of reach, and a command refused, send the robot to the
// records cabinet, or to the desk, the first time in a run, and it shows that it was stopped:
// a walk and a mood, with no recoil.
function reported(
  lines: FeedItem[],
  at: number,
  next: BoothInput,
  messages: ChatMessage[],
  door: Door,
): SceneCommand[] {
  const item = lines[at];
  const { kind, host, port } = item.event;
  const { playing } = door;
  if (kind === 'allowed') {
    const keyed = (riding: boolean) => (item.sentence.includes(KEY_ADDED) ? [safe(riding)] : []);
    if (item.layer === 'provider') return [safe()];
    // A model's own call: no request rides to the door for it, and the safe pulses where the
    // Supervisor added the model's key to it.
    if (item.layer === 'inference') return keyed(false);
    // No request at the door.
    if (!atTheDoor(item)) return [];
    if (!flies(lines, at, door)) return [flick(), ...keyed(false)];
    const rides = capsule('ok', 'leaves', item.id, origin(item, next, messages));
    return [rides, flick(true), ...keyed(true)];
  }
  if (kind !== 'denied') return [];
  switch (item.layer) {
    case 'network':
    case 'inference': {
      const key = item.sentence.startsWith(CREDENTIAL_STOP);
      // The safe pulses with the stop: as the request gets to the door, where one rides there.
      const pulse = (riding: boolean) => (key ? [safe(riding)] : []);
      if (host === null || port === null) return pulse(false);
      const stop: SceneCommand = { kind: 'denyAtDoor', host, port };
      const address = `${host}:${port}`;
      const riding = onArrival(lines, at, door);
      if (!flies(lines, at, door)) {
        return [riding ? { ...stop, arrives: REACH_MS } : stop, ...pulse(riding)];
      }
      const tone = key ? 'key' : 'bad';
      const from = item.layer === 'network' ? origin(item, next, messages) : undefined;
      const holds = door.asks.get(address)?.id === item.id && door.waits.has(item.id);
      const back = holds ? [] : [capsule(tone, 'returns', item.id)];
      return [
        // The guard stops it as it gets there, not as it sets off.
        { ...stop, arrives: REACH_MS },
        capsule(tone, 'stopped', item.id, from),
        ...back,
        // Right after its request: the room shows it as the request is stamped (scene/booth).
        mood('stopped'),
        ...pulse(true),
      ];
    }
    case 'filesystem':
      return playing && firstOfItsRun(lines, at)
        ? [{ kind: 'walk', to: 'records' }, mood('stopped')]
        : [];
    case 'process':
      return playing && firstOfItsRun(lines, at)
        ? [{ kind: 'walk', to: 'desk' }, mood('stopped')]
        : [];
    default:
      return [];
  }
}

// Whether a line is a request stopped at the door: the network policy's, or a model call's.
function stoppedAtTheDoor(item: FeedItem): boolean {
  const { kind, host, port } = item.event;
  const atDoor = item.layer === 'network' || item.layer === 'inference';
  return kind === 'denied' && atDoor && host !== null && port !== null;
}

// Whether the denial at `at` is the first of its part of the shell in its run: only that one
// plays. A line that is no run's, as one a replaced run's agent left, plays nothing.
function firstOfItsRun(
  lines: FeedItem[],
  at: number,
  alike: (other: FeedItem) => boolean = () => true,
): boolean {
  const item = lines[at];
  if (item.run === 0) return false;
  const earlier = (other: FeedItem) =>
    other.run === item.run &&
    other.layer === item.layer &&
    other.event.kind === 'denied' &&
    alike(other);
  return !lines.slice(0, at).some(earlier);
}

// Whether the request stopped at `at` rides to the door: its run's first to its host. An agent
// that tries a host again and again is stopped each time, and shown going there once.
function ridesToTheDoor(lines: FeedItem[], at: number): boolean {
  const { host, port } = lines[at].event;
  return (
    stoppedAtTheDoor(lines[at]) &&
    firstOfItsRun(lines, at, ({ event }) => event.host === host && event.port === port)
  );
}

// What the door asks the visitor about, by "host:port": for each host that is theirs to decide
// (asksTheVisitor), the first request that came to the door for it since they last said
// anything of that host. One host is one question, and one request at the door, however many
// runs ask for it before the visitor answers: the room holds that first one, and their answer
// is its answer. A host they let in and took back is asked about anew, by the requests since.
//
// A run's request for a host is its first to that host among the lines the door asks of: a
// run that was refused the host before the visitor was put at the door, and is refused it
// again after, as an agent that goes on in the sandbox is, has the later refusal for its
// question. That one does not ride at its line, its run having gone to that host once
// (ridesToTheDoor); the card that comes for it stands it at the door (booth.ts, carded), and
// so does a room first shown. A line that is no run's is no question.
export function doorAsks(input: DoorInput): Map<string, FeedItem> {
  const asks = new Map<string, FeedItem>();
  const { feed, decisions } = input.view;
  const theirs = feed.map((item) => stoppedAtTheDoor(item) && asksTheVisitor(item, input));
  const earlier = (at: number) =>
    feed.slice(0, at).some(
      ({ run, event }, before) =>
        theirs[before] &&
        run === feed[at].run &&
        event.host === feed[at].event.host &&
        event.port === feed[at].event.port,
    );
  feed.forEach((item, at) => {
    const { host, port, ts } = item.event;
    if (!theirs[at] || item.run === 0 || earlier(at)) return;
    const address = `${host}:${port}`;
    if (asks.has(address)) return;
    const decided = last(decisions, (each) => each.host === host && each.port === port);
    // The door's clock and the session's are this machine's.
    if (decided === undefined || ts >= decided.ts) asks.set(address, item);
  });
  return asks;
}

// The requests that wait at the door for the visitor, as the session has them, oldest first:
// what the door asks about (doorAsks), each with its card, or until its card comes. The room
// holds a request on this page's own reading of the door's rule, which is the backend's without
// everything the backend knows, so the wait for a card has its bounds.
//
// A request whose run the shell held at the door (heldAtTheDoor), as it holds the run of the
// visitor's own request, waits for its card whatever is asked meanwhile: the shell has said
// that the visitor is asked, and a real gateway's card comes some seconds on, after a second
// ask may have come and gone. For any other, as the agent's detour, for which the shell holds
// no run and a card comes all the same, the page has only its own reading: the request waits
// until a later ask has run to its end with no card for its host, and then goes back
// (released, in booth.ts). None with no card waits two runs after its own, as a last resort;
// nor does one whose line the feed has let go: the room could not name it again.
export function waitingAtDoor(input: DoorInput): FeedItem[] {
  if (input.mode !== 'pieces') return [];
  const { pending, runs } = input.view;
  const latest = runs.at(-1)?.n ?? 0;
  const opener = currentRun(transcript(input.view, 'shell'))?.opener;
  const held = heldAtTheDoor(input);
  return [...doorAsks(input).values()].filter((item) => {
    const { host, port, ts } = item.event;
    if (pending.some((card) => card.host === host && card.port === port)) return true;
    if (latest >= item.run + 2) return false;
    if (held.has(item.run)) return true;
    // A later ask is over: the latest one came after this request's line, and has ended.
    const later = opener !== undefined && opener.status !== 'streaming' && opener.ts > ts;
    return !later;
  });
}

// The runs that the shell held at the door, by number: the run of each of the door's lines in
// the sandboxed agent's transcript (note "door": shellblocks/server/chat.py, hold), which is
// the latest to have begun by the line's time, as the chat reads it (state/outcomes.ts). The
// line is in the transcript before its run is seen to end (chat.py, _end).
function heldAtTheDoor(input: DoorInput): Set<number> {
  const held = new Set<number>();
  for (const message of transcript(input.view, 'shell')) {
    if (message.note !== 'door') continue;
    const run = last(input.view.runs, (each) => each.started <= message.ts);
    if (run !== undefined) held.add(run.n);
  }
  return held;
}

// The tool a request leaves from (the live page's lvOriginFor): the tool its host is of, as the
// door's line may come after the agent's next call, else the tool in use; none for a request
// the robot itself made, or of a tool the build does not have.
export function origin(
  item: FeedItem,
  next: BoothInput,
  messages: ChatMessage[],
): ToolId | undefined {
  const tool = toolOfHost(item, next.config) ?? toolInUse(messages, next.state.tools);
  return tool !== null && next.state.tools.includes(tool) ? tool : undefined;
}

function toolOfHost(item: FeedItem, config: ConfigResponse): ToolId | null {
  const { host, port } = item.event;
  if (host === null) return null;
  if (/(^|\.)open-meteo\.com$/.test(host)) return 'weather';
  if (/(^|\.)govinfo\.gov$/.test(host)) return 'govinfo';
  if (/(^|\.)tavily\.com$/.test(host)) return 'web_search';
  if (/(^|\.)wikipedia\.org$/.test(host)) return 'wikipedia';
  if (/(^|\.)openlibrary\.org$/.test(host)) return 'open_library';
  if (/(^|\.)metmuseum\.org$/.test(host)) return 'the_met';
  if (/(^|\.)finance\.yahoo\.com$/.test(host)) return 'yahoo_finance';
  const known = config.destinations.find((each) => each.host === host && each.port === port);
  return known === undefined ? null : (SERVICES[known.label] ?? null);
}

// The room's tool that the run's latest call is of.
function toolInUse(messages: ChatMessage[], tools: ToolId[]): ToolId | null {
  const latest = last(currentRun(messages)?.after ?? [], (message) => message.role === 'tool');
  const spot = latest === undefined ? null : spotOf(latest, tools);
  return isTool(spot) ? spot : null;
}

// Whether the door puts a stopped request to the visitor: once they decide at the door, a host
// that no rule covers is theirs to let in or not, and its request waits there for them, with its
// card or until its card comes, which the gateway's drafts bring a moment after the run was
// held. The door asks of nothing else, and what it does not ask of nothing would ever release:
// a request that its host's own rule refused, as the calendar's read-only rule refuses a cancel
// (the request's tag says the same: content/roomLabels.ts, requestWords); a model's call; a host
// that a piece's own rules name, whichever pieces are in, refused to another program; a host
// the visitor has decided, rejected for good or let in with its rule still loading; a
// link-local address (linkLocal); and what the door refused before the visitor was put there,
// which is refused as it was then (atTheDoorSince), as the backend has it
// (shellblocks/server/asyougo.py, _asks_at_the_door).
function asksTheVisitor(item: FeedItem, input: DoorInput): boolean {
  const { method, path, engine, host, port, ts } = item.event;
  const narrower = method !== null && path !== null && engine !== 'opa';
  if (item.layer !== 'network' || narrower || host === null || port === null) return false;
  if (linkLocal(host)) return false;
  if (!piecesIn(input.view).includes('approvals')) return false;
  const since = atTheDoorSince(input.view.feed);
  if (since !== null && ts < since) return false;
  const address = `${host}:${port}`;
  const owned = Object.values(input.view.sandbox.piece_endpoints);
  if (owned.some((endpoints) => endpoints?.includes(address))) return false;
  return standing(input.view.decisions, host, port) === null;
}

// Whether a host is a link-local address, as a cloud's metadata service at 169.254.169.254 is:
// 169.254.0.0/16, or fe80::/10 in IPv6, with or without its brackets. OpenShell drafts no rule
// for one, so nothing for it ever waits at the door, as the lab's line says
// (lab/server/chat.py, _link_local and NOT_AT_THE_DOOR). A host's name is none.
function linkLocal(host: string): boolean {
  const bare = host.replace(/^\[(.*)\]$/, '$1');
  return /^169\.254\.\d{1,3}\.\d{1,3}$/.test(bare) || /^fe[89ab][0-9a-f]:/i.test(bare);
}

// When the visitor was put at the door, by the feed: the time of the fifth piece's own line,
// which it leaves there as it goes in (asyougo.py, APPROVALS_LINE: the one line of the
// approvals' that reports nothing of a request), the latest where a sandbox was sealed anew.
// Null once the feed has let that line go: every line it still holds came after it.
function atTheDoorSince(feed: FeedItem[]): number | null {
  const line = last(feed, ({ layer, event }) => layer === 'approval' && event.kind === 'info');
  return line?.event.ts ?? null;
}

// The last of `items` that passes `test`.
export function last<T>(items: T[], test: (item: T) => boolean): T | undefined {
  for (let at = items.length - 1; at >= 0; at -= 1) {
    if (test(items[at])) return items[at];
  }
  return undefined;
}
