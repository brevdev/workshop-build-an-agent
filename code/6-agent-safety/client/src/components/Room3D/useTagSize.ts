import { useEffect, useState } from 'react';
import type { OnSize } from './useSizes';

// The ref of an element that says its size as the browser lays it out, under `id` (useSizes): its
// box, padding and border included, or its content's where the browser gives no border box.
// jsdom, which lays nothing out, says no size. With `forget`, the element says that it is gone as
// it goes.
export function useTagSize(
  id: string,
  onSize: OnSize,
  forget = false,
): (node: HTMLElement | null) => void {
  const [node, setNode] = useState<HTMLElement | null>(null);
  useEffect(() => {
    if (node === null) return;
    const observer =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(([entry]) => {
            const box = entry.borderBoxSize?.[0];
            onSize(
              id,
              box === undefined
                ? { w: entry.contentRect.width, h: entry.contentRect.height }
                : { w: box.inlineSize, h: box.blockSize },
            );
          });
    observer?.observe(node);
    return () => {
      observer?.disconnect();
      if (forget) onSize(id, null);
    };
  }, [node, id, onSize, forget]);
  return setNode;
}
