import { createContext, useCallback, useContext, useRef, useState } from 'react';
import { ApiError, errorMessage } from '../api/client';
import type { Notice } from '../api/stream';
import { plainRefusal } from '../content/notices';

export type PushNotice = (text: string, level: Notice['level']) => void;

// Where a failed call says so: App provides the stream hook's pushNotice. Outside it, the console.
export const PushNoticeContext = createContext<PushNotice>((text) => console.error(text));

// What a visitor is told in place of a notice the page pushed itself. A notice is pushed in the
// words of whoever spoke, the web app's for a refusal, and keeps them: technical mode shows them
// as they are. Everywhere else the notices show this line in their place (NoticeToasts). It is
// kept here, beside the notice and not in it: a notice is the stream's, text and level, and what
// was asked and how the web app answered, which the line is made from, are known only where the
// call was made.
//
// Each line is noted with its sentence, what was asked, and the moment: one sentence can refuse
// two asks, as "The room is being emptied…" refuses every one, and each ask has its own line. The
// stream shows a repeated error once, so the notice on show is the first refusal's, and it keeps
// the line it came with whatever is refused in the same words after it.
//
// The newest fifty are kept: a refusal that names an id is said once and never again.
const TOLD_KEPT = 50;
type Told = { text: string; asked: string; plainly: string; at: number };
let told: Told[] = [];

// Notes that the notice `text`, pushed now for what was asked (`asked`: the call's path under
// /api; nothing for a notice that is no call's), is said to a visitor as `plainly`. The
// presenter's own notices are noted with their own words: whoever asked for a recovery reads
// what came of it.
export function tellVisitors(text: string, plainly: string, asked = ''): void {
  told = [...told, { text, asked, plainly, at: Date.now() }].slice(-TOLD_KEPT);
}

// What a visitor is told in place of the notice `text` that came at `ts` (in seconds, as a
// notice has it), if the page noted it: the line noted last for that sentence by then, and of
// two noted in one moment the first, whose push made the notice. With no moment given, or for
// a notice older than anything noted of its sentence, the first line noted for it.
export function toldVisitors(text: string, ts?: number): string | undefined {
  const lines = told.filter((each) => each.text === text);
  const came = ts === undefined ? -Infinity : Math.round(ts * 1000);
  const by = lines.filter((each) => each.at <= came);
  if (by.length === 0) return lines[0]?.plainly;
  const last = by[by.length - 1].at;
  return by.find((each) => each.at === last)?.plainly;
}

// Lets go of all of it. For tests: each starts from a page that has pushed nothing.
export function forgetTold(): void {
  told = [];
}

// The id of the session the screen shows, as it is at the moment it is asked: App provides the
// stream hook's currentSession. Outside it, none.
export const CurrentSessionContext = createContext<() => string | null>(() => null);

// Runs a component's calls to the web app. A call that fails shows its error as a notice: the
// web app's own words for a refusal, for technical mode, with the plain line a visitor reads in
// their place, by the kind of refusal and by what was asked (content/notices.ts). Nothing is
// said when the session the call was made in is gone by the time it
// answers: a call that was out over a reset is refused into the next attendee's session, whose
// snapshot has cleared the last one's notices, and the refusal is not theirs to read. `run`
// answers whether it succeeded. While a call is out, `busy` is true and `run` takes no other, so a
// second click waits for the first. `done` turns true when a call succeeds and stays true while
// the component lives: a button that moves the session on stays down with
// `disabled={busy || done}`, since the phase change that takes the screen away comes a moment
// after the answer.
export function useApiAction(): {
  run: (call: () => Promise<unknown>) => Promise<boolean>;
  busy: boolean;
  done: boolean;
} {
  const pushNotice = useContext(PushNoticeContext);
  const currentSession = useContext(CurrentSessionContext);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const out = useRef(false);

  const run = useCallback(
    async (call: () => Promise<unknown>) => {
      if (out.current) return false;
      out.current = true;
      setBusy(true);
      const madeIn = currentSession();
      try {
        await call();
        setDone(true);
        return true;
      } catch (e) {
        if (currentSession() === madeIn) {
          const said = errorMessage(e);
          tellVisitors(said, plainRefusal(e), e instanceof ApiError ? e.asked : undefined);
          pushNotice(said, 'error');
        }
        return false;
      } finally {
        out.current = false;
        setBusy(false);
      }
    },
    [pushNotice, currentSession],
  );

  return { run, busy, done };
}
