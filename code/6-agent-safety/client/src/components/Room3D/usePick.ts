import { useEffect, useEffectEvent } from 'react';
import type { SessionView } from '../../api/types';
import type { Show } from './useWhiles';

// How long a model's badge stays lit after a step went to it, in ms: the other branch's.
export const BADGE_LIT_MS = 2600;

// Each step of the shell's agent lights the badge of the model it went to for a moment (`show`,
// as "live:<model>"), as the session's routing names the model: the run's first step, a step up
// to the capable model, one handed back, and the same model again alike. That badge, by the
// model's own home, is all that says which model Switchyard picked: the hook gives nothing back
// for a tag by the switch to name, as it did, since the switch and the model's place show the
// pick with less to read. Nothing is lit before the session's first step.
export function usePick(view: SessionView, show: Show): void {
  const routed = view.routing.shell;
  const stepped = useEffectEvent(() => {
    if (routed !== null) show(`live:${routed}`, 0, BADGE_LIT_MS);
  });
  useEffect(() => stepped(), [view.id, routed]);
}
