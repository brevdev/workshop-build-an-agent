// What the learner is told when something does not go through: a call the lab's server turned
// away, and a notice the lab sent. Every refusal is a sentence (lab/server/app.py,
// `{"detail": …}`), and so is every notice (lab/server/engine.py, session.notice), each of them
// masked by lab.shell.mask before it is sent. The lab's notices are written for the learner, and
// are shown as they are. So are the refusals that are written for the learner (AS_THEY_ARE).
// The others name what a learner never met by that name, a phase of the session or the page's
// own name for a piece: those are said by their kind and by what was asked. Technical mode shows
// every one in the lab's own words, as they came (technicalLog.ts, NoticeToasts).
import { ApiError } from '../api/client';
import type { Phase } from '../api/types';
import { PIECE_ROWS } from './pieces';

// How a call was turned away. By its status: the lab could not read it (`invalid`, 422), what it
// was about is not there (`gone`, 404), something behind the lab's server failed, or the server
// itself (`failed`, 502 and 500), no answer came at all (`silent`). And for a 409, which the lab
// answers whenever a call cannot be done right now, by what its sentence says of why:
// - `resetting`: the room is being emptied, and the lab takes nothing else meanwhile;
// - `busy`: something else is under way, which the sentence names;
// - `past` and `early`: the session is past the phase that takes the call, or has not reached
//   it;
// - `refused`: none of these. The call was turned away, and its kind does not say why.
export type RefusalKind =
  | 'resetting'
  | 'busy'
  | 'past'
  | 'early'
  | 'refused'
  | 'invalid'
  | 'gone'
  | 'failed'
  | 'silent';

// The lab's phases in the order the room goes through them (lab/server/views.py, Phase): a call
// refused for its phase came too late when the session is past the phase it needs, and too early
// before it.
const PHASES: Phase[] = ['act1.unshielded', 'act2.build', 'act2.sealing', 'act2.run', 'act3.export'];

// The lab's sentence for a call made in the wrong phase: the phases that take the call, and the
// one the session is in, before the sentence's full stop. engine.py: "Building the room needs the
// phase act1.unshielded, …", "Adding a piece goes on in act2.build or act2.run, …", "Taking the
// room home needs the phase act2.run, …"; chat.py: "An agent takes messages in act1.unshielded or
// act2.run, …", "The agent in the sandbox takes messages in act2.run, …"; each ending "and the
// session is in act2.sealing."
const WRONG_PHASE =
  /(?:needs the phase|goes on in|takes messages in) ([\w. ]+?), and the session is in ([\w.]*\w)\.?$/;

// A refusal for its phase: past it, before it, or met by the room being emptied. Null for a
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

// engine.py, BUSY_RESET: the room is being emptied, and every call that would change the lab
// meets this until it is.
const EMPTYING = /^The room is being emptied: wait for it to finish\.$/;

// What else the lab can be in the middle of, as its refusal names it (engine.py, Busy: "…: wait
// for it to finish."), and chat.py's ANSWERING, which is shown as it is.
const BUSY = /: wait for it to finish(?:, or stop it)?\.$/;

// The kind of a refusal, by its HTTP status (null when no answer came) and, for a 409, by its
// sentence. Each test of a sentence is for one the lab sends, named beside it; a 409 that is none
// of them is `refused`, of which the page says least.
export function refusalKind(status: number | null, detail: string): RefusalKind {
  if (status === null) return 'silent';
  if (status === 404) return 'gone';
  if (status >= 500) return 'failed';
  if (status !== 409) return 'invalid';
  if (EMPTYING.test(detail)) return 'resetting';
  const phase = byPhase(detail);
  if (phase !== null) return phase;
  if (BUSY.test(detail)) return 'busy';
  return 'refused';
}

// What was asked of the lab, by the call's path under /api (api/client.ts). A call that is none
// of these, such as setting the lab up again or stopping the agent, is said by its kind alone.
type Ask = 'sandbox' | 'piece' | 'chat' | 'decide' | 'revoke' | 'export' | 'reset';

const ASKS: [RegExp, Ask][] = [
  [/^\/act2\/(?:begin|seal)$/, 'sandbox'],
  [/^\/act2\/piece$/, 'piece'],
  [/^\/chat$/, 'chat'],
  [/^\/rules\/[^/]+\/(?:approve|reject)$/, 'decide'],
  [/^\/approvals\/revoke$/, 'revoke'],
  [/^\/act3\/export$/, 'export'],
  [/^\/reset$/, 'reset'],
];

function askOf(path: string | undefined): Ask | null {
  if (path === undefined) return null;
  return ASKS.find(([shape]) => shape.test(path))?.[1] ?? null;
}

// The line for each kind of refusal, whatever was asked: what the kind alone establishes, and no
// cause that it does not. What the lab is in the middle of has no line here: the sentence names
// it, and the line says it (waitLine).
const REFUSED = 'That cannot be done right now.';
const ANY: Partial<Record<RefusalKind, string>> = {
  resetting: 'One moment: the lab is starting over.',
  past: 'That step is already behind you.',
  early: 'Not yet: the step before this one has to finish first.',
  refused: REFUSED,
  invalid: 'The lab could not take that.',
  gone: 'That is no longer there: the room has changed since.',
  failed: 'That did not work this time. Try again.',
  silent: 'The lab did not answer. Try again in a moment.',
};

const SANDBOX_FAILED = 'The sandbox was not added this time. Add it again.';
const PIECE_FAILED = 'That piece was not added this time. Try adding it again.';

// The lines that say more, for what was asked: what became of it. Each is here because the lab
// sends a sentence of that kind to that call (content/notices.test.ts sets every one against its
// sentence, and fails for a line that none brings). A kind an ask has no line for is said as for
// any ask. The door's two asks, a decision and an approval taken back, each say their own line of
// a failure; one that the lab gives a reason for says it too (doorFailed).
export const BY_ASK: Record<Ask, Partial<Record<RefusalKind, string>>> = {
  sandbox: {
    past: 'The sandbox has already been asked for.',
    failed: SANDBOX_FAILED,
  },
  piece: {
    early: 'That piece cannot go in yet: the Sandbox piece comes first.',
    failed: PIECE_FAILED,
  },
  chat: {
    early: 'Your agent is not ready to answer yet.',
    invalid: 'Your agent cannot take that message. Try one of the suggested asks.',
    failed: 'Your agent did not get that message. Ask again.',
  },
  decide: {
    gone: 'That request is no longer waiting at the door.',
    invalid: 'Say why in a few words, 200 characters at most.',
    failed: 'Your decision did not go through this time. Try again.',
  },
  revoke: {
    gone: 'That rule is already out of the policy.',
    failed: 'That rule could not be taken back this time. Try again.',
  },
  export: {
    failed: 'Your files could not be gathered this time. Try again.',
  },
  reset: {
    resetting: 'One moment: the lab is already starting over.',
    failed: 'The lab could not start over this time. Press Start over again.',
  },
};

// The lab's refusals that are written for the learner, word for word, which are shown as they
// are: each says more than its kind, in words the learner knows. A sentence of the lab's that is
// not here is said by its kind, however plainly it reads. Where one names a piece, the lab may
// set the name in double quotes ('Add "Sandbox" first: …'), and may not: both are read.
const AS_THEY_ARE: RegExp[] = [
  // engine.py and chat.py, NOT_UP.
  /^The lab is not set up yet\. Wait for its setup to finish, or set it up again\.$/,
  // engine.py, begin (SANDBOX_IN).
  /^The "?Sandbox"? piece is in already\.$/,
  // engine.py, add_piece: a piece out of its turn, by the names in lab/pieces.py (LABELS), each
  // in quotes or not.
  /^Add [^.:]+ first, then [^.:]+\.$/,
  // engine.py, NO_DOOR; and lab/proposals.py's _NOTHING_APPROVED, for Revoke pressed before the
  // door is in, which only a terminal that changed the room meanwhile can bring.
  /^Add "?You at the door"? first: then there is someone to answer at it\.$/,
  /^Add "?You at the door"? first: until then nothing has been approved at it\.$/,
  // engine.py, add_piece, with lab/pieces.py's FIXED: Exercise 1 changed while its sandbox runs,
  // and the sandbox cannot take that in place. It names room.py's functions, the learner's own.
  /\bcannot be changed in place: empty the room with `python -m lab reset`, then add "?Sandbox"? again\.$/,
  // chat.py: ANSWERING, NO_SANDBOX, EMPTY and TOO_LONG.
  /^Your agent is answering: wait for it to finish, or stop it\.$/,
  /^There is no sandbox yet\. Add "?Sandbox"? first: then the agent inside it takes messages\.$/,
  /^Say something first: the message is empty\.$/,
  /^Keep a message under \d+ characters\.$/,
  // chat.py, a new conversation asked for while the agent answers (app.py's /chat/new).
  /^Your agent is still answering\. Stop it or wait for it, then start a new conversation\.$/,
];

// A piece's name as the lab's sentences say it, in double quotes or not ('The "Tool rules"
// piece …', 'The Tool rules piece …'), which is its row's name too (lab/pieces.py, LABELS): the
// name with no quotes, or null for a name the page has no row for.
function rowName(said: string): string | null {
  const name = said.replace(/^"(.*)"$/, '$1');
  return Object.values(PIECE_ROWS).some((row) => row.label === name) ? name : null;
}

// What the lab is in the middle of (engine.py, Busy), in plain words: what is under way, whatever
// was asked, so that a press that meets the door's answer being loaded is not told that a piece
// is going in. Null for a sentence that names none of these. A piece's name leads, with a colon:
// the names are names ("Tool rules", "You at the door"), not a sentence's subject.
function waitLine(detail: string): string | null {
  if (/^The lab is being set up: wait/.test(detail)) return 'One moment: the lab is being set up.';
  if (/^An answer at the door is being loaded: wait/.test(detail)) {
    return 'One moment: an answer at the door is being loaded.';
  }
  if (/^An export is running already: wait/.test(detail)) {
    return 'One moment: your files are being gathered.';
  }
  const piece = /^The (.+?) piece is being added: wait/.exec(detail);
  if (piece === null) return null;
  return `${rowName(piece[1]) ?? 'A piece'}: still going in. Try again in a moment.`;
}

// What the lab says of a piece that did not go in (engine.py, PieceFailed: 'The "Tool rules"
// piece failed: …'), which names the piece by its name: that piece was not added.
function pieceFailed(text: string): string | null {
  const said = /^The (.+?) piece failed: /.exec(text);
  if (said === null) return null;
  const name = rowName(said[1]);
  return name === null ? PIECE_FAILED : `${name}: not added this time. Try adding it again.`;
}

// What the lab says of an answer at the door that could not be given (engine.py, DoorFailed:
// "The answer at the door failed: …"), and why: OpenShell's error, in as many lines as it wrote,
// or the learner's own door_commands() failing (lab/proposals.py, _decide), which trying again
// does not mend. The door's line for the ask, then the reason on the lines under it, as the lab
// gave it, masked.
const DOOR_FAILED = /^The answer at the door failed: ([\s\S]+)$/;
const DOOR_LINES = {
  decide: 'Your decision did not go through.',
  revoke: 'That rule could not be taken back.',
};

function doorFailed(ask: 'decide' | 'revoke', detail: string): string | null {
  const said = DOOR_FAILED.exec(detail);
  return said === null ? null : `${DOOR_LINES[ask]}\n${said[1]}`;
}

// What the learner is told of a call that failed, `error` being what the call threw: an ApiError
// for a refusal, with its status, the lab's sentence and what was asked, and anything else when
// no answer came. A sentence written for the learner is shown as it is; one that names what is
// under way, or a piece that was not added, is said in plain words of it; any other by its kind
// and by what was asked. The door's asks say their own line of a failure, whatever piece it
// names, and why, where the lab says why.
export function plainRefusal(error: unknown): string {
  if (!(error instanceof ApiError)) return ANY.silent ?? REFUSED;
  const { status, detail } = error;
  if (AS_THEY_ARE.some((sentence) => sentence.test(detail))) return detail;
  const ask = askOf(error.asked);
  const atTheDoor = ask === 'decide' || ask === 'revoke' ? ask : null;
  const said =
    waitLine(detail) ?? (atTheDoor !== null ? doorFailed(atTheDoor, detail) : pieceFailed(detail));
  if (said !== null) return said;
  const kind = refusalKind(status, detail);
  return (ask === null ? undefined : BY_ASK[ask][kind]) ?? ANY[kind] ?? REFUSED;
}

// What the learner is told of a notice the lab sent: the notice as it is. Each is a sentence the
// lab wrote for the learner (engine.py: the lab or the sandbox gone, the agent inside not reached
// yet, a change slow to load, what review_request() decided and the door could not carry out,
// the room not emptied), and the lab masked any key in it before it sent it. The page's own
// notices never come here: each is noted with its own plain line as it is pushed (useApiAction,
// tellVisitors).
export function plainNotice(text: string): string {
  return text;
}
