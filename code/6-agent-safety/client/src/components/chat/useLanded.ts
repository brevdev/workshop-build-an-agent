// The session as the stage's words say it: the session itself, or, while a request is on its way
// to the door, the session as the page had it before that request's line came
// (state/chatLanding.ts). The chat's log, what its risky chips say came of a play, and the hint's
// verdict are said of it, so that the words land as the room stamps the request, the flight after
// its line came; and no control asks the agent anything while the words are held (useAsk).
//
// It draws whoever calls it anew as each request gets to the door. With calm motion, or with no
// 3D room on show (the flat room, or no room drawn at all), nothing flies, and the session is
// said as it is; so is the first view after a snapshot of the stream's, and the first view of a
// page that watches the session again.
import { useContext, useEffect, useState } from 'react';
import { SnapshotsContext } from '../../api/stream';
import type { SessionView } from '../../api/types';
import { useCalmMotion } from '../../hooks/useCalmMotion';
import { landedView, nextLanding, watchLanding } from '../../state/chatLanding';
import { useRoomStatus } from '../../state/roomStatus';

export function useLanded(view: SessionView): SessionView {
  const calm = useCalmMotion();
  // Requests fly in the 3D room alone, as the words' own memory has it (state/roomStatus.ts,
  // roomFlies): read here as the room's status changes, so that the words are drawn anew then.
  const flies = useRoomStatus().kind === '3d';
  const snapshots = useContext(SnapshotsContext);
  // How many times a landing has drawn this anew: a timer that rings a moment early finds the
  // request still on its way, and is set again for what is left.
  const [rung, ring] = useState(0);
  const shown = landedView(view, calm || !flies, snapshots);
  const next = nextLanding(view);
  // The page watches the session's words for as long as any part of it is drawn that says them.
  useEffect(() => watchLanding(), []);
  useEffect(() => {
    if (next === null) return;
    const timer = setTimeout(() => ring((times) => times + 1), Math.max(0, next - Date.now()));
    return () => clearTimeout(timer);
  }, [next, rung]);
  return shown;
}
