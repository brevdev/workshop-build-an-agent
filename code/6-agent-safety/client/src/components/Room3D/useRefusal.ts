import { useContext, useEffect, useEffectEvent, useRef, useState } from 'react';
import { SnapshotsContext } from '../../api/stream';
import type { SessionView } from '../../api/types';
import { currentRun } from '../../content/items';
import { type Refusal, refusalAt } from '../../content/roomLabels';
import { last, stageRoom, stoppedOnArrival } from '../../director/boothFeed';
import { useWhiles } from './useWhiles';

// How long a refusal's words stay at its thing, in ms: about 4 s, as on the other branch's page.
export const REFUSAL_MS = 4000;

// The refusal the room pins at a thing now, or null: the latest line of the feed that is one
// (content/roomLabels.ts, refusalAt), for REFUSAL_MS from when it came. Each refusal has its
// time once; a later one takes its place. It goes on the next ask to the agent, on a snapshot
// of the stream, and with its session; and what the feed held as the room came up, or as a
// snapshot brought it, is no news: a reload pins nothing.
//
// `reach` is how long a request is on its way to the door, in ms, where one flies there: the
// guard's words come with its hand. Where the guard waits for the message it stopped to reach
// the door, they come then, `reach` on; where no request rides, as for a stop that comes once
// its run is over, or a run's later try, the guard's hand is up at once, and so are its words
// (director/boothFeed.ts, stoppedOnArrival, which the room's director goes by). The rule is
// asked as the director asks it, of the view before this one and this one: the view the hook
// was last drawn with (`before`), not the one at the feed's last line, which may be many views
// old, with a run still under way in it that has ended since. And the guard's words that are
// to come, or showing, are a later stop's words too: an agent stopped again as it tries again
// does not put them off, or start their time over. The records and the desk are where the
// agent is, and their words are at once.
export function useRefusal(view: SessionView, reach = 0): Refusal | null {
  const snapshots = useContext(SnapshotsContext);
  const whiles = useWhiles(view.id);
  const [pinned, setPinned] = useState<{ ask: string | null; refusal: Refusal } | null>(null);
  // The feed as it was last looked at: its session, the stream's snapshots, and its last line.
  const seen = useRef<{ session: string; snapshots: number; line: string | null } | null>(null);
  // The session as the hook was last drawn with it: the view before this one.
  const before = useRef(view);
  const line = view.feed.at(-1)?.id ?? null;
  const ask = currentRun(view.transcripts.shell)?.opener.id ?? null;
  const look = useEffectEvent(() => {
    const was = seen.current;
    seen.current = { session: view.id, snapshots, line };
    // The room as it comes up, another session, and a snapshot: nothing in it is news, and
    // what was pinned is gone.
    if (was === null || was.session !== view.id || was.snapshots !== snapshots) {
      setPinned(null);
      return;
    }
    if (line === was.line) return;
    // The lines since the last one seen; with that one gone from the feed, none is new.
    const from = was.line === null ? 0 : view.feed.findIndex((item) => item.id === was.line) + 1;
    if (was.line !== null && from === 0) return;
    const item = last(view.feed.slice(from), (each) => refusalAt(each) !== null);
    const refusal = item === undefined ? null : refusalAt(item);
    if (item === undefined || refusal === null) return;
    const guards = refusal.thing === 'guard';
    const told = pinned !== null && pinned.ask === ask && pinned.refusal.thing === 'guard';
    if (guards && told && whiles.due('refusal')) return;
    setPinned({ ask, refusal });
    const arriving = stoppedOnArrival(stageRoom(before.current), stageRoom(view));
    const waits = guards && reach > 0 && arriving.includes(item.id);
    whiles.show('refusal', waits ? reach : 0, REFUSAL_MS);
  });
  useEffect(() => look(), [view.id, snapshots, line]);
  // After the look, which reads the view before: every view the hook is drawn with is the
  // next one's `before`, whether or not it brought a line.
  useEffect(() => {
    before.current = view;
  });
  // Gone on the next ask: what was refused was the last one's.
  if (pinned === null || pinned.ask !== ask || !whiles.on('refusal')) return null;
  return pinned.refusal;
}
