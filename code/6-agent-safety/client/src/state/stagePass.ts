// The steps of the pass as the stage on show has them, each with its press, for whoever stands
// outside the stage: the presenter's menu, which App mounts beside the screens.
//
// The steps and their presses are made in one place, on the stage, inside the builder's drag and
// drop (usePassSteps, which StagePass calls once for the whole stage). The stage leaves them here
// after each time it is drawn, with the view they were read from, and takes them back as it goes:
// while no stage is up there are none, and there is nothing to skip. So the technical dock's
// chips and the presenter's skips press the same steps, and a press made through one is out for
// the other too.
import { useEffect, useSyncExternalStore } from 'react';
import type { SessionView } from '../api/types';
import { useLeaving } from '../hooks/useLeaving';
import type { PassSteps } from './usePassSteps';

// What the stage offers: the session as it shows it, and the steps of the pass read from it.
export type StagePass = { view: SessionView; pass: PassSteps };

let offered: StagePass | null = null;
const followers = new Set<() => void>();

// The stage's steps as they stand now, or null when no stage is up: told to whoever follows.
export function offerPass(next: StagePass | null): void {
  if (next === null && offered === null) return;
  offered = next;
  for (const follower of [...followers]) follower();
}

// What the stage on show offers, or null with none up.
export function stagePass(): StagePass | null {
  return offered;
}

// Calls `follower` each time the stage offers its steps anew, or takes them back, until what
// this returns is called.
export function onStagePass(follower: () => void): () => void {
  followers.add(follower);
  return () => {
    followers.delete(follower);
  };
}

// The stage's part: its steps are offered after each time it is drawn, as they then are, and
// taken back as it goes. A stage on its way out (useLeaving) offers none: App keeps it mounted
// for its slide, with the last view it was given, and that session is no longer the one to act
// on.
export function useOfferPass(view: SessionView, pass: PassSteps): void {
  const leaving = useLeaving();
  useEffect(() => {
    offerPass(leaving ? null : { view, pass });
  });
  useEffect(() => () => offerPass(null), []);
}

// A reader's part: what the stage on show offers, as it changes.
export function useStagePass(): StagePass | null {
  return useSyncExternalStore(onStagePass, stagePass);
}
