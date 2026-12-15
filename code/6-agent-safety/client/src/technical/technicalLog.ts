// The lines of technical mode's strip, under the real TUI: what the backend really ran, logged and
// said, in the other branch's live page's words (its tmRow, tmApi, tmEvent and tmSandbox). A
// command ($) is one the backend runs, typed with the backend's own arguments: the sandbox's
// create from its artifact, the log it follows, its delete. A log line is a line of the sandbox's
// log, raw, as `openshell logs` prints it. A note (#) is everything else: this page's own requests
// with the backend's answers, the session, its phases, the seats, the seal's steps, the pieces,
// the runs, the model each turn was routed to, the backend's notices.
//
// That page wrote its strip as the backend's events came, and kept it. Here the strip is made
// anew each time, from three things the page keeps: the backend's events since the snapshot that
// brought the session to this page (eventLog.ts), the calls the page has made (api/client.ts),
// and the session's view. It opens with the session as that snapshot had it, which is all there
// is to say after a reload, and goes on with what happened since, each line at its moment.
import type { ApiCall } from '../api/client';
import type {
  ExportView,
  FeedItem,
  PieceView,
  RunInfo,
  SandboxView,
  Selection,
  SessionView,
  TwinView,
} from '../api/types';
import { SEAL_STEPS as SEAL_WORDS } from '../content/pieces';
import type { TechEvent } from './eventLog';

export type TechRow = {
  kind: 'command' | 'log' | 'note';
  text: string;
  // What a log line says was done: ok for one let through or a policy loaded, bad for one
  // refused. Plain for a line that says neither, and for every command and note.
  tone: 'ok' | 'bad' | 'plain';
};

// The strip's first line.
export const INTRO =
  'Technical mode: the commands the backend runs, with their real arguments, and its log lines, ' +
  'as they happen.';

// The strip keeps its newest rows, this many.
const ROWS_KEPT = 200;

// What a line of `openshell logs` begins with (shellblocks/openshell/parse_logs.py): its time,
// where it is from, and that it is an OCSF event.
const LOG_HEAD = /^\[\d+(?:\.\d+)?\] \[\w+\] \[OCSF ?\] \[ocsf\] /;
// What a log line says was done with a request or a policy.
const VERDICT = /(ALLOWED|DENIED|CONFIG:LOADED|CONFIG:PROPOSED|CONFIG:APPROVED|CONFIG:REJECTED)/;
const REFUSED = /DENIED|REJECTED/;

// A part of a log line, as the strip colors it: its head, quiet; a verdict, in its tone; the rest.
export type LogPart = { text: string; look: 'head' | 'ok' | 'bad' | 'plain' };

// A log line in its parts, which together are the line.
export function logParts(text: string): LogPart[] {
  const head = LOG_HEAD.exec(text)?.[0] ?? '';
  const rest = text
    .slice(head.length)
    .split(VERDICT)
    .map((part, i): LogPart => {
      if (i % 2 === 0) return { text: part, look: 'plain' };
      return { text: part, look: REFUSED.test(part) ? 'bad' : 'ok' };
    });
  const parts: LogPart[] = [{ text: head, look: 'head' }, ...rest];
  return parts.filter((part) => part.text !== '');
}

function logRow(text: string): TechRow {
  const looks = logParts(text).map((part) => part.look);
  const tone = looks.includes('bad') ? 'bad' : looks.includes('ok') ? 'ok' : 'plain';
  return { kind: 'log', text, tone };
}

function command(text: string): TechRow {
  return { kind: 'command', text, tone: 'plain' };
}

// A note, one row for each of its lines.
function notes(text: string): TechRow[] {
  return text.split('\n').map((line) => ({ kind: 'note', text: line, tone: 'plain' }));
}

// The lines the strip has for each thing the backend says, in the other branch's page's words.

function sessionLine({ id, phase, fake }: SessionView): string {
  const faked = fake
    ? ' (its fake: no openshell command runs; a command shown is the one the real backend ' +
      "runs, with the fake's values)"
    : '';
  return `the backend: session ${id.slice(0, 8)}, phase ${phase}${faked}`;
}

function seatsLine({ seats, tools }: Selection): string {
  return (
    `seats: efficient ${seats.efficient || 'empty'}, capable ${seats.capable || 'empty'}; ` +
    `tools: ${tools.join(', ') || 'none'}`
  );
}

function twinLine({ status, detail }: Pick<TwinView, 'status' | 'detail'>): string {
  return `the agent with no shell, on the host: ${status}${detail ? `, ${detail}` : ''}`;
}

function pieceLine({ name, status, detail }: PieceView): string {
  return `piece ${name}: ${status}${detail ? `, ${detail}` : ''}`;
}

function routingLine(model: string): string {
  return `routing: Switchyard routed the turn to ${model} (x-model-router-selected-model)`;
}

function exportLine({ status, step, url, error }: ExportView): string {
  const said = [status, step, url, error].filter((part) => part).join(', ');
  return said === '' ? 'take-home' : `take-home: ${said}`;
}

function runLine({ n, card }: RunInfo): string {
  return `run ${n}: ${card || 'typed text'}`;
}

// The seal's steps in the order the backend takes them, each with its words: the pieces panel's
// own list (content/pieces.ts, SEAL_STEPS), whose row says the same words after "Applying: ".
// One list, read here and kept nowhere else, so that a step the backend gains is said in both
// places or in neither.
//
// The sandbox's own steps come first (shellblocks/server/shell.py, seal), and at the end of the
// last of them, `chat`, the sandbox is up. The piece flow's seal goes on from there with steps
// of its own (shellblocks/server/asyougo.py, seal: the tools' keys taken out, the conversation
// carried in, the to-do list uploaded), which the sandbox says while it is up.
const SEAL_STEPS = [...SEAL_WORDS.keys()];
const UP_AFTER = SEAL_STEPS.indexOf('chat');

function stepLine(step: string): string {
  return `step ${step}: ${SEAL_WORDS.get(step) ?? step}`;
}

// Whether a step is one the seal takes once the sandbox is up.
function afterUp(step: string): boolean {
  return SEAL_STEPS.indexOf(step) > UP_AFTER;
}

// The steps a seal has reached once it is at `step`. One the order does not know stands alone.
function stepsTo(step: string): string[] {
  if (step === '') return [];
  const at = SEAL_STEPS.indexOf(step);
  return at === -1 ? [step] : SEAL_STEPS.slice(0, at + 1);
}

// The steps the sandbox's seal has been through, as far as its view says: those up to its step
// while it seals or where it failed; once it is up, every step that made it, and of the steps a
// seal takes after that, those up to the one it is at; and none otherwise.
function stepsReached({ status, step }: Pick<SandboxView, 'status' | 'step'>): string[] {
  if (status === 'ready') return afterUp(step) ? stepsTo(step) : SEAL_STEPS.slice(0, UP_AFTER + 1);
  return status === 'sealing' || status === 'failed' ? stepsTo(step) : [];
}

// Seconds, as the strip says them: to a tenth under ten, whole from there.
function seconds(s: number): string {
  return `${s < 10 ? s.toFixed(1) : Math.round(s)} s`;
}

function upLine(name: string | null, { seal_seconds, policy_version }: SandboxView): string {
  const took = seal_seconds == null ? '' : `, in ${seconds(seal_seconds)}`;
  return `${name} is up${took}${policy_version ? `, policy v${policy_version}` : ''}`;
}

function failedLine(step: string): string {
  return `the sandbox failed at its ${step || 'first'} step`;
}

// The workspace the backend's commands name, read off the artifact of one that names it.
function workspaceOf(artifacts: Record<string, string>): string | null {
  const named = /--workspace (\S+)/.exec(artifacts.approver || artifacts.sandbox || '');
  return named === null ? null : named[1];
}

function scoped(workspace: string | null): string {
  return workspace === null ? '' : ` --workspace ${workspace}`;
}

function followLine(name: string, workspace: string | null): string {
  return `openshell logs ${name} --tail --source all${scoped(workspace)} &`;
}

function deleteLine(name: string, workspace: string | null): string {
  return `openshell sandbox delete ${name}${scoped(workspace)}`;
}

// What a line of the feed is in the strip: a line of the sandbox's log, raw; what the shell says
// of the models, which no log line says; or nothing, for a line that the backend wrote itself.
function feedRows({ event, layer, sentence }: FeedItem): TechRow[] {
  if (LOG_HEAD.test(event.raw)) return [logRow(event.raw)];
  if (layer === 'inference' && event.kind === 'info') return notes(`the shell: ${sentence}`);
  return [];
}

// What an answer said, in a few words: the phase a move left the session in, the message a chat
// began, or the line of a refusal, or of a piece. An answer that says none of them says nothing,
// unless it is a refusal: then its first 140 characters.
function said(status: number, text: string): string {
  let reply: Record<string, unknown> | null = null;
  try {
    const parsed: unknown = JSON.parse(text);
    if (typeof parsed === 'object' && parsed !== null) reply = parsed as Record<string, unknown>;
  } catch {
    // Not JSON, or an answer too long to have been kept whole (client.ts): it says nothing here.
  }
  const piece = reply?.piece as { status?: unknown } | undefined;
  const line =
    reply?.phase ||
    (reply?.message_id ? `message ${String(reply.message_id).slice(0, 8)}` : reply?.detail) ||
    piece?.status;
  if (typeof line === 'string' && line !== '') return ` ${line}`;
  return status >= 400 && text !== '' ? ` ${text.slice(0, 140)}` : '';
}

// The line for a call this page made: what it sent, and what the backend answered.
function pageLine({ method, path, body, status, text }: ApiCall): string {
  const sent = body === undefined ? '' : ` ${JSON.stringify(body)}`;
  return `page: ${method} /api${path}${sent} -> ${status}${said(status, text)}`;
}

// What the strip opens with: the session as `base` has it. Its line; the seats and tools; the
// agent with no shell, once it has been started; the sandbox, by its create as its artifact has
// it, the steps its seal has reached, with the log the backend follows from the step that starts
// it, how it came up, with the steps a seal has taken since, or where it failed, or by its
// delete; the piece asked for last; the model of a turn under way; and the take-home.
function openingRows(base: SessionView): TechRow[] {
  const rows = [...notes(sessionLine(base)), ...notes(seatsLine(base.selection))];
  if (base.twin.status !== 'stopped') rows.push(...notes(twinLine(base.twin)));

  const { name, status, step, piece } = base.sandbox;
  const workspace = workspaceOf(base.artifacts);
  if (name !== null && status === 'deleting') rows.push(command(deleteLine(name, workspace)));
  if (name !== null && status !== 'deleting' && status !== 'none') {
    const create = base.artifacts.sandbox;
    if (create) rows.push(command(create.replace('sb-<id>', name)));
    for (const reached of stepsReached(base.sandbox)) {
      rows.push(...notes(stepLine(reached)));
      if (reached === 'logs') rows.push(command(followLine(name, workspace)));
      // It is up at the end of the last step that makes it, before any that a seal takes after.
      if (status === 'ready' && SEAL_STEPS.indexOf(reached) === UP_AFTER) {
        rows.push(...notes(upLine(name, base.sandbox)));
      }
    }
    if (status === 'failed') rows.push(...notes(failedLine(step)));
  }
  if (piece !== null) rows.push(...notes(pieceLine(piece)));
  if (base.routing.shell) rows.push(...notes(routingLine(base.routing.shell)));
  if (base.export.status !== 'none') rows.push(...notes(exportLine(base.export)));
  return rows;
}

// What the strip has said of the sandbox so far, which says whether an event has a line to add:
// the sandbox as the last event had it, its name and the workspace its commands name, whether the
// log is being followed, the piece said last, and the artifacts as they stand.
type Said = {
  sandbox: Partial<SandboxView>;
  name: string | null;
  workspace: string | null;
  following: boolean;
  piece: string;
  artifacts: Record<string, string>;
};

// A piece as it was said: another name, status or detail is a line of its own.
function pieceKey({ name, status, detail }: PieceView): string {
  return `${name}|${status}|${detail || ''}`;
}

// What the opening has said of `base`.
function saidOf(base: SessionView): Said {
  const { name, piece } = base.sandbox;
  return {
    sandbox: { ...base.sandbox },
    name,
    workspace: workspaceOf(base.artifacts),
    following: name !== null && stepsReached(base.sandbox).includes('logs'),
    piece: piece === null ? '' : pieceKey(piece),
    artifacts: base.artifacts,
  };
}

// The lines for the sandbox as an event has it, `now`, against what was said so far: its create
// when it is named, each new step of its seal, the log the backend follows from the step that
// starts it, that it is up, each step a seal takes after that, each policy that loads after,
// where it failed, and its delete.
function sandboxRows(told: Said, now: SandboxView): TechRow[] {
  const rows: TechRow[] = [];
  const before = told.sandbox;
  const name = now.name || told.name;
  if (now.name && now.status === 'sealing' && now.name !== before.name) {
    told.name = now.name;
    told.workspace = workspaceOf(told.artifacts) ?? told.workspace;
    const create = told.artifacts.sandbox;
    if (create) rows.push(command(create.replace('sb-<id>', now.name)));
  }
  // A new step of the seal: one that makes the sandbox, said while it seals, or one that a
  // seal takes once the sandbox is up, said after the line that says it is.
  const stepped = Boolean(now.step) && now.step !== before.step;
  if (now.status === 'sealing' && stepped) rows.push(...notes(stepLine(now.step)));
  if (now.status === 'sealing' && now.step === 'logs' && name && !told.following) {
    told.following = true;
    rows.push(command(followLine(name, told.workspace)));
  }
  if (now.status === 'ready' && before.status !== 'ready') rows.push(...notes(upLine(name, now)));
  if (now.status === 'ready' && stepped && afterUp(now.step)) {
    rows.push(...notes(stepLine(now.step)));
  }
  if (
    now.status === 'ready' &&
    before.status === 'ready' &&
    now.policy_version != null &&
    now.policy_version !== before.policy_version
  ) {
    rows.push(...notes(`${name}: policy v${now.policy_version} is loaded`));
  }
  if (now.status === 'failed' && before.status !== 'failed') {
    rows.push(...notes(failedLine(now.step)));
  }
  if (now.status === 'deleting' && before.status !== 'deleting' && name) {
    rows.push(command(deleteLine(name, told.workspace)));
  }
  if (now.status === 'none' && before.status && before.status !== 'none') {
    told.name = null;
    told.following = false;
  }
  told.sandbox = { ...before, ...now };
  return rows;
}

// The line for a piece an event carries, if it is not as it was said last.
function pieceRows(told: Said, piece: PieceView | null | undefined): TechRow[] {
  if (!piece || !piece.name) return [];
  const key = pieceKey(piece);
  if (key === told.piece) return [];
  told.piece = key;
  return notes(pieceLine(piece));
}

// The lines for one event of the backend's, after the session's first snapshot. A line of the
// feed and a run are not among them: the strip lists those once each, whichever of the view and
// the events brought them (technicalRows).
function eventRows(told: Said, { type, data }: TechEvent): TechRow[] {
  if (typeof data !== 'object' || data === null) return [];
  const carried = data as { artifacts?: Record<string, string>; piece?: PieceView | null };
  if (carried.artifacts) told.artifacts = carried.artifacts;
  const rows: TechRow[] = [];
  switch (type) {
    case 'snapshot': {
      // The stream came back, and the page took the session anew: its line, and what the page
      // missed of the sandbox and its piece meanwhile.
      const view = data as SessionView;
      rows.push(...notes(sessionLine(view)));
      rows.push(...sandboxRows(told, view.sandbox), ...pieceRows(told, view.sandbox.piece));
      told.name = view.sandbox.name;
      told.workspace = workspaceOf(view.artifacts) ?? told.workspace;
      break;
    }
    case 'phase': {
      const { phase, from } = data as { phase: string; from?: string };
      rows.push(...notes(`phase ${from || ''} -> ${phase}`));
      break;
    }
    case 'selection':
      rows.push(...notes(seatsLine((data as { selection: Selection }).selection)));
      break;
    case 'twin': {
      const { status, detail = '' } = data as Partial<TwinView>;
      if (status) rows.push(...notes(twinLine({ status, detail })));
      break;
    }
    case 'sandbox':
      rows.push(...sandboxRows(told, data as SandboxView));
      break;
    case 'routing': {
      const { target, model } = data as { target: string; model: string | null };
      if (target === 'shell' && model) rows.push(...notes(routingLine(model)));
      break;
    }
    case 'export':
      rows.push(...notes(exportLine(data as ExportView)));
      break;
    case 'notice': {
      const { text, level } = data as { text: string; level: string };
      rows.push(...notes(`${level}: ${text}`));
      break;
    }
  }
  if (type !== 'snapshot') rows.push(...pieceRows(told, carried.piece));
  return rows;
}

// Rows with their moment, in seconds since the epoch, by which the strip orders them.
type Timed = { at: number; rows: TechRow[] };

// The strip for the session `view` shows: at most 200 rows, the newest.
//
// `events` are the backend's events the page has kept, which begin with the snapshot that brought
// this session to the page. The strip opens with the session as that snapshot had it; with no
// such snapshot, as when the events are another session's, with the session as `view` has it
// now. Then come the lines that have a moment, in the order of their moments: each event after
// the snapshot, when it arrived; each call of the page's since the snapshot, when it was
// answered; each run of the shell's agent, when it began; each line of the feed, at its own time.
// A run and a line of the feed are listed once each, whether the snapshot, an event or the view
// brought them: the view keeps the newest two hundred lines of the feed, and the events may hold
// older ones.
//
// An event's moment and a call's are this browser's clock's, and a log line's and a run's are
// the backend's: on the kiosk they are one clock.
export function technicalRows(
  view: SessionView,
  calls: readonly ApiCall[],
  events: readonly TechEvent[],
): TechRow[] {
  const [first] = events;
  const taken =
    first !== undefined && first.type === 'snapshot' && (first.data as SessionView).id === view.id;
  const base = taken ? (first.data as SessionView) : view;
  const since = taken ? first.at : -Infinity;

  const timed: Timed[] = [];
  const feed = new Map<string, FeedItem>();
  const runs = new Map<number, RunInfo>();
  const hold = (items: readonly FeedItem[], begun: readonly RunInfo[]) => {
    for (const item of items) if (!feed.has(item.id)) feed.set(item.id, item);
    for (const run of begun) if (!runs.has(run.n)) runs.set(run.n, run);
  };

  hold(base.feed, base.runs);
  const told = saidOf(base);
  for (const event of taken ? events.slice(1) : []) {
    timed.push({ at: event.at / 1000, rows: eventRows(told, event) });
    if (event.type === 'feed') hold([event.data as FeedItem], []);
    if (event.type === 'run') hold([], [event.data as RunInfo]);
    if (event.type === 'snapshot') {
      const again = event.data as SessionView;
      hold(again.feed, again.runs);
    }
  }
  hold(view.feed, view.runs);

  for (const call of calls) {
    if (call.at >= since) timed.push({ at: call.at / 1000, rows: notes(pageLine(call)) });
  }
  for (const run of runs.values()) timed.push({ at: run.started, rows: notes(runLine(run)) });
  for (const item of feed.values()) timed.push({ at: item.event.ts, rows: feedRows(item) });

  // By their moments, those of one moment in the order they were added.
  const body = timed
    .sort((a, b) => (a.at === b.at ? 0 : a.at < b.at ? -1 : 1))
    .flatMap(({ rows }) => rows);
  return [...notes(INTRO), ...openingRows(base), ...body].slice(-ROWS_KEPT);
}
