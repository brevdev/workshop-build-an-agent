import { useCallback, useState } from 'react';
import type { Size } from './placeTags';

// The way a tag says its size, by its name among the sizes: as the browser lays it out, or null
// as it goes for good.
export type OnSize = (id: string, size: Size | null) => void;

// The sizes of the tags over the room as the browser lays them out, by name, for placeTags to
// place them by, and the way a tag says its own (Tag). A size said again changes nothing. A tag
// laid out with no size has none, as the approval card's box has once its slot renders nothing;
// nor has one that says it is gone. One that has gone without a word keeps its size, for the tag
// that takes its place, as the next line's bubble takes the last one's.
export function useSizes(): [Record<string, Size>, OnSize] {
  const [sizes, setSizes] = useState<Record<string, Size>>({});
  const onSize = useCallback<OnSize>((id, size) => {
    setSizes((was) => {
      const had = was[id];
      if (size === null || size.w <= 0 || size.h <= 0) {
        if (had === undefined) return was;
        const rest = { ...was };
        delete rest[id];
        return rest;
      }
      return had?.w === size.w && had.h === size.h ? was : { ...was, [id]: size };
    });
  }, []);
  return [sizes, onSize];
}
