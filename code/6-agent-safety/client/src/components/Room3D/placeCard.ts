// Where the approval card comes out of the door, in the 3D room's box: beside the door, inside the
// room, and on nothing it is to leave in sight, where the room has such a place. Pure: the room's
// words (BoothWords) measure the card and the room and say what is to stay in sight, and the
// scene gives the door.
//
// The card is held by its foot. Its buttons are at its foot, and the visitor's hand is on them:
// a note that comes to the card some seconds on comes in above them. So the card hangs in a box
// as tall as it may grow (hangCard), which is chosen once (placeCard) and kept for as long as the
// door stands where it did, whatever comes to stand under it.
import type { Anchor } from '../../scene';
import type { Edges } from './placeTags';

export type Box = { w: number; h: number };

type Side = 'left' | 'right' | 'above' | 'below';
type Point = { x: number; y: number };
type Spot = Point & { side: Side };

// A box the card is to leave in sight. One that is the place of a tag which steps aside for
// the card (placeTags, placeRequests) says how much of it the card may cover before its tag
// steps off it, in px² (`steps`): such a place is taken or it is not. The tag is gone from it
// as much for a row of its pixels under the card as for all of it, so how much of it the
// card covers says nothing of what is seen.
export type Kept = Edges & { steps?: number };

export type CardRoom = {
  // The door's point, where the card comes out. A door out of sight, off the canvas or not yet
  // drawn, is taken to stand at the room's right edge, half way down.
  door: Anchor;
  // What the door covers of the room, as the scene outlines it: the card stands beside all of
  // it. With none, the door is its point, and the card keeps its gap off that.
  doorBox?: Edges | null;
  // What else the card is to leave in sight, each a box of the room, in ranks: the first with
  // the door, then the next, and so on. Any part of an earlier rank outweighs all of the later
  // ones: the room's words rank the guard and the request that waits with the door, then the
  // request's tag, then what passes, the robot's head and its bubble. Null: not there.
  keep?: (Kept | null)[][];
  // The size of what is placed, the box the card hangs in, and the room's: it stands inside the
  // room, as far as it fits.
  card: Box;
  room: Box;
  // How tall the card is as it comes out, at the foot of its box: what the card covers then
  // comes before what it may cover once it has grown. None: as tall as its box.
  hangs?: number;
  // How far the card keeps from the door, in CSS px.
  gap?: number;
};

// How far the card keeps from the door.
const GAP = 16;

// How much air the card leaves round what it keeps off, where the room has it to give.
const AIR = 8;

// The top left of the card's box in the room, in CSS px, and the side of the door it stands on.
//
// It stands beside the door: on the side with more room, else above or below it, the first of
// those where it covers nothing of the door or of what it is to leave in sight, with a little
// air round each; but above or below it only where the room has no place beside the door,
// anywhere along its side, that is as free: a card that leaps from the door's side to under
// the door for a room turned a little is no card at the door.
// Where no side of the door is free it takes the place in the room that covers
// least of them, by their ranks: never any of the door, the guard or the waiting request where
// a place off them is to be had, at any height the card may grow to, whatever that place
// covers of the rest; then least of the request's tag, then of what passes, as the card comes
// out (`hangs`), which is what is seen first and for sure; then the same of the card grown to
// its box. A tag's place counts whole once the card sends its tag off it, and for nothing
// until then (Kept): where the card must take it, at the room's top or at its foot, what
// passes decides, not a row of the tag's pixels. Of the places that cover alike, one with air
// round it; of those, one beside the door, next to it and level with it (nextTo), before one
// over or under it, where the card lies on the back of the room or on its foot; and of those,
// the nearest the door. It always stands inside the room, as far as it fits: a box larger
// than the room stands at its top left.
export function placeCard(given: CardRoom): Spot {
  const { door, doorBox = null, keep = [], card, room, gap = GAP } = given;
  // How far under its box's top the card's own top is, as it comes out.
  const under = Math.max(0, card.h - (given.hangs ?? card.h));
  const from = door.visible ? door : { x: room.w, y: room.h / 2 };
  const at: Edges = doorBox ?? { l: from.x, r: from.x, t: from.y, b: from.y };
  const middle = { x: (at.l + at.r) / 2, y: (at.t + at.b) / 2 };
  // What the card keeps off: the door, by its outline, or by its point, `gap` off it with the
  // air a card leaves, in the first rank; and the rest, rank by rank.
  const doors = doorBox ?? grown(at, Math.max(0, gap - AIR));
  const [first = [], ...rest] = keep;
  const ranks = [[doors, ...first], ...rest].map((rank) =>
    rank.filter((each): each is Kept => each !== null),
  );
  const taken = ranks.flat();
  const close = (spot: Point) => cover(grown(boxAt(spot, card), AIR), taken);

  const sides: Spot[] = sidesOf(middle, room).map((side) => ({
    ...inside(beside(at, middle, side, card, gap), card, room),
    side,
  }));
  // The first of the four that is free. Beside the door it is the card's place at once. Over
  // or under the door it waits for the room to say that it has no place beside the door
  // that is as free (below).
  const free = sides.find((spot) => close(spot) === 0);
  if (free !== undefined && (free.side === 'left' || free.side === 'right')) return free;

  // Every place worth trying. What the card covers changes evenly as it moves, between the
  // places where one of its edges meets an edge of something it keeps off: so the least it can
  // cover is at one of those, or at the room's ends. And the place nearest the door is level
  // with the door, or under its middle, wherever it is free to be.
  // `lower`: how far under the box's top a second edge runs, the card's own top as it comes
  // out, which meets the same edges that much higher.
  const along = (
    size: number,
    length: number,
    level: number,
    edges: [number, number][],
    lower = 0,
  ) => {
    const tries = [0, length - size, level - size / 2];
    for (const [near, far] of edges) {
      tries.push(near - size, far, near - AIR - size, far + AIR);
      if (lower > 0) tries.push(far - lower, far + AIR - lower);
    }
    return [...new Set(tries.map((start) => fit(start, size, length)))];
  };
  const xs = along(
    card.w,
    room.w,
    middle.x,
    taken.map((q) => [q.l, q.r]),
  );
  const ys = along(
    card.h,
    room.h,
    middle.y,
    taken.map((q) => [q.t, q.b]),
    under,
  );
  const far = (spot: Point) =>
    Math.hypot(spot.x + card.w / 2 - middle.x, spot.y + card.h / 2 - middle.y);
  // The card as it comes out, at the foot of its box.
  const out = (spot: Point): Edges => ({ ...boxAt(spot, card), t: spot.y + under });
  const [door0, ...later] = ranks;
  // What a place covers, by rank, and the air round it; then whether it is beside the door
  // (0) or not; then how far it is from the door.
  const cost = (spot: Point) => [
    cover(boxAt(spot, card), door0),
    ...later.map((rank) => takes(out(spot), rank)),
    ...later.map((rank) => takes(boxAt(spot, card), rank)),
    close(spot),
    nextTo(boxAt(spot, card), at, gap) ? 0 : 1,
    far(spot),
  ];
  let best: Point = sides[0];
  let least = cost(best);
  for (const x of xs) {
    for (const y of ys) {
      const next = cost({ x, y });
      if (less(next, least)) {
        best = { x, y };
        least = next;
      }
    }
  }
  // A free first try over or under the door gives way to a place beside the door that is as
  // free: on nothing, with air round it, next to the door. Else it stands.
  const asFree = least.slice(0, -1).every((each) => each === 0);
  if (free !== undefined && !asFree) return free;
  return { ...best, side: sideOf(boxAt(best, card), at, middle) };
}

// Whether a card stands beside the door: clear of the door's box at its left or its right, no
// further off it than `gap`, and level with it, some of its height beside some of the door's.
// A place at the door's side but far off it, or higher or lower than the door, is not beside
// it.
function nextTo(card: Edges, door: Edges, gap: number): boolean {
  const off = Math.max(door.l - card.r, card.l - door.r);
  // A door that is its point alone has no height: the card is level with the point.
  const level =
    door.t === door.b
      ? card.t <= door.t && card.b >= door.t
      : card.t < door.b && card.b > door.t;
  return off >= 0 && off <= gap && level;
}

// The box the card hangs in by its foot: where it stands, how tall it is, and what it stands by.
export type Hung = { by: string; x: number; foot: number; h: number };

export type Hanging = {
  // The box the card hangs in already, if it is out; null as it comes out.
  was: Hung | null;
  // What the box stands by: the door and the room, as the room's words spell them. A door that
  // moves, as the view turns or the window changes, is another, and the box goes with it.
  by: string;
  // The card as it is now.
  card: Box;
  // How tall the card may yet grow: the card comes out at its shortest, and a note comes to it
  // some seconds on. Its box is that tall from the start, where the room is.
  least: number;
  // The room's top and its height: the box stays under the one, and is no taller than the
  // other, as the card is not (its max-height): a card with more to say scrolls in it.
  top: number;
  height: number;
  // The place of a box that size, when one must be chosen (placeCard): its top left. `hangs`
  // is the card's height as it hangs in it now.
  choose: (box: Box, hangs: number) => Point;
};

// The box the card hangs in, by its foot: as tall as the card may grow, and as the tallest it
// has been since it came out. The card's foot, with its buttons, is the box's, and stays where
// it is for as long as the box stands by the same door: the box is not chosen again for
// anything that comes to stand under it, the robot on its way past least of all. A card that
// outgrows its box takes the room over it, its foot where it was. A place is chosen as the card
// comes out, when the door has moved, and for a box that would pass the room's top. The box is
// never taller than the room: one taller, as a card was in a taller room before the window made
// it lower, would hang the card by a foot past the room's, its buttons out of sight.
export function hangCard({ was, by, card, least, top, height, choose }: Hanging): Hung {
  const tallest = Math.max(card.h, was?.h ?? 0);
  const h = Math.min(height, Math.max(tallest, Math.min(least, height)));
  if (was !== null && was.by === by && was.foot - h >= top) return was.h === h ? was : { ...was, h };
  const at = choose({ w: card.w, h }, card.h);
  return { by, x: at.x, foot: at.y + h, h };
}

// The side of the door a card stands on, by its box and the door's: for the words' own account
// of where the card is (`data-side`).
export function cardSide(card: Edges, door: Edges): Side {
  return sideOf(card, door, { x: (door.l + door.r) / 2, y: (door.t + door.b) / 2 });
}

// Whether `a` comes before `b`: by their first numbers, and by the next where those are equal.
function less(a: number[], b: number[]): boolean {
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return a[i] < b[i];
  }
  return false;
}

// The sides to try, in order: across from the door's wall first, the one with more room first (the
// right on a tie, as the mockup has it), then above and below, the one with more room first (below
// on a tie).
function sidesOf(door: Point, room: Box): Side[] {
  const across: Side[] = door.x > room.w - door.x ? ['left', 'right'] : ['right', 'left'];
  const along: Side[] = door.y > room.h - door.y ? ['above', 'below'] : ['below', 'above'];
  return [...across, ...along];
}

// The card `gap` away from the door's box on `side`, its middle level with the door's.
function beside(door: Edges, middle: Point, side: Side, card: Box, gap: number): Point {
  switch (side) {
    case 'left':
      return { x: door.l - gap - card.w, y: middle.y - card.h / 2 };
    case 'right':
      return { x: door.r + gap, y: middle.y - card.h / 2 };
    case 'above':
      return { x: middle.x - card.w / 2, y: door.t - gap - card.h };
    case 'below':
      return { x: middle.x - card.w / 2, y: door.b + gap };
  }
}

// The side of the door a card stands on, wherever in the room it is: clear of the door's box on
// that side, else the side its middle is furthest off the door's.
function sideOf(card: Edges, door: Edges, middle: Point): Side {
  if (card.r <= door.l) return 'left';
  if (card.l >= door.r) return 'right';
  if (card.t >= door.b) return 'below';
  if (card.b <= door.t) return 'above';
  const dx = (card.l + card.r) / 2 - middle.x;
  const dy = (card.t + card.b) / 2 - middle.y;
  if (Math.abs(dx) >= Math.abs(dy)) return dx < 0 ? 'left' : 'right';
  return dy < 0 ? 'above' : 'below';
}

// The card moved into the room as far as it fits: to the room's top left, when it is larger.
function inside(spot: Point, card: Box, room: Box): Point {
  return { x: fit(spot.x, card.w, room.w), y: fit(spot.y, card.h, room.h) };
}

// Where a card `size` long starts, along a room `length` long, moved in from where it would
// start: no further than either end, and at the start when it is longer.
function fit(at: number, size: number, length: number): number {
  return Math.max(0, Math.min(at, length - size));
}

// The card's box at `spot`.
function boxAt(spot: Point, card: Box): Edges {
  return { l: spot.x, t: spot.y, r: spot.x + card.w, b: spot.y + card.h };
}

// A box grown by `margin` all round.
function grown(box: Edges, margin: number): Edges {
  return { l: box.l - margin, t: box.t - margin, r: box.r + margin, b: box.b + margin };
}

// How much of a box another covers: the area of their overlap.
function over(box: Edges, q: Edges): number {
  const w = Math.min(box.r, q.r) - Math.max(box.l, q.l);
  const h = Math.min(box.b, q.b) - Math.max(box.t, q.t);
  return w > 0 && h > 0 ? w * h : 0;
}

// How much of `boxes` a box covers: the area of its overlap with each, summed.
function cover(box: Edges, boxes: Edges[]): number {
  let sum = 0;
  for (const q of boxes) sum += over(box, q);
  return sum;
}

// What a box takes of `boxes`, for the card's ranks: how much of each it covers, summed; and
// of a tag's place (Kept), the whole of it once its tag would step off it, nothing before.
function takes(box: Edges, boxes: Kept[]): number {
  let sum = 0;
  for (const q of boxes) {
    const covered = over(box, q);
    if (q.steps === undefined) sum += covered;
    else if (covered > q.steps) sum += (q.r - q.l) * (q.b - q.t);
  }
  return sum;
}
