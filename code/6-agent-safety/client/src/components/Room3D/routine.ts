// The room's routine words keep to a budget, so that a busy turn reads calmly: ROUTINE_WORDS of
// them shows at a time, which is one.
//
// Routine are the words that say what is going on, which the chat and the panels say too: the
// caption of the beat a piece plays, the robot's bubble, the tag of a request on its way, before
// the door has stamped it, and a rule's pill in its time (useDoorNews.ts). What OpenShell did is
// never counted, and never retired: a request's tag once the door has stamped it, Allowed as
// much as Denied, Waiting or Rejected; a stop's words at its thing; and the door's card. Nor is
// what the visitor asked for themselves: the label of the thing they point at, and the pill of
// the plate they point at.
//
// A routine word goes by a name that begins with its kind: "caption:", "bubble:", "request:" or
// "pill:". Which of them has the room's one place is the kind's to say (rank), and among those
// of one kind the newest's.

// How many routine words show at once.
export const ROUTINE_WORDS = 1;

// A routine word by its name, and whether it was retired: one retired stays out for the rest of
// its time, and does not come back as the one that took its place goes.
export type Routine = { name: string; out: boolean };

// How much a routine word's kind matters, the higher the more. The caption of a piece going in
// comes first: the visitor has just asked for the piece, and the robot's line then is of the
// turn before. The robot's bubble comes before a request's tag and a rule's pill: it says what
// the agent is doing, and the door's stamp says the rest as the request gets there.
const RANKS: [prefix: string, rank: number][] = [
  ['caption:', 2],
  ['bubble:', 1],
];

// The rank of a routine word, by the kind its name begins with: 0 for a tag, a pill, and any
// name of no kind.
export function rank(name: string): number {
  return RANKS.find(([prefix]) => name.startsWith(prefix))?.[1] ?? 0;
}

// The routine words as they are counted now, the oldest first. `was` is the count before, and
// `now` names those whose time it is, in the order they are to be taken as having come where
// several come at once. One whose time is over is forgotten: shown again, it is new. Each new
// one is the newest, and while more than `most` show, one of them is retired: the one that
// matters least (`ranked`), and of those that matter the same, the oldest.
export function budget(
  was: Routine[],
  now: string[],
  most = ROUTINE_WORDS,
  ranked: (name: string) => number = rank,
): Routine[] {
  const kept = was.filter((each) => now.includes(each.name));
  const fresh = now.filter((name) => !kept.some((each) => each.name === name));
  const all = [...kept, ...fresh.map((name) => ({ name, out: false }))];
  const showing = all.filter((each) => !each.out);
  const over = showing.length - most;
  if (over <= 0) return all;
  // The ones to retire, the least first: the sort is stable, so equals stay oldest first.
  const least = [...showing].sort((a, b) => ranked(a.name) - ranked(b.name)).slice(0, over);
  return all.map((each) => (least.includes(each) ? { ...each, out: true } : each));
}

// Whether two counts are one: the same words in the same order, the same ones retired.
export function sameCount(a: Routine[], b: Routine[]): boolean {
  const alike = (each: Routine, i: number) => each.name === b[i].name && each.out === b[i].out;
  return a.length === b.length && a.every(alike);
}
