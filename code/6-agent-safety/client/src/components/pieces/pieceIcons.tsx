import type { JSX } from 'react';
import type { PieceName } from '../../api/types';

// The pieces panel's line drawings, the other branch's (its ICON, CHECK, LOCK and ARROW): each
// in the colour of the text round it, and none of them read aloud, since the words beside them
// say what they show. The door, for the piece that puts the visitor at it, is this page's, drawn
// as the others are.

// A piece's drawing, on the other branch's 28 px grid: the glass with its door, a chip, a globe,
// a safe, and a door.
const PIECE_ICONS: Record<PieceName, JSX.Element> = {
  sandbox: (
    <>
      <rect x="4" y="5" width="20" height="17" rx="3" />
      <path d="M2.5 25h23" />
      <rect x="16.5" y="11" width="5" height="9" rx="1.6" />
    </>
  ),
  inference: (
    <>
      <rect x="8" y="8" width="12" height="12" rx="2" />
      <path d="M11 4v4M14 4v4M17 4v4M11 20v4M14 20v4M17 20v4M4 11h4M4 14h4M4 17h4M20 11h4M20 14h4M20 17h4" />
    </>
  ),
  tools: (
    <>
      <circle cx="14" cy="14" r="10" />
      <path d="M4 14h20M14 4c3 3 4.5 6.5 4.5 10S17 21 14 24c-3-3-4.5-6.5-4.5-10S11 7 14 4z" />
    </>
  ),
  provider: (
    <>
      <rect x="4" y="4" width="20" height="18" rx="3" />
      <circle cx="13" cy="13" r="4.3" />
      <path d="M13 8.7v2M20 11v4M7.5 22v2.5M20.5 22v2.5" />
    </>
  ),
  approvals: (
    <>
      <rect x="7.5" y="3.5" width="13" height="21" rx="2.4" />
      <circle cx="16.6" cy="14.6" r="1.4" fill="currentColor" stroke="none" />
    </>
  ),
};

export function PieceIcon({ piece }: { piece: PieceName }) {
  return (
    <svg
      className="piece-row-icon"
      viewBox="0 0 28 28"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PIECE_ICONS[piece]}
    </svg>
  );
}

// The tick of a piece that is in.
export function CheckIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3.5 8.5l3 3 6-7" />
    </svg>
  );
}

// The padlock of a piece whose turn has not come.
export function LockIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

// The arrow at the end of a row that adds its piece.
export function ArrowIcon() {
  return (
    <svg
      className="piece-row-arrow"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

// The speech bubble before the ask that tests a piece.
export function ChatIcon() {
  return (
    <svg
      className="pieces-test-icon"
      viewBox="0 0 28 28"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 6.5h18a2 2 0 0 1 2 2v9.5a2 2 0 0 1-2 2H12l-5 4v-4H5a2 2 0 0 1-2-2V8.5a2 2 0 0 1 2-2z" />
      <path d="M9 12.2h10M9 15.8h6" />
    </svg>
  );
}
