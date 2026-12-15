// What the pieces panel's buttons do, for whoever presses them: the panel's own rows and its
// take-home, and the technical dock's step chips, which press the same. Each is one call to the
// web app; what it set going, the stream reports, and the view then shows (pieceState.ts).
//
// And when each takes a press (useAddPiece, useTakeHome): what the view says of it (pieceState.ts)
// and whether a press made here is still on its way. The panel and the dock both stand on these,
// so that a row and a chip are lit for the same sessions and do the same.
import { api, ApiError } from '../../api/client';
import type { ContentResponse, PieceName, SessionView } from '../../api/types';
import { useApiAction } from '../../hooks/useApiAction';
import { homeReady, nextPiece } from './pieceState';

// Add `piece`, the one whose turn it is (pieceState.ts, nextPiece), or try it again. The sandbox
// is the seal, around the blocks in their suggested order; the other four go onto the running
// sandbox.
//
// It answers quietly, with nothing to tell, for the two refusals that the session tells by
// itself. A seal refused because the session is not at the build (409) was asked for a moment
// too late: one is under way already, from another press, another tab, or the step before this
// panel, and the screen shows where the session is. A piece that failed (502) shows failed in
// its row, the panel says so in plain words, and the web app sends a notice of its own, with
// why. Anything else is the caller's to tell.
export async function addPiece(piece: PieceName, content: ContentResponse): Promise<void> {
  try {
    if (piece === 'sandbox') await api.seal(content.suggested_order);
    else await api.addPiece(piece);
  } catch (error) {
    const told = piece === 'sandbox' ? 409 : 502;
    if (!(error instanceof ApiError && error.status === told)) throw error;
  }
}

// Take the build home, once every piece is in: the session goes on to the take-home's own
// screen. A refusal is the caller's to tell.
export async function takeHome(): Promise<void> {
  await api.exportRepo();
}

export type AddPiece = {
  // The one piece that takes a press for now, or null for none: the next, or the one to try
  // again (nextPiece), with no press made here still on its way to the web app.
  pressable: PieceName | null;
  // Add `piece`, if it is that one. What goes wrong that the session does not tell by itself
  // (addPiece) is a notice.
  add: (piece: PieceName) => void;
};

// The press that adds a piece, for a component that offers it.
export function useAddPiece(view: SessionView, content: ContentResponse): AddPiece {
  const { run, busy } = useApiAction();
  const pressable = busy ? null : nextPiece(view);
  return {
    pressable,
    add: (piece) => {
      if (piece === pressable) void run(() => addPiece(piece, content));
    },
  };
}

export type TakeHome = {
  // Whether Take it home takes a press now: the build can be taken home (homeReady), and it has
  // not been asked for here. Taken, it stays down: the take-home's own screen comes a moment
  // after the answer.
  ready: boolean;
  // Take it home, if it is. A refusal is a notice.
  take: () => void;
};

// The press that takes the build home, for a component that offers it.
export function useTakeHome(view: SessionView): TakeHome {
  const { run, busy, done } = useApiAction();
  const ready = homeReady(view) && !busy && !done;
  return {
    ready,
    take: () => {
      if (ready) void run(takeHome);
    },
  };
}
