// The backend's events as the page has had them, for technical mode's strip, which shows what
// happened while the page watched: each phase the session went through, each change of the
// seats, each step of the seal, each piece, each turn's model (technical/technicalLog.ts). The
// other branch's live page wrote its strip as the events came, whether or not technical mode was
// on; this keeps the events, and the strip is made from them.
//
// The log starts with this module, which the stage's dock imports, and the stage is part of the
// app from its first line: so the events are kept from the page's load on, with the dock open or
// not. It follows the stream (api/stream.ts), and nothing else.
//
// It is one session's. Its first event is the snapshot that brought the session to this page,
// and every event after it is that session's. A reset tears the old session down first, and
// what the backend says of that, its sandbox deleted and its agent stopped, comes before the
// reset's `phase` event: those are still the old session's events, and are kept as its last.
// Then the backend says the reset has begun (its `phase` event to `reset`), and the log is
// cleared at once, for the page's own reset or anyone's, and nothing is kept until the next
// snapshot, which follows and is the next session's first. A snapshot of another session clears
// it too, and starts it again. The answer to the page's own reset is no moment to clear it at:
// the web app answers once the reset is over, after the next session's snapshot has gone out.
//
// It keeps 2,000 events: past that the oldest after the first snapshot go, and that snapshot
// stays, since the strip's lines begin from the session as it was then.
import { type ArrivedEvent, onStreamEvents } from '../api/stream';
import type { SessionView } from '../api/types';

// An event as the log keeps it: its type, its data, and when it arrived, in ms since the epoch.
export type TechEvent = ArrivedEvent;

const EVENTS_KEPT = 2000;

// The events the strip has a line for. The rest are the view's alone, a reply as it streams among
// them, which would fill the log in one answer.
const KEPT_TYPES = new Set([
  'snapshot',
  'phase',
  'selection',
  'twin',
  'sandbox',
  'feed',
  'run',
  'routing',
  'export',
  'notice',
]);

// The session whose events are kept, by its id, or null until a snapshot says; its events, oldest
// first; and those who listen for the next. The list is made anew for each event, so that one a
// reader was given never changes.
let session: string | null = null;
let events: readonly TechEvent[] = [];
const listeners = new Set<() => void>();

function keep(kept: readonly TechEvent[]): void {
  events = kept;
  for (const listener of listeners) listener();
}

function take(event: ArrivedEvent): void {
  if (!KEPT_TYPES.has(event.type)) return;
  if (event.type === 'phase' && (event.data as { phase?: string }).phase === 'reset') {
    forgetTechEvents();
    return;
  }
  if (event.type === 'snapshot') {
    const { id } = event.data as SessionView;
    if (id !== session) {
      session = id;
      keep([event]);
      return;
    }
  }
  if (session === null) return;
  const next = [...events, event];
  const over = next.length - EVENTS_KEPT;
  keep(over > 0 ? [next[0], ...next.slice(1 + over)] : next);
}

// The session's events so far, oldest first: its snapshot, then the newest 1,999 after it.
export function techEvents(): readonly TechEvent[] {
  return events;
}

// Tells `listener` of each change to the list, until what this returns is called.
export function onTechEvents(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// Let go of every event kept, and of the session they were of: nothing is kept until the next
// snapshot. A reset does this, and each test, to start from a page that has had none.
export function forgetTechEvents(): void {
  session = null;
  keep([]);
}

onStreamEvents(take);
