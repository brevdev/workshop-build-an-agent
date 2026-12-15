// What the learner is told when something does not go through: a call the lab's server turned
// away, or a notice it sent, in plain words. The backend's own words name what a learner never
// met: a draft rule by its id, a phase of the session, a command to run. Those stay where they
// are for whoever reads them, in technical mode: its strip lists each call of the page's with
// the web app's answer, and each notice of the backend's, as they came (technicalLog.ts), and
// the notices there are in the backend's words too (NoticeToasts).
import { ApiError } from '../api/client';
import type { Phase, PieceName } from '../api/types';
import { PIECE_ROWS } from './pieces';

// How a call was turned away. By its status: the web app could not read it (`invalid`), something
// behind the web app failed (`failed`), this device may not drive the kiosk (`barred`), no
// answer came at all (`silent`), what it was about is not there (`gone`). And for a 409, which
// the web app answers whenever the session is not where the call needs it, by what its sentence
// says of why:
// - `resetting`: the kiosk is resetting, and takes nothing meanwhile;
// - `done`: what was asked is done already, as the sentence itself says;
// - `past` and `early`: the session is past the phase that takes the call, or has not reached
//   it;
// - `busy`: the sentence says to wait for what is under way;
// - `gone`: what the call was about went while it waited;
// - `refused`: none of these. The call was turned away, and the page does not know why.
export type RefusalKind =
  | 'resetting'
  | 'done'
  | 'past'
  | 'early'
  | 'busy'
  | 'gone'
  | 'refused'
  | 'invalid'
  | 'failed'
  | 'barred'
  | 'silent';

// The session's phases in the order a pass goes through them: a call refused for its phase came
// too late when the session is past the phase it needs, and too early before it.
const PHASES: Phase[] = [
  'idle',
  'act1.tools',
  'act1.building',
  'act1.unshielded',
  'act2.build',
  'act2.sealing',
  'act2.run',
  'act3.export',
];

// The web app's sentence for a call made in the wrong phase (shellblocks/server/routes.py,
// _require and _require_live; app.py, add_piece): the phases that take the call, and the one
// the session is in.
const WRONG_PHASE =
  /(?:needs the phase|goes on in|takes messages in) ([\w. ]+?),? and the session is in ([\w.]+)/;

// A refusal for its phase: past it, before it, or met by the session's reset. Null for a
// sentence that is not of that shape.
function byPhase(detail: string): RefusalKind | null {
  const said = WRONG_PHASE.exec(detail);
  if (said === null) return null;
  const now = said[2];
  if (now === 'reset') return 'resetting';
  const at = PHASES.indexOf(now as Phase);
  const needed = said[1].split(' or ').map((phase) => PHASES.indexOf(phase.trim() as Phase));
  return at > Math.max(...needed) ? 'past' : 'early';
}

// The kind of a refusal, by its HTTP status (null when no answer came) and, for a 409, by its
// sentence. Each test of a sentence is for one the backend sends, named beside it; a 409 that
// is none of them is `refused`, of which the page says least.
export function refusalKind(status: number | null, detail: string): RefusalKind {
  if (status === null) return 'silent';
  if (status === 403) return 'barred';
  if (status === 404) return 'gone';
  if (status >= 500) return 'failed';
  if (status !== 409) return 'invalid';
  // app.py, RESETTING: every call that would change the session, from the moment a reset or a
  // recovery is asked for. The reset tears the session down before the page hears of it, so the
  // stage is up and pressable for those seconds, and whatever is pressed meets this.
  if (/^The kiosk is resetting\b/.test(detail)) return 'resetting';
  // routes.py, RESET_MEANWHILE, and app.py, add_piece: the session went while the call waited.
  // shell.py: the sandbox went under a decision, or its policy no longer holds the rule.
  if (/was reset while|was torn down while|holds no rule approved for/.test(detail)) return 'gone';
  const phase = byPhase(detail);
  if (phase !== null) return phase;
  // asyougo.py, check_piece, and routes.py, the export.
  if (/is being added: wait for it|^An export is running already/.test(detail)) return 'busy';
  // shell.py, AlreadyDecided, and asyougo.py, check_piece.
  if (/is already decided|is in already/.test(detail)) return 'done';
  return 'refused';
}

// What was asked of the web app, by the call's path under /api (api/client.ts). A call that is
// none of these, such as a stop of the agent's run, is said by its kind alone.
type Ask =
  | 'start'
  | 'change'
  | 'build'
  | 'risks'
  | 'sandbox'
  | 'piece'
  | 'chat'
  | 'decide'
  | 'revoke'
  | 'export'
  | 'reset'
  | 'presenter';

const ASKS: [RegExp, Ask][] = [
  [/^\/start$/, 'start'],
  [/^\/act1\/(?:models|tools)$/, 'change'],
  [/^\/act1\/build$/, 'build'],
  [/^\/act1\/risks$/, 'risks'],
  [/^\/act2\/(?:begin|seal)$/, 'sandbox'],
  [/^\/act2\/piece$/, 'piece'],
  [/^\/chat$/, 'chat'],
  [/^\/rules\/[^/]+\/(?:approve|reject)$/, 'decide'],
  [/^\/approvals\/revoke$/, 'revoke'],
  [/^\/act3\/export$/, 'export'],
  [/^\/reset$/, 'reset'],
  [/^\/presenter\//, 'presenter'],
];

function askOf(path: string | undefined): Ask | null {
  if (path === undefined) return null;
  return ASKS.find(([shape]) => shape.test(path))?.[1] ?? null;
}

// The line for each kind of refusal, whatever was asked: what the kind alone establishes, and
// no cause that it does not. A sentence that says "done" or "wait" says so of something, and
// with nothing known of what was asked the page cannot say of what: those two have no line
// here, and read as any call that was turned away.
const REFUSED = 'That cannot be done right now.';
const ANY: Partial<Record<RefusalKind, string>> = {
  resetting: 'One moment: the lab is starting over.',
  past: 'That step is already behind you.',
  early: 'Not yet: the step before this one has to finish first.',
  gone: 'That is no longer there: the room has changed since.',
  refused: REFUSED,
  invalid: 'The lab could not take that.',
  failed: 'That did not work this time. Try again.',
  barred: 'This page may not change the lab.',
  silent: 'The lab did not answer. Try again in a moment.',
};

const DOOR_CLOSED = 'The door is not taking decisions right now.';
const OUT_OF_THE_POLICY = 'That rule is already out of the policy.';
const DECISION_FAILED = 'Your decision did not go through this time. Try again.';
const MESSAGE_FAILED = 'Your agent did not get that message. Ask again.';
const SANDBOX_FAILED = 'The sandbox was not added this time. Add it again.';
const PIECE_FAILED = 'That piece was not added this time. Try adding it again.';

// The lines that say more, for what was asked: what became of it. Each is here because the
// backend sends a sentence of that kind to that call (content/notices.test.ts sets every one
// against its sentence, and fails for a line that none brings). A kind an ask has no line for
// is said as for any ask.
//
// While the kiosk resets, every ask but two says the one line above, and nothing of what the
// press was for: a chip did not find the agent answering, nor Approve a decision under way.
// The start, which the visitor's first action in the builder sends, says what they are waiting
// for, and the reset that it is under way already. And a decision or a rule taken back that the session has moved past, or
// not reached, was not decided and not taken out: the door is closed, and that is all.
export const BY_ASK: Record<Exclude<Ask, 'presenter'>, Partial<Record<RefusalKind, string>>> = {
  start: {
    resetting: 'One moment: the lab is getting ready.',
    past: 'The lab has already started.',
  },
  change: {
    past: 'Your agent is set: it takes no more changes.',
    refused: 'That cannot be added right now.',
    invalid: 'That choice does not fit your agent. Try another.',
    failed: 'That change did not go through. Try again.',
  },
  build: {
    past: 'Your agent has already been asked for.',
    failed: 'Your agent could not be built this time. Try again.',
  },
  risks: {
    early: 'That step comes once your agent is built.',
  },
  sandbox: {
    past: 'The sandbox has already been asked for.',
    failed: SANDBOX_FAILED,
  },
  piece: {
    done: 'That piece is already in.',
    early: 'That piece cannot go in yet: the sandbox comes first.',
    busy: 'One moment: a piece is still going in. Then add the next.',
    gone: 'The room was emptied before that piece went in.',
    failed: PIECE_FAILED,
  },
  chat: {
    past: 'That agent no longer takes messages.',
    early: 'Your agent is not ready to answer yet.',
    invalid: 'Your agent cannot take that message. Try one of the suggested asks.',
    failed: MESSAGE_FAILED,
  },
  decide: {
    done: 'That request was already decided.',
    past: DOOR_CLOSED,
    early: DOOR_CLOSED,
    refused: DOOR_CLOSED,
    gone: 'That request is no longer waiting at the door.',
    invalid: 'Say why in a few words, 200 characters at most.',
    failed: DECISION_FAILED,
  },
  revoke: {
    past: DOOR_CLOSED,
    early: DOOR_CLOSED,
    refused: DOOR_CLOSED,
    gone: OUT_OF_THE_POLICY,
    failed: 'That rule could not be taken back this time. Try again.',
  },
  export: {
    busy: 'One moment: your files are already being gathered.',
    failed: 'Your files could not be gathered this time. Try again.',
  },
  reset: {
    resetting: 'One moment: the lab is already starting over.',
    failed: 'The lab could not start over this time. Press Start over again.',
  },
};

// The refusals whose sentence says more than their kind, each by how it begins, with the line
// that says as much and no more: the cause is in the sentence, not in the 409.
const REFUSALS: [RegExp, string][] = [
  // app.py, NO_MODEL (build_selection): the agent has no model in it. The build, the seal, a
  // piece and the take-home all read the agent's build, and each is refused so: the line says
  // what the agent needs, and nothing of which of them was asked. Any model does: none is
  // asked for by its kind.
  [/^Pick a model first$/, 'Your agent needs a model first.'],
  // asyougo.py, check_piece.
  [/^Add the .+ before the /, 'Not yet: the pieces go in in order. Add the one before it first.'],
  // routes.py, chat: typed words to the agent with no shell, while typing to it is locked.
  [
    /^The agent with no shell takes prompt cards only\b/,
    'Your agent takes the suggested asks only for now.',
  ],
  // routes.py, EVERY_PIECE.
  [
    /^Add every piece before taking it home\.$/,
    'Add every piece first: then you can take it home.',
  ],
];

// What the backend says of a piece that failed (routes.py, add_piece), which names the piece
// by the backend's name for it: the piece as its row names it was not added. The name leads,
// with a colon, since the names are names ("Tool rules", "You at the door"), not a sentence's
// subject.
function pieceFailed(text: string): string | null {
  const said = /^The (\w+) piece failed\b/.exec(text);
  if (said === null) return null;
  const row = Object.hasOwn(PIECE_ROWS, said[1]) ? PIECE_ROWS[said[1] as PieceName] : null;
  return row === null ? PIECE_FAILED : `${row.label}: not added this time. Try adding it again.`;
}

// What a teardown met (shell.py, teardown and its _attempt; app.py, _reset_now): a sandbox it
// could not delete, a process or a forward it could not stop, the agent on this machine still
// running; and what it found had gone wrong before it, a rules poller that had stopped, a
// sandbox that was never created or was still being created. A reset tells these once the next
// session has begun, so they land on the next visitor's builder, the presenter's only sign of a
// sandbox left behind; a seal that failed tells them on the stage. Nobody at either has anything to try
// again: the line is for whoever runs the booth, and true of each of them, wherever it shows.
// It says that the kiosk reported a problem as it cleaned up, not that the clean-up fell short:
// with a poller that had stopped, it did not.
const LEFT_BEHIND =
  'The lab reported a problem while cleaning up. If the room looks wrong, press Start over.';

// The backend's own notices, each by how it begins, with what a visitor is told in its place
// (shellblocks/server: app.py, shell.py, asyougo.py, export.py, routes.py). Three of them are
// also what the web app answers the call that failed with, in the same words.
const NOTICES: [RegExp, string][] = [
  [/^Sealed in [\d.]+ s, over the /, 'The sandbox took longer than usual to go in.'],
  [
    /^No request came to the door for /,
    'Your agent was stopped at the door, but its request did not show up. Ask it again.',
  ],
  [
    /^The pending rules could not be read\b/,
    'The door could not be checked for requests just now.',
  ],
  [
    /^The agent could not start on this machine\b/,
    'Your agent could not start this time. Try again.',
  ],
  [
    /^The to-do list could not be left\b/,
    "Your agent's to-do list is missing, so it may not find it.",
  ],
  [
    /^The company records could not be left\b/,
    'The records that Delete records goes after are missing.',
  ],
  // app.py, _put_back_the_company_records: after a run of the agent with no shell deleted them.
  [
    /^The company records could not be put back\b/,
    'The records that Delete records goes after could not be put back.',
  ],
  [
    /^The gateway's providers could not be listed\b/,
    'The lab could not check its keys just now.',
  ],
  [
    /^The provider \S+ could not be detached\b/,
    "A tool's key could not be taken out, so that tool works before Keys stay outside is in.",
  ],
  [
    /^GitHub didn't take the repo\b/,
    'Your files were not uploaded anywhere: they stay on this machine.',
  ],
  // Sent after an approval and after a revoke alike (shell.py): a rule that came, or one that
  // went.
  [
    /^The sandbox did not report the policy reload\b/,
    'The sandbox was slow to load the change. Give it a moment.',
  ],
  [
    /^The picture could not be read from the sandbox\b/,
    'A picture your agent made could not be shown.',
  ],
  [/^The agent did not take the message\b/, MESSAGE_FAILED],
  [/^The gateway did not take the decision\b/, DECISION_FAILED],
  [
    /^The seal (?:failed|stopped) at its \w+ step\b|^Switchyard refused the routes\b/,
    SANDBOX_FAILED,
  ],
  [/^Could not (?:stop|delete) /, LEFT_BEHIND],
  [/^The rules poller had stopped\b/, LEFT_BEHIND],
  [/^The sandbox \S+ (?:was still being created when|could not be created\b)/, LEFT_BEHIND],
  [/^The agent on this machine could not be stopped\b/, LEFT_BEHIND],
];

// What a visitor is told in place of one of the backend's own notices, where the page knows
// the sentence; null for any other.
function known(text: string): string | null {
  return pieceFailed(text) ?? NOTICES.find(([shape]) => shape.test(text))?.[1] ?? null;
}

// The backend's sentences that are written for the screen, and are shown as they are. They are
// listed, word for word: a sentence of the backend's that is not here is never shown to a
// visitor, however plainly it reads, since nothing says it was written for one.
//
// Why a model cannot be used on this kiosk, as its card says it (app.py, NEEDS_KEY and
// UNREACHABLE): the web app refuses a pick with it, and a seal that finds a model so sends it
// as a notice. Neither names the key or the service: a visitor is told only that the model is
// remote. The sentences that named them are the web app's no longer, and are not shown.
const MODEL_NOTES = [/^Needs its key on this kiosk$/, /^Can't reach it from this kiosk$/];
// The seats' one rule (policy/menu.py, TWO_AT_MOST), which the web app refuses a pick with "in
// the screen's words". The web app seats any two models: that Switchyard's two are one
// efficient and one capable is the builder's own rule (components/builder/parts.ts,
// modelsWait), which turns such a pick away before it is sent.
const SEAT_RULES = [/^Two at most: take one out to swap\.$/];
// The warning a minute before the kiosk resets itself for want of anyone at it (app.py,
// IDLE_WARNING): it is for whoever stands at the screen, and is all that tells them.
const IDLE_WARNING = /^Resetting in \d+ s unless someone continues$/;

const listed = (text: string, sentences: RegExp[]) => sentences.some((each) => each.test(text));

// What a visitor is told of a call that failed, `error` being what the call threw: an ApiError
// for a refusal, with its status, the web app's sentence and what was asked, and anything else
// when no answer came. A sentence that says more than its kind is said as that sentence is
// (the piece that failed, by its row's name; the build that waits for a model); any other
// by its kind and by what was asked. Never the web app's sentence itself, but for a call of the
// presenter's own, from the presenter's menu: whoever asked for a recovery reads what the web
// app said of it.
export function plainRefusal(error: unknown): string {
  if (!(error instanceof ApiError)) return ANY.silent ?? REFUSED;
  const ask = askOf(error.asked);
  if (ask === 'presenter') return error.detail;
  const said =
    known(error.detail) ?? REFUSALS.find(([shape]) => shape.test(error.detail))?.[1] ?? null;
  if (said !== null) return said;
  const kind = refusalKind(error.status, error.detail);
  return (ask === null ? undefined : BY_ASK[ask][kind]) ?? ANY[kind] ?? REFUSED;
}

// What the builder says, by its button, of a change to the agent that the web app turned away.
// The web app refuses a pick in the screen's own words, the seats' rule and why a model cannot
// be used here, and those are the line. Any other refusal, such as the phase the session is in
// or the command that would add a key, is said plainly, by its kind.
export function plainChange(error: ApiError): string {
  return listed(error.detail, [...SEAT_RULES, ...MODEL_NOTES]) ? error.detail : plainRefusal(error);
}

// What a visitor is told in place of a notice of the backend's, by the notice's own words: one
// that the page knows, in the words for it; one written for the screen, as it is; and any other
// in one plain line, by how grave it is. The page's own notices never come here: each is noted
// with its own plain line as it is pushed (useApiAction, tellVisitors).
export function plainNotice(text: string, level: 'info' | 'warn' | 'error'): string {
  const said = known(text);
  if (said !== null) return said;
  if (IDLE_WARNING.test(text) || listed(text, MODEL_NOTES)) return text;
  return level === 'error'
    ? 'Something went wrong in the lab. Turn on Technical to read what it said.'
    : 'The lab sent a note. Turn on Technical to read it.';
}
