// Where the booth room's words stand over its canvas, so that none covers another: the door's
// rule pills, the robot's bubble, the label of what the visitor points at, the host tag, the tags
// of the requests at the door, the models' badges and the caption of a beat. Switchyard has no
// tag: its switch and the model's own badge show its pick.
// Pure: the room's words (BoothWords) measure each tag, and the scene gives the points.
//
// It is the other branch's anchorAll, updateLabel and anchorBadges (mockup-13.html,
// live-adapter.js) in one pass, with its numbers. The tags are placed in order, each off the ones
// before it: the pills, beside their plates; the bubble, over the robot's head; the item label;
// then the host tag, the requests' tags and the badges, which try their places
// and take the one that covers least, where covering a tag placed before costs 8 times covering
// what the scene draws. The bubble and the item label come first, so the tags after them move off
// them, and a badge with no place off them steps out of sight (`away`) while
// they speak. Two things the other branch never drew stand before them all: the approval card
// (placeCard) and Reset view in its corner. The bubble opens beside each, and every tag keeps
// off both as off the bubble. The mockup's stage was 1600 × 900 with its panels at fixed places;
// here the free band between the panels comes from the stage's insets (freeBand), and every
// place is kept inside it.
import type { Insets } from '../../scene/commands';
import type { Box } from './placeCard';

export type Point = { x: number; y: number };
export type Size = { w: number; h: number };

// A box on the room's canvas by its edges, in CSS px from the canvas's top-left.
export type Edges = { l: number; t: number; r: number; b: number };

// The sides of a request its tag may ride on.
export type RequestSide = 'up' | 'dn' | 'lf' | 'rt';

export type TagInput = {
  // The free band between the panels (freeBand).
  band: Edges;
  // What the scene draws, each where it is on the canvas, or null out of sight: the robot, the
  // desk's monitor, the Spark, the safe, the cloud, and the Gateway's sign.
  robot: Edges | null;
  monitor: Edges | null;
  spark: Edges | null;
  safe: Edges | null;
  cloud: Edges | null;
  sign: Edges | null;
  // The door, as the scene outlines it, once it stands: a request's tag does not hide the door
  // its request is at.
  door: Edges | null;
  // The approval card, where it stands at the door (placeCard), and Reset view, in its corner of
  // the band: each while it is there.
  card: Edges | null;
  resetView: Edges | null;
  // The agent's chips, which the builder lays over the band's top right corner (RoomArea): the
  // box round them, or null with none. They stay for the whole pass.
  corner: Edges | null;
  // The rule pills that show, each with its plate's point, in the plates' order down the door.
  pills: { key: string; at: Point; size: Size }[];
  // The bubble, with the point over the robot's head its tail stands on.
  bubble: { at: Point; size: Size } | null;
  // The label of the thing the pointer is on, with its thing's point.
  label: { at: Point; size: Size } | null;
  // A refusal's words, pinned at the thing the shell refused the agent at, with that thing's
  // point; and where they stood last, by the middle of their foot's line and 8 px under it,
  // which they keep while they can. `onBody`: where no place at their thing is free, they may
  // stand under it on the robot's body, off its head (`head`) and off what else is named
  // (`off`), as the other thing a refusal is pinned at.
  refusal: { at: Point; size: Size; stood?: Point | null; onBody?: OnBody | null } | null;
  // The host tag, with the point it rides over.
  host: { at: Point; size: Size } | null;
  // The requests' tags, each with its request's point; what the scene draws of the request
  // round it, which its tag does not stand on; the side its tag stood at last, which it keeps
  // while it can; and whether the request waits at the door for the visitor, its card out.
  requests: {
    at: Point;
    size: Size;
    box?: Edges | null;
    side?: RequestSide | null;
    waits?: boolean;
  }[];
  // The models' badges, each by its model's home.
  badges: { id: string; home: 'spark' | 'cloud'; size: Size }[];
  // The caption of a beat; `middle` for the one that stands in the middle of the band, as the
  // caption of keys going into the safe does.
  beat: (Size & { middle?: boolean }) | null;
};

// What a refusal's words keep off where they stand on the robot's body: the robot's head, which
// shows that it was stopped, and the things they must not be taken for.
export type OnBody = { head: Edges | null; off: Edges[] };

// Each tag's box, where it stands. The bubble's `tail` is how far from its middle its tail
// stands, to be on the robot's head. A badge whose model's home is out of sight has none.
export type TagPlacement = {
  pills: Record<string, Edges>;
  bubble: (Edges & { tail: number }) | null;
  label: Edges | null;
  refusal: Edges | null;
  host: Edges | null;
  requests: (Edges & { side: RequestSide })[];
  badges: Record<string, Edges & { away: boolean }>;
  beat: Edges | null;
};

// What the stage's panels leave of the room for its words: from the left panel to the chat, and
// from the header down to the hint. The stage's insets hold the gutter between a panel and what
// the room may draw, as the mockup's 410 held the 14 px off its left panel: the band adds none.
// With no panels, the room itself.
export function freeBand(room: Box, insets?: Insets): Edges {
  const { left = 0, right = 0, top = 0, bottom = 0 } = insets ?? {};
  return { l: left, r: room.w - right, t: top, b: room.h - bottom };
}

// What covering a tag placed before costs, against covering what the scene draws.
const ON_A_TAG = 8;
// How much more than the best place the place a refusal's words have may cost before they
// move, as a share of their own area: a quarter of it, which the robot under a part of them
// comes to, and the approval card under an eighth of that does not.
const WORDS_STAY = 0.25;
// What the tag of a request that waits at the door costs on the door, or on its own request,
// against the same: twice what it costs on a tag, the approval card among them. The door ranks
// over the tag, which is rather under the card than across the door's top; and a strip of the
// door's edge under the tag's end still costs less than another tag's whole place.
const ON_THE_DOOR = 16;
// Covering nothing is the least a place can cost: the first such place is taken.
const FREE = 0;
// How far under "under its thing" a refusal's words may go to stand on the robot's body, clear
// of its head: about three lines of the words.
const UNDER_LINES = 66;
// What a request's tag over the band's top costs: more than covering anything.
const OVER_THE_TOP = 1e6;

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

const boxAt = (l: number, t: number, { w, h }: Size): Edges => ({ l, t, r: l + w, b: t + h });

const present = <T>(each: T | null): each is T => each !== null;

// How much of `rects` a box covers: the area of its overlap with each, summed.
function cover(box: Edges, rects: (Edges | null)[]): number {
  let sum = 0;
  for (const q of rects) {
    if (q === null) continue;
    const w = Math.min(box.r, q.r) - Math.max(box.l, q.l);
    const h = Math.min(box.b, q.b) - Math.max(box.t, q.t);
    if (w > 0 && h > 0) sum += w * h;
  }
  return sum;
}

// The first place that costs nothing, else the one that costs least, the first of those.
function cheapest<T>(places: T[], cost: (place: T) => number): T {
  let best = places[0];
  let least = cost(best);
  for (const place of places.slice(1)) {
    if (least === FREE) break;
    const next = cost(place);
    if (next < least) {
      best = place;
      least = next;
    }
  }
  return best;
}

export function placeTags(input: TagInput): TagPlacement {
  const pills = placePills(input);
  const pillBoxes = Object.values(pills);
  const beat = placeBeat(input);
  const bubble = placeBubble(input, pillBoxes);
  // A refusal's words stand as a label does, over their thing, and are placed before the
  // label of what the pointer is on, which keeps off them as off a pill.
  const shown = [input.robot, input.monitor, input.door];
  const refusal = placeLabel(input, input.refusal, bubble, beat, pillBoxes, shown);
  const said = refusal === null ? pillBoxes : [...pillBoxes, refusal];
  const label = placeLabel(input, input.label, bubble, beat, said);
  const host = placeHost(input, bubble, label, said);
  const requests = placeRequests(input, bubble, label, host, said);
  // What a badge steps out for: the robot's words, the item label, a refusal's words, the
  // approval card, Reset view, and a caption in the middle of the band.
  const first = [bubble, label, refusal, input.card, input.resetView];
  if (input.beat?.middle) first.push(beat);
  const badges = placeBadges(input, first, host, beat, requests, pillBoxes);
  return { pills, bubble, label, refusal, host, requests, badges, beat };
}

// Each rule's pill beside its plate on the door, 20 px to its right and level with it, inside the
// band; under the pill before it, 4 px off; and under the Gateway's sign rather than on it.
function placePills({ band, sign, pills }: TagInput): Record<string, Edges> {
  const placed: Record<string, Edges> = {};
  let prev: Edges | null = null;
  for (const { key, at, size } of pills) {
    const left = clamp(at.x + 20, band.l, band.r - 8 - size.w);
    let top = clamp(at.y - size.h / 2, band.t, band.b - 30);
    if (prev !== null && top < prev.b + 4) top = prev.b + 4;
    const onSign =
      sign !== null &&
      left < sign.r &&
      left + size.w > sign.l &&
      top < sign.b + 3 &&
      top + size.h > sign.t - 3;
    if (onSign) top = sign.b + 4;
    prev = boxAt(left, top, size);
    placed[key] = prev;
  }
  return placed;
}

// How far over the band's bottom the caption's top stands: the mockup's 668 on its 900. And
// how far over it the caption's foot stands at the least: a taller caption stands higher.
const BEAT_UP = 172;
const BEAT_FOOT = 10;
// The least width the caption is made to stand beside the safe: its widest title's, set close.
const BEAT_LEAST = 360;

// The caption of a beat, under the room: in the middle of what the band has left of the Spark
// and the safe, 14 px off the nearer, where that is wide enough. The safe is what the sandbox's
// last beat brings and what a key drops into, both under a caption, which so does not stand on
// it: where the band has not left the caption's width beside the safe, the caption is as narrow
// as what is left, down to BEAT_LEAST, 10 px in from the band's edge (BoothWords sets its words
// closer then). Else it stands in the band's middle, as wide as it is. A caption taller than
// the band has under its place stands as much higher: its foot stays in the band, BEAT_FOOT
// over the band's, off the stage's hint under it.
//
// The caption of keys going into the safe (`middle`) is the one thing to read while it is up,
// and stands in the middle of the band instead, across and down, on a whole px: over the
// robot, and whatever else of the room is there.
function placeBeat({ band, spark, safe, beat }: TagInput): Edges | null {
  if (beat === null) return null;
  if (beat.middle) {
    return boxAt((band.l + band.r - beat.w) / 2, Math.round((band.t + band.b - beat.h) / 2), beat);
  }
  const top = Math.min(band.b - BEAT_UP, band.b - BEAT_FOOT - beat.h);
  const right = Math.min(...[spark, safe].map((box) => (box === null ? band.r : box.l - 14)));
  if (right - band.l >= beat.w + 20) {
    const x = clamp((band.l + right) / 2, band.l + beat.w / 2 + 10, right - beat.w / 2);
    return boxAt(x - beat.w / 2, top, beat);
  }
  const left = Math.floor(right - band.l - 10);
  if (safe !== null && left >= BEAT_LEAST) return boxAt(band.l + 10, top, { w: left, h: beat.h });
  return boxAt((band.l + band.r - beat.w) / 2, top, beat);
}

// The bubble over the robot's head, opening to the right of it, inside the band and 20 px under
// its top. It opens beside the desk's monitor, which shows the agent's work, rather than over it;
// to the right of a pill it would cover; and beside the approval card, and Reset view, on the
// side of each nearer the head, rather than over either.
function placeBubble(
  { band, monitor, card, resetView, bubble }: TagInput,
  pills: Edges[],
): (Edges & { tail: number }) | null {
  if (bubble === null) return null;
  const { at: p, size } = bubble;
  const half = size.w / 2;
  const fit = (x: number) => clamp(x, band.l + half, band.r - 24 - half);
  let x = fit(p.x - 64 + half);
  const y = Math.max(band.t + 20 + size.h, p.y);
  // Whether the bubble, its middle at `at`, comes within `gap` of a box.
  const on = (q: Edges, gap: number) => (at: number) =>
    at - half < q.r + gap && at + half > q.l - gap && y - size.h < q.b + gap && y > q.t - gap;
  if (monitor !== null && on(monitor, 0)(x)) {
    const left = Math.min(p.x + 64, monitor.l - 10) - half;
    const right = Math.max(p.x - 64, monitor.r + 10) + half;
    x = [left, right].map(fit).find((at) => !on(monitor, 0)(at)) ?? x;
  }
  for (const q of pills) {
    if (on(q, 8)(x)) x = Math.min(band.r - 24 - half, q.r + 10 + half);
  }
  for (const q of [card, resetView]) {
    if (q === null || !on(q, 8)(x)) continue;
    const left = q.l - 10 - half;
    const right = q.r + 10 + half;
    const beside = (q.l + q.r) / 2 >= p.x ? [left, right] : [right, left];
    x = beside.map(fit).find((at) => !on(q, 8)(at)) ?? x;
  }
  return {
    l: x - half,
    r: x + half,
    t: y - size.h,
    b: y,
    tail: clamp(p.x - x, -half + 22, half - 22),
  };
}

// The item label: over its item, 8 px off it; else beside it, on the side away from the robot
// first; else beside the robot; else under the item. The first of those inside the band and off
// the bubble, the pills, the approval card, Reset view and the caption of a beat, by 10 px at its
// sides and 8 over and under it. With no such place, the place that covers least of those, a tag
// most of all, and never the bubble (leastCovered); and with none off the bubble, under the
// bubble. It may stand over the robot and the desk's monitor: the pointer is on its item.
//
// A label that is pinned, as a refusal's words are, keeps off `also` too: the robot, which shows
// that it was stopped, the monitor and the door, as the other branch's pinned label kept off
// the first two. And it stands at its thing, from its first frame, never beside the robot
// across the room: nobody points at its thing, and the words alone must say where it is. So
// its places are its thing's own: over it and beside it, as above; a free place a step off one
// of those; then the same places and under the thing, each moved into the band, for a thing
// that stands by the band's edge; then, for words that may (`onBody`), under the thing on the
// robot's body, off its head and off the other thing a refusal is pinned at, which the least
// covered place may lie on (underOnTheBody); and the least covered of them all. And it holds
// still for its few seconds: it keeps the place it has (`stood`) unless that has come to cost
// much more than the best (WORDS_STAY), or the bubble has come to it. The robot walks on
// under it.
function placeLabel(
  { band, robot, card, resetView }: TagInput,
  label: { at: Point; size: Size; stood?: Point | null; onBody?: OnBody | null } | null,
  bubble: Edges | null,
  beat: Edges | null,
  pills: Edges[],
  also: (Edges | null)[] = [],
): Edges | null {
  if (label === null) return null;
  const { at: p, size } = label;
  const { w, h } = size;
  const tags = [...pills, card, resetView, beat].filter(present);
  const avoid = [bubble, ...tags, ...also].filter(present);
  // The label's box with its middle at x and its foot 8 px over y.
  const boxOf = (x: number, y: number): Edges => boxAt(x - w / 2, y - h - 8, size);
  const inBand = (x: number, y: number) =>
    x - w / 2 >= band.l && x + w / 2 <= band.r && y - h - 8 >= band.t + 2 && y - 8 <= band.b;
  const near = (q: Edges, x: number, y: number) =>
    x - w / 2 < q.r + 10 && x + w / 2 > q.l - 10 && y - h - 8 < q.b + 8 && y - 8 > q.t - 8;
  const fits = (x: number, y: number) => inBand(x, y) && !avoid.some((q) => near(q, x, y));
  const offBubble = (x: number, y: number) =>
    inBand(x, y) && !(bubble !== null && near(bubble, x, y));

  const side = robot !== null && p.x < (robot.l + robot.r) / 2 ? -1 : 1;
  const own: [number, number][] = [
    [p.x, p.y],
    [p.x + side * (w / 2 + 44), p.y + h / 2 + 8],
    [p.x - side * (w / 2 + 44), p.y + h / 2 + 8],
  ];
  const under: [number, number] = [p.x, p.y + h + 60];
  const last: [number, number] = [p.x, bubble === null ? p.y : bubble.b + h + 26];
  const least = (places: [number, number][]) =>
    leastCovered(places, size, boxOf, avoid, tags, offBubble);
  const chosen = also.length > 0 ? atItsThing() : byThePointer();
  const [x, y] = chosen ?? last;
  return boxOf(clamp(x, band.l + w / 2, band.r - w / 2), clamp(y, band.t + 2 + h + 8, band.b));

  // The label of what the pointer is on: its thing's places, the robot's sides, under its thing.
  function byThePointer(): [number, number] | null {
    const places = [...own];
    if (robot !== null) {
      const level = (robot.t + robot.b) / 2 + h / 2;
      places.push([robot.r + 18 + w / 2, level], [robot.l - 18 - w / 2, level]);
    }
    places.push(under);
    return places.find(([px, py]) => fits(px, py)) ?? least(places);
  }

  // A pinned label: where it stood, while that holds; else at its thing. Words that may stand
  // on the robot's body are weighed so: its head costs them, and its body does not.
  function atItsThing(): [number, number] | null {
    const found = sought();
    const stood = label?.stood ?? null;
    if (stood === null || !offBubble(stood.x, stood.y)) return found;
    const weighed = onTheBody() ?? avoid;
    const cost = ([px, py]: [number, number]) =>
      cover(boxOf(px, py), weighed) + ON_A_TAG * cover(boxOf(px, py), tags);
    const kept: [number, number] = [stood.x, stood.y];
    return found === null || cost(kept) <= cost(found) + WORDS_STAY * w * h ? kept : found;
  }

  // What words that may stand on the robot's body keep off there: everything a free place
  // keeps off but the robot, with the robot's head and what else `onBody` names; null for
  // words that may not. `passing` is what of it they need not keep off: none unless said.
  function onTheBody(passing: Edges[] = []): Edges[] | null {
    const open = label?.onBody ?? null;
    if (open === null) return null;
    const kept = avoid.filter((q) => q !== robot && !passing.includes(q));
    return [...kept, open.head, ...open.off].filter(present);
  }

  function sought(): [number, number] | null {
    const fit = own.find(([px, py]) => fits(px, py));
    if (fit !== undefined) return fit;
    const near = least(own);
    if (near !== null && cover(boxOf(...near), avoid) === FREE) return near;
    const inBandToo = [...own, under].map(
      ([px, py]): [number, number] => [clamp(px, band.l + w / 2, band.r - w / 2), py],
    );
    // On the robot's body: off the rules' pills where it can be, and under the end of one
    // where it cannot, as a pill is gone in a moment and these words stand for four seconds.
    return (
      inBandToo.find(([px, py]) => fits(px, py)) ??
      underOnTheBody(pills) ??
      underOnTheBody([]) ??
      least([...own, ...inBandToo])
    );
  }

  // Under the thing, on the robot's body: the nearest place to the thing's own line, from a
  // line under it to a few lines further, that keeps off everything a free place keeps off but
  // the robot, and off the robot's head and what else `onBody` names. Exactly: at each height
  // the middles left free by what the words would come near, and of those the one nearest
  // the thing. `keptOff` are the rules' pills it keeps off too.
  function underOnTheBody(keptOff: Edges[]): [number, number] | null {
    const keep = onTheBody(pills.filter((pill) => !keptOff.includes(pill)));
    if (keep === null) return null;
    const [lo, hi] = [band.l + w / 2, band.r - w / 2];
    for (let y = under[1]; y <= under[1] + UNDER_LINES; y += 2) {
      if (!inBand(clamp(p.x, lo, hi), y)) continue;
      // What the words would come near at this height, each as the middles it rules out.
      const ruled = keep
        .filter((q) => y - h - 8 < q.b + 8 && y - 8 > q.t - 8)
        .map((q): [number, number] => [q.l - 10 - w / 2, q.r + 10 + w / 2]);
      const free = (x: number) =>
        x >= lo && x <= hi && !ruled.some(([from, to]) => x > from && x < to);
      const edges = [clamp(p.x, lo, hi), ...ruled.flat()].filter(free);
      if (edges.length === 0) continue;
      const x = edges.reduce((best, each) =>
        Math.abs(each - p.x) < Math.abs(best - p.x) ? each : best,
      );
      return [x, y];
    }
    return null;
  }
}

// The item label with no free place: of its places, and of each a little to either side, over and
// under, those that `ok` allows, the one that covers least of `avoid`, a tag 8 times as much.
function leastCovered(
  places: [number, number][],
  { w, h }: Size,
  boxOf: (x: number, y: number) => Edges,
  avoid: Edges[],
  tags: Edges[],
  ok: (x: number, y: number) => boolean,
): [number, number] | null {
  const all = [
    ...places,
    ...places.flatMap(([x, y]): [number, number][] => [
      [x - w * 0.6, y],
      [x + w * 0.6, y],
      [x, y - h - 14],
      [x, y + h + 14],
    ]),
  ];
  let best: [number, number] | null = null;
  let least = Infinity;
  for (const [x, y] of all) {
    if (!ok(x, y)) continue;
    const box = boxOf(x, y);
    const cost = cover(box, avoid) + ON_A_TAG * cover(box, tags);
    if (cost < least) {
      best = [x, y];
      least = cost;
    }
  }
  return best;
}

// The host tag over its point, 8 px off it; else down to its left, down to its right, or under
// it: the first that covers nothing of the bubble, the item label, the approval card, Reset view,
// the pills and the cloud, else the one that covers least of them, each counted alike, as the
// other branch counts them.
function placeHost(
  { band, card, resetView, cloud, host }: TagInput,
  bubble: Edges | null,
  label: Edges | null,
  pills: Edges[],
): Edges | null {
  if (host === null) return null;
  const { at: p, size } = host;
  const { w, h } = size;
  const fit = (x: number) => clamp(x, band.l + w / 2, band.r + 8 - w / 2);
  const places: [number, number][] = [
    [fit(p.x), p.y],
    [fit(p.x - w / 2 - 34), p.y + h / 2 + 4],
    [fit(p.x + w / 2 + 34), p.y + h / 2 + 4],
    [fit(p.x), p.y + h + 60],
  ];
  const boxOf = ([x, y]: [number, number]) => boxAt(x - w / 2, y - h - 8, size);
  const taken = [bubble, label, card, resetView, cloud, ...pills];
  return boxOf(cheapest(places, (at) => cover(boxOf(at), taken)));
}

// The sides of a request its tag tries, in the mockup's order.
const REQUEST_SIDES: RequestSide[] = ['up', 'dn', 'lf', 'rt'];
// How much more than the best side the side it has may cost before a request's tag moves, as a
// share of the tag's own area: three times it over all, which a third of the tag on another tag
// comes to; and a quarter of it for what it must not hide.
const REQUEST_STAYS = 3;
const REQUEST_YIELDS = 0.25;

// How much of its place the tag of a request lets the approval card cover before it steps
// aside for it, where another side has it clear of the card, in px²: what REQUEST_YIELDS of the
// tag's own area comes to, the card counting as a tag does (placeRequests). For a "Waiting"
// stamp, 96 × 32, that is 96 px²: a row of pixels along it. The card's place takes a tag's
// place or leaves it by this (placeCard).
export function stepsAside(size: Size): number {
  return (REQUEST_YIELDS * size.w * size.h) / ON_A_TAG;
}

// The four places of a request's tag: over the request, under it, at its left and at its right,
// each held inside the band.
function requestPlaces(band: Edges, p: Point, size: Size): Record<RequestSide, Edges> {
  const { w, h } = size;
  const fit = (x: number) => clamp(x, band.l, band.r + 8 - w);
  return {
    up: boxAt(fit(p.x - w / 2), p.y - 26 - h, size),
    dn: boxAt(fit(p.x - w / 2), p.y + 22, size),
    lf: boxAt(fit(p.x - 30 - w), p.y - h / 2, size),
    rt: boxAt(fit(p.x + 30), p.y - h / 2, size),
  };
}

// Each request's tag: over the request; else under it, at its left or at its right, whichever
// covers least of the robot and the cloud, and most of all of the bubble, the item label, the
// approval card, Reset view, the host tag, the pills and the tags of the requests before it; and,
// as much as any of those, of the door and of the request itself, which a tag kept inside the
// band can be pushed back over. None stands over the band's top. The tag of a request that
// waits at the door, with its card out, counts the door and its request for more than any of
// those (ON_THE_DOOR): where every side off the door is under the card, or another tag's, it
// stays under the card, and does not go across the door's top to be seen.
//
// A request flies, and what its tag would cover changes with every frame, the bubble that
// follows the robot and the tags of the requests that fly beside it among it. Placed anew each
// frame a tag hops from side to side, and two tags trade places. So
// it keeps the side it has unless that side has come to cost much more than the best
// (REQUEST_STAYS): a tag gives way to words that pass. It gives way sooner to what it must not
// hide, the approval card, Reset view, the door and its own request, where the best side
// hides none of them (REQUEST_YIELDS). And no tag takes the place a later request's tag keeps:
// the side that tag has stays its own.
function placeRequests(
  { band, robot, cloud, door, card, resetView, requests }: TagInput,
  bubble: Edges | null,
  label: Edges | null,
  host: Edges | null,
  pills: Edges[],
): (Edges & { side: RequestSide })[] {
  const placed: (Edges & { side: RequestSide })[] = [];
  const places = requests.map(({ at, size }) => requestPlaces(band, at, size));
  requests.forEach(({ size, box = null, side = null, waits = false }, i) => {
    const at = places[i];
    const area = size.w * size.h;
    // The places the tags of the requests after this one keep.
    const kept = requests.flatMap((later, j) =>
      j > i && later.side !== null && later.side !== undefined ? [places[j][later.side]] : [],
    );
    // As the other branch counts them: each of these once, and each tag 8 times more.
    const once = [robot, bubble, card, resetView, host, cloud];
    const over = [card, resetView];
    const doors = [door, box];
    const tags = [host, bubble, label, ...over, ...pills, ...placed, ...kept];
    const onTheDoor = waits ? ON_THE_DOOR : ON_A_TAG;
    const overTop = (each: RequestSide) => (at[each].t < band.t + 10 ? OVER_THE_TOP : FREE);
    const hides = (each: RequestSide) =>
      ON_A_TAG * cover(at[each], over) + onTheDoor * cover(at[each], doors) + overTop(each);
    const cost = (each: RequestSide) =>
      cover(at[each], once) +
      ON_A_TAG * cover(at[each], tags) +
      onTheDoor * cover(at[each], doors) +
      overTop(each);
    let best = cheapest(REQUEST_SIDES, cost);
    const little = REQUEST_YIELDS * area;
    const stays =
      side !== null &&
      cost(side) <= cost(best) + REQUEST_STAYS * area &&
      (hides(side) <= little || hides(best) > little);
    if (stays) best = side;
    placed.push({ side: best, ...at[best] });
  });
  return placed;
}

// Each model's badge by its home: a model on this machine under the Spark, else at its left, else
// over it; a model in the cloud over the cloud, each after the first over the one before, else
// under it, else at its left. Inside the band, the one that covers least of the robot, the
// caption, the host tag, the requests' tags, the pills, the badges before it, the Spark and
// the cloud, and most of all of the agent's chips in the band's corner and of `first`: the
// bubble, the item label, the approval card, Reset view and a caption that stands in the
// middle of the band. With no place off `first` it steps out (`away`) while they are there.
function placeBadges(
  { band, robot, spark, cloud, corner, badges }: TagInput,
  first: (Edges | null)[],
  host: Edges | null,
  beat: Edges | null,
  requests: Edges[],
  pills: Edges[],
): Record<string, Edges & { away: boolean }> {
  const placed: Record<string, Edges & { away: boolean }> = {};
  const taken: (Edges | null)[] = [robot, ...first, beat, host, ...requests, ...pills];
  // The agent's chips cost a badge what a tag does, so that it stands on them only where
  // every place of its own does. They are no part of `first`, though: they stay for the
  // whole pass, and a badge that stepped out of sight for them would never come back.
  const chips = [corner];
  let inCloud = 0;
  for (const { id, home, size } of badges) {
    const own = home === 'spark' ? spark : cloud;
    if (own === null) continue;
    const { w, h } = size;
    const x = (own.l + own.r) / 2 - w / 2;
    const level = (own.t + own.b) / 2 - h / 2;
    const up = home === 'spark' ? 0 : inCloud++ * (h + 6);
    const places: [number, number][] =
      home === 'spark'
        ? [
            [x, own.b + 8],
            [own.l - w - 10, level],
            [x, own.t - h - 10],
          ]
        : [
            [x, own.t - h - 8 - up],
            [x, own.b + 6 + up],
            [own.l - w - 10, level + up],
          ];
    const boxOf = ([px, py]: [number, number]) =>
      boxAt(clamp(px, band.l + 6, band.r - 6 - w), clamp(py, band.t + 6, band.b - h), size);
    const box = boxOf(
      cheapest(
        places,
        (at) =>
          cover(boxOf(at), [...taken, spark, cloud]) +
          ON_A_TAG * (cover(boxOf(at), first) + cover(boxOf(at), chips)),
      ),
    );
    placed[id] = { ...box, away: cover(box, first) > 0 };
    taken.push(box);
  }
  return placed;
}
