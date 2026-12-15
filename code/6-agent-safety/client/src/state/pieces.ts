// Which of the five pieces are in, from a session's view alone. It is the pieces panel's reading
// (components/pieces/pieceState.ts, which hands it on under the same name), kept here so that
// the room's words, its bubble and its director read it without reaching the panel.
import type { PieceName, SessionView } from '../api/types';

// The pieces that are in, in order: the session's list, but for a list that a sandbox before
// this one left. A session back at the build with a sealed sandbox, as the presenter's skip
// leaves it, still lists that sandbox's pieces, and a seal makes the sandbox anew: at the build
// none is in, and while a seal is under way none is until the seal itself says its piece is in,
// as it does a moment before the session runs.
export function piecesIn(view: SessionView): PieceName[] {
  const { pieces, piece } = view.sandbox;
  if (view.phase === 'act2.build') return [];
  if (view.phase !== 'act2.sealing') return pieces;
  return piece?.name === 'sandbox' && piece.status === 'in' ? pieces : [];
}
