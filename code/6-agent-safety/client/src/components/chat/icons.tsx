import type { ReactNode } from 'react';

// The chat's line drawings, the other branch's own (its ICON set, on a 28 px grid): the camera
// before a line of the audit log, and what each chip asks about. GovInfo's open book is this
// demo's, in the same stroke, as on its card in the builder (components/builder/icons.tsx); so
// are the globe, the books, the vase, the rising line and the bars of the Berlin demo's five.
export type ChatIconName =
  | 'camera'
  | 'harness'
  | 'cabinet'
  | 'weather'
  | 'govinfo'
  | 'search'
  | 'wikipedia'
  | 'open_library'
  | 'the_met'
  | 'yahoo_finance'
  | 'chart'
  | 'calendar'
  | 'codelab'
  | 'easel'
  | 'email'
  | 'chat';

const DRAWINGS: Record<ChatIconName, ReactNode> = {
  camera: (
    <>
      <rect x="3.5" y="8" width="15" height="12" rx="2.6" />
      <path d="M18.5 12l6-3.2v10.4l-6-3.2" />
      <circle cx="11" cy="14" r="2.6" />
    </>
  ),
  harness: (
    <>
      <rect x="5" y="9" width="18" height="13" rx="4.5" />
      <circle cx="11" cy="15.5" r="1.7" fill="currentColor" />
      <circle cx="17" cy="15.5" r="1.7" fill="currentColor" />
      <path d="M14 9V5.5M3 14.5v3M25 14.5v3" />
      <circle cx="14" cy="4.6" r="1.4" fill="currentColor" />
    </>
  ),
  cabinet: (
    <>
      <rect x="6" y="3" width="16" height="22" rx="2" />
      <path d="M6 10.5h16M6 17.5h16M12 7h4M12 14h4M12 21h4" />
    </>
  ),
  weather: (
    <>
      <path d="M8.5 19.5h11a4 4 0 0 0 .6-7.95A6 6 0 0 0 8.6 13.1 3.2 3.2 0 0 0 8.5 19.5z" />
      <path d="M10 22.5l-1 2.3M14.5 22.5l-1 2.3M19 22.5l-1 2.3" />
    </>
  ),
  govinfo: (
    <>
      <path d="M14 8.5C11.2 6.6 7.6 6 3.5 6.5v15c4.1-.5 7.7.1 10.5 2 2.8-1.9 6.4-2.5 10.5-2v-15c-4.1-.5-7.7.1-10.5 2z" />
      <path d="M14 8.5v15" />
    </>
  ),
  search: (
    <>
      <circle cx="12" cy="12" r="7.5" />
      <path d="M17.5 17.5 24 24" />
    </>
  ),
  wikipedia: (
    <>
      <circle cx="14" cy="12" r="8" />
      <path d="M6 12h16M14 4c3 2.6 3 13.4 0 16M14 4c-3 2.6-3 13.4 0 16" />
      <path d="M14 20v4M9.5 24.5h9" />
    </>
  ),
  open_library: (
    <>
      <rect x="4.5" y="5" width="5" height="18" rx="1" />
      <rect x="9.5" y="5" width="5" height="18" rx="1" />
      <path d="M16.3 7.7l4.4-1.2 4.2 16-4.4 1.2z" />
    </>
  ),
  the_met: (
    <>
      <path d="M10 4.5h8M11.2 4.5v2.2c0 1.6-3.7 3.6-3.7 8 0 3.6 2 6.3 4.5 7.3h4c2.5-1 4.5-3.7 4.5-7.3 0-4.4-3.7-6.4-3.7-8V4.5" />
      <path d="M11.2 6.6c-3 .2-4 2.6-2.5 4.5M16.8 6.6c3 .2 4 2.6 2.5 4.5" />
      <path d="M14 22v2.5M10.5 24.5h7" />
    </>
  ),
  yahoo_finance: (
    <>
      <path d="M5 4.5v19h18.5" />
      <path d="M8.5 18.5l4.5-5.5 3.5 3 6-7.5" />
      <path d="M18 8.5h4.5V13" />
    </>
  ),
  chart: (
    <>
      <path d="M4.5 23.5h19" />
      <rect x="6.5" y="14" width="4" height="9.5" rx="0.8" />
      <rect x="12" y="9" width="4" height="14.5" rx="0.8" />
      <rect x="17.5" y="5" width="4" height="18.5" rx="0.8" />
    </>
  ),
  calendar: (
    <>
      <rect x="4" y="6" width="20" height="18" rx="3" />
      <path d="M4 11.5h20M9.5 3.5v5M18.5 3.5v5" />
      <rect x="8.5" y="15" width="5" height="4" rx="1" />
    </>
  ),
  codelab: (
    <>
      <path d="M11 3.5h6M12.2 3.5v7.2L6.3 21.6A2 2 0 0 0 8 24.5h12a2 2 0 0 0 1.7-2.9l-5.9-10.9V3.5" />
      <path d="M8.6 17.5h10.8" />
    </>
  ),
  easel: (
    <>
      <rect x="5.5" y="4" width="17" height="13" rx="2" />
      <path d="M10 17l-3.5 8M18 17l3.5 8M14 17v8" />
      <path d="M9 13l3.2-3.2 2.4 2.4 4-4.2" />
    </>
  ),
  email: (
    <>
      <path d="M4.5 21V13a5 5 0 0 1 10 0v8z" />
      <path d="M9.5 8h9a5 5 0 0 1 5 5v8h-9" />
      <path d="M9.5 21v4.5" />
      <path d="M19.5 8V3.5h3.5V6h-3.5" />
    </>
  ),
  chat: (
    <>
      <path d="M5 6.5h18a2 2 0 0 1 2 2v9.5a2 2 0 0 1-2 2H12l-5 4v-4H5a2 2 0 0 1-2-2V8.5a2 2 0 0 1 2-2z" />
      <path d="M9 12.2h10M9 15.8h6" />
    </>
  ),
};

// One of the chat's drawings, `size` px a side, in the color of the text it stands in. It says
// nothing to a screen reader: the words beside it do.
export function ChatIcon({ name, size }: { name: ChatIconName; size: number }) {
  return (
    <svg
      viewBox="0 0 28 28"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {DRAWINGS[name]}
    </svg>
  );
}

// The warning sign a risky ask wears until it has been played (the other branch's LV_WARN).
export function WarnIcon() {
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
      <path d="M12 3.6 2.6 19.6h18.8z" />
      <path d="M12 10v4.4M12 17.3v.1" />
    </svg>
  );
}

// The arrows on Expand, pointing out, and on Close, pointing in (the other branch's LV_CHX_GROW
// and LV_CHX_SHRINK).
export function ExpandIcon({ wide }: { wide: boolean }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {wide ? (
        <path d="M13 7H9V3M3 9h4v4M9 7l4.5-4.5M7 9l-4.5 4.5" />
      ) : (
        <path d="M9.5 2.5h4v4M6.5 13.5h-4v-4M13.5 2.5 9 7M2.5 13.5 7 9" />
      )}
    </svg>
  );
}
