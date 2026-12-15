// What the pieces panel reads of a session, from its view alone: which pieces are in, what each
// piece's row is, which piece can be pressed for now, whether the agent is answering, whether the
// build can be taken home, and what of its build the explainers' words follow. Nothing
// here remembers a press: a reload, or a second tab, while a piece goes on reads the same rows
// from its snapshot. The steps of the pass read the same (state/passSteps.ts: piecesIn, nextPiece,
// homeReady), and the technical dock's step chips are drawn from those, so that a chip and a row
// never say two things of one session.
import {
  PIECES,
  type ConfigResponse,
  type PieceName,
  type PieceView,
  type SessionView,
} from '../../api/types';
import { seatedModels } from '../../content/models';
import { type ExplainedBuild, SEAL_STEPS } from '../../content/pieces';
import { shortLine } from '../../director';
import { answeringIn } from '../../hooks/useBusy';
import { keyedAskOf, testAsksOf } from '../../state/outcomes';
import { piecesIn } from '../../state/pieces';

// A piece's row: in; being added, with what the row says of it and, where that is cut short, the
// whole of it; failed; the next to add; waiting, its turn come but the session not yet taking
// it; or locked until the pieces before it are in. Why a piece failed is the lab's own words
// (PieceView.error), which no row holds: the panel shows them once, under the rows.
export type RowState =
  | { kind: 'done' }
  | { kind: 'applying'; words: string; whole: string | null }
  | { kind: 'failed' }
  | { kind: 'next' }
  | { kind: 'waiting' }
  | { kind: 'locked' };

const APPLYING = 'Applying';

// How many characters of the backend's own line an applying row shows, as the other branch's
// (its lvApplyingWords): the row holds two lines of it at the panel's narrowest.
const DETAIL_MAX = 40;

// The pieces that are in, in order (state/pieces.ts): the panel's reading, which the room's
// words, its bubble and its director share.
export { piecesIn };

// The row of `piece`. The pieces go in in one order, so only the first that is not in has its
// turn: it is being added, failed, next, or waiting, and every piece after it is locked.
//
// The sandbox is the seal, and its row follows the phase. At the build it is next, or failed
// once the session is back there with its piece failed, whatever became of the sandbox on the
// way. It is being added for as long as the phase says the seal is under way, whatever the
// session says of its piece meanwhile: a seal asked for again finds the last try's failure still
// there until it says its own first word, and a seal that failed stays in that phase while its
// sandbox is torn down. Either way the step then named is not the one under way, so the row says
// none.
//
// The other four go onto the running sandbox: the web app takes one only while the session
// runs. Before that, as in the moment between the seal's end and the run, the next of them
// waits.
export function rowState(view: SessionView, piece: PieceName): RowState {
  const pieces = piecesIn(view);
  if (pieces.includes(piece)) return { kind: 'done' };
  if (piece !== PIECES.find((each) => !pieces.includes(each))) return { kind: 'locked' };
  const asked = view.sandbox.piece?.name === piece ? view.sandbox.piece : null;
  if (piece === 'sandbox') {
    if (view.phase === 'act2.sealing') {
      const step = asked?.status === 'failed' ? '' : (SEAL_STEPS.get(view.sandbox.step) ?? '');
      return applying(step, false);
    }
    if (view.phase !== 'act2.build') return { kind: 'waiting' };
    return asked?.status === 'failed' ? { kind: 'failed' } : { kind: 'next' };
  }
  if (view.phase !== 'act2.run') return { kind: 'waiting' };
  if (asked?.status === 'applying') return applying(asked.detail, true);
  if (asked?.status === 'failed') return { kind: 'failed' };
  return { kind: 'next' };
}

// A row that is being added: "Applying", and after it what is under way when there is a word
// for it. The page's own words for a step of the seal show whole; the backend's line, such as
// why a change goes again, is `cut` to its first clause, between two words.
function applying(said: string, cut: boolean): RowState {
  const whole = said.replace(/\s+/g, ' ').trim();
  if (whole === '') return { kind: 'applying', words: APPLYING, whole: null };
  const short = cut ? shortLine(whole, DETAIL_MAX) : whole;
  return {
    kind: 'applying',
    words: `${APPLYING}: ${short}`,
    whole: short === whole ? null : whole,
  };
}

// Whether the agent in the sandbox is answering: a run of its is in flight, by the rule the chat
// reads it by (useBusy). The sandbox is not changed under a run, and the agent takes one ask at a
// time.
export function answering(view: SessionView): boolean {
  return answeringIn(view.transcripts.shell ?? []);
}

// The piece whose row can be pressed now: the next one, or the one that failed and offers to try
// again. Null when there is none to press: a piece is being added, the later rows wait for the
// session to run, the agent is answering, or all five are in.
export function nextPiece(view: SessionView): PieceName | null {
  if (answering(view)) return null;
  const pressable = (piece: PieceName) => {
    const { kind } = rowState(view, piece);
    return kind === 'next' || kind === 'failed';
  };
  return PIECES.find(pressable) ?? null;
}

// Whether the build can be taken home now: every piece is in, so that none is going on; the agent
// is in its sandbox, to be taken home, which it is not yet while the sandbox is made, and no more
// once the take-home has the session; and it is not answering: it is not taken home in the middle
// of an ask.
export function homeReady(view: SessionView): boolean {
  return piecesIn(view).length === PIECES.length && view.phase === 'act2.run' && !answering(view);
}

// Why room.py could not be used for a piece, as the lab said it of that piece (PieceView): its
// note, as it wrote it, ending with a full stop; or, with no note, the lines of room.py that still
// hold a blank for it. Null when it said neither.
export function whyReference(piece: Pick<PieceView, 'note' | 'unfilled'>): string | null {
  const note = piece.note?.trim() ?? '';
  if (note !== '') return note.endsWith('.') ? note : `${note}.`;
  const lines = piece.unfilled;
  if (lines.length === 0) return null;
  return `room.py still has blanks on ${lines.length === 1 ? 'line' : 'lines'} ${lines.join(', ')}.`;
}

// Where the line over the real thing behind a piece sends the visitor when the session holds no
// reason for the reference's code: the fold, whose code is the reference's, with its comment.
const REFERENCE_SAYS_WHY = 'The reference built this piece. "The real thing behind it" says why.';

// The line over the real thing behind a piece that is in and that the reference built
// (SandboxView.whose): why, from the session's piece when that is this one (whyReference). Once
// another piece was asked for, the session holds no reason for this one, and the line says where
// to read it. Null for a piece the learner's code built, or one that is not in.
export function builtByReference(view: SessionView, piece: PieceName): string | null {
  if (!piecesIn(view).includes(piece) || view.sandbox.whose[piece] !== 'reference') return null;
  const last = view.sandbox.piece;
  const why = last?.name === piece ? whyReference(last) : null;
  return why === null ? REFERENCE_SAYS_WHY : `The reference built this piece: ${why}`;
}

// What of the session's build the explainers' words follow (content/pieces.ts, explainerFor).
//
// A cloud model: a seated model whose home is not this machine, so that a provider holds its
// key. A seat whose model the menu does not list counts for none.
//
// A keyed tool: a tool of the build whose key a provider of the gateway's holds, GovInfo or Web
// Search. The Provider's own test begins with the build's keyed ask where it has one, either
// tool's: the explainer reads which ask that is (keyedAskOf), as the test does, by the
// session's cards, so that the two cannot say two things of one build. A kiosk without a
// tool's key cannot offer the tool, so a build there has none of it. The key is attached once
// the Provider is in.
//
// The tools' asks: what Test it plays once the tools' policies are in, whichever piece is the
// latest now, so that the piece's explainer says to watch for what its test then shows.
export function explainedBuild(view: SessionView, config: ConfigResponse): ExplainedBuild {
  return {
    cloudModel: seatedModels(view, config).some((model) => model.home !== 'local'),
    keyedTool: keyedAskOf(view) !== null,
    keyAttached: piecesIn(view).includes('provider'),
    toolAsks: testAsksOf(view, 'tools'),
  };
}
