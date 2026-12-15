// The pace of the robot's bubble, kept readable however fast the agent works. The real agent's
// calls finish in some 50 ms, and its model thinks for about 2 s between them: a bubble that said
// each call only while it ran showed most of them for a fraction of a second, or not at all, and
// nothing in between. Here each line stays up long enough to read (holdOf), a newer one waits its
// turn, the newest only, as the robot's walks do (scene/robot/walk.ts), and while the agent waits
// on its model the bubble says so. It never says a call before the call has begun: it may run a
// line behind the agent, never ahead of it.
//
// The bubble is the room's one piece of routine words (components/Room3D/routine.ts), and says
// only what nothing else on the page says at that moment. So it names no model: the room shows
// which one a step went to, at the model's own place. It says nothing of a run that waits at the
// door: the door's card says so, and the request's stamp. And it does not say a reply again,
// which the chat shows whole (hooks/useRobotWords.ts). Pure: the hook brings the clock.
import type { ItemId } from '../api/types';
import { REPLY_MS } from '../content/items';

// A line the bubble may say: a call under way, by its message's id, with the object it uses; what
// is said of a run that is over, in its reply's place, by the run's id; or that the agent is
// thinking. A call carries the model its message's turn was routed to, by its menu id; none for
// the twin's, which has no Switchyard.
export type Line = {
  key: string;
  words: string;
  kind: 'call' | 'reply' | 'thinking';
  item: ItemId | null;
  model: string | null;
};

// What the transcript asks of the bubble now, for the run it is about (the id of the message that
// began it): the line, if any, and while the agent is thinking, its run in flight with no call
// under way, the thinking line (thinkingLine). A call under way that the bubble has no words for
// is neither.
export type Wanted = { run: string | null; line: Line | null; thinking: Line | null };

// What the bubble says, since when (ms), the newest line that waits its turn, and the keys of the
// lines already said in this run, each of which is said once.
export type Pace = {
  run: string | null;
  shown: Line | null;
  since: number;
  waiting: Line | null;
  said: string[];
};

export const IDLE_PACE: Pace = { run: null, shown: null, since: 0, waiting: null, said: [] };

// While the agent waits on its model, between its calls and before its first.
export const THINKING_WORDS = 'Thinking…';

// The thinking line, while the agent waits on its model: "Thinking…", whichever model Switchyard
// routed the turn to. It names none, as it once did ("Lightning is thinking…"): the model's own
// place lights as a step goes to it, and a step handed to the other model is no new line to read.
export function thinkingLine(): Line {
  return { key: 'thinking', words: THINKING_WORDS, kind: 'thinking', item: null, model: null };
}

// How long a call's words stay up at least, in ms: a short line for 2.5 s, a longer one longer, as
// a reader needs, up to 6 s.
export const HOLD_MIN_MS = 2500;
export const HOLD_MAX_MS = 6000;
const HOLD_BASE_MS = 1500;
const HOLD_PER_CHARACTER_MS = 50;

// How long `line` stays up at least: what is said of a run that is over its REPLY_MS, and the
// thinking line no time at all, as anything that comes next is news.
export function holdOf(line: Line): number {
  if (line.kind === 'reply') return REPLY_MS;
  if (line.kind === 'thinking') return 0;
  const characters = Array.from(line.words).length;
  const hold = HOLD_BASE_MS + HOLD_PER_CHARACTER_MS * characters;
  return Math.min(HOLD_MAX_MS, Math.max(HOLD_MIN_MS, hold));
}

// The pace at `now`, given what the transcript wants. A new run starts afresh. A line not yet said
// comes up at once, unless the line up holds: then it waits, in place of any older one. A line up
// or waiting takes the model its message names now (named). Once the line up has had its time,
// the one that waits comes up; else a call still under way stays; else, while the agent waits on
// its model, it is thinking; else nothing.
export function pace(p: Pace, wanted: Wanted, now: number): Pace {
  let q: Pace = p.run === wanted.run ? p : { ...IDLE_PACE, run: wanted.run, since: now };
  const { line, thinking } = wanted;
  if (line !== null) q = named(q, line);
  if (line !== null && !q.said.includes(line.key) && line.key !== q.waiting?.key) {
    q = holds(q, now) ? { ...q, waiting: line } : show(q, line, now);
  }
  if (holds(q, now)) return q;
  if (q.waiting !== null) return show(q, q.waiting, now);
  if (q.shown?.kind === 'call' && line?.key === q.shown.key) return q;
  if (thinking !== null) {
    return q.shown?.key === thinking.key ? q : { ...q, shown: thinking, since: now };
  }
  return q.shown === null ? q : { ...q, shown: null, since: now };
}

// When the pace next changes with no news from the transcript: as the line up has had its time.
// Null while nothing holds, as while the agent thinks.
export function nextChange(p: Pace): number | null {
  if (p.shown === null || p.shown.kind === 'thinking') return null;
  return p.since + holdOf(p.shown);
}

// What the bubble says.
export function wordsOf(p: Pace): string | null {
  return p.shown?.words ?? null;
}

// The object in use as the bubble says it: the shown call's, else none.
export function litOf(p: Pace): ItemId | null {
  return p.shown?.kind === 'call' ? p.shown.item : null;
}

// The model of the line that is up, by its menu id: the shown call's, else none. No tag names
// it now.
export function taggedOf(p: Pace): string | null {
  return p.shown?.model ?? null;
}

// The pace with `line`'s model on the line up, or the one that waits, that has its key: the server
// may name a message's model after its words came in, and the line has it as soon as it does. The
// line keeps its time.
function named(p: Pace, line: Line): Pace {
  if (p.shown?.key === line.key && p.shown.model !== line.model) {
    return { ...p, shown: { ...p.shown, model: line.model } };
  }
  if (p.waiting?.key === line.key && p.waiting.model !== line.model) {
    return { ...p, waiting: { ...p.waiting, model: line.model } };
  }
  return p;
}

// Whether the line up still has its time to run.
function holds(p: Pace, now: number): boolean {
  return p.shown !== null && now - p.since < holdOf(p.shown);
}

function show(p: Pace, line: Line, now: number): Pace {
  return { ...p, shown: line, since: now, waiting: null, said: [...p.said, line.key] };
}
