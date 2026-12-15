import { useState } from 'react';
import type { PieceName, PieceView, SessionView } from '../../api/types';
import { useApiAction } from '../../hooks/useApiAction';
import { runAgain } from './pieceActions';
import { answering } from './pieceState';

// What running a piece's code again did, by what the lab answered this button's press with
// (PieceView.outcome). The lab says `already` whenever it left the piece in exactly as it was,
// for whatever reason, so its words say no more.
const OUTCOMES: Partial<Record<NonNullable<PieceView['outcome']>, string>> = {
  already: 'The piece was left as it was.',
  replaced: 'What room.py returns now took the place of what was in.',
};

// In the explainer of a piece that is in: run the learner's code for it again, once they changed
// room.py (POST api/act2/piece), and what that did, from the lab's answer to this press alone. A
// refusal is a notice (useApiAction), and nothing more: the session's piece may still say
// `already` from before, and is not read here. It waits while a piece goes in, while the agent
// answers, and while a press of its own is out.
export function RunAgain({ piece, view }: { piece: PieceName; view: SessionView }) {
  const { run, busy } = useApiAction();
  // What the last press of this button came to, for the piece it was pressed for.
  const [came, setCame] = useState<{ piece: PieceName; words: string } | null>(null);
  const said = came?.piece === piece ? came.words : undefined;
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
          if (waits) return;
          setCame(null);
          void run(async () => {
            const reply = await runAgain(piece);
            const words = reply?.outcome ? OUTCOMES[reply.outcome] : undefined;
            if (words !== undefined) setCame({ piece, words });
          });
        }}
      >
        Run my code again
      </button>
      {said !== undefined && <p className="piece-run-again-said">{said}</p>}
    </div>
  );
}
