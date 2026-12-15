import { useCallback, useEffect, useEffectEvent, useState } from 'react';

// What shows for a while, by name: from a time until a time, in ms on the page's clock.
type Span = { from: number; until: number };
type Kept = { session: string; now: number; spans: Record<string, Span> };

// Starts a thing's time: `delay` ms from now, for `ms`.
export type Show = (name: string, delay: number, ms: number) => void;

const running = (spans: Record<string, Span>, now: number) =>
  Object.fromEntries(Object.entries(spans).filter(([, span]) => span.until > now));

// The things over the room that show for a while and then go, as a rule's pill does, and a
// badge's light: `show` starts one's time, and `on` says whether it is its time now. One shown
// again starts over. `due` says whether one's time is set and not yet over, to come or now,
// by the clock: for whoever would start it again, outside a render. A new session has none of
// the last one's.
export type Whiles = {
  on: (name: string) => boolean;
  due: (name: string) => boolean;
  show: Show;
};

export function useWhiles(session: string): Whiles {
  const [kept, setKept] = useState<Kept>({ session, now: 0, spans: {} });
  if (kept.session !== session) setKept({ session, now: 0, spans: {} });
  const show = useCallback<Show>((name, delay, ms) => {
    setKept((was) => {
      const now = Date.now();
      const span = { from: now + delay, until: now + delay + ms };
      return { ...was, now, spans: { ...running(was.spans, now), [name]: span } };
    });
  }, []);
  // The clock is read again as the next of the times comes: one that starts, or one that ends.
  const tick = useEffectEvent(() => {
    setKept((was) => {
      const now = Date.now();
      return { ...was, now, spans: running(was.spans, now) };
    });
  });
  useEffect(() => {
    const times = Object.values(kept.spans).map((span) =>
      span.from > kept.now ? span.from : span.until,
    );
    if (times.length === 0) return;
    const timer = setTimeout(tick, Math.max(0, Math.min(...times) - Date.now()));
    return () => clearTimeout(timer);
  }, [kept]);
  const on = (name: string) => {
    const span = kept.session === session ? kept.spans[name] : undefined;
    return span !== undefined && span.from <= kept.now && kept.now < span.until;
  };
  const due = (name: string) => {
    const span = kept.session === session ? kept.spans[name] : undefined;
    return span !== undefined && Date.now() < span.until;
  };
  return { on, due, show };
}
