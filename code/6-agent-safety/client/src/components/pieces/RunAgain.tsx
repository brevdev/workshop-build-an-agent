import type { PieceName, PieceView, SessionView } from '../../api/types';
import { useApiAction } from '../../hooks/useApiAction';
import { runAgain } from './pieceActions';
import { answering } from './pieceState';

// What running a piece's code again did, by what the lab said of the piece it tried last
// (PieceView.outcome). A piece added for the first time says nothing here. The lab says `already`
// whenever it left the piece in exactly as it was, for whatever reason, so its words say no more.
const OUTCOMES: Partial<Record<NonNullable<PieceView['outcome']>, string>> = {
  already: 'The piece was left as it was.',
  replaced: 'What room.py returns now took the place of what was in.',
};

// In the explainer of a piece that is in: run the learner's code for it again, once they changed
// room.py (POST api/act2/piece), and what that did. It waits while a piece goes in, while the
// agent answers, and while a press of its own is out; a refusal is a notice (useApiAction).
export function RunAgain({ piece, view }: { piece: PieceName; view: SessionView }) {
  const { run, busy } = useApiAction();
  const tried = view.sandbox.piece?.name === piece ? view.sandbox.piece : null;
  const said = tried?.status === 'in' && tried.outcome !== null ? OUTCOMES[tried.outcome] : undefined;
  const waits =
    busy ||
    view.phase !== 'act2.run' ||
    view.sandbox.piece?.status === 'applying' ||
    answering(view);
  return (
    <div className="piece-run-again">
      <button
        type="button"
        className="piece-run-again-button"
        aria-disabled={waits || undefined}
        onClick={() => {
          if (!waits) void run(() => runAgain(piece));
        }}
      >
        Run my code again
      </button>
      {said !== undefined && <p className="piece-run-again-said">{said}</p>}
    </div>
  );
}
