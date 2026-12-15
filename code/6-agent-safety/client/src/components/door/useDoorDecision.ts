import { useMemo } from 'react';
import { api } from '../../api/client';
import { useApiAction } from '../../hooks/useApiAction';

// The visitor's decision at the door, as the card presses it: a yes for the draft on show, or a
// no with its reason, and whether one is on its way to the web app, when no other can be made.
export type DoorDecision = {
  busy: boolean;
  approve: (chunkId: string) => void;
  reject: (chunkId: string, reason: string) => void;
};

// The decision at the door, for whoever mounts the room to hold (StageScreen) and hand the
// door's slot. The room draws the slot, and the room is one of two: where the 3D room gives way
// to the flat one, the card is mounted anew, and a decision on its way to the web app must hold
// the new card as it held the old. So what is on its way is kept here, above the room, and not
// in the card. A decision the web app refuses says why in a notice, and can be made again.
export function useDoorDecision(): DoorDecision {
  const { run, busy } = useApiAction();
  return useMemo(
    () => ({
      busy,
      approve: (chunkId) => void run(() => api.approve(chunkId)),
      reject: (chunkId, reason) => void run(() => api.reject(chunkId, reason)),
    }),
    [run, busy],
  );
}
