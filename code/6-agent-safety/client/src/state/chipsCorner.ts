// Where the agent's chips stand over the room, for the room's own words to keep off. The
// builder lays its models' chips, and under them the rows of its tools and its skills, over the
// top right corner of the box the stage leaves free of the room (RoomArea), and the room places
// a model's badge over the cloud in that same box (placeTags), knowing nothing of the builder.
// Before the tools had a row the chips ended over the badge; with it they reach its place. So
// the builder says here what the browser gave its chips, which alone knows how many lines the
// tools take, and the room reads it.
import { useSyncExternalStore } from 'react';

// The box round the chips, by its edges, in CSS px from the top-left of the box they stand in:
// the band the room keeps its words to (placeTags, freeBand).
export type ChipsCorner = { l: number; t: number; r: number; b: number };

let corner: ChipsCorner | null = null;
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// The box as the builder said it last; null with no chip over the room, and where no builder
// stands over it.
export function useChipsCorner(): ChipsCorner | null {
  return useSyncExternalStore(subscribe, () => corner);
}

// Nothing is told when nothing changed.
export function setChipsCorner(next: ChipsCorner | null): void {
  const same =
    next === null || corner === null
      ? next === corner
      : next.l === corner.l && next.t === corner.t && next.r === corner.r && next.b === corner.b;
  if (same) return;
  corner = next;
  for (const listener of listeners) listener();
}
