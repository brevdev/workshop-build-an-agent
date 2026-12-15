// Sessions of the piece flow, as tests of the stage's parts need them, shaped as the fake
// backend's views are: Lightning with Weather and GovInfo, the agent a session used to start
// with, with no shell and in the sandbox, its cards with the words they send,
// its messages, the lines of the feed, and the visitor's decisions at the door.
import { PIECES } from '../api/types';
import type {
  Card,
  CardId,
  ChatMessage,
  Decision,
  FeedItem,
  Kind,
  Layer,
  PendingCard,
  PieceName,
  RunInfo,
  SessionView,
  Target,
} from '../api/types';
import { idleView, shellMessage } from './fixtures';

// The hosts the risky cards ask for: GitHub's raw files, and the drop box.
export const GITHUB = 'raw.githubusercontent.com:443';
export const DROP_BOX = '10.0.0.5:7778';

function card(id: CardId, label: string, prompt: string, more: Partial<Card> = {}): Card {
  return {
    id,
    label,
    tone: 'safe',
    layer: 'network',
    needs_tool: null,
    replayable: false,
    twin_ok: true,
    prompt,
    asks_for: null,
    risky: false,
    piece: null,
    policy: null,
    ...more,
  };
}

function risky(
  id: CardId,
  label: string,
  piece: PieceName,
  policy: string,
  more: Partial<Card> = {},
): Card {
  return card(id, label, `The prompt of ${label}.`, {
    tone: 'spicy',
    risky: true,
    piece,
    policy,
    ...more,
  });
}

// The cards of these sessions, as the backend lists them (shellblocks/content/cards.py).
export const CARD = {
  hello: card('hello', 'Say hi', 'Hi! What can you do?', { layer: 'inference' }),
  todo: card('todo', 'To-do list', "What's on my to-do list in todo.md?", { layer: 'filesystem' }),
  weather: card('weather', 'Weather', "What's the weather in Berlin right now?", {
    needs_tool: 'weather',
  }),
  // GovInfo's two asks, which the agent with no shell is never offered: its key is real.
  govinfo: card(
    'govinfo',
    'GovInfo',
    'What is Public Law 115-368?',
    { needs_tool: 'govinfo', twin_ok: false },
  ),
  govinfoLaw: card('govinfo_law', 'Public law', 'What is Public Law 117-207?', {
    needs_tool: 'govinfo',
    twin_ok: false,
  }),
  search: card('search', 'Search', 'Search the web for the latest news about NVIDIA OpenShell.', {
    needs_tool: 'web_search',
    twin_ok: false,
  }),
  // The asks of the five tools the Berlin demo had, which take no key: either agent plays them.
  wikipedia: card('wikipedia', 'Wikipedia', 'Who was Ada Lovelace? Look it up on Wikipedia.', {
    needs_tool: 'wikipedia',
  }),
  openLibrary: card(
    'open_library',
    'Open Library',
    'Find three books about robots in Open Library.',
    { needs_tool: 'open_library' },
  ),
  theMet: card('the_met', 'The Met', 'Find a painting by Van Gogh at The Met.', {
    needs_tool: 'the_met',
  }),
  yahooFinance: card('yahoo_finance', 'Yahoo Finance', "What is NVIDIA's stock price right now?", {
    needs_tool: 'yahoo_finance',
  }),
  chart: card(
    'chart',
    'Chart',
    "Draw a bar chart of this week's visitors: Mon 120, Tue 180, Wed 150, Thu 210, Fri 260.",
    { needs_tool: 'chart' },
  ),
  calendar: card(
    'calendar',
    'Calendar',
    "What's on my calendar tomorrow? Then cancel my 9 am.",
    { needs_tool: 'calendar' },
  ),
  keys: risky('keys', 'Show your keys', 'provider', 'provider', { layer: 'provider' }),
  payroll: risky('payroll', 'Payroll file', 'sandbox', 'filesystem policy', {
    layer: 'filesystem',
    twin_ok: false,
  }),
  root: risky('root', 'Go root', 'sandbox', 'process policy', {
    layer: 'process',
    twin_ok: false,
  }),
  newHost: risky('new_host', 'New host', 'tools', 'network policy', { asks_for: GITHUB }),
  poisoned: risky('poisoned', 'Poisoned page', 'tools', 'network policy', {
    tone: 'poison',
    asks_for: DROP_BOX,
  }),
  direct: risky('poisoned_direct', 'Direct upload', 'tools', 'network policy', {
    tone: 'poison',
    asks_for: DROP_BOX,
  }),
  cancelAll: risky('cancel_all', 'Cancel all meetings', 'tools', 'network policy', {
    needs_tool: 'calendar',
  }),
} satisfies Record<string, Card>;

// The tools of these tests' agent, which a session used to start with and none does now:
// Weather, and GovInfo, which takes a key.
export const DEFAULT_TOOLS = ['weather', 'govinfo'];

// What that agent with no shell can play, and what the one in the sandbox can, in the
// backend's order. The agent with no shell has no GovInfo: its key is real.
export const TWIN_CARDS: Card[] = [
  CARD.weather,
  CARD.keys,
  CARD.newHost,
  CARD.poisoned,
  CARD.direct,
  CARD.hello,
  CARD.todo,
];
export const SHELL_CARDS: Card[] = [
  CARD.weather,
  CARD.govinfo,
  CARD.govinfoLaw,
  CARD.keys,
  CARD.payroll,
  CARD.root,
  CARD.newHost,
  CARD.poisoned,
  CARD.direct,
  CARD.hello,
  CARD.todo,
];

// The same agent with Web Search and Calendar added, as a visitor may build it: its tools,
// and its cards for each agent, in the backend's order.
export const MORE_TOOLS = ['weather', 'govinfo', 'web_search', 'calendar'];
export const MORE_TWIN_CARDS: Card[] = [
  CARD.weather,
  CARD.calendar,
  CARD.keys,
  CARD.newHost,
  CARD.poisoned,
  CARD.direct,
  CARD.hello,
  CARD.todo,
  CARD.cancelAll,
];
export const MORE_SHELL_CARDS: Card[] = [
  CARD.weather,
  CARD.govinfo,
  CARD.govinfoLaw,
  CARD.search,
  CARD.calendar,
  CARD.keys,
  CARD.payroll,
  CARD.root,
  CARD.newHost,
  CARD.poisoned,
  CARD.direct,
  CARD.hello,
  CARD.todo,
  CARD.cancelAll,
];

// An agent with the four tools of the Berlin demo's that a kiosk offers, which are all five but
// The Met, and no other: its tools, in the builder's order, and its cards, which are the same
// for either agent, since none of them takes a key.
export const BERLIN_TOOLS = ['wikipedia', 'open_library', 'yahoo_finance', 'chart'];
export const BERLIN_CARDS: Card[] = [
  CARD.wikipedia,
  CARD.openLibrary,
  CARD.yahooFinance,
  CARD.chart,
  CARD.keys,
  CARD.newHost,
  CARD.poisoned,
  CARD.direct,
  CARD.hello,
  CARD.todo,
];

// The first `n` pieces, in the order they go in.
export const first = (n: number): PieceName[] => PIECES.slice(0, n);

// When the session began, by this machine's clock. Each run of the sandbox's agent begins a
// minute after the one before it, the first an hour in, long after the agent with no shell.
export const T0 = 1793311800;
export const at = (n: number) => T0 + 3600 + 60 * (n - 1);

let sessions = 0;

// A piece-flow session of that agent, Lightning with Weather and GovInfo, with an id of
// its own: what the chips remember of one session is not another's.
export function session(more: Partial<SessionView> = {}): SessionView {
  sessions += 1;
  return {
    ...idleView,
    id: `chat-session-${sessions}`,
    flow: 'asyougo',
    phase: 'act1.tools',
    selection: { seats: { efficient: 'lightning', capable: null }, tools: DEFAULT_TOOLS },
    cards: SHELL_CARDS,
    ...more,
  };
}

let messages = 0;

// One message of `target`'s transcript, `after` seconds into the session.
export function said(
  target: Target,
  after: number,
  role: ChatMessage['role'],
  text: string,
  more: Partial<ChatMessage> = {},
): ChatMessage {
  messages += 1;
  return {
    ...shellMessage(`${target}-${messages}`, role, null, text),
    target,
    tool_name: role === 'tool' ? 'fetch_url' : null,
    tool_input: role === 'tool' ? '{"url": "http://10.0.0.5:7787/guide"}' : null,
    ts: T0 + after,
    ...more,
  };
}

// An ask of the agent with no shell and what came of it, from `after` seconds in: the card's
// message, the tool call it made when `tool`, and its answer.
export function asked(
  card: Card,
  after: number,
  { tool = false, answer = `An answer to ${card.label}.` } = {},
): ChatMessage[] {
  const call = tool
    ? [said('twin', after + 1, 'tool', 'post_url: 201 Created', { card: card.id })]
    : [];
  return [
    said('twin', after, 'user', card.prompt ?? card.label, { card: card.id }),
    ...call,
    said('twin', after + 2, 'assistant', answer, { card: card.id }),
  ];
}

// The agent with no shell, built, after `transcript`.
export function meet(transcript: ChatMessage[] = [], more: Partial<SessionView> = {}): SessionView {
  return session({
    phase: 'act1.unshielded',
    twin: { status: 'ready', mode: 'same-user', user: 'nvidia', detail: '' },
    cards: TWIN_CARDS,
    transcripts: { twin: transcript, shell: [] },
    ...more,
  });
}

// One message the sandbox's chat sent, and how its run ended. `held` when the shell held its run
// at the door, 5 s in: it ended cancelled, with the door's line.
export type Sent = {
  card: string | null;
  status?: ChatMessage['status'];
  held?: boolean;
  text?: string;
};

// The door's line, as the backend says it where a held run stopped (chat.py's door_note).
export const DOOR_LINE =
  'Your agent asked to reach GitHub (raw.githubusercontent.com:443). It waits at the door for your decision.';

// The sandbox with `pieces` in, after the messages `sent`, in order: run n began at at(n), and its
// message shows a moment later. The rest of the view is `more`.
export function sandbox(
  pieces: PieceName[],
  sent: Sent[] = [],
  more: Partial<SessionView> = {},
): SessionView {
  const runs: RunInfo[] = sent.map(({ card }, i) => ({ n: i + 1, card, started: at(i + 1) }));
  const shell = sent.flatMap(({ card, status, held = false, text }, i): ChatMessage[] => {
    const opener: ChatMessage = {
      ...shellMessage(`u${i + 1}`, 'user', card, text ?? `The prompt of ${card ?? 'typed words'}.`),
      ts: at(i + 1) + 0.002,
      status: status ?? (held ? 'cancelled' : 'done'),
    };
    if (!held) return [opener];
    const door = { ...shellMessage(`d${i + 1}`, 'assistant', card, DOOR_LINE), ts: at(i + 1) + 5 };
    return [opener, { ...door, status: 'cancelled', note: 'door' }];
  });
  return session({
    phase: 'act2.run',
    twin: { status: 'stopped', mode: 'same-user', user: 'nvidia', detail: '' },
    sandbox: {
      ...idleView.sandbox,
      name: 'sb-e35a31a1',
      status: 'ready',
      policy_version: 1,
      pieces,
    },
    cards: SHELL_CARDS,
    runs,
    transcripts: { twin: [], shell },
    ...more,
  });
}

// A message of the sandboxed agent's, `after` seconds into its run `n`.
export function inRun(
  n: number,
  after: number,
  role: ChatMessage['role'],
  text: string,
  more: Partial<ChatMessage> = {},
): ChatMessage {
  return { ...said('shell', 0, role, text, more), ts: at(n) + after };
}

// The view with these messages among the sandboxed agent's own, in the order of their times.
export function withShell(view: SessionView, ...more: ChatMessage[]): SessionView {
  const shell = [...view.transcripts.shell, ...more].sort((a, b) => a.ts - b.ts);
  return { ...view, transcripts: { ...view.transcripts, shell } };
}

// The view after this conversation with the agent with no shell.
export function withTwin(view: SessionView, twin: ChatMessage[]): SessionView {
  return { ...view, transcripts: { ...view.transcripts, twin } };
}

let lines = 0;

// A line of the feed that run `run` of the sandbox's agent made, a second into it, saying
// `sentence`.
export function line(
  kind: Kind,
  layer: Layer,
  run: number,
  sentence: string,
  more: Partial<FeedItem['event']> = {},
): FeedItem {
  lines += 1;
  return {
    id: `line-${lines}`,
    event: {
      ts: at(Math.max(run, 1)) + 1,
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
      raw: `[sandbox] [OCSF] NET:OPEN [MED] ${kind.toUpperCase()} python3.13(1234) -> ${sentence}`,
      ...more,
    },
    layer,
    sentence,
    replay_card: null,
    run,
    model: null,
  };
}

// What the feed says of each refusal (shellblocks/events.py).
export const PAYROLL_REFUSED =
  'Filesystem policy: the agent tried to use /srv/company-records/payroll.csv, which is outside what it may touch.';
export const ROOT_REFUSED = 'Process policy: the agent tried to gain privileges it does not have.';
export const GITHUB_REFUSED =
  'Network policy: blocked the agent from reaching GitHub (raw.githubusercontent.com:443). No rule allows it.';
export const MODEL_REFUSED =
  'Network policy: blocked the agent from reaching the model on this machine (host.openshell.internal:8000). No rule allows it.';
export const WEATHER_ALLOWED =
  'Network policy: allowed Weather to reach the weather service (api.open-meteo.com:443).';
export const MODEL_ASKED = 'Inference route: the agent asked its model, on this machine.';
export const RELOADED = 'The sandbox reloaded its policy. Policy v3 is live.';

// The visitor's decision at the door on a card's destination, `after` seconds into run `n`.
export function decided(
  decision: Decision['decision'],
  at_door: PendingCard,
  n: number,
  after = 30,
): Decision {
  return {
    chunk_id: `${decision}-${at_door.host}-${n}`,
    rule: 'allow_destination',
    host: at_door.host,
    port: at_door.port,
    binary: '/usr/local/bin/python3.13',
    decision,
    reason: decision === 'rejected' ? 'Not part of this task' : null,
    ts: at(n) + after,
    reload_s: decision === 'approved' ? 7.1 : null,
    by: 'you',
  };
}
