import { type RefObject, useLayoutEffect } from 'react';

// As the element goes from the page, the focus it holds goes to the resting place round it
// (data-focus-rest, a11y/layers.ts: the 3D room's box, or the pieces panel) rather than to the
// page, as Reset view's goes to the room. It moves while the element is still there, before the
// browser would drop it, and only if the element has it.
export function useFocusRest(ref: RefObject<HTMLElement | null>): void {
  useLayoutEffect(() => {
    const node = ref.current;
    return () => {
      if (node === null || document.activeElement !== node) return;
      node.parentElement?.closest<HTMLElement>('[data-focus-rest]')?.focus({ preventScroll: true });
    };
  }, [ref]);
}
