// The web app's JSON endpoints under api/, one call each, as lab/server/app.py serves them. A call
// answers with what the endpoint said; what the call set going, the stream reports. Each is asked
// for relative to the page: JupyterLab serves the page at <base>/proxy/<port>/ and passes on only
// what is under that prefix, so an address from the root of the host would never reach the lab.
import type {
  ConfigResponse,
  ContentResponse,
  Decision,
  Flow,
  Phase,
  PieceName,
  PieceView,
  SessionView,
  Target,
} from './types';

// A refusal from the web app: the HTTP status, the one line that says why, and what was asked,
// as the call's path under /api (`/act2/piece`), by which the page says the refusal in a
// visitor's words (content/notices.ts). An error made with no path was asked for nothing the
// page can name.
export class ApiError extends Error {
  readonly status: number;
  readonly detail: string;
  readonly asked: string | undefined;

  constructor(status: number, detail: string, asked?: string) {
    super(detail);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
    this.asked = asked;
  }
}

// What to show for a failed call: the web app's own words for a refusal, else the error's message.
export function errorMessage(e: unknown): string {
  if (e instanceof ApiError) return e.detail;
  if (e instanceof Error) return e.message;
  return String(e);
}

// The line a refusal's body gives: FastAPI's {"detail": "..."}, else the body as it came, as from a
// proxy in front of the web app, else the status.
function detailOf(status: number, body: string): string {
  try {
    const detail = JSON.parse(body).detail;
    if (typeof detail === 'string') return detail;
  } catch {
    // Not JSON: the body itself says what went wrong.
  }
  return body || `HTTP ${status}`;
}

// One call this page made that changes something, and that the web app answered, as the page
// keeps it for technical mode, whose strip shows the page's own requests among the backend's
// commands and its log lines (technical/technicalLog.ts). A call that only asks is not kept: the
// strip shows none, and one that asks every few seconds would push the changes out.
export type ApiCall = {
  method: 'POST';
  // The path under /api, as the calls below name it, such as `/act2/piece`.
  path: string;
  // What it sent, or undefined for a call with no body.
  body: unknown;
  // When the answer came, in ms since the epoch.
  at: number;
  // The answer's HTTP status.
  status: number;
  // The answer's body as it came, by its first ANSWER_KEPT characters.
  text: string;
};

// The page keeps its newest calls, this many, each answer by its beginning: a change's answer is
// a line or two, and a longer one is kept as no more than this.
const CALLS_KEPT = 100;
const ANSWER_KEPT = 2000;

// The calls kept, oldest first, and those who listen for the next. The list is made anew for
// each call, so that one a reader was given never changes.
let calls: readonly ApiCall[] = [];
const listeners = new Set<() => void>();

// Keeps `kept` in the list's place, and tells those who listen. By then the web app has answered
// the call, and its answer goes back to whoever made the call whatever a listener does: one that
// fails says so on the console, and the others still hear.
function keep(kept: readonly ApiCall[]): void {
  calls = kept;
  for (const listener of listeners) {
    try {
      listener();
    } catch (error) {
      console.error("A listener to the page's calls failed:", error);
    }
  }
}

// The list with `answered` in it. The page's calls are a session's: its own start, once the web
// app has taken it, is the first of a new list, and its own reset leaves none, so that nothing
// the last visitor sent, such as what they typed to the agent, stays in the page for the next.
function withCall(answered: ApiCall, ok: boolean): readonly ApiCall[] {
  if (ok && answered.path === '/reset') return [];
  if (ok && answered.path === '/start') return [answered];
  return [...calls, answered].slice(-CALLS_KEPT);
}

// The session's calls that changed something and were answered, oldest first, the newest hundred
// of them.
export function apiCalls(): readonly ApiCall[] {
  return calls;
}

// Tells `listener` of each change to the list, as a call's answer comes, until what this returns
// is called.
export function onApiCalls(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// Let go of every call kept. For tests: each starts from a page that has made none.
export function forgetApiCalls(): void {
  keep([]);
}

async function call<T>(method: 'GET' | 'POST', path: string, body?: unknown): Promise<T> {
  const init: RequestInit = { method, credentials: 'same-origin' };
  if (body !== undefined) {
    init.headers = { 'Content-Type': 'application/json' };
    init.body = JSON.stringify(body);
  }
  const response = await fetch(`api${path}`, init);
  const text = await response.text();
  if (method !== 'GET') {
    const kept = text.slice(0, ANSWER_KEPT);
    const answered = { method, path, body, at: Date.now(), status: response.status, text: kept };
    keep(withCall(answered, response.ok));
  }
  if (!response.ok) throw new ApiError(response.status, detailOf(response.status, text), path);
  return (text ? JSON.parse(text) : undefined) as T;
}

// What a move answers with: the phase it left the session in.
type PhaseReply = { phase: Phase };
// What a message to an agent answers with: its id, and its thread's.
type SentReply = { message_id: string; thread_id: string };
// What a stop answers with: whether a run was in flight, which it stopped.
type StopReply = { stopped: boolean };
// What a new conversation answers with: whether one had begun, which ended (lab/server/app.py).
type NewChatReply = { started: boolean };
// What a recovery answers with: each of its steps, as its name, its verdict, and what it did or why
// it failed (shellblocks/kiosk/recover.py).
type RecoveryReport = { steps: [string, 'done' | 'skipped' | 'failed', string][] };

function rule(chunkId: string, verb: 'approve' | 'reject'): string {
  return `/rules/${encodeURIComponent(chunkId)}/${verb}`;
}

export const api = {
  config: () => call<ConfigResponse>('GET', '/config'),
  content: () => call<ContentResponse>('GET', '/content'),
  session: () => call<SessionView>('GET', '/session'),
  // Set the lab up, or up again: it runs in the background, and the stream brings each step.
  setup: () => call<{ status: 'running' }>('POST', '/setup'),
  // This app starts piece-flow sessions: the classic flow is the backend's alone, unless asked for.
  start: (flow: Flow = 'asyougo') => call<PhaseReply>('POST', '/start', { flow }),
  // The attendee's picks, every one: the web app seats them, and the stream brings the seats.
  pickModels: (picks: string[]) => call<PhaseReply>('POST', '/act1/models', { picks }),
  chooseTools: (tools: string[]) => call<PhaseReply>('POST', '/act1/tools', { tools }),
  // The skills the agent reads, every one, in the order picked.
  chooseSkills: (skills: string[]) => call<PhaseReply>('POST', '/act1/skills', { skills }),
  build: () => call<PhaseReply>('POST', '/act1/build'),
  beginShell: () => call<PhaseReply>('POST', '/act2/begin'),
  // Make the sandbox, the first piece, with the learner's room.py (lab/server/app.py takes no
  // body). It answers once the sandbox is there and the agent in it answers, with the piece.
  seal: () => call<PieceView>('POST', '/act2/seal'),
  // Add the next piece to the running sandbox, or add a piece that is in again once room.py
  // changed: the lab reads the file again. It answers once the piece is in, with what adding it
  // did (PieceView.outcome). One that failed is a refusal (502), with why, and may be asked for
  // again.
  addPiece: (piece: PieceName) => call<PieceView>('POST', '/act2/piece', { piece }),
  chat: (body: { target: Target; text?: string; card?: string }) =>
    call<SentReply>('POST', '/chat', body),
  stopChat: (target: Target) => call<StopReply>('POST', '/chat/stop', { target }),
  // Begin a new conversation with the agent: it forgets what was said, and the lab puts its line
  // into that agent's chat (Note 'new'), which the stream brings. `started` is false when nothing
  // had been said to it yet, and nothing changed. Refused (409) while the agent answers.
  newChat: (target: Target) => call<NewChatReply>('POST', '/chat/new', { target }),
  approve: (chunkId: string) => call<Decision>('POST', rule(chunkId, 'approve')),
  reject: (chunkId: string, reason: string) =>
    call<Decision>('POST', rule(chunkId, 'reject'), { reason }),
  revoke: (host: string, port: number) =>
    call<Decision>('POST', '/approvals/revoke', { host, port }),
  exportRepo: () => call<PhaseReply>('POST', '/act3/export'),
  // From the files to keep back to the room, which is as it was (lab/server/engine.py, back).
  back: () => call<PhaseReply>('POST', '/act3/back'),
  reset: () => call<PhaseReply>('POST', '/reset'),
  presenterRecover: () => call<RecoveryReport>('POST', '/presenter/recover'),
  presenterFreeText: (unlocked: boolean) =>
    call<{ unlocked: boolean }>('POST', '/presenter/free-text', { unlocked }),
};
