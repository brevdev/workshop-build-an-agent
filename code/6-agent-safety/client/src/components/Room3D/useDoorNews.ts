import { useEffect, useEffectEvent, useRef } from 'react';
import type { SessionView } from '../../api/types';
import { unkeyed } from '../../content/room';
import { atTheDoor } from '../../content/roomLabels';
import type { Anchors } from '../../scene';
import type { Show } from './useWhiles';

// How long a rule's pill shows once its plate has landed on the door, how long after the plate,
// and how long once a request has passed under it. In ms, the first two the other branch's.
// The last is shorter than that branch's 1800: a request let out is routine, and its words go
// sooner than a stop's, so that a busy turn reads calmly. It is also over before a request
// that rode to the door is out of sight (scene/room/tube.ts, leaves: 360 + 900 ms from the
// door), whose tag names its host meanwhile, the pill staying in (BoothWords.tsx).
export const PILL_LANDED_MS = 3400;
export const PILL_AFTER_MS = 250;
export const PILL_PASSED_MS = 1200;

// The door's news, for its rules' pills (`show`, as "pill:<host:port>"): a rule's pill shows for
// a while once its plate has landed on the door, a moment after it, and again as a request the
// door lets out passes under it: `reach` ms after its line, the time a request takes to get to
// the door, where one rides there (a model's call rides nothing, and its pill shows at once).
// A connection its rule allowed while the door has no key for it passed under no plate: the
// door stopped that request (content/room.ts, unkeyed), and its pill does not show.
// `plates` are the session's, and `anchors` say which of them the scene has on the door, in
// sight. A plate the session had when the room came up is no news, nor a line the feed had
// then: a reload shows the door at rest, and so does a new session.
export function useDoorNews(
  view: SessionView,
  plates: { key: string }[],
  anchors: Anchors | null,
  show: Show,
  reach = 0,
): void {
  // The session as it was last looked at: its plates, and the last line of its feed.
  const seen = useRef<{ session: string; keys: Set<string>; line: string | null } | null>(null);
  // The plates that came since, and are not on the door yet.
  const landing = useRef(new Set<string>());
  const keys = plates.map((plate) => plate.key);
  const line = view.feed.at(-1)?.id ?? null;
  const onDoor = keys.filter((key) => anchors?.plates[key]?.visible === true);
  const look = useEffectEvent(() => {
    const was = seen.current;
    seen.current = { session: view.id, keys: new Set(keys), line };
    if (was === null || was.session !== view.id) {
      landing.current.clear();
      return;
    }
    for (const key of keys) if (!was.keys.has(key)) landing.current.add(key);
    for (const key of [...landing.current]) {
      if (!keys.includes(key)) landing.current.delete(key);
      else if (onDoor.includes(key)) {
        landing.current.delete(key);
        show(`pill:${key}`, PILL_AFTER_MS, PILL_LANDED_MS);
      }
    }
    if (line === was.line) return;
    // The lines since the last one seen; with that one gone from the feed, none is taken as new.
    const from = was.line === null ? 0 : view.feed.findIndex((item) => item.id === was.line) + 1;
    if (was.line !== null && from === 0) return;
    for (const item of view.feed.slice(from)) {
      const { event } = item;
      const key = `${event.host}:${event.port}`;
      if (event.kind !== 'allowed' || !keys.includes(key) || unkeyed(item)) continue;
      show(`pill:${key}`, atTheDoor(item) ? reach : 0, PILL_PASSED_MS);
    }
  });
  // Looked at again as the session's plates change, as one of them lands, and as the feed grows.
  const inSession = keys.join(' ');
  const landed = onDoor.join(' ');
  useEffect(() => look(), [view.id, inSession, landed, line]);
}
