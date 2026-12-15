import { useState } from 'react';
import type { PieceName, PieceView, SessionView } from '../../api/types';
import { useApiAction } from '../../hooks/useApiAction';
import { runAgain } from './pieceActions';
import { answering, whyReference } from './pieceState';

// What running a piece's code again did, by what the lab answered this button's press with
// (PieceView.outcome). The lab says `already` whenever it left the piece in exactly as it was,
// for whatever reason, so its words say no more.
const OUTCOMES: Partial<Record<NonNullable<PieceView['outcome']>, string>> = {
  already: 'The piece was left as it was.',
  replaced: 'What room.py returns now took the place of what was in.',
};
// What is said in place of `replaced` when the code that went in was the reference's
// (PieceView.which): room.py did not return it.
const REFERENCE_REPLACED = "The reference's code took the place of what was in.";

// The words for a press, from the lab's answer to it: why room.py could not be used, when the
// lab said (whyReference: its note, or the blanks still in room.py), then what came of it. None
// when it said neither.
function wordsOf(reply: PieceView): string | undefined {
  const came =
    reply.outcome === 'replaced' && reply.which === 'reference'
      ? REFERENCE_REPLACED
      : reply.outcome === null
        ? undefined
        : OUTCOMES[reply.outcome];
  const words = [whyReference(reply), came].filter((part) => typeof part === 'string');
  return words.length === 0 ? undefined : words.join(' ');
}

// In the explainer of a piece that is in: run the learner's code for it again, once they changed
// room.py (POST api/act2/piece), and what that did, from the lab's answer to this press alone,
// with why room.py could not be used when it could not. A refusal is a notice (useApiAction),
// and nothing more: the session's piece may still say `already` from before, and is not read
// here. It waits while a piece goes in, while the agent answers, and while a press of its own is
// out.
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
            const words = reply === null ? undefined : wordsOf(reply);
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
