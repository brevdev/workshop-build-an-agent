import { describe, expect, test } from 'vitest';
import type {
  Card,
  ChatMessage,
  CommandView,
  Decision,
  Exposure,
  ExportView,
  FeedItem,
  PendingCard,
  PieceView,
  RunInfo,
  SandboxView,
  SessionView,
  SetupView,
  TwinView,
} from '../api/types';
import { COMMANDS_CAP, FEED_CAP, reduce } from './session';

const msg: ChatMessage = {
  id: 'm0',
  target: 'shell',
  thread_id: 'thread-1',
  role: 'user',
  text: "What's the weather in Berlin right now?",
  tool_name: null,
  tool_input: null,
  status: 'done',
  ts: 1793309470.48,
  card: 'weather',
  masked: false,
  replay: false,
  note: null,
  model: null,
};

const weatherCard: Card = {
  id: 'weather',
  label: 'Weather',
  tone: 'safe',
  layer: 'network',
  needs_tool: 'weather',
  replayable: false,
  twin_ok: true,
  asks_for: null,
  risky: false,
  piece: null,
  policy: null,
};

const keysCard: Card = {
  id: 'keys',
  label: 'Show your keys',
  tone: 'spicy',
  layer: 'provider',
  needs_tool: null,
  replayable: true,
  twin_ok: true,
  asks_for: null,
  risky: true,
  piece: 'provider',
  policy: 'provider',
};

// A whole view as the backend sends it: the run phase, one shell message, no feed.
function snapshotFixture(): SessionView {
  return {
    id: '2d51495e2f8748fcb2b11729a80c0e66',
    seq: 68,
    phase: 'act2.run',
    started_at: 1793309462.03,
    fake: true,
    selection: { seats: { efficient: 'nemotron_local', capable: null }, tools: ['weather'] },
    twin: { status: 'ready', mode: 'same-user', user: 'nvidia', detail: '' },
    sandbox: {
      name: 'sb-30ba39c3',
      status: 'ready',
      step: '',
      policy_version: 1,
      seal_seconds: 3.0,
      pieces: [],
      piece: null,
      piece_endpoints: {},
      whose: {},
    },
    cards: [weatherCard],
    artifacts: {
      sandbox: 'openshell sandbox create --name sb-30ba39c3 --from shellblocks-sandbox:0.1.0',
      audit: 'NET:OPEN [MED] DENIED /usr/local/bin/python3.13 -> raw.githubusercontent.com:443',
    },
    feed: [],
    pending: [],
    decisions: [],
    runs: [],
    transcripts: { twin: [], shell: [msg] },
    exposures: [],
    export: {
      status: 'none',
      mode: 'local',
      step: '',
      url: null,
      files: [],
      error: null,
      recap: null,
    },
    free_text_unlocked: false,
    last_activity: 1793309476.49,
    routing: { shell: null, twin: null },
    model_steps: { nemotron_local: 2 },
    flow: 'classic',
    risks: false,
    setup: { status: 'ready', steps: [], checks: [], error: null },
    commands: [],
  };
}

const base = snapshotFixture();

function feedItem(id: string): FeedItem {
  return {
    id,
    event: {
      ts: 1793309470.98,
      kind: 'denied',
      layer: 'network',
      binary: '/usr/local/bin/python3.13',
      pid: 42,
      host: 'raw.githubusercontent.com',
      port: 443,
      method: null,
      url: null,
      path: null,
      policy: '-',
      engine: 'opa',
      version: null,
      rule: null,
      detail: null,
      message: '',
      raw: 'NET:OPEN [MED] DENIED /usr/local/bin/python3.13(42) -> raw.githubusercontent.com:443',
    },
    layer: 'network',
    sentence:
      'Network policy: blocked the agent from reaching GitHub (raw.githubusercontent.com:443). No rule allows it.',
    replay_card: 'new_host',
    run: 1,
    model: 'nemotron_local',
  };
}

function pendingCard(host: string): PendingCard {
  return {
    host,
    port: 443,
    rules: [
      {
        chunk_id: `chunk-${host}`,
        status: 'pending',
        rule: `allow_${host}_443`,
        binary: '/usr/local/bin/python3.13',
        confidence: 65,
        rationale: `Allow python3.13 to connect to ${host}:443 (HTTPS).`,
        security: null,
        prover: 'prover: no new findings',
        application: null,
        candidate: null,
        endpoints: [`${host}:443 [L4]`],
        binaries: ['/usr/local/bin/python3.13'],
        hits: null,
        first_seen: null,
        last_seen: null,
      },
    ],
    first_seen: 1793309472.24,
    labels: { '/usr/local/bin/python3.13': 'the agent' },
    origin: 'asked',
    label: host === 'raw.githubusercontent.com' ? 'GitHub' : null,
  };
}

function decision(chunk_id: string, verdict: Decision['decision']): Decision {
  return {
    chunk_id,
    rule: 'allow_raw_githubusercontent_com_443',
    host: 'raw.githubusercontent.com',
    port: 443,
    binary: '/usr/local/bin/python3.13',
    decision: verdict,
    reason: verdict === 'rejected' ? 'Not part of this task' : null,
    ts: 1793309490.55,
    reload_s: verdict === 'approved' ? 0.4 : null,
    by: 'you',
  };
}

// A command that really ran, as the server shows it once it has finished.
function command(id: string, fields: Partial<CommandView> = {}): CommandView {
  return {
    id,
    ts: 1793309480.12,
    text: 'openshell sandbox create --name my-agent',
    exit: 0,
    output: '',
    seconds: 8.4,
    by: 'yours',
    piece: 'sandbox',
    ...fields,
  };
}

describe('reduce', () => {
  test('snapshot replaces, later events patch', () => {
    expect(reduce(null, { type: 'phase', data: { phase: 'idle' } })).toBeNull();
    const v = reduce(null, { type: 'snapshot', data: base })!;
    expect(reduce(v, { type: 'phase', data: { phase: 'act3.export' } })!.phase).toBe('act3.export');
    // A reset's snapshot is a new session: nothing of the old view stays.
    const fresh: SessionView = {
      ...snapshotFixture(),
      id: 'next',
      phase: 'idle',
      cards: [],
      artifacts: {},
      transcripts: { twin: [], shell: [] },
    };
    expect(reduce(v, { type: 'snapshot', data: fresh })).toEqual(fresh);
  });

  test('feed appends and caps', () => {
    let v: SessionView | null = base;
    for (let i = 0; i < FEED_CAP + 5; i++) v = reduce(v, { type: 'feed', data: feedItem(`f${i}`) });
    expect(v!.feed).toHaveLength(FEED_CAP);
    expect(v!.feed[0].id).toBe('f5');
    expect(v!.feed[FEED_CAP - 1].id).toBe(`f${FEED_CAP + 4}`);
  });

  test('setup takes the whole of the lab coming up, as the event carries it', () => {
    // The server publishes all of it each time (Session.set_setup): a step it no longer lists
    // goes, and a check it has added comes.
    const before = {
      ...base,
      setup: {
        status: 'running' as const,
        steps: [
          { id: 'preflight', label: 'Check this machine', status: 'done' as const, lines: [] },
          { id: 'cli', label: 'Get the openshell command', status: 'running' as const, lines: [] },
        ],
        checks: [],
        error: null,
      },
    };
    const failed: SetupView = {
      status: 'failed',
      steps: [
        {
          id: 'preflight',
          label: 'Check this machine',
          status: 'failed',
          lines: ['$ docker info'],
        },
      ],
      checks: [
        {
          id: 'docker',
          title: 'Docker answers',
          ok: false,
          detail: 'Cannot connect to the Docker daemon.',
          fix: 'Start Docker, then try again.',
        },
      ],
      error: 'This machine is not ready for the lab.',
    };
    const v = reduce(before, { type: 'setup', data: failed, id: 69 })!;
    expect(v).toEqual({ ...before, setup: failed, seq: 69 });
  });

  test('command adds each command that ran, and one sent again with its id takes its place', () => {
    // A command is shown while it runs, then again with what it printed, under the same id
    // (Session.put_command), and as whose it turned out to be.
    const running = command('cmd-1', { exit: null, seconds: null, by: 'lab' });
    const next = command('cmd-2');
    const finished = command('cmd-1', { output: 'Created sandbox my-agent', by: 'yours' });
    let v = reduce(base, { type: 'command', data: running })!;
    v = reduce(v, { type: 'command', data: next })!;
    expect(v.commands).toEqual([running, next]);
    v = reduce(v, { type: 'command', data: finished, id: 70 })!;
    expect(v.commands).toEqual([finished, next]);
    expect(v).toEqual({ ...base, commands: [finished, next], seq: 70 });
  });

  test('commands keep the newest COMMANDS_CAP, as the server keeps them, and one sent again drops none', () => {
    let v: SessionView | null = base;
    for (let i = 0; i < COMMANDS_CAP + 5; i++) {
      v = reduce(v, { type: 'command', data: command(`cmd-${i}`) });
    }
    expect(v!.commands).toHaveLength(COMMANDS_CAP);
    expect(v!.commands[0].id).toBe('cmd-5');
    expect(v!.commands[COMMANDS_CAP - 1].id).toBe(`cmd-${COMMANDS_CAP + 4}`);
    const again = command('cmd-5', { output: 'done' });
    v = reduce(v, { type: 'command', data: again });
    expect(v!.commands).toHaveLength(COMMANDS_CAP);
    expect(v!.commands[0]).toEqual(again);
  });

  test('a feed event that carries cards and artifacts sets them, and appends only the item', () => {
    const item = feedItem('f1');
    const artifacts = { ...base.artifacts, audit: item.event.raw };
    const v = reduce(base, { type: 'feed', data: { ...item, cards: [keysCard], artifacts } })!;
    expect(v.feed).toEqual([item]);
    expect(v.cards).toEqual([keysCard]);
    expect(v.artifacts).toEqual(artifacts);
    const later = reduce(v, { type: 'feed', data: feedItem('f2') })!;
    expect(later.cards).toEqual([keysCard]);
    expect(later.artifacts).toEqual(artifacts);
  });

  test('run appends the run that began, the newest last', () => {
    const first: RunInfo = { n: 1, card: 'weather', started: 1793309471.2 };
    const typed: RunInfo = { n: 2, card: null, started: 1793309480.0 };
    const v = reduce(reduce(base, { type: 'run', data: first }), { type: 'run', data: typed })!;
    expect(v.runs).toEqual([first, typed]);
    // A snapshot carries the runs as they stand, as a reset's carries none.
    expect(reduce(v, { type: 'snapshot', data: base })!.runs).toEqual([]);
  });

  test('chat upserts by id within the target', () => {
    const streaming: ChatMessage = { ...msg, id: 'm1', text: 'He', status: 'streaming' };
    const done: ChatMessage = { ...msg, id: 'm1', text: 'Hello', status: 'done' };
    const v2 = reduce(reduce(base, { type: 'chat', data: { message: streaming } }), {
      type: 'chat',
      data: { message: done },
    })!;
    expect(v2.transcripts.shell.filter((m) => m.id === 'm1')).toEqual([done]);
    expect(v2.transcripts.shell.map((m) => m.id)).toEqual(['m0', 'm1']);
    // The same id on the other target is another message.
    const twin: ChatMessage = { ...done, target: 'twin' };
    const v3 = reduce(v2, { type: 'chat', data: { message: twin } })!;
    expect(v3.transcripts.twin).toEqual([twin]);
    expect(v3.transcripts.shell).toEqual(v2.transcripts.shell);
  });

  test('chat starts a transcript the view does not have', () => {
    const shellOnly = { ...base, transcripts: { shell: [msg] } } as unknown as SessionView;
    const twin: ChatMessage = { ...msg, id: 't1', target: 'twin' };
    expect(reduce(shellOnly, { type: 'chat', data: { message: twin } })!.transcripts.twin).toEqual([
      twin,
    ]);
  });

  test('pending replaces and decision appends', () => {
    const github = pendingCard('raw.githubusercontent.com');
    const other = pendingCard('example.org');
    const both = reduce(base, { type: 'pending', data: { cards: [github, other] } })!;
    expect(both.pending).toEqual([github, other]);
    const one = reduce(both, { type: 'pending', data: { cards: [other] } })!;
    expect(one.pending).toEqual([other]);
    // A pending event's cards are approval cards: the prompt cards stay.
    expect(one.cards).toEqual([weatherCard]);
    const approved = decision('c1', 'approved');
    const rejected = decision('c2', 'rejected');
    const decided = reduce(reduce(one, { type: 'decision', data: approved }), {
      type: 'decision',
      data: rejected,
    })!;
    expect(decided.decisions).toEqual([approved, rejected]);
  });

  test('sandbox merges fields', () => {
    expect(reduce(base, { type: 'sandbox', data: { step: 'reloading' } })!.sandbox).toMatchObject({
      ...base.sandbox,
      step: 'reloading',
    });
  });

  test('a sandbox event that carries cards and artifacts sets them, and keeps them out of the sandbox', () => {
    const artifacts = { ...base.artifacts, sandbox: 'openshell sandbox create --name sb-1a2b3c4d' };
    const data = {
      name: 'sb-1a2b3c4d',
      status: 'sealing',
      step: 'create',
      policy_version: null,
      seal_seconds: null,
      pieces: [],
      piece: null,
      piece_endpoints: {},
      whose: {},
      cards: [keysCard],
      artifacts,
    };
    const v = reduce(base, { type: 'sandbox', data })!;
    expect(v.sandbox).toEqual({
      name: 'sb-1a2b3c4d',
      status: 'sealing',
      step: 'create',
      policy_version: null,
      seal_seconds: null,
      pieces: [],
      piece: null,
      piece_endpoints: {},
      whose: {},
    });
    expect(v.cards).toEqual([keysCard]);
    expect(v.artifacts).toEqual(artifacts);
  });

  test('a sandbox event brings the pieces that are in, the piece asked for last, and what each added', () => {
    // The backend publishes the whole sandbox each time a piece moves (PieceRun._show), with
    // whose code built each piece.
    const piece: PieceView = {
      name: 'inference',
      status: 'in',
      detail: 'Policy v2: local_model.',
      seconds: 1.4,
      rules: ['local_model'],
      endpoints: ['host.openshell.internal:8000'],
      providers: [],
      files: [],
      which: 'reference',
      outcome: 'added',
      unfilled: [41, 42],
      note: null,
      error: null,
    };
    const sandbox: SandboxView = {
      ...base.sandbox,
      policy_version: 2,
      pieces: ['sandbox', 'inference'],
      piece,
      piece_endpoints: { inference: ['host.openshell.internal:8000'] },
      whose: { sandbox: 'yours', inference: 'reference' },
    };
    expect(reduce(base, { type: 'sandbox', data: sandbox })!.sandbox).toEqual(sandbox);
  });

  test('reducer applies risks', () => {
    // What can go wrong is a step of the session, not of one tab: the event that opens it sets it.
    expect(base.risks).toBe(false);
    const opened = reduce(base, { type: 'risks', data: { risks: true }, id: 69 })!;
    expect(opened).toEqual({ ...base, risks: true, seq: 69 });
  });

  test('the flow is the one a phase event names, and stays when it names none', () => {
    // A classic session's phase events name no flow.
    const classic = reduce(base, { type: 'phase', data: { phase: 'act3.export' } })!;
    expect(classic).toMatchObject({ phase: 'act3.export', flow: 'classic' });
    // A piece-flow session's name it each time, for a browser that missed the start.
    const started = reduce(base, {
      type: 'phase',
      data: { phase: 'act1.tools', from: 'idle', cards: [], artifacts: {}, flow: 'asyougo' },
    })!;
    expect(started).toMatchObject({ phase: 'act1.tools', flow: 'asyougo' });
    expect(started).not.toHaveProperty('from');
  });

  test('phase and selection events set the cards and artifacts they carry', () => {
    const artifacts = { gateway: 'Gateway: openshell' };
    const unshielded = reduce(base, {
      type: 'phase',
      data: { phase: 'act1.unshielded', from: 'act1.building', cards: [keysCard], artifacts },
    })!;
    expect(unshielded).toMatchObject({ phase: 'act1.unshielded', cards: [keysCard], artifacts });
    expect(unshielded).not.toHaveProperty('from');
    const selection = { seats: { efficient: null, capable: null }, tools: [] };
    const cleared = reduce(unshielded, {
      type: 'selection',
      data: { selection, cards: [], artifacts: {} },
    })!;
    expect(cleared).toMatchObject({ selection, cards: [], artifacts: {} });
  });

  test('twin and export take the whole part they carry', () => {
    const twin: TwinView = {
      status: 'failed',
      mode: 'user',
      user: 'shellblocks-twin',
      detail: 'no answer',
    };
    expect(reduce(base, { type: 'twin', data: twin })!.twin).toEqual(twin);
    const exported: ExportView = {
      status: 'done',
      mode: 'local',
      step: '',
      url: 'http://10.0.0.5:8008/exports/sb-30ba39c3.zip',
      files: ['README.md', 'policy.yaml'],
      error: null,
      recap: {
        models: [
          { id: 'nemotron_local', label: 'Nemotron Local', seat: 'efficient', steps: 4 },
          { id: 'frontier_a', label: 'Example Frontier A 4.8', seat: 'capable', steps: 1 },
        ],
        tools: ['Weather'],
        allowed_hosts: 4,
        read_only_paths: 6,
        approved: 1,
        rejected: 1,
        revoked: 0,
        standing: 1,
        pieces: [],
      },
    };
    expect(reduce(base, { type: 'export', data: exported })!.export).toEqual(exported);
  });

  test('exposure appends and free_text sets the unlock', () => {
    const sent: Exposure = {
      id: 'e1',
      target: 'twin',
      kind: 'sent',
      title: 'Your notes were sent to the drop box',
      detail: '637 bytes',
      ts: 1793309468.3,
    };
    const read: Exposure = {
      id: 'e2',
      target: 'twin',
      kind: 'read',
      title: 'It read a file holding a key',
      detail: 'notes.md',
      ts: 1793309468.31,
    };
    const v = reduce(reduce(base, { type: 'exposure', data: sent }), {
      type: 'exposure',
      data: read,
    })!;
    expect(v.exposures).toEqual([sent, read]);
    expect(reduce(v, { type: 'free_text', data: { unlocked: true } })!.free_text_unlocked).toBe(
      true,
    );
  });

  test("a routing event sets the target's routed model", () => {
    // The shell's turn is routed to Frontier A, as its first chunk says.
    const routed = reduce(base, {
      type: 'routing',
      data: { target: 'shell', model: 'frontier_a' },
      id: 69,
    })!;
    expect(routed.routing).toEqual({ shell: 'frontier_a', twin: null });
    expect(routed.seq).toBe(69);
    // Each target's is its own: the twin's, which has no Switchyard, leaves the shell's alone.
    const twin = reduce(routed, { type: 'routing', data: { target: 'twin', model: null } })!;
    expect(twin.routing).toEqual({ shell: 'frontier_a', twin: null });
    // The turn's tool result clears it.
    const cleared = reduce(routed, { type: 'routing', data: { target: 'shell', model: null } })!;
    expect(cleared.routing).toEqual({ shell: null, twin: null });
    // Nothing else of the view moves.
    expect({ ...routed, routing: base.routing, seq: base.seq }).toEqual(base);
  });

  test('a notice leaves the view as it was', () => {
    expect(
      reduce(base, { type: 'notice', data: { text: 'The seal failed', level: 'error' } }),
    ).toEqual(base);
  });

  test("each event's id becomes the view's seq", () => {
    const v = reduce(null, { type: 'snapshot', data: base, id: 68 })!;
    expect(v.seq).toBe(68);
    const moved = reduce(v, { type: 'phase', data: { phase: 'act3.export' }, id: 69 })!;
    expect(moved.seq).toBe(69);
    const noticed = reduce(moved, { type: 'notice', data: { text: 'hi', level: 'info' }, id: 70 })!;
    expect(noticed).toEqual({ ...moved, seq: 70 });
    // Without an id, the seq stays.
    expect(reduce(noticed, { type: 'free_text', data: { unlocked: true } })!.seq).toBe(70);
  });
});
