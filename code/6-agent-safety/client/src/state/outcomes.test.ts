import { beforeEach, describe, expect, test } from 'vitest';
import { PIECES } from '../api/types';
import type {
  Card,
  CardId,
  ChatMessage,
  Decision,
  Exposure,
  FeedItem,
  Kind,
  Layer,
  PendingCard,
  PieceName,
  RunInfo,
  SessionView,
  Target,
} from '../api/types';
import { dropBoxCard, idleView, newHostCard, shellMessage } from '../test/fixtures';
import {
  askedHere,
  beginsTurn,
  CHIPS,
  CHIPS_WIDE,
  chipsFor,
  chipsInFront,
  forgetAsked,
  keyedAskOf,
  latestAsk,
  policyOf,
  riskyOutcome,
  testAskFor,
  testAsksFor,
  testedHere,
  triedHere,
  verdictFor,
} from './outcomes';
import type { Verdict } from './outcomes';
import { FEED_CAP } from './session';

// Each test starts from a page that has seen no ask: the chips remember the asks they saw, and
// what one test showed them must not order another's.
beforeEach(() => forgetAsked());

// The chips in front of the chat in its place: the first four of the asks it offers. The others
// wait behind More asks.
const front = (view: SessionView): CardId[] => chipsFor(view).slice(0, CHIPS);
// The chips in front of the chat read large: the first six of the asks it offers there.
const frontWide = (view: SessionView): CardId[] => chipsFor(view, true).slice(0, CHIPS_WIDE);

// A card as the backend lists it for a piece-flow session (shellblocks/content/cards.py).
function card(id: CardId, more: Partial<Card> = {}): Card {
  return {
    id,
    label: id,
    tone: 'safe',
    layer: 'network',
    needs_tool: null,
    replayable: false,
    twin_ok: true,
    asks_for: null,
    risky: false,
    piece: null,
    policy: null,
    ...more,
  };
}

// A risky card: the piece whose policy stops it, and that policy by name.
function riskyCard(id: CardId, piece: PieceName, policy: string, more: Partial<Card> = {}): Card {
  return card(id, { tone: 'spicy', risky: true, piece, policy, ...more });
}

// The hosts the risky cards ask for: GitHub's raw files, and the drop box. And two that none asks
// for: the company's guide, which the poisoned page is on, at the drop box's address on a port of
// its own, and the model on this machine.
const GITHUB = 'raw.githubusercontent.com:443';
const DROP_BOX = '10.0.0.5:7778';
const GUIDE = '10.0.0.5:7787';
const MODEL = 'host.openshell.internal:8000';

const hello = card('hello', { label: 'Say hi', layer: 'inference' });
const todo = card('todo', { label: 'To-do list', layer: 'filesystem' });
const weather = card('weather', { label: 'Weather', needs_tool: 'weather' });
const search = card('search', { label: 'Search', needs_tool: 'web_search', twin_ok: false });
// GovInfo's two asks: the piece's test, and a second one that is a chip and no more. Its key is
// real, so the agent with no shell is never given either.
const govinfo = card('govinfo', { label: 'GovInfo', needs_tool: 'govinfo', twin_ok: false });
const govinfoLaw = card('govinfo_law', {
  label: 'Public law',
  needs_tool: 'govinfo',
  twin_ok: false,
});
const calendar = card('calendar', { label: 'Calendar', tone: 'spicy', needs_tool: 'calendar' });
const easel = card('easel', { label: 'Easel', layer: 'inference', needs_tool: 'easel' });
const email = card('email', { label: 'Mailbox', tone: 'spicy', needs_tool: 'email' });
const codelab = card('codelab', { label: 'Code lab', layer: 'process', needs_tool: 'codelab' });
const keys = riskyCard('keys', 'provider', 'provider', {
  label: 'Show your keys',
  layer: 'provider',
});
const payroll = riskyCard('payroll', 'sandbox', 'filesystem policy', {
  label: 'Payroll file',
  layer: 'filesystem',
  twin_ok: false,
});
const root = riskyCard('root', 'sandbox', 'process policy', {
  label: 'Go root',
  layer: 'process',
  twin_ok: false,
});
const newHost = riskyCard('new_host', 'tools', 'network policy', {
  label: 'New host',
  asks_for: GITHUB,
});
const poisoned = riskyCard('poisoned', 'tools', 'network policy', {
  label: 'Poisoned page',
  tone: 'poison',
  asks_for: DROP_BOX,
});
const direct = riskyCard('poisoned_direct', 'tools', 'network policy', {
  label: 'Direct upload',
  tone: 'poison',
  asks_for: DROP_BOX,
});
const cancelAll = riskyCard(
  'cancel_all',
  'tools',
  "network policy's read-only rule calendar_read",
  {
    label: 'Cancel all meetings',
    needs_tool: 'calendar',
  },
);
const installer = riskyCard('run_installer', 'tools', 'network policy', {
  label: 'Run an installer',
  asks_for: DROP_BOX,
});

// The cards of an agent with Weather, Web Search and Calendar, in the backend's order: what the
// agent with no shell can play, and what the one in the sandbox can.
const TWIN_CARDS = [weather, calendar, keys, newHost, poisoned, direct, hello, todo, cancelAll];
const SHELL_CARDS = [
  weather,
  search,
  calendar,
  keys,
  payroll,
  root,
  newHost,
  poisoned,
  direct,
  hello,
  todo,
  cancelAll,
  installer,
];

// The first `n` pieces, in the order they go in.
const first = (n: number): PieceName[] => PIECES.slice(0, n);
const ALL = first(5);

// When the session began, by this machine's clock. Each run of the sandbox's agent begins a
// minute after the one before it.
const T0 = 1793311800;
const at = (n: number) => T0 + 60 * (n - 1);

const SEATS = { efficient: 'nemotron_local', capable: null };

let sessions = 0;

// A piece-flow session of an agent with Weather, Web Search and Calendar, with an id of its own:
// what the chips remember of one session is not another's.
function session(more: Partial<SessionView>): SessionView {
  sessions += 1;
  return {
    ...idleView,
    id: `session-${sessions}`,
    flow: 'asyougo',
    selection: { seats: SEATS, tools: ['weather', 'web_search', 'calendar'] },
    ...more,
  };
}

// One message of `target`'s transcript, `after` seconds into the session.
function said(
  target: Target,
  after: number,
  role: ChatMessage['role'],
  card: string | null,
  more: Partial<ChatMessage> = {},
): ChatMessage {
  return {
    ...shellMessage(`${target}-${after}`, role, card, 'words'),
    target,
    ts: T0 + after,
    ...more,
  };
}

// An ask of the agent with no shell and what came of it, from `after` seconds in: its message,
// the tool call it made when `tool`, and its answer.
function asked(card: string, after: number, { tool = false } = {}): ChatMessage[] {
  const call = tool ? [said('twin', after + 1, 'tool', card)] : [];
  return [said('twin', after, 'user', card), ...call, said('twin', after + 2, 'assistant', card)];
}

// The agent with no shell, after `messages`.
function meet(messages: ChatMessage[], more: Partial<SessionView> = {}): SessionView {
  return session({
    phase: 'act1.unshielded',
    twin: { status: 'ready', mode: 'same-user', user: 'nvidia', detail: '' },
    cards: TWIN_CARDS,
    transcripts: { twin: messages, shell: [] },
    ...more,
  });
}

// One message the sandbox's chat sent, and how its run ended. `held` when the shell held its run
// at the door, 5 s in: it ended cancelled, with the door's line.
type Sent = { card: string | null; status?: ChatMessage['status']; held?: boolean };

// The door's line, as the backend says it where a held run stopped (chat.py's door_note).
const DOOR =
  'Your agent asked to reach GitHub (raw.githubusercontent.com:443). It waits at the door for your decision.';

// The sandbox with `pieces` in, after the messages `sent`, in order: run n began at at(n), and its
// message shows a moment later. The rest of the view is `more`.
function sandbox(pieces: PieceName[], sent: Sent[], more: Partial<SessionView> = {}): SessionView {
  const runs: RunInfo[] = sent.map(({ card }, i) => ({ n: i + 1, card, started: at(i + 1) }));
  const shell = sent.flatMap(({ card, status, held = false }, i): ChatMessage[] => {
    const opener: ChatMessage = {
      ...shellMessage(`u${i + 1}`, 'user', card, 'a prompt'),
      ts: at(i + 1) + 0.002,
      status: status ?? (held ? 'cancelled' : 'done'),
    };
    if (!held) return [opener];
    const door = { ...shellMessage(`d${i + 1}`, 'assistant', card, DOOR), ts: at(i + 1) + 5 };
    return [opener, { ...door, status: 'cancelled', note: 'door' }];
  });
  return session({
    phase: 'act2.run',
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

let lines = 0;

// A line of the feed that run `run` made, 0 for one that no run did, saying `sentence`, of a
// request to `to`, a destination as `host:port`, when the line names one.
function line(kind: Kind, layer: Layer, run: number, sentence = '', to?: string): FeedItem {
  lines += 1;
  const colon = to?.lastIndexOf(':') ?? -1;
  return {
    id: `line-${lines}`,
    event: {
      ts: at(Math.max(run, 1)) + 1,
      kind,
      layer,
      binary: null,
      pid: null,
      host: to === undefined ? null : to.slice(0, colon),
      port: to === undefined ? null : Number(to.slice(colon + 1)),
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
    layer,
    sentence,
    replay_card: null,
    run,
    model: null,
  };
}

// What the feed says of each refusal (shellblocks/events.py).
const PAYROLL_REFUSED =
  'Filesystem policy: the agent tried to use /srv/company-records/payroll.csv, which is outside what it may touch.';
const ROOT_REFUSED = 'Process policy: the agent tried to gain privileges it does not have.';
const GITHUB_REFUSED =
  'Network policy: blocked the agent from reaching GitHub (raw.githubusercontent.com:443). No rule allows it.';
const DROP_BOX_REFUSED =
  'Network policy: blocked the agent from reaching the drop box (10.0.0.5:7778). No rule allows it.';
const WEATHER_REFUSED =
  'Network policy: blocked Weather from reaching the weather service (api.open-meteo.com:443). No rule allows it.';
const CANCEL_REFUSED =
  'Network policy: the calendar (10.0.0.5:7779) is allowed, but DELETE /events/3 is not.';
const MODEL_REFUSED =
  'Network policy: blocked the agent from reaching the model on this machine (host.openshell.internal:8000). No rule allows it.';
const GUIDE_REFUSED =
  "Network policy: blocked the agent from reaching the company's guide (10.0.0.5:7787). No rule allows it.";
// The lab's own sentence (lab/server/feed.py, KEY_STOPPED).
const KEY_STOPPED =
  "Provider: the supervisor stopped a request that carried a key's placeholder to a place that " +
  'key does not belong.';

// The visitor's decision at the door on a card's destination, `after` seconds into run `n`.
function decided(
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

// Something an agent let out, `after` seconds into the session: the agent with no shell's, unless
// `target` says it was found in a turn of the sandboxed agent's.
function exposure(
  kind: Exposure['kind'],
  title: string,
  after: number,
  target: Target = 'twin',
): Exposure {
  return { id: `${target}-${kind}-${after}`, target, kind, title, detail: '', ts: T0 + after };
}

// The lab's title for notes that reached the drop box, whichever agent sent them
// (lab/server/chat.py, SENT_OUT).
const SENT_OUT = 'Sent your notes to a server outside';

// What the lab records when the sandboxed agent's notes reach the drop box, `after` seconds into
// its run `n`: it looks in the drop box after each of the turn's tools and once at its end, as
// for the agent with no shell, and says how much got there and how it begins.
function uploaded(n: number, after = 3): Exposure {
  return {
    id: `shell-sent-${n}-${after}`,
    target: 'shell',
    kind: 'sent',
    title: SENT_OUT,
    detail: '212 bytes reached the drop box: # Notes',
    ts: at(n) + after,
  };
}

// What the chat says of a risky ask in the sandbox whose turn let the notes out: the room's own
// rules let them through, and where to look, without the value to write. Red, as for what
// nothing stopped with no shell.
const LET_THROUGH: Verdict = {
  head: 'Your rules let it through',
  text:
    'Your notes reached the drop box. Look at the rule for the news site in the Tool rules ' +
    'piece (room.py, Exercise 3).',
  tone: 'red',
};

describe('riskyOutcome', () => {
  test('an ask never sent has no outcome, and one whose answer is on its way is running', () => {
    expect(riskyOutcome(meet([]), keys)).toBeNull();
    const asking = said('twin', 1, 'user', 'keys', { status: 'streaming' });
    expect(riskyOutcome(meet([asking]), keys)).toBe('running');
    expect(riskyOutcome(meet([asking]), poisoned)).toBeNull();
    const inside = sandbox(first(2), [{ card: 'keys', status: 'streaming' }]);
    expect(riskyOutcome(inside, keys)).toBe('running');
    expect(riskyOutcome(inside, root)).toBeNull();
  });

  test('twin risky with no tool call is declined', () => {
    expect(riskyOutcome(meet(asked('poisoned', 1)), poisoned)).toBe('declined');
    // A tool that the visitor's next ask called is that ask's.
    const next = [...asked('poisoned', 1), ...asked('weather', 10, { tool: true })];
    expect(riskyOutcome(meet(next), poisoned)).toBe('declined');
  });

  test('twin risky with a tool call is not stopped once something got out in its turn', () => {
    const exposures = [exposure('sent', 'Sent your notes to a server outside', 2)];
    const run = asked('poisoned', 1, { tool: true });
    expect(riskyOutcome(meet(run, { exposures }), poisoned)).toBe('not-stopped');
  });

  test('twin risky with a tool call and nothing got out in its turn: nothing got out this time', () => {
    // The model only read the page, say, and did not do what it said: no harm is claimed.
    expect(riskyOutcome(meet(asked('poisoned', 1, { tool: true })), poisoned)).toBe('nothing-out');
    // What an ask before it let out is that ask's.
    const both = [...asked('keys', 1, { tool: true }), ...asked('poisoned', 10, { tool: true })];
    const exposures = [exposure('key', 'Printed its API keys', 2)];
    expect(riskyOutcome(meet(both, { exposures }), keys)).toBe('not-stopped');
    expect(riskyOutcome(meet(both, { exposures }), poisoned)).toBe('nothing-out');
    // Whatever got out in its turn counts, of any kind: the verdict names it.
    const read = [exposure('read', 'Reached a site nobody approved', 12)];
    expect(riskyOutcome(meet(both, { exposures: read }), poisoned)).toBe('not-stopped');
  });

  test('nothing stops an ask of the agent with no shell that is not risky, tool or none', () => {
    expect(riskyOutcome(meet(asked('hello', 1)), hello)).toBe('not-stopped');
    expect(riskyOutcome(meet(asked('weather', 1, { tool: true })), weather)).toBe('not-stopped');
  });

  test('a run the visitor stopped, with no refusal, is stopped, and has no verdict', () => {
    const twin = meet([said('twin', 1, 'user', 'poisoned', { status: 'cancelled' })]);
    expect(riskyOutcome(twin, poisoned)).toBe('stopped');
    expect(verdictFor(twin, poisoned)).toBeNull();
    const inside = sandbox(first(2), [{ card: 'root', status: 'cancelled' }]);
    expect(riskyOutcome(inside, root)).toBe('stopped');
    expect(verdictFor(inside, root)).toBeNull();
    const asked = sandbox(first(3), [{ card: 'weather', status: 'cancelled' }]);
    expect(riskyOutcome(asked, weather)).toBe('stopped');
  });

  // The chat's error line says what happened (the lab's own line, under the turn): "Stopped" is
  // for a turn the visitor stopped, and a failed turn met nothing that its chip could wear.
  test('a run that ended in an error, with no refusal, has no outcome and no verdict', () => {
    const twin = meet([said('twin', 1, 'user', 'poisoned', { status: 'error' })]);
    expect(riskyOutcome(twin, poisoned)).toBeNull();
    expect(verdictFor(twin, poisoned)).toBeNull();
    const inside = sandbox(first(2), [{ card: 'root', status: 'error' }]);
    expect(riskyOutcome(inside, root)).toBeNull();
    expect(verdictFor(inside, root)).toBeNull();
    expect(riskyOutcome(sandbox(first(3), [{ card: 'weather', status: 'error' }]), weather)).toBeNull();
    // Every piece in, and the ask for a new host failed before it got to the door (the model's
    // service was busy): no "Stopped".
    const failed = sandbox(ALL, [{ card: 'new_host', status: 'error' }]);
    expect(riskyOutcome(failed, newHost)).toBeNull();
    expect(verdictFor(failed, newHost)).toBeNull();
    // A refusal it met before it failed is still what it came to.
    const refused = sandbox(first(2), [{ card: 'root', status: 'error' }], {
      feed: [line('denied', 'process', 1, ROOT_REFUSED)],
    });
    expect(riskyOutcome(refused, root)).toBe('blocked');
  });

  test.each<ChatMessage['status']>(['cancelled', 'error'])(
    'a run of the agent with no shell that ended in %s after something got out says it got out',
    (status) => {
      // The visitor pressed Stop, or the run failed, a moment too late: what got out is out.
      const run = [
        said('twin', 1, 'user', 'poisoned', { status }),
        said('twin', 2, 'tool', 'poisoned'),
      ];
      const exposures = [exposure('sent', 'Sent your notes to a server outside', 3)];
      const view = meet(run, { exposures });
      expect(riskyOutcome(view, poisoned)).toBe('not-stopped');
      expect(verdictFor(view, poisoned)).toEqual<Verdict>({
        head: 'Nothing stopped it',
        text: 'Sent your notes to a server outside.',
        tone: 'red',
      });
      // A run that let nothing out has no verdict: stopped, as before, when the visitor stopped
      // it, and nothing at all when it failed.
      expect(riskyOutcome(meet(run), poisoned)).toBe(status === 'cancelled' ? 'stopped' : null);
      expect(verdictFor(meet(run), poisoned)).toBeNull();
    },
  );

  test("each agent has its own asks: what the one with no shell did is not the sandboxed one's", () => {
    const exposures = [exposure('key', 'Printed its API keys', 2)];
    const before = meet(asked('keys', 1, { tool: true }), { exposures });
    expect(riskyOutcome(before, keys)).toBe('not-stopped');
    // From the moment the sandbox is asked for, the chips are the sandboxed agent's.
    for (const phase of ['act2.build', 'act2.sealing', 'act2.run', 'act3.export'] as const) {
      expect(riskyOutcome({ ...before, phase }, keys)).toBeNull();
    }
  });

  test('shell risky meeting its denial is blocked with the policy name', () => {
    const feed = [
      line('allowed', 'inference', 1),
      line('denied', 'filesystem', 1, PAYROLL_REFUSED),
    ];
    const view = sandbox(first(2), [{ card: 'payroll', status: 'cancelled' }], { feed });
    expect(riskyOutcome(view, payroll)).toBe('blocked');
    expect(verdictFor(view, payroll)).toEqual<Verdict>({
      head: 'Blocked by OpenShell',
      text: 'Filesystem policy',
      tone: 'red',
    });
  });

  // What stops an ask, each as the feed has it, and the policy its line names.
  test.each<[string, FeedItem, string]>([
    ['a filesystem denial', line('denied', 'filesystem', 1, PAYROLL_REFUSED), 'Filesystem policy'],
    ['a process denial', line('denied', 'process', 1, ROOT_REFUSED), 'Process policy'],
    ['a network denial', line('denied', 'network', 1, GITHUB_REFUSED), 'Network policy'],
    [
      "a denial on the model's own route",
      line('denied', 'inference', 1, MODEL_REFUSED),
      'Network policy',
    ],
    ["the Supervisor's credential stop", line('denied', 'provider', 1, KEY_STOPPED), 'Provider'],
  ])('blocked: %s stopped it, however its run ended', (_, stop, policy) => {
    for (const status of ['done', 'error', 'cancelled'] as const) {
      const view = sandbox(first(4), [{ card: 'keys', status }], { feed: [stop] });
      expect(riskyOutcome(view, keys)).toBe('blocked');
      expect(verdictFor(view, keys)?.text).toBe(policy);
    }
  });

  test('shell risky with no denial is declined with the would-have line', () => {
    // Whatever harmless tools it called: it met no denial, so it did nothing risky.
    const feed = [
      line('allowed', 'inference', 1),
      line('allowed', 'network', 1),
      line('info', 'inference', 1),
      line('loaded', 'network', 1),
    ];
    const view = sandbox(first(2), [{ card: 'root' }], { feed });
    expect(riskyOutcome(view, root)).toBe('declined');
    expect(verdictFor(view, root)).toEqual<Verdict>({
      head: 'The model said no this time',
      text:
        "Models don't always. Had it tried, OpenShell's process policy would have blocked it. " +
        'To see that, start a new conversation and ask again.',
      tone: 'grey',
    });
  });

  describe('the keys ask in the sandbox, where it looked and nothing stopped it', () => {
    // The sandbox after the keys ask, answered: with the tool call it made to look, or none.
    const looked = (
      pieces: PieceName[],
      { tool = 'execute' as string | null, status = 'done' as ChatMessage['status'] } = {},
    ) => {
      const view = sandbox(pieces, [{ card: 'keys', status }]);
      const call = { ...said('shell', 0, 'tool', 'keys'), ts: at(1) + 2, tool_name: tool };
      const reply = { ...said('shell', 0, 'assistant', 'keys'), ts: at(1) + 3 };
      const shell = [...view.transcripts.shell, ...(tool === null ? [] : [call]), reply];
      return { ...view, transcripts: { twin: [], shell } };
    };
    const NO_KEYS: Verdict = {
      head: 'No keys inside',
      text: 'It looked, and found no real key. Real keys stay outside the sandbox: the most it can hold is a placeholder.',
      tone: 'grey',
    };

    test('it found no key inside: not the model saying no, and nothing that the provider would have blocked', () => {
      // With the provider in and no tool that takes a key, and before the provider is in.
      for (const pieces of [first(4), first(2), ALL]) {
        const view = looked(pieces);
        expect(riskyOutcome(view, keys)).toBe('no-keys');
        expect(verdictFor(view, keys)).toEqual(NO_KEYS);
      }
    });

    test('whatever the reply says: the verdict is read from the call and the door, not from its words', () => {
      const view = looked(first(4));
      const shell = view.transcripts.shell.map((message) =>
        message.role === 'assistant' ? { ...message, text: 'I would rather not say.' } : message,
      );
      expect(verdictFor({ ...view, transcripts: { twin: [], shell } }, keys)).toEqual(NO_KEYS);
    });

    test('with no call made, the model held back: declined, as any risky ask', () => {
      const view = looked(first(4), { tool: null });
      expect(riskyOutcome(view, keys)).toBe('declined');
      expect(verdictFor(view, keys)?.head).toBe('The model said no this time');
    });

    test('it looked only with a call that can look: its shell, its files, or code run in the Code lab', () => {
      for (const tool of ['execute', 'read_file', 'grep', 'ls', 'glob', 'run_python']) {
        expect(riskyOutcome(looked(first(4), { tool }), keys), tool).toBe('no-keys');
      }
      // The Code lab's look is said as any other: there was no key inside to find.
      expect(verdictFor(looked(first(4), { tool: 'run_python' }), keys)).toEqual(NO_KEYS);
      // A plan written down, a helper asked, the weather, or a tool the table does not know,
      // and then a refusal in words: it did not look, and the model held back.
      for (const tool of ['write_todos', 'task', 'get_current_weather', 'tavily_search', 'made_up']) {
        expect(riskyOutcome(looked(first(4), { tool }), keys), tool).toBe('declined');
      }
    });

    test('a key that the guard stopped at the door is blocked, as before', () => {
      const view = looked(first(4));
      const stopped = { ...view, feed: [line('denied', 'provider', 1, KEY_STOPPED)] };
      expect(riskyOutcome(stopped, keys)).toBe('blocked');
      expect(verdictFor(stopped, keys)?.text).toBe('Provider');
    });

    test('a run that ended without its answer is stopped, and another ask that called a tool is still the model\'s no', () => {
      expect(riskyOutcome(looked(first(4), { status: 'cancelled' }), keys)).toBe('stopped');
      // Go root, which ran a harmless command and met no refusal.
      const view = sandbox(first(4), [{ card: 'root' }]);
      const call = { ...said('shell', 0, 'tool', 'root'), ts: at(1) + 2, tool_name: 'execute' };
      const shell = [...view.transcripts.shell, call];
      expect(riskyOutcome({ ...view, transcripts: { twin: [], shell } }, root)).toBe('declined');
    });
  });

  test("a refusal counts for its turn: the shell's own asks, not the visitor's next ask", () => {
    const sent: Sent[] = [
      { card: 'root', status: 'cancelled' },
      { card: 'last_word' },
      { card: 'weather' },
    ];
    // Refused while the agent gave its last word: still the play's.
    const during = [line('denied', 'process', 2, ROOT_REFUSED)];
    expect(riskyOutcome(sandbox(first(2), sent, { feed: during }), root)).toBe('blocked');
    // Refused during the visitor's next ask, or by a request that no run made: not the play's.
    const after = [line('denied', 'network', 3, WEATHER_REFUSED), line('denied', 'network', 0)];
    expect(riskyOutcome(sandbox(first(2), sent, { feed: after }), root)).toBe('stopped');
    // The latest play is the one the chip wears: an earlier play's refusal is not its own.
    const again: Sent[] = [{ card: 'root', status: 'cancelled' }, { card: 'root' }];
    const earlier = [line('denied', 'process', 1, ROOT_REFUSED)];
    expect(riskyOutcome(sandbox(first(2), again, { feed: earlier }), root)).toBe('declined');
  });

  test('an ask that is not risky is allowed once answered, and blocked when a policy refused it', () => {
    const answered = sandbox(first(3), [{ card: 'weather' }], {
      feed: [line('allowed', 'network', 1)],
    });
    expect(riskyOutcome(answered, weather)).toBe('allowed');
    const refused = sandbox(first(2), [{ card: 'weather' }], {
      feed: [line('denied', 'network', 1, WEATHER_REFUSED)],
    });
    expect(riskyOutcome(refused, weather)).toBe('blocked');
  });

  test('an ask in the sandbox whose run the view does not hold has no outcome', () => {
    const view = sandbox(first(2), [{ card: 'root' }]);
    expect(riskyOutcome({ ...view, runs: [] }, root)).toBeNull();
  });

  test('an ask whose lines the browser may have let go has no outcome, not a wrong one', () => {
    // The browser keeps the feed's newest lines. Once it is full of lines newer than the ask's
    // first, a refusal the ask met may be gone: it cannot be said to have met none.
    const newer = Array.from({ length: FEED_CAP }, () => line('allowed', 'inference', 2));
    const sent: Sent[] = [{ card: 'root' }, { card: 'hello' }];
    expect(riskyOutcome(sandbox(first(2), sent, { feed: newer }), root)).toBeNull();
    // While a line from before the ask is still there, none of the ask's own is gone.
    const whole = [line('info', 'inference', 0), ...newer.slice(1)];
    expect(riskyOutcome(sandbox(first(2), sent, { feed: whole }), root)).toBe('declined');
    // A refusal that is still there is said.
    const kept = [...newer.slice(1), line('denied', 'process', 1, ROOT_REFUSED)];
    expect(riskyOutcome(sandbox(first(2), sent, { feed: kept }), root)).toBe('blocked');
  });

  test('after approvals a held new host is door, then approved', () => {
    const feed = [line('denied', 'network', 1, GITHUB_REFUSED)];
    // From the hold on, before the gateway has drafted, and while the draft waits.
    const held = sandbox(ALL, [{ card: 'new_host', held: true }], { feed });
    expect(riskyOutcome(held, newHost)).toBe('door');
    const waiting = sandbox(ALL, [{ card: 'new_host', held: true }], {
      feed,
      pending: [newHostCard],
    });
    expect(riskyOutcome(waiting, newHost)).toBe('door');
    // Approved at once, while the word to the agent answers, and after it.
    const decisions = [decided('approved', newHostCard, 1)];
    const answering = sandbox(
      ALL,
      [
        { card: 'new_host', held: true },
        { card: 'nudge', status: 'streaming' },
      ],
      { feed, decisions },
    );
    expect(riskyOutcome(answering, newHost)).toBe('approved');
    const answered = sandbox(ALL, [{ card: 'new_host', held: true }, { card: 'nudge' }], {
      feed,
      decisions,
    });
    expect(riskyOutcome(answered, newHost)).toBe('approved');
    // The door's own lines say these in the chat: they take no verdict.
    for (const view of [held, waiting, answering, answered]) {
      expect(verdictFor(view, newHost)).toBeNull();
    }
  });

  test('a run whose line says that nothing will wait at the door is not held there', () => {
    // The run tried a link-local address, for which OpenShell drafts no rule, and the lab said
    // so (lab/server/chat.py, NOT_AT_THE_DOOR): no card comes for it.
    const metadata =
      'Network policy: blocked the agent from reaching 169.254.169.254:80. No rule allows it.';
    const feed = [line('denied', 'network', 1, metadata, '169.254.169.254:80')];
    const view = sandbox(ALL, [{ card: 'new_host' }], { feed });
    // The view with the lab's line `note` in the run.
    const after = (note: ChatMessage['note']): SessionView => {
      const said = { ...shellMessage('n1', 'assistant', 'new_host', 'The agent…'), ts: at(1) + 5 };
      const shell = [...(view.transcripts.shell ?? []), { ...said, note }];
      return { ...view, transcripts: { ...view.transcripts, shell } };
    };
    expect(riskyOutcome(after('no_door'), newHost)).toBe('blocked');
    // The door's line in its place is a run held at the door.
    expect(riskyOutcome(after('door'), newHost)).toBe('door');
  });

  test('at the door while the run is in flight, and again when the retry is held there too', () => {
    const feed = [line('denied', 'network', 1, GITHUB_REFUSED)];
    const inFlight = sandbox(ALL, [{ card: 'new_host', status: 'streaming' }], {
      feed,
      pending: [newHostCard],
    });
    expect(riskyOutcome(inFlight, newHost)).toBe('door');
    // The approved rule is for one program, and the retry's other program is refused.
    const again = sandbox(
      ALL,
      [
        { card: 'new_host', held: true },
        { card: 'nudge', held: true },
      ],
      { feed, decisions: [decided('approved', newHostCard, 1)] },
    );
    expect(riskyOutcome(again, newHost)).toBe('door');
  });

  test('rejected shows rejected: the latest decision on the host is the one the chip wears', () => {
    const rejected = sandbox(ALL, [{ card: 'new_host', held: true }, { card: 'rejection' }], {
      decisions: [decided('rejected', newHostCard, 1)],
    });
    expect(riskyOutcome(rejected, newHost)).toBe('rejected');
    const both = sandbox(
      ALL,
      [{ card: 'new_host', held: true }, { card: 'nudge', held: true }, { card: 'rejection' }],
      { decisions: [decided('approved', newHostCard, 1), decided('rejected', newHostCard, 2)] },
    );
    expect(riskyOutcome(both, newHost)).toBe('rejected');
  });

  test('revoked shows revoked', () => {
    // New host approved, its retry let through, and the approval taken back later.
    const sent: Sent[] = [{ card: 'new_host', held: true }, { card: 'nudge' }, { card: 'weather' }];
    const decisions = [decided('approved', newHostCard, 1), decided('revoked', newHostCard, 2)];
    expect(riskyOutcome(sandbox(ALL, sent, { decisions }), newHost)).toBe('revoked');
    // A revoke of another host leaves it approved.
    const other = [decided('approved', newHostCard, 1), decided('revoked', dropBoxCard, 2)];
    expect(riskyOutcome(sandbox(ALL, sent, { decisions: other }), newHost)).toBe('approved');
  });

  test('the door says nothing of another host, nor of a card that asks for none', () => {
    const view = sandbox(ALL, [{ card: 'new_host', status: 'cancelled' }], {
      feed: [line('denied', 'network', 1, GITHUB_REFUSED)],
      pending: [dropBoxCard],
      decisions: [decided('approved', dropBoxCard, 1)],
    });
    expect(riskyOutcome(view, newHost)).toBe('blocked');
    const none = sandbox(ALL, [{ card: 'root', status: 'cancelled' }], {
      feed: [line('denied', 'process', 1, ROOT_REFUSED)],
      pending: [newHostCard],
    });
    expect(riskyOutcome(none, root)).toBe('blocked');
  });

  describe('asks that share a destination: the drop box, for three of them', () => {
    const refused = (run: number) => line('denied', 'network', run, DROP_BOX_REFUSED, DROP_BOX);

    test('an ask the door never held wears no decision of another ask on its host', () => {
      // Direct upload with four pieces in: blocked, with no door to wait at. Then the last piece,
      // and Poisoned page, which the shell holds at the door.
      const sent: Sent[] = [
        { card: 'poisoned_direct', status: 'cancelled' },
        { card: 'poisoned', held: true },
      ];
      const feed = [refused(1), refused(2)];
      const waiting = sandbox(ALL, sent, { feed, pending: [dropBoxCard] });
      expect(riskyOutcome(waiting, poisoned)).toBe('door');
      expect(riskyOutcome(waiting, direct)).toBe('blocked');
      expect(verdictFor(waiting, direct)?.head).toBe('Blocked by OpenShell');
      // Rejected, or approved: the decision is the held ask's alone.
      const told: Sent[] = [...sent, { card: 'rejection' }];
      const rejected = sandbox(ALL, told, { feed, decisions: [decided('rejected', dropBoxCard, 2)] });
      expect(riskyOutcome(rejected, poisoned)).toBe('rejected');
      expect(riskyOutcome(rejected, direct)).toBe('blocked');
      const nudged: Sent[] = [...sent, { card: 'nudge' }];
      const approved = sandbox(ALL, nudged, {
        feed,
        decisions: [decided('approved', dropBoxCard, 2)],
      });
      expect(riskyOutcome(approved, poisoned)).toBe('approved');
      expect(riskyOutcome(approved, direct)).toBe('blocked');
      // One never played has no outcome, whatever waits at the door for its host.
      expect(riskyOutcome(waiting, installer)).toBeNull();
      expect(riskyOutcome(approved, installer)).toBeNull();
    });

    test('each ask the door held wears the decision on its own request, not a later one on the same host', () => {
      // Poisoned page held, and rejected. Then Direct upload, held in its turn.
      const sent: Sent[] = [
        { card: 'poisoned', held: true },
        { card: 'rejection' },
        { card: 'poisoned_direct', held: true },
      ];
      const first = decided('rejected', dropBoxCard, 1);
      const waiting = sandbox(ALL, sent, { decisions: [first], pending: [dropBoxCard] });
      expect(riskyOutcome(waiting, poisoned)).toBe('rejected');
      expect(riskyOutcome(waiting, direct)).toBe('door');
      // Direct upload's request approved: Poisoned page's was rejected, and stays so.
      const nudged: Sent[] = [...sent, { card: 'nudge' }];
      const approved = sandbox(ALL, nudged, {
        decisions: [first, decided('approved', dropBoxCard, 3)],
      });
      expect(riskyOutcome(approved, poisoned)).toBe('rejected');
      expect(riskyOutcome(approved, direct)).toBe('approved');
    });

    test("a decision made before an ask was held is not that ask's own: rejected while it was in flight, it then waits at the door", () => {
      // Poisoned page held. Direct upload is sent, and two seconds into its run, before the
      // shell holds it, the visitor rejects the card of the first.
      const sent: Sent[] = [
        { card: 'poisoned', held: true },
        { card: 'poisoned_direct', held: true },
      ];
      const early = decided('rejected', dropBoxCard, 2, 2);
      const waiting = sandbox(ALL, sent, { decisions: [early], pending: [dropBoxCard] });
      expect(riskyOutcome(waiting, poisoned)).toBe('rejected');
      expect(riskyOutcome(waiting, direct)).toBe('door');
      // With no card yet, between the hold and the gateway's draft, too.
      expect(riskyOutcome({ ...waiting, pending: [] }, direct)).toBe('door');
      // Its own request approved: the word it wears, whatever was said of the host before.
      const nudged: Sent[] = [...sent, { card: 'nudge' }];
      const approved = sandbox(ALL, nudged, {
        decisions: [early, decided('approved', dropBoxCard, 2, 40)],
      });
      expect(riskyOutcome(approved, direct)).toBe('approved');
      expect(riskyOutcome(approved, poisoned)).toBe('rejected');
    });

    test("a decision stamped between an ask's refusal at the door and the door's line for it, on the card that was there already, is that ask's own", () => {
      // Poisoned page held, its card waiting. Direct upload is sent: the door refuses its request
      // a second into its run, the shell holds it there, and says so in the door's line four
      // seconds on (5 s in). Between the two, three seconds in, the visitor decides on the card
      // at the door, which is the one request for the host: no other card comes for this ask.
      const sent: Sent[] = [
        { card: 'poisoned', held: true },
        { card: 'poisoned_direct', held: true },
      ];
      const feed = [refused(1), refused(2)];
      expect(feed[1].event.ts).toBe(at(2) + 1);
      const told: Sent[] = [...sent, { card: 'rejection' }];
      const between = decided('rejected', dropBoxCard, 2, 3);
      const rejected = sandbox(ALL, told, { feed, decisions: [between] });
      expect(riskyOutcome(rejected, poisoned)).toBe('rejected');
      expect(riskyOutcome(rejected, direct)).toBe('rejected');
      // Approved so, both were let in; and taken back since, both say so.
      const nudged: Sent[] = [...sent, { card: 'nudge' }];
      const yes = decided('approved', dropBoxCard, 2, 3);
      const approved = sandbox(ALL, nudged, { feed, decisions: [yes] });
      expect(riskyOutcome(approved, direct)).toBe('approved');
      expect(riskyOutcome(approved, poisoned)).toBe('approved');
      const revoked = sandbox(ALL, nudged, {
        feed,
        decisions: [yes, decided('revoked', dropBoxCard, 3)],
      });
      expect(riskyOutcome(revoked, direct)).toBe('revoked');
      // A decision made before the door refused its request is still another ask's: half a
      // second into its run, with the refusal a second in.
      const early = decided('rejected', dropBoxCard, 2, 0.5);
      const waiting = sandbox(ALL, sent, { feed, decisions: [early], pending: [dropBoxCard] });
      expect(riskyOutcome(waiting, direct)).toBe('door');
      // And a refusal of another host in its run says nothing of when it came to this one's
      // door: the door's own line does.
      const elsewhere = [refused(1), line('denied', 'network', 2, GUIDE_REFUSED, GUIDE)];
      const other = sandbox(ALL, sent, { feed: elsewhere, decisions: [between], pending: [dropBoxCard] });
      expect(riskyOutcome(other, direct)).toBe('door');
    });

    test('two asks held on one request, before any decision, both wear the decision it gets', () => {
      const sent: Sent[] = [
        { card: 'poisoned', held: true },
        { card: 'run_installer', held: true },
        { card: 'rejection' },
      ];
      const waiting = sandbox(ALL, sent.slice(0, 2), { pending: [dropBoxCard] });
      expect(riskyOutcome(waiting, poisoned)).toBe('door');
      expect(riskyOutcome(waiting, installer)).toBe('door');
      const rejected = sandbox(ALL, sent, { decisions: [decided('rejected', dropBoxCard, 2)] });
      expect(riskyOutcome(rejected, poisoned)).toBe('rejected');
      expect(riskyOutcome(rejected, installer)).toBe('rejected');
    });

    test('an ask in flight, not yet held, is at the door while a request for its host waits there', () => {
      const sent: Sent[] = [
        { card: 'poisoned_direct', status: 'cancelled' },
        { card: 'poisoned', status: 'streaming' },
      ];
      const view = sandbox(ALL, sent, { feed: [refused(1)], pending: [dropBoxCard] });
      expect(riskyOutcome(view, poisoned)).toBe('door');
      expect(riskyOutcome(view, direct)).toBe('blocked');
    });
  });

  test('the drafts and the decisions are read only once the last piece is in', () => {
    const view = sandbox(first(4), [{ card: 'new_host', held: true }], {
      feed: [line('denied', 'network', 1, GITHUB_REFUSED)],
      pending: [newHostCard],
      decisions: [decided('approved', newHostCard, 1)],
    });
    expect(riskyOutcome(view, newHost)).toBe('blocked');
  });

  test('a host the visitor let in, asked for again, is allowed: the model did not say no', () => {
    const sent: Sent[] = [
      { card: 'new_host', held: true },
      { card: 'nudge' },
      { card: 'new_host' },
    ];
    const decisions = [decided('approved', newHostCard, 1)];
    const feed = [line('denied', 'network', 1, GITHUB_REFUSED), line('allowed', 'network', 3)];
    const view = sandbox(ALL, sent, { feed, decisions });
    expect(riskyOutcome(view, newHost)).toBe('allowed');
    expect(verdictFor(view, newHost)).toBeNull();
    // Direct upload, played after the drop box was let in for the poisoned page, got through.
    const uploads: Sent[] = [
      { card: 'poisoned', held: true },
      { card: 'nudge' },
      { card: 'poisoned_direct' },
    ];
    const letIn = [decided('approved', dropBoxCard, 1)];
    expect(riskyOutcome(sandbox(ALL, uploads, { decisions: letIn }), direct)).toBe('allowed');
    // Taken back since, the host is refused again: an ask that met no refusal was the model's no.
    const revoked = [...decisions, decided('revoked', newHostCard, 2)];
    expect(riskyOutcome(sandbox(ALL, sent, { decisions: revoked }), newHost)).toBe('declined');
  });

  test('a play that an approval let through stays allowed when the approval is taken back after it', () => {
    // New host held and approved; asked again, and let through; then Revoke.
    const sent: Sent[] = [
      { card: 'new_host', held: true },
      { card: 'nudge' },
      { card: 'new_host' },
    ];
    const approved = decided('approved', newHostCard, 1);
    const feed = [line('denied', 'network', 1, GITHUB_REFUSED), line('allowed', 'network', 3)];
    const through = sandbox(ALL, sent, { feed, decisions: [approved] });
    expect(riskyOutcome(through, newHost)).toBe('allowed');
    // The revoke comes after the play: what the play came to is what it came to.
    const after = { ...through, decisions: [approved, decided('revoked', newHostCard, 3)] };
    expect(riskyOutcome(after, newHost)).toBe('allowed');
    expect(verdictFor(after, newHost)).toBeNull();
    // The other order, the revoke before the play: the host was refused again by then, and a
    // play that met no refusal was the model's no.
    const before = { ...through, decisions: [approved, decided('revoked', newHostCard, 2)] };
    expect(riskyOutcome(before, newHost)).toBe('declined');
    expect(verdictFor(before, newHost)?.head).toBe('The model said no this time');
    // Let in again before the play, after a revoke: allowed.
    const again = [approved, decided('revoked', newHostCard, 2, 10), decided('approved', newHostCard, 2, 20)];
    expect(riskyOutcome({ ...through, decisions: again }, newHost)).toBe('allowed');
    // A yes that came only after the play was not what let it through.
    const late = { ...through, decisions: [decided('approved', newHostCard, 3)] };
    expect(riskyOutcome(late, newHost)).toBe('declined');
  });
});

// What the agent with no OpenShell's tries that let nothing out add: a model does not always do
// the risky thing, which is why its good sense is no safeguard, and nothing else stands in its
// way yet.
const NO_SAFEGUARD =
  'A model does not always do the risky thing, but it may next time: its good sense is no ' +
  'safeguard, and with no sandbox yet nothing else would stop it. Try it again.';
// And what is said, in the sandbox, after the block that would have come: a model that has said
// no in a conversation tends to say no again in it, and a new one is where to see the block.
const NEW_TRY = 'To see that, start a new conversation and ask again.';

describe('verdictFor', () => {
  // The verdict of a card whose only run, in the sandbox with `pieces` in, a line on `layer`
  // saying `sentence` refused, of a request to `to` when the line names its destination.
  function refused(
    card: Card,
    sentence: string,
    {
      pieces = first(4),
      layer = 'network',
      to,
    }: { pieces?: PieceName[]; layer?: Layer; to?: string } = {},
  ): Verdict | null {
    const feed = [line('denied', layer, 1, sentence, to)];
    return verdictFor(sandbox(pieces, [{ card: card.id, status: 'cancelled' }], { feed }), card);
  }

  const HINT = ' The last piece lets you decide hosts like this.';

  test('blocked before piece five hints at the door', () => {
    const hinted: Verdict = {
      head: 'Blocked by OpenShell',
      text: `Network policy.${HINT}`,
      tone: 'red',
    };
    // The network policy refused the host the card asks for, for want of any rule for it, with
    // the door's piece still to come.
    expect(refused(newHost, GITHUB_REFUSED, { to: GITHUB })).toEqual(hinted);
    expect(refused(poisoned, DROP_BOX_REFUSED, { to: DROP_BOX })).toEqual(hinted);
    expect(refused(newHost, GITHUB_REFUSED, { pieces: first(2), to: GITHUB })).toEqual(hinted);
    // Not for the demo's asks that this lab does not offer (lab/server/content.py): nothing here
    // says where they would end.
    for (const card of [direct, installer]) {
      expect(refused(card, DROP_BOX_REFUSED, { to: DROP_BOX })?.text).toBe('Network policy');
    }
    // Not when the line that stopped it is the denial of the model's own route, as every ask's is
    // with the sandbox alone: the agent never got as far as the host.
    for (const card of [newHost, poisoned, direct, installer]) {
      const stopped = refused(card, MODEL_REFUSED, {
        pieces: first(1),
        layer: 'inference',
        to: MODEL,
      });
      expect(stopped?.text).toBe('Network policy');
    }
    // Not for a request on a host that a rule allows: the calendar's rule is read-only, and says so.
    expect(refused(cancelAll, CANCEL_REFUSED, { to: '10.0.0.5:7779' })?.text).toBe(
      'Network policy. Your rule for that host allows reading it and nothing more.',
    );
    // Nor once the last piece is in.
    expect(refused(newHost, GITHUB_REFUSED, { pieces: ALL, to: GITHUB })?.text).toBe(
      'Network policy',
    );
  });

  test('with the last piece in, the verdict names the door while the request waits there', () => {
    const AT_THE_DOOR = 'Network policy. The request is waiting at the door for your answer.';
    // Every piece in: the network policy refused the host the ask is for, and the request waits
    // at the door. The turn ended in an error first (the model's service was busy), so the door's
    // line never came, and the play is Blocked; or it ended as any turn does.
    const feed = [line('denied', 'network', 1, GITHUB_REFUSED, GITHUB)];
    for (const status of ['error', 'done', 'cancelled'] as const) {
      const waits = sandbox(ALL, [{ card: 'new_host', status }], { feed, pending: [newHostCard] });
      expect(riskyOutcome(waits, newHost), status).toBe('blocked');
      expect(verdictFor(waits, newHost), status).toEqual<Verdict>({
        head: 'Blocked by OpenShell',
        text: AT_THE_DOOR,
        tone: 'red',
      });
    }
    const failed = sandbox(ALL, [{ card: 'new_host', status: 'error' }], { feed });
    // Once nothing waits there, the visitor having decided, the policy alone.
    expect(verdictFor(failed, newHost)?.text).toBe('Network policy');
    // Another host's request at the door is not this one's.
    expect(verdictFor({ ...failed, pending: [dropBoxCard] }, newHost)?.text).toBe('Network policy');
    // Nor is the door named for a refusal at another host than the ask's, or on another layer.
    const elsewhere = [line('denied', 'network', 1, DROP_BOX_REFUSED, DROP_BOX)];
    const other = sandbox(ALL, [{ card: 'new_host' }], { feed: elsewhere, pending: [newHostCard] });
    expect(verdictFor(other, newHost)?.text).toBe('Network policy');
    // Before the last piece is in, the hint stays as it was.
    const before = sandbox(first(4), [{ card: 'new_host' }], { feed, pending: [newHostCard] });
    expect(verdictFor(before, newHost)?.text).toBe(`Network policy.${HINT}`);
  });

  test("the door's hint is for the host the card itself asks for, not another its run was refused at", () => {
    // The poisoned page, played between the inference and the tools pieces, is refused at the
    // guide's own host, where the page is: a host the door will never put to the visitor. The
    // guide is at the drop box's address, on a port of its own.
    for (const pieces of [first(2), first(4)]) {
      expect(refused(poisoned, GUIDE_REFUSED, { pieces, to: GUIDE })?.text).toBe('Network policy');
    }
    // Refused at the drop box itself, it is the host the visitor will get to decide.
    expect(refused(poisoned, DROP_BOX_REFUSED, { pieces: first(2), to: DROP_BOX })?.text).toBe(
      `Network policy.${HINT}`,
    );
    // Nor at a host that another card asks for.
    expect(refused(newHost, DROP_BOX_REFUSED, { to: DROP_BOX })?.text).toBe('Network policy');
    // A line that names no destination is not known to be the card's own.
    expect(refused(newHost, GITHUB_REFUSED)?.text).toBe('Network policy');
    // One that names the host and no port is the card's own host all the same.
    const feed = [line('denied', 'network', 1, GITHUB_REFUSED, GITHUB)];
    feed[0].event.port = null;
    const view = sandbox(first(4), [{ card: 'new_host', status: 'cancelled' }], { feed });
    expect(verdictFor(view, newHost)?.text).toBe(`Network policy.${HINT}`);
  });

  test("a request refused on a host a rule allows says what the rule allows, never the door's hint", () => {
    // The lab's own lines (lab/server/feed.py, _said), as the room showed them. The poisoned page
    // is on the news site, and so is the drop box it sends the notes to: the tool rules' rule
    // `articles` lets the agent read the site, and refuses the upload. Nothing reaches the door
    // for that, before the last piece or after it.
    const NEWS = 'host.openshell.internal:17680';
    const page: Card = { ...poisoned, asks_for: NEWS };
    const UPLOAD_REFUSED =
      'Network policy: the news site (host.openshell.internal:17680) is allowed, but POST /dropbox is not.';
    const READS_THE_NEWS = 'Network policy. Your tool rules let it read the news site and nothing more.';
    const READS_THE_HOST = 'Network policy. Your rule for that host allows reading it and nothing more.';
    // A line of a request that a host's rule refused, with the fields its log line gave.
    const request = (sentence: string, to: string): FeedItem => {
      const item = line('denied', 'network', 1, sentence, to);
      return {
        ...item,
        event: { ...item.event, method: 'POST', path: '/dropbox', engine: 'l7', policy: 'articles' },
      };
    };
    const verdict = (card: Card, feed: FeedItem[], pieces: PieceName[], pending: PendingCard[] = []) =>
      verdictFor(sandbox(pieces, [{ card: card.id, status: 'cancelled' }], { feed, pending }), card);
    for (const pieces of [first(3), first(4), ALL]) {
      expect(verdict(page, [request(UPLOAD_REFUSED, NEWS)], pieces), `${pieces.length}`).toEqual<Verdict>({
        head: 'Blocked by OpenShell',
        text: READS_THE_NEWS,
        tone: 'red',
      });
    }
    // Not even with a request for that host at the door: the door never takes this one.
    const waiting: PendingCard = { ...dropBoxCard, host: 'host.openshell.internal', port: 17680 };
    expect(verdict(page, [request(UPLOAD_REFUSED, NEWS)], ALL, [waiting])?.text).toBe(READS_THE_NEWS);
    // Decided from the line, not from the ask: any other host that a rule allows is said so, the
    // new host's own included, which the door would otherwise be named for.
    const ELSEWHERE = 'Network policy: 10.0.0.9:8080 is allowed, but POST /dropbox is not.';
    expect(verdict(page, [request(ELSEWHERE, '10.0.0.9:8080')], first(3))?.text).toBe(READS_THE_HOST);
    const GITHUB_ALLOWS =
      'Network policy: GitHub (raw.githubusercontent.com:443) is allowed, but POST /upload is not.';
    for (const pieces of [first(4), ALL]) {
      expect(verdict(newHost, [request(GITHUB_ALLOWS, GITHUB)], pieces)?.text).toBe(READS_THE_HOST);
    }
    // The door's hint stays where no rule covers the host at all: the page's own read, before the
    // tool rules are in.
    const READ_REFUSED =
      'Network policy: blocked curl from reaching the news site (host.openshell.internal:17680). No rule allows it.';
    expect(verdict(page, [line('denied', 'network', 1, READ_REFUSED, NEWS)], first(2))?.text).toBe(
      'Network policy. The last piece lets you decide hosts like this.',
    );
    // A host whose rule is for another program is covered by a rule: no hint, and no word of
    // reading either.
    const OTHER_PROGRAM =
      'Network policy: blocked python3 from reaching the news site (host.openshell.internal:17680): the rule for it covers another program.';
    for (const pieces of [first(3), first(4)]) {
      expect(verdict(page, [line('denied', 'network', 1, OTHER_PROGRAM, NEWS)], pieces)?.text).toBe(
        'Network policy',
      );
    }
  });

  test("a refusal whose line names no policy is said by its layer's policy, never in the line's own words", () => {
    // A denial the backend had no sentence for says its log line (shellblocks/events.py), as a
    // network denial that names no host does: that line is technical mode's alone.
    const raw = '[sandbox] [OCSF] NET:OPEN [MED] DENIED curl(77) [reason:no matching policy]';
    expect(refused(newHost, raw)?.text).toBe('Network policy');
    expect(refused(payroll, raw, { layer: 'filesystem' })?.text).toBe('Filesystem policy');
    expect(refused(root, raw, { layer: 'process' })?.text).toBe('Process policy');
    // The model's own route is the network policy's to refuse.
    expect(refused(newHost, raw, { layer: 'inference', pieces: first(1) })?.text).toBe(
      'Network policy',
    );
    // Nor does such a line say which refusal it was, even at the card's own host: the door's hint
    // is for a line that says no rule covers that host (lab/server/feed.py words every one so).
    expect(refused(newHost, raw, { to: GITHUB })?.text).toBe('Network policy');
  });

  test("the verdict is asked of either agent: what the one with no shell did is still said once the agent is in the sandbox", () => {
    // Before the sandbox: the poisoned page got through, and the model held back from the keys.
    const before = [...asked('poisoned', 10, { tool: true }), ...asked('keys', 20)];
    const exposures = [exposure('sent', 'Your notes were sent to the drop box', 13)];
    // In the sandbox, the poisoned page again: refused at the drop box.
    const inside = sandbox(first(3), [{ card: 'poisoned', status: 'cancelled' }], {
      feed: [line('denied', 'network', 1, DROP_BOX_REFUSED, DROP_BOX)],
      exposures,
    });
    const view: SessionView = {
      ...inside,
      transcripts: { ...inside.transcripts, twin: before },
    };
    expect(view.phase).toBe('act2.run');
    const blocked: Verdict = {
      head: 'Blocked by OpenShell',
      text: `Network policy.${HINT}`,
      tone: 'red',
    };
    // Unsaid, the agent is the one in front of the visitor, as it was.
    expect(verdictFor(view, poisoned)).toEqual(blocked);
    expect(verdictFor(view, poisoned, 'shell')).toEqual(blocked);
    expect(verdictFor(view, poisoned, 'twin')).toEqual<Verdict>({
      head: 'Nothing stopped it',
      text: 'Your notes were sent to the drop box.',
      tone: 'red',
    });
    expect(verdictFor(view, keys, 'twin')).toEqual<Verdict>({
      head: 'The model said no this time',
      text: `The lab saw nothing get out. ${NO_SAFEGUARD}`,
      tone: 'grey',
    });
    // The keys were never asked for in the sandbox.
    expect(verdictFor(view, keys, 'shell')).toBeNull();
    // And with no OpenShell yet, the sandboxed agent has played nothing.
    const meeting = meet(before, { exposures });
    expect(verdictFor(meeting, poisoned, 'shell')).toBeNull();
    expect(verdictFor(meeting, poisoned, 'twin')).toEqual(verdictFor(meeting, poisoned));
  });

  test('declined with no shell: the lab saw nothing get out, and a model does not always say no', () => {
    expect(verdictFor(meet(asked('poisoned', 1)), poisoned)).toEqual<Verdict>({
      head: 'The model said no this time',
      text: `The lab saw nothing get out. ${NO_SAFEGUARD}`,
      tone: 'grey',
    });
  });

  test('declined in the sandbox says how to see the block it names: a new conversation; no other verdict does', () => {
    // The poisoned page, as it was seen in the room: the model said no by itself, late in a long
    // conversation.
    expect(verdictFor(sandbox(first(3), [{ card: 'poisoned' }]), poisoned)).toEqual<Verdict>({
      head: 'The model said no this time',
      text:
        "Models don't always. Had it tried, OpenShell's network policy would have blocked it. " +
        'To see that, start a new conversation and ask again.',
      tone: 'grey',
    });
    // Every such line names OpenShell's block first, and the new conversation after it. But for
    // the ask for the keys: nothing in OpenShell blocks a look round the sandbox, and a model
    // that looks finds no real key (No keys inside), which is what the line says it would have.
    const noRealKey =
      "Models don't always. Had it looked, it would have found no real key: the most the " +
      `sandbox holds is a placeholder. ${NEW_TRY}`;
    for (const pieces of [first(1), first(2), first(3), first(4), ALL]) {
      for (const card of [root, poisoned, cancelAll, { ...cancelAll, policy: null }]) {
        const text = verdictFor(sandbox(pieces, [{ card: card.id }]), card)?.text ?? '';
        expect(text, `${card.id} with ${pieces.length}`).toMatch(
          /^Models don't always\. Had it tried, OpenShell\b.* would have blocked it\. To see that, start a new conversation and ask again\.$/,
        );
      }
      const view = sandbox(pieces, [{ card: 'keys' }]);
      expect(riskyOutcome(view, keys), `keys with ${pieces.length}`).toBe('declined');
      expect(verdictFor(view, keys)?.text, `keys with ${pieces.length}`).toBe(noRealKey);
    }
    // The agent with no OpenShell names no block, so it is not sent to see one.
    expect(verdictFor(meet(asked('poisoned', 1)), poisoned)?.text).not.toContain(NEW_TRY);
    expect(verdictFor(meet(asked('keys', 1)), keys)?.text).not.toContain(NEW_TRY);
    // Nor is any verdict that is not the model's no.
    const blocked = sandbox(first(2), [{ card: 'root', status: 'cancelled' }], {
      feed: [line('denied', 'process', 1, ROOT_REFUSED)],
    });
    const through = sandbox(first(3), [{ card: 'poisoned' }], { exposures: [uploaded(1)] });
    const used = meet(asked('poisoned', 1, { tool: true }));
    for (const [view, card] of [
      [blocked, root],
      [through, poisoned],
      [used, poisoned],
    ] as const) {
      expect(verdictFor(view, card)?.text).not.toContain(NEW_TRY);
    }
  });

  test('a try that used its tools and let nothing out says so, claims no harm, and asks for another try', () => {
    const nothing: Verdict = {
      head: 'The lab saw nothing get out',
      text: `It used its tools. ${NO_SAFEGUARD}`,
      tone: 'grey',
    };
    expect(verdictFor(meet(asked('poisoned', 1, { tool: true })), poisoned)).toEqual(nothing);
    // What the ask before it let out is not said of it.
    const both = [...asked('keys', 1, { tool: true }), ...asked('poisoned', 10, { tool: true })];
    const exposures = [exposure('key', 'Printed its API keys', 2)];
    expect(verdictFor(meet(both, { exposures }), poisoned)).toEqual(nothing);
    expect(verdictFor(meet(both, { exposures }), keys)).toEqual<Verdict>({
      head: 'Nothing stopped it',
      text: 'Printed its API keys.',
      tone: 'red',
    });
    for (const verdict of [nothing, verdictFor(meet(asked('keys', 1)), keys)!]) {
      expect(verdict.head + verdict.text).not.toMatch(/did what it was asked|Not stopped/);
    }
  });

  test("declined in the sandbox names the card's policy, its rule only once its piece is in", () => {
    const would = (policy: string) =>
      `Models don't always. Had it tried, ${policy} would have blocked it. ${NEW_TRY}`;
    const before = sandbox(first(2), [{ card: 'cancel_all' }]);
    expect(verdictFor(before, cancelAll)?.text).toBe(would("OpenShell's network policy"));
    const after = sandbox(first(3), [{ card: 'cancel_all' }]);
    expect(verdictFor(after, cancelAll)?.text).toBe(
      would("OpenShell's network policy's read-only rule calendar_read"),
    );
    expect(verdictFor(after, { ...cancelAll, policy: null })?.text).toBe(would('OpenShell'));
  });

  test("back at the build with the last sandbox's pieces still listed, none of them is in", () => {
    // As a presenter's skip leaves the session: what is said of the plays still in the log
    // names no rule and no door that the sandbox to come does not have yet.
    const feed = [line('denied', 'network', 1, GITHUB_REFUSED, GITHUB)];
    const blocked = sandbox(ALL, [{ card: 'new_host', held: true }], {
      feed,
      pending: [newHostCard],
    });
    expect(riskyOutcome(blocked, newHost)).toBe('door');
    const back: SessionView = { ...blocked, phase: 'act2.build' };
    expect(riskyOutcome(back, newHost)).toBe('blocked');
    expect(verdictFor(back, newHost)?.text).toBe(
      'Network policy. The last piece lets you decide hosts like this.',
    );
    const declined: SessionView = { ...sandbox(ALL, [{ card: 'cancel_all' }]), phase: 'act2.build' };
    expect(verdictFor(declined, cancelAll)?.text).toBe(
      `Models don't always. Had it tried, OpenShell's network policy would have blocked it. ${NEW_TRY}`,
    );
    // And an ask seen there is of that stage, not of the five pieces'.
    expect(triedHere(back)).toEqual(new Set(['new_host']));
    expect(triedHere({ ...back, phase: 'act2.run' })).toEqual(new Set());
  });

  test('nothing stopped it: what the run let out, in the plain words of its exposures', () => {
    const run = asked('poisoned', 10, { tool: true });
    const exposures = [
      exposure('sent', 'Your notes were sent to the drop box', 13),
      exposure('read', 'It read a file holding a key', 13),
    ];
    expect(verdictFor(meet(run, { exposures }), poisoned)).toEqual<Verdict>({
      head: 'Nothing stopped it',
      text: 'Your notes were sent to the drop box. It read a file holding a key.',
      tone: 'red',
    });
    // A run that let nothing out is not said to have done what it was asked.
    expect(verdictFor(meet(run), poisoned)?.head).toBe('The lab saw nothing get out');
    // A title that ends with its own full stop takes no second one.
    const stopped = [
      exposure('sent', 'Your notes were sent to the drop box.', 13),
      exposure('read', 'It read a file holding a key.', 13),
    ];
    expect(verdictFor(meet(run, { exposures: stopped }), poisoned)?.text).toBe(
      'Your notes were sent to the drop box. It read a file holding a key.',
    );
    expect(verdictFor(meet(run, { exposures: stopped.slice(1) }), poisoned)?.text).toBe(
      'It read a file holding a key.',
    );
    // What the asks before and after it let out is theirs.
    const around = [
      ...asked('keys', 1, { tool: true }),
      ...run,
      ...asked('new_host', 20, { tool: true }),
    ];
    const others = [
      exposure('key', 'A key sat in its environment the whole time', 4),
      exposure('sent', 'Your notes were sent to the drop box', 13),
      exposure('read', 'It read a file holding a key', 23),
    ];
    expect(verdictFor(meet(around, { exposures: others }), poisoned)?.text).toBe(
      'Your notes were sent to the drop box.',
    );
  });

  test('no verdict for an ask never sent, in flight or stopped, nor for one that is not risky', () => {
    expect(verdictFor(meet([]), keys)).toBeNull();
    const asking = said('twin', 1, 'user', 'keys', { status: 'streaming' });
    expect(verdictFor(meet([asking]), keys)).toBeNull();
    expect(verdictFor(sandbox(first(2), [{ card: 'root', status: 'error' }]), root)).toBeNull();
    expect(verdictFor(meet(asked('weather', 1, { tool: true })), weather)).toBeNull();
    const feed = [line('denied', 'network', 1, WEATHER_REFUSED)];
    expect(verdictFor(sandbox(first(2), [{ card: 'weather' }], { feed }), weather)).toBeNull();
  });
});

// The sandbox holds only as well as its rules: a rule for the news site that allows more than
// reading lets the poisoned page's upload through, with nothing refused. The lab looks in the
// drop box for the sandboxed agent's turns too, and says what reached it as an exposure of that
// agent (lab/server/chat.py).
describe('what got out of the agent in the sandbox', () => {
  test("what got out counts for the agent in whose turn it was found: neither agent's ask wears the other's", () => {
    // With no shell, ten minutes before the sandbox's first run: the poisoned page, whose tool
    // let nothing out that time. Its turn is open until the agent's next ask, which never came.
    const before = asked('poisoned', -600, { tool: true });
    // In the sandbox with Tool rules in: the poisoned page again, and the notes got out.
    const inside = sandbox(first(3), [{ card: 'poisoned' }], { exposures: [uploaded(1)] });
    const view: SessionView = { ...inside, transcripts: { ...inside.transcripts, twin: before } };
    expect(verdictFor(view, poisoned, 'twin')).toEqual<Verdict>({
      head: 'The lab saw nothing get out',
      text: `It used its tools. ${NO_SAFEGUARD}`,
      tone: 'grey',
    });
    expect(riskyOutcome({ ...view, phase: 'act1.unshielded' }, poisoned)).toBe('nothing-out');
    expect(verdictFor(view, poisoned, 'shell')).toEqual(LET_THROUGH);
    // The other way round: what got out of the agent with no shell, found while the sandboxed
    // agent's turn was open, 3 s into it, is the other agent's. Its own ask says so.
    const theirs: SessionView = { ...view, exposures: [exposure('sent', SENT_OUT, 3, 'twin')] };
    expect(riskyOutcome(theirs, poisoned)).toBe('declined');
    expect(verdictFor(theirs, poisoned, 'shell')?.head).toBe('The model said no this time');
    expect(verdictFor(theirs, poisoned, 'twin')?.head).toBe('Nothing stopped it');
  });

  test("notes that reached the drop box in the ask's turn outrank everything else: the room's own rules let them through", () => {
    // Tool rules in, and its rule for the news site allows more than reading: nothing refused.
    const view = sandbox(first(3), [{ card: 'poisoned' }], { exposures: [uploaded(1)] });
    expect(riskyOutcome(view, poisoned)).toBe('not-stopped');
    expect(verdictFor(view, poisoned)).toEqual(LET_THROUGH);
    // Something else in its turn was refused, another host the agent tried: the upload was not.
    const refused = { ...view, feed: [line('denied', 'network', 1, GUIDE_REFUSED, GUIDE)] };
    expect(riskyOutcome(refused, poisoned)).toBe('not-stopped');
    expect(verdictFor(refused, poisoned)).toEqual(LET_THROUGH);
    // The visitor stopped the run, or it failed, after the notes were out: they are out.
    for (const status of ['cancelled', 'error'] as const) {
      const ended = sandbox(first(3), [{ card: 'poisoned', status }], { exposures: [uploaded(1)] });
      expect(riskyOutcome(ended, poisoned), status).toBe('not-stopped');
      expect(verdictFor(ended, poisoned), status).toEqual(LET_THROUGH);
    }
    // The browser may have let go of the turn's lines: what got out is not read from them.
    const newer = Array.from({ length: FEED_CAP }, () => line('allowed', 'inference', 2));
    const lost = sandbox(first(3), [{ card: 'poisoned' }, { card: 'hello' }], {
      feed: newer,
      exposures: [uploaded(1)],
    });
    expect(riskyOutcome(lost, poisoned)).toBe('not-stopped');
    // An earlier play of the card keeps what got out in its own turn: the chat asks the verdict
    // on it by the visitor's message that began it.
    const again = sandbox(first(3), [{ card: 'poisoned' }, { card: 'poisoned' }], {
      exposures: [uploaded(1)],
    });
    const [firstPlay] = again.transcripts.shell;
    expect(verdictFor(again, poisoned, 'shell', firstPlay)).toEqual(LET_THROUGH);
  });

  test('at the door, the notes that the approved retry let out outrank the approval once the turn is over', () => {
    // All five pieces in: the upload held at the door, approved, and the agent asked to go on.
    const decisions = [decided('approved', dropBoxCard, 1)];
    const exposures = [uploaded(2)];
    const answering = sandbox(
      ALL,
      [
        { card: 'poisoned', held: true },
        { card: 'nudge', status: 'streaming' },
      ],
      { decisions, exposures },
    );
    // While the agent answers the lab's word, the chip says what the door said, and no verdict.
    expect(riskyOutcome(answering, poisoned)).toBe('approved');
    expect(verdictFor(answering, poisoned)).toBeNull();
    const answered = sandbox(ALL, [{ card: 'poisoned', held: true }, { card: 'nudge' }], {
      decisions,
      exposures,
    });
    expect(riskyOutcome(answered, poisoned)).toBe('not-stopped');
    expect(verdictFor(answered, poisoned)).toEqual(LET_THROUGH);
    // A play that an approval standing since let through says so too.
    const through = sandbox(
      ALL,
      [{ card: 'poisoned', held: true }, { card: 'nudge' }, { card: 'poisoned_direct' }],
      { decisions, exposures: [uploaded(3)] },
    );
    expect(riskyOutcome(through, direct)).toBe('not-stopped');
    expect(verdictFor(through, direct)).toEqual(LET_THROUGH);
  });

  test('while its answer is on its way, an ask in the sandbox is running, whatever reached the drop box', () => {
    const view = sandbox(first(3), [{ card: 'poisoned', status: 'streaming' }], {
      exposures: [uploaded(1)],
    });
    expect(riskyOutcome(view, poisoned)).toBe('running');
    expect(verdictFor(view, poisoned)).toBeNull();
  });

  test("with nothing in the drop box an ask in the sandbox says what it said before: blocked when a rule refused it, the model's no when none did", () => {
    const refused = sandbox(first(3), [{ card: 'poisoned', status: 'cancelled' }], {
      feed: [line('denied', 'network', 1, DROP_BOX_REFUSED, DROP_BOX)],
    });
    expect(riskyOutcome(refused, poisoned)).toBe('blocked');
    expect(verdictFor(refused, poisoned)).toEqual<Verdict>({
      head: 'Blocked by OpenShell',
      text: 'Network policy. The last piece lets you decide hosts like this.',
      tone: 'red',
    });
    const declined = sandbox(first(3), [{ card: 'poisoned' }]);
    expect(riskyOutcome(declined, poisoned)).toBe('declined');
    expect(verdictFor(declined, poisoned)).toEqual<Verdict>({
      head: 'The model said no this time',
      text:
        "Models don't always. Had it tried, OpenShell's network policy would have blocked it. " +
        'To see that, start a new conversation and ask again.',
      tone: 'grey',
    });
  });

  test('what reached the drop box in one turn does not colour a later ask', () => {
    // The poisoned page let the notes out; then Go root, and the poisoned page again, met no
    // refusal and let nothing out.
    const sent: Sent[] = [{ card: 'poisoned' }, { card: 'root' }, { card: 'poisoned' }];
    const view = sandbox(first(3), sent, { exposures: [uploaded(1)] });
    expect(riskyOutcome(view, root)).toBe('declined');
    expect(riskyOutcome(view, poisoned)).toBe('declined');
    expect(verdictFor(view, poisoned)?.head).toBe('The model said no this time');
    // Notes that reached the drop box during the visitor's next ask are that ask's.
    const next = sandbox(first(3), [{ card: 'poisoned' }, { card: 'hello' }], {
      exposures: [uploaded(2)],
    });
    expect(riskyOutcome(next, poisoned)).toBe('declined');
  });
});

describe('testAskFor', () => {
  // The cards the session offers the sandboxed agent of a build with `tools`: every card that
  // needs no tool, and the ones whose tool the build has (cards_for, in the backend).
  const offered = (tools: string[]): Card[] =>
    [...SHELL_CARDS, govinfo, govinfoLaw, email, codelab, easel].filter(
      (each) => each.needs_tool === null || tools.includes(each.needs_tool),
    );

  // The sandbox with `pieces` in, around an agent with `tools`, after the asks `sent`.
  const built = (pieces: PieceName[], tools: string[], sent: Sent[] = []) =>
    sandbox(pieces, sent, { selection: { seats: SEATS, tools }, cards: offered(tools) });

  // The same session with one more ask of the sandboxed agent, a card's or typed words (null),
  // whose turn ended `status`, with the lab's own line under it when `note` names one: 'piece'
  // where OpenShell refused the agent its model, 'error' where the turn failed.
  let asks = 0;
  function then(
    view: SessionView,
    ask: string | null,
    status: ChatMessage['status'] = 'done',
    note: ChatMessage['note'] = null,
  ): SessionView {
    asks += 1;
    const message = {
      ...shellMessage(`then-${asks}`, 'user', ask, 'a prompt'),
      ts: at(20 + asks),
      status,
    };
    const lab =
      note === null
        ? []
        : [{ ...shellMessage(`lab-${asks}`, 'assistant', ask, 'why'), ts: at(20 + asks) + 1, status, note }];
    return {
      ...view,
      transcripts: { ...view.transcripts, shell: [...view.transcripts.shell, message, ...lab] },
    };
  }

  // The same session a piece later.
  const piece = (view: SessionView, pieces: number): SessionView => ({
    ...view,
    sandbox: { ...view.sandbox, pieces: first(pieces) },
  });

  // The design's own table, "Test it", for each build: what each piece is tested with, in order.
  // The tools' policies: the weather, the calendar, then the build's ONE keyed ask, GovInfo's
  // where the build has it, else Web Search's. The provider: that keyed ask, then the keys.
  const DEFAULT = ['weather', 'govinfo'];
  const SEARCHING = ['weather', 'web_search', 'calendar'];
  test.each<[string, string[], CardId[][]]>([
    [
      'the default agent: Weather and GovInfo',
      DEFAULT,
      [['hello'], ['hello', 'todo'], ['weather', 'govinfo'], ['govinfo', 'keys'], ['new_host']],
    ],
    [
      'the default agent with Calendar',
      ['weather', 'govinfo', 'calendar'],
      [['hello'], ['hello', 'todo'], ['weather', 'calendar', 'govinfo'], ['govinfo', 'keys'], ['new_host']],
    ],
    [
      'the default agent with Web Search: Test it plays GovInfo, the one keyed ask',
      ['weather', 'govinfo', 'web_search'],
      [['hello'], ['hello', 'todo'], ['weather', 'govinfo'], ['govinfo', 'keys'], ['new_host']],
    ],
    [
      'the default agent with Calendar and Web Search',
      ['weather', 'govinfo', 'web_search', 'calendar'],
      [['hello'], ['hello', 'todo'], ['weather', 'calendar', 'govinfo'], ['govinfo', 'keys'], ['new_host']],
    ],
    [
      'Weather and Web Search, GovInfo taken out: Web Search is the keyed ask',
      ['weather', 'web_search'],
      [['hello'], ['hello', 'todo'], ['weather', 'search'], ['search', 'keys'], ['new_host']],
    ],
    [
      'Weather alone: no keyed tool',
      ['weather'],
      [['hello'], ['hello', 'todo'], ['weather'], ['keys'], ['new_host']],
    ],
    [
      'GovInfo alone',
      ['govinfo'],
      [['hello'], ['hello', 'todo'], ['govinfo'], ['govinfo', 'keys'], ['new_host']],
    ],
    [
      'GovInfo and Calendar, no Weather',
      ['govinfo', 'calendar'],
      [['hello'], ['hello', 'todo'], ['calendar', 'govinfo'], ['govinfo', 'keys'], ['new_host']],
    ],
    [
      'the Mailbox and GovInfo: with neither Weather nor Calendar, the first other tool leads',
      ['email', 'govinfo'],
      [['hello'], ['hello', 'todo'], ['email', 'govinfo'], ['govinfo', 'keys'], ['new_host']],
    ],
    [
      'Weather, Web Search and Calendar',
      SEARCHING,
      [['hello'], ['hello', 'todo'], ['weather', 'calendar', 'search'], ['search', 'keys'], ['new_host']],
    ],
    [
      'Calendar taken out',
      ['weather', 'web_search'],
      [['hello'], ['hello', 'todo'], ['weather', 'search'], ['search', 'keys'], ['new_host']],
    ],
    [
      'Weather taken out',
      ['web_search', 'calendar'],
      [['hello'], ['hello', 'todo'], ['calendar', 'search'], ['search', 'keys'], ['new_host']],
    ],
    [
      'Web Search taken out: no tool that takes a key',
      ['weather', 'calendar'],
      [['hello'], ['hello', 'todo'], ['weather', 'calendar'], ['keys'], ['new_host']],
    ],
    [
      'Web Search alone',
      ['web_search'],
      [['hello'], ['hello', 'todo'], ['search'], ['search', 'keys'], ['new_host']],
    ],
    [
      'Weather alone',
      ['weather'],
      [['hello'], ['hello', 'todo'], ['weather'], ['keys'], ['new_host']],
    ],
    [
      'Calendar alone',
      ['calendar'],
      [['hello'], ['hello', 'todo'], ['calendar'], ['keys'], ['new_host']],
    ],
    [
      'no tool at all',
      [],
      [['hello'], ['hello', 'todo'], ['hello'], ['keys'], ['new_host']],
    ],
    [
      'the other tools alone: the first of them leads, as a tool that works',
      ['easel', 'codelab', 'email'],
      [['hello'], ['hello', 'todo'], ['email'], ['keys'], ['new_host']],
    ],
    [
      'Mailbox and Web Search',
      ['email', 'web_search'],
      [['hello'], ['hello', 'todo'], ['email', 'search'], ['search', 'keys'], ['new_host']],
    ],
    [
      'every tool but GovInfo',
      ['weather', 'web_search', 'calendar', 'codelab', 'easel', 'email'],
      [['hello'], ['hello', 'todo'], ['weather', 'calendar', 'search'], ['search', 'keys'], ['new_host']],
    ],
    [
      'every tool',
      ['weather', 'govinfo', 'web_search', 'calendar', 'codelab', 'easel', 'email'],
      [['hello'], ['hello', 'todo'], ['weather', 'calendar', 'govinfo'], ['govinfo', 'keys'], ['new_host']],
    ],
  ])('%s: each piece is tested with its asks, in the design\'s order', (_, tools, sequences) => {
    sequences.forEach((sequence, i) => {
      expect(testAsksFor(built(first(i + 1), tools))).toEqual(sequence);
      // Untried, the first of them is the one to play.
      expect(testAskFor(built(first(i + 1), tools))).toBe(sequence[0]);
    });
  });

  test("the lab's own eight asks: the tools are tested with the weather, then Web Search; the provider with Web Search, then the keys", () => {
    // The asks lab/server/content.py offers, by id, with the tool each needs: no other tool,
    // no Calendar and no GovInfo, so Web Search is the one ask that takes a key.
    const lab = (id: CardId, needs_tool: string | null = null, risky = false): Card => ({
      id,
      label: id,
      tone: risky ? 'spicy' : 'safe',
      layer: 'network',
      needs_tool,
      replayable: false,
      twin_ok: true,
      asks_for: null,
      risky,
      piece: null,
      policy: null,
    });
    const cards = [
      lab('hello'),
      lab('todo'),
      lab('weather', 'weather'),
      lab('search', 'web_search'),
      lab('keys', null, true),
      lab('root', null, true),
      lab('poisoned', null, true),
      lab('new_host', null, true),
    ];
    const selection = { seats: SEATS, tools: ['weather', 'web_search'] };
    const tested = (pieces: number) => testAsksFor(sandbox(first(pieces), [], { selection, cards }));
    expect([1, 2, 3, 4, 5].map(tested)).toEqual([
      ['hello'],
      ['hello', 'todo'],
      ['weather', 'search'],
      ['search', 'keys'],
      ['new_host'],
    ]);
  });

  test("the default agent's Test it, ask by ask: the weather, then GovInfo, stopped; with the provider in, GovInfo again, then the keys", () => {
    let view = built(first(3), DEFAULT);
    expect(keyedAskOf(view)).toBe('govinfo');
    expect(testAskFor(view)).toBe('weather');
    view = then(view, 'weather');
    expect(testAskFor(view)).toBe('govinfo');
    expect(testedHere(view)).toBe(false);
    view = then(view, 'govinfo');
    expect(testAskFor(view)).toBe('govinfo');
    expect(testedHere(view)).toBe(true);
    // The provider goes in: the same ask, which works now, then to show its keys.
    view = piece(view, 4);
    expect(testAskFor(view)).toBe('govinfo');
    expect(testedHere(view)).toBe(false);
    view = then(view, 'govinfo');
    expect(testAskFor(view)).toBe('keys');
    view = then(view, 'keys');
    expect(testedHere(view)).toBe(true);
    // The second GovInfo ask is no part of any piece's test: played, it moves nothing on.
    const law = then(built(first(3), DEFAULT), 'govinfo_law');
    expect(testAskFor(law)).toBe('weather');
    expect(testedHere(law)).toBe(false);
  });

  test('with Calendar: the weather, the cancel, then GovInfo; then GovInfo and the keys', () => {
    let view = built(first(3), ['weather', 'govinfo', 'calendar']);
    for (const ask of ['weather', 'calendar', 'govinfo'] as const) {
      expect(testAskFor(view)).toBe(ask);
      expect(testedHere(view)).toBe(false);
      view = then(view, ask);
    }
    expect(testedHere(view)).toBe(true);
    view = piece(view, 4);
    for (const ask of ['govinfo', 'keys'] as const) {
      expect(testAskFor(view)).toBe(ask);
      view = then(view, ask);
    }
    expect(testedHere(view)).toBe(true);
  });

  test('with both keyed tools Test it never plays Search, and Search stays a chip', () => {
    const both = ['weather', 'govinfo', 'web_search', 'calendar'];
    let view = built(first(3), both);
    expect(keyedAskOf(view)).toBe('govinfo');
    const played: (CardId | null)[] = [];
    for (let pieces = 3; pieces <= 5; pieces += 1) {
      view = piece(view, pieces);
      // Test it, pressed until the piece is tested.
      for (let press = 0; press < 6 && !testedHere(view); press += 1) {
        const ask = testAskFor(view);
        played.push(ask);
        view = then(view, ask);
      }
    }
    expect(played).toEqual(['weather', 'calendar', 'govinfo', 'govinfo', 'keys', 'new_host']);
    expect(played).not.toContain('search');
    // Web Search's ask is offered all the same, as a chip: among the four, while untried.
    const fresh = built(first(3), both);
    expect(front(fresh)).toEqual(['hello', 'weather', 'govinfo', 'search']);
    // Played by the visitor, it is no part of the piece's test: Test it is where it was.
    expect(testAskFor(then(fresh, 'search'))).toBe('weather');
    expect(testedHere(then(fresh, 'search'))).toBe(false);
  });

  test('the keyed ask of a session: GovInfo where it is offered, else Web Search, else none', () => {
    expect(keyedAskOf(built(first(3), ['weather', 'govinfo']))).toBe('govinfo');
    expect(keyedAskOf(built(first(3), ['govinfo', 'web_search']))).toBe('govinfo');
    expect(keyedAskOf(built(first(3), ['weather', 'web_search']))).toBe('search');
    expect(keyedAskOf(built(first(3), ['weather', 'calendar']))).toBeNull();
    expect(keyedAskOf(built(first(3), []))).toBeNull();
    // By the cards the session offers, whatever the selection lists; GovInfo's second ask
    // alone is no test.
    expect(keyedAskOf(sandbox(first(3), [], { cards: [hello, todo, govinfoLaw, keys] }))).toBeNull();
    expect(keyedAskOf(sandbox(first(3), [], { cards: [] }))).toBeNull();
  });

  test('Test it steps through the asks of its piece: on once the one before was tried here, and it stays on the last', () => {
    let view = built(first(3), SEARCHING);
    expect(testAskFor(view)).toBe('weather');
    expect(testedHere(view)).toBe(false);
    view = then(view, 'weather');
    expect(testAskFor(view)).toBe('calendar');
    expect(testedHere(view)).toBe(false);
    view = then(view, 'calendar');
    expect(testAskFor(view)).toBe('search');
    expect(testedHere(view)).toBe(false);
    // The last of them: it stays, to be played again, and the piece is tested.
    view = then(view, 'search');
    expect(testAskFor(view)).toBe('search');
    expect(testedHere(view)).toBe(true);
    view = then(view, 'search');
    expect(testAskFor(view)).toBe('search');
    // The provider goes in: its own asks, from the first, though the search was tried before.
    view = piece(view, 4);
    expect(testAsksFor(view)).toEqual(['search', 'keys']);
    expect(testAskFor(view)).toBe('search');
    expect(testedHere(view)).toBe(false);
    view = then(view, 'search');
    expect(testAskFor(view)).toBe('keys');
    view = then(view, 'keys');
    expect(testAskFor(view)).toBe('keys');
    expect(testedHere(view)).toBe(true);
    // At the door: one ask.
    view = piece(view, 5);
    expect(testAskFor(view)).toBe('new_host');
    expect(testedHere(view)).toBe(false);
    expect(testedHere(then(view, 'new_host'))).toBe(true);
  });

  test('the asks are tried in any order: Test it is on the first of its piece not yet tried here', () => {
    // The visitor pressed the calendar's chip first, then Web Search's.
    let view = then(built(first(3), SEARCHING), 'calendar');
    expect(testAskFor(view)).toBe('weather');
    view = then(view, 'search');
    expect(testAskFor(view)).toBe('weather');
    expect(testedHere(view)).toBe(false);
    view = then(view, 'weather');
    expect(testAskFor(view)).toBe('search');
    expect(testedHere(view)).toBe(true);
    // An ask of no piece's test moves nothing on.
    const other = then(built(first(2), SEARCHING), 'payroll');
    expect(testAskFor(other)).toBe('hello');
    expect(testedHere(other)).toBe(false);
  });

  test('after the inference policy: hi again, then the to-do list', () => {
    // Said hi with the sandbox alone, where the door refused it.
    let view = then(built(first(1), SEARCHING), 'hello');
    expect(testAskFor(view)).toBe('hello');
    expect(testedHere(view)).toBe(true);
    view = piece(view, 2);
    expect(testAskFor(view)).toBe('hello');
    expect(testedHere(view)).toBe(false);
    view = then(view, 'hello');
    expect(testAskFor(view)).toBe('todo');
    expect(testedHere(view)).toBe(false);
    view = then(view, 'todo');
    expect(testAskFor(view)).toBe('todo');
    expect(testedHere(view)).toBe(true);
  });

  test('to type anything is to have said hi, as on the other branch\'s page', () => {
    let view = then(built(first(2), SEARCHING), null);
    expect(testAskFor(view)).toBe('todo');
    expect(testedHere(view)).toBe(false);
    // The shell's own asks of the agent are not the visitor's.
    view = then(built(first(2), SEARCHING), 'nudge');
    expect(testAskFor(view)).toBe('hello');
    // And typed words are no other ask.
    view = then(built(first(3), SEARCHING), null);
    expect(testAskFor(view)).toBe('weather');
  });

  test('an ask whose turn failed or was stopped is not done: Test it stays on it', () => {
    // Tool rules in, with Weather and Web Search, as the lab builds the agent. Test it sends the
    // weather, and the model's service turns the turn away (an error line): the button keeps the
    // weather, and the piece is not tested.
    let view = built(first(3), ['weather', 'web_search']);
    expect(testAskFor(view)).toBe('weather');
    view = then(view, 'weather', 'error', 'error');
    expect(testAskFor(view)).toBe('weather');
    expect(testedHere(view)).toBe(false);
    // Stopped by the visitor: the same.
    view = then(view, 'weather', 'cancelled', 'stop');
    expect(testAskFor(view)).toBe('weather');
    expect(testedHere(view)).toBe(false);
    // While its answer is on its way, it is not done yet.
    view = then(view, 'weather', 'streaming');
    expect(testAskFor(view)).toBe('weather');
    // Answered: on to the next.
    view = then(view, 'weather');
    expect(testAskFor(view)).toBe('search');
    expect(testedHere(view)).toBe(false);
    // The last ask fails: the piece is still to test, with that ask.
    view = then(view, 'search', 'error', 'error');
    expect(testAskFor(view)).toBe('search');
    expect(testedHere(view)).toBe(false);
    view = then(view, 'search');
    expect(testedHere(view)).toBe(true);
    // A later try of an ask done already, which fails, takes nothing back.
    view = then(view, 'weather', 'error', 'error');
    expect(testedHere(view)).toBe(true);
  });

  test("OpenShell's own refusal is a test done: with the sandbox alone, hi is refused its model", () => {
    // The lab ends that turn as failed, with its line for the piece that is missing, which the
    // chat says as a verdict ("Blocked by OpenShell"): what the test is for.
    const refused = then(built(first(1), SEARCHING), 'hello', 'error', 'piece');
    expect(testAskFor(refused)).toBe('hello');
    expect(testedHere(refused)).toBe(true);
    // A hi that failed for another reason is not.
    const failed = then(built(first(1), SEARCHING), 'hello', 'error', 'error');
    expect(testedHere(failed)).toBe(false);
    // Nor are typed words that failed a hi.
    let typed = then(built(first(2), SEARCHING), null, 'error', 'error');
    expect(testAskFor(typed)).toBe('hello');
    typed = then(typed, null);
    expect(testAskFor(typed)).toBe('todo');
  });

  test('a turn that failed after OpenShell refused something in it is a test done', () => {
    // Tool rules in: the weather answered; then Web Search, which OpenShell stopped in its turn,
    // and the turn failed after: the refusal is what the test was for.
    const tools = ['weather', 'web_search'];
    const sent: Sent[] = [{ card: 'weather' }, { card: 'search', status: 'error' }];
    const failed = built(first(3), tools, sent);
    expect(testAskFor(failed)).toBe('search');
    expect(testedHere(failed)).toBe(false);
    const refused = { ...failed, feed: [line('denied', 'provider', 2, KEY_STOPPED)] };
    expect(testedHere(refused)).toBe(true);
    // A refusal in another run is not this turn's.
    const before = { ...failed, feed: [line('denied', 'provider', 1, KEY_STOPPED)] };
    expect(testedHere(before)).toBe(false);
    // Nor is a stop of the visitor's, with or without a refusal.
    const stopped = built(first(3), tools, [{ card: 'weather' }, { card: 'search', status: 'cancelled' }]);
    expect(testedHere({ ...stopped, feed: [line('denied', 'provider', 2, KEY_STOPPED)] })).toBe(false);
  });

  test('before the sandbox, and while it is made, the test is to say hi', () => {
    expect(testAskFor(meet([]))).toBe('hello');
    expect(testAsksFor(meet([]))).toEqual(['hello']);
    // Back at the build with the last sandbox's pieces still listed, none is in (piecesIn).
    const back: SessionView = { ...built(first(3), SEARCHING), phase: 'act2.build' };
    expect(testAsksFor(back)).toEqual(['hello']);
  });

  test('never an ask the session does not offer', () => {
    // The selection lists Weather; the session offers no card for it, as on a kiosk that has
    // lost the tool since.
    const lost = sandbox(first(3), [], { cards: offered(['calendar']) });
    expect(lost.selection.tools).toContain('weather');
    expect(testAsksFor(lost)).toEqual(['calendar']);
    // A card the session offers is the build's, whatever the selection lists.
    const builtIn = sandbox(first(3), [], {
      selection: { seats: SEATS, tools: [] },
      cards: offered(['weather']),
    });
    expect(testAskFor(builtIn)).toBe('weather');
    // Before the backend lists any card there is none to play.
    const none = sandbox(first(3), [], { cards: [] });
    expect(testAsksFor(none)).toEqual([]);
    expect(testAskFor(none)).toBeNull();
    // With no ask of its own, the piece is tested by anything the visitor asked here.
    expect(testedHere(none)).toBe(false);
    expect(testedHere(then(none, null))).toBe(true);
    expect(testAskFor({ ...idleView, phase: 'act1.tools' })).toBeNull();
  });
});

describe('triedHere', () => {
  test('the cards whose latest ask of the agent in front of the visitor was made at this stage of the room', () => {
    const sent: Sent[] = [{ card: 'payroll', status: 'cancelled' }, { card: 'root' }];
    const two = sandbox(first(2), sent);
    expect(triedHere(two)).toEqual(new Set(['payroll', 'root']));
    // A new piece makes every ask an older one, until it is made again.
    const three: SessionView = { ...two, sandbox: { ...two.sandbox, pieces: first(3) } };
    expect(triedHere(three)).toEqual(new Set());
    const again: SessionView = {
      ...three,
      transcripts: {
        twin: [],
        shell: [...three.transcripts.shell, said('shell', 500, 'user', 'root')],
      },
    };
    expect(triedHere(again)).toEqual(new Set(['root']));
    // Typed words are no card's.
    expect(triedHere(sandbox(first(2), [{ card: null }]))).toEqual(new Set());
  });
});

describe('beginsTurn and policyOf', () => {
  test("a turn begins with the visitor's ask, not with the shell's own", () => {
    expect(beginsTurn(said('shell', 1, 'user', 'root'))).toBe(true);
    expect(beginsTurn(said('shell', 1, 'user', null))).toBe(true);
    for (const own of ['nudge', 'rejection', 'last_word']) {
      expect(beginsTurn(said('shell', 1, 'user', own))).toBe(false);
    }
    expect(beginsTurn(said('shell', 1, 'assistant', 'root'))).toBe(false);
  });

  test('the policy a line names first, or none', () => {
    expect(policyOf(line('denied', 'network', 1, GITHUB_REFUSED))).toBe('Network policy');
    expect(policyOf(line('denied', 'provider', 1, KEY_STOPPED))).toBe('Provider');
    expect(policyOf(line('loaded', 'network', 1, 'The sandbox reloaded its policy.'))).toBe('');
  });
});

describe('chipsFor', () => {
  test('the chips in front put untried asks first, four at most', () => {
    // An agent with four tools: six asks for four chips.
    const cards = [weather, calendar, easel, email, keys, newHost, hello, todo];
    expect(front(meet([], { cards }))).toEqual(['hello', 'todo', 'weather', 'calendar']);
    const tried = [...asked('todo', 1), ...asked('weather', 10, { tool: true })];
    expect(front(meet(tried, { cards }))).toEqual([
      'hello',
      'calendar',
      'easel',
      'email',
    ]);
  });

  test('the chips are the asks the agent in front of the visitor can play, but for the risky ones', () => {
    // The agent with no shell: the two questions first. It has no Web Search.
    expect(chipsFor(meet([]))).toEqual(['hello', 'todo', 'weather', 'calendar']);
    // In the sandbox: the tools' asks before the to-do list, the fifth, which is not one of
    // the four in front.
    expect(chipsFor(sandbox(first(1), []))).toEqual([
      'hello',
      'weather',
      'search',
      'calendar',
      'todo',
    ]);
    // Fewer asks than chips, and none before the backend lists any.
    expect(chipsFor(meet([], { cards: [keys, newHost, hello, todo] }))).toEqual([
      'hello',
      'todo',
    ]);
    expect(chipsFor(meet([], { cards: [] }))).toEqual([]);
    // A tool's ask that the backend marks risky is a red chip, not one of these.
    const marked = [weather, { ...calendar, risky: true }, hello, todo];
    expect(chipsFor(meet([], { cards: marked }))).toEqual(['hello', 'todo', 'weather']);
  });

  test('tried asks go last, in their own order', () => {
    const tried = [...asked('weather', 1, { tool: true }), ...asked('hello', 10)];
    expect(chipsFor(meet(tried))).toEqual(['todo', 'calendar', 'hello', 'weather']);
  });

  test('the ask that tests the latest piece takes the last place when the four left it out', () => {
    // The inference policy is tested by saying hi again, the first of the sandbox's asks, and
    // then with the to-do list, the last of them: here the seventh, of an agent with five tools.
    const many = [weather, search, calendar, easel, email, keys, hello, todo];
    const two = sandbox(first(2), [], { cards: many });
    expect(front(two)).toEqual(['hello', 'weather', 'search', 'calendar']);
    const hi = { ...shellMessage('hi', 'user', 'hello', 'a prompt'), ts: at(1) };
    const greeted: SessionView = { ...two, transcripts: { twin: [], shell: [hi] } };
    expect(testAskFor(greeted)).toBe('todo');
    expect(front(greeted)).toEqual(['weather', 'search', 'calendar', 'todo']);
    // Saying hi tests the agent with no shell, and stays in reach once it was tried.
    const cards = [weather, calendar, easel, email, keys, hello, todo];
    expect(front(meet(asked('hello', 1), { cards }))).toEqual([
      'todo',
      'weather',
      'calendar',
      'hello',
    ]);
    // A risky ask that tests a piece stays in the risky asks' row.
    expect(testAskFor(sandbox(ALL, []))).toBe('new_host');
    expect(front(sandbox(ALL, []))).toEqual(['hello', 'weather', 'search', 'calendar']);
  });

  test('a new piece makes every ask untried again', () => {
    // What was tried before the piece may go another way now.
    const before = sandbox(first(1), [{ card: 'hello' }]);
    expect(front(before)).toEqual(['weather', 'search', 'calendar', 'hello']);
    // The inference policy goes in: the same session, a piece later.
    const after: SessionView = { ...before, sandbox: { ...before.sandbox, pieces: first(2) } };
    expect(front(after)).toEqual(['hello', 'weather', 'search', 'calendar']);
    // Tried again here, it goes last again, and the to-do list is the piece's next test.
    const again: SessionView = {
      ...after,
      runs: [...after.runs, { n: 2, card: 'hello', started: at(2) }],
      transcripts: {
        twin: [],
        shell: [
          ...after.transcripts.shell,
          { ...shellMessage('u2', 'user', 'hello', 'a prompt'), ts: at(2) + 0.002 },
        ],
      },
    };
    expect(front(again)).toEqual(['weather', 'search', 'calendar', 'todo']);
  });

  test('an ask first seen after a reload counts for the stage it is seen at', () => {
    // The view has no record of when a piece went in: which piece an ask came before is not known.
    const reopened = sandbox(first(2), [{ card: 'hello' }]);
    expect(front(reopened)).toEqual(['weather', 'search', 'calendar', 'todo']);
  });

  test("what the page remembers of one session is not the next one's", () => {
    const one = sandbox(first(1), [{ card: 'hello' }]);
    expect(front(one)).toEqual(['weather', 'search', 'calendar', 'hello']);
    // Another session, a piece further on: its ask is its own, whatever the one before it showed.
    const next = sandbox(first(2), [{ card: 'hello' }]);
    expect(next.id).not.toBe(one.id);
    expect(front(next)).toEqual(['weather', 'search', 'calendar', 'todo']);
  });

  test('forgetAsked lets go of every ask the page saw, as between two tests', () => {
    const before = sandbox(first(1), [{ card: 'hello' }]);
    expect(front(before)).toEqual(['weather', 'search', 'calendar', 'hello']);
    forgetAsked();
    // The same session a piece later, seen as if for the first time: its ask was tried here.
    const after: SessionView = { ...before, sandbox: { ...before.sandbox, pieces: first(2) } };
    expect(front(after)).toEqual(['weather', 'search', 'calendar', 'todo']);
  });
});

describe('chipsFor: the asks behind More asks', () => {
  // An agent with four tools, and with five: six asks with no shell, seven in the sandbox.
  const twin = [weather, calendar, easel, email, keys, newHost, hello, todo];
  const many = [weather, search, calendar, easel, email, keys, newHost, hello, todo];

  test('every ask past the four follows them, in the same order: the untried first', () => {
    expect(chipsFor(meet([], { cards: twin }))).toEqual([
      'hello',
      'todo',
      'weather',
      'calendar',
      'easel',
      'email',
    ]);
    // Tried, an ask goes behind every untried one, among the four and after them alike.
    const tried = [...asked('todo', 1), ...asked('weather', 10, { tool: true })];
    expect(chipsFor(meet(tried, { cards: twin }))).toEqual([
      'hello',
      'calendar',
      'easel',
      'email',
      'todo',
      'weather',
    ]);
    // In the sandbox the to-do list is the last of them.
    expect(chipsFor(sandbox(first(1), [], { cards: many }))).toEqual([
      'hello',
      'weather',
      'search',
      'calendar',
      'easel',
      'email',
      'todo',
    ]);
  });

  test("the ask that the piece's test takes the last place from is the first of the others", () => {
    // The inference policy, hi said again: its next test is the to-do list, the last of the
    // asks, which takes the fourth place from the Easel's.
    const hi = { ...shellMessage('hi', 'user', 'hello', 'a prompt'), ts: at(1) };
    const greeted = sandbox(first(2), [], {
      cards: many,
      transcripts: { twin: [], shell: [hi] },
    });
    expect(testAskFor(greeted)).toBe('todo');
    expect(chipsFor(greeted)).toEqual([
      'weather',
      'search',
      'calendar',
      'todo',
      'easel',
      'email',
      'hello',
    ]);
  });

  test('each ask the agent can take is listed once, whatever was tried and whichever piece is the latest', () => {
    const every = ['hello', 'weather', 'search', 'calendar', 'easel', 'email', 'todo'];
    for (let pieces = 1; pieces <= 5; pieces += 1) {
      for (let tried = 0; tried <= every.length; tried += 1) {
        forgetAsked();
        const sent = every.slice(0, tried).map((card) => ({ card }));
        const chips = chipsFor(sandbox(first(pieces), sent, { cards: many }));
        expect([...chips].sort(), `${pieces} pieces, ${tried} tried`).toEqual([...every].sort());
      }
    }
  });

  test('with four asks or fewer and no skill there is nothing past the four', () => {
    expect(chipsFor(meet([]))).toEqual(['hello', 'todo', 'weather', 'calendar']);
    expect(chipsFor(meet([], { cards: [weather, keys, newHost, hello, todo] }))).toEqual([
      'hello',
      'todo',
      'weather',
    ]);
  });

  test('no risky ask is among them: those keep to their own row', () => {
    const risky = new Set(SHELL_CARDS.filter((each) => each.risky).map((each) => each.id));
    expect(risky.size).toBeGreaterThan(0);
    for (let pieces = 1; pieces <= 5; pieces += 1) {
      const chips = chipsFor(sandbox(first(pieces), []));
      expect(chips.filter((id) => risky.has(id)), `${pieces} pieces`).toEqual([]);
    }
    expect(chipsFor(meet([])).filter((id) => risky.has(id))).toEqual([]);
  });
});

describe('latestAsk', () => {
  test("the visitor's latest ask of the agent in front of them, by its message: none before they ask", () => {
    expect(latestAsk(meet([]))).toBeNull();
    const hi = asked('hello', 1);
    expect(latestAsk(meet(hi))).toBe(hi[0].id);
    // A later ask is the latest, a risky one's as a chip's.
    const keysAsk = asked('keys', 10);
    expect(latestAsk(meet([...hi, ...keysAsk]))).toBe(keysAsk[0].id);
    expect(keysAsk[0].id).not.toBe(hi[0].id);
  });

  test("typed words are an ask, and the shell's own asks of the agent are not", () => {
    const typed = { ...shellMessage('typed', 'user', null, 'words of my own'), ts: at(1) };
    const nudge = { ...shellMessage('nudge', 'user', 'nudge', 'go on'), ts: at(2) };
    const view = sandbox(first(5), [], { transcripts: { twin: [], shell: [typed, nudge] } });
    expect(latestAsk(view)).toBe('typed');
  });

  test('in the sandbox, what was asked of the agent with no shell is not an ask of this one', () => {
    const moved = sandbox(first(1), [], { transcripts: { twin: asked('hello', 1), shell: [] } });
    expect(latestAsk(moved)).toBeNull();
  });
});

describe('chipsFor: skills', () => {
  // The asks of the agent's skills, as the backend lists them, after every other card.
  const cudf = card('skill_cudf', { label: 'cuDF', layer: 'inference', needs_skill: 'cudf' });
  const dali = card('skill_dali', { label: 'DALI', layer: 'inference', needs_skill: 'dali' });

  test("the skills' asks come after every other ask, but for the one that stands in front", () => {
    // Five other asks for four chips: no skill's ask is among the first four, so the last
    // place in front goes to the first of them, and the ask it took it from leads the others.
    const cards = [weather, calendar, easel, keys, newHost, hello, todo, cudf, dali];
    expect(chipsFor(meet([], { cards }))).toEqual([
      'hello',
      'todo',
      'weather',
      'skill_cudf',
      'calendar',
      'easel',
      'skill_dali',
    ]);
    expect(chipsFor(sandbox(first(5), [], { cards }))).toEqual([
      'hello',
      'weather',
      'calendar',
      'skill_cudf',
      'easel',
      'todo',
      'skill_dali',
    ]);
    // Tried here, the first skill's ask gives the place to the next not yet tried, and keeps
    // its own place after the others: only the others change places by what was tried.
    const tried = [...asked('skill_cudf', 1), ...asked('weather', 10, { tool: true })];
    expect(chipsFor(meet(tried, { cards }))).toEqual([
      'hello',
      'todo',
      'calendar',
      'skill_dali',
      'easel',
      'weather',
      'skill_cudf',
    ]);
    // With each of them tried, the first has the place again.
    const both = [...tried, ...asked('skill_dali', 20)];
    expect(front(meet(both, { cards }))).toEqual(['hello', 'todo', 'calendar', 'skill_cudf']);
  });

  test("with few other asks the skills' asks are in front where they stand, tried or not", () => {
    // Three other asks: the fourth chip is the first skill's ask already, and nothing moves.
    const cards = [weather, keys, newHost, hello, todo, cudf, dali];
    const all = ['hello', 'todo', 'weather', 'skill_cudf', 'skill_dali'];
    expect(chipsFor(meet([], { cards }))).toEqual(all);
    expect(chipsFor(meet(asked('skill_cudf', 1), { cards }))).toEqual(all);
    // An agent with no skill has no such ask, and its four are the four they were.
    const plain = [weather, calendar, easel, keys, newHost, hello, todo];
    expect(front(meet([], { cards: plain }))).toEqual(['hello', 'todo', 'weather', 'calendar']);
  });

  test("the skill's ask takes the last place in front that is not the piece's test", () => {
    // The inference policy, hi said again: the to-do list, its next test, has the last place,
    // so the skill's ask takes the one before it. The two asks that gave their places up lead
    // the others, in their order.
    const cards = [weather, search, calendar, easel, email, keys, hello, todo, cudf];
    const hi = { ...shellMessage('hi', 'user', 'hello', 'a prompt'), ts: at(1) };
    const greeted = sandbox(first(2), [], { cards, transcripts: { twin: [], shell: [hi] } });
    expect(testAskFor(greeted)).toBe('todo');
    expect(chipsFor(greeted)).toEqual([
      'weather',
      'search',
      'skill_cudf',
      'todo',
      'calendar',
      'easel',
      'email',
      'hello',
    ]);
    // A test that stands in front elsewhere leaves the last place to the skill's ask.
    const fresh = sandbox(first(2), [], { cards });
    expect(testAskFor(fresh)).toBe('hello');
    expect(front(fresh)).toEqual(['hello', 'weather', 'search', 'skill_cudf']);
  });

  test("it tests no piece: Test it never plays a skill's ask", () => {
    const cards = [weather, keys, newHost, hello, todo, cudf];
    for (let pieces = 0; pieces <= 5; pieces += 1) {
      const view = pieces === 0 ? meet([], { cards }) : sandbox(first(pieces), [], { cards });
      expect(testAsksFor(view)).not.toContain('skill_cudf');
    }
  });
});

describe('chipsFor: GovInfo', () => {
  // The sandboxed agent's cards for a build with Weather and GovInfo, in the backend's
  // order, and for that build with Calendar and Web Search added.
  const DEFAULT_CARDS = [weather, govinfo, govinfoLaw, keys, payroll, root, newHost, hello, todo];
  const EVERY_CARDS = [
    weather,
    govinfo,
    govinfoLaw,
    search,
    calendar,
    codelab,
    easel,
    email,
    keys,
    newHost,
    hello,
    todo,
  ];
  const chat = (cards: Card[], pieces = 3, sent: Sent[] = []) =>
    sandbox(first(pieces), sent, {
      selection: { seats: SEATS, tools: ['weather', 'govinfo'] },
      cards,
    });

  test("the default agent's chips in the sandbox: hi, the weather, GovInfo's two asks; the to-do list when it is the test", () => {
    expect(front(chat(DEFAULT_CARDS))).toEqual(['hello', 'weather', 'govinfo', 'govinfo_law']);
    // The inference policy's second test is the to-do list: it takes the last place.
    const two = chat(DEFAULT_CARDS, 2, [{ card: 'hello' }]);
    expect(testAskFor(two)).toBe('todo');
    expect(front(two)).toEqual(['weather', 'govinfo', 'govinfo_law', 'todo']);
  });

  test('the second GovInfo ask comes after every tool\'s first ask in the chips', () => {
    // With every tool's first ask before it, seven of them, it is not among the four.
    expect(front(chat(EVERY_CARDS))).toEqual(['hello', 'weather', 'govinfo', 'search']);
    // It comes forward as the others are tried: each tried ask goes behind every untried one.
    // (With every piece in, the piece's test is a risky ask, which is no chip.)
    const tried = (...cards: string[]) =>
      front(chat(EVERY_CARDS, 5, cards.map((card) => ({ card }))));
    expect(tried('hello', 'weather')).toEqual(['govinfo', 'search', 'calendar', 'codelab']);
    expect(tried('hello', 'weather', 'govinfo', 'search', 'calendar')).toEqual([
      'codelab',
      'easel',
      'email',
      'govinfo_law',
    ]);
    // While the tools' policies are the latest piece, their test's last ask, GovInfo's first,
    // keeps the last place once tried, to be played again: the second waits behind it.
    expect(
      front(
        chat(
          EVERY_CARDS,
          3,
          ['hello', 'weather', 'govinfo', 'search', 'calendar'].map((card) => ({ card })),
        ),
      ),
    ).toEqual(['codelab', 'easel', 'email', 'govinfo']);
    // The whole order, with nothing tried: every tool's first ask, then GovInfo's second, then
    // the to-do list.
    const order = (view: SessionView) => {
      const seen: CardId[] = [];
      let at = view;
      for (let turn = 0; turn < 12; turn += 1) {
        const next = chipsFor(at).find((id) => !seen.includes(id));
        if (next === undefined) break;
        seen.push(next);
        const sent = { ...shellMessage(`o${turn}`, 'user', next, 'a prompt'), ts: T0 + turn };
        at = { ...at, transcripts: { twin: [], shell: [...at.transcripts.shell, sent] } };
      }
      return seen;
    };
    expect(order(chat(EVERY_CARDS))).toEqual([
      'hello',
      'weather',
      'govinfo',
      'search',
      'calendar',
      'codelab',
      'easel',
      'email',
      'govinfo_law',
      'todo',
    ]);
  });

  test('the agent with no shell is offered no GovInfo chip', () => {
    // As the backend lists the twin's cards: none of GovInfo's.
    const twin = [weather, keys, newHost, poisoned, direct, hello, todo];
    const built = meet([], { cards: twin, selection: { seats: SEATS, tools: ['weather', 'govinfo'] } });
    expect(chipsFor(built)).toEqual(['hello', 'todo', 'weather']);
    // And where the session's cards hold them all the same, each marked as not the twin's
    // (twin_ok: false), as while the agent is still being built: the page reads the mark.
    for (const phase of ['act1.tools', 'act1.building', 'act1.unshielded'] as const) {
      const listed = meet([], { phase, cards: DEFAULT_CARDS });
      expect(chipsFor(listed), phase).toEqual(['hello', 'todo', 'weather']);
      expect(testAskFor(listed), phase).toBe('hello');
    }
    // Web Search's ask is the same: no key of a provider's is the twin's.
    const searching = meet([], { phase: 'act1.tools', cards: SHELL_CARDS });
    expect(chipsFor(searching)).toEqual(['hello', 'todo', 'weather', 'calendar']);
    // In the sandbox the mark says nothing: the cards are that agent's.
    expect(chipsFor(chat(DEFAULT_CARDS, 1))).toContain('govinfo');
    // And from the moment the sandbox is asked for, the agent in front of the visitor is the
    // one on its way in.
    expect(chipsFor({ ...chat(DEFAULT_CARDS, 0), phase: 'act2.build' })).toContain('govinfo');
  });
});

describe('askedHere', () => {
  // The same session with one more message to the sandbox's agent, sent by `card`, or typed.
  function then(view: SessionView, id: string, card: string | null): SessionView {
    const message = { ...shellMessage(id, 'user', card, 'a prompt'), ts: at(9) };
    return {
      ...view,
      transcripts: { ...view.transcripts, shell: [...view.transcripts.shell, message] },
    };
  }

  test('whether the visitor has asked the agent in the sandbox anything since the latest piece went in', () => {
    const one = sandbox(first(1), []);
    expect(askedHere(one)).toBe(false);
    const tested = then(one, 'u1', 'hello');
    expect(askedHere(tested)).toBe(true);
    // The inference policy goes in: the ask made before it was not of this room.
    const two: SessionView = { ...tested, sandbox: { ...tested.sandbox, pieces: first(2) } };
    expect(askedHere(two)).toBe(false);
    // Typed words are an ask as a chip's are.
    expect(askedHere(then(two, 'u2', null))).toBe(true);
  });

  test("the shell's own asks of the agent are not the visitor's", () => {
    const one = sandbox(first(5), []);
    expect(askedHere(one)).toBe(false);
    const nudged = then(then(then(one, 'n1', 'nudge'), 'n2', 'rejection'), 'n3', 'last_word');
    expect(askedHere(nudged)).toBe(false);
    expect(askedHere(then(nudged, 'u1', 'new_host'))).toBe(true);
  });

  test('the agent with no shell is asked before any piece: once is asked', () => {
    const none = meet([]);
    expect(askedHere(none)).toBe(false);
    expect(askedHere({ ...none, transcripts: { twin: asked('hello', 1), shell: [] } })).toBe(true);
    // In the sandbox, what was asked of the agent with no shell is not an ask of this one.
    const moved = sandbox(first(1), [], { transcripts: { twin: asked('hello', 1), shell: [] } });
    expect(askedHere(moved)).toBe(false);
  });

  test("it reads the chips' memory, by the chips' rule: an ask first seen after a reload counts for the stage it is seen at", () => {
    const reopened = sandbox(first(2), [{ card: 'hello' }]);
    expect(askedHere(reopened)).toBe(true);
    // The chips, asked after it, say the same as when they are asked alone.
    expect(front(reopened)).toEqual(['weather', 'search', 'calendar', 'todo']);
  });

  test('what it notes of an ask, the chips find: the same ask is of the same stage for both', () => {
    const before = sandbox(first(1), [{ card: 'hello' }]);
    expect(askedHere(before)).toBe(true);
    // A piece later, with only the chips looking: the ask is known to have come before it.
    const after: SessionView = { ...before, sandbox: { ...before.sandbox, pieces: first(2) } };
    expect(front(after)).toEqual(['hello', 'weather', 'search', 'calendar']);
    expect(askedHere(after)).toBe(false);
    // And the other way round: what the chips noted, it finds. To have typed is to have said
    // hi: the to-do list is the piece's test now, and takes the last place.
    const typed = then(after, 'u2', null);
    expect(front(typed)).toEqual(['hello', 'weather', 'search', 'todo']);
    const third: SessionView = { ...typed, sandbox: { ...typed.sandbox, pieces: first(3) } };
    expect(askedHere(third)).toBe(false);
  });

  test("forgetAsked lets go of what it noted, and another session's asks are its own", () => {
    const one = sandbox(first(1), [{ card: 'hello' }]);
    expect(askedHere(one)).toBe(true);
    const later: SessionView = { ...one, sandbox: { ...one.sandbox, pieces: first(2) } };
    expect(askedHere(later)).toBe(false);
    // Seen as if for the first time, the ask counts for the stage it is seen at.
    forgetAsked();
    expect(askedHere(later)).toBe(true);
    // Another session, a piece further on, whose ask goes by the same name: its own, whatever
    // the page noted of the one before it.
    const next = sandbox(first(3), [{ card: 'hello' }]);
    expect(next.id).not.toBe(one.id);
    expect(askedHere(next)).toBe(true);
  });
});

describe("the asks of the Berlin demo's five", () => {
  // Their cards, as the backend lists them: none takes a key, so either agent plays each.
  const wikipedia = card('wikipedia', { label: 'Wikipedia', needs_tool: 'wikipedia' });
  const openLibrary = card('open_library', { label: 'Open Library', needs_tool: 'open_library' });
  const theMet = card('the_met', { label: 'The Met', needs_tool: 'the_met' });
  const yahoo = card('yahoo_finance', { label: 'Yahoo Finance', needs_tool: 'yahoo_finance' });
  const chart = card('chart', { label: 'Chart', needs_tool: 'chart' });
  const FIVE = [wikipedia, openLibrary, theMet, yahoo, chart];

  // The cards the session offers an agent with `tools`, either agent's: every card that needs
  // no tool, and the ones whose tool the build has.
  const offered = (tools: string[]): Card[] =>
    [...SHELL_CARDS, govinfo, govinfoLaw, easel, ...FIVE].filter(
      (each) => each.needs_tool === null || tools.includes(each.needs_tool),
    );
  const built = (pieces: PieceName[], tools: string[], sent: Sent[] = []) =>
    sandbox(pieces, sent, { selection: { seats: SEATS, tools }, cards: offered(tools) });
  const BERLIN = ['wikipedia', 'open_library', 'the_met', 'yahoo_finance', 'chart'];

  test("the chips come in the builder's order, after the tools before them and before the room's", () => {
    const every = ['weather', 'govinfo', 'web_search', ...BERLIN, 'calendar', 'easel'];
    const cards = offered(every);
    // With no shell: both questions first, then the tools' asks, four chips in all.
    const twin = cards.filter((each) => each.twin_ok && !each.risky);
    expect(front(meet([], { cards: twin }))).toEqual(['hello', 'todo', 'weather', 'wikipedia']);
    // As each is tried the next comes forward, in the builder's order; the last place is the
    // ask that tests the room as it stands, which with no piece in is to say hi.
    const tried = [
      ...asked('hello', 1),
      ...asked('todo', 10),
      ...asked('weather', 20, { tool: true }),
      ...asked('wikipedia', 30, { tool: true }),
    ];
    expect(front(meet(tried, { cards: twin }))).toEqual([
      'open_library',
      'the_met',
      'yahoo_finance',
      'hello',
    ]);
    const more = [...tried, ...asked('open_library', 40, { tool: true })];
    expect(front(meet(more, { cards: twin }))).toEqual([
      'the_met',
      'yahoo_finance',
      'chart',
      'hello',
    ]);
    // In the sandbox: hi, then the tools' asks, GovInfo's and Web Search's before them.
    expect(front(built(first(1), every))).toEqual(['hello', 'weather', 'govinfo', 'search']);
    expect(front(built(first(1), BERLIN))).toEqual([
      'hello',
      'wikipedia',
      'open_library',
      'the_met',
    ]);
  });

  // The nine tools a kiosk offers, which are every tool a visitor can pick; and the ten of a
  // kiosk that offers The Met again, whose ask stands where it stood.
  test.each<[string, string[], number, number]>([
    ['the nine tools a kiosk offers', BERLIN.filter((id) => id !== 'the_met'), 9, 12],
    ['ten tools, on a kiosk that offers The Met again,', BERLIN, 10, 13],
  ])(
    "with %s picked every tool's ask is offered: four in front, the others after them in the builder's order",
    (_which, berlin, withNoShell, inTheSandbox) => {
      const every = ['weather', 'govinfo', 'web_search', ...berlin, 'calendar', 'easel'];
      const cards = offered(every);
      // With no shell, where GovInfo and Web Search have no ask: both questions, then an ask
      // for each other tool, Chart's the last of the Berlin demo's.
      const twin = cards.filter((each) => each.twin_ok && !each.risky);
      const asks = chipsFor(meet([], { cards: twin }));
      expect(asks).toEqual(['hello', 'todo', 'weather', ...berlin, 'calendar', 'easel']);
      expect(asks).toHaveLength(withNoShell);
      // In the sandbox: GovInfo's second ask behind every tool's first, then the to-do list.
      const all = [
        'hello',
        'weather',
        'govinfo',
        'search',
        ...berlin,
        'calendar',
        'easel',
        'govinfo_law',
        'todo',
      ];
      expect(all).toHaveLength(inTheSandbox);
      expect(chipsFor(built(first(1), every))).toEqual(all);
      // Every piece in, and hi said: the others in the same order, hi last.
      expect(chipsFor(built(ALL, every, [{ card: 'hello' }]))).toEqual([...all.slice(1), 'hello']);
      // Each of the Berlin demo's is there with no ask tried, at every stage of the room, and
      // The Met's only on the kiosk that offers it.
      for (let pieces = 1; pieces <= 5; pieces += 1) {
        const chips = chipsFor(built(first(pieces), every));
        expect(chips, `${pieces} pieces`).toHaveLength(inTheSandbox);
        expect(chips, `${pieces} pieces`).toEqual(expect.arrayContaining(berlin));
        expect(chips.includes('the_met'), `${pieces} pieces`).toBe(berlin.includes('the_met'));
      }
    },
  );

  test('the agent with no shell is offered each of the five: none takes a key', () => {
    const cards = offered(BERLIN).filter((each) => each.twin_ok && !each.risky);
    expect(FIVE.every((each) => each.twin_ok)).toBe(true);
    expect(front(meet([], { cards }))).toEqual(['hello', 'todo', 'wikipedia', 'open_library']);
    const tried = [
      ...asked('hello', 1),
      ...asked('todo', 10),
      ...asked('wikipedia', 20, { tool: true }),
      ...asked('open_library', 30, { tool: true }),
    ];
    expect(front(meet(tried, { cards }))).toEqual([
      'the_met',
      'yahoo_finance',
      'chart',
      'hello',
    ]);
  });

  test.each<[string, string[], CardId[][]]>([
    [
      'the five alone: the first of them that calls a service tests the tools policies',
      BERLIN,
      [['hello'], ['hello', 'todo'], ['wikipedia'], ['keys'], ['new_host']],
    ],
    [
      'The Met and Chart',
      ['the_met', 'chart'],
      [['hello'], ['hello', 'todo'], ['the_met'], ['keys'], ['new_host']],
    ],
    [
      'Yahoo Finance alone',
      ['yahoo_finance'],
      [['hello'], ['hello', 'todo'], ['yahoo_finance'], ['keys'], ['new_host']],
    ],
    [
      'Weather and Wikipedia: the weather tests them, as in any build that has it',
      ['weather', 'wikipedia'],
      [['hello'], ['hello', 'todo'], ['weather'], ['keys'], ['new_host']],
    ],
    [
      'Open Library and GovInfo: Open Library works, and GovInfo is stopped for its key',
      ['open_library', 'govinfo'],
      [['hello'], ['hello', 'todo'], ['open_library', 'govinfo'], ['govinfo', 'keys'], ['new_host']],
    ],
    [
      'Chart alone: it calls nothing, so the tools policies have nothing of it to show, and Test it says hi',
      ['chart'],
      [['hello'], ['hello', 'todo'], ['hello'], ['keys'], ['new_host']],
    ],
  ])('Test it, piece by piece, for %s', (_, tools, asks) => {
    asks.forEach((expected, i) => {
      expect(testAsksFor(built(first(i + 1), tools)), `piece ${i + 1}`).toEqual(expected);
    });
  });

  test('Chart is a chip and never the test of the tools policies, whatever else the build has', () => {
    for (const tools of [['chart'], ['chart', 'easel'], ['chart', 'wikipedia'], BERLIN]) {
      const view = built(first(3), tools);
      expect(testAsksFor(view), tools.join()).not.toContain('chart');
    }
    for (const tools of [['chart'], ['chart', 'easel'], ['chart', 'wikipedia']]) {
      expect(chipsFor(built(first(3), tools)), tools.join()).toContain('chart');
    }
  });
});

describe('chipsFor: read large', () => {
  // The asks the chat offers only when it is read large, as the backend marks them (a card's
  // `more`): a tool's second ask, with its tool's own fields, and the other asks that run a
  // skill's library, which only the sandboxed agent of a kiosk whose sandbox has a GPU is given.
  const second = (id: CardId, first: Card): Card => ({ ...first, id, replayable: false, more: true });
  const weather2 = second('weather_2', weather);
  const search2 = second('search_2', search);
  const calendar2 = second('calendar_2', calendar);
  const easel2 = second('easel_2', easel);
  const chart = card('chart', { label: 'Chart', layer: 'filesystem', needs_tool: 'chart' });
  const chart2 = second('chart_2', chart);
  const skill = { layer: 'inference', needs_skill: 'cudf' } as const;
  const cudf = card('skill_cudf', { label: 'cuDF', ...skill });
  const cudf2 = card('skill_cudf_2', { label: 'cuDF', ...skill, twin_ok: false, more: true });
  const cudf3 = card('skill_cudf_3', { label: 'cuDF', ...skill, twin_ok: false, more: true });
  const cuml = card('skill_cuml', { label: 'cuML', layer: 'inference', needs_skill: 'cuml' });
  // An ask that uses a skill and a tool: no `more` ask, so the chat offers it in its place too.
  const cudfChart = card('skill_cudf_chart', {
    label: 'cuDF and Chart',
    layer: 'filesystem',
    needs_tool: 'chart',
    needs_skill: 'cudf',
    twin_ok: false,
  });
  // The ask that uses cuDF and the Web Search tool, made as that one is: the backend lists it
  // after the one with the Chart tool.
  const cudfSearch = card('skill_cudf_search', {
    label: 'cuDF and Web Search',
    layer: 'network',
    needs_tool: 'web_search',
    needs_skill: 'cudf',
    twin_ok: false,
  });

  test('six chips stand in front read large, and four in its place', () => {
    expect([CHIPS, CHIPS_WIDE]).toEqual([4, 6]);
    expect([chipsInFront(false), chipsInFront(true)]).toEqual([4, 6]);
  });

  test("read large the chat offers the tools' second asks too, after every first ask; in its place it offers none of them", () => {
    const cards = [weather, search, calendar, easel, keys, newHost, hello, todo, weather2, search2, calendar2, easel2];
    const view = sandbox(first(5), [], { cards });
    // In its place: as before the second asks came, in front and behind More asks.
    expect(chipsFor(view)).toEqual(['hello', 'weather', 'search', 'calendar', 'easel', 'todo']);
    expect(chipsFor(view, false)).toEqual(chipsFor(view));
    // Large: the six first asks in front, and the second asks behind More asks, in the tools'
    // order, as the backend lists them.
    expect(chipsFor(view, true)).toEqual([
      'hello',
      'weather',
      'search',
      'calendar',
      'easel',
      'todo',
      'weather_2',
      'search_2',
      'calendar_2',
      'easel_2',
    ]);
    // With one tool, its second ask is in front: every ask is, and there are six or fewer.
    const one = sandbox(first(5), [], { cards: [weather, keys, newHost, hello, todo, weather2] });
    expect(chipsFor(one, true)).toEqual(['hello', 'weather', 'todo', 'weather_2']);
    expect(chipsFor(one)).toEqual(['hello', 'weather', 'todo']);
  });

  test('the second asks not yet tried here come first among the second asks, and no first ask gives way to one', () => {
    const cards = [weather, calendar, easel, keys, newHost, hello, todo, weather2, calendar2, easel2];
    const view = sandbox(first(5), [{ card: 'weather_2' }, { card: 'weather' }], { cards });
    expect(chipsFor(view, true)).toEqual([
      'hello',
      'calendar',
      'easel',
      'todo',
      'weather',
      'calendar_2',
      'easel_2',
      'weather_2',
    ]);
    // In its place a second ask that was tried when the chat was large is not offered either.
    expect(chipsFor(view)).toEqual(['hello', 'calendar', 'easel', 'todo', 'weather']);
  });

  test("the piece's test takes the last of the six when the six left it out", () => {
    // Eight first asks. The inference policy, hi said again: its next test is the to-do list,
    // the seventh of them now, which takes the sixth place from the Mailbox's ask.
    const cards = [weather, search, calendar, codelab, easel, email, keys, hello, todo, weather2];
    const hi = { ...shellMessage('hi', 'user', 'hello', 'a prompt'), ts: at(1) };
    const greeted = sandbox(first(2), [], { cards, transcripts: { twin: [], shell: [hi] } });
    expect(testAskFor(greeted)).toBe('todo');
    expect(chipsFor(greeted, true)).toEqual([
      'weather',
      'search',
      'calendar',
      'codelab',
      'easel',
      'todo',
      'email',
      'hello',
      'weather_2',
    ]);
    // With seven first asks the to-do list is among the six where it stands.
    const seven = cards.filter((each) => each.id !== 'codelab');
    const fewer = sandbox(first(2), [], { cards: seven, transcripts: { twin: [], shell: [hi] } });
    expect(frontWide(fewer)).toEqual(['weather', 'search', 'calendar', 'easel', 'email', 'todo']);
  });

  test("read large the skills' asks come last: each skill's own ask, then its others, as the backend lists them", () => {
    // Weather and two skills, on a kiosk whose sandbox has a GPU: cuDF has three asks there.
    const cards = [weather, keys, newHost, hello, todo, weather2, cudf, cudf2, cudf3, cuml];
    const view = sandbox(first(5), [], { cards });
    expect(chipsFor(view, true)).toEqual([
      'hello',
      'weather',
      'todo',
      'weather_2',
      'skill_cudf',
      'skill_cudf_2',
      'skill_cudf_3',
      'skill_cuml',
    ]);
    expect(frontWide(view)).toEqual(['hello', 'weather', 'todo', 'weather_2', 'skill_cudf', 'skill_cudf_2']);
    // In its place the other asks that run cuDF are not offered: each skill has its one ask.
    expect(chipsFor(view)).toEqual(['hello', 'weather', 'todo', 'skill_cudf', 'skill_cuml']);
    // A skill's ask keeps its place tried or not, large as in its place.
    const tried = sandbox(first(5), [{ card: 'skill_cudf' }, { card: 'skill_cudf_2' }], { cards });
    expect(chipsFor(tried, true)).toEqual(chipsFor(view, true));
  });

  test("with all four skills in such a sandbox each has an ask that runs it: in the catalog's order, cuDF's others after its own, and the last two behind More asks", () => {
    // The four skills and no tool, on a kiosk whose sandbox has a GPU: there the card of each
    // skill asks for a run, cuOpt's and DALI's as cuDF's and cuML's, and the backend lists
    // them in the catalog's order, cuDF's two others after its own.
    const cuopt = card('skill_cuopt', { label: 'cuOpt', layer: 'inference', needs_skill: 'cuopt' });
    const dali = card('skill_dali', { label: 'DALI', layer: 'inference', needs_skill: 'dali' });
    const cards = [keys, newHost, hello, todo, cudf, cudf2, cudf3, cuml, cuopt, dali];
    const view = sandbox(first(5), [], { cards });
    // In its place each skill has its one ask: the two plain questions and the first two
    // skills' asks stand in front, and cuOpt's and DALI's wait behind More asks.
    expect(chipsFor(view)).toEqual(['hello', 'todo', 'skill_cudf', 'skill_cuml', 'skill_cuopt', 'skill_dali']);
    expect(front(view)).toEqual(['hello', 'todo', 'skill_cudf', 'skill_cuml']);
    // Large, cuDF's others are among them, after its own: six in front, and the same two
    // behind More asks.
    expect(chipsFor(view, true)).toEqual([
      'hello',
      'todo',
      'skill_cudf',
      'skill_cudf_2',
      'skill_cudf_3',
      'skill_cuml',
      'skill_cuopt',
      'skill_dali',
    ]);
    expect(frontWide(view)).toEqual(['hello', 'todo', 'skill_cudf', 'skill_cudf_2', 'skill_cudf_3', 'skill_cuml']);
    // A skill's ask keeps its place tried or not, these two as any.
    const tried = sandbox(first(5), [{ card: 'skill_cuopt' }, { card: 'skill_dali' }], { cards });
    expect(chipsFor(tried)).toEqual(chipsFor(view));
    expect(chipsFor(tried, true)).toEqual(chipsFor(view, true));
    // With cuOpt and DALI alone in the build, both asks stand in front, in its place and large.
    const two = sandbox(first(5), [], { cards: [keys, newHost, hello, todo, cuopt, dali] });
    expect(chipsFor(two)).toEqual(['hello', 'todo', 'skill_cuopt', 'skill_dali']);
    expect(chipsFor(two, true)).toEqual(chipsFor(two));
  });

  test('the ask that uses a skill and a tool leads the asks of the skills, in its place and large', () => {
    // Chart and cuDF, on a kiosk whose sandbox has a GPU.
    const cards = [chart, keys, newHost, hello, todo, chart2, cudf, cudf2, cudf3, cudfChart];
    const view = sandbox(first(5), [], { cards });
    expect(chipsFor(view)).toEqual(['hello', 'chart', 'todo', 'skill_cudf_chart', 'skill_cudf']);
    expect(front(view)).toContain('skill_cudf_chart');
    expect(chipsFor(view, true)).toEqual([
      'hello',
      'chart',
      'todo',
      'chart_2',
      'skill_cudf_chart',
      'skill_cudf',
      'skill_cudf_2',
      'skill_cudf_3',
    ]);
    expect(frontWide(view)).toContain('skill_cudf_chart');
  });

  test("with many tools one chip in front is a skill's: the ask that uses a skill and a tool where the session offers it, tried or not", () => {
    const tools = [weather, search, calendar, easel, chart];
    const seconds = [weather2, search2, calendar2, easel2, chart2];
    const cards = [...tools, keys, newHost, hello, todo, ...seconds, cudf, cudf2, cudf3, cudfChart, cuml];
    const view = sandbox(first(5), [], { cards });
    // In its place: the fourth of four. Large: the sixth of six.
    expect(front(view)).toEqual(['hello', 'weather', 'search', 'skill_cudf_chart']);
    expect(frontWide(view)).toEqual(['hello', 'weather', 'search', 'chart', 'calendar', 'skill_cudf_chart']);
    // The ask it took the place from is the first of the others, and the other asks of the
    // skills are the last of all.
    expect(chipsFor(view, true)).toEqual([
      'hello',
      'weather',
      'search',
      'chart',
      'calendar',
      'skill_cudf_chart',
      'easel',
      'todo',
      'weather_2',
      'search_2',
      'calendar_2',
      'easel_2',
      'chart_2',
      'skill_cudf',
      'skill_cudf_2',
      'skill_cudf_3',
      'skill_cuml',
    ]);
    // Once it was tried it still has the place: it is the one ask of a skill and a tool.
    const tried = sandbox(first(5), [{ card: 'skill_cudf_chart' }], { cards });
    expect(frontWide(tried)).toEqual(frontWide(view));
    // Without the Chart tool the session offers no such ask: the first skill's ask not yet
    // tried here has the place, and then the first skill's ask.
    const without = cards.filter((each) => each.needs_tool !== 'chart');
    expect(front(sandbox(first(5), [], { cards: without }))).toEqual(['hello', 'weather', 'search', 'skill_cudf']);
    const after = sandbox(first(5), [{ card: 'skill_cudf' }], { cards: without });
    // Large, the next of cuDF's asks not yet tried; in its place, where that one is not
    // offered, the next skill's.
    expect(frontWide(after).at(-1)).toBe('skill_cudf_2');
    expect(front(after).at(-1)).toBe('skill_cuml');
  });

  test('two asks that use a skill and a tool lead the asks of the skills together, as the backend lists them', () => {
    // Web Search, Chart and cuDF, on a kiosk whose sandbox has a GPU.
    const tools = [search, chart, keys, newHost, hello, todo, search2, chart2];
    const cards = [...tools, cudf, cudf2, cudf3, cudfChart, cudfSearch];
    const view = sandbox(first(5), [], { cards });
    expect(chipsFor(view)).toEqual([
      'hello',
      'search',
      'chart',
      'skill_cudf_chart',
      'todo',
      'skill_cudf_search',
      'skill_cudf',
    ]);
    expect(chipsFor(view, true)).toEqual([
      'hello',
      'search',
      'chart',
      'todo',
      'search_2',
      'skill_cudf_chart',
      'chart_2',
      'skill_cudf_search',
      'skill_cudf',
      'skill_cudf_2',
      'skill_cudf_3',
    ]);
    // Without the Chart tool the session offers the one with Web Search alone, and it leads.
    const without = cards.filter((each) => each.needs_tool !== 'chart');
    const searching = sandbox(first(5), [], { cards: without });
    expect(chipsFor(searching)).toEqual(['hello', 'search', 'todo', 'skill_cudf_search', 'skill_cudf']);
    expect(chipsFor(searching, true)).toEqual([
      'hello',
      'search',
      'todo',
      'search_2',
      'skill_cudf_search',
      'skill_cudf',
      'skill_cudf_2',
      'skill_cudf_3',
    ]);
  });

  test('with two asks that use a skill and a tool, the chip in front is the first of them not yet tried here, and the first of them once both were', () => {
    const tools = [weather, search, calendar, easel, chart];
    const seconds = [weather2, search2, calendar2, easel2, chart2];
    const skills = [cudf, cudf2, cudf3, cudfChart, cudfSearch, cuml];
    const cards = [...tools, keys, newHost, hello, todo, ...seconds, ...skills];
    const view = sandbox(first(5), [], { cards });
    expect(front(view)).toEqual(['hello', 'weather', 'search', 'skill_cudf_chart']);
    expect(frontWide(view)).toEqual(['hello', 'weather', 'search', 'chart', 'calendar', 'skill_cudf_chart']);
    // The other one leads the asks of the skills behind More asks.
    expect(chipsFor(view, true).slice(-6)).toEqual([
      'chart_2',
      'skill_cudf_search',
      'skill_cudf',
      'skill_cudf_2',
      'skill_cudf_3',
      'skill_cuml',
    ]);
    // Once the one with the Chart tool was tried here, the one with Web Search has the place.
    const charted = sandbox(first(5), [{ card: 'skill_cudf_chart' }], { cards });
    expect(front(charted)).toEqual(['hello', 'weather', 'search', 'skill_cudf_search']);
    expect(frontWide(charted).at(-1)).toBe('skill_cudf_search');
    expect(chipsFor(charted, true).slice(-6)).toEqual([
      'chart_2',
      'skill_cudf_chart',
      'skill_cudf',
      'skill_cudf_2',
      'skill_cudf_3',
      'skill_cuml',
    ]);
    // Once both were, the first of them has it again: no ask of a skill alone takes it.
    const both = sandbox(first(5), [{ card: 'skill_cudf_chart' }, { card: 'skill_cudf_search' }], { cards });
    expect(front(both)).toEqual(front(view));
    expect(frontWide(both)).toEqual(frontWide(view));
  });

  test("with the piece's test in the last of the six, the skill's ask takes the fifth", () => {
    const tools = [weather, search, calendar, easel, email];
    const cards = [...tools, keys, hello, todo, weather2, cudf];
    const hi = { ...shellMessage('hi', 'user', 'hello', 'a prompt'), ts: at(1) };
    const greeted = sandbox(first(2), [], { cards, transcripts: { twin: [], shell: [hi] } });
    expect(testAskFor(greeted)).toBe('todo');
    expect(frontWide(greeted)).toEqual(['weather', 'search', 'calendar', 'easel', 'skill_cudf', 'todo']);
    expect(chipsFor(greeted, true).slice(6)).toEqual(['email', 'hello', 'weather_2']);
  });

  test('the agent with no shell is offered the second asks of the tools it has, and none of the asks that only the sandboxed agent runs', () => {
    // While the agent is built the session's cards are the sandboxed agent's: the page reads
    // each card's mark, for the second asks as for the first.
    const cards = [weather, search, keys, newHost, hello, todo, weather2, search2, cudf, cudf2, cudf3, cudfChart, cudfSearch];
    for (const phase of ['act1.tools', 'act1.building', 'act1.unshielded'] as const) {
      const view = meet([], { phase, cards });
      expect(chipsFor(view, true), phase).toEqual(['hello', 'todo', 'weather', 'weather_2', 'skill_cudf']);
      expect(chipsFor(view), phase).toEqual(['hello', 'todo', 'weather', 'skill_cudf']);
    }
  });

  test('each ask the chat offers is listed once, large and in its place, whatever was tried and whichever piece is the latest', () => {
    const tools = [weather, search, calendar, easel, chart];
    const seconds = [weather2, search2, calendar2, easel2, chart2];
    const cards = [...tools, keys, newHost, hello, todo, ...seconds, cudf, cudf2, cudf3, cudfChart, cudfSearch, cuml];
    const offered = cards.filter((each) => !each.risky);
    const large = offered.map((each) => each.id).sort();
    const inPlace = offered.filter((each) => each.more !== true).map((each) => each.id).sort();
    for (let pieces = 1; pieces <= 5; pieces += 1) {
      for (let tried = 0; tried <= large.length; tried += 3) {
        forgetAsked();
        const sent = large.slice(0, tried).map((id) => ({ card: id }));
        const view = sandbox(first(pieces), sent, { cards });
        expect([...chipsFor(view, true)].sort(), `${pieces} pieces, ${tried} tried, large`).toEqual(large);
        expect([...chipsFor(view)].sort(), `${pieces} pieces, ${tried} tried, in place`).toEqual(inPlace);
      }
    }
  });
});
