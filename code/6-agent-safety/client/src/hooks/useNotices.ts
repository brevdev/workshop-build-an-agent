import { createContext, useContext } from 'react';
import type { Notice } from '../api/stream';

// The notices on show, and the way to dismiss one.
export type Notices = { notices: Notice[]; dismiss: (id: number) => void };

// The notices, for a screen that draws them on its own ground: App provides the stream hook's,
// and draws them itself, at the page's bottom right, over every screen that does not. The stage
// does (StageLayout): there the page's bottom right is the chat's box and Send. Outside App,
// none.
export const NoticesContext = createContext<Notices>({ notices: [], dismiss: () => {} });

export function useNotices(): Notices {
  return useContext(NoticesContext);
}
