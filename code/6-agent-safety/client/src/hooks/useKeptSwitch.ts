// What this tab keeps of a session's pass, each thing under its own name and the session's id
// (sessionStorage "m6lab.<what>.<id>" = "1"): that technical mode is on (useTechnical), that
// the session's agent has arrived (useArrival), and that the visitor has brought Switchyard into
// the room (StageScreen). A page loaded again in that session finds each as it was left; the
// next session, which a reset begins under another id, starts with none.
//
// Only the live session's is kept (keepOnly, which App calls as the session changes): what an
// ended session left would otherwise stay in the tab, a few keys for every visitor of the day.
import { useCallback, useState } from 'react';

// What is kept, by name: each is written here, and nowhere else.
const KEPT = ['technical', 'arrived', 'switchyard'] as const;
export type Kept = (typeof KEPT)[number];

// The lab's own prefix, as every key of the page's has: the storage is JupyterLab's too, whose
// launcher opens the page on its own origin (test/storageKeys.test.ts).
const ROOT = 'm6lab.';
// A key of a session's: one of the names above, then the session's id.
const OF_A_SESSION = new RegExp(`^m6lab\\.(?:${KEPT.join('|')})\\.(.+)$`);

const keyOf = (what: Kept, sessionId: string) => `${ROOT}${what}.${sessionId}`;

export function isKept(what: Kept, sessionId: string): boolean {
  try {
    return sessionStorage.getItem(keyOf(what, sessionId)) === '1';
  } catch {
    // A browser that keeps nothing, as a private window may.
    return false;
  }
}

export function setKept(what: Kept, sessionId: string, on: boolean): void {
  try {
    if (on) sessionStorage.setItem(keyOf(what, sessionId), '1');
    else sessionStorage.removeItem(keyOf(what, sessionId));
  } catch {
    // Kept by whoever holds it on the page, for as long as that is up.
  }
}

// Lets go of everything the tab keeps for any session but `live`, the one whose pass is under
// way; with none under way (null), of all of it. What else the tab keeps, such as the room's
// own settings, is no session's, and stays.
export function keepOnly(live: string | null): void {
  try {
    const ended: string[] = [];
    for (let i = 0; i < sessionStorage.length; i += 1) {
      const key = sessionStorage.key(i);
      const session = key === null ? null : (OF_A_SESSION.exec(key)?.[1] ?? null);
      if (key !== null && session !== null && session !== live) ended.push(key);
    }
    for (const key of ended) sessionStorage.removeItem(key);
  } catch {
    // Nothing was kept.
  }
}

// A switch of the stage's that the tab keeps for the session: whether it is on, and the way to
// set it. A session that takes another's place on a stage that stays has its own.
export function useKeptSwitch(what: Kept, sessionId: string): [boolean, (on: boolean) => void] {
  const [kept, setState] = useState(() => ({ id: sessionId, on: isKept(what, sessionId) }));
  if (kept.id !== sessionId) setState({ id: sessionId, on: isKept(what, sessionId) });

  const set = useCallback(
    (on: boolean) => {
      setKept(what, sessionId, on);
      setState({ id: sessionId, on });
    },
    [what, sessionId],
  );
  return [kept.id === sessionId && kept.on, set];
}
