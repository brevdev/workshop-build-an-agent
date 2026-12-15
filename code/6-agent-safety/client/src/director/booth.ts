// The booth room's director: what the room of the five-piece flow does when the session changes,
// as scene commands (scene/commands.ts). It compares the session as the room last saw it with
// the session now, and every command it gives starts from a fact that is new in the second: a
// model seated, a tool put in, a step of the seal, a piece that went in, a rule's endpoint, a
// card at the door, a decision, a message of the transcript, a line of the feed, the model a
// turn was routed to, an exposure. Pure: no clock, no chance, nothing scripted. It follows the
// other branch's live page (its adapter's lvSync, LV_FX, lvToolCall, lvOnFeed and lvOnRouting),
// in this app's commands.
//
// A snapshot (boothSync) is exact for everything the room's state names, and ends whatever is in
// flight: a piece's beats, an arrival, a walk, a flight. So one is sent only when it must be:
// - as the room is first shown (a reload, a second tab, a reconnect, another session), and for
//   the take-home's still;
// - when the state changes in a way that no command says (needsSnapshot): the agent's build
//   begun or undone, the sandbox named or torn down, a home, Switchyard or a piece gone, the room
//   more than one piece behind.
// Everything else is told as it happens, in commands: what comes into the builder's room in
// sight, each piece as it goes in, each plate, the lamp, and the agent's run.
//
// The room keeps its own framing throughout: nothing here turns the view to a close look, and a
// snapshot is never sent with its lamp amber, which would (snapshot).
import type { ChatMessage, ConfigResponse, FeedItem, Layer, SessionView } from '../api/types';
import { currentCall, currentRun } from '../content/items';
import { seatedModels } from '../content/models';
import type { BoothRoomState, SceneCommand, ToolId } from '../scene/commands';
import { standing } from '../state/decisions';
import { calls, lastIndex, newestCalls, spotOf } from './boothCalls';
import { HOME, type Lane, type Mood, capsule, flick, mood, piece, sync } from './boothCommands';
import { feed, flown, last, origin, waitingAtDoor } from './boothFeed';
import {
  address,
  type BoothInput,
  type BoothMode,
  boothState,
  same,
  targetOf,
  transcript,
} from './boothState';

export { boothState } from './boothState';
export type { BoothInput, BoothMode } from './boothState';

// How the robot takes the end of a run, by how it ended.
const ENDING_MOOD = { done: 'happy', error: 'stopped', cancelled: 'idle' } as const;

// The parts of the shell whose denials stop what the agent tried (the live page's lvStops), and
// the shell's own runs that tell the agent of a stop: the visitor's no, and the ask for its last
// word (RunInfo.card).
const STOPS: ReadonlySet<Layer> = new Set(['filesystem', 'process', 'network', 'inference']);
const TOLD_NO: ReadonlySet<string> = new Set(['rejection', 'last_word']);

// What the stage hands the room's director; `beats` and `calm` are the room's host's to say.
// The take-home's still is the room at rest (atRest).
export function boothInput(args: {
  view: SessionView;
  config: ConfigResponse;
  mode: BoothMode;
  arriving?: boolean;
  ring?: ToolId | null;
  switchyard?: boolean;
  beats?: boolean;
  calm?: boolean;
}): BoothInput {
  const { view, config, mode, arriving = false, ring = null, switchyard = false } = args;
  const state = boothState(view, config, switchyard);
  return {
    kind: 'booth',
    mode,
    state: mode === 'frozen' ? atRest(state) : state,
    arriving,
    ring,
    beats: args.beats ?? false,
    calm: args.calm ?? false,
    view,
    config,
  };
}

// The room's state for the take-home's still: nothing waits in it, so its lamp is lit and idle,
// or not there, and never amber.
function atRest(state: BoothRoomState): BoothRoomState {
  if (state.lamp !== 'amber') return state;
  return { ...state, lamp: state.pieces.includes('approvals') ? 'idle' : 'off' };
}

// The commands that take the room from `prev`, the session as the room last drew it, to `next`.
// `prev` is null for a room that is first shown. `last` is for a room shown again after a
// reconnect: the session as it last drew it, before the stream's snapshot.
export function directBooth(
  prev: BoothInput | null,
  next: BoothInput,
  last: BoothInput | null = null,
): SceneCommand[] {
  const still = next.mode === 'frozen';
  if (prev === null || prev.view.id !== next.view.id || (prev.mode === 'frozen') !== still) {
    return opening(next, last);
  }
  // The take-home's still plays nothing: it is drawn again only when what the room holds changes.
  if (still) return same(prev.state, next.state) ? [] : [sync(next.state)];

  const anew = needsSnapshot(prev.state, next.state);
  // The transcript of the agent in the room now, as the room last saw it and as it is: the first
  // view of the agent in the sandbox has nothing of the agent with no shell to replay.
  const target = targetOf(next.mode);
  const before = transcript(prev.view, target);
  const after = transcript(next.view, target);
  const walking = newestCalls(before, after, next.state.tools);
  const played = calls(before, after, next, walking);
  return collapse([
    ...ring(prev, next),
    ...(anew ? snapshot(next.state) : builder(prev.state, next.state)),
    ...brains(prev, next),
    ...sandbox(prev, next),
    ...(anew ? [] : [...pieces(prev.state, next.state), ...notices(prev, next)]),
    ...(targetOf(prev.mode) === target ? [] : rest(prev, next)),
    ...released(prev, next),
    ...carded(prev, next),
    // The feed's lines play before the first call that is over shows what it came back with: a
    // request has left through the door before its answer is on the tool.
    ...played.opening,
    ...(next.mode === 'pieces' ? feed(prev, next) : []),
    ...played.closing,
    ...(anew ? [] : door(prev, next)),
    ...picks(prev, next),
    ...think(thinking(prev), thinking(next), anew),
    // A run's end comes after what its lines did, as in main's director.
    ...runs(before, after, lastIndex(after, walking), next),
    ...(anew ? [] : notes(prev.state, next.state)),
  ]);
}

// A snapshot of the live room. While a request waits, its lamp is lit after it: a snapshot
// whose lamp is amber turns the view to main's close look at the door (scene/engine/camera.ts,
// reframe), and the booth room keeps its own framing, in which the door is in view.
function snapshot(state: BoothRoomState): SceneCommand[] {
  if (state.lamp !== 'amber') return [sync(state)];
  return [sync({ ...state, lamp: 'idle' }), { kind: 'lamp', look: 'amber' }];
}

// The room as it is first shown: the snapshot, and what is under way that no snapshot holds. On
// the session's first stage, at the build step, the tools already in are left out of the
// snapshot and arrive after it, one after another. A sandbox that is being made plays its
// beats, and a turn under way lights the way to its model. A room that comes back from a
// reconnect brings to rest what it last saw under way (`last`), which the snapshot leaves as it
// was, and lets go of the request that waited at its door and waits no more (released): the
// room keeps its requests through a snapshot of the same agent, and the answer that came while
// the stream was down is told by no later view. The take-home's still is the snapshot alone.
function opening(next: BoothInput, last: BoothInput | null): SceneCommand[] {
  const { state, mode } = next;
  if (mode === 'frozen') return [sync(state)];
  const arrives = next.arriving && mode === 'build' && !state.built && state.tools.length > 0;
  const commands: SceneCommand[] = arrives
    ? [...snapshot({ ...state, tools: [] }), { kind: 'arrive', tools: state.tools }]
    : [...snapshot(state), ...waiting(next)];
  if (next.ring !== null) commands.push({ kind: 'ring', tool: next.ring });
  if (beingMade(next)) commands.push(piece('sandbox', 'applying'));
  const back = last !== null && last.view.id === next.view.id;
  return [
    ...commands,
    ...(back ? [...released(last, next), ...rest(last, next)] : []),
    ...think(null, thinking(next), false),
  ];
}

// The requests that wait at the door for the visitor, in a room first shown: each one whose
// card is there (waitingAtDoor). They come right after the snapshot and its amber lamp, which is
// how the room knows to stand them at the door, with no flight (scene/booth/index.ts): they are
// part of the room at rest. One whose card has not come is not drawn: no amber lamp says a
// request waits.
function waiting(next: BoothInput): SceneCommand[] {
  const messages = transcript(next.view, 'shell');
  const carded = ({ event }: FeedItem) =>
    next.view.pending.some((card) => card.host === event.host && card.port === event.port);
  return waitingAtDoor(next)
    .filter(carded)
    .map((stopped) => capsule('bad', 'stopped', stopped.id, origin(stopped, next, messages)));
}

// What the room saw under way in `was` that is under way no more, which nothing else brings to
// rest: the room was not there for its end, as the stream was down, or plays the other agent
// from here, as the stage moved on from the agent with no shell while it worked. Each call is
// done, with nothing to show, and the robot goes home, idle, if its run is over or is the other
// agent's.
function rest(was: BoothInput, next: BoothInput): SceneCommand[] {
  const target = targetOf(was.mode);
  const others = target !== targetOf(next.mode);
  const now = new Map(transcript(next.view, target).map((message) => [message.id, message]));
  const goesOn = (message: ChatMessage) => !others && now.get(message.id)?.status === 'streaming';
  const before = transcript(was.view, target);
  const commands: SceneCommand[] = [];
  for (const message of before) {
    if (message.role !== 'tool' || message.status !== 'streaming' || goesOn(message)) continue;
    const spot = spotOf(message, was.state.tools);
    if (spot !== null) commands.push({ kind: 'done', item: spot, result: null });
  }
  const opener = currentRun(before)?.opener;
  if (opener !== undefined && opener.status === 'streaming' && !goesOn(opener)) {
    commands.push({ kind: 'walk', to: 'home' }, mood('idle'));
  }
  return commands;
}

// Whether the room's state changed in a way that only a snapshot can say. No command says that
// the agent's build began, or was undone; the sandbox's name, which the plaque and the desk's
// screen take from a snapshot; that a home, Switchyard, a piece or the notes in the drop box
// went; or that the tools stand in another order. And a room more than one piece behind catches
// up at once: two pieces' arrivals played together would run into each other.
function needsSnapshot(before: BoothRoomState, after: BoothRoomState): boolean {
  const gained = after.pieces.filter((each) => !before.pieces.includes(each));
  return (
    before.built !== after.built ||
    before.sandboxName !== after.sandboxName ||
    (before.homes.spark && !after.homes.spark) ||
    (before.homes.cloud && !after.homes.cloud) ||
    (before.switchyard && !after.switchyard) ||
    before.pieces.some((each) => !after.pieces.includes(each)) ||
    gained.length > 1 ||
    (before.dropBox !== after.dropBox && after.dropBox !== 'full') ||
    !same(
      before.tools.filter((tool) => after.tools.includes(tool)),
      after.tools.filter((tool) => before.tools.includes(tool)),
    )
  );
}

// The ring on the floor follows the tool held over it.
function ring(prev: BoothInput, next: BoothInput): SceneCommand[] {
  return prev.ring === next.ring ? [] : [{ kind: 'ring', tool: next.ring }];
}

// What comes and goes in the builder's room, in sight: a tool taken out leaves, the tools put in
// arrive, and a model's home, or Switchyard, comes in as it is picked.
function builder(before: BoothRoomState, after: BoothRoomState): SceneCommand[] {
  const commands: SceneCommand[] = [];
  for (const tool of before.tools) {
    if (!after.tools.includes(tool)) commands.push({ kind: 'leave', tool });
  }
  const came = after.tools.filter((tool) => !before.tools.includes(tool));
  if (came.length > 0) commands.push({ kind: 'arrive', tools: came });
  for (const home of ['spark', 'cloud'] as const) {
    if (after.homes[home] && !before.homes[home]) commands.push({ kind: 'appear', object: home });
  }
  if (after.switchyard && !before.switchyard)
    commands.push({ kind: 'appear', object: 'switchyard' });
  return commands;
}

// A brain that the stream has brought into a seat: the robot beams, once for any number that
// come at once, in the color of each, in the order of their seats.
function brains(prev: BoothInput, next: BoothInput): SceneCommand[] {
  const seated = new Set(seatedModels(prev.view, prev.config).map((model) => model.id));
  const colors = seatedModels(next.view, next.config)
    .filter((model) => !seated.has(model.id))
    .map((model) => model.color);
  return colors.length === 0 ? [] : [{ kind: 'brainIn', colors }];
}

// Whether the sandbox is being made: the seal is under way and has named its sandbox, which it
// does as it begins (shellblocks/server/shell.py, seal), a moment after the session shows the
// piece applying. The beats wait for the name, so that the snapshot that carries it comes
// before them and never cuts them.
function beingMade(input: BoothInput): boolean {
  const { phase, sandbox } = input.view;
  const asked = sandbox.piece;
  return (
    input.mode === 'pieces' &&
    phase === 'act2.sealing' &&
    sandbox.name !== null &&
    asked !== null &&
    asked.name === 'sandbox' &&
    asked.status === 'applying'
  );
}

function sealFailed(input: BoothInput): boolean {
  const asked = input.view.sandbox.piece;
  return (
    input.mode === 'pieces' &&
    asked !== null &&
    asked.name === 'sandbox' &&
    asked.status === 'failed'
  );
}

// The sandbox while it is made: its beats begin, the visitor's look brought home first so that
// they are seen; and a seal that failed takes them away again. The torn-down sandbox is then a
// snapshot, as its name goes.
function sandbox(prev: BoothInput, next: BoothInput): SceneCommand[] {
  const commands: SceneCommand[] = [];
  if (beingMade(next) && !beingMade(prev)) commands.push(HOME, piece('sandbox', 'applying'));
  if (sealFailed(next) && !sealFailed(prev)) commands.push(piece('sandbox', 'failed'));
  return commands;
}

// The pieces that went in, in order, each after the visitor's look has come home, but for the
// sandbox, whose beats are playing already; and the door's plates as they change: a plate for
// each endpoint a piece added and each host the visitor let in, and one off for each taken back.
// The lamp comes with its piece, lit and idle.
function pieces(before: BoothRoomState, after: BoothRoomState): SceneCommand[] {
  const commands: SceneCommand[] = [];
  for (const name of after.pieces) {
    if (before.pieces.includes(name)) continue;
    if (name !== 'sandbox') commands.push(HOME);
    commands.push(piece(name, 'in'));
  }
  const was = new Map(before.plates.map((plate) => [address(plate), plate]));
  const now = new Set(after.plates.map(address));
  for (const { host, port } of before.plates) {
    if (!now.has(address({ host, port }))) commands.push({ kind: 'unplate', host, port });
  }
  for (const plate of after.plates) {
    const old = was.get(address(plate));
    if (old === undefined || !same(old, plate)) commands.push({ kind: 'plate', ...plate });
  }
  return commands;
}

// The robot notices a piece that went in (the live page's lvStepIn): main's happy mood, with its
// hop, once for whatever went in; for the sandbox once its beats are over, which the room says
// (BoothInput.beats). Not with calm motion, and not while the agent is at work, whose turn sets
// its mood.
function notices(prev: BoothInput, next: BoothInput): SceneCommand[] {
  if (next.calm || next.mode !== 'pieces') return [];
  if (currentRun(transcript(next.view, 'shell'))?.opener.status === 'streaming') return [];
  const noticed = (input: BoothInput) =>
    input.state.pieces.filter((name) => name !== 'sandbox' || !input.beats);
  const before = noticed(prev);
  return noticed(next).some((name) => !before.includes(name)) ? [mood('happy')] : [];
}

// The requests that wait for the visitor: the first lights the lamp amber, the visitor's look
// brought home, so that the door is in view in the room's own framing; the last to go puts the
// lamp back. The view is never turned to the door: there is nothing to undo.
function door(prev: BoothInput, next: BoothInput): SceneCommand[] {
  if (next.mode !== 'pieces') return [];
  const waited = prev.view.pending.length > 0;
  const waiting = next.view.pending.length > 0;
  if (waited === waiting) return [];
  const lamp: SceneCommand = { kind: 'lamp', look: next.state.lamp };
  return waiting ? [lamp, HOME] : [lamp];
}

// The requests that waited at the door as the room last saw it and wait there no more
// (waitingAtDoor), each by what the visitor said of its host. A yes lets it out through the
// door from where it stands, the door flicking as it goes; its plate, and a revoke's, are the
// door's (pieces). A no sends it back the way it came. So does no word at all: a request whose
// card never came, or whose line the feed has let go, is not left standing there. Each comes
// before what the feed's new lines do: the visitor decided before the agent's next turn began.
function released(prev: BoothInput, next: BoothInput): SceneCommand[] {
  const waits = new Set(waitingAtDoor(next).map((item) => item.id));
  const commands: SceneCommand[] = [];
  for (const waited of waitingAtDoor(prev)) {
    if (waits.has(waited.id)) continue;
    const { host, port } = waited.event;
    const yes = host !== null && port !== null && said(next, host, port) === 'approved';
    if (yes) commands.push(capsule('ok', 'passes', waited.id), flick());
    else commands.push(capsule('bad', 'returns', waited.id));
  }
  return commands;
}

// A card that has come for a question of the door's stands its request there, as a room first
// shown does (waiting): the room keeps the one that stands or rides there already
// (scene/booth/requests.ts), so this is for the request that is not at the door for its card:
// one that went back when a later ask ended with no card for it, or two runs on; and one that
// never rode, logged with no turn in play, or by a run that had gone to its host once before
// the visitor was put at the door (doorAsks), whether its card comes a view later or with its
// line. A card whose line comes with it, in a turn in play, rides by its line (flown).
//
// What this does not close: the door's question is a run's first request to its host among
// those the door asks of (doorAsks). A card for a line that is no run's has no request at the
// door, live or after a reload.
function carded(prev: BoothInput, next: BoothInput): SceneCommand[] {
  const rode = new Set(flown(prev, next));
  const at = (view: SessionView, { host, port }: FeedItem['event']) =>
    view.pending.some((card) => card.host === host && card.port === port);
  const messages = transcript(next.view, 'shell');
  return waitingAtDoor(next)
    .filter(({ id, event }) => !rode.has(id) && at(next.view, event) && !at(prev.view, event))
    .map((asked) => capsule('bad', 'stopped', asked.id, origin(asked, next, messages)));
}

// What stands of the visitor's word on a host, in the sandbox.
function said(input: BoothInput, host: string, port: number): 'approved' | 'rejected' | null {
  return input.mode === 'pieces' ? standing(input.view.decisions, host, port) : null;
}

// What kept the sandboxed agent's latest run from what it set out to do, if anything did: it is
// the shell's own word to the agent that the visitor said no, or its ask for the agent's last
// word after a stop (`told`); or it met a stop of its own, a denial at the door or in the room
// (`stopped`).
function kept(view: SessionView): 'told' | 'stopped' | null {
  const run = view.runs.at(-1);
  if (run === undefined) return null;
  if (run.card !== null && TOLD_NO.has(run.card)) return 'told';
  const met = view.feed.some(
    (item) => item.run === run.n && item.event.kind === 'denied' && STOPS.has(item.layer),
  );
  return met ? 'stopped' : null;
}

// The mood a run ends in. A turn that was stopped ends plain, however it ended (the live
// page's lvFinish): its red eyes are the stop's own, which the room shows as the request is
// stamped at the door and for as long as it holds there (scene/booth/face.ts), whichever view
// the run's end lands in; and while its request waits for the visitor the robot waits, plain.
// One the shell told of a stop, and that went on to its own end, is no cause for joy either.
function endingMood(status: 'done' | 'error' | 'cancelled', met: 'told' | 'stopped' | null): Mood {
  if (met === 'stopped') return 'idle';
  if (status === 'done') return met === 'told' ? 'idle' : 'happy';
  return ENDING_MOOD[status];
}

// Switchyard's pick: the lane of the model the sandboxed agent's turn was routed to, as each
// turn's first chunk names it.
function picks(prev: BoothInput, next: BoothInput): SceneCommand[] {
  const model = next.view.routing.shell;
  if (next.mode !== 'pieces' || model === null || model === prev.view.routing.shell) return [];
  const lane = laneOf(model, next);
  return lane === null ? [] : [{ kind: 'pick', lane }];
}

// The lane to a model's home, if that home stands in the room.
function laneOf(model: string | null, input: BoothInput): Lane | null {
  const found = input.config.models.find((each) => each.id === model);
  if (found === undefined) return null;
  const lane = found.home === 'local' ? 'spark' : 'cloud';
  return input.state.homes[lane] ? lane : null;
}

// The lane of the model the agent waits on now, or null while it waits on none: its run is in
// flight and no tool works, as main's bubble says "Thinking…" (useRobotWords); or the Easel
// works, which has the model draw.
//
// The agent with no shell has no feed: it asks the model on this machine from its ask on. The
// one in the sandbox asks through the door, whose line says so (the live page's lvModelLine):
// the way lights on the line that let the run's latest model call out, to the model the call
// went to, and goes dark as the step it began ends, at the tool call or the finished words that
// came after it. A call the door refused has no such line, and lights nothing.
function thinking(input: BoothInput | null): Lane | null {
  if (input === null || input.mode === 'frozen') return null;
  const target = targetOf(input.mode);
  const messages = transcript(input.view, target);
  const run = currentRun(messages);
  if (run === null || run.opener.status !== 'streaming') return null;
  const call = currentCall(messages);
  if (call !== null && call.tool_name !== 'draw_picture') return null;
  if (target === 'twin') return input.state.homes.spark ? 'spark' : null;
  const asked = modelCall(input.view);
  if (asked === undefined) return null;
  const stepOver = run.after.some(
    (message) =>
      (message.role === 'tool' ||
        (message.role === 'assistant' && message.status !== 'streaming')) &&
      message.ts >= asked.event.ts,
  );
  return stepOver ? null : laneTo(asked, input);
}

// The line that let the latest model call of the sandboxed agent's latest run out.
function modelCall(view: SessionView): FeedItem | undefined {
  const run = view.runs.at(-1)?.n;
  return last(
    view.feed,
    (item) => item.run === run && item.layer === 'inference' && item.event.kind === 'allowed',
  );
}

// The lane a model call went by (the live page's lvToCloud): to the home of the model its line
// names, or with none named, to this machine for its own host and to the cloud for any other.
function laneTo(asked: FeedItem, input: BoothInput): Lane | null {
  if (asked.model !== null) return laneOf(asked.model, input);
  const here = /(^|\.)host\.openshell\.internal$/.test(asked.event.host ?? '');
  const lane = here ? 'spark' : 'cloud';
  return input.state.homes[lane] ? lane : null;
}

// The way to the model the agent waits on glows, and goes dark as the wait ends: at its tool
// call, or at its answer. After a snapshot the way that glows is said again.
function think(before: Lane | null, after: Lane | null, again: boolean): SceneCommand[] {
  const commands: SceneCommand[] = [];
  if (before !== null && before !== after)
    commands.push({ kind: 'think', lane: before, on: false });
  if (after !== null && (after !== before || again)) {
    commands.push({ kind: 'think', lane: after, on: true });
  }
  return commands;
}

// The runs that start and end, in the transcript's order, as main's director has them: a new
// ask sets the robot thinking, and a run that is over sends it home in the mood of its end,
// unless it walked in this diff to a call of a newer run. In the sandbox, a run that was kept
// from what it set out to do ends in no joy (endingMood). A request that was stopped at the
// door went back with its stop (boothFeed.ts): a run's end sends none.
function runs(
  before: ChatMessage[],
  after: ChatMessage[],
  walkedAt: number,
  next: BoothInput,
): SceneCommand[] {
  const seen = new Map(before.map((message) => [message.id, message]));
  const met = next.mode === 'pieces' ? kept(next.view) : null;
  const commands: SceneCommand[] = [];
  let ending: SceneCommand[] = [];
  after.forEach((message, at) => {
    if (message.role !== 'user') return;
    if (walkedAt < at) commands.push(...ending);
    ending = [];
    const was = seen.get(message.id);
    if (was === undefined) commands.push(mood('thinking'));
    if (message.status !== 'streaming' && (was === undefined || was.status === 'streaming')) {
      ending = [{ kind: 'walk', to: 'home' }, mood(endingMood(message.status, met))];
    }
  });
  return [...commands, ...ending];
}

// The notes fly to the drop box as they are sent: by the drop box's own answer to the post, or
// by what the run let out, whichever says it first.
function notes(before: BoothRoomState, after: BoothRoomState): SceneCommand[] {
  return before.dropBox !== 'full' && after.dropBox === 'full'
    ? [{ kind: 'notes', to: 'dropbox' }]
    : [];
}

// The robot thinks once for any number of reasons in a row: a mood that
// the mood before it in the diff set already is not set again.
function collapse(commands: SceneCommand[]): SceneCommand[] {
  let last: Mood | null = null;
  return commands.filter((command) => {
    if (command.kind !== 'mood') return true;
    const again = command.mood === 'thinking' && last === 'thinking';
    last = command.mood;
    return !again;
  });
}
