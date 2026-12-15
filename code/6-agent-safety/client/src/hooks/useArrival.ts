// The arrival of an agent the session already has, as one another tab built (a session starts
// with nothing picked): on the stage a session first shows in this tab, its models fly to their
// chips and its tools drop into the room one after another. A stage mounted again for the same
// session, as when the page is loaded again, finds them simply there. The tab remembers which
// sessions have arrived (sessionStorage "shellblocks.arrived.<id>" = "1", useKeptSwitch), until
// one is seen at idle again, or has ended (App).
import { useEffect, useState } from 'react';
import { isKept, setKept } from './useKeptSwitch';

const arrived = (sessionId: string) => isKept('arrived', sessionId);

// Whether this mount is the first of `sessionId` in this tab: true for as long as the mount lasts,
// so that each part of the stage finds it whenever it first reads it, and false on every mount
// after. With calm motion nothing arrives: it is always false, and the session has arrived all the
// same.
export function useArrival(sessionId: string, calm: boolean): boolean {
  // Read as the session comes on stage, and kept: the effect below says it has arrived, which a
  // later read would take for an earlier mount's.
  const [mount, setMount] = useState(() => ({ id: sessionId, first: !arrived(sessionId) }));
  if (mount.id !== sessionId) setMount({ id: sessionId, first: !arrived(sessionId) });

  // With a browser that keeps nothing, the next mount arrives again.
  useEffect(() => setKept('arrived', sessionId, true), [sessionId]);

  return mount.id === sessionId && mount.first && !calm;
}
