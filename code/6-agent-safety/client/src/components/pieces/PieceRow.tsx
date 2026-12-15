import type { PieceName, Whose } from '../../api/types';
import { PIECE_ROWS } from '../../content/pieces';
import { ArrowIcon, CheckIcon, LockIcon, PieceIcon } from './pieceIcons';
import type { RowState } from './pieceState';

// The demo let a hand pick this control up and carry it onto the room (its dnd/carry.ts, under
// its builder's drag and drop). This client has no drag and drop: nothing is picked up, and the
// control takes its press alone. Kept as a stub so that the control's own code stays as it was:
// it takes what the demo's took, and reads none of it. `grip` is spread onto the control, as the
// demo's was: typed as the object it was, or null.
const useCarry: (...carried: unknown[]) => {
  setNodeRef: undefined;
  held: boolean;
  grip: object | null;
} = () => ({ setNodeRef: undefined, held: false, grip: null });

type PieceRowProps = {
  piece: PieceName;
  // The piece's name (content/pieces.ts, pieceName): what the row says where it does not say
  // what a press does.
  name: string;
  // What the row is: in, being added, failed, the next to add, waiting, or locked
  // (pieceState.ts).
  state: RowState;
  // The row's id, by which its explainer gives the focus back to it as it closes.
  id: string;
  // Whether a press adds the piece now: it is the piece to press (pieceState.ts, nextPiece), the
  // next one or the one to try again, and no call of the panel's is out.
  pressable: boolean;
  // The latest piece's test is still to try, and Test it is the panel's lit action: the row
  // that adds the next piece is then the quiet one, outlined where it is filled otherwise. It
  // takes a press all the same.
  quiet: boolean;
  // Whose code built the piece, once it is in (SandboxView.whose): the learner's room.py, or the
  // reference, where room.py still has a blank for its exercise. Null for none known.
  whose: Whose | null;
  // Whether the piece's explainer is open under the rows, and that explainer's id.
  open: boolean;
  explainerId: string;
  // Whether the row gives the explainer of another piece its room, on a stage too short for
  // both (PiecesPanel): one line, its drawing, its name and its tick, arrow or padlock, with no
  // line under the name. A row being added, or one that failed, keeps the line that says so.
  compact: boolean;
  // Add the piece, or try again: the press of the next row, and of a failed one.
  onAdd: () => void;
  // Open the piece's explainer, or close it: the press of a row whose piece is in.
  onExplain: () => void;
};

// One piece's row in the pieces panel, in the other branch's look (its .srow). A piece that is
// in is a quiet row with a tick, and a press opens its explainer; the next one is the green
// button that adds it, dark and still while it waits for the session to take it; one being added
// says so beside a ring that turns; one that failed offers to try again, in red; and the ones
// after wait behind a padlock.
//
// From the moment its turn comes a row is one button, whatever it then is: the focus a press
// gave it stays through the piece going on and in, where a button swapped for another would drop
// it to the page. So a row that takes no press says so (aria-disabled) and is not disabled.
//
// The row that adds its piece now can be picked up too, and carried onto the room (dnd/carry.ts):
// the hand carries a chip with the piece's short name, its row's own, which says nothing of the
// build, and let go on the room the piece is added as by a press, once. Let go anywhere else the
// chip floats back, and nothing is added. A row that takes no press to add its piece is none to
// pick up: one that waits, one being added, one that is in, a locked one.
export function PieceRow({
  piece,
  name: named,
  state,
  id,
  pressable,
  quiet,
  whose,
  open,
  explainerId,
  compact,
  onAdd,
  onExplain,
}: PieceRowProps) {
  const { label, sub, button } = PIECE_ROWS[piece];
  const name = <b className="piece-row-name">{nameOf(state, named, button)}</b>;
  // One line: a row being added, or one that failed, says how it stands under its name all the
  // same.
  const oneLine = compact && state.kind !== 'applying' && state.kind !== 'failed';
  // A press adds the piece now: the next row's, or a failed one's, in its turn.
  const adds = pressable && (state.kind === 'next' || state.kind === 'failed');
  const { setNodeRef, held, grip } = useCarry(`piece:${piece}`, label, adds, {
    face: (
      <>
        <PieceIcon piece={piece} />
        {label}
      </>
    ),
    drop: () => {
      if (adds) onAdd();
      return adds;
    },
  });

  if (state.kind === 'locked') {
    return (
      <div
        className="piece-row"
        data-state="locked"
        data-open={open || undefined}
        data-compact={oneLine || undefined}
      >
        <PieceIcon piece={piece} />
        <span className="piece-row-text">{name}</span>{' '}
        <span className="piece-row-lock" role="img" aria-label="locked">
          <LockIcon />
        </span>
      </div>
    );
  }

  const done = state.kind === 'done';
  // A row whose piece is in opens its explainer whenever it is pressed; any other takes a press
  // only to add its piece.
  const off = !done && !pressable;
  const line = oneLine ? null : lineOf(state, sub, whose);
  return (
    <button
      ref={setNodeRef}
      type="button"
      id={id}
      className="piece-row"
      data-state={state.kind}
      data-quiet={(quiet && state.kind === 'next') || undefined}
      data-open={open || undefined}
      data-compact={oneLine || undefined}
      data-held={held || undefined}
      {...grip}
      aria-disabled={off || undefined}
      aria-expanded={done ? open : undefined}
      aria-controls={done && open ? explainerId : undefined}
      onClick={() => {
        if (off) return;
        if (done) onExplain();
        else onAdd();
      }}
    >
      <PieceIcon piece={piece} />
      <span className="piece-row-text">
        {name}
        {line !== null && (
          <>
            {' '}
            <span
              className="piece-row-sub"
              data-whose={(done && whose) || undefined}
              title={state.kind === 'applying' ? (state.whole ?? undefined) : undefined}
            >
              {line}
            </span>
          </>
        )}
      </span>{' '}
      {done && (
        <span className="piece-row-check" role="img" aria-label="in">
          <CheckIcon />
        </span>
      )}
      {state.kind === 'applying' && <span className="piece-row-spinner" aria-hidden="true" />}
      {!done && state.kind !== 'applying' && <ArrowIcon />}
    </button>
  );
}

// Whose code built a piece that is in, as its row says it.
const WHOSE: Record<Whose, string> = { yours: 'YOUR code', reference: 'reference' };

// The row's name: the piece's, or what a press of the row does, or will do once it is taken.
function nameOf(state: RowState, name: string, button: string): string {
  if (state.kind === 'next' || state.kind === 'waiting') return button;
  if (state.kind === 'failed') return 'Try again';
  return name;
}

// The line under the name, or null for a row with none. A failed row says only that: which
// piece it was, and why, the panel says once, under the rows. A piece that is in says whose code
// built it.
function lineOf(state: RowState, sub: string, whose: Whose | null): string | null {
  switch (state.kind) {
    case 'done':
      return whose === null ? null : WHOSE[whose];
    case 'next':
    case 'waiting':
      return sub;
    case 'applying':
      return state.words;
    case 'failed':
      return 'Not added';
    default:
      return null;
  }
}
