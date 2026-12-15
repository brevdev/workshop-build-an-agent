import type { ReactNode } from 'react';
import type { PieceName } from '../../api/types';

// The line drawings of What can go wrong, the other branch's (its ICON, ARROW): one per piece of
// the shell, the chat's bubble on a Try it, and the arrow on the way to the sandbox. Each is
// drawn in the colour of the text it stands in, at the size its stylesheet gives it, and says
// nothing to a screen reader: the words beside it do.

// A drawing on the other branch's 28 by 28 grid.
function Drawing({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

// The room with its door, the chip the model runs on, the globe the tools reach, the safe that
// keeps the keys, and the bell at the door, where the visitor is asked.
const PIECE_DRAWINGS: Record<PieceName, ReactNode> = {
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
      <path d="M5.5 19.5a8.5 8.5 0 0 1 17 0z" />
      <path d="M3.5 22.5h21" />
      <path d="M14 11V8.2M11.8 7.5h4.4" />
    </>
  ),
};

export function PieceIcon({ piece }: { piece: PieceName }) {
  return <Drawing>{PIECE_DRAWINGS[piece]}</Drawing>;
}

export function ChatIcon() {
  return (
    <Drawing>
      <path d="M5 6.5h18a2 2 0 0 1 2 2v9.5a2 2 0 0 1-2 2H12l-5 4v-4H5a2 2 0 0 1-2-2V8.5a2 2 0 0 1 2-2z" />
      <path d="M9 12.2h10M9 15.8h6" />
    </Drawing>
  );
}

export function ArrowIcon() {
  return (
    <svg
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
