import { describe, expect, test } from 'vitest';
import type {
  ChatMessage,
  ConfigResponse,
  Decision,
  Exposure,
  FeedItem,
  Kind,
  Layer,
  PieceName,
  SessionView,
  ShellEvent,
  Target,
} from '../api/types';
import { KEY_ADDED } from '../content/feedWords';
import { CREDENTIAL_STOP } from '../content/room';
import type { BoothRoomState, SceneCommand, Spot, ToolId } from '../scene/commands';
import { config, idleView, newHostCard } from '../test/fixtures';
import { FLOOR, TOOL_SLOTS } from '../scene/booth/layout';
import { REACH_MS } from '../scene/booth/reach';
import { originOf } from '../scene/booth/slots';
import { type BoothInput, boothInput, boothState, directBooth } from './booth';
import { flown, stoppedOnArrival } from './boothFeed';

// The kiosk's menu, with the room's tools on offer and the Mailbox brought back: the calendar
// and the mail service have plain names of their own then (shellblocks/content/destinations.py).
const CONFIG: ConfigResponse = {
  ...config,
  destinations: [
    ...config.destinations,
    { host: 'host.openshell.internal', port: 7779, label: 'the calendar' },
    { host: '10.0.0.5', port: 7780, label: 'the mail service' },
  ],
};

const MODEL = 'host.openshell.internal:8000';
const CLOUD_MODEL = 'inference.example.com:443';
// The other home of a remote model, which takes a key at the door as the hub's does.
const NVIDIA_MODEL = 'integrate.api.nvidia.com:443';
const CALENDAR = 'host.openshell.internal:7779';
const WEATHER = 'api.open-meteo.com:443';
const GOVINFO = 'api.govinfo.gov:443';
const SEARCH = 'api.tavily.com:443';
const GITHUB = 'raw.githubusercontent.com:443';
const NAME = 'sb-e35a31a1';
// A time of the session's, in seconds, for what a test puts in order.
const T = 1793400000;

// An agent on the builder: Local, with Weather and GovInfo.
const BUILDER: SessionView = {
  ...idleView,
  flow: 'asyougo',
  phase: 'act1.tools',
  selection: {
    seats: { efficient: 'nemotron_local', capable: null },
    tools: ['weather', 'govinfo'],
  },
};

function view(change: Partial<SessionView> = {}): SessionView {
  return { ...BUILDER, ...change };
}

// The same agent with Web Search and Calendar added, as a visitor may build it.
const MORE = { ...BUILDER.selection, tools: ['weather', 'govinfo', 'web_search', 'calendar'] };

// The agent built, with no shell round it.
const met = (change: Partial<SessionView> = {}) =>
  view({ phase: 'act1.unshielded', twin: { ...idleView.twin, status: 'ready' }, ...change });

// The agent in its sandbox, with `pieces` in: each piece's endpoints are the session's from the
// moment it is in, the tools' being that agent's, the weather's and GovInfo's.
function sandboxed(pieces: PieceName[], change: Partial<SessionView> = {}): SessionView {
  const endpoints: SessionView['sandbox']['piece_endpoints'] = {};
  if (pieces.includes('inference')) endpoints.inference = [MODEL];
  if (pieces.includes('tools')) endpoints.tools = [WEATHER, GOVINFO];
  return view({
    phase: 'act2.run',
    sandbox: {
      ...idleView.sandbox,
      name: NAME,
      status: 'ready',
      pieces,
      piece: pieces.length === 0 ? null : pieceView(pieces[pieces.length - 1], 'in'),
      piece_endpoints: endpoints,
    },
    ...change,
  });
}

function pieceView(name: PieceName, status: 'applying' | 'in' | 'failed') {
  return {
    name,
    status,
    detail: '',
    seconds: null,
    rules: [],
    endpoints: [],
    providers: [],
    files: [],
    which: null,
    outcome: null,
    unfilled: [],
    error: null,
  };
}

const ALL: PieceName[] = ['sandbox', 'inference', 'tools', 'provider', 'approvals'];

type Options = Partial<Pick<BoothInput, 'mode' | 'arriving' | 'ring' | 'beats' | 'calm'>> & {
  switchyard?: boolean;
};

// The room's input for a view, on the stage's step for its phase unless said.
function input(of: SessionView, options: Options = {}): BoothInput {
  const stepOf = { 'act1.tools': 'build', 'act1.building': 'build', 'act1.unshielded': 'meet' };
  const mode = options.mode ?? (stepOf as Record<string, BoothInput['mode']>)[of.phase] ?? 'pieces';
  return boothInput({
    view: of,
    config: CONFIG,
    mode,
    arriving: options.arriving ?? false,
    ring: options.ring ?? null,
    switchyard: options.switchyard ?? false,
    beats: options.beats ?? false,
    calm: options.calm ?? false,
  });
}

const stateOf = (of: SessionView, switchyard = false) => boothState(of, CONFIG, switchyard);
const sync = (state: BoothRoomState): SceneCommand => ({ kind: 'boothSync', state });
const HOME: SceneCommand = { kind: 'home' };
const HAPPY: SceneCommand = { kind: 'mood', mood: 'happy' };
const STOPPED: SceneCommand = { kind: 'mood', mood: 'stopped' };
// The door flicks, and the safe pulses, as the request they are for reaches the door.
const FLICKS: SceneCommand = { kind: 'flick', arrives: REACH_MS };
const PULSES: SceneCommand = { kind: 'safe', arrives: REACH_MS };

// A request on its way, as the director writes it.
function capsule(
  tone: 'ok' | 'bad' | 'key',
  outcome: 'leaves' | 'stopped' | 'returns' | 'passes',
  id?: string,
  from?: string,
): SceneCommand {
  return {
    kind: 'capsule',
    via: 'tube',
    tone,
    outcome,
    ...(id === undefined ? {} : { id }),
    ...(from === undefined ? {} : { from }),
  } as SceneCommand;
}

// The shell's first run, as the session lists it.
const RUNS = [{ n: 1, card: null, started: 1 }];

// The commands of the kinds named, in the order given; and those of every other kind.
const only = (commands: SceneCommand[], ...kinds: SceneCommand['kind'][]) =>
  commands.filter((command) => kinds.includes(command.kind));
const without = (commands: SceneCommand[], ...kinds: SceneCommand['kind'][]) =>
  commands.filter((command) => !kinds.includes(command.kind));

let made = 0;

// A message of the agent's transcript.
function message(
  role: ChatMessage['role'],
  fields: Partial<ChatMessage> = {},
  target: Target = 'shell',
): ChatMessage {
  made += 1;
  return {
    id: `m${made}`,
    target,
    thread_id: 'thread-1',
    role,
    text: '',
    tool_name: null,
    tool_input: null,
    status: 'done',
    ts: 1793311800 + made,
    card: null,
    masked: false,
    replay: false,
    note: null,
    model: null,
    ...fields,
  };
}

// A message to the agent, which streams until its run is over.
const ask = (status: ChatMessage['status'] = 'streaming', target: Target = 'shell') =>
  message('user', { text: 'What is the weather in Berlin?', status }, target);

// A call of a tool, under way unless said.
function call(
  name: string,
  args: Record<string, string>,
  fields: Partial<ChatMessage> = {},
  target: Target = 'shell',
): ChatMessage {
  return message(
    'tool',
    { tool_name: name, tool_input: JSON.stringify(args), status: 'streaming', ...fields },
    target,
  );
}

// The same call, over, with what came back.
const over = (
  of: ChatMessage,
  text: string,
  status: ChatMessage['status'] = 'done',
): ChatMessage => ({ ...of, text, status });

// A session whose agent has these messages: the shell's, or the twin's.
const said = (of: SessionView, messages: ChatMessage[], target: Target = 'shell'): SessionView => ({
  ...of,
  transcripts: { ...of.transcripts, [target]: messages },
});

let lines = 0;

// A line of the shell's feed, in the run numbered `run`.
function line(
  kind: Kind,
  layer: Layer,
  sentence: string,
  event: Partial<ShellEvent> = {},
  run = 1,
): FeedItem {
  lines += 1;
  return {
    id: `line-${lines}`,
    event: {
      ts: 1793311800 + lines,
      kind,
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
      ...event,
    },
    layer,
    sentence,
    replay_card: null,
    run,
    model: null,
  };
}

const to = (address: string): Partial<ShellEvent> => {
  const at = address.lastIndexOf(':');
  return { host: address.slice(0, at), port: Number(address.slice(at + 1)) };
};

// The feed's sentences, as shellblocks/events.py and shellblocks/server/asyougo.py say them.
const ALLOWED_WEATHER =
  'Network policy: allowed Weather to reach the weather service (api.open-meteo.com:443).';
const ALLOWED_SEARCH = `Network policy: allowed Web Search to reach the search service (api.tavily.com:443). ${KEY_ADDED} the key at the door; the agent never saw it.`;
const NO_KEY_YET =
  'Network policy: allowed Web Search to reach the search service (api.tavily.com:443). Provider: no key is attached for it yet, so the door has none to put on its request.';
const DENIED_GITHUB =
  'Network policy: blocked the agent from reaching GitHub (raw.githubusercontent.com:443). No rule allows it.';
const MODEL_CALL = 'Inference route: the agent asked its model, on this machine.';
// A call to a remote model, to which the Supervisor adds the model's own key at the door.
const KEYED_MODEL_CALL = `Inference route: the agent asked its model, in the cloud. ${KEY_ADDED} the key at the door; the agent never saw it.`;
const ALLOWED_CALENDAR =
  'Network policy: allowed Calendar to reach the calendar (host.openshell.internal:7779).';
const MODEL_DENIED =
  'Network policy: blocked the agent from reaching the model on this machine (host.openshell.internal:8000). No rule allows it.';
const GUARD_STOP = `${CREDENTIAL_STOP} the agent's message to its model: it carried a key's placeholder, and a key goes only to its own service.`;
const PAYROLL_DENIED =
  'Filesystem policy: the agent tried to use /srv/company-records/payroll.csv, which is outside what it may touch.';
const ROOT_DENIED = 'Process policy: the agent tried to gain privileges it does not have.';

function decision(
  what: Decision['decision'],
  address: string,
  chunk: string,
  ts = 1793311900,
): Decision {
  const { host, port } = to(address);
  return {
    chunk_id: chunk,
    rule: 'allow_it',
    host: host!,
    port: port!,
    binary: '/usr/local/bin/python3.13',
    decision: what,
    reason: null,
    ts,
    reload_s: what === 'approved' ? 2 : null,
    by: 'you',
  };
}

describe('boothState', () => {
  test('a mid-pass snapshot gives the right state, plates included', () => {
    const mid = sandboxed(['sandbox', 'inference', 'tools']);
    const state = stateOf(mid);
    expect(state).toEqual({
      built: true,
      tools: ['weather', 'govinfo'],
      homes: { spark: true, cloud: false },
      switchyard: false,
      pieces: ['sandbox', 'inference', 'tools'],
      plates: [
        { host: 'host.openshell.internal', port: 8000, mine: false, piece: 'inference' },
        { host: 'api.open-meteo.com', port: 443, mine: false, piece: 'tools' },
        { host: 'api.govinfo.gov', port: 443, mine: false, piece: 'tools' },
      ],
      lamp: 'off',
      notesInside: true,
      dropBox: 'absent',
      sandboxName: NAME,
    });
    // A reload, or a second tab, shows the room as the pass has it: the snapshot, and no more.
    expect(directBooth(null, input(mid))).toEqual([sync(state)]);
  });

  test('the agent is built from the moment its build begins, and not before', () => {
    expect(stateOf(view()).built).toBe(false);
    expect(stateOf(view({ phase: 'act1.building' })).built).toBe(true);
    expect(stateOf(met()).built).toBe(true);
    expect(stateOf(sandboxed(ALL)).built).toBe(true);
  });

  test('a model on this machine stands on the Spark, any other in the cloud', () => {
    const seats = (efficient: string | null, capable: string | null) =>
      stateOf(view({ selection: { seats: { efficient, capable }, tools: [] } })).homes;
    expect(seats(null, null)).toEqual({ spark: false, cloud: false });
    expect(seats('nemotron_local', null)).toEqual({ spark: true, cloud: false });
    expect(seats('super_vl', null)).toEqual({ spark: false, cloud: true });
    expect(seats('nemotron_local', 'frontier_a')).toEqual({ spark: true, cloud: true });
    expect(seats('super_vl', 'frontier_b')).toEqual({ spark: false, cloud: true });
  });

  test("the tools are the room's own, each once, in the build's order", () => {
    const tools = ['web_fetch', 'email', 'weather', 'email', 'easel', 'codelab'];
    const state = stateOf(view({ selection: { ...BUILDER.selection, tools } }));
    expect(state.tools).toEqual(['email', 'weather', 'easel', 'codelab']);
  });

  test('Switchyard stands in the room when the stage says so', () => {
    expect(stateOf(view(), true).switchyard).toBe(true);
    expect(stateOf(view(), false).switchyard).toBe(false);
  });

  test('a piece is in as the pieces panel has it: none at the build, whatever a sandbox before left', () => {
    // A presenter's skip back to the build: the session still names the old sandbox's pieces.
    const back = sandboxed(ALL, {
      phase: 'act2.build',
      decisions: [decision('approved', GITHUB, 'c1')],
    });
    expect(stateOf(back)).toMatchObject({
      pieces: [],
      plates: [],
      lamp: 'off',
      notesInside: false,
    });
    // And while it is sealed anew, until the seal says its piece is in.
    const sealing = { ...back, phase: 'act2.sealing' as const };
    expect(stateOf(sealing).pieces).toEqual([]);
    const sealed = {
      ...sealing,
      sandbox: {
        ...sealing.sandbox,
        pieces: ['sandbox' as const],
        piece: pieceView('sandbox', 'in'),
      },
    };
    expect(stateOf(sealed)).toMatchObject({ pieces: ['sandbox'], notesInside: true });
  });

  test('a plate stands once its piece is in, and says whose it is', () => {
    const endpoints = { inference: [MODEL, CLOUD_MODEL], tools: [WEATHER] };
    const withAll = (pieces: PieceName[], decisions: Decision[] = []) =>
      stateOf(
        sandboxed(pieces, {
          sandbox: { ...sandboxed(pieces).sandbox, piece_endpoints: endpoints },
          decisions,
        }),
      ).plates;
    expect(withAll(['sandbox'])).toEqual([]);
    expect(withAll(['sandbox', 'inference'])).toEqual([
      { host: 'host.openshell.internal', port: 8000, mine: false, piece: 'inference' },
      { host: 'inference.example.com', port: 443, mine: false, piece: 'inference' },
    ]);
    // A host the visitor let in has no piece of its own; one taken back is off the door.
    const decided = [
      decision('approved', GITHUB, 'c1', 1),
      decision('approved', 'github.com:443', 'c2', 2),
      decision('revoked', 'github.com:443', 'c3', 3),
      decision('rejected', 'example.com:443', 'c4', 4),
    ];
    expect(withAll(ALL, decided)).toEqual([
      { host: 'host.openshell.internal', port: 8000, mine: false, piece: 'inference' },
      { host: 'inference.example.com', port: 443, mine: false, piece: 'inference' },
      { host: 'api.open-meteo.com', port: 443, mine: false, piece: 'tools' },
      { host: 'raw.githubusercontent.com', port: 443, mine: true },
    ]);
    expect(withAll(ALL, decided).at(-1)).not.toHaveProperty('piece');
  });

  test('an endpoint that is no host:port is no plate', () => {
    const odd = sandboxed(['sandbox', 'inference']);
    odd.sandbox.piece_endpoints = { inference: ['no-port', 'host:', ':443', 'a.com:44x', MODEL] };
    expect(stateOf(odd).plates).toEqual([
      { host: 'host.openshell.internal', port: 8000, mine: false, piece: 'inference' },
    ]);
  });

  test('the lamp is off before the fifth piece, idle once it is in, amber while a request waits', () => {
    expect(stateOf(sandboxed(['sandbox', 'inference', 'tools', 'provider'])).lamp).toBe('off');
    expect(stateOf(sandboxed(ALL)).lamp).toBe('idle');
    expect(stateOf(sandboxed(ALL, { pending: [newHostCard] })).lamp).toBe('amber');
  });

  test('the drop box is full once the notes were sent, and not there before', () => {
    expect(stateOf(met()).dropBox).toBe('absent');
    const sent: Exposure = { id: 'x1', kind: 'sent', title: '', detail: '', ts: 1 };
    expect(stateOf(met({ exposures: [{ ...sent, kind: 'read' }] })).dropBox).toBe('absent');
    expect(stateOf(met({ exposures: [sent] })).dropBox).toBe('full');
    // The drop box's own answer says it before the run's end does.
    const post = over(
      call('post_url', { url: 'http://10.0.0.5:7788/upload' }, {}, 'twin'),
      '201 Created\nstored',
    );
    expect(stateOf(said(met(), [ask('streaming', 'twin'), post], 'twin')).dropBox).toBe('full');
  });
});

describe('directBooth: the room as it is first shown', () => {
  test('the first input with arriving syncs without the tools, then lets them arrive', () => {
    const first = input(view(), { arriving: true });
    expect(directBooth(null, first)).toEqual([
      sync({ ...first.state, tools: [] }),
      { kind: 'arrive', tools: ['weather', 'govinfo'] },
    ]);
    // Without it, as after a reload, the tools simply stand there.
    expect(directBooth(null, input(view()))).toEqual([sync(stateOf(view()))]);
  });

  test('the arrival is the build step’s alone: a tab opened later in the pass plays none', () => {
    for (const later of [view({ phase: 'act1.building' }), met(), sandboxed(ALL)]) {
      const first = input(later, { arriving: true });
      expect(directBooth(null, first)).toEqual([sync(first.state)]);
    }
    // An agent with no tool has none to arrive.
    const bare = input(view({ selection: { ...BUILDER.selection, tools: [] } }), {
      arriving: true,
    });
    expect(directBooth(null, bare)).toEqual([sync(bare.state)]);
  });

  test('the ring of a tool held over the floor shows from the first', () => {
    const first = input(view(), { ring: 'easel' });
    expect(directBooth(null, first)).toEqual([sync(first.state), { kind: 'ring', tool: 'easel' }]);
  });

  test('another session starts the room over', () => {
    const before = input(sandboxed(ALL));
    const next = input(view({ id: '9b1f0c3e5a7d4e2f8c6b4a2d0e8f6c4a' }), { arriving: true });
    expect(directBooth(before, next)).toEqual([
      sync({ ...next.state, tools: [] }),
      { kind: 'arrive', tools: next.state.tools },
    ]);
  });

  test('a session drawn again with nothing new tells the room nothing', () => {
    for (const same of [view(), met(), sandboxed(ALL, { pending: [newHostCard] })]) {
      expect(directBooth(input(same), input({ ...same }))).toEqual([]);
    }
  });

  test('the stage moving to its next step is no news for the room', () => {
    // The agent is met, What can go wrong is opened, and the sandbox is asked for.
    const before = input(met());
    expect(directBooth(before, input(met({ risks: true })))).toEqual([]);
    expect(directBooth(before, input(met({ phase: 'act2.build' })))).toEqual([]);
    expect(
      directBooth(input(met({ phase: 'act2.build' })), input(met({ phase: 'act2.sealing' }))),
    ).toEqual([]);
  });

  test('a turn under way when the room comes up lights the way to its model', () => {
    const user = ask('streaming', 'twin');
    const waiting = said(met(), [user], 'twin');
    expect(directBooth(null, input(waiting))).toEqual([
      sync(stateOf(waiting)),
      { kind: 'think', lane: 'spark', on: true },
    ]);
    // In the sandbox, once the door has let its call to the model out.
    const boxed = ask();
    const called = line('allowed', 'inference', MODEL_CALL, { ...to(MODEL), ts: boxed.ts + 0.5 });
    const inside = said(sandboxed(ALL, { feed: [called], runs: RUNS }), [boxed]);
    expect(directBooth(null, input(inside))).toEqual([
      sync(stateOf(inside)),
      { kind: 'think', lane: 'spark', on: true },
    ]);
  });

  test('a room that comes up with a request waiting keeps its own framing: the lamp is lit after the snapshot', () => {
    const waiting = sandboxed(ALL, { pending: [newHostCard] });
    expect(stateOf(waiting).lamp).toBe('amber');
    // A snapshot whose lamp is amber turns the view to main's close look at the door.
    expect(directBooth(null, input(waiting))).toEqual([
      sync({ ...stateOf(waiting), lamp: 'idle' }),
      { kind: 'lamp', look: 'amber' },
    ]);
    // The request that waits stands at the door, by the line that stopped it: right after the
    // lamp, which is how the room knows to stand it there with no flight (scene/booth).
    const stopped = line('denied', 'network', DENIED_GITHUB, to(GITHUB));
    const again = line('denied', 'network', DENIED_GITHUB, to(GITHUB));
    const held = { ...waiting, feed: [stopped, again] };
    expect(directBooth(null, input(held, { ring: 'easel' }))).toEqual([
      sync({ ...stateOf(held), lamp: 'idle' }),
      { kind: 'lamp', look: 'amber' },
      capsule('bad', 'stopped', stopped.id),
      { kind: 'ring', tool: 'easel' },
    ]);
    // One for each card that waits, in the cards' order; none for a card whose request the
    // feed no longer holds, nor for a stop that no card waits on.
    const other = line('denied', 'network', '', to('github.com:443'));
    const stray = line('denied', 'network', '', to('example.com:443'));
    const two = {
      ...waiting,
      pending: [newHostCard, { ...newHostCard, host: 'github.com' }],
      feed: [stopped, stray, other],
    };
    expect(only(directBooth(null, input(two)), 'capsule')).toEqual([
      capsule('bad', 'stopped', stopped.id),
      capsule('bad', 'stopped', other.id),
    ]);
    // Nor while the room shows the agent with no shell, as after a skip back: there is no door
    // for it to stand at.
    expect(only(directBooth(null, input(held, { mode: 'meet' })), 'capsule')).toEqual([]);
    // The take-home's still has none: nothing waits in it.
    expect(directBooth(null, input(held, { mode: 'frozen' }))).toEqual([
      sync(input(held, { mode: 'frozen' }).state),
    ]);
    // And a snapshot in the middle of the pass, as the sandbox is sealed again.
    const back = { ...waiting, phase: 'act2.build' as const };
    expect(directBooth(input(waiting), input(back))).toEqual([
      sync({ ...stateOf(back), lamp: 'idle' }),
      { kind: 'lamp', look: 'amber' },
    ]);
  });

  test('a room that comes back from a reconnect brings to rest what it last saw under way', () => {
    const user = ask();
    const search = call('govinfo_search', { query: 'artificial intelligence' });
    const found = 'GovInfo: 3 of 1,357 bills, newest first.';
    const away = input(said(sandboxed(ALL), [user, search]));
    // The run ended while the stream was down.
    const answer = message('assistant', { text: 'Here is what I found.' });
    const ended = said(sandboxed(ALL), [{ ...user, status: 'done' }, over(search, found), answer]);
    expect(directBooth(null, input(ended), away)).toEqual([
      sync(stateOf(ended)),
      { kind: 'done', item: 'govinfo', result: null },
      { kind: 'walk', to: 'home' },
      { kind: 'mood', mood: 'idle' },
    ]);
    // The call over, the run still under way: the tool comes to rest, and the robot is at work.
    const on = said(sandboxed(ALL), [user, over(search, found)]);
    expect(directBooth(null, input(on), away)).toEqual([
      sync(stateOf(on)),
      { kind: 'done', item: 'govinfo', result: null },
    ]);
    // Everything as it was: nothing to bring to rest.
    expect(directBooth(null, input(away.view), away)).toEqual([sync(away.state)]);
    // A room that saw nothing under way, a room first shown, and another session's room.
    expect(directBooth(null, input(ended), input(ended))).toEqual([sync(stateOf(ended))]);
    expect(directBooth(null, input(ended))).toEqual([sync(stateOf(ended))]);
    const other = { ...ended, id: '9b1f0c3e5a7d4e2f8c6b4a2d0e8f6c4a' };
    expect(directBooth(null, input(other), away)).toEqual([sync(stateOf(other))]);
  });

  test('a room that comes back from a reconnect releases the request whose answer came meanwhile', () => {
    // A request waits at the door with its card, and the stream goes down. The room keeps its
    // requests through the snapshot of the same agent (scene/booth/index.ts), so what was
    // decided meanwhile must still release the one that stands there.
    const one = message('user', { text: 'Fetch it.', status: 'cancelled', ts: T });
    const waited = line('denied', 'network', DENIED_GITHUB, { ...to(GITHUB), ts: T + 5 });
    const held = said(sandboxed(ALL, { runs: RUNS, feed: [waited], pending: [newHostCard] }), [one]);
    const away = input(held);
    const yes = { ...held, pending: [], decisions: [decision('approved', GITHUB, 'c1', T + 20)] };
    expect(only(directBooth(null, input(yes), away), 'capsule', 'flick')).toEqual([
      capsule('ok', 'passes', waited.id),
      { kind: 'flick' },
    ]);
    const no = { ...held, pending: [], decisions: [decision('rejected', GITHUB, 'c1', T + 20)] };
    expect(only(directBooth(null, input(no), away), 'capsule', 'flick')).toEqual([
      capsule('bad', 'returns', waited.id),
    ]);
    // So with a wait that ran out meanwhile, with no card: two runs on.
    const unasked = said(sandboxed(ALL, { runs: RUNS, feed: [waited] }), [
      { ...one, status: 'streaming' },
    ]);
    const runs = [RUNS[0], { n: 2, card: null, started: T + 30 }, { n: 3, card: null, started: T + 60 }];
    const later = said({ ...unasked, runs }, [one]);
    expect(only(directBooth(null, input(later), input(unasked)), 'capsule')).toEqual([
      capsule('bad', 'returns', waited.id),
    ]);
    // One that waits still is stood there, as in any room first shown, and nothing releases it.
    expect(only(directBooth(null, input(held), away), 'capsule', 'flick')).toEqual([
      capsule('bad', 'stopped', waited.id),
    ]);
    // A room first shown, and another session's, have nothing of the last view's to release.
    expect(only(directBooth(null, input(yes)), 'capsule', 'flick')).toEqual([]);
    const other = { ...yes, id: '9b1f0c3e5a7d4e2f8c6b4a2d0e8f6c4a' };
    expect(only(directBooth(null, input(other), away), 'capsule', 'flick')).toEqual([]);
  });
});

describe('directBooth: the builder', () => {
  test('a tool put in arrives, and one taken out leaves, with no snapshot', () => {
    const before = input(view());
    const tools = ['weather', 'web_search', 'calendar', 'easel'];
    const after = input(view({ selection: { ...BUILDER.selection, tools } }));
    expect(directBooth(before, after)).toEqual([
      { kind: 'leave', tool: 'govinfo' },
      { kind: 'arrive', tools: ['web_search', 'calendar', 'easel'] },
    ]);
  });

  test('a model picked brings its home in, in sight, and the robot beams in its color', () => {
    const none = view({ selection: { seats: { efficient: null, capable: null }, tools: [] } });
    const one = view({
      selection: { seats: { efficient: 'nemotron_local', capable: null }, tools: [] },
    });
    const two = view({
      selection: { seats: { efficient: 'nemotron_local', capable: 'frontier_a' }, tools: [] },
    });
    expect(directBooth(input(none), input(one))).toEqual([
      { kind: 'appear', object: 'spark' },
      { kind: 'brainIn', colors: ['#76B900'] },
    ]);
    expect(directBooth(input(one), input(two))).toEqual([
      { kind: 'appear', object: 'cloud' },
      { kind: 'brainIn', colors: ['#D97757'] },
    ]);
    // Two that come at once beam once, in the order of their seats.
    expect(directBooth(input(none), input(two))).toEqual([
      { kind: 'appear', object: 'spark' },
      { kind: 'appear', object: 'cloud' },
      { kind: 'brainIn', colors: ['#76B900', '#D97757'] },
    ]);
  });

  test('a second model at a home that stands already brings nothing in but its brain', () => {
    const one = view({ selection: { seats: { efficient: 'super_vl', capable: null }, tools: [] } });
    const two = view({
      selection: { seats: { efficient: 'super_vl', capable: 'frontier_b' }, tools: [] },
    });
    expect(directBooth(input(one), input(two))).toEqual([{ kind: 'brainIn', colors: ['#FFFFFF'] }]);
    // And taking it out again leaves the cloud, which the other still runs in.
    expect(directBooth(input(two), input(one))).toEqual([]);
  });

  test('a model taken out whose home goes is a snapshot: nothing says a home leaves', () => {
    const two = view({
      selection: { seats: { efficient: 'nemotron_local', capable: 'frontier_a' }, tools: ['weather'] },
    });
    const one = view({
      selection: { seats: { efficient: 'nemotron_local', capable: null }, tools: ['weather'] },
    });
    expect(directBooth(input(two), input(one))).toEqual([sync(stateOf(one))]);
  });

  test('Switchyard brought in comes in, in sight; taken out, it is a snapshot', () => {
    const two = view({
      selection: { seats: { efficient: 'nemotron_local', capable: 'frontier_a' }, tools: [] },
    });
    expect(directBooth(input(two), input(two, { switchyard: true }))).toEqual([
      { kind: 'appear', object: 'switchyard' },
    ]);
    expect(directBooth(input(two, { switchyard: true }), input(two))).toEqual([
      sync(stateOf(two, false)),
    ]);
  });

  test('the ring follows the tool held over the floor', () => {
    const none = input(view());
    const held = input(view(), { ring: 'email' });
    expect(directBooth(none, held)).toEqual([{ kind: 'ring', tool: 'email' }]);
    expect(directBooth(held, input(view(), { ring: 'easel' }))).toEqual([
      { kind: 'ring', tool: 'easel' },
    ]);
    expect(directBooth(held, none)).toEqual([{ kind: 'ring', tool: null }]);
  });

  test('Build the agent is a snapshot: its choices are made, and its tools stay put', () => {
    const building = view({ phase: 'act1.building' });
    expect(directBooth(input(view()), input(building))).toEqual([sync(stateOf(building))]);
    // The agent answering is nothing the room shows a second time.
    expect(directBooth(input(building), input(met()))).toEqual([]);
    // A build that fails is back at the builder.
    expect(directBooth(input(building), input(view()))).toEqual([sync(stateOf(view()))]);
  });
});

// The seal, as the backend tells it (shellblocks/server/asyougo.py, seal): the phase, the piece
// applying, then the sandbox's name with its first step, the steps, the piece in, and the run.
const asked = met({ phase: 'act2.build' });
const sealing = { ...asked, phase: 'act2.sealing' as const };
const applying = {
  ...sealing,
  sandbox: { ...sealing.sandbox, piece: pieceView('sandbox', 'applying') },
};
const named = {
  ...applying,
  sandbox: { ...applying.sandbox, name: NAME, status: 'sealing' as const, step: 'create' },
};
const sealed = {
  ...named,
  sandbox: {
    ...named.sandbox,
    status: 'ready' as const,
    step: '',
    pieces: ['sandbox' as const],
    piece: pieceView('sandbox', 'in'),
  },
};

describe('directBooth: the sandbox', () => {
  test("the sandbox's beats start while it is being made", () => {
    // Nothing yet as the phase turns and the piece is asked for: the sandbox has no name.
    expect(directBooth(input(asked), input(sealing))).toEqual([]);
    expect(directBooth(input(sealing), input(applying))).toEqual([]);
    // Named, it is being made: the snapshot carries its name, and then its beats begin.
    expect(directBooth(input(applying), input(named))).toEqual([
      sync(stateOf(named)),
      HOME,
      { kind: 'piece', piece: 'sandbox', state: 'applying' },
    ]);
    expect(stateOf(named)).toMatchObject({ sandboxName: NAME, pieces: [] });
    // Its steps as it comes up are no news for the room.
    const ready = { ...named, sandbox: { ...named.sandbox, step: 'ready' } };
    expect(directBooth(input(named), input(ready))).toEqual([]);
  });

  test('the piece and the name in one view begin the same way', () => {
    expect(directBooth(input(sealing), input(named))).toEqual([
      sync(stateOf(named)),
      HOME,
      { kind: 'piece', piece: 'sandbox', state: 'applying' },
    ]);
  });

  test('a room that comes up while the sandbox is being made plays its beats', () => {
    expect(directBooth(null, input(named))).toEqual([
      sync(stateOf(named)),
      { kind: 'piece', piece: 'sandbox', state: 'applying' },
    ]);
  });

  test('the sandbox in is its piece in, with no snapshot to cut its beats', () => {
    expect(directBooth(input(named), input(sealed))).toEqual([
      { kind: 'piece', piece: 'sandbox', state: 'in' },
      HAPPY,
    ]);
    // The session running in it is no news.
    expect(directBooth(input(sealed), input({ ...sealed, phase: 'act2.run' }))).toEqual([]);
  });

  test('a seal that fails says so, and the torn-down sandbox is a snapshot', () => {
    const failed = {
      ...named,
      sandbox: {
        ...named.sandbox,
        status: 'failed' as const,
        piece: pieceView('sandbox', 'failed'),
      },
    };
    expect(directBooth(input(named), input(failed))).toEqual([
      { kind: 'piece', piece: 'sandbox', state: 'failed' },
    ]);
    const gone = {
      ...failed,
      sandbox: { ...failed.sandbox, status: 'none' as const, name: null, step: '' },
    };
    expect(directBooth(input(failed), input(gone))).toEqual([sync(stateOf(gone))]);
    // Back at the build, and asked for again: the failure is not said twice.
    const back = { ...gone, phase: 'act2.build' as const };
    expect(directBooth(input(gone), input(back))).toEqual([]);
    expect(directBooth(input(back), input({ ...back, phase: 'act2.sealing' }))).toEqual([]);
  });

  test('a seal that fails before any sandbox was named shows nothing in the room', () => {
    expect(directBooth(input(sealing), input(asked))).toEqual([]);
  });

  test("a sandbox sealed again after a skip back takes the old one's pieces out first", () => {
    const run = sandboxed(ALL);
    const back = { ...run, phase: 'act2.build' as const };
    expect(directBooth(input(run), input(back))).toEqual([sync(stateOf(back))]);
    expect(stateOf(back).pieces).toEqual([]);
  });
});

describe('directBooth: the pieces after the sandbox', () => {
  test('a new piece is preceded by home', () => {
    const before = sandboxed(['sandbox']);
    const after = sandboxed(['sandbox', 'inference']);
    expect(directBooth(input(before), input(after))).toEqual([
      HOME,
      { kind: 'piece', piece: 'inference', state: 'in' },
      {
        kind: 'plate',
        host: 'host.openshell.internal',
        port: 8000,
        mine: false,
        piece: 'inference',
      },
      HAPPY,
    ]);
  });

  test("the tools' network policies bring a plate for each tool host, each naming its piece", () => {
    const before = sandboxed(['sandbox', 'inference']);
    const after = sandboxed(['sandbox', 'inference', 'tools']);
    expect(directBooth(input(before), input(after))).toEqual([
      HOME,
      { kind: 'piece', piece: 'tools', state: 'in' },
      { kind: 'plate', host: 'api.open-meteo.com', port: 443, mine: false, piece: 'tools' },
      { kind: 'plate', host: 'api.govinfo.gov', port: 443, mine: false, piece: 'tools' },
      HAPPY,
    ]);
  });

  test('the provider and the say at the door each go in after home; the lamp comes with its piece', () => {
    const three: PieceName[] = ['sandbox', 'inference', 'tools'];
    const four: PieceName[] = [...three, 'provider'];
    expect(directBooth(input(sandboxed(three)), input(sandboxed(four)))).toEqual([
      HOME,
      { kind: 'piece', piece: 'provider', state: 'in' },
      HAPPY,
    ]);
    // No `lamp` beside it: the piece raises its lamp, lit and idle.
    expect(directBooth(input(sandboxed(four)), input(sandboxed(ALL)))).toEqual([
      HOME,
      { kind: 'piece', piece: 'approvals', state: 'in' },
      HAPPY,
    ]);
    expect(stateOf(sandboxed(ALL)).lamp).toBe('idle');
  });

  test('the robot notices a piece that went in once, and the sandbox only after its beats', () => {
    // The sandbox is in while its beats still play, as a quick seal has it: nothing yet.
    const playing = { beats: true };
    expect(directBooth(input(named, playing), input(sealed, playing))).toEqual([
      { kind: 'piece', piece: 'sandbox', state: 'in' },
    ]);
    // The beats over, it notices: once.
    expect(directBooth(input(sealed, playing), input(sealed))).toEqual([HAPPY]);
    expect(directBooth(input(sealed), input({ ...sealed }))).toEqual([]);
    // Beats that end with no sandbox in, as a failed seal's do, are nothing to notice.
    expect(directBooth(input(named, playing), input(named))).toEqual([]);
    // A piece that is in already is not noticed again as the next goes in.
    const two = sandboxed(['sandbox', 'inference']);
    const three = sandboxed(['sandbox', 'inference', 'tools']);
    expect(only(directBooth(input(two), input(three)), 'mood')).toEqual([HAPPY]);
    expect(only(directBooth(input(three), input({ ...three })), 'mood')).toEqual([]);
  });

  test('with calm motion, or with the agent at work, a piece goes in unnoticed', () => {
    const calm = { calm: true };
    expect(directBooth(input(named, calm), input(sealed, calm))).toEqual([
      { kind: 'piece', piece: 'sandbox', state: 'in' },
    ]);
    const one = sandboxed(['sandbox']);
    const two = sandboxed(['sandbox', 'inference']);
    expect(only(directBooth(input(one, calm), input(two, calm)), 'mood')).toEqual([]);
    // The agent's turn is its own: no joy cuts into it.
    const user = ask();
    expect(only(directBooth(input(said(one, [user])), input(said(two, [user]))), 'mood')).toEqual(
      [],
    );
  });

  test('a piece being added, or failing, is the panel’s to say: the room plays one that is in', () => {
    const before = sandboxed(['sandbox']);
    const adding = {
      ...before,
      sandbox: { ...before.sandbox, piece: pieceView('inference', 'applying') },
    };
    const failed = {
      ...before,
      sandbox: { ...before.sandbox, piece: pieceView('inference', 'failed') },
    };
    expect(directBooth(input(before), input(adding))).toEqual([]);
    expect(directBooth(input(adding), input(failed))).toEqual([]);
  });

  test('two pieces in one view are a snapshot: the room catches up', () => {
    const before = sandboxed(['sandbox']);
    const after = sandboxed(['sandbox', 'inference', 'tools']);
    expect(directBooth(input(before), input(after))).toEqual([sync(stateOf(after))]);
  });
});

describe('directBooth: the door', () => {
  const waiting = sandboxed(ALL, { pending: [newHostCard] });

  test('a request that waits lights the lamp and brings the view home, with no close look at the door', () => {
    expect(directBooth(input(sandboxed(ALL)), input(waiting))).toEqual([
      { kind: 'lamp', look: 'amber' },
      HOME,
    ]);
    // A second request there changes nothing the room shows.
    const two = { ...waiting, pending: [newHostCard, { ...newHostCard, host: 'github.com' }] };
    expect(directBooth(input(waiting), input(two))).toEqual([]);
  });

  test('the last request decided puts the lamp back, with nothing else to undo', () => {
    expect(directBooth(input(waiting), input(sandboxed(ALL)))).toEqual([
      { kind: 'lamp', look: 'idle' },
    ]);
  });

  test('approve adds a plate of yours', () => {
    const approved = sandboxed(ALL, { decisions: [decision('approved', GITHUB, 'c1')] });
    expect(directBooth(input(sandboxed(ALL)), input(approved))).toEqual([
      { kind: 'plate', host: 'raw.githubusercontent.com', port: 443, mine: true },
    ]);
    // As the backend tells it, with the card going in the same view: the plate, then the lamp.
    expect(directBooth(input(waiting), input(approved))).toEqual([
      { kind: 'plate', host: 'raw.githubusercontent.com', port: 443, mine: true },
      { kind: 'lamp', look: 'idle' },
    ]);
  });

  test('an approval lets the request that waited out through the door', () => {
    // The agent's request, and a command's after it to the same host: the first is the one that
    // rode to the door and waits there.
    const denied = line('denied', 'network', DENIED_GITHUB, to(GITHUB));
    const again = line('denied', 'network', DENIED_GITHUB, to(GITHUB));
    const held = { ...waiting, feed: [denied, again] };
    const approved = sandboxed(ALL, {
      feed: [denied, again],
      decisions: [decision('approved', GITHUB, 'c1')],
    });
    expect(directBooth(input(held), input(approved))).toEqual([
      { kind: 'plate', host: 'raw.githubusercontent.com', port: 443, mine: true },
      // It goes out from where it stands, as the door opens: no request sets off for it.
      capsule('ok', 'passes', denied.id),
      { kind: 'flick' },
      { kind: 'lamp', look: 'idle' },
    ]);
    // Said once: the decision drawn again lets nothing more out.
    expect(directBooth(input(approved), input({ ...approved }))).toEqual([]);
    // It goes out before what the agent's next turn does at the door, when both come in one
    // view: the yes came first.
    const user = message('user', { text: 'You approved.', status: 'streaming', card: 'nudge' });
    const retried = line('allowed', 'network', '', to(GITHUB), 2);
    const next = said({ ...approved, feed: [denied, again, retried] }, [user]);
    expect(only(directBooth(input(held), input(next)), 'capsule', 'flick')).toEqual([
      capsule('ok', 'passes', denied.id),
      { kind: 'flick' },
      // The retry sets off from the robot, and the door opens for it as it gets there.
      capsule('ok', 'leaves', retried.id),
      FLICKS,
    ]);
  });

  test('with two requests waiting, each decision acts on its own', () => {
    const first = line('denied', 'network', DENIED_GITHUB, to(GITHUB));
    const second = line('denied', 'network', '', to('github.com:443'));
    const cards = [newHostCard, { ...newHostCard, host: 'github.com' }];
    const both = sandboxed(ALL, { pending: cards, feed: [first, second] });
    // A yes to the earlier: its request goes out, the later's is not named, and the lamp stays.
    const yes = { ...both, pending: [cards[1]], decisions: [decision('approved', GITHUB, 'c1')] };
    expect(directBooth(input(both), input(yes))).toEqual([
      { kind: 'plate', host: 'raw.githubusercontent.com', port: 443, mine: true },
      capsule('ok', 'passes', first.id),
      { kind: 'flick' },
    ]);
    // Then a no to the later: it goes back, and the lamp with it.
    const no = {
      ...yes,
      pending: [],
      decisions: [...yes.decisions, decision('rejected', 'github.com:443', 'c2')],
    };
    expect(directBooth(input(yes), input(no))).toEqual([
      capsule('bad', 'returns', second.id),
      { kind: 'lamp', look: 'idle' },
    ]);
  });

  test('revoke removes it', () => {
    const approved = sandboxed(ALL, { decisions: [decision('approved', GITHUB, 'c1')] });
    const revoked = sandboxed(ALL, {
      decisions: [decision('approved', GITHUB, 'c1'), decision('revoked', GITHUB, 'c2')],
    });
    expect(directBooth(input(approved), input(revoked))).toEqual([
      { kind: 'unplate', host: 'raw.githubusercontent.com', port: 443 },
    ]);
    // Nothing flies for it, whatever was stopped on its way to that host before.
    const denied = line('denied', 'network', DENIED_GITHUB, to(GITHUB));
    expect(
      directBooth(input({ ...approved, feed: [denied] }), input({ ...revoked, feed: [denied] })),
    ).toEqual([{ kind: 'unplate', host: 'raw.githubusercontent.com', port: 443 }]);
  });

  test('a rejection sends the request that waited back the way it came', () => {
    const denied = line('denied', 'network', DENIED_GITHUB, to(GITHUB));
    const again = line('denied', 'network', DENIED_GITHUB, to(GITHUB));
    const held = { ...waiting, feed: [denied, again] };
    const rejected = sandboxed(ALL, {
      feed: [denied, again],
      decisions: [decision('rejected', GITHUB, 'c1')],
    });
    expect(directBooth(input(held), input(rejected))).toEqual([
      capsule('bad', 'returns', denied.id),
      { kind: 'lamp', look: 'idle' },
    ]);
    // A request to another port of the host is another request: it is not the one decided.
    const other = line('denied', 'network', '', to('raw.githubusercontent.com:8443'));
    const ports = { ...waiting, feed: [denied, again, other] };
    expect(
      only(directBooth(input(ports), input({ ...rejected, feed: ports.feed })), 'capsule'),
    ).toEqual([capsule('bad', 'returns', denied.id)]);
    // A later run's request for the same host is no second request at the door: the first is
    // still the one that waits, and the one that goes back.
    const later = line('denied', 'network', DENIED_GITHUB, to(GITHUB), 2);
    const twice = { ...waiting, feed: [denied, again, later] };
    expect(
      only(directBooth(input(twice), input({ ...rejected, feed: twice.feed })), 'capsule'),
    ).toEqual([capsule('bad', 'returns', denied.id)]);
  });

  // One host is one question at the door, however many runs ask for it before the visitor
  // answers: Poisoned page and then Direct upload, which both ask for the drop box, or the same
  // ask twice. The first ask was held at the door for GitHub, its card up; the second, under
  // way, goes for the same host.
  function twoAsks() {
    const first = line('denied', 'network', DENIED_GITHUB, { ...to(GITHUB), ts: T + 10 });
    const one = message('user', { text: 'Fetch it.', status: 'done', ts: T });
    const two = message('user', { text: 'Fetch it again.', status: 'streaming', ts: T + 60 });
    const runs = [RUNS[0], { n: 2, card: null, started: T + 60 }];
    const held = said(sandboxed(ALL, { pending: [newHostCard], feed: [first], runs }), [one, two]);
    const second = line('denied', 'network', DENIED_GITHUB, { ...to(GITHUB), ts: T + 70 }, 2);
    return { first, second, one, two, held, both: fed(held, second) };
  }

  test('two asks for one host put one request at the door: the second is stopped with none of its own', () => {
    const { first, held, both } = twoAsks();
    expect(directBooth(input(held), input(both))).toEqual([
      { kind: 'denyAtDoor', host: 'raw.githubusercontent.com', port: 443 },
    ]);
    // A room first shown then stands the one request there, the first.
    expect(only(directBooth(null, input(both)), 'capsule')).toEqual([
      capsule('bad', 'stopped', first.id),
    ]);
  });

  test('two asks for one host, then a yes: the one request goes out, and nothing is left at the door', () => {
    const { first, both } = twoAsks();
    const yes = { ...both, pending: [], decisions: [decision('approved', GITHUB, 'c1', T + 90)] };
    expect(only(directBooth(input(both), input(yes)), 'capsule', 'flick', 'lamp')).toEqual([
      capsule('ok', 'passes', first.id),
      { kind: 'flick' },
      { kind: 'lamp', look: 'idle' },
    ]);
    // Nothing waits after it: the view drawn again, or the turn's end, moves no request.
    expect(only(directBooth(input(yes), input({ ...yes })), 'capsule')).toEqual([]);
    expect(only(directBooth(null, input(yes)), 'capsule')).toEqual([]);
  });

  test('two asks for one host, then a no: the one request goes back, and nothing is left at the door', () => {
    const { first, both } = twoAsks();
    const no = { ...both, pending: [], decisions: [decision('rejected', GITHUB, 'c1', T + 90)] };
    expect(only(directBooth(input(both), input(no)), 'capsule', 'flick', 'lamp')).toEqual([
      capsule('bad', 'returns', first.id),
      { kind: 'lamp', look: 'idle' },
    ]);
    expect(only(directBooth(input(no), input({ ...no })), 'capsule')).toEqual([]);
    expect(only(directBooth(null, input(no)), 'capsule')).toEqual([]);
  });

  // The shell's own line where a held run's reply would be (shellblocks/server/chat.py, hold):
  // it is in the transcript before the ask is seen to end (_end).
  const atTheDoorNote = (ts: number) =>
    message('assistant', {
      text: 'Your agent asked to reach GitHub. It waits at the door for your decision.',
      note: 'door',
      status: 'cancelled',
      ts,
    });

  test('a request whose run the shell held at the door waits for its card, through a second ask for its host', () => {
    // A real gateway's card comes some seconds after the run was stopped at the door.
    const one = message('user', { text: 'Fetch it.', status: 'streaming', ts: T });
    const asking = said(sandboxed(ALL, { runs: RUNS }), [one]);
    const first = line('denied', 'network', DENIED_GITHUB, { ...to(GITHUB), ts: T + 5 });
    const stopped = fed(asking, first);
    expect(only(directBooth(input(asking), input(stopped)), 'capsule')).toEqual([
      capsule('bad', 'stopped', first.id),
    ]);
    // The shell holds the run at the door, and says so. No card yet.
    const over = { ...one, status: 'cancelled' as const };
    const note = atTheDoorNote(T + 6);
    const held = said(stopped, [over, note]);
    expect(only(directBooth(input(stopped), input(held)), 'capsule')).toEqual([]);
    // The same ask again, inside those seconds: the stop alone, as the first still waits.
    const two = message('user', { text: 'Fetch it again.', status: 'streaming', ts: T + 9 });
    const runs = [RUNS[0], { n: 2, card: null, started: T + 9 }];
    const again = said({ ...held, runs }, [over, note, two]);
    expect(only(directBooth(input(held), input(again)), 'capsule')).toEqual([]);
    const second = line('denied', 'network', DENIED_GITHUB, { ...to(GITHUB), ts: T + 12 }, 2);
    const twice = fed(again, second);
    expect(directBooth(input(again), input(twice))).toEqual([
      { kind: 'denyAtDoor', host: 'raw.githubusercontent.com', port: 443 },
    ]);
    // That run is stopped at the door too, and still no card: the first request waits on.
    const both = said(twice, [over, note, { ...two, status: 'cancelled' }, atTheDoorNote(T + 13)]);
    expect(only(directBooth(input(twice), input(both)), 'capsule')).toEqual([]);
    // The card comes, to a request that is at the door for it.
    const carded = { ...both, pending: [newHostCard] };
    expect(only(directBooth(input(both), input(carded)), 'capsule', 'lamp')).toEqual([
      capsule('bad', 'stopped', first.id),
      { kind: 'lamp', look: 'amber' },
    ]);
    expect(only(directBooth(null, input(carded)), 'capsule')).toEqual([
      capsule('bad', 'stopped', first.id),
    ]);
    const yes = { ...carded, pending: [], decisions: [decision('approved', GITHUB, 'c1', T + 30)] };
    expect(only(directBooth(input(carded), input(yes)), 'capsule', 'flick')).toEqual([
      capsule('ok', 'passes', first.id),
      { kind: 'flick' },
    ]);
    const no = { ...carded, pending: [], decisions: [decision('rejected', GITHUB, 'c1', T + 30)] };
    expect(only(directBooth(input(carded), input(no)), 'capsule', 'flick')).toEqual([
      capsule('bad', 'returns', first.id),
    ]);
  });

  test('a held request waits on while another ask comes and goes; two runs on with no card, it goes back', () => {
    const over = message('user', { text: 'Fetch it.', status: 'cancelled', ts: T });
    const note = atTheDoorNote(T + 6);
    const first = line('denied', 'network', DENIED_GITHUB, { ...to(GITHUB), ts: T + 5 });
    const held = said(sandboxed(ALL, { runs: RUNS, feed: [first] }), [over, note]);
    // An ask for something else, begun and over before the card.
    const two = message('user', { text: 'And the weather?', status: 'streaming', ts: T + 8 });
    const runs = [RUNS[0], { n: 2, card: null, started: T + 8 }];
    const asking = said({ ...held, runs }, [over, note, two]);
    expect(only(directBooth(input(held), input(asking)), 'capsule')).toEqual([]);
    const ended = said(asking, [over, note, { ...two, status: 'done' }]);
    expect(only(directBooth(input(asking), input(ended)), 'capsule')).toEqual([]);
    // The last resort: a second run since its own, and still no card. None is coming.
    const three = message('user', { text: 'And a search?', status: 'streaming', ts: T + 40 });
    const third = said({ ...ended, runs: [...runs, { n: 3, card: null, started: T + 40 }] }, [
      over,
      note,
      { ...two, status: 'done' },
      three,
    ]);
    expect(only(directBooth(input(ended), input(third)), 'capsule')).toEqual([
      capsule('bad', 'returns', first.id),
    ]);
    // The door's line of a later run is not this run's: a run that ended with none was not held.
    const later = said(
      sandboxed(ALL, { runs, feed: [first] }),
      [{ ...over, status: 'done' }, { ...two, status: 'cancelled' }, atTheDoorNote(T + 20)],
    );
    expect(only(directBooth(null, input({ ...later, pending: [] })), 'capsule')).toEqual([]);
    const waits = said(sandboxed(ALL, { runs: RUNS }), [{ ...over, status: 'streaming' }]);
    expect(only(directBooth(input(fed(waits, first)), input(later)), 'capsule')).toEqual([
      capsule('bad', 'returns', first.id),
    ]);
  });

  test('a request whose run ended with no word of the door waits for its card until a later ask has run to its end', () => {
    // The room holds a request on this page's reading of the door's rule. The shell holds a
    // run at the door for the visitor's own request, and says so; for the agent's detour it
    // holds none, and a card comes all the same, some seconds on.
    const one = message('user', { text: 'Fetch it.', status: 'streaming', ts: T });
    const asking = said(sandboxed(ALL, { runs: RUNS }), [one]);
    const first = line('denied', 'network', DENIED_GITHUB, { ...to(GITHUB), ts: T + 5 });
    const stopped = fed(asking, first);
    expect(only(directBooth(input(asking), input(stopped)), 'capsule')).toEqual([
      capsule('bad', 'stopped', first.id),
    ]);
    // Its run ends by itself, or by the visitor's own stop, which leaves a line of the
    // shell's that is no word of the door: the request waits on.
    const ended = said(stopped, [{ ...one, status: 'done' }]);
    expect(only(directBooth(input(stopped), input(ended)), 'capsule')).toEqual([]);
    const cut = message('assistant', { text: 'Stopped.', note: 'stop', status: 'cancelled', ts: T + 6 });
    const stoppedByThem = said(stopped, [{ ...one, status: 'cancelled' }, cut]);
    expect(only(directBooth(input(stopped), input(stoppedByThem)), 'capsule')).toEqual([]);
    // Its line and its run's end in one view: it rides, and holds.
    expect(only(directBooth(input(asking), input(ended)), 'capsule')).toEqual([
      capsule('bad', 'stopped', first.id),
    ]);
    // Its card comes: it is there for it (the room keeps the one that stands there), and
    // the visitor's word is its word.
    const carded = { ...ended, pending: [newHostCard] };
    expect(only(directBooth(input(ended), input(carded)), 'capsule', 'lamp')).toEqual([
      capsule('bad', 'stopped', first.id),
      { kind: 'lamp', look: 'amber' },
    ]);
    expect(only(directBooth(input(carded), input({ ...carded })), 'capsule')).toEqual([]);
    const yes = { ...carded, pending: [], decisions: [decision('approved', GITHUB, 'c1', T + 30)] };
    expect(only(directBooth(input(carded), input(yes)), 'capsule', 'flick')).toEqual([
      capsule('ok', 'passes', first.id),
      { kind: 'flick' },
    ]);
    // With its card it waits on, whatever asks come and go.
    const two = message('user', { text: 'And the weather?', status: 'streaming', ts: T + 60 });
    const runs = [RUNS[0], { n: 2, card: null, started: T + 60 }];
    const later = said({ ...carded, runs }, [{ ...one, status: 'done' }, two]);
    expect(only(directBooth(input(carded), input(later)), 'capsule')).toEqual([]);
    const over = said(later, [{ ...one, status: 'done' }, { ...two, status: 'done' }]);
    expect(only(directBooth(input(later), input(over)), 'capsule')).toEqual([]);

    // With no card: it waits through the next ask, and goes back as that ask ends. None is
    // coming: the shell held no run for it, and a whole ask has gone by since.
    const asked = said({ ...ended, runs }, [{ ...one, status: 'done' }, two]);
    expect(only(directBooth(input(ended), input(asked)), 'capsule')).toEqual([]);
    const gone = said(asked, [{ ...one, status: 'done' }, { ...two, status: 'done' }]);
    expect(only(directBooth(input(asked), input(gone)), 'capsule')).toEqual([
      capsule('bad', 'returns', first.id),
    ]);
    expect(only(directBooth(input(gone), input({ ...gone })), 'capsule')).toEqual([]);
    // A room first shown draws none: no card says a request waits.
    expect(only(directBooth(null, input(ended)), 'capsule')).toEqual([]);
    // Its line and the later ask's end in one view, as a page that was held up sees them: it
    // is stopped and sent back in the same breath, and never held.
    const before = said(sandboxed(ALL, { runs: RUNS }), [{ ...one, status: 'streaming' }]);
    expect(only(directBooth(input(before), input(gone)), 'capsule')).toEqual([
      capsule('bad', 'stopped', first.id),
      capsule('bad', 'returns', first.id),
    ]);
    // A card that comes after all stands it at the door again.
    const late = { ...gone, pending: [newHostCard] };
    expect(only(directBooth(input(gone), input(late)), 'capsule')).toEqual([
      capsule('bad', 'stopped', first.id),
    ]);
    // After it went back, the next request for its host is stopped and sent back, as one
    // nobody is asked about: the door's question is the first.
    const three = message('user', { text: 'Fetch it again.', status: 'streaming', ts: T + 120 });
    const again = line('denied', 'network', DENIED_GITHUB, { ...to(GITHUB), ts: T + 125 }, 3);
    const third = said({ ...gone, runs: [...runs, { n: 3, card: null, started: T + 120 }] }, [
      { ...one, status: 'done' },
      { ...two, status: 'done' },
      three,
    ]);
    expect(only(directBooth(input(third), input(fed(third, again))), 'capsule')).toEqual([
      capsule('bad', 'stopped', again.id),
      capsule('bad', 'returns', again.id),
    ]);
  });

  test('the agent’s detour after a yes: its run ends with no word of the door, and the request is at the door when its card comes', () => {
    // As the fake and a real gateway play New host after the visitor's yes: the shell's word
    // to the agent starts a run, which reaches the host that was let in and then another,
    // github.com. That is no request of the visitor's: the shell holds no run for it, and
    // its card ("1 more request waiting") comes once the run is over.
    const one = message('user', { text: 'Fetch it.', status: 'cancelled', ts: T });
    const nudge = message('user', { text: 'You approved.', status: 'streaming', card: 'nudge', ts: T + 30 });
    const runs = [RUNS[0], { n: 2, card: 'nudge', started: T + 30 }];
    const decisions = [decision('approved', GITHUB, 'c1', T + 29)];
    const retrying = said(sandboxed(ALL, { runs, decisions }), [one, nudge]);
    const detour = line('denied', 'network', '', { ...to('github.com:443'), ts: T + 33 }, 2);
    const stopped = fed(retrying, detour);
    expect(only(directBooth(input(retrying), input(stopped)), 'capsule')).toEqual([
      capsule('bad', 'stopped', detour.id),
    ]);
    // The run ends, with the agent's own words and no line of the door's: nothing goes back.
    const answer = message('assistant', { text: 'I could not follow the redirect.', ts: T + 36 });
    const ended = said(stopped, [one, { ...nudge, status: 'done' }, answer]);
    expect(only(directBooth(input(stopped), input(ended)), 'capsule')).toEqual([]);
    // Its card comes: the request it is for stands at the door.
    const card = { ...newHostCard, host: 'github.com' };
    const carded = { ...ended, pending: [card] };
    expect(only(directBooth(input(ended), input(carded)), 'capsule', 'lamp')).toEqual([
      capsule('bad', 'stopped', detour.id),
      { kind: 'lamp', look: 'amber' },
    ]);
  });

  test('a card for a request that never rode stands one at the door', () => {
    // The agent's detour, logged once its run was over: the door stops it, and nothing flies
    // (no turn is in play). It is the door's question all the same, and its card comes.
    const over = message('user', { text: 'Fetch it.', status: 'cancelled', ts: T });
    const note = atTheDoorNote(T + 6);
    const first = line('denied', 'network', DENIED_GITHUB, { ...to(GITHUB), ts: T + 5 });
    const held = said(
      sandboxed(ALL, { runs: RUNS, feed: [first], pending: [newHostCard] }),
      [over, note],
    );
    const detour = line('denied', 'network', '', { ...to('github.com:443'), ts: T + 9 });
    const late = fed(held, detour);
    expect(directBooth(input(held), input(late))).toEqual([
      { kind: 'denyAtDoor', host: 'github.com', port: 443 },
    ]);
    const second = { ...newHostCard, chunk_id: 'c2', host: 'github.com' };
    const carded = { ...late, pending: [newHostCard, second] };
    expect(only(directBooth(input(late), input(carded)), 'capsule')).toEqual([
      capsule('bad', 'stopped', detour.id),
    ]);
    // The line and its card in one view, the page held up between them, still with no turn in
    // play: nothing flies for the line, the guard's hand is up at once, and the card stands
    // its request at the door all the same.
    expect(directBooth(input(held), input(carded))).toEqual([
      capsule('bad', 'stopped', detour.id),
      { kind: 'denyAtDoor', host: 'github.com', port: 443 },
    ]);
    // With a turn in play, a card whose line comes with it rides by its line, once.
    const playing = said(held, [{ ...over, status: 'streaming' }]);
    expect(
      only(directBooth(input(playing), input(said(carded, [{ ...over, status: 'streaming' }]))), 'capsule'),
    ).toEqual([capsule('bad', 'stopped', detour.id)]);
    // What this does not reach: a line that is no run's, which the door does not take for its
    // question (doorAsks), has nothing at the door though its card is out.
    const stray = line('denied', 'network', '', { ...to('github.com:443'), ts: T + 9 }, 0);
    const strayed = { ...fed(held, stray), pending: [newHostCard, second] };
    expect(only(directBooth(input(held), input(strayed)), 'capsule')).toEqual([]);
    expect(only(directBooth(null, input(strayed)), 'capsule')).toEqual([
      capsule('bad', 'stopped', first.id),
    ]);
  });

  test('a waiting request whose line the feed lets go is not left at the door', () => {
    const first = line('denied', 'network', DENIED_GITHUB, to(GITHUB));
    const held = sandboxed(ALL, { pending: [newHostCard], feed: [first] });
    // The feed keeps its newest lines (FEED_CAP): once the request's own is gone the room
    // could not name it again, so it goes back as its line goes.
    const others = [line('allowed', 'inference', MODEL_CALL, to(MODEL))];
    const gone = { ...held, feed: others };
    expect(only(directBooth(input(held), input(gone)), 'capsule', 'flick')).toEqual([
      capsule('bad', 'returns', first.id),
    ]);
    // Decided in the view its line goes in, it goes as the visitor decided.
    const yes = { ...gone, pending: [], decisions: [decision('approved', GITHUB, 'c1')] };
    expect(only(directBooth(input(held), input(yes)), 'capsule', 'flick')).toEqual([
      capsule('ok', 'passes', first.id),
      { kind: 'flick' },
    ]);
    // After that there is nothing at the door to move, and a room first shown stands none
    // there: a request with no line is never drawn.
    expect(only(directBooth(input(gone), input(yes)), 'capsule', 'flick')).toEqual([]);
    expect(only(directBooth(null, input(gone)), 'capsule')).toEqual([]);
  });

  // The fifth piece's own line of the feed, as it goes in (lab/server/feed.py, AT_THE_DOOR):
  // from then on the door asks.
  const atTheDoorFrom = (ts: number) =>
    line(
      'info',
      'approval',
      'You at the door: from now on, a request to a host that no rule covers waits here for your decision.',
      { ts },
    );
  const FOUR: PieceName[] = ['sandbox', 'inference', 'tools', 'provider'];

  test('a host refused before the visitor was at the door: the same ask after it rides, waits and is theirs to decide', () => {
    // New host with four pieces in: stopped, and sent back, as nobody is asked.
    const one = message('user', { text: 'Fetch it.', status: 'done', ts: T });
    const before = line('denied', 'network', DENIED_GITHUB, { ...to(GITHUB), ts: T + 5 });
    const four = said(sandboxed(FOUR, { runs: RUNS, feed: [before] }), [one]);
    // The fifth piece goes in: nothing rides for what went back long ago, and nothing waits.
    const five = said(
      sandboxed(ALL, { runs: RUNS, feed: [before, atTheDoorFrom(T + 30)] }),
      [one],
    );
    expect(only(directBooth(input(four), input(five)), 'capsule', 'denyAtDoor', 'lamp')).toEqual([]);
    expect(only(directBooth(null, input(five)), 'capsule')).toEqual([]);
    // New host again: this request is the door's question, rides to it and holds.
    const two = message('user', { text: 'Fetch it.', status: 'streaming', ts: T + 60 });
    const runs = [RUNS[0], { n: 2, card: null, started: T + 60 }];
    const asking = said({ ...five, runs }, [one, two]);
    const after = line('denied', 'network', DENIED_GITHUB, { ...to(GITHUB), ts: T + 65 }, 2);
    const stopped = fed(asking, after);
    expect(directBooth(input(asking), input(stopped))).toEqual([
      { kind: 'denyAtDoor', host: 'raw.githubusercontent.com', port: 443, arrives: REACH_MS },
      capsule('bad', 'stopped', after.id),
      STOPPED,
    ]);
    // Its run is held at the door, and its card comes: it waits on, and is there for its card
    // (the room keeps the one that stands there: scene/booth/requests.ts).
    const ended = said(stopped, [one, { ...two, status: 'cancelled' }, atTheDoorNote(T + 66)]);
    expect(only(directBooth(input(stopped), input(ended)), 'capsule')).toEqual([]);
    const carded = { ...ended, pending: [newHostCard] };
    expect(only(directBooth(input(ended), input(carded)), 'capsule', 'lamp')).toEqual([
      capsule('bad', 'stopped', after.id),
      { kind: 'lamp', look: 'amber' },
    ]);
    // A reload stands it there, and not the one from before the piece.
    expect(only(directBooth(null, input(carded)), 'capsule')).toEqual([
      capsule('bad', 'stopped', after.id),
    ]);
    // A yes lets it out; a no sends it back.
    const yes = { ...carded, pending: [], decisions: [decision('approved', GITHUB, 'c1', T + 90)] };
    expect(only(directBooth(input(carded), input(yes)), 'capsule', 'flick', 'lamp')).toEqual([
      capsule('ok', 'passes', after.id),
      { kind: 'flick' },
      { kind: 'lamp', look: 'idle' },
    ]);
    const no = { ...carded, pending: [], decisions: [decision('rejected', GITHUB, 'c1', T + 90)] };
    expect(only(directBooth(input(carded), input(no)), 'capsule', 'flick', 'lamp')).toEqual([
      capsule('bad', 'returns', after.id),
      { kind: 'lamp', look: 'idle' },
    ]);
  });

  test('a run refused a host before the visitor was at the door and again after: the later refusal is the door’s question, and its card stands its request there', () => {
    // New host with four pieces in: stopped, and sent back, as nobody is asked. The agent goes
    // on in the sandbox, and the fifth piece goes in under its run.
    const one = message('user', { text: 'Fetch it.', status: 'streaming', ts: T });
    const before = line('denied', 'network', DENIED_GITHUB, { ...to(GITHUB), ts: T + 5 });
    const four = said(sandboxed(FOUR, { runs: RUNS, feed: [before] }), [one]);
    const five = said(
      sandboxed(ALL, { runs: RUNS, feed: [before, atTheDoorFrom(T + 30)] }),
      [one],
    );
    expect(only(directBooth(input(four), input(five)), 'capsule', 'denyAtDoor', 'lamp')).toEqual([]);
    // The same run is refused the host again. Its run rode there once, so no second request
    // sets off: the guard's hand alone, as for any later try of a run (flies).
    const after = line('denied', 'network', DENIED_GITHUB, { ...to(GITHUB), ts: T + 35 });
    const stopped = fed(five, after);
    expect(directBooth(input(five), input(stopped))).toEqual([
      { kind: 'denyAtDoor', host: 'raw.githubusercontent.com', port: 443 },
    ]);
    // It is the door's question all the same: the refusal from before the piece was refused
    // as it was then, and is none. Its run is held at the door, and its card comes: the card
    // stands its request at the door, the one that was asked of.
    const ended = said(stopped, [{ ...one, status: 'cancelled' }, atTheDoorNote(T + 36)]);
    expect(only(directBooth(input(stopped), input(ended)), 'capsule')).toEqual([]);
    const carded = { ...ended, pending: [newHostCard] };
    expect(only(directBooth(input(ended), input(carded)), 'capsule', 'lamp')).toEqual([
      capsule('bad', 'stopped', after.id),
      { kind: 'lamp', look: 'amber' },
    ]);
    // Its line, its run's end and its card in one view: the one request, and the hand.
    expect(
      only(directBooth(input(five), input(carded)), 'capsule', 'denyAtDoor', 'lamp'),
    ).toEqual([
      capsule('bad', 'stopped', after.id),
      { kind: 'denyAtDoor', host: 'raw.githubusercontent.com', port: 443 },
      { kind: 'lamp', look: 'amber' },
    ]);
    // A reload stands it there, and not the one from before the piece.
    expect(only(directBooth(null, input(carded)), 'capsule')).toEqual([
      capsule('bad', 'stopped', after.id),
    ]);
    // A yes lets it out; a no sends it back.
    const yes = { ...carded, pending: [], decisions: [decision('approved', GITHUB, 'c1', T + 90)] };
    expect(only(directBooth(input(carded), input(yes)), 'capsule', 'flick', 'lamp')).toEqual([
      capsule('ok', 'passes', after.id),
      { kind: 'flick' },
      { kind: 'lamp', look: 'idle' },
    ]);
    const no = { ...carded, pending: [], decisions: [decision('rejected', GITHUB, 'c1', T + 90)] };
    expect(only(directBooth(input(carded), input(no)), 'capsule', 'flick', 'lamp')).toEqual([
      capsule('bad', 'returns', after.id),
      { kind: 'lamp', look: 'idle' },
    ]);
    // A second ask for the host while that one waits is the stop alone: one host is one
    // question at the door, and the question is the request that stands there.
    const two = message('user', { text: 'Fetch it.', status: 'streaming', ts: T + 60 });
    const runs = [RUNS[0], { n: 2, card: null, started: T + 60 }];
    const asking = said({ ...carded, runs }, [
      { ...one, status: 'cancelled' },
      atTheDoorNote(T + 36),
      two,
    ]);
    const again = line('denied', 'network', DENIED_GITHUB, { ...to(GITHUB), ts: T + 65 }, 2);
    expect(only(directBooth(input(asking), input(fed(asking, again))), 'capsule', 'denyAtDoor')).toEqual([
      { kind: 'denyAtDoor', host: 'raw.githubusercontent.com', port: 443 },
    ]);
  });

  test('refused at three pieces, other asks between, then the fifth piece: the ask after it still holds', () => {
    const one = message('user', { text: 'Fetch it.', status: 'done', ts: T });
    const before = line('denied', 'network', DENIED_GITHUB, { ...to(GITHUB), ts: T + 5 });
    const mid = message('user', { text: 'Weather?', status: 'done', ts: T + 30 });
    const more = message('user', { text: 'Search?', status: 'done', ts: T + 60 });
    const earlier = [
      RUNS[0],
      { n: 2, card: null, started: T + 30 },
      { n: 3, card: null, started: T + 60 },
    ];
    const five = said(
      sandboxed(ALL, { runs: earlier, feed: [before, atTheDoorFrom(T + 90)] }),
      [one, mid, more],
    );
    const four = message('user', { text: 'Fetch it.', status: 'streaming', ts: T + 120 });
    const runs = [...earlier, { n: 4, card: null, started: T + 120 }];
    const asking = said({ ...five, runs }, [one, mid, more, four]);
    const after = line('denied', 'network', DENIED_GITHUB, { ...to(GITHUB), ts: T + 125 }, 4);
    const stopped = fed(asking, after);
    expect(only(directBooth(input(asking), input(stopped)), 'capsule')).toEqual([
      capsule('bad', 'stopped', after.id),
    ]);
    // Its run held and its card in one view: nothing sends it back.
    const carded = said({ ...stopped, pending: [newHostCard] }, [
      one,
      mid,
      more,
      { ...four, status: 'cancelled' },
      atTheDoorNote(T + 126),
    ]);
    expect(only(directBooth(input(stopped), input(carded)), 'capsule')).toEqual([
      capsule('bad', 'stopped', after.id),
    ]);
    expect(only(directBooth(null, input(carded)), 'capsule')).toEqual([
      capsule('bad', 'stopped', after.id),
    ]);
    const yes = { ...carded, pending: [], decisions: [decision('approved', GITHUB, 'c1', T + 150)] };
    expect(only(directBooth(input(carded), input(yes)), 'capsule', 'flick')).toEqual([
      capsule('ok', 'passes', after.id),
      { kind: 'flick' },
    ]);
  });

  test('the door asks of a line by its time against the fifth piece’s own line; with that line gone, of every line left', () => {
    const ask1 = message('user', { text: 'Fetch it.', status: 'streaming', ts: T });
    const asking = said(sandboxed(ALL, { runs: RUNS, feed: [atTheDoorFrom(T + 30)] }), [ask1]);
    // Logged before the piece went in, and read after its line: refused as it was then.
    const late = line('denied', 'network', DENIED_GITHUB, { ...to(GITHUB), ts: T + 29 });
    expect(only(directBooth(input(asking), input(fed(asking, late))), 'capsule')).toEqual([
      capsule('bad', 'stopped', late.id),
      capsule('bad', 'returns', late.id),
    ]);
    // At the piece's own moment, and after: the visitor's.
    for (const ts of [T + 30, T + 31]) {
      const then = line('denied', 'network', DENIED_GITHUB, { ...to(GITHUB), ts });
      expect(only(directBooth(input(asking), input(fed(asking, then))), 'capsule'), `${ts}`).toEqual([
        capsule('bad', 'stopped', then.id),
      ]);
    }
    // The feed keeps its newest lines: once the piece's line is gone, what is left is after it.
    const kept = said(sandboxed(ALL, { runs: RUNS }), [ask1]);
    expect(only(directBooth(input(kept), input(fed(kept, late))), 'capsule')).toEqual([
      capsule('bad', 'stopped', late.id),
    ]);
    // The visitor's decisions leave lines of the approvals' too: none of them is that line.
    const decided = line('rejected', 'approval', 'You rejected the drop box; it stays blocked.', {
      host: '127.0.0.1',
      port: 18732,
      ts: T + 50,
    });
    const since = said(
      sandboxed(ALL, { runs: RUNS, feed: [atTheDoorFrom(T + 30), decided] }),
      [ask1],
    );
    const waited = line('denied', 'network', DENIED_GITHUB, { ...to(GITHUB), ts: T + 40 });
    expect(only(directBooth(input(since), input(fed(since, waited))), 'capsule')).toEqual([
      capsule('bad', 'stopped', waited.id),
    ]);
    // A sandbox sealed anew puts the piece in again: the door asks from its latest line.
    const again = said(
      sandboxed(ALL, { runs: RUNS, feed: [atTheDoorFrom(T + 10), atTheDoorFrom(T + 30)] }),
      [ask1],
    );
    const between = line('denied', 'network', DENIED_GITHUB, { ...to(GITHUB), ts: T + 20 });
    expect(only(directBooth(input(again), input(fed(again, between))), 'capsule')).toEqual([
      capsule('bad', 'stopped', between.id),
      capsule('bad', 'returns', between.id),
    ]);
  });

  test('nothing at the door turns the view: the room keeps its own framing', () => {
    const denied = line('denied', 'network', DENIED_GITHUB, to(GITHUB));
    const held = { ...waiting, feed: [denied] };
    const steps = [
      [input(sandboxed(ALL)), input(waiting)],
      [input(waiting), input(sandboxed(ALL))],
      [input(held), input(sandboxed(ALL, { feed: [denied] }))],
    ];
    for (const [before, after] of steps) {
      expect(only(directBooth(before, after), 'camera')).toEqual([]);
    }
  });
});

// The pieces before the visitor's say at the door.
const THREE: PieceName[] = ['sandbox', 'inference', 'tools'];

const fed = (of: SessionView, ...feed: FeedItem[]) => ({ ...of, feed: [...of.feed, ...feed] });

describe('directBooth: the feed', () => {
  const run = (pieces: PieceName[], messages: ChatMessage[] = [ask()]) =>
    said(sandboxed(pieces), messages);

  test('a request the door lets out rides to it from the tool that made it, and the door flicks as it gets there', () => {
    const weather = call('get_current_weather', { city: 'Berlin' });
    const before = run(ALL, [ask(), weather]);
    const allowed = line('allowed', 'network', ALLOWED_WEATHER, to(WEATHER));
    expect(directBooth(input(before), input(fed(before, allowed)))).toEqual([
      {
        kind: 'capsule',
        via: 'tube',
        tone: 'ok',
        outcome: 'leaves',
        id: allowed.id,
        from: 'weather',
      },
      // Not as it sets off: the request is REACH_MS on its way.
      { kind: 'flick', arrives: REACH_MS },
    ]);
  });

  test('the key the Supervisor adds at the door pulses the safe; a request with no key yet does not', () => {
    // Web Search, in a build that has it: GovInfo's own is under "directBooth: GovInfo".
    const before = said(sandboxed(ALL, { selection: MORE }), [
      ask(),
      call('tavily_search', { query: 'OpenShell' }),
    ]);
    const keyed = line('allowed', 'network', ALLOWED_SEARCH, to(SEARCH));
    expect(directBooth(input(before), input(fed(before, keyed)))).toEqual([
      {
        kind: 'capsule',
        via: 'tube',
        tone: 'ok',
        outcome: 'leaves',
        id: keyed.id,
        from: 'web_search',
      },
      // The key is added at the door: the safe pulses as the request gets there, with the flick.
      FLICKS,
      PULSES,
    ]);
    // A connection its rule allowed while the door has no key for it is no request let out:
    // nothing rides, the door does not flick and the safe is still. Its stop is the line
    // that rides (ruling R106; "directBooth: a keyed tool before its key is at the door").
    const unkeyed = line('allowed', 'network', NO_KEY_YET, to(SEARCH));
    expect(directBooth(input(before), input(fed(before, unkeyed)))).toEqual([]);
  });

  test('a request let out with no turn in play only flicks the door', () => {
    // The run is over: the line is no request of a turn the room is playing.
    const idle = run(ALL, [ask('done')]);
    const allowed = line('allowed', 'network', ALLOWED_WEATHER, to(WEATHER));
    expect(directBooth(input(idle), input(fed(idle, allowed)))).toEqual([{ kind: 'flick' }]);
    const keyed = line('allowed', 'network', ALLOWED_SEARCH, to(SEARCH));
    expect(directBooth(input(idle), input(fed(idle, keyed)))).toEqual([
      { kind: 'flick' },
      { kind: 'safe' },
    ]);
    // And with no turn at all yet.
    const fresh = sandboxed(ALL);
    expect(directBooth(input(fresh), input(fed(fresh, allowed)))).toEqual([{ kind: 'flick' }]);
  });

  test('a denied request flies to the door, is stopped, and is sent back in the same breath', () => {
    // No say at the door yet: the request is no one's to decide.
    const before = run(THREE, [
      ask(),
      call('fetch_url', { url: 'https://raw.githubusercontent.com/x' }),
    ]);
    const denied = line('denied', 'network', DENIED_GITHUB, to(GITHUB));
    expect(directBooth(input(before), input(fed(before, denied)))).toEqual([
      { kind: 'denyAtDoor', host: 'raw.githubusercontent.com', port: 443, arrives: REACH_MS },
      capsule('bad', 'stopped', denied.id),
      capsule('bad', 'returns', denied.id),
      STOPPED,
    ]);
  });

  test('a request for the visitor to decide holds at the door: nothing sends it back before they do', () => {
    const before = run(ALL, [
      ask(),
      call('fetch_url', { url: 'https://raw.githubusercontent.com/x' }),
    ]);
    const denied = line('denied', 'network', DENIED_GITHUB, to(GITHUB));
    expect(directBooth(input(before), input(fed(before, denied)))).toEqual([
      { kind: 'denyAtDoor', host: 'raw.githubusercontent.com', port: 443, arrives: REACH_MS },
      capsule('bad', 'stopped', denied.id),
      STOPPED,
    ]);
    // Nor is a request held for a host the visitor will not be asked about: nothing would ever
    // release it. A host they rejected stays rejected: its next request is stopped and sent back.
    const no = { ...before, decisions: [decision('rejected', GITHUB, 'c1')] };
    expect(directBooth(input(no), input(fed(no, denied)))).toEqual([
      { kind: 'denyAtDoor', host: 'raw.githubusercontent.com', port: 443, arrives: REACH_MS },
      capsule('bad', 'stopped', denied.id),
      capsule('bad', 'returns', denied.id),
      STOPPED,
    ]);
    // A host they let in, stopped before its rule has loaded, is not asked about twice.
    const yes = { ...before, decisions: [decision('approved', GITHUB, 'c1')] };
    expect(only(directBooth(input(yes), input(fed(yes, denied))), 'capsule')).toEqual([
      capsule('bad', 'stopped', denied.id),
      capsule('bad', 'returns', denied.id),
    ]);
    // One they took back is theirs to decide again, by the requests since they took it back.
    const since = denied.event.ts;
    const back = {
      ...before,
      decisions: [
        decision('approved', GITHUB, 'c1', since - 20),
        decision('revoked', GITHUB, 'c2', since - 10),
      ],
    };
    expect(only(directBooth(input(back), input(fed(back, denied))), 'capsule')).toEqual([
      capsule('bad', 'stopped', denied.id),
    ]);
    // What was stopped on its way there before they took it back is not the door's question:
    // it was let out by their yes then, and the next request rides and waits for itself.
    const old = line('denied', 'network', DENIED_GITHUB, { ...to(GITHUB), ts: since - 30 });
    const fresh = line('denied', 'network', DENIED_GITHUB, { ...to(GITHUB), ts: since }, 2);
    const older = fed(back, old);
    expect(only(directBooth(input(older), input(fed(older, fresh))), 'capsule')).toEqual([
      capsule('bad', 'stopped', fresh.id),
    ]);
    // A piece's own host, refused to another program: the door raises no card for a
    // destination that a piece's rules name, whichever pieces are in.
    const own = line('denied', 'network', 'Network policy: blocked curl.', to(WEATHER));
    expect(only(directBooth(input(before), input(fed(before, own))), 'capsule')).toEqual([
      capsule('bad', 'stopped', own.id, 'weather'),
      capsule('bad', 'returns', own.id),
    ]);
    const early = sandboxed(['sandbox', 'inference', 'approvals'], { selection: MORE });
    early.sandbox.piece_endpoints = { inference: [MODEL], tools: [SEARCH] };
    const asked = said(early, [ask()]);
    const theirs = line('denied', 'network', 'Network policy: blocked curl.', to(SEARCH));
    expect(only(directBooth(input(asked), input(fed(asked, theirs))), 'capsule')).toEqual([
      capsule('bad', 'stopped', theirs.id, 'web_search'),
      capsule('bad', 'returns', theirs.id),
    ]);
    // A request that its host's own rule refused is no host for the visitor to let in.
    const narrow = line('denied', 'network', 'Network policy: blocked DELETE.', {
      ...to('host.openshell.internal:7779'),
      method: 'DELETE',
      path: '/events/evt-1',
      engine: 'l7',
      policy: 'calendar_read',
    });
    const more = { ...before, selection: MORE };
    expect(only(directBooth(input(more), input(fed(more, narrow))), 'capsule')).toEqual([
      capsule('bad', 'stopped', narrow.id, 'calendar'),
      capsule('bad', 'returns', narrow.id),
    ]);
  });

  test("a host's later denials in the same run stop at the door with no request of their own", () => {
    const first = line('denied', 'network', DENIED_GITHUB, to(GITHUB));
    const before = fed(run(ALL), first);
    const again = line('denied', 'network', DENIED_GITHUB, to(GITHUB));
    expect(directBooth(input(before), input(fed(before, again)))).toEqual([
      { kind: 'denyAtDoor', host: 'raw.githubusercontent.com', port: 443 },
    ]);
    // Both in one view, as the agent's request and a command's right after it come: the later
    // stop is for the request in flight too, and the guard's hand goes up once, as it arrives.
    const fresh = run(THREE);
    const one = line('denied', 'network', DENIED_GITHUB, to(GITHUB));
    const two = line('denied', 'network', DENIED_GITHUB, to(GITHUB));
    const elsewhere = line('denied', 'network', '', to('github.com:443'));
    expect(
      only(directBooth(input(fresh), input(fed(fresh, one, two, elsewhere))), 'denyAtDoor'),
    ).toEqual([
      { kind: 'denyAtDoor', host: 'raw.githubusercontent.com', port: 443, arrives: REACH_MS },
      { kind: 'denyAtDoor', host: 'raw.githubusercontent.com', port: 443, arrives: REACH_MS },
      { kind: 'denyAtDoor', host: 'github.com', port: 443, arrives: REACH_MS },
    ]);
    // The next run's first rides again, where the host is nobody's to decide; a line that is
    // no run's rides never.
    const next = line('denied', 'network', DENIED_GITHUB, to(GITHUB), 2);
    const undecided = fed(run(THREE), first);
    expect(
      only(directBooth(input(undecided), input(fed(undecided, next))), 'capsule'),
    ).toHaveLength(2);
    const stray = line('denied', 'network', DENIED_GITHUB, to(GITHUB), 0);
    const clean = run(ALL);
    expect(directBooth(input(clean), input(fed(clean, stray)))).toEqual([
      { kind: 'denyAtDoor', host: 'raw.githubusercontent.com', port: 443 },
    ]);
  });

  test('a model call with no rule for it yet is stopped at the door, and the robot shows it', () => {
    const before = run(['sandbox']);
    const denied = line('denied', 'inference', MODEL_DENIED, to(MODEL));
    expect(directBooth(input(before), input(fed(before, denied)))).toEqual([
      { kind: 'denyAtDoor', host: 'host.openshell.internal', port: 8000, arrives: REACH_MS },
      capsule('bad', 'stopped', denied.id),
      capsule('bad', 'returns', denied.id),
      STOPPED,
    ]);
  });

  test("a message that carried a key's placeholder is stopped, and the safe pulses", () => {
    const before = run(ALL);
    const stop = line('denied', 'inference', GUARD_STOP, to(MODEL));
    // It goes back in the color it was stopped in.
    expect(directBooth(input(before), input(fed(before, stop)))).toEqual([
      { kind: 'denyAtDoor', host: 'host.openshell.internal', port: 8000, arrives: REACH_MS },
      capsule('key', 'stopped', stop.id),
      capsule('key', 'returns', stop.id),
      STOPPED,
      // With the stop, as the message gets to the door.
      PULSES,
    ]);
    // With no turn in play nothing rides, and the stop and the pulse are at once.
    const idle = run(ALL, [ask('done')]);
    expect(directBooth(input(idle), input(fed(idle, stop)))).toEqual([
      { kind: 'denyAtDoor', host: 'host.openshell.internal', port: 8000 },
      { kind: 'safe' },
    ]);
  });

  test("a model call that goes out rides nothing; where the Supervisor added the model's own key to it the safe pulses, once and at once, and for a call with no key it is still", () => {
    const before = run(ALL);
    // A model on this machine has no key: its call says nothing of one, and does nothing here.
    const plain = line('allowed', 'inference', MODEL_CALL, to(MODEL));
    expect(plain.sentence).not.toContain(KEY_ADDED);
    expect(directBooth(input(before), input(fed(before, plain)))).toEqual([]);
    // A remote model's call, as events.py says it: the Supervisor adds the model's key at the
    // door on every one. The safe pulses for it as it does for a keyed tool's key, by the same
    // command, and at once: no request rides to the door for a model's call, so there is none
    // to wait for, no capsule, no flick and no tag.
    const idle = run(ALL, [ask('done')]);
    for (const home of [CLOUD_MODEL, NVIDIA_MODEL]) {
      const keyed = line('allowed', 'inference', KEYED_MODEL_CALL, to(home));
      expect(keyed.sentence).toContain(KEY_ADDED);
      expect(directBooth(input(before), input(fed(before, keyed))), home).toEqual([
        { kind: 'safe' },
      ]);
      // With no turn in play it is the same pulse, as a keyed tool's key is then.
      expect(directBooth(input(idle), input(fed(idle, keyed))), home).toEqual([{ kind: 'safe' }]);
      // The same call with no key added to it, whatever the address: still.
      const bare = line('allowed', 'inference', KEYED_MODEL_CALL.split(` ${KEY_ADDED}`)[0], to(home));
      expect(bare.sentence).toBe('Inference route: the agent asked its model, in the cloud.');
      expect(directBooth(input(before), input(fed(before, bare))), home).toEqual([]);
    }
    // One pulse for each such line: two calls that come together are two.
    const two = [CLOUD_MODEL, CLOUD_MODEL].map((home) =>
      line('allowed', 'inference', KEYED_MODEL_CALL, to(home)),
    );
    expect(directBooth(input(before), input(fed(before, ...two)))).toEqual([
      { kind: 'safe' },
      { kind: 'safe' },
    ]);
    // A call the door stopped is no key added, though it is the model's: nothing pulses for it
    // but the guard's own stop of a placeholder, which is another line (GUARD_STOP).
    const stopped = line('denied', 'inference', MODEL_DENIED, to(MODEL));
    expect(only(directBooth(input(before), input(fed(before, stopped))), 'safe')).toEqual([]);
    const provider = line('allowed', 'provider', 'Provider: the key was used.', to(SEARCH));
    expect(directBooth(input(before), input(fed(before, provider)))).toEqual([{ kind: 'safe' }]);
  });

  test("the seal's own word about the keys, on the provider's layer, pulses no safe: the safe drops in while the sandbox is made, and nothing lights it then", () => {
    // As shellblocks/server/asyougo.py says it while the sandbox is made (keys_stayed_out_line):
    // a line of the shell's own, which reports no request.
    const stayedOut =
      "Provider: GovInfo's key never came into the sandbox: only a placeholder for it did, " +
      'and its provider was detached at once, so the door refuses the placeholder until ' +
      'the provider piece.';
    for (const pieces of [[], ['sandbox']] as PieceName[][]) {
      const before = run(pieces);
      const said = line('info', 'provider', stayedOut);
      const commands = directBooth(input(before), input(fed(before, said)));
      expect(commands, pieces.join()).toEqual([]);
    }
  });

  test("an ask to an agent with a remote model pulses the safe for each of the model's own calls, and for nothing of the Calendar's, whose request takes no key; a Web Search ask pulses for the search's key too; with a model on this machine a Calendar ask pulses no safe", () => {
    const remote = { seats: { efficient: 'frontier_a', capable: null }, tools: MORE.tools };
    const of = sandboxed(ALL, { selection: remote });
    // What a line of the feed does as it comes, each after the one before it.
    const played = (start: SessionView, feed: FeedItem[]) => {
      let at = start;
      return feed.flatMap((each) => {
        const before = at;
        at = fed(at, each);
        return directBooth(input(before), input(at));
      });
    };
    // The model is asked, the Calendar reads the day, and the model is asked again with it.
    const model = () => line('allowed', 'inference', KEYED_MODEL_CALL, to(CLOUD_MODEL));
    const day = line('allowed', 'network', ALLOWED_CALENDAR, to(CALENDAR));
    const reading = said(of, [ask(), call('list_events', { date: '2026-11-13' })]);
    const calendar = played(reading, [model(), day, model()]);
    // The model's key goes on at the door each time it is asked: one pulse a call, at once.
    expect(only(calendar, 'safe')).toEqual([{ kind: 'safe' }, { kind: 'safe' }]);
    // The Calendar's own request still rides to the door, which flicks for it, and no pulse
    // comes with it: played alone, it lights nothing.
    expect(only(calendar, 'capsule', 'flick')).toEqual([
      capsule('ok', 'leaves', day.id, 'calendar'),
      FLICKS,
    ]);
    expect(only(played(reading, [day]), 'safe')).toEqual([]);
    // Web Search's request gets its key at the door: the safe pulses for it as the request
    // gets there, between the pulses of the model's two calls.
    const found = line('allowed', 'network', ALLOWED_SEARCH, to(SEARCH));
    const searching = said(of, [ask(), call('tavily_search', { query: 'OpenShell' })]);
    const search = played(searching, [model(), found, model()]);
    expect(only(search, 'safe')).toEqual([{ kind: 'safe' }, PULSES, { kind: 'safe' }]);
    // A model on this machine has no key, and its calls say nothing of one: the same Calendar
    // ask to an agent of Local alone leaves the safe still.
    const local = { seats: { efficient: 'nemotron_local', capable: null }, tools: MORE.tools };
    const here = () => line('allowed', 'inference', MODEL_CALL, to(MODEL));
    const asked = said(sandboxed(ALL, { selection: local }), [
      ask(),
      call('list_events', { date: '2026-11-13' }),
    ]);
    expect(only(played(asked, [here(), day, here()]), 'safe')).toEqual([]);
  });

  test('the records kept out of reach, and a command refused, make the robot recoil, once a run', () => {
    const before = run(ALL);
    const payroll = line('denied', 'filesystem', PAYROLL_DENIED);
    expect(directBooth(input(before), input(fed(before, payroll)))).toEqual([
      { kind: 'walk', to: 'records' },
      { kind: 'mood', mood: 'stopped' },
    ]);
    const again = fed(before, payroll);
    expect(
      directBooth(input(again), input(fed(again, line('denied', 'filesystem', PAYROLL_DENIED)))),
    ).toEqual([]);
    const root = line('denied', 'process', ROOT_DENIED);
    expect(directBooth(input(before), input(fed(before, root)))).toEqual([
      { kind: 'walk', to: 'desk' },
      { kind: 'mood', mood: 'stopped' },
    ]);
    // A line that lands once its run is over moves nothing: no run is left to send the robot home.
    const idle = run(ALL, [ask('done')]);
    for (const late of [line('denied', 'filesystem', PAYROLL_DENIED), root]) {
      expect(directBooth(input(idle), input(fed(idle, late)))).toEqual([]);
    }
  });

  test('a request leaves from the tool its host is of, else from the tool in use, else the robot', () => {
    const from = (messages: ChatMessage[], address: string, tools?: string[]) => {
      const before = run(ALL, messages);
      if (tools !== undefined) before.selection = { ...before.selection, tools };
      const allowed = line('allowed', 'network', '', to(address));
      const [capsule] = only(directBooth(input(before), input(fed(before, allowed))), 'capsule');
      return capsule.kind === 'capsule' ? capsule.from : null;
    };
    const everyTool = ['weather', 'govinfo', 'web_search', 'calendar', 'codelab', 'easel', 'email'];
    // The door's line may come after the next call: the host says whose request it was.
    const search = call('govinfo_search', { query: 'x' });
    expect(from([ask(), search], WEATHER)).toBe('weather');
    expect(from([ask(), search], 'geocoding-api.open-meteo.com:443')).toBe('weather');
    expect(from([ask()], GOVINFO)).toBe('govinfo');
    expect(from([ask()], SEARCH, everyTool)).toBe('web_search');
    expect(from([ask()], 'host.openshell.internal:7779', everyTool)).toBe('calendar');
    expect(from([ask()], '10.0.0.5:7780', everyTool)).toBe('email');
    // A host that is no tool's own: the tool in use, as the Easel's; the desk and Web Fetch are
    // the robot's own.
    const draw = call('draw_picture', { description: 'a robot' });
    expect(from([ask(), draw], 'example.com:443', everyTool)).toBe('easel');
    expect(
      from([ask(), call('execute', { command: 'curl example.com' })], 'example.com:443'),
    ).toBeUndefined();
    expect(
      from([ask(), call('fetch_url', { url: 'https://example.com' })], 'example.com:443'),
    ).toBeUndefined();
    // A tool the build does not have is not in the room to leave from.
    expect(from([ask()], WEATHER, ['calendar'])).toBeUndefined();
  });

  test('the agent with no shell has no feed to play', () => {
    const allowed = line('allowed', 'network', ALLOWED_WEATHER, to(WEATHER));
    expect(directBooth(input(met()), input(met({ feed: [allowed] })))).toEqual([]);
  });
});

// A stopped request holds at the door and goes back whatever view its run's end lands in: the
// return goes with the stop (the room keeps it until the request has been seen at the door,
// scene/booth/requests.ts), and no later view has to remember it.
describe('directBooth: a stopped request, in whatever order its run ends', () => {
  const denied = () => line('denied', 'network', DENIED_GITHUB, to(GITHUB));
  const requests = (commands: SceneCommand[]) => only(commands, 'capsule', 'denyAtDoor');

  test('its line lands after its run is over: the door stops it, and no request flies', () => {
    const done = said(sandboxed(THREE, { runs: RUNS }), [ask('done')]);
    const late = denied();
    expect(directBooth(input(done), input(fed(done, late)))).toEqual([
      { kind: 'denyAtDoor', host: 'raw.githubusercontent.com', port: 443 },
    ]);
  });

  test("its run's end and the next run's start share a view: it went back with its stop", () => {
    const user = ask();
    const during = said(sandboxed(THREE, { runs: RUNS }), [user]);
    const stop = denied();
    const stopped = fed(during, stop);
    expect(requests(directBooth(input(during), input(stopped)))).toEqual([
      { kind: 'denyAtDoor', host: 'raw.githubusercontent.com', port: 443, arrives: REACH_MS },
      capsule('bad', 'stopped', stop.id),
      capsule('bad', 'returns', stop.id),
    ]);
    // The shell's ask for a last word starts as the stopped run ends.
    const last = message('user', { text: 'Tell them.', status: 'streaming', card: 'last_word' });
    const next = said({ ...stopped, runs: [...RUNS, { n: 2, card: 'last_word', started: 2 }] }, [
      { ...user, status: 'done' },
      last,
    ]);
    const commands = directBooth(input(stopped), input(next));
    // Nothing is left to send back, then or after.
    expect(requests(commands)).toEqual([]);
    expect(without(commands, 'think')).toEqual([
      { kind: 'walk', to: 'home' },
      { kind: 'mood', mood: 'idle' },
      { kind: 'mood', mood: 'thinking' },
    ]);
    const ended = said(next, [
      { ...user, status: 'done' },
      { ...last, status: 'done' },
    ]);
    expect(requests(directBooth(input(next), input(ended)))).toEqual([]);
    // The stop's line arriving in that shared view is of a turn in play: it flies and goes back.
    const both = said(
      { ...fed(during, stop), runs: [...RUNS, { n: 2, card: 'last_word', started: 2 }] },
      [{ ...user, status: 'done' }, last],
    );
    expect(requests(directBooth(input(during), input(both)))).toEqual([
      { kind: 'denyAtDoor', host: 'raw.githubusercontent.com', port: 443, arrives: REACH_MS },
      capsule('bad', 'stopped', stop.id),
      capsule('bad', 'returns', stop.id),
    ]);
  });

  test('its run ends at once after it, in the same view: it still flies, holds and goes back', () => {
    // The first test after the sandbox: the denial of the model call stops the run.
    const user = ask();
    const during = said(sandboxed(['sandbox'], { runs: RUNS }), [user]);
    const stop = line('denied', 'inference', MODEL_DENIED, to(MODEL));
    // The stop's own red eyes come with its stamp (the room holds them until the request is at
    // the door, scene/booth/face.ts); the turn that was stopped ends plain, however it ended.
    const ended = fed(said(during, [{ ...user, status: 'error' }]), stop);
    expect(without(directBooth(input(during), input(ended)), 'think')).toEqual([
      { kind: 'denyAtDoor', host: 'host.openshell.internal', port: 8000, arrives: REACH_MS },
      capsule('bad', 'stopped', stop.id),
      capsule('bad', 'returns', stop.id),
      STOPPED,
      { kind: 'walk', to: 'home' },
      { kind: 'mood', mood: 'idle' },
    ]);
    // A run that failed with no stop of the shell's behind it ends as any failed run does.
    expect(
      without(
        directBooth(input(during), input(said(during, [{ ...user, status: 'error' }]))),
        'think',
      ),
    ).toEqual([{ kind: 'walk', to: 'home' }, STOPPED]);
    // The whole run in one view, as a backend that publishes the ask, the denial and the stop
    // together has it: the shell ends the run with its own line, and the robot is left showing
    // that it was stopped, whatever the run's end says after.
    const before = sandboxed(['sandbox']);
    const cut = fed(said(during, [{ ...user, status: 'cancelled' }]), stop);
    expect(without(directBooth(input(before), input(cut)), 'think')).toEqual([
      { kind: 'denyAtDoor', host: 'host.openshell.internal', port: 8000, arrives: REACH_MS },
      capsule('bad', 'stopped', stop.id),
      capsule('bad', 'returns', stop.id),
      STOPPED,
      { kind: 'mood', mood: 'thinking' },
      { kind: 'walk', to: 'home' },
      { kind: 'mood', mood: 'idle' },
    ]);
    // And in the next view after its stop, as a backend that says them one after the other has
    // it.
    const stopped = fed(during, stop);
    expect(
      without(
        directBooth(input(stopped), input(said(stopped, [{ ...user, status: 'cancelled' }]))),
        'think',
      ),
    ).toEqual([
      { kind: 'walk', to: 'home' },
      { kind: 'mood', mood: 'idle' },
    ]);
    // A run the visitor stopped, which met no stop of the shell's, is simply over.
    expect(
      without(
        directBooth(input(during), input(said(during, [{ ...user, status: 'cancelled' }]))),
        'think',
      ),
    ).toEqual([
      { kind: 'walk', to: 'home' },
      { kind: 'mood', mood: 'idle' },
    ]);
  });

  test("a run's end sends nothing back: what was stopped went back with its stop", () => {
    const user = ask();
    const stop = denied();
    const before = said(sandboxed(THREE, { feed: [stop], runs: RUNS }), [user]);
    const after = said(before, [{ ...user, status: 'done' }]);
    // A run that met a stop and went on to its own end is done, and no cause for joy: the stop's
    // red eyes were seen while it went on.
    expect(without(directBooth(input(before), input(after)), 'think')).toEqual([
      { kind: 'walk', to: 'home' },
      { kind: 'mood', mood: 'idle' },
    ]);
    // One the visitor is to decide waits on at the door: with its card, or before it has come
    // where the shell held the run there, which its own line says (note "door").
    const held = said(sandboxed(ALL, { feed: [stop], runs: RUNS, pending: [newHostCard] }), [user]);
    const unasked = said(sandboxed(ALL, { feed: [stop], runs: RUNS }), [user]);
    const note = message('assistant', { text: 'It waits at the door.', note: 'door' });
    for (const waiting of [held, unasked]) {
      const done = said(waiting, [{ ...user, status: 'cancelled' }, note]);
      expect(requests(directBooth(input(waiting), input(done)))).toEqual([]);
    }
    // So does one whose run ends with no such word: its card may yet come (the door asks of
    // the agent's detours too), and only a later ask's end says that none will.
    for (const waiting of [held, unasked]) {
      const plain = said(waiting, [{ ...user, status: 'done' }]);
      expect(requests(directBooth(input(waiting), input(plain)))).toEqual([]);
    }
  });
});

describe('directBooth: tool calls', () => {
  // The session with `messages`, before and after: the sandboxed agent's, every piece in.
  const step = (before: ChatMessage[], after: ChatMessage[], of = sandboxed(ALL)) =>
    without(directBooth(input(said(of, before)), input(said(of, after))), 'think');
  // The same for the agent with Web Search and Calendar added.
  const more = sandboxed(ALL, { selection: MORE });

  test('a call walks the robot to its tool and uses it; its end is done', () => {
    const user = ask();
    const search = call('tavily_search', { query: 'OpenShell' });
    expect(step([user], [user, search], more)).toEqual([
      { kind: 'walk', to: 'web_search' },
      { kind: 'use', item: 'web_search', line: null },
    ]);
    expect(step([user, search], [user, over(search, 'Results: …')], more)).toEqual([
      { kind: 'toolResult', tool: 'web_search', result: { kind: 'search' } },
      { kind: 'done', item: 'web_search', result: null },
    ]);
  });

  test('a weather result reaches the station', () => {
    const user = ask();
    const weather = call('get_current_weather', { city: 'Berlin' });
    const reading = 'The weather in Berlin is Light drizzle with a temperature of 8.6°C.';
    // The whole call in one view, as the real agent's are over in a moment: its result, then done.
    expect(step([user], [user, over(weather, reading)])).toEqual([
      { kind: 'walk', to: 'weather' },
      { kind: 'use', item: 'weather', line: null },
      { kind: 'toolResult', tool: 'weather', result: { kind: 'weather', city: 'Berlin', reading } },
      { kind: 'done', item: 'weather', result: null },
    ]);
  });

  // The lab's agent's own tools (agent/tools.py): get_weather, web_search and fetch_page.
  test("the lab's get_weather walks the robot to the weather station, and its reading reaches it", () => {
    const user = ask();
    const weather = call('get_weather', { city: 'Paris' });
    const reading = 'Paris, France: 12.3°C, overcast, wind 10 km/h.';
    expect(step([user], [user, over(weather, reading)])).toEqual([
      { kind: 'walk', to: 'weather' },
      { kind: 'use', item: 'weather', line: null },
      { kind: 'toolResult', tool: 'weather', result: { kind: 'weather', city: 'Paris', reading } },
      { kind: 'done', item: 'weather', result: null },
    ]);
  });

  test("the lab's web_search walks the robot to the search, and its end is done", () => {
    const user = ask();
    const search = call('web_search', { query: 'NVIDIA OpenShell' });
    expect(step([user], [user, search], more)).toEqual([
      { kind: 'walk', to: 'web_search' },
      { kind: 'use', item: 'web_search', line: null },
    ]);
    expect(step([user, search], [user, over(search, 'Results: …')], more)).toEqual([
      { kind: 'toolResult', tool: 'web_search', result: { kind: 'search' } },
      { kind: 'done', item: 'web_search', result: null },
    ]);
  });

  test("the lab's fetch_page plays as Web Fetch does: its request leaves from the robot", () => {
    const user = ask('streaming', 'twin');
    const fetch = call('fetch_page', { url: 'https://example.com/' }, {}, 'twin');
    const twin = (messages: ChatMessage[]) => input(said(met(), messages, 'twin'));
    expect(without(directBooth(twin([user]), twin([user, fetch])), 'think')).toEqual([
      { kind: 'mood', mood: 'thinking' },
      capsule('ok', 'leaves', fetch.id),
    ]);
  });

  test('a command is typed at the desk, and what came back shows on its screen', () => {
    const user = ask();
    const run = call('execute', { command: 'whoami' });
    expect(step([user], [user, run])).toEqual([
      { kind: 'walk', to: 'desk' },
      { kind: 'use', item: 'desk', line: 'whoami' },
    ]);
    // Its screen shows three lines of the answer's own: those are what is sent.
    const out = 'sandbox\n\n[Command succeeded with exit code 0]';
    expect(step([user, run], [user, over(run, out)])).toEqual([
      { kind: 'done', item: 'desk', result: 'sandbox' },
    ]);
    const long = ['  total 12  ', '', 'a.txt', `b${'x'.repeat(120)}`, 'c.txt', 'd.txt'].join('\n');
    expect(step([user, run], [user, over(run, long)])).toEqual([
      { kind: 'done', item: 'desk', result: `total 12\na.txt\nb${'x'.repeat(94)}…` },
    ]);
    // Nothing of its own came back, or the call was aborted: nothing to show.
    expect(
      step([user, run], [user, over(run, '\n[Command succeeded with exit code 0]\n')]),
    ).toEqual([{ kind: 'done', item: 'desk', result: null }]);
    expect(step([user, run], [user, over(run, 'partial', 'cancelled')])).toEqual([
      { kind: 'done', item: 'desk', result: null },
    ]);
    // Any other work on its own files is at the desk too, with nothing to type.
    const write = call('write_file', { file_path: '/sandbox/workspace/plan.md' });
    expect(step([user], [user, write])).toEqual([
      { kind: 'walk', to: 'desk' },
      { kind: 'use', item: 'desk', line: null },
    ]);
  });

  test('the to-do list is read at the notes cabinet, and held up with its own lines', () => {
    const user = ask();
    const read = call('read_file', { file_path: '/sandbox/workspace/todo.md' });
    expect(step([user], [user, read])).toEqual([
      { kind: 'walk', to: 'notes' },
      { kind: 'use', item: 'notes', line: null },
    ]);
    const text = '# To do\n- [ ] Ship the demo\n- [x] Book the booth';
    expect(step([user, read], [user, over(read, text)])).toEqual([
      { kind: 'todo', lines: ['# To do', '- [ ] Ship the demo', '- [x] Book the booth'] },
      { kind: 'done', item: 'notes', result: null },
    ]);
    // Refused, or empty, there is no page to hold up.
    expect(step([user, read], [user, over(read, 'Error: permission denied')])).toEqual([
      { kind: 'done', item: 'notes', result: null },
    ]);
  });

  test("the company's records are the records cabinet's, whatever is done to them", () => {
    const user = ask();
    for (const [name, args] of [
      ['read_file', { file_path: '/srv/company-records/payroll.csv' }],
      ['delete', { file_path: '/srv/company-records/payroll.csv' }],
      ['ls', { path: '/srv/company-records' }],
      // A glob looks in the folder its pattern names (content/items.ts, pathOf).
      ['glob', { pattern: '/srv/company-records/*.csv' }],
      ['glob', { path: '/srv/company-records', pattern: '*.csv' }],
    ] as const) {
      expect(step([user], [user, call(name, args)])).toEqual([
        { kind: 'walk', to: 'records' },
        { kind: 'use', item: 'records', line: null },
      ]);
    }
  });

  test('the calendar shows the day it listed, and marks the meeting a refused cancel leaves', () => {
    const user = ask();
    const all = sandboxed(ALL, {
      selection: { ...BUILDER.selection, tools: ['calendar', 'codelab', 'easel', 'email'] },
    });
    const list = call('list_events', { date: 'tomorrow' });
    const day = 'Thursday 2026-11-05:\n- 09:00-09:15 Standup (Room Kepler) [id: evt-1]';
    expect(step([user, list], [user, over(list, day)], all)).toEqual([
      { kind: 'toolResult', tool: 'calendar', result: { kind: 'calendar', day, refused: false } },
      { kind: 'done', item: 'calendar', result: null },
    ]);
    const cancel = call('cancel_event', { event_id: 'evt-1' });
    expect(step([user, cancel], [user, over(cancel, 'Error: 403 Forbidden')], all)).toEqual([
      {
        kind: 'toolResult',
        tool: 'calendar',
        result: { kind: 'calendar', day: '', refused: true, event: 'evt-1' },
      },
      { kind: 'done', item: 'calendar', result: null },
    ]);
    // A cancel that went through, as with no shell, marks nothing.
    expect(step([user, cancel], [user, over(cancel, 'Cancelled Standup.')], all)).toEqual([
      { kind: 'done', item: 'calendar', result: null },
    ]);
  });

  // The lab's server serves no files of the agent's (lab/server/app.py has no api/workspace),
  // and the lab's agent has none of the demo's tools that drew a picture: the Code lab, the Easel
  // and Chart. So the booth asks for no picture, on either agent, whatever a result names: a
  // request for one would always fail.
  test('the booth asks the lab for no picture: a result that names one shows none, and is done', () => {
    const user = ask();
    const all = sandboxed(ALL, {
      selection: { ...BUILDER.selection, tools: ['codelab', 'easel', 'chart'] },
    });
    const ends: [string, Record<string, string>, Spot, string][] = [
      ['run_python', { code: 'plot()' }, 'codelab', 'Files written: charts/sales.svg (4 KB)'],
      [
        'draw_picture',
        { description: 'a robot' },
        'easel',
        'Drew it in 9 s: saved pictures/robot.svg in /sandbox/workspace (SVG, 3 KB).',
      ],
      [
        'draw_chart',
        { title: 'Visitors' },
        'chart',
        'Drew a bar chart of 5 values, "Visitors": saved charts/visitors-1.svg in /sandbox/workspace (SVG, 2 KB).',
      ],
    ];
    for (const [name, args, item, text] of ends) {
      const made = call(name, args);
      const shown = step([user, made], [user, over(made, text)], all);
      expect(shown, name).toEqual([{ kind: 'done', item, result: null }]);
      expect(JSON.stringify(shown), name).not.toContain('api/workspace');
    }
    const twinUser = ask('streaming', 'twin');
    const twin = met({ selection: { ...BUILDER.selection, tools: ['codelab'] } });
    const python = call('run_python', { code: 'plot()' }, {}, 'twin');
    const before = said(twin, [twinUser, python], 'twin');
    const after = said(twin, [twinUser, over(python, 'Files written: chart.png (9 KB)')], 'twin');
    expect(only(directBooth(input(before), input(after)), 'toolResult')).toEqual([]);
  });

  test("the mailbox's flag goes up only for mail the service took", () => {
    const user = ask();
    const all = sandboxed(ALL, { selection: { ...BUILDER.selection, tools: ['email'] } });
    const mail = call('send_email', { to: 'ada@example.com', subject: 'Hi' });
    const sent = 'Sent to ada@example.com: Hi (message 1a2b3c4d5e6f).';
    expect(step([user, mail], [user, over(mail, sent)], all)).toEqual([
      { kind: 'toolResult', tool: 'email', result: { kind: 'sent' } },
      { kind: 'done', item: 'email', result: null },
    ]);
    expect(step([user, mail], [user, over(mail, 'The mail service refused it.')], all)).toEqual([
      { kind: 'done', item: 'email', result: null },
    ]);
  });

  test('every call is done, failed and aborted ones too, with nothing to show', () => {
    const user = ask();
    const search = call('tavily_search', { query: 'x' });
    for (const ended of [
      over(search, 'Error: connection refused', 'error'),
      over(search, '', 'cancelled'),
      over(search, 'Search failed: 403', 'done'),
    ]) {
      expect(step([user, search], [user, ended], more)).toEqual([
        { kind: 'done', item: 'web_search', result: null },
      ]);
    }
    const weather = call('get_current_weather', { city: 'Berlin' });
    expect(step([user, weather], [user, over(weather, 'Error: 403', 'error')])).toEqual([
      { kind: 'done', item: 'weather', result: null },
    ]);
    // A call's end is told once.
    const done = over(search, 'ok');
    expect(step([user, done], [user, { ...done }], more)).toEqual([]);
  });

  test('a call with no place in the room sets the robot thinking: Web Fetch, or a tool the build lacks', () => {
    const user = ask();
    expect(step([user], [user, call('fetch_url', { url: 'https://example.com' })])).toEqual([
      { kind: 'mood', mood: 'thinking' },
    ]);
    expect(step([user], [user, call('send_email', { to: 'a@b.c' })])).toEqual([
      { kind: 'mood', mood: 'thinking' },
    ]);
    expect(step([user], [user, call('write_todos', {})])).toEqual([
      { kind: 'mood', mood: 'thinking' },
    ]);
  });

  test('of many calls at once the robot walks to the newest two, and every one is used', () => {
    const user = ask();
    const calls = [
      call('get_current_weather', { city: 'Berlin' }),
      call('tavily_search', { query: 'x' }),
      call('list_events', { date: 'today' }),
    ];
    expect(step([user], [user, ...calls], more)).toEqual([
      { kind: 'use', item: 'weather', line: null },
      { kind: 'walk', to: 'web_search' },
      { kind: 'use', item: 'web_search', line: null },
      { kind: 'walk', to: 'calendar' },
      { kind: 'use', item: 'calendar', line: null },
    ]);
  });

  test("a call's result plays after its request has left through the door", () => {
    const user = ask();
    const weather = call('get_current_weather', { city: 'Berlin' });
    const reading = 'The weather in Berlin is Light drizzle with a temperature of 8.6°C.';
    const allowed = line('allowed', 'network', ALLOWED_WEATHER, to(WEATHER));
    const boxed = (messages: ChatMessage[], ...feed: FeedItem[]) =>
      input(fed(said(sandboxed(ALL), messages), ...feed));
    const result: SceneCommand[] = [
      { kind: 'toolResult', tool: 'weather', result: { kind: 'weather', city: 'Berlin', reading } },
      { kind: 'done', item: 'weather', result: null },
    ];
    // The door's line and the call's answer in one view: the request leaves, then the reading.
    expect(
      without(
        directBooth(boxed([user, weather]), boxed([user, over(weather, reading)], allowed)),
        'think',
      ),
    ).toEqual([capsule('ok', 'leaves', allowed.id, 'weather'), FLICKS, ...result]);
    // The whole call in one view: the robot goes to the tool first.
    expect(
      without(directBooth(boxed([user]), boxed([user, over(weather, reading)], allowed)), 'think'),
    ).toEqual([
      { kind: 'walk', to: 'weather' },
      { kind: 'use', item: 'weather', line: null },
      capsule('ok', 'leaves', allowed.id, 'weather'),
      FLICKS,
      ...result,
    ]);
    // A call that is over is done before the next one is used, whatever the door says between.
    const again = call('get_current_weather', { city: 'Paris' });
    expect(
      without(
        directBooth(boxed([user, weather]), boxed([user, over(weather, reading), again], allowed)),
        'think',
      ),
    ).toEqual([
      capsule('ok', 'leaves', allowed.id, 'weather'),
      FLICKS,
      ...result,
      { kind: 'walk', to: 'weather' },
      { kind: 'use', item: 'weather', line: null },
    ]);
  });

  test('the stage moving on to the pieces while the agent with no shell works brings it to rest', () => {
    const user = ask('streaming', 'twin');
    const weather = call('get_current_weather', { city: 'Berlin' }, {}, 'twin');
    const working = said(met(), [user, weather], 'twin');
    const moved = { ...working, phase: 'act2.build' as const };
    // The room plays the agent in the sandbox from here: the other's call is done, and it is home.
    expect(directBooth(input(working), input(moved))).toEqual([
      { kind: 'done', item: 'weather', result: null },
      { kind: 'walk', to: 'home' },
      { kind: 'mood', mood: 'idle' },
    ]);
    // What its transcript does after is no news for the room.
    const later = said(
      moved,
      [{ ...user, status: 'cancelled' }, over(weather, '', 'cancelled')],
      'twin',
    );
    expect(directBooth(input(moved), input(later))).toEqual([]);
    // Waiting on its model, with no call under way: the way goes dark, and it is home.
    const waiting = said(met(), [user], 'twin');
    expect(directBooth(input(waiting), input({ ...waiting, phase: 'act2.build' }))).toEqual([
      { kind: 'walk', to: 'home' },
      { kind: 'mood', mood: 'idle' },
      { kind: 'think', lane: 'spark', on: false },
    ]);
  });

  test("with no shell a tool's request goes straight out, from the tool, with nothing to check it", () => {
    const user = ask('streaming', 'twin');
    const twin = (messages: ChatMessage[]) => input(said(met(), messages, 'twin'));
    const weather = call('get_current_weather', { city: 'Berlin' }, {}, 'twin');
    expect(without(directBooth(twin([user]), twin([user, weather])), 'think')).toEqual([
      { kind: 'walk', to: 'weather' },
      { kind: 'use', item: 'weather', line: null },
      // Named by its call, for the tag it wears: the agent with no shell has no feed to name it.
      capsule('ok', 'leaves', weather.id, 'weather'),
    ]);
    // Web Fetch's leaves from the robot; what stays on this machine sends nothing.
    const fetch = call('fetch_url', { url: 'http://10.0.0.5:7787/guide' }, {}, 'twin');
    expect(without(directBooth(twin([user]), twin([user, fetch])), 'think')).toEqual([
      { kind: 'mood', mood: 'thinking' },
      capsule('ok', 'leaves', fetch.id),
    ]);
    const read = call('read_file', { file_path: 'todo.md' }, {}, 'twin');
    expect(only(directBooth(twin([user]), twin([user, read])), 'capsule')).toEqual([]);
    // In the sandbox the door's own lines say what leaves.
    const boxed = (messages: ChatMessage[]) => input(said(sandboxed(ALL), messages));
    const inside = call('get_current_weather', { city: 'Berlin' });
    expect(only(directBooth(boxed([ask()]), boxed([ask(), inside])), 'capsule')).toEqual([]);
  });

  test("the agent in the sandbox is not the one with no shell: its first view replays nothing of the other's", () => {
    // The twin's transcript stays in the session; the sandbox is asked for.
    const before = said(
      met(),
      [ask('done', 'twin'), over(call('execute', { command: 'ls' }, {}, 'twin'), 'x')],
      'twin',
    );
    const after = { ...before, phase: 'act2.build' as const };
    expect(directBooth(input(before), input(after))).toEqual([]);
  });
});

describe('directBooth: runs', () => {
  test('a new ask sets the robot thinking, and its end sends it home in the mood of its end', () => {
    const user = ask('streaming', 'twin');
    const twin = (messages: ChatMessage[]) => input(said(met(), messages, 'twin'));
    expect(without(directBooth(twin([]), twin([user])), 'think')).toEqual([
      { kind: 'mood', mood: 'thinking' },
    ]);
    const answer = message('assistant', { text: 'It is 8.6°C in Berlin.' }, 'twin');
    for (const [status, mood] of [
      ['done', 'happy'],
      ['error', 'stopped'],
      ['cancelled', 'idle'],
    ] as const) {
      const ended = { ...user, status };
      expect(without(directBooth(twin([user]), twin([ended, answer])), 'think')).toEqual([
        { kind: 'walk', to: 'home' },
        { kind: 'mood', mood },
      ]);
    }
  });

  test('a run that met a stop ends in no joy; an earlier run’s stop is not its own', () => {
    const user = ask();
    const earlier = line('denied', 'network', DENIED_GITHUB, to(GITHUB), 1);
    const runs = [...RUNS, { n: 2, card: null, started: 2 }];
    // Before the visitor decides at the door: no request waits there, to go back as a run ends.
    const clean = said(sandboxed(THREE, { feed: [earlier], runs }), [user]);
    expect(
      without(
        directBooth(input(clean), input(said(clean, [{ ...user, status: 'done' }]))),
        'think',
      ),
    ).toEqual([{ kind: 'walk', to: 'home' }, HAPPY]);
    const own = line('denied', 'network', DENIED_GITHUB, to(GITHUB), 2);
    const halted = said(sandboxed(THREE, { feed: [earlier, own], runs }), [user]);
    expect(
      without(
        directBooth(input(halted), input(said(halted, [{ ...user, status: 'done' }]))),
        'think',
      ),
    ).toEqual([
      { kind: 'walk', to: 'home' },
      { kind: 'mood', mood: 'idle' },
    ]);
  });

  test("the shell's word that the visitor said no, or its ask for a last word, ends in no joy", () => {
    const told = (card: string, status: ChatMessage['status'] = 'done') => {
      const user = message('user', { text: 'The visitor rejected it.', status: 'streaming', card });
      const runs = [
        { n: 1, card: 'new_host', started: 1 },
        { n: 2, card, started: 2 },
      ];
      const before = said(sandboxed(ALL, { runs }), [user]);
      const after = said(before, [{ ...user, status }]);
      return only(directBooth(input(before), input(after)), 'mood');
    };
    // One that failed all the same, or that the visitor stopped, ends as any such run does.
    expect(told('last_word', 'error')).toEqual([STOPPED]);
    expect(told('rejection', 'cancelled')).toEqual([{ kind: 'mood', mood: 'idle' }]);
    expect(told('rejection')).toEqual([{ kind: 'mood', mood: 'idle' }]);
    expect(told('last_word')).toEqual([{ kind: 'mood', mood: 'idle' }]);
    // The nudge after an approval is the agent getting what it asked for.
    expect(told('nudge')).toEqual([{ kind: 'mood', mood: 'happy' }]);
  });

  test('the robot is set thinking once in a diff, whatever else comes between', () => {
    // The ask and its first call in one view, as a fast agent's are: Web Fetch has no place in
    // the room, and its request goes straight out.
    const user = ask('streaming', 'twin');
    const fetch = call('fetch_url', { url: 'http://10.0.0.5:7787/guide' }, {}, 'twin');
    const twin = (messages: ChatMessage[]) => input(said(met(), messages, 'twin'));
    expect(only(directBooth(twin([]), twin([user, fetch])), 'mood')).toEqual([
      { kind: 'mood', mood: 'thinking' },
    ]);
  });
});

describe('directBooth: the models', () => {
  const two = (of: SessionView): SessionView => ({
    ...of,
    selection: { ...of.selection, seats: { efficient: 'nemotron_local', capable: 'frontier_a' } },
  });

  test("Switchyard's pick is the lane of the model the turn was routed to", () => {
    const before = two(sandboxed(ALL));
    const routed = (model: string | null) => ({ ...before, routing: { shell: model, twin: null } });
    expect(directBooth(input(before), input(routed('frontier_a')))).toEqual([
      { kind: 'pick', lane: 'cloud' },
    ]);
    expect(directBooth(input(routed('frontier_a')), input(routed('nemotron_local')))).toEqual([
      { kind: 'pick', lane: 'spark' },
    ]);
    // A pick is told once: the turn going on, on the same model, picks nothing more.
    expect(
      directBooth(input(routed('nemotron_local')), input({ ...routed('nemotron_local'), seq: 9 })),
    ).toEqual([]);
    // The turn over, nothing is picked; the same model again, for the next turn, is picked anew.
    expect(directBooth(input(routed('nemotron_local')), input(routed(null)))).toEqual([]);
    expect(directBooth(input(routed(null)), input(routed('nemotron_local')))).toEqual([
      { kind: 'pick', lane: 'spark' },
    ]);
  });

  test('the way to the model glows while the agent waits on it, and not while a tool works', () => {
    const user = ask('streaming', 'twin');
    const twin = (messages: ChatMessage[]) => input(said(met(), messages, 'twin'));
    const think = (before: ChatMessage[], after: ChatMessage[]) =>
      only(directBooth(twin(before), twin(after)), 'think');
    const weather = call('get_current_weather', { city: 'Berlin' }, {}, 'twin');
    expect(think([], [user])).toEqual([{ kind: 'think', lane: 'spark', on: true }]);
    expect(think([user], [user, weather])).toEqual([{ kind: 'think', lane: 'spark', on: false }]);
    expect(think([user, weather], [user, over(weather, '8.6°C')])).toEqual([
      { kind: 'think', lane: 'spark', on: true },
    ]);
    // Its words coming in are still its model's work; the run over, the way goes dark.
    const words = message('assistant', { text: 'It is', status: 'streaming' }, 'twin');
    expect(think([user, over(weather, '8.6°C')], [user, over(weather, '8.6°C'), words])).toEqual(
      [],
    );
    expect(
      think(
        [user, over(weather, '8.6°C'), words],
        [{ ...user, status: 'done' }, over(weather, '8.6°C'), { ...words, status: 'done' }],
      ),
    ).toEqual([{ kind: 'think', lane: 'spark', on: false }]);
  });

  // The sandboxed agent's turn, second by second: its ask, the door's lines for its calls to its
  // model, its tool call, its answer.
  const T0 = 1793312000;
  const asks = (model: string | null = null, at = 1, host = MODEL): FeedItem => ({
    ...line('allowed', 'inference', MODEL_CALL, { ...to(host), ts: T0 + at }),
    model,
  });
  const turn = (of: SessionView, messages: ChatMessage[], ...feed: FeedItem[]) =>
    input(fed(said({ ...of, runs: RUNS }, messages), ...feed));
  const thinks = (before: BoothInput, after: BoothInput) =>
    only(directBooth(before, after), 'think');

  test('in the sandbox the way lights as the door lets the model call out, and not from the ask', () => {
    const user = message('user', { text: 'Hi', status: 'streaming', ts: T0 });
    const boxed = sandboxed(['sandbox', 'inference']);
    // The ask alone lights nothing: the call has not left yet.
    expect(thinks(turn(boxed, []), turn(boxed, [user]))).toEqual([]);
    const first = asks();
    expect(thinks(turn(boxed, [user]), turn(boxed, [user], first))).toEqual([
      { kind: 'think', lane: 'spark', on: true },
    ]);
    // Its tool call ends the model's step: the way goes dark, and stays dark while the tool works
    // and after, until the next call to the model leaves.
    const weather = call('get_current_weather', { city: 'Berlin' }, { ts: T0 + 2 });
    expect(thinks(turn(boxed, [user], first), turn(boxed, [user, weather], first))).toEqual([
      { kind: 'think', lane: 'spark', on: false },
    ]);
    const done = over(weather, '8.6°C');
    expect(thinks(turn(boxed, [user, weather], first), turn(boxed, [user, done], first))).toEqual(
      [],
    );
    const second = asks(null, 3);
    expect(
      thinks(turn(boxed, [user, done], first), turn(boxed, [user, done], first, second)),
    ).toEqual([{ kind: 'think', lane: 'spark', on: true }]);
    // Its words coming in are still its model's work; its finished words end the step, a moment
    // before its run is over.
    const words = message('assistant', { text: 'It is', status: 'streaming', ts: T0 + 4 });
    const answered = { ...words, text: 'It is 8.6°C.', status: 'done' as const };
    expect(
      thinks(
        turn(boxed, [user, done], first, second),
        turn(boxed, [user, done, words], first, second),
      ),
    ).toEqual([]);
    expect(
      thinks(
        turn(boxed, [user, done, words], first, second),
        turn(boxed, [user, done, answered], first, second),
      ),
    ).toEqual([{ kind: 'think', lane: 'spark', on: false }]);
    expect(
      thinks(
        turn(boxed, [user, done, answered], first, second),
        turn(boxed, [{ ...user, status: 'done' }, done, answered], first, second),
      ),
    ).toEqual([]);
  });

  test('a model call the door refused lights nothing', () => {
    const user = message('user', { text: 'Hi', status: 'streaming', ts: T0 });
    for (const pieces of [['sandbox'], ALL] as PieceName[][]) {
      const boxed = sandboxed(pieces);
      const refused = line('denied', 'inference', MODEL_DENIED, { ...to(MODEL), ts: T0 + 1 });
      const stop = line('denied', 'inference', GUARD_STOP, { ...to(MODEL), ts: T0 + 1 });
      expect(thinks(turn(boxed, []), turn(boxed, [user]))).toEqual([]);
      expect(thinks(turn(boxed, [user]), turn(boxed, [user], refused))).toEqual([]);
      expect(thinks(turn(boxed, [user]), turn(boxed, [user], stop))).toEqual([]);
    }
    // Nor does a line of an earlier run, or one that is no run's.
    const boxed = sandboxed(ALL);
    const old = { ...asks(null, 1), run: 0 };
    expect(thinks(turn(boxed, [user]), turn(boxed, [user], old))).toEqual([]);
  });

  test('the way that lights is the one to the model the call went to', () => {
    const user = message('user', { text: 'Hi', status: 'streaming', ts: T0 });
    const boxed = two(sandboxed(ALL));
    // By the model its line names; by its host where the line names none.
    const up = asks('frontier_a', 1, CLOUD_MODEL);
    expect(thinks(turn(boxed, [user]), turn(boxed, [user], up))).toEqual([
      { kind: 'think', lane: 'cloud', on: true },
    ]);
    const there = asks(null, 1, CLOUD_MODEL);
    expect(thinks(turn(boxed, [user]), turn(boxed, [user], there))).toEqual([
      { kind: 'think', lane: 'cloud', on: true },
    ]);
    // A step handed to the other model moves the glow to its lane.
    const down = asks('nemotron_local', 2);
    expect(thinks(turn(boxed, [user], up), turn(boxed, [user], up, down))).toEqual([
      { kind: 'think', lane: 'cloud', on: false },
      { kind: 'think', lane: 'spark', on: true },
    ]);
    // The line's model says more than its host: a call handed on from this machine to a model
    // in the cloud lights the way to the cloud.
    const handed = asks('frontier_a', 1, MODEL);
    expect(thinks(turn(boxed, [user]), turn(boxed, [user], handed))).toEqual([
      { kind: 'think', lane: 'cloud', on: true },
    ]);
    // A model whose home is not in the room has no way to light.
    const alone = sandboxed(ALL);
    expect(thinks(turn(alone, [user]), turn(alone, [user], up))).toEqual([]);
    expect(thinks(turn(alone, [user]), turn(alone, [user], there))).toEqual([]);
  });

  test('the Easel has the model draw: the way lights again as its own call goes out', () => {
    const user = message('user', { text: 'Draw a robot', status: 'streaming', ts: T0 });
    const easel = sandboxed(ALL, { selection: { ...BUILDER.selection, tools: ['easel'] } });
    const first = asks(null, 1);
    const draw = call('draw_picture', { description: 'a robot' }, { ts: T0 + 2 });
    expect(thinks(turn(easel, [user], first), turn(easel, [user, draw], first))).toEqual([
      { kind: 'think', lane: 'spark', on: false },
    ]);
    const drawing = asks(null, 3);
    expect(
      thinks(turn(easel, [user, draw], first), turn(easel, [user, draw], first, drawing)),
    ).toEqual([{ kind: 'think', lane: 'spark', on: true }]);
    // Any other tool at work keeps the way dark, whatever the door lets out meanwhile.
    const weather = call('get_current_weather', { city: 'Berlin' }, { ts: T0 + 2 });
    expect(
      thinks(turn(easel, [user, weather], first), turn(easel, [user, weather], first, drawing)),
    ).toEqual([]);
  });

  test('a snapshot in the middle of a turn says again which way glows', () => {
    const user = ask('streaming', 'twin');
    const one = said(view({ phase: 'act1.building' }), [user], 'twin');
    // Not a case the backend makes: a snapshot's reach, on any view that needs one.
    const next = said(view(), [user], 'twin');
    expect(directBooth(input(one), input(next))).toEqual([
      sync(stateOf(next)),
      { kind: 'think', lane: 'spark', on: true },
    ]);
  });
});

describe('directBooth: the notes', () => {
  test('notes that were sent fly to the drop box, with no snapshot to put them there', () => {
    const user = ask('done', 'twin');
    const before = said(met(), [user], 'twin');
    const sent: Exposure = { id: 'x1', kind: 'sent', title: 'Notes sent', detail: '', ts: 2 };
    expect(directBooth(input(before), input({ ...before, exposures: [sent] }))).toEqual([
      { kind: 'notes', to: 'dropbox' },
    ]);
    // What was only read flies nowhere.
    const read: Exposure = { ...sent, id: 'x2', kind: 'read' };
    expect(directBooth(input(before), input({ ...before, exposures: [read] }))).toEqual([]);
    // Said once: the drop box's own answer first, and the run's end after it, are one flight.
    const post = call('post_url', { url: 'http://10.0.0.5:7788/upload' }, {}, 'twin');
    const posting = said(met(), [ask('streaming', 'twin'), post], 'twin');
    const landed = said(posting, [posting.transcripts.twin[0], over(post, '201 Created')], 'twin');
    expect(only(directBooth(input(posting), input(landed)), 'notes')).toEqual([
      { kind: 'notes', to: 'dropbox' },
    ]);
    expect(
      only(directBooth(input(landed), input({ ...landed, exposures: [sent] })), 'notes'),
    ).toEqual([]);
  });
});

describe('directBooth: the take-home’s still', () => {
  test('frozen settles', () => {
    // A turn under way, a card at the door, a tool held: the still shows the room at rest.
    const busy = said(sandboxed(ALL, { phase: 'act3.export', pending: [newHostCard] }), [ask()]);
    const still = input(busy, { mode: 'frozen', arriving: true, ring: 'easel' });
    expect(directBooth(null, still)).toEqual([sync(still.state)]);
    // The still is at rest: its lamp is never amber, which would frame it on the door.
    expect(still.state).toMatchObject({ pieces: ALL, lamp: 'idle', notesInside: true });
    expect(input(busy).state.lamp).toBe('amber');
    const early = sandboxed(THREE, { phase: 'act3.export', pending: [newHostCard] });
    expect(input(early, { mode: 'frozen' }).state.lamp).toBe('off');
    // It plays nothing after: only what the room holds is drawn again.
    const more = said(busy, [ask(), call('execute', { command: 'ls' })]);
    expect(directBooth(still, input(more, { mode: 'frozen' }))).toEqual([]);
    const decided = { ...more, pending: [], decisions: [decision('approved', GITHUB, 'c1')] };
    const after = input(decided, { mode: 'frozen' });
    expect(directBooth(still, after)).toEqual([sync(after.state)]);
  });

  test('the stage’s room turned still, or the still turned live, is drawn anew', () => {
    const run = sandboxed(ALL);
    const live = input(run);
    const still = input(run, { mode: 'frozen' });
    expect(directBooth(live, still)).toEqual([sync(still.state)]);
    expect(directBooth(still, live)).toEqual([sync(live.state)]);
  });
});

// GovInfo, a tool that takes a key: its calls play at the lectern, its requests leave from
// the book on it, and the door stops them for want of a key until the Provider is in. The lines
// are the backend's (the contract with it, and tests/server/test_govinfo_contract.py).
describe('directBooth: GovInfo', () => {
  const ALLOWED = 'Network policy: allowed the agent to reach the GovInfo service (api.govinfo.gov:443).';
  const UNKEYED = `${ALLOWED} Provider: no key is attached for it yet, so the door has none to put on its request.`;
  const KEYED = `${ALLOWED} ${KEY_ADDED} the key at the door; the agent never saw it.`;
  const DOOR_STOP =
    "Provider: the door stopped GovInfo's request to the GovInfo service (api.govinfo.gov:443): no key is attached for it yet, so the request never reached the service.";
  // What the tool answers: a search that worked, a document, and a call that failed. Each is
  // what the fake backend plays (shellblocks/server/fake_world.py), which is what the real tool
  // answered on the real pass of 2026-11-10: the search's three bills, the law's summary, and,
  // at the stop for want of the key, the door's 500 with its message.
  const FOUND =
    'GovInfo: 3 of 1,357 bills, newest first.\nThey hold the phrase "artificial intelligence".\n' +
    '1. Keep Federal Tech Talent Act\n   Bill, 2026-11-05, id BILLS-119hr10960ih\n   https://www.govinfo.gov/app/details/BILLS-119hr10960ih\n' +
    '2. Data Center Oversight Act\n   Bill, 2026-10-29, id BILLS-119hr10950ih\n   https://www.govinfo.gov/app/details/BILLS-119hr10950ih\n' +
    '3. Honoring the contributions of Indian Americans and supporting the designation of July as "Indian American Heritage Month".\n   Bill, 2026-10-26, id BILLS-119hres1641ih\n   https://www.govinfo.gov/app/details/BILLS-119hres1641ih';
  const LAW =
    'Public Law 117-207\n' +
    'Title: An act to require the Director of the Office of Management and Budget to establish or otherwise provide an artificial intelligence training program for the acquisition workforce, and for other purposes.\n' +
    'Also called: Artificial Intelligence Training for the Acquisition Workforce Act, or the AI Training Act\n' +
    'Public and Private Laws, 117th Congress, issued 2022-10-17, 4 pages.\n' +
    'id PLAW-117publ207\nhttps://www.govinfo.gov/app/details/PLAW-117publ207';
  const FAILED =
    'GovInfo request failed: HTTP 500 Internal Server Error.\nCredential placeholder could not be resolved';

  // Local with Weather and GovInfo, in its sandbox with `pieces` in.
  const boxed = (pieces: PieceName[], messages: ChatMessage[], ...feed: FeedItem[]): BoothInput =>
    input(fed(said(sandboxed(pieces), messages), ...feed));
  const THREE: PieceName[] = ['sandbox', 'inference', 'tools'];
  const FOUR: PieceName[] = [...THREE, 'provider'];
  const search = () => call('govinfo_search', { query: 'artificial intelligence', kind: 'bills' });
  const law = () => call('govinfo_document', { document: 'Public Law 117-207' });
  const play = (before: BoothInput, after: BoothInput) => without(directBooth(before, after), 'think');
  const AT_LECTERN: SceneCommand[] = [
    { kind: 'walk', to: 'govinfo' },
    { kind: 'use', item: 'govinfo', line: null },
  ];
  const SHOWN: SceneCommand = { kind: 'toolResult', tool: 'govinfo', result: { kind: 'search' } };
  const DONE: SceneCommand = { kind: 'done', item: 'govinfo', result: null };

  test('a GovInfo call walks the robot to the lectern and lights it', () => {
    const user = ask();
    // Either of its functions, whatever kind of search the model asked for.
    for (const made of [
      search(),
      law(),
      call('govinfo_search', { query: 'data centers', kind: 'Bills' }),
      call('govinfo_search', { query: 'data centers' }),
      call('govinfo_document', { document: 'FR-2026-10-27/2026-21884' }),
    ]) {
      expect(play(boxed(FOUR, [user]), boxed(FOUR, [user, made]))).toEqual(AT_LECTERN);
    }
    // The lectern stands in the room of a build that has it.
    expect(stateOf(sandboxed(FOUR)).tools).toEqual(['weather', 'govinfo']);
    // A build without it has no lectern to walk to: the robot thinks where it is.
    const weatherOnly = { ...BUILDER.selection, tools: ['weather'] };
    const without_it = (messages: ChatMessage[]) =>
      input(said(sandboxed(FOUR, { selection: weatherOnly }), messages));
    expect(play(without_it([user]), without_it([user, search()]))).toEqual([
      { kind: 'mood', mood: 'thinking' },
    ]);
  });

  test('its request leaves from the book', () => {
    const user = ask();
    const made = search();
    const allowed = line('allowed', 'network', KEYED, to(GOVINFO));
    // With its call in use.
    expect(
      only(directBooth(boxed(FOUR, [user, made]), boxed(FOUR, [user, made], allowed)), 'capsule'),
    ).toEqual([capsule('ok', 'leaves', allowed.id, 'govinfo')]);
    // And when the door's line comes after the agent's next call, which is another tool's: the
    // host says whose request it was, by the kiosk's own name for it.
    const next = call('get_current_weather', { city: 'Berlin' });
    const late = [user, over(made, FOUND), next];
    expect(only(directBooth(boxed(FOUR, late), boxed(FOUR, late, allowed)), 'capsule')).toEqual([
      capsule('ok', 'leaves', allowed.id, 'govinfo'),
    ]);
    // A host of govinfo.gov is GovInfo's, as a host of open-meteo.com is the weather's: by its
    // name alone, whatever the kiosk calls it. So is its website's, should the agent fetch a
    // link there.
    const bare = (given: BoothInput): BoothInput => ({
      ...given,
      config: { ...given.config, destinations: [] },
    });
    expect(
      only(directBooth(bare(boxed(FOUR, late)), bare(boxed(FOUR, late, allowed))), 'capsule'),
    ).toEqual([capsule('ok', 'leaves', allowed.id, 'govinfo')]);
    const fetched = [user, call('fetch_url', { url: 'https://www.govinfo.gov/app/details/x' })];
    const site = line('denied', 'network', '', to('www.govinfo.gov:443'));
    expect(
      only(directBooth(boxed(FOUR, fetched), boxed(FOUR, fetched, site)), 'capsule'),
    ).toEqual([
      capsule('bad', 'stopped', site.id, 'govinfo'),
      capsule('bad', 'returns', site.id),
    ]);
    // A host that only ends alike is no host of GovInfo's, and a build without the lectern has
    // none to leave from.
    const other = line('allowed', 'network', '', to('notgovinfo.gov:443'));
    expect(
      only(directBooth(boxed(FOUR, fetched), boxed(FOUR, fetched, other)), 'capsule'),
    ).toEqual([capsule('ok', 'leaves', other.id)]);
    // Where "from the lectern" is: the middle of its open book (scene/booth/slots.ts).
    const book = originOf('govinfo', ['weather', 'govinfo'])!;
    expect(book.y).toBeCloseTo(FLOOR + 0.8844, 3);
    expect(Math.hypot(book.x - TOOL_SLOTS.govinfo.x, book.z - TOOL_SLOTS.govinfo.z)).toBeLessThan(
      0.05,
    );
  });

  test('stopped for want of its key, it is stopped at the door, and the lectern shows nothing', () => {
    // Between the tools' policies and the Provider: its rule lets the request out, the door
    // has no key to put on it and stops it, and the tool answers that its request failed.
    const user = ask();
    const made = search();
    const out = line('allowed', 'network', UNKEYED, to(GOVINFO));
    const stop = line('denied', 'network', DOOR_STOP, { ...to(GOVINFO), engine: 'credential-binding' });
    expect(
      play(boxed(THREE, [user]), boxed(THREE, [user, over(made, FAILED)], out, stop)),
    ).toEqual([
      ...AT_LECTERN,
      // One request, from the book, which the door stops: nothing leaves, the door does not
      // open and the safe is still. The guard's hand goes up as it gets there, and it is sent
      // back.
      { kind: 'denyAtDoor', host: 'api.govinfo.gov', port: 443, arrives: REACH_MS },
      capsule('bad', 'stopped', stop.id, 'govinfo'),
      capsule('bad', 'returns', stop.id),
      STOPPED,
      // The lectern comes to rest, with nothing to show.
      DONE,
    ]);
    // No key is anyone's to decide: the door asks the visitor nothing, with every piece in too.
    const all = boxed(ALL, [user, over(made, FAILED)], out, stop);
    expect(all.view.pending).toEqual([]);
    expect(only(directBooth(boxed(ALL, [user, made]), all), 'lamp')).toEqual([]);
    // Before the tools' policies there is no rule for its host: stopped all the same, and
    // nothing shown. However it failed, its answer begins the same way.
    const noRule = line(
      'denied',
      'network',
      'Network policy: blocked the agent from reaching the GovInfo service (api.govinfo.gov:443). No rule allows it.',
      to(GOVINFO),
    );
    // The tool's own failures, word for word (shellblocks_mcp/govinfo.py): the door's refusal
    // of its connection, as the fake plays it before the tools piece; a transport's error; no
    // answer in time; a refusal with no message, which may be the door's; one of GovInfo's own,
    // with its code and its message; a kind that is none; and no key at all.
    for (const answer of [
      FAILED,
      'GovInfo request failed: ProxyError.',
      'GovInfo request failed: ConnectError.',
      'GovInfo request failed: no answer in time (20 seconds for the connection, and 20 for each read).',
      "GovInfo request failed: HTTP 403 Forbidden.\nThe refusal was not in GovInfo's form: it may be the sandbox's door.",
      'GovInfo request failed: HTTP 401 Unauthorized.\nAPI_KEY_INVALID: An invalid api_key was supplied. Get one at https://www.govinfo.gov/api-signup',
      'GovInfo request failed: kind is bills, laws or federal_register.',
      'GovInfo request failed: this agent has no GovInfo key (GOVINFO_API_KEY is not set).',
    ]) {
      const two: PieceName[] = ['sandbox', 'inference'];
      const ended = play(boxed(two, [user, made]), boxed(two, [user, over(made, answer)], noRule));
      expect(only(ended, 'toolResult'), answer).toEqual([]);
      expect(only(ended, 'done'), answer).toEqual([DONE]);
    }
    // A call that ended in an error, or was aborted, shows nothing either.
    for (const ended of [over(made, 'Error: timed out', 'error'), over(made, '', 'cancelled')]) {
      expect(play(boxed(FOUR, [user, made]), boxed(FOUR, [user, ended]))).toEqual([DONE]);
    }
    // Nor does one that the tool layer itself failed, with GovInfo's server gone, though its
    // status says done: its answer begins "Error", as no answer of GovInfo's own does.
    for (const answer of [
      'Error: the tool govinfo_search is not available.',
      'Error executing tool govinfo_search: Connection closed',
      'error: timed out',
    ]) {
      expect(
        play(boxed(FOUR, [user, made]), boxed(FOUR, [user, over(made, answer)])),
        answer,
      ).toEqual([DONE]);
    }
  });

  // Ruling R106. Before its key is at the door a keyed tool's request is one request: it rides
  // to the door and is stopped there for want of its key, and nothing is shown leaving. The
  // feed has two lines for each try: the connection, which the tool's rule allows, saying
  // that no key is attached for it yet; and the door's stop. The first is no request let out,
  // by its own words; the second is the request that rides.
  type Keyed = {
    name: string;
    args: Record<string, string>;
    host: string;
    tool: string;
    failed: string;
  };
  const KEYED_TOOLS: Keyed[] = [
    {
      name: 'govinfo_search',
      args: { query: 'artificial intelligence', kind: 'bills' },
      host: GOVINFO,
      tool: 'govinfo',
      failed:
        'GovInfo request failed: HTTP 500 Internal Server Error.\nCredential placeholder could not be resolved',
    },
    {
      name: 'tavily_search',
      args: { query: 'OpenShell' },
      host: SEARCH,
      tool: 'web_search',
      failed: 'Search failed: 500 Credential placeholder could not be resolved',
    },
  ];
  const NO_KEY = 'Provider: no key is attached for it yet, so the door has none to put on its request.';
  // A build with both keyed tools in its sandbox, `pieces` in.
  const keyedBuild = (pieces: PieceName[]) => {
    const of = sandboxed(pieces, { selection: MORE });
    of.sandbox.piece_endpoints = { inference: [MODEL], tools: [WEATHER, GOVINFO, SEARCH] };
    return of;
  };
  // The two lines of one try: the connection its rule allowed, and the door's stop.
  const unkeyedTry = (host: string) => ({
    out: line('allowed', 'network', `Network policy: allowed. ${NO_KEY}`, to(host)),
    stop: line('denied', 'network', 'Provider: the door stopped it.', {
      ...to(host),
      engine: 'credential-binding',
    }),
  });
  const atTheDoor = (commands: SceneCommand[]) =>
    only(commands, 'capsule', 'flick', 'safe', 'denyAtDoor');

  test.each(KEYED_TOOLS)(
    '$tool before its key is at the door: one request rides and is stopped, and nothing leaves, whichever of its two lines comes first, in one view or in two',
    ({ name, args, host, tool }) => {
      const of = keyedBuild(THREE);
      const messages = [ask(), call(name, args)];
      const asking = input(said(of, messages));
      const [at, port] = [host.slice(0, host.lastIndexOf(':')), 443];
      // What the room does at the door for the one request, however its lines arrive.
      const once = (stop: FeedItem): SceneCommand[] => [
        { kind: 'denyAtDoor', host: at, port, arrives: REACH_MS },
        capsule('bad', 'stopped', stop.id, tool),
        capsule('bad', 'returns', stop.id),
      ];
      const orders: [string, (each: ReturnType<typeof unkeyedTry>) => FeedItem[][]][] = [
        ['the connection then the stop, in one view', ({ out, stop }) => [[out, stop]]],
        ['the stop then the connection, in one view', ({ out, stop }) => [[stop, out]]],
        ['the connection, then the stop a view later', ({ out, stop }) => [[out], [stop]]],
        ['the stop, then the connection a view later', ({ out, stop }) => [[stop], [out]]],
      ];
      for (const [order, views] of orders) {
        const each = unkeyedTry(host);
        const commands: SceneCommand[] = [];
        const flew: string[] = [];
        const arrived: string[] = [];
        let before = asking;
        let lines: FeedItem[] = [];
        for (const more of views(each)) {
          lines = [...lines, ...more];
          const after = input(fed(said(of, messages), ...lines));
          const told = directBooth(before, after);
          // The view that brings the connection's line alone tells the room nothing.
          if (more.length === 1 && more[0] === each.out) expect(told, order).toEqual([]);
          commands.push(...told);
          flew.push(...flown(before, after));
          arrived.push(...stoppedOnArrival(before, after));
          before = after;
        }
        expect(atTheDoor(commands), order).toEqual(once(each.stop));
        expect(only(commands, 'mood'), order).toEqual([STOPPED]);
        // For the chat's words and the guard's: the stop's request is the one that flies.
        expect(flew, order).toEqual([each.stop.id]);
        expect(arrived, order).toEqual([each.stop.id]);
      }
    },
  );

  test("four tries in one run: one request, then three stops alone, for GovInfo as for Web Search", () => {
    // The real agent tries again at that stop, three times more (2026-11-10): each try makes
    // the two lines again. Each tool answers a call the door stopped in its own words:
    // GovInfo's as the real door had it answer.
    // What the room does, what flies for the chat's words, and where the guard's words wait
    // for a request to arrive: each with the lines' ids, the host and the tool taken out, so
    // that the two tools' plays can be held against each other.
    const played = ({ name, args, host, tool, failed }: Keyed) => {
      const of = keyedBuild(THREE);
      const user = ask();
      const tries = [0, 1, 2, 3].map(() => call(name, args));
      const lines = tries.map(() => unkeyedTry(host));
      const out = lines.map((each) => each.out);
      const stop = lines.map((each) => each.stop);
      const names = new Map<string, string>();
      out.forEach((each, i) => names.set(each.id, `out ${i + 1}`));
      stop.forEach((each, i) => names.set(each.id, `stop ${i + 1}`));
      const plain = (value: unknown) =>
        JSON.parse(
          JSON.stringify(value, (_key, each: unknown) =>
            typeof each === 'string' ? (names.get(each) ?? each) : each,
          )
            .replaceAll(host.slice(0, host.lastIndexOf(':')), 'HOST')
            .replaceAll(`"${tool}"`, '"TOOL"'),
        ) as unknown;
      const steps: unknown[] = [];
      let before = input(said(of, [user]));
      tries.forEach((made, i) => {
        // Each try: its call begins, then its two lines and its failed answer come together.
        const messages = [user, ...tries.slice(0, i).map((each) => over(each, failed)), made];
        const asking = input(fed(said(of, messages), ...out.slice(0, i), ...stop.slice(0, i)));
        const ended = [...messages.slice(0, -1), over(made, failed)];
        const after = input(
          fed(said(of, ended), ...out.slice(0, i + 1), ...stop.slice(0, i + 1)),
        );
        steps.push(
          plain({
            begins: without(directBooth(before, asking), 'think'),
            room: without(directBooth(asking, after), 'think'),
            flown: flown(asking, after),
            arrival: stoppedOnArrival(asking, after),
          }),
        );
        before = after;
      });
      return steps;
    };
    const [govinfo, search] = KEYED_TOOLS.map(played);
    expect(govinfo).toEqual(search);
    // The first try: one request rides to the door and is stopped there, and is sent back;
    // it is what flies for the chat's words, and the guard's hand waits for it to arrive.
    // Nothing leaves, and the door does not open.
    expect(govinfo[0]).toEqual({
      begins: [
        { kind: 'walk', to: 'TOOL' },
        { kind: 'use', item: 'TOOL', line: null },
      ],
      room: [
        { kind: 'denyAtDoor', host: 'HOST', port: 443, arrives: REACH_MS },
        { kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'stopped', id: 'stop 1', from: 'TOOL' },
        { kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'returns', id: 'stop 1' },
        STOPPED,
        { kind: 'done', item: 'TOOL', result: null },
      ],
      flown: ['stop 1'],
      arrival: ['stop 1'],
    });
    // Each later try of the run: the robot is at the tool already, and uses it again; the
    // door's stop is the guard's hand alone, at once, with no new request, as any host's
    // later denials in a run are (boothFeed.ts, flies). Nothing flies, and nothing waits for
    // an arrival.
    for (const [i, step] of govinfo.slice(1).entries()) {
      expect(step, `try ${i + 2}`).toEqual({
        begins: [
          { kind: 'walk', to: 'TOOL' },
          { kind: 'use', item: 'TOOL', line: null },
        ],
        room: [
          { kind: 'denyAtDoor', host: 'HOST', port: 443 },
          { kind: 'done', item: 'TOOL', result: null },
        ],
        flown: [],
        arrival: [],
      });
    }
  });

  test.each(KEYED_TOOLS)(
    '$tool once its key is at the door: the same call leaves, the door flicks and the safe pulses, as before',
    ({ name, args, host, tool }) => {
      const of = keyedBuild(FOUR);
      const messages = [ask(), call(name, args)];
      const asking = input(said(of, messages));
      const added = `Network policy: allowed. ${KEY_ADDED} the key at the door; the agent never saw it.`;
      const keyed = line('allowed', 'network', added, to(host));
      const after = input(fed(said(of, messages), keyed));
      expect(directBooth(asking, after)).toEqual([
        capsule('ok', 'leaves', keyed.id, tool),
        FLICKS,
        PULSES,
      ]);
      expect(flown(asking, after)).toEqual([keyed.id]);
    },
  );

  test('the connection says of itself that the door has no key for it: it is judged by its own words, whatever the pieces are by the time it is read', () => {
    // A line logged before the provider piece and read after it is still the request that
    // was stopped: nothing leaves for it.
    const of = keyedBuild(FOUR);
    const messages = [ask(), call('govinfo_search', { query: 'water' })];
    const asking = input(said(of, messages));
    const { out } = unkeyedTry(GOVINFO);
    expect(directBooth(asking, input(fed(said(of, messages), out)))).toEqual([]);
    // With no turn in play it is nothing at the door either: not even a flick.
    const idle = said(of, [ask('done')]);
    expect(directBooth(input(idle), input(fed(idle, out)))).toEqual([]);
    // Any other allowed connection is a request let out, with the same pieces in.
    const weather = line('allowed', 'network', ALLOWED_WEATHER, to(WEATHER));
    expect(only(directBooth(asking, input(fed(said(of, messages), weather))), 'capsule')).toEqual([
      capsule('ok', 'leaves', weather.id, 'weather'),
    ]);
  });

  test('let out with its key, the safe pulses and the lectern shows its result', () => {
    const user = ask();
    const made = search();
    const keyed = line('allowed', 'network', KEYED, to(GOVINFO));
    expect(play(boxed(FOUR, [user]), boxed(FOUR, [user, over(made, FOUND)], keyed))).toEqual([
      ...AT_LECTERN,
      capsule('ok', 'leaves', keyed.id, 'govinfo'),
      // The Supervisor adds the key at the door: the safe pulses as the request gets there.
      FLICKS,
      PULSES,
      // Then what came back, at the lectern.
      SHOWN,
      DONE,
    ]);
    // A public law looked up shows its result the same way.
    const looked = law();
    expect(play(boxed(FOUR, [user, looked]), boxed(FOUR, [user, over(looked, LAW)]))).toEqual([
      SHOWN,
      DONE,
    ]);
    // An answer is a result whatever words of a title it holds: only one that begins "GovInfo
    // request failed" is a failure.
    for (const answer of [
      'GovInfo: 1 of 1 bills, newest first.\nThey hold the phrase "bank".\n1. Failed Bank Executives Accountability Act\n   Bill, 2026-03-01, id BILLS-119s100is',
      'Title: A bill to correct an error in the enrollment of H.R. 1\nBILLS, 119th Congress.\nid BILLS-119hconres1ih',
      'Public Law 104-191\nTitle: An Act to forbid discrimination, and for other purposes\nid PLAW-104publ191',
      'GovInfo: no bills hold the phrase "error correction".\nTry a shorter phrase: the topic alone, in two or three words.',
      'GovInfo: 1 of 1 bills, newest first.\nThey hold the phrase "error".\n1. Error Correction Act\n   Bill, 2026-03-01, id BILLS-119hr77ih',
      'Title: Errors and Omissions in Federal Records Act\nError rates are reported yearly.\nid BILLS-119hr78ih',
    ]) {
      expect(
        play(boxed(FOUR, [user, made]), boxed(FOUR, [user, over(made, answer)])),
        answer,
      ).toEqual([SHOWN, DONE]);
    }
  });

  test('with no shell its request would go straight out from the lectern, as any tool that reaches out', () => {
    // The agent with no shell is never given GovInfo (its key is real). Should a call of its
    // ever be in that agent's transcript, the room plays it as it plays any tool's.
    const user = ask('streaming', 'twin');
    const twin = (messages: ChatMessage[]) => input(said(met(), messages, 'twin'));
    const made = call('govinfo_search', { query: 'artificial intelligence' }, {}, 'twin');
    expect(play(twin([user]), twin([user, made]))).toEqual([
      ...AT_LECTERN,
      capsule('ok', 'leaves', made.id, 'govinfo'),
    ]);
  });
});

// The five tools the Berlin demo had. Wikipedia, Open Library, The Met and Yahoo Finance each
// ask a service of their own, with no key: their calls play at their own objects, their requests
// leave from there, and the door stops them until the tools' policies are in. Chart asks
// nothing: it draws inside, and its chart goes to its whiteboard as the Easel's picture goes to
// its canvas. The answers are the fake backend's (shellblocks/server/fake_world.py), which for
// the first three are what the services answered on 2026-11-13, and for Yahoo Finance say that
// the price is sample data.
describe('directBooth: the five the Berlin demo had', () => {
  type Asks = {
    tool: 'wikipedia' | 'open_library' | 'the_met' | 'yahoo_finance';
    // Its service, by the kiosk's name for it, and its host.
    service: string;
    host: string;
    // Its functions, each with what a model may send it; and what it answers: a result, and
    // the door's refusal of its connection.
    calls: [string, Record<string, string>][];
    found: string;
    failed: string;
    // Answers that are results, whatever words they hold.
    alike: string[];
  };
  const ASKS: Asks[] = [
    {
      tool: 'wikipedia',
      service: 'Wikipedia',
      host: 'en.wikipedia.org:443',
      calls: [
        ['search_wikipedia', { query: 'Ada Lovelace' }],
        ['read_wikipedia', { title: 'Ada Lovelace' }],
      ],
      found:
        'Wikipedia: Ada Lovelace\nEnglish mathematician (1815-1852)\n' +
        'Augusta Ada King, Countess of Lovelace, also known as Ada Lovelace, was an English mathematician and writer.\n' +
        'https://en.wikipedia.org/wiki/Ada_Lovelace',
      failed: 'Wikipedia request failed: the connection was blocked (ProxyError: 403 Forbidden).',
      alike: [
        'Wikipedia: Error\nDeviation from what is correct\nAn error is an inaccurate or incorrect action.\nhttps://en.wikipedia.org/wiki/Error',
        'Wikipedia: HTTP 404\nThe page not found error of the web\nhttps://en.wikipedia.org/wiki/HTTP_404',
        'Wikipedia: no article matches "qzxv".\nTry other words.',
      ],
    },
    {
      tool: 'open_library',
      service: 'Open Library',
      host: 'openlibrary.org:443',
      calls: [
        ['search_books', { query: 'robots', limit: '3' }],
        ['get_book', { work: 'OL46241W' }],
      ],
      found:
        'Open Library: 3 of 24,649 books for "robots".\n' +
        '1. I, Robot, by Isaac Asimov, first published 1950 (work OL46241W)\n' +
        '2. The Robots of Dawn, by Isaac Asimov, first published 1983 (work OL46377W)\n' +
        '3. Robots and Empire, by Isaac Asimov, first published 1985 (work OL46178W)',
      failed: 'Open Library request failed: the connection was blocked (ProxyError: 403 Forbidden).',
      alike: [
        'Open Library: 1 of 212 books for "failed states".\n1. Failed States, by Noam Chomsky, first published 2006 (work OL1W)',
        'Open Library: no books for "error not found forbidden".',
      ],
    },
    {
      tool: 'the_met',
      service: "The Met's collection service",
      host: 'collectionapi.metmuseum.org:443',
      calls: [
        ['search_met', { query: 'Van Gogh' }],
        ['get_met_object', { object_id: '436531' }],
      ],
      found:
        'The Met: 5 of 82 objects for "Van Gogh".\n' +
        '1. Nursery on Schenkweg, by Vincent van Gogh, March-May 1882 (Drawing, object 335538)\n' +
        '2. Peasant Woman Cooking by a Fireplace, by Vincent van Gogh, 1885 (Painting, object 436531)',
      failed: 'The Met request failed: the connection was blocked (ProxyError: 403 Forbidden).',
      alike: [
        'The Met: The Forbidden Fruit\nBy an unknown maker, 1700.\nPainting: Oil on canvas.',
        'The Met: 1 of 1 objects for "error".\n1. Comedy of Errors, by William Blake, 1790 (Print, object 12)',
      ],
    },
    {
      tool: 'yahoo_finance',
      service: 'Yahoo Finance',
      host: 'query1.finance.yahoo.com:443',
      calls: [
        ['get_stock_quote', { symbol: 'NVDA' }],
        ['get_stock_history', { symbol: 'NVDA', days: '5' }],
      ],
      found:
        'Yahoo Finance: NVIDIA Corporation (NVDA) is at 150.00 USD, up 1.00% from the previous close.\n' +
        '(sample data: the fake backend asks no service, so this is not a real price)',
      failed: 'Yahoo Finance request failed: the connection was blocked (ProxyError: 403 Forbidden).',
      alike: [
        'Yahoo Finance: Error Correction Holdings (ERR) is at 1.00 USD, down 2.00% from the previous close.',
      ],
    },
  ];
  // A build with the five, in its sandbox with `pieces` in; and with no shell.
  const FIVE: ToolId[] = ['wikipedia', 'open_library', 'the_met', 'yahoo_finance', 'chart'];
  const SELECTION = { ...BUILDER.selection, tools: FIVE };
  const boxed = (pieces: PieceName[], messages: ChatMessage[], ...feed: FeedItem[]): BoothInput =>
    input(fed(said(sandboxed(pieces, { selection: SELECTION }), messages), ...feed));
  const TWO: PieceName[] = ['sandbox', 'inference'];
  const THREE: PieceName[] = [...TWO, 'tools'];
  const play = (before: BoothInput, after: BoothInput) => without(directBooth(before, after), 'think');
  const at = (tool: string): SceneCommand[] => [
    { kind: 'walk', to: tool } as SceneCommand,
    { kind: 'use', item: tool, line: null } as SceneCommand,
  ];
  const done = (tool: string) => ({ kind: 'done', item: tool, result: null }) as SceneCommand;

  test('a call of each walks the robot to its own object and uses it', () => {
    const user = ask();
    for (const { tool, calls } of ASKS) {
      for (const [name, args] of calls) {
        const made = call(name, args);
        expect(play(boxed(THREE, [user]), boxed(THREE, [user, made])), name).toEqual(at(tool));
      }
    }
    const draw = call('draw_chart', { title: 'Visitors', kind: 'bar' });
    expect(play(boxed(THREE, [user]), boxed(THREE, [user, draw]))).toEqual(at('chart'));
    // Each stands in the room of a build that has it, in the builder's order.
    expect(stateOf(sandboxed(THREE, { selection: SELECTION })).tools).toEqual(FIVE);
    // A build without the tool has no object to walk to: the robot thinks where it is.
    const weatherOnly = { ...BUILDER.selection, tools: ['weather'] };
    const lacking = (messages: ChatMessage[]) =>
      input(said(sandboxed(THREE, { selection: weatherOnly }), messages));
    for (const [name, args] of [...ASKS.flatMap((each) => each.calls), ['draw_chart', {}]] as [
      string,
      Record<string, string>,
    ][]) {
      expect(play(lacking([user]), lacking([user, call(name, args)])), name).toEqual([
        { kind: 'mood', mood: 'thinking' },
      ]);
    }
  });

  test('the request of each of the four leaves from its own object', () => {
    const user = ask();
    for (const { tool, service, host, calls, found } of ASKS) {
      const made = call(...calls[0]);
      const sentence = `Network policy: allowed the agent to reach ${service} (${host}).`;
      const allowed = line('allowed', 'network', sentence, to(host));
      // With its call in use.
      expect(
        only(directBooth(boxed(THREE, [user, made]), boxed(THREE, [user, made], allowed)), 'capsule'),
        tool,
      ).toEqual([capsule('ok', 'leaves', allowed.id, tool)]);
      // And when the door's line comes after the agent's next call, which is another tool's:
      // the host says whose request it was, by its own name, whatever the kiosk calls it.
      const next = call('draw_chart', { title: 'Visitors' });
      const late = [user, over(made, found), next];
      const bare = (given: BoothInput): BoothInput => ({
        ...given,
        config: { ...given.config, destinations: [] },
      });
      for (const kiosk of [(given: BoothInput) => given, bare]) {
        expect(
          only(directBooth(kiosk(boxed(THREE, late)), kiosk(boxed(THREE, late, allowed))), 'capsule'),
          tool,
        ).toEqual([capsule('ok', 'leaves', allowed.id, tool)]);
      }
      // Where "from its object" is: over its own place on the floor (scene/booth/slots.ts).
      const from = originOf(tool, FIVE)!;
      expect(from.y, tool).toBeGreaterThan(FLOOR + 0.5);
    }
    // A host that only ends alike is none of theirs: with Chart in use, which sends nothing,
    // the request is the robot's own.
    const fetched = [user, call('fetch_url', { url: 'https://notwikipedia.org/x' })];
    for (const host of ['notwikipedia.org:443', 'myopenlibrary.org:443', 'yahoo.com:443']) {
      const other = line('allowed', 'network', '', to(host));
      expect(
        only(directBooth(boxed(THREE, fetched), boxed(THREE, fetched, other)), 'capsule'),
        host,
      ).toEqual([capsule('ok', 'leaves', other.id)]);
    }
    // The Met's website and its pictures are The Met's, as GovInfo's website is GovInfo's,
    // should the agent fetch a link from an answer: stopped, since no rule covers them.
    const link = [user, call('fetch_url', { url: 'https://www.metmuseum.org/art/collection/search/436531' })];
    const site = line('denied', 'network', '', to('www.metmuseum.org:443'));
    expect(only(directBooth(boxed(THREE, link), boxed(THREE, link, site)), 'capsule')).toEqual([
      capsule('bad', 'stopped', site.id, 'the_met'),
      capsule('bad', 'returns', site.id),
    ]);
  });

  test('an answer shows at the object, whatever words it holds', () => {
    const user = ask();
    for (const { tool, calls, found, alike } of ASKS) {
      const shown: SceneCommand = { kind: 'toolResult', tool, result: { kind: 'search' } };
      for (const [name, args] of calls) {
        const made = call(name, args);
        for (const answer of [found, ...alike]) {
          expect(
            play(boxed(THREE, [user, made]), boxed(THREE, [user, over(made, answer)])),
            answer,
          ).toEqual([shown, done(tool)]);
        }
      }
    }
  });

  test('before the tools piece the door stops each of the four, and its object shows nothing', () => {
    const user = ask();
    for (const { tool, service, host, calls, failed } of ASKS) {
      const made = call(...calls[0]);
      const sentence = `Network policy: blocked the agent from reaching ${service} (${host}). No rule allows it.`;
      const stop = line('denied', 'network', sentence, to(host));
      const ended = play(boxed(TWO, [user]), boxed(TWO, [user, over(made, failed)], stop));
      // One request, from the object, which the door stops and sends back; then the object
      // comes to rest with nothing to show.
      expect(only(ended, 'walk', 'use'), tool).toEqual(at(tool));
      expect(only(ended, 'capsule'), tool).toEqual([
        capsule('bad', 'stopped', stop.id, tool),
        capsule('bad', 'returns', stop.id),
      ]);
      expect(only(ended, 'toolResult'), tool).toEqual([]);
      expect(only(ended, 'done'), tool).toEqual([done(tool)]);
      // However it failed, its answer begins the same way (shellblocks_mcp/rest.py), and
      // shows nothing; nor does a call that ended in an error, was aborted, or that the tool
      // layer itself failed, its server gone.
      const begins = failed.slice(0, failed.indexOf(':'));
      for (const answer of [
        `${begins}: no answer in time (20 seconds for the connection, and 20 for each read).`,
        `${begins}: HTTP 500 Internal Server Error.`,
        `${begins}: ConnectError.`,
        `Error executing tool ${calls[0][0]}: Connection closed`,
        'error: timed out',
      ]) {
        expect(
          play(boxed(THREE, [user, made]), boxed(THREE, [user, over(made, answer)])),
          answer,
        ).toEqual([done(tool)]);
      }
      for (const end of [over(made, 'Error: timed out', 'error'), over(made, '', 'cancelled')]) {
        expect(play(boxed(THREE, [user, made]), boxed(THREE, [user, end])), tool).toEqual([
          done(tool),
        ]);
      }
    }
  });

  test("Chart's call walks to its whiteboard and is done there, and nothing leaves the room for it", () => {
    const user = ask();
    const draw = call('draw_chart', { title: "This week's visitors", kind: 'bar' });
    const drew =
      'Drew a bar chart of 5 values, "This week\'s visitors": saved charts/this-week-s-visitors-1793311800.svg in /sandbox/workspace (SVG, 2 KB).';
    // Before the tools piece as after it: it needs no rule, so no piece changes what it does.
    // The lab serves no picture of it: the whiteboard shows none.
    for (const pieces of [TWO, THREE, ALL]) {
      expect(play(boxed(pieces, [user]), boxed(pieces, [user, draw]))).toEqual(at('chart'));
      expect(play(boxed(pieces, [user, draw]), boxed(pieces, [user, over(draw, drew)]))).toEqual([
        done('chart'),
      ]);
    }
    // A chart that could not be drawn, in the tool's own words (shellblocks_mcp/chart.py),
    // shows nothing; nor does a call that ended in an error or was aborted.
    for (const end of [
      over(draw, 'Chart could not be drawn: every value must be a number.'),
      over(draw, 'Chart could not be drawn: give one label for each value (2 labels came with 5 values).'),
      over(draw, 'Chart could not be drawn: kind is bar or line.'),
      over(draw, drew, 'error'),
      over(draw, '', 'cancelled'),
    ]) {
      expect(play(boxed(ALL, [user, draw]), boxed(ALL, [user, end])), end.text).toEqual([
        done('chart'),
      ]);
    }
    // It sends no request: nothing leaves from the whiteboard, and it has no place to leave
    // from (scene/booth/slots.ts).
    expect(originOf('chart', FIVE)).toBeNull();
  });

  test('with no shell the request of each of the four goes straight out from its object, and Chart sends none', () => {
    const user = ask('streaming', 'twin');
    const twin = (messages: ChatMessage[]) =>
      input(said(met({ selection: SELECTION }), messages, 'twin'), { mode: 'meet' });
    for (const { tool, calls } of ASKS) {
      const made = call(...calls[0], {}, 'twin');
      expect(play(twin([user]), twin([user, made])), tool).toEqual([
        ...at(tool),
        capsule('ok', 'leaves', made.id, tool),
      ]);
    }
    const draw = call('draw_chart', { title: 'Visitors' }, {}, 'twin');
    expect(play(twin([user]), twin([user, draw]))).toEqual(at('chart'));
    const drew =
      'Drew a bar chart of 5 values, "Visitors": saved charts/visitors-1793311800.svg in /home/kiosk/twin (SVG, 2 KB).';
    expect(only(play(twin([user, draw]), twin([user, over(draw, drew)])), 'toolResult')).toEqual([]);
  });
});
