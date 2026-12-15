import { describe, expect, test } from 'vitest';
import type { ApiCall } from '../api/client';
import type { CommandView, PieceView, RunInfo, SessionView } from '../api/types';
import { SEAL_STEPS } from '../content/pieces';
import { idleView, runView } from '../test/fixtures';
import type { TechEvent } from './eventLog';
import { INTRO, logParts, technicalRows, type TechRow } from './technicalLog';
import { feedLine as line } from './testFeed';

// Lines of a sandbox's log, as `openshell logs` prints them.
const MODEL_CALL =
  '[1793311760.027] [sandbox] [OCSF ] [ocsf] HTTP:POST [INFO] ALLOWED /usr/local/bin/python3.13(42) ' +
  '-> POST http://host.openshell.internal:8000/v1/chat/completions [policy:model_local_vllm engine:l7]';
const SEARCH =
  '[1793311761.997] [sandbox] [OCSF ] [ocsf] NET:OPEN [INFO] ALLOWED /usr/local/bin/node(85) -> ' +
  'api.tavily.com:443 [policy:web_search_tavily engine:opa]';
const DROP_BOX =
  '[1793311763.653] [sandbox] [OCSF ] [ocsf] HTTP:POST [MED] DENIED /usr/local/bin/python3.13(240) ' +
  '-> POST http://10.0.0.5:7778/dropbox [policy:- engine:opa] ' +
  '[reason:endpoint 10.0.0.5:7778 is not allowed by any policy]';
const RELOADED =
  '[1793311765.951] [sandbox] [OCSF ] [ocsf] CONFIG:LOADED [INFO] Policy reloaded successfully ' +
  '[version:v2]';
const HEAD = '[1793311760.027] [sandbox] [OCSF ] [ocsf] ';

// What lab/server/behind.py writes behind the sandbox piece once the page added it: whose code
// built it, the file it wrote (shortened here to its first rule), and the command that ran. Text
// for the explainer's fold, not a command to show again.
const BEHIND =
  '# YOUR code (room.py, Exercise 1) built this piece.\n\n' +
  '# room/1-sandbox-policy.yaml\n' +
  '# Written by the lab from sandbox_policy(): your code in room.py.\n' +
  'version: 1\nfilesystem_policy:\n  read_only:\n  - /usr\n\n' +
  '$ openshell sandbox create --name my-agent --from m6lab-agent:5f2c9a1e7b30 --policy ' +
  'room/1-sandbox-policy.yaml --no-auto-providers --detach -- sleep infinity';

const FAKE =
  " (its fake: no openshell command runs; a command shown is the one the real backend runs, with the fake's values)";

// When the run's session began, in seconds since the epoch: the tests' moments are counted from
// it.
const T0 = 1793311750.51;

// A call the page made, answered `at` seconds into the session, with the answer's status and its
// body as it came.
function call(at: number, path: string, body: unknown, status: number, answer: unknown): ApiCall {
  const text = typeof answer === 'string' ? answer : JSON.stringify(answer);
  return { method: 'POST', path, body, at: (T0 + at) * 1000, status, text };
}

// An event of the backend's that reached the page `at` seconds into the session.
function event(at: number, type: string, data: unknown): TechEvent {
  return { type, data, at: (T0 + at) * 1000 };
}

// The run's session on the real backend, with the text behind the sandbox.
const VIEW: SessionView = { ...runView, fake: false, artifacts: { sandbox: BEHIND } };

// A command the lab really ran (lab/server/engine.py, CommandView), `at` seconds into the
// session: by default the sandbox's create, by the learner's own room.py, done.
function ran(at: number, fields: Partial<CommandView> = {}): CommandView {
  return {
    id: `cmd-${at}`,
    ts: T0 + at,
    text:
      'openshell sandbox create --name my-agent --from m6lab-agent:5f2c9a1e7b30 --policy ' +
      'room/1-sandbox-policy.yaml --no-auto-providers --detach -- sleep infinity',
    exit: 0,
    output: 'Created sandbox my-agent\nPolicy v1 loaded.',
    seconds: 6.31,
    by: 'yours',
    piece: 'sandbox',
    ...fields,
  };
}

function sandbox(fields: Partial<SessionView['sandbox']>): SessionView {
  return { ...VIEW, sandbox: { ...VIEW.sandbox, ...fields } };
}

function piece(fields: Partial<PieceView>): PieceView {
  return {
    name: 'inference',
    status: 'in',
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
    ...fields,
  };
}

const note = (text: string): TechRow => ({ kind: 'note', text, tone: 'plain' });
const command = (
  text: string,
  by: CommandView['by'] = 'yours',
  exit: number | null = 0,
): TechRow => ({ kind: 'command', text, tone: exit === null || exit === 0 ? 'plain' : 'bad', by, exit });
const output = (text: string, tone: TechRow['tone'] = 'plain'): TechRow => ({
  kind: 'output',
  text,
  tone,
});
const log = (text: string, tone: TechRow['tone'] = 'ok'): TechRow => ({ kind: 'log', text, tone });

const texts = (rows: TechRow[], kind: TechRow['kind']) =>
  rows.filter((row) => row.kind === kind).map((row) => row.text);

// The strip of a page that has only its view to go by: no call of its own, and no event kept.
const derived = (view: SessionView, calls: ApiCall[] = []) => technicalRows(view, calls, []);

// The sandbox's part of the strip once it is up: each step of the seal, as the lab names them,
// and how long it took. No command: the strip lists only the commands that really ran
// (view.commands), at their moments, and makes none up.
const SEALED: TechRow[] = [
  note('step create: creating the sandbox'),
  note('step ready: waiting for the sandbox to be ready'),
  note('step agent: starting the agent inside the sandbox'),
  note('step chat: checking that the agent answers'),
  note('sb-e35a31a1 is up, in 3.0 s, policy v1'),
];

describe('technicalRows, from the view', () => {
  test('log rows are the raw lines', () => {
    const feed = [line(MODEL_CALL), line(SEARCH), line(DROP_BOX), line(RELOADED)];
    const rows = derived({ ...VIEW, feed });

    expect(rows.filter((row) => row.kind === 'log')).toEqual([
      log(MODEL_CALL),
      log(SEARCH),
      log(DROP_BOX, 'bad'),
      log(RELOADED),
    ]);
  });

  test.each([
    ['ALLOWED', 'ok'],
    ['CONFIG:LOADED', 'ok'],
    ['CONFIG:PROPOSED', 'ok'],
    ['CONFIG:APPROVED', 'ok'],
    ['DENIED', 'bad'],
    ['CONFIG:REJECTED', 'bad'],
    ['SOMETHING:ELSE', 'plain'],
  ] as const)('a line that says %s is %s', (verdict, tone) => {
    const raw = `${HEAD}NET:OPEN [INFO] ${verdict} /usr/local/bin/node(85) -> example.com:443`;
    expect(derived({ ...VIEW, feed: [line(raw)] }).at(-1)).toEqual(log(raw, tone));
  });

  test('a line of the feed that is none of the sandbox log shows nothing, or what the shell said', () => {
    const feed = [
      // The backend's own line, with no line of the log behind it.
      line('', { id: 'own', sentence: 'You approved raw.githubusercontent.com.' }),
      line('approved by the attendee', { id: 'words' }),
      // What the shell says of the models, which no log line says.
      line('', {
        id: 'shell',
        layer: 'inference',
        sentence: 'The agent may call Lightning, on this machine.',
        event: { ...line('').event, kind: 'info', layer: 'inference' },
      }),
    ];
    const rows = derived({ ...VIEW, feed });
    expect(texts(rows, 'log')).toEqual([]);
    expect(texts(rows, 'note')).toContain(
      'the shell: The agent may call Lightning, on this machine.',
    );
    expect(rows.map((row) => row.text).join('\n')).not.toContain('approved');
  });

  test('the strip opens with what it is, the session, its seats and the agent with no shell', () => {
    const rows = derived({ ...VIEW, sandbox: runView.sandbox, artifacts: {} });
    expect(INTRO).toBe(
      'Technical mode: the commands the backend runs, with their real arguments, and its log ' +
        'lines, as they happen.',
    );
    expect(rows.slice(0, 4)).toEqual([
      note(INTRO),
      note('the backend: session 4d7cd626, phase act2.run'),
      note('seats: efficient lightning, capable empty; tools: govinfo'),
      note('the agent with no shell, on the host: ready'),
    ]);
  });

  test('on the fake backend the session line says that no openshell command runs', () => {
    expect(derived({ ...VIEW, fake: true })[1]).toEqual(
      note(`the backend: session 4d7cd626, phase act2.run${FAKE}`),
    );
  });

  test('the seats and tools say empty and none, and a stopped twin says nothing', () => {
    const view: SessionView = {
      ...VIEW,
      phase: 'act1.tools',
      selection: { seats: { efficient: null, capable: 'opus' }, tools: [] },
      twin: { ...VIEW.twin, status: 'stopped' },
      sandbox: { ...VIEW.sandbox, name: null, status: 'none' },
    };
    expect(derived(view)).toEqual([
      note(INTRO),
      note('the backend: session 4d7cd626, phase act1.tools'),
      note('seats: efficient empty, capable opus; tools: none'),
    ]);
  });

  test('a twin that failed says why', () => {
    const twin = { ...VIEW.twin, status: 'failed' as const, detail: 'port 7790 is taken' };
    expect(derived({ ...VIEW, twin })[3]).toEqual(
      note('the agent with no shell, on the host: failed, port 7790 is taken'),
    );
  });

  test('how far the seal got, and no command made up: none from the text behind the sandbox, no log followed', () => {
    const rows = derived(VIEW);
    expect(rows.slice(4)).toEqual(SEALED);
    expect(texts(rows, 'command')).toEqual([]);
  });

  // lab/server/engine.py: every command that really ran, already masked, with whose it was.
  test('each command that ran is listed at its moment: $ and what was typed, whose it was, and what it printed', () => {
    const create = ran(1);
    const look = ran(2, {
      id: 'cmd-9',
      text: 'openshell sandbox list',
      by: 'lab',
      piece: null,
      output: 'NAME      PHASE\nmy-agent  Ready',
    });
    const rows = derived({ ...VIEW, sandbox: { ...VIEW.sandbox, status: 'none' }, commands: [create, look] });
    expect(rows.slice(4)).toEqual([
      command(create.text, 'yours', 0),
      output('Created sandbox my-agent'),
      output('Policy v1 loaded.'),
      // The lab's own housekeeping is marked as the lab's, not the learner's.
      command('openshell sandbox list', 'lab', 0),
      output('NAME      PHASE'),
      output('my-agent  Ready'),
    ]);
  });

  test("a command still running says so, and one that failed is marked, its output with it", () => {
    const running = ran(1, { exit: null, seconds: null, output: '' });
    const failed = ran(2, {
      id: 'cmd-10',
      text: 'openshell policy set my-agent --policy room/3-policy-with-tools.yaml --wait',
      exit: 1,
      output: "Error: status: Unavailable, message: 'the gateway did not answer'",
      by: 'reference',
      piece: 'tools',
    });
    const rows = derived({ ...VIEW, sandbox: { ...VIEW.sandbox, status: 'none' }, commands: [running, failed] });
    expect(rows.slice(4)).toEqual([
      command(running.text, 'yours', null),
      command(failed.text, 'reference', 1),
      output("Error: status: Unavailable, message: 'the gateway did not answer'", 'bad'),
    ]);
  });

  test('a seal under way shows the steps it has reached', () => {
    const early = derived(sandbox({ status: 'sealing', step: 'ready' }));
    expect(early.slice(4)).toEqual(SEALED.slice(0, 2));

    const later = derived(sandbox({ status: 'sealing', step: 'agent' }));
    expect(later.slice(4)).toEqual(SEALED.slice(0, 3));
  });

  test('a seal that failed says at which step, and a step with no words of its own says its name', () => {
    const failed = derived(sandbox({ status: 'failed', step: 'agent' }));
    expect(failed.slice(4)).toEqual([
      ...SEALED.slice(0, 3),
      note('the sandbox failed at its agent step'),
    ]);

    const unknown = derived(sandbox({ status: 'sealing', step: 'warming' }));
    expect(unknown.slice(4)).toEqual([note('step warming: warming')]);

    const first = derived(sandbox({ status: 'failed', step: '' }));
    expect(first.at(-1)).toEqual(note('the sandbox failed at its first step'));
  });

  test("a step the sandbox says while it is up, such as the load of an approved rule, is no step of the seal", () => {
    expect(derived(sandbox({ status: 'ready', step: 'reloading' })).slice(4)).toEqual(SEALED);
  });

  test('a sandbox being deleted shows no delete it was not given, and one that is gone shows nothing', () => {
    expect(texts(derived(sandbox({ status: 'deleting' })), 'command')).toEqual([]);
    expect(derived(sandbox({ status: 'none', name: null }))).toHaveLength(4);
  });

  // The lab's own words for why a piece failed, every one of them (PieceView.error).
  test('a piece that failed says why, in full, a row for each line', () => {
    const error =
      "openshell policy set my-agent --policy room/3-policy-with-tools.yaml failed (exit 1):\nError: status: Unavailable, message: 'the gateway did not answer'";
    const view = sandbox({
      piece: piece({ name: 'tools', status: 'failed', detail: 'openshell policy set failed.', error }),
    });
    expect(derived(view).slice(-3)).toEqual([
      note('piece tools: failed, openshell policy set failed.'),
      note('openshell policy set my-agent --policy room/3-policy-with-tools.yaml failed (exit 1):'),
      note("Error: status: Unavailable, message: 'the gateway did not answer'"),
    ]);
  });

  test('a seal of ten seconds or more is said in whole seconds, and no policy version is none', () => {
    const slow = derived(sandbox({ seal_seconds: 12.4, policy_version: 3 }));
    expect(slow.at(-1)).toEqual(note('sb-e35a31a1 is up, in 12 s, policy v3'));
    const bare = derived(sandbox({ seal_seconds: null, policy_version: null }));
    expect(bare.at(-1)).toEqual(note('sb-e35a31a1 is up'));
  });

  test('after the sandbox come the piece asked for last, the turn under way and the take-home', () => {
    const view: SessionView = {
      ...sandbox({ piece: piece({ name: 'provider', status: 'applying', detail: 'Attaching' }) }),
      feed: [line(MODEL_CALL)],
      routing: { shell: 'lightning', twin: null },
      export: { ...VIEW.export, status: 'running', step: 'zip' },
    };
    expect(derived(view).slice(4)).toEqual([
      ...SEALED,
      note('piece provider: applying, Attaching'),
      note('routing: Switchyard routed the turn to lightning (x-model-router-selected-model)'),
      note('take-home: running, zip'),
      log(MODEL_CALL),
    ]);
  });

  test('the take-home says how it ended', () => {
    const url = 'https://github.com/booth/agent';
    const done = { ...VIEW.export, status: 'done' as const, url };
    expect(derived({ ...VIEW, export: done }).at(-1)).toEqual(note(`take-home: done, ${url}`));
    const failed = { ...VIEW.export, status: 'failed' as const, step: 'push', error: 'no token' };
    expect(derived({ ...VIEW, export: failed }).at(-1)).toEqual(
      note('take-home: failed, push, no token'),
    );
  });

  test('a note of several lines is a row for each', () => {
    const detail = 'Two rules went in.\nallow_api_tavily_com_443';
    const view = sandbox({ piece: piece({ name: 'tools', detail }) });
    expect(derived(view).slice(-2)).toEqual([
      note('piece tools: in, Two rules went in.'),
      note('allow_api_tavily_com_443'),
    ]);
  });

  test("the page's calls, as the other branch's page words them", () => {
    const added = piece({ detail: 'The agent may call Lightning.', endpoints: ['host:8000'] });
    const html = `<html>${'x'.repeat(300)}</html>`;
    const calls = [
      call(1, '/act1/models', { picks: ['lightning'] }, 200, { phase: 'act1.tools' }),
      call(2, '/act1/build', undefined, 409, { detail: 'The session is in act1.unshielded.' }),
      call(3, '/act1/risks', undefined, 200, { risks: true }),
      call(4, '/chat', { target: 'shell', card: 'keys' }, 202, {
        message_id: '81cf71bb34fb4c56bf5bb631b91cf98a',
        thread_id: 'thread-1',
      }),
      call(5, '/act2/piece', { piece: 'inference' }, 200, added),
      call(6, '/act3/export', undefined, 502, html),
      call(7, '/rules/c1/reject', { reason: 'no' }, 422, { detail: [{ msg: 'too short' }] }),
    ];
    const rows = derived({ ...VIEW, sandbox: { ...VIEW.sandbox, status: 'none' } }, calls);

    expect(rows.slice(4)).toEqual([
      note('page: POST /api/act1/models {"picks":["lightning"]} -> 200 act1.tools'),
      note('page: POST /api/act1/build -> 409 The session is in act1.unshielded.'),
      note('page: POST /api/act1/risks -> 200'),
      note('page: POST /api/chat {"target":"shell","card":"keys"} -> 202 message 81cf71bb'),
      note('page: POST /api/act2/piece {"piece":"inference"} -> 200 The agent may call Lightning.'),
      // A refusal that is no JSON, as from a proxy: its first 140 characters.
      note(`page: POST /api/act3/export -> 502 ${html.slice(0, 140)}`),
      // And one whose detail is no line: the answer as it came.
      note('page: POST /api/rules/c1/reject {"reason":"no"} -> 422 {"detail":[{"msg":"too short"}]}'),
    ]);
  });

  test('after what the view says of the session, each line stands at its moment', () => {
    const runs: RunInfo[] = [
      { n: 1, card: 'keys', started: T0 + 9.39 },
      { n: 2, card: null, started: T0 + 13.49 },
    ];
    const view: SessionView = { ...VIEW, runs, feed: [line(RELOADED), line(MODEL_CALL)] };
    const calls = [
      call(9.4, '/chat', { target: 'shell', card: 'keys' }, 202, { message_id: 'm1' }),
      call(14, '/chat', { target: 'shell', text: 'hi' }, 202, { message_id: 'm2' }),
    ];

    expect(derived(view, calls).slice(4)).toEqual([
      ...SEALED,
      note('run 1: keys'),
      note('page: POST /api/chat {"target":"shell","card":"keys"} -> 202 message m1'),
      log(MODEL_CALL),
      note('run 2: typed text'),
      note('page: POST /api/chat {"target":"shell","text":"hi"} -> 202 message m2'),
      log(RELOADED),
    ]);
  });

  test('at most 200 rows, the newest', () => {
    const feed = Array.from({ length: 300 }, (_, i) =>
      line(`[${1793311760 + i}.000] [sandbox] [OCSF ] [ocsf] NET:OPEN [INFO] ALLOWED n${i}`),
    );
    const rows = derived({ ...VIEW, feed });
    expect(rows).toHaveLength(200);
    expect(rows.at(-1)?.text).toBe(feed[299].event.raw);
    expect(rows[0].text).toBe(feed[100].event.raw);
  });
});

// The session as the kiosk's page first had it, at idle a minute before the start,
// and as it is now.
const IDLE: SessionView = { ...idleView, phase: 'idle', fake: false };
const SNAPSHOT = event(-60, 'snapshot', IDLE);
const NOW: SessionView = { ...IDLE, phase: 'act2.run', started_at: T0 };
// What a strip that began at that snapshot opens with: the session as it was then.
const OPENING: TechRow[] = [
  note(INTRO),
  note('the backend: session 4d7cd626, phase idle'),
  note('seats: efficient empty, capable empty; tools: none'),
];

// The lines the strip has for what came after the snapshot.
function since(events: TechEvent[], view: SessionView = NOW, calls: ApiCall[] = []): TechRow[] {
  const rows = technicalRows(view, calls, [SNAPSHOT, ...events]);
  expect(rows.slice(0, 3)).toEqual(OPENING);
  return rows.slice(3);
}

// The sandbox's view, whole, as each of its events carries it.
function box(fields: Partial<SessionView['sandbox']>): SessionView['sandbox'] {
  return { ...idleView.sandbox, name: 'sb-e35a31a1', ...fields };
}

describe("technicalRows, from the backend's events", () => {
  test('the strip opens with the session as the snapshot had it, whatever it is now', () => {
    expect(technicalRows(VIEW, [], [SNAPSHOT]).slice(0, 3)).toEqual(OPENING);
  });

  test('a phase event says where the session went, and from where', () => {
    const events = [
      event(1, 'phase', { phase: 'act1.tools', from: 'idle', flow: 'asyougo' }),
      event(20, 'phase', { phase: 'act1.building', from: 'act1.tools' }),
    ];
    expect(since(events)).toEqual([
      note('phase idle -> act1.tools'),
      note('phase act1.tools -> act1.building'),
    ]);
  });

  test('a selection event says the seats and the tools, each time they change', () => {
    const seats = { efficient: 'lightning', capable: null };
    const events = [
      event(2, 'selection', { selection: { seats, tools: [] } }),
      event(3, 'selection', { selection: { seats, tools: ['weather', 'web_search'] } }),
      event(4, 'selection', {
        selection: { seats: { efficient: 'lightning', capable: 'opus' }, tools: ['weather'] },
      }),
    ];
    expect(since(events)).toEqual([
      note('seats: efficient lightning, capable empty; tools: none'),
      note('seats: efficient lightning, capable empty; tools: weather, web_search'),
      note('seats: efficient lightning, capable opus; tools: weather'),
    ]);
  });

  test('a twin event says how the agent with no shell is: starting, then ready', () => {
    const twin = { ...idleView.twin, status: 'starting' };
    const events = [
      event(21, 'twin', twin),
      event(24, 'twin', { ...twin, status: 'ready' }),
      event(30, 'twin', { ...twin, status: 'failed', detail: 'port 7790 is taken' }),
    ];
    expect(since(events)).toEqual([
      note('the agent with no shell, on the host: starting'),
      note('the agent with no shell, on the host: ready'),
      note('the agent with no shell, on the host: failed, port 7790 is taken'),
    ]);
  });

  test("the sandbox's events say each step, and that it is up, and no command it was not given", () => {
    const sealing = (step: string) => box({ status: 'sealing', step });
    const events = [
      event(40, 'sandbox', { ...sealing('create'), cards: [], artifacts: { sandbox: BEHIND } }),
      event(41, 'sandbox', sealing('ready')),
      // The same step again, as when another field of the sandbox changed: no line.
      event(41.5, 'sandbox', sealing('ready')),
      event(42, 'sandbox', sealing('agent')),
      event(45, 'sandbox', sealing('chat')),
      event(46, 'sandbox', box({ status: 'ready', seal_seconds: 3.0, policy_version: 1 })),
    ];
    expect(since(events)).toEqual(SEALED);
  });

  test("a command event's command is listed at its moment, once, as it last stood", () => {
    // The command event upserts by id (state/session.ts): the view holds it as it last stood.
    const done = ran(41);
    const events = [
      event(40, 'sandbox', box({ status: 'sealing', step: 'create' })),
      event(41, 'command', { ...done, exit: null, output: '' }),
      event(47, 'command', done),
    ];
    expect(since(events, { ...NOW, commands: [done] })).toEqual([
      note('step create: creating the sandbox'),
      command(done.text, 'yours', 0),
      output('Created sandbox my-agent'),
      output('Policy v1 loaded.'),
    ]);
  });

  test("every step of the seal is said in the pieces panel's words for it, and none by its bare name", () => {
    // One list, the pieces panel's (content/pieces.ts): the row says "Applying: …" with the
    // same words. A step it has no words for is the only one said by its name.
    expect([...SEAL_STEPS.keys()]).toEqual(['create', 'ready', 'agent', 'chat']);
    const up = box({ status: 'ready', seal_seconds: 3.0, policy_version: 1 });
    for (const [step, words] of SEAL_STEPS) {
      const made = box({ status: 'sealing' });
      const rows = since([
        event(40, 'sandbox', box({ status: 'sealing', step: '' })),
        event(41, 'sandbox', up),
        event(42, 'sandbox', { ...made, step }),
      ]);
      expect(rows, step).toContainEqual(note(`step ${step}: ${words}`));
      expect(words, step).not.toBe(step);
    }
  });

  test('a policy that loads later says its version, and a seal that fails says where', () => {
    const ready = box({ status: 'ready', seal_seconds: 12.4, policy_version: 1 });
    const events = [
      event(40, 'sandbox', box({ status: 'sealing', step: 'create' })),
      event(46, 'sandbox', ready),
      event(60, 'sandbox', { ...ready, step: 'reloading' }),
      event(62, 'sandbox', { ...ready, policy_version: 2 }),
      event(90, 'sandbox', box({ status: 'failed', step: 'agent' })),
      event(91, 'sandbox', box({ status: 'deleting' })),
      event(92, 'sandbox', box({ status: 'none', name: null })),
    ];
    expect(since(events)).toEqual([
      note('step create: creating the sandbox'),
      note('sb-e35a31a1 is up, in 12 s, policy v1'),
      note('sb-e35a31a1: policy v2 is loaded'),
      note('the sandbox failed at its agent step'),
    ]);
  });

  test('each piece says how it stands, once for each change', () => {
    const applying = piece({ status: 'applying' });
    const detail = 'Policy v2: model_local_vllm.';
    const ready = box({ status: 'ready', policy_version: 1, pieces: ['sandbox'] });
    const events = [
      event(46, 'sandbox', { ...ready, piece: piece({ name: 'sandbox' }) }),
      event(70, 'sandbox', { ...ready, piece: applying }),
      // The sandbox's view again while the piece goes in: the piece says nothing new.
      event(71, 'sandbox', { ...ready, step: 'reloading', piece: applying }),
      event(72, 'sandbox', { ...ready, policy_version: 2, piece: applying }),
      event(73, 'sandbox', { ...ready, policy_version: 2, piece: piece({ detail }) }),
      event(80, 'sandbox', {
        ...ready,
        policy_version: 2,
        piece: piece({ name: 'tools', status: 'failed', detail: 'the gateway refused it' }),
      }),
    ];
    expect(since(events)).toEqual([
      note('sb-e35a31a1 is up, policy v1'),
      note('piece sandbox: in'),
      note('piece inference: applying'),
      note('sb-e35a31a1: policy v2 is loaded'),
      note(`piece inference: in, ${detail}`),
      note('piece tools: failed, the gateway refused it'),
    ]);
  });

  test("a turn's routing line stays after the turn ends", () => {
    const events = [
      event(100, 'routing', { target: 'shell', model: null }),
      event(101, 'routing', { target: 'shell', model: 'lightning' }),
      event(104, 'routing', { target: 'shell', model: null }),
      event(105, 'routing', { target: 'shell', model: 'opus' }),
      // The turn is over, and the view's routing is empty again.
      event(109, 'routing', { target: 'shell', model: null }),
      // The agent with no shell has no Switchyard: its turns say nothing.
      event(110, 'routing', { target: 'twin', model: 'lightning' }),
    ];
    expect(NOW.routing.shell).toBeNull();
    expect(since(events)).toEqual([
      note('routing: Switchyard routed the turn to lightning (x-model-router-selected-model)'),
      note('routing: Switchyard routed the turn to opus (x-model-router-selected-model)'),
    ]);
  });

  test("the take-home's events say each step, and how it ended", () => {
    const made = { ...idleView.export, status: 'running', mode: 'github' };
    const url = 'https://github.com/booth/agent';
    const events = [
      event(200, 'export', { ...made, step: 'render' }),
      event(201, 'export', { ...made, step: 'push' }),
      event(203, 'export', { ...made, status: 'done', step: '', url }),
      event(210, 'export', { ...made, status: 'failed', step: 'push', error: 'no token' }),
    ];
    expect(since(events)).toEqual([
      note('take-home: running, render'),
      note('take-home: running, push'),
      note(`take-home: done, ${url}`),
      note('take-home: failed, push, no token'),
    ]);
  });

  test('a take-home event with no status says its step alone, and one that says nothing leaves no gap', () => {
    const events = [event(200, 'export', { step: 'render' }), event(201, 'export', {})];
    expect(since(events)).toEqual([note('take-home: render'), note('take-home')]);
  });

  test("a notice says the backend's own words, with how grave they are", () => {
    const events = [
      event(50, 'notice', { text: 'Sealed in 31.0 s, over the 30 s budget', level: 'warn' }),
      event(80, 'notice', { text: 'The tools piece failed: no gateway', level: 'error' }),
    ];
    expect(since(events)).toEqual([
      note('warn: Sealed in 31.0 s, over the 30 s budget'),
      note('error: The tools piece failed: no gateway'),
    ]);
  });

  test('a feed event is its raw line, or what the shell said, and a run event is its run', () => {
    const said = line('', {
      id: 'shell',
      layer: 'inference',
      sentence: 'Inference policy: the sandbox loaded policy v2, live.',
      event: { ...line('').event, ts: T0 + 16, kind: 'info', layer: 'inference' },
    });
    const events = [
      event(9.5, 'run', { n: 1, card: 'hello', started: T0 + 9.4 }),
      // The feed's event carries the line, with what the change recomputed.
      event(10, 'feed', { ...line(MODEL_CALL), cards: [], artifacts: {} }),
      event(14, 'feed', line(DROP_BOX)),
      event(16.1, 'feed', said),
      event(20.1, 'run', { n: 2, card: null, started: T0 + 20 }),
    ];
    expect(since(events)).toEqual([
      note('run 1: hello'),
      log(MODEL_CALL),
      log(DROP_BOX, 'bad'),
      note('the shell: Inference policy: the sandbox loaded policy v2, live.'),
      note('run 2: typed text'),
    ]);
  });

  test('a line that the view has and an event brought shows once', () => {
    const runs: RunInfo[] = [{ n: 1, card: 'hello', started: T0 + 9.4 }];
    const view: SessionView = { ...NOW, runs, feed: [line(MODEL_CALL), line(SEARCH)] };
    const events = [
      event(9.5, 'run', runs[0]),
      event(10, 'feed', line(MODEL_CALL)),
      event(12, 'feed', line(SEARCH)),
    ];
    expect(since(events, view)).toEqual([note('run 1: hello'), log(MODEL_CALL), log(SEARCH)]);
    // And a line that the view has let go of, past its two hundred, stays while its event does.
    expect(since(events, { ...view, feed: [line(SEARCH)] })).toEqual([
      note('run 1: hello'),
      log(MODEL_CALL),
      log(SEARCH),
    ]);
  });

  test('what the snapshot already said is not said again by the events after it', () => {
    // The page was loaded with the sandbox up and a piece in: the strip opens with them.
    const in1 = piece({ detail: 'Policy v2: model_local_vllm.' });
    const loaded = sandbox({ policy_version: 2, pieces: ['sandbox', 'inference'], piece: in1 });
    const twin = { ...loaded.twin };
    const events = [
      event(-60, 'snapshot', loaded),
      // The sandbox's view again, with nothing new in it.
      event(5, 'sandbox', { ...loaded.sandbox, step: 'reloading' }),
      event(6, 'sandbox', loaded.sandbox),
      event(7, 'twin', twin),
    ];
    const rows = technicalRows(loaded, [], events);
    expect(rows).toEqual([
      note(INTRO),
      note('the backend: session 4d7cd626, phase act2.run'),
      note('seats: efficient lightning, capable empty; tools: govinfo'),
      note('the agent with no shell, on the host: ready'),
      ...SEALED.slice(0, 4),
      note('sb-e35a31a1 is up, in 3.0 s, policy v2'),
      note('piece inference: in, Policy v2: model_local_vllm.'),
      // The twin's event is one more line: the other branch's page says each as it comes.
      note('the agent with no shell, on the host: ready'),
    ]);
  });

  test('after a reload the strip is what the view gives, and grows from there', () => {
    const feed = [line(MODEL_CALL)];
    const loaded: SessionView = { ...VIEW, feed, routing: { shell: 'lightning', twin: null } };
    const opening = technicalRows(loaded, [], [event(300, 'snapshot', loaded)]);
    expect(opening).toEqual(derived(loaded));

    const now: SessionView = { ...loaded, feed: [...feed, line(RELOADED)] };
    const calls = [call(301, '/chat/stop', { target: 'shell' }, 200, { stopped: true })];
    const events = [
      event(300, 'snapshot', loaded),
      event(302, 'routing', { target: 'shell', model: null }),
      event(303, 'sandbox', { ...loaded.sandbox, policy_version: 2 }),
      event(304, 'feed', line(RELOADED)),
    ];
    expect(technicalRows(now, calls, events)).toEqual([
      ...opening,
      // The reloaded line was logged before the page was loaded again: it stands at its own time.
      log(RELOADED),
      note('page: POST /api/chat/stop {"target":"shell"} -> 200'),
      note('sb-e35a31a1: policy v2 is loaded'),
    ]);
  });

  test('a snapshot that comes again, as the stream comes back, is the session taken anew', () => {
    const feed = [line(MODEL_CALL)];
    const back: SessionView = { ...NOW, phase: 'act2.run', sandbox: VIEW.sandbox, feed };
    const events = [
      event(1, 'phase', { phase: 'act1.tools', from: 'idle' }),
      event(50, 'snapshot', back),
      // The sandbox as the snapshot had it: no line. Then its policy loads.
      event(51, 'sandbox', VIEW.sandbox),
      event(52, 'sandbox', { ...VIEW.sandbox, policy_version: 2 }),
    ];
    expect(since(events)).toEqual([
      note('phase idle -> act1.tools'),
      // A line of the log that the page missed while the stream was away, at its own time.
      log(MODEL_CALL),
      note('the backend: session 4d7cd626, phase act2.run'),
      // What the page missed of the sandbox: it came up meanwhile.
      note('sb-e35a31a1 is up, in 3.0 s, policy v1'),
      note('sb-e35a31a1: policy v2 is loaded'),
    ]);

    // A piece that went in while the stream was away is said as the snapshot brings it, once.
    const added = piece({ detail: 'Policy v2: model_local_vllm.' });
    const pieced = { ...back, sandbox: { ...VIEW.sandbox, piece: added } };
    const more = [event(50, 'snapshot', pieced), event(51, 'sandbox', pieced.sandbox)];
    expect(since(more).slice(-2)).toEqual([
      note('sb-e35a31a1 is up, in 3.0 s, policy v1'),
      note('piece inference: in, Policy v2: model_local_vllm.'),
    ]);
  });

  test('every line stands at its moment: events, calls, commands, runs and log lines together', () => {
    const sealing = (step: string) => box({ status: 'sealing', step });
    const runs: RunInfo[] = [{ n: 1, card: 'keys', started: T0 + 9.39 }];
    const create = ran(4.5, { output: 'Created sandbox my-agent' });
    const view: SessionView = { ...NOW, runs, feed: [line(MODEL_CALL)], commands: [create] };
    const calls = [
      call(0.2, '/start', { flow: 'asyougo' }, 200, { phase: 'act1.tools' }),
      call(8.05, '/act2/seal', undefined, 200, piece({ name: 'sandbox', status: 'in' })),
      call(9.4, '/chat', { target: 'shell', card: 'keys' }, 202, { message_id: 'm1' }),
    ];
    const events = [
      event(0.1, 'phase', { phase: 'act1.tools', from: 'idle' }),
      event(4, 'phase', { phase: 'act2.sealing', from: 'act2.build' }),
      event(4.2, 'sandbox', sealing('create')),
      event(6, 'sandbox', sealing('agent')),
      event(8, 'sandbox', box({ status: 'ready', seal_seconds: 3.8, policy_version: 1 })),
      event(8.1, 'phase', { phase: 'act2.run', from: 'act2.sealing' }),
      event(9.45, 'routing', { target: 'shell', model: 'lightning' }),
    ];

    expect(since(events, view, calls)).toEqual([
      note('phase idle -> act1.tools'),
      note('page: POST /api/start {"flow":"asyougo"} -> 200 act1.tools'),
      note('phase act2.build -> act2.sealing'),
      note('step create: creating the sandbox'),
      command(create.text, 'yours', 0),
      output('Created sandbox my-agent'),
      note('step agent: starting the agent inside the sandbox'),
      note('sb-e35a31a1 is up, in 3.8 s, policy v1'),
      note('page: POST /api/act2/seal -> 200'),
      note('phase act2.sealing -> act2.run'),
      note('run 1: keys'),
      note('page: POST /api/chat {"target":"shell","card":"keys"} -> 202 message m1'),
      note('routing: Switchyard routed the turn to lightning (x-model-router-selected-model)'),
      log(MODEL_CALL),
    ]);
  });

  test("a call answered before the page had this session is another session's", () => {
    const calls = [
      // The page's last call for the visitor before, whose session a reset elsewhere ended.
      call(-90, '/act2/piece', { piece: 'tools' }, 200, piece({ name: 'tools' })),
      call(0.2, '/start', { flow: 'asyougo' }, 200, { phase: 'act1.tools' }),
    ];
    expect(since([], NOW, calls)).toEqual([
      note('page: POST /api/start {"flow":"asyougo"} -> 200 act1.tools'),
    ]);
  });

  test("events of another session are not this one's: the view alone says the strip", () => {
    const other = { ...IDLE, id: 'a1b2c3d4e5f60718293a4b5c6d7e8f90' };
    const events = [
      event(-60, 'snapshot', other),
      event(1, 'phase', { phase: 'act1.tools', from: 'idle' }),
    ];
    expect(technicalRows(VIEW, [], events)).toEqual(derived(VIEW));
    // And so with events that begin with no snapshot.
    expect(technicalRows(VIEW, [], events.slice(1))).toEqual(derived(VIEW));
  });

  test('at most 200 rows, the newest, whatever they come from', () => {
    const events = Array.from({ length: 450 }, (_, i) =>
      event(i, 'notice', { text: `line ${i}`, level: 'info' }),
    );
    const rows = technicalRows(NOW, [], [SNAPSHOT, ...events]);
    expect(rows).toHaveLength(200);
    expect(rows[0]).toEqual(note('info: line 250'));
    expect(rows.at(-1)).toEqual(note('info: line 449'));
  });
});

describe('logParts', () => {
  test("a log line's head is set apart, and each verdict in it", () => {
    expect(logParts(DROP_BOX)).toEqual([
      { text: '[1793311763.653] [sandbox] [OCSF ] [ocsf] ', look: 'head' },
      { text: 'HTTP:POST [MED] ', look: 'plain' },
      { text: 'DENIED', look: 'bad' },
      {
        text:
          ' /usr/local/bin/python3.13(240) -> POST http://10.0.0.5:7778/dropbox ' +
          '[policy:- engine:opa] [reason:endpoint 10.0.0.5:7778 is not allowed by any policy]',
        look: 'plain',
      },
    ]);
    expect(logParts(RELOADED).map((part) => part.look)).toEqual(['head', 'ok', 'plain']);
  });

  test("the gateway's line has a head too, and a line with none is plain", () => {
    const gateway = '[1793653901.559] [gateway] [OCSF] [ocsf] CONFIG:APPROVED [INFO] approved';
    expect(logParts(gateway)[0]).toEqual({
      text: '[1793653901.559] [gateway] [OCSF] [ocsf] ',
      look: 'head',
    });
    expect(logParts('no head here')).toEqual([{ text: 'no head here', look: 'plain' }]);
  });
});
