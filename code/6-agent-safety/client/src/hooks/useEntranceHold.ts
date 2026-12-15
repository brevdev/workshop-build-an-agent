import { type RefObject, useCallback, useEffect, useState } from 'react';
import { focusLost } from '../a11y/layers';

// How long a hold lasts at most: the card's entrance, a spring that framer-motion ends at about
// 0.6 s (604 ms measured in Chromium), with room to spare, so that a card whose entrance never says
// it ended cannot stay out of reach.
export const ENTRANCE_HOLD_MAX_MS = 1000;

// The hold of a card that the door turned to on its own, where another card was: until the card's
// entrance ends (`entered`, its onAnimationComplete, or ENTRANCE_HOLD_MAX_MS, whichever comes
// first), a click begun on the card it replaced must not land on it, so it is `held`, out of reach
// of the pointer and of the keyboard. A card turned to with Next, or the first card at the door, is
// not held: what it shows is what was clicked for. `hold` is read once, as the card mounts.
//
// Once the hold is over, the focus that was lost as the card it replaced went, on nothing or on
// the page, goes to `heading`; focus that is elsewhere, as in the chat, stays there.
export function useEntranceHold(
  hold: boolean,
  heading: RefObject<HTMLElement | null>,
): { held: boolean; entered: () => void } {
  const [heldAtFirst] = useState(hold);
  const [held, setHeld] = useState(hold);
  const entered = useCallback(() => setHeld(false), []);

  useEffect(() => {
    if (!held) return;
    const timer = setTimeout(entered, ENTRANCE_HOLD_MAX_MS);
    return () => clearTimeout(timer);
  }, [held, entered]);

  useEffect(() => {
    // The screen never scrolls: focus must not scroll it.
    if (heldAtFirst && !held && focusLost()) heading.current?.focus({ preventScroll: true });
  }, [heldAtFirst, held, heading]);

  return { held, entered };
}
