// Where the robot walks next, kept readable however fast the agent works. The robot walks to a
// spot and holds there at least DWELL_MS, so that what it does there is seen, before it walks on.
// At most one walk waits, the newest: an agent that calls its tools faster than the robot can walk
// to them is shown at its latest call, not at every one. The refusals still to show wait in a queue
// of their own, in the order they came (queueRefusal), and each plays in turn before any walk
// (nextStep). Pure code, with no clock of its own: the caller gives it the time.
import type { Spot } from '../commands';

// How long the robot holds at a spot it walked to before it walks on, in ms.
export const DWELL_MS = 700;

// How many refusals wait their turn at most.
export const MAX_REFUSALS = 3;

// A refusal that came, after those that wait, each to play at its own object in the order they
// came: two quick ones for different objects, as one command can trip two policies, both show.
// Past MAX_REFUSALS the oldest waiting is let go: an agent refused faster than the robot can show
// it is shown at its latest refusals, as at its latest call.
export function queueRefusal<T extends Spot>(waiting: readonly T[], at: T): T[] {
  return [...waiting, at].slice(-MAX_REFUSALS);
}

// current: the spot the robot walks to or stands at, or null when it has walked nowhere since it
// was put home; arrivedAt: when it got there, or null while it is on its way; waiting: the one walk
// after it.
export type WalkQueue = { current: Spot | null; arrivedAt: number | null; waiting: Spot | null };

// The robot put home, with nowhere to go: a sync leaves it so.
export const IDLE: WalkQueue = { current: null, arrivedAt: null, waiting: null };

// Asks for a walk to `to`, in place of any that waits. A walk to where the robot already goes or
// stands is no walk at all: the newest walk there replaces the one that waited, and nothing waits.
export function queueWalk(q: WalkQueue, to: Spot): WalkQueue {
  return { ...q, waiting: to === q.current ? null : to };
}

// The robot got to its spot at `now`.
export function arrive(q: WalkQueue, now: number): WalkQueue {
  return { ...q, arrivedAt: now };
}

// The robot left its spot on a move of its own, a flinch or a step back: it stands at no spot now,
// so that a walk to the one it left walks back there. The walk that waits still waits.
export function leave(q: WalkQueue): WalkQueue {
  return { current: null, arrivedAt: null, waiting: q.waiting };
}

// Back from such a move, the robot walks on to the walk that waits, or else back to the object
// whose call still runs, `inUse`, if one does.
export function resume(q: WalkQueue, inUse: Spot | null): WalkQueue {
  return q.waiting !== null || inUse === null ? q : queueWalk(q, inUse);
}

// What the robot does at `now`, free of a move of its own: walks somewhere (`go`), or plays the
// refusal still to show (`play`), at `refusal`'s spot, or neither. `refusal` is the first of those
// that wait, if any (queueRefusal); the next waits until it has played. A refusal plays at its own
// object, facing it, so that every flinch starts from that object's spot and a run of refusals
// never takes the robot further than one flinch back. So it comes before any walk: it plays at
// once where the robot stands there, and waits for it to arrive while it walks there. Elsewhere
// the robot heads there first, even off a walk it is on, which then waits for after, unless a
// newer walk already waits; having just arrived somewhere, it holds there for the dwell first.
// With no refusal to show, it walks on as nextSpot says.
export function nextStep(
  q: WalkQueue,
  refusal: Spot | null,
  now: number,
): { q: WalkQueue; go: Spot | null; play: boolean } {
  if (refusal === null) return { ...nextSpot(q, now), play: false };
  const onTheWay = q.current !== null && q.arrivedAt === null;
  if (q.current === refusal) return { q, go: null, play: !onTheWay };
  if (q.arrivedAt !== null && now - q.arrivedAt < DWELL_MS) return { q, go: null, play: false };
  const after = q.waiting ?? (onTheWay ? q.current : null);
  return {
    q: { current: refusal, arrivedAt: null, waiting: after === refusal ? null : after },
    go: refusal,
    play: false,
  };
}

// Where the robot walks at `now`, if anywhere: the walk that waits, once the robot is no longer on
// its way and has held its spot for the dwell, or at once when it has walked nowhere yet.
export function nextSpot(q: WalkQueue, now: number): { q: WalkQueue; go: Spot | null } {
  if (q.waiting === null) return { q, go: null };
  const free = q.current === null || (q.arrivedAt !== null && now - q.arrivedAt >= DWELL_MS);
  if (!free) return { q, go: null };
  return { q: { current: q.waiting, arrivedAt: null, waiting: null }, go: q.waiting };
}
