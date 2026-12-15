import { describe, expect, test, vi } from 'vitest';
import type { Anchor } from '../../scene';
import { type Box, hangCard, placeCard } from './placeCard';
import { type Edges, placeTags, type RequestSide, stepsAside, type TagInput } from './placeTags';

const at = (x: number, y: number, visible = true): Anchor => ({ x, y, visible });
const edges = (l: number, t: number, r: number, b: number): Edges => ({ l, t, r, b });

// The card's box at its place.
function boxOf(spot: { x: number; y: number }, card: Box): Edges {
  return { l: spot.x, t: spot.y, r: spot.x + card.w, b: spot.y + card.h };
}

function inside(spot: { x: number; y: number }, card: Box, room: Box): boolean {
  const box = boxOf(spot, card);
  return box.l >= 0 && box.t >= 0 && box.r <= room.w && box.b <= room.h;
}

// How much of a box the card covers at its place, in px².
function covered(spot: { x: number; y: number }, card: Box, q: Edges): number {
  const box = boxOf(spot, card);
  const w = Math.min(box.r, q.r) - Math.max(box.l, q.l);
  const h = Math.min(box.b, q.b) - Math.max(box.t, q.t);
  return w > 0 && h > 0 ? w * h : 0;
}

// Whether the card covers a point, or comes within `margin` of it.
function covers(spot: { x: number; y: number }, card: Box, p: Anchor, margin = 0): boolean {
  const box = boxOf(spot, card);
  return (
    p.x > box.l - margin && p.x < box.r + margin && p.y > box.t - margin && p.y < box.b + margin
  );
}

// The robot's head, and the line of its bubble over it, as a box for the card to keep off.
const headOf = (robot: Anchor): Edges => edges(robot.x - 16, robot.y - 96, robot.x + 16, robot.y + 16);

describe('placeCard', () => {
  test('keeps the card inside the room', () => {
    const room = { w: 800, h: 600 };
    const card = { w: 360, h: 300 };
    // The door anywhere, its edges and beyond them included, as a camera close up can put it.
    for (const x of [-40, 0, 120, 400, 680, 800, 860]) {
      for (const y of [-30, 0, 150, 300, 450, 600, 640]) {
        for (const kept of [[], [headOf(at(400, 300))], [headOf(at(x + 40, y))]]) {
          const keep = [kept];
          const doorBox = edges(x - 30, y - 60, x + 30, y + 60);
          for (const spot of [
            placeCard({ door: at(x, y), keep, card, room }),
            placeCard({ door: at(x, y), doorBox, keep, card, room }),
          ]) {
            expect(inside(spot, card, room), `door at ${x},${y}`).toBe(true);
          }
        }
      }
    }
  });

  test('a card larger than the room stands at its top left, and goes no further out', () => {
    const spot = placeCard({
      door: at(300, 200),
      card: { w: 900, h: 700 },
      room: { w: 800, h: 600 },
    });
    expect([spot.x, spot.y]).toEqual([0, 0]);
  });

  test('prefers the side of the door with more room', () => {
    const room = { w: 800, h: 600 };
    const card = { w: 300, h: 240 };
    // A door on the room's right: the card comes out on its left, its middle level with it.
    expect(placeCard({ door: at(620, 300), card, room })).toEqual({
      x: 620 - 16 - 300,
      y: 300 - 120,
      side: 'left',
    });
    // On its left: out on its right.
    expect(placeCard({ door: at(180, 300), card, room })).toEqual({
      x: 180 + 16,
      y: 180,
      side: 'right',
    });
    // The gap to the door is the caller's to say.
    expect(placeCard({ door: at(180, 300), card, room, gap: 40 }).x).toBe(220);
  });

  test('a door with no room either side for the card has it come out above or below', () => {
    const room = { w: 800, h: 600 };
    const card = { w: 500, h: 200 };
    // In the room's middle, low down: there is more room above the door than below it.
    const spot = placeCard({ door: at(400, 420), card, room });
    expect(spot).toEqual({ x: 150, y: 420 - 16 - 200, side: 'above' });
    expect(covers(spot, card, at(400, 420))).toBe(false);
  });

  test('moves the card off what it is to leave in sight', () => {
    const room = { w: 800, h: 600 };
    const card = { w: 300, h: 240 };
    const door = at(620, 300);
    // The robot's head right where the card would come out, left of the door.
    const robot = at(450, 300);
    expect(covers(placeCard({ door, card, room }), card, robot)).toBe(true);
    const spot = placeCard({ door, keep: [[headOf(robot)]], card, room });
    expect(spot.side).not.toBe('left');
    expect(inside(spot, card, room)).toBe(true);
    // Off the robot's head by the gap at least, and off the bubble's line over it.
    expect(covers(spot, card, robot, 16)).toBe(false);
    expect(covers(spot, card, at(robot.x, robot.y - 40))).toBe(false);
    // Off the door too.
    expect(covers(spot, card, door)).toBe(false);
    // What is out of sight, or not there, is in nobody's way.
    expect(placeCard({ door, keep: [[null], [null]], card, room })).toEqual(
      placeCard({ door, card, room }),
    );
  });

  test('a door out of sight puts the card at the room’s right edge', () => {
    const room = { w: 800, h: 600 };
    const card = { w: 300, h: 240 };
    expect(placeCard({ door: at(5000, -900, false), card, room })).toEqual({
      x: 800 - 16 - 300,
      y: 300 - 120,
      side: 'left',
    });
  });

  test('the door is a box, not a point: the card stands beside all of it', () => {
    const room = { w: 768, h: 696 };
    const card = { w: 360, h: 226 };
    // The door's card point is near its top, toward the back: the door itself reaches 117 px
    // below it. Under the point is on the door; beside the door, or under it, is not.
    const door = at(555, 332);
    const doorBox = edges(467, 267, 550, 449);
    const robot = headOf(at(337, 250));
    // Told the point alone, the card takes the point for the door. The robot's head is where
    // it would come out, level with the point, and the place it tries under the point is
    // free: but so is a place beside the point, lower down its side, and beside the door
    // comes before under it. Either way it lies across the door itself.
    const blind = placeCard({ door, keep: [[robot]], card, room });
    expect(blind.side).toBe('left');
    expect(covered(blind, card, doorBox)).toBeGreaterThan(8000);
    // Beside the box, by the gap, its middle level with the door's.
    expect(placeCard({ door, doorBox, card, room })).toEqual({
      x: 467 - 16 - 360,
      y: (267 + 449) / 2 - 113,
      side: 'left',
    });
    // With the robot there the card still stands beside the box, lower down its side, under
    // the robot's head with air between them: it went under the box before, by the gap, its
    // middle under the door's, which is the first free place of the four it tries; a place
    // beside the door that is as free comes before one over or under it.
    const spot = placeCard({ door, doorBox, keep: [[robot]], card, room });
    expect(spot).toEqual({ x: 467 - 8 - 360, y: 266 + 8, side: 'left' });
    expect(covered(spot, card, doorBox)).toBe(0);
    expect(covered({ x: spot.x - 8, y: spot.y - 8 }, { w: 376, h: 242 }, robot)).toBe(0);
    // With the door's left taken all the way down, it stands under the box as before.
    const column = edges(100, 0, 300, 696);
    expect(placeCard({ door, doorBox, keep: [[robot, column]], card, room })).toEqual({
      x: (467 + 550) / 2 - 180,
      y: 449 + 16,
      side: 'below',
    });
  });

  test('with no place beside the door that covers nothing, it takes the nearest place that does', () => {
    const room = { w: 700, h: 500 };
    const card = { w: 300, h: 200 };
    const door = at(600, 250);
    const doorBox = edges(560, 150, 640, 350);
    // Something to leave in sight on the door's left, where the card would come out, and under
    // the door: neither side of the door, nor over or under it, is free.
    const keep = [edges(380, 200, 540, 300), edges(480, 380, 700, 500), edges(480, 0, 700, 120)];
    const spot = placeCard({ door, doorBox, keep: [keep], card, room });
    expect(inside(spot, card, room)).toBe(true);
    for (const q of [doorBox, ...keep]) expect(covered(spot, card, q)).toBe(0);
    // As near the door as that lets it be: no place with the same air round it (8 px off
    // each) stands nearer.
    const far = (p: { x: number; y: number }) =>
      Math.hypot(p.x + card.w / 2 - 600, p.y + card.h / 2 - 250);
    const aired = { w: card.w + 16, h: card.h + 16 };
    const airy = (p: { x: number; y: number }) =>
      [doorBox, ...keep].every((q) => covered({ x: p.x - 8, y: p.y - 8 }, aired, q) === 0);
    expect(airy(spot)).toBe(true);
    for (let x = 0; x <= room.w - card.w; x += 2) {
      for (let y = 0; y <= room.h - card.h; y += 2) {
        if (airy({ x, y })) expect(far({ x, y })).toBeGreaterThanOrEqual(far(spot) - 0.5);
      }
    }
  });

  test('with no place that covers nothing, it takes the one that covers least', () => {
    // A room hardly larger than the card: wherever it stands it is on something.
    const room = { w: 400, h: 300 };
    const card = { w: 360, h: 226 };
    const door = at(380, 150);
    const doorBox = edges(350, 90, 400, 210);
    const keep = [edges(150, 40, 250, 90)];
    const spot = placeCard({ door, doorBox, keep: [keep], card, room });
    expect(inside(spot, card, room)).toBe(true);
    const cost = (p: { x: number; y: number }) =>
      covered(p, card, doorBox) + covered(p, card, keep[0]);
    let least = Infinity;
    for (let x = 0; x <= room.w - card.w; x += 1) {
      for (let y = 0; y <= room.h - card.h; y += 1) least = Math.min(least, cost({ x, y }));
    }
    expect(least).toBeGreaterThan(0);
    // No place in the room, px by px, covers less.
    expect(cost(spot)).toBe(least);
  });

  test('the same room gives the same place, and what changes far from it does not move it', () => {
    const room = { w: 768, h: 696 };
    const card = { w: 360, h: 226 };
    const door = at(555, 332);
    const doorBox = edges(467, 267, 550, 449);
    const keep = [edges(273, 197, 496, 250), edges(294, 250, 380, 311)];
    const spot = placeCard({ door, doorBox, keep: [keep], card, room });
    expect(placeCard({ door, doorBox, keep: [[...keep]], card, room })).toEqual(spot);
    const moved = [edges(273, 190, 480, 250), keep[1]];
    expect(placeCard({ door, doorBox, keep: [moved], card, room })).toEqual(spot);
  });

  test('never on the door where a place off it is to be had, whatever that place covers of a later rank', () => {
    const room = { w: 500, h: 300 };
    const card = { w: 300, h: 200 };
    const door = at(480, 150);
    const doorBox = edges(420, 60, 500, 240);
    // Something large over the whole of the door's left: off the door, the card is on 56000 px²
    // of it; a little on the door, on less of the two together.
    const large = edges(0, 0, 400, 300);
    const alike = placeCard({ door, doorBox, keep: [[large]], card, room });
    expect(covered(alike, card, doorBox)).toBeGreaterThan(0);
    expect(covered(alike, card, doorBox) + covered(alike, card, large)).toBeLessThan(56000);
    // Ranked after the door, it is what the card stands on, all of it.
    const ranked = placeCard({ door, doorBox, keep: [[], [large]], card, room });
    expect(covered(ranked, card, doorBox)).toBe(0);
    // (At the door's edge, 20 px of it past the large thing's.)
    expect(covered(ranked, card, large)).toBe(56000);
    // So with what is ranked with the door: the guard, the request that waits.
    const guard = edges(380, 100, 420, 200);
    const guarded = placeCard({ door, doorBox, keep: [[guard], [large]], card, room });
    expect(covered(guarded, card, guard)).toBe(0);
    expect(covered(guarded, card, doorBox)).toBe(0);
  });

  test('off the door, the tag comes before what passes: each rank before all the ranks after it', () => {
    const room = { w: 700, h: 300 };
    const card = { w: 300, h: 200 };
    const door = at(690, 150);
    const doorBox = edges(640, 60, 700, 240);
    // A tag along the door's left, and the robot over the room's left end: off the door, the
    // card is on one or on the other.
    const tag = edges(330, 120, 620, 150);
    const robot = edges(0, 0, 320, 300);
    const forTheTag = placeCard({ door, doorBox, keep: [[], [tag], [robot]], card, room });
    expect(covered(forTheTag, card, doorBox)).toBe(0);
    expect(covered(forTheTag, card, tag)).toBe(0);
    expect(covered(forTheTag, card, robot)).toBeGreaterThan(50000);
    const forTheRobot = placeCard({ door, doorBox, keep: [[], [robot], [tag]], card, room });
    expect(covered(forTheRobot, card, doorBox)).toBe(0);
    expect(covered(forTheRobot, card, robot)).toBe(0);
    expect(covered(forTheRobot, card, tag)).toBeGreaterThan(0);
    // With no ranks between them, it stands on the less of the two: the tag.
    const alike = placeCard({ door, doorBox, keep: [[], [tag, robot]], card, room });
    expect(covered(alike, card, tag)).toBeGreaterThan(0);
    expect(covered(alike, card, robot)).toBe(0);
  });

  test('the card as it comes out, at the foot of its box, comes before the card grown to its box', () => {
    // A box 300 px tall, the card 200 px at its foot as it comes out. A tag crosses the room
    // at 60 to 90, and something that passes at 380 to 420: no place has the box clear of both.
    const room = { w: 700, h: 420 };
    const box = { w: 300, h: 300 };
    const door = at(690, 210);
    const doorBox = edges(640, 110, 700, 310);
    const tag = edges(0, 60, 620, 90);
    const low = edges(0, 380, 620, 420);
    const spot = placeCard({ door, doorBox, keep: [[], [tag], [low]], card: box, hangs: 200, room });
    // The card as it comes out is on neither: its foot at 380, its top at 180.
    expect(spot.y).toBe(80);
    const card = { w: 300, h: 200 };
    const out = { x: spot.x, y: spot.y + 100 };
    expect(covered(out, card, tag)).toBe(0);
    expect(covered(out, card, low)).toBe(0);
    // And grown, it is on the least of the tag that leaves it so: its lower 10 px, under the
    // 280 px of the box that are off the door's edge.
    expect(covered(spot, box, tag)).toBe(280 * 10);
    expect(covered(spot, box, low)).toBe(0);
    // A card as tall as its box from the start has no such place: on the tag, or on what
    // passes. It stands on what passes.
    const grown = placeCard({ door, doorBox, keep: [[], [tag], [low]], card: box, room });
    expect(covered(grown, box, tag)).toBe(0);
    expect(covered(grown, box, low)).toBeGreaterThan(0);
  });

  test('the least is found where the card’s own top, as it comes out, meets an edge', () => {
    // The card as it comes out is clear of the tag once its top is under the tag's foot, at
    // 230: its box's top is then at 130, which is no edge of anything. Further down it is on
    // more and more of what passes.
    const room = { w: 700, h: 600 };
    const box = { w: 300, h: 300 };
    const door = at(690, 300);
    const doorBox = edges(640, 200, 700, 400);
    const tag = edges(0, 180, 620, 230);
    const passing = edges(0, 420, 620, 600);
    const spot = placeCard({
      door,
      doorBox,
      keep: [[], [tag], [passing]],
      card: box,
      hangs: 200,
      room,
    });
    expect(spot.y).toBe(130);
    expect(covered({ x: spot.x, y: 230 }, { w: 300, h: 200 }, tag)).toBe(0);
  });

  test('of the places that cover alike, one beside the door comes before one over or under it, however near that is', () => {
    // A door at the room's right. Something at its left, level with its middle, and
    // something over it, so that the card can stand at none of the four places it tries
    // first: beside the door, over it, under it.
    const room = { w: 1000, h: 800 };
    const card = { w: 300, h: 200 };
    const door = at(790, 400);
    const doorBox = edges(700, 300, 800, 500);
    const tag = edges(560, 380, 690, 420);
    const bubble = edges(500, 150, 610, 200);
    const under = edges(710, 510, 1000, 800);
    const keep = [[tag, bubble, under]];
    const spot = placeCard({ door, doorBox, keep, card, room });
    // At the door's left, level with it, under the tag: on nothing, with air round it.
    expect(spot).toEqual({ x: 392, y: 428, side: 'left' });
    for (const q of [doorBox, tag, bubble, under]) {
      expect(covered({ x: spot.x - 8, y: spot.y - 8 }, { w: 316, h: 216 }, q)).toBe(0);
    }
    // A place over the door is as free, and nearer the door's middle: it is not taken.
    const over = { x: 618, y: 92 };
    for (const q of [doorBox, tag, bubble, under]) {
      expect(covered({ x: over.x - 8, y: over.y - 8 }, { w: 316, h: 216 }, q)).toBe(0);
    }
    const far = (at0: { x: number; y: number }) => Math.hypot(at0.x + 150 - 750, at0.y + 100 - 400);
    expect(far(over)).toBeLessThan(far(spot));
    // Nor is the place it tries over the door, where that is free: with the bubble gone the
    // card still stands beside the door, over the tag or under it.
    const tried = placeCard({ door, doorBox, keep: [[tag, under]], card, room });
    expect([tried.x, tried.side]).toEqual([392, 'left']);
    expect([172, 428]).toContain(tried.y);
    // With no free place beside the door, the one over it is the card's, as ever: the place
    // it tries first, by the card's gap, where that is free, and else the nearest.
    const blocked = edges(0, 300, 690, 800);
    expect(placeCard({ door, doorBox, keep: [[blocked, under]], card, room })).toEqual({
      x: 600,
      y: 300 - 16 - 200,
      side: 'above',
    });
    const wall = edges(0, 300, 690, 800);
    expect(placeCard({ door, doorBox, keep: [[wall, bubble, under]], card, room })).toEqual({
      ...over,
      side: 'above',
    });
    // And beside is next to: a place clear of the door at its side but further off it than
    // the card's gap is no such place, and the nearer one over the door comes before it.
    const off = edges(350, 300, 690, 800);
    const left = { x: 42, y: 300 };
    for (const q of [doorBox, off, bubble, under]) {
      expect(covered({ x: left.x - 8, y: left.y - 8 }, { w: 316, h: 216 }, q)).toBe(0);
    }
    expect(placeCard({ door, doorBox, keep: [[off, bubble, under]], card, room })).toEqual({
      ...over,
      side: 'above',
    });
  });

  test('the place of a tag that steps aside counts as taken or not: a row of it more or less decides nothing', () => {
    // A tag's place across the room, where the card must stand on it, high or low: at the
    // room's top it is on 10 px of the tag's 41 and on the whole of what passes; at its foot,
    // on 11 px of the tag and on nothing else. The tag steps off its place either way.
    const room = { w: 700, h: 620 };
    const card = { w: 300, h: 300 };
    const door = at(690, 310);
    const doorBox = edges(640, 210, 700, 410);
    const place = edges(0, 290, 620, 331);
    const passing = edges(0, 0, 620, 150);
    const given = { door, doorBox, card, room };
    // By how much of it the card covers, as of anything else it keeps off, the row decides:
    // the card goes to the top, over all of what passes.
    const byArea = placeCard({ ...given, keep: [[], [place], [passing]] });
    expect(byArea.y).toBe(0);
    expect(covered(byArea, card, passing)).toBeGreaterThan(40000);
    // Taken or not, once the tag would step off it (`steps`, in px²): both places take it,
    // and what passes decides. The card is at the foot, on nothing else.
    const tag = { ...place, steps: 96 };
    const taken = placeCard({ ...given, keep: [[], [tag], [passing]] });
    expect(taken.y).toBe(320);
    expect(covered(taken, card, passing)).toBe(0);
    expect(covered(taken, card, doorBox)).toBe(0);
    // A place the card covers no more of than its tag stays for is not taken: the tag is
    // still there, and that place comes before one that sends it off.
    const stays = { ...place, steps: covered(byArea, card, place) };
    expect(placeCard({ ...given, keep: [[], [stays], [passing]] }).y).toBe(0);
    // And a place that is free of the tag altogether comes before both, as ever.
    const short = { ...place, r: 300, steps: 96 };
    const free = placeCard({ ...given, keep: [[], [short], [passing]] });
    expect(covered(free, card, short)).toBe(0);
  });
});

// The box the card hangs in by its foot, as the room's words keep it from one render to the next.
describe('hangCard', () => {
  const CARD = { w: 360, h: 226 };
  const NOTED = { w: 360, h: 302 };
  // A room 700 px high whose every box is put with its foot at 500.
  const hang = (over: Partial<Parameters<typeof hangCard>[0]> = {}) => {
    const choose = vi.fn((box: Box) => ({ x: 100, y: 500 - box.h }));
    const hung = hangCard({
      was: null,
      by: 'the door',
      card: CARD,
      least: 304,
      top: 0,
      height: 700,
      choose,
      ...over,
    });
    return { hung, choose };
  };

  test('the card comes out in a box as tall as it may grow, and hangs in it by its foot', () => {
    const { hung, choose } = hang();
    expect(choose).toHaveBeenCalledExactlyOnceWith({ w: 360, h: 304 }, 226);
    expect(hung).toEqual({ by: 'the door', x: 100, foot: 500, h: 304 });
  });

  test('its foot stays where it is as a note comes to it, and as anything else changes: no place is chosen again', () => {
    const { hung } = hang();
    const noted = hang({ was: hung, card: NOTED });
    expect(noted.hung).toBe(hung);
    expect(noted.choose).not.toHaveBeenCalled();
    // The line that says one more waits, 67 px, hangs in the same box.
    const line = hang({ was: hung, card: { w: 360, h: 67 } });
    expect(line.hung).toBe(hung);
    expect(line.choose).not.toHaveBeenCalled();
  });

  test('a card that outgrows its box takes the room over it, its foot where it was', () => {
    const { hung } = hang();
    const second = hang({ was: hung, card: { w: 360, h: 353 } });
    expect(second.hung).toEqual({ ...hung, h: 353 });
    expect(second.choose).not.toHaveBeenCalled();
    // And the box stays that tall: a shorter card after it hangs lower in it, by the same foot.
    const after = hang({ was: second.hung, card: CARD });
    expect(after.hung).toBe(second.hung);
  });

  test('a door that has moved has the box chosen again, as tall as the tallest the card has been', () => {
    const { hung } = hang();
    const grown = hang({ was: hung, card: { w: 360, h: 353 } }).hung;
    const turned = hang({ was: grown, by: 'the door, elsewhere', card: CARD });
    expect(turned.choose).toHaveBeenCalledExactlyOnceWith({ w: 360, h: 353 }, 226);
    expect(turned.hung).toEqual({ by: 'the door, elsewhere', x: 100, foot: 500, h: 353 });
  });

  test('a box that would pass the room’s top is chosen again', () => {
    const low = hangCard({
      was: null,
      by: 'the door',
      card: CARD,
      least: 304,
      top: 132,
      height: 568,
      choose: () => ({ x: 100, y: 132 }),
    });
    expect(low.foot).toBe(436);
    // 353 px over a foot at 436 would stand over the room's top, at 132.
    const second = hang({ was: low, card: { w: 360, h: 353 }, top: 132, height: 568 });
    expect(second.choose).toHaveBeenCalledExactlyOnceWith({ w: 360, h: 353 }, 353);
    // One that just fits is kept.
    const fits = hang({ was: low, card: { w: 360, h: 304 }, top: 132, height: 568 });
    expect(fits.hung).toBe(low);
  });

  test('in a room lower than the card may grow, the box is as tall as the room, and never taller', () => {
    // The card is no taller than the room either (its max-height, BoothWords.tsx), and its body
    // scrolls: a box taller than the room would hang it by a foot past the room's, its buttons
    // out of sight, as a narrow stage's band had it.
    expect(hang({ height: 250 }).hung.h).toBe(250);
    expect(hang({ height: 250, card: { w: 360, h: 280 } }).hung.h).toBe(250);
    expect(hang({ height: 200 }).hung.h).toBe(200);
    // Nor as tall as the card was in a taller room: the window that made the room lower moved
    // the door, and the box is chosen again, in the room as it is now.
    const { hung } = hang();
    const grown = hang({ was: hung, card: { w: 360, h: 353 } }).hung;
    const lower = hang({ was: grown, by: 'the door, in a lower room', top: 16, height: 169 });
    expect(lower.choose).toHaveBeenCalledExactlyOnceWith({ w: 360, h: 169 }, 226);
    expect(lower.hung.h).toBe(169);
  });
});


// The room with a request waiting at its door, as the scene gave it in a browser at each of the
// booth's sizes (headless Chromium on the booth's own GPU, the fake backend, every piece in, New
// host asked, and Poisoned page after it for a second request): the free band between the
// panels, the door's card point and its outline, the guard's outline, the request at the door
// and the second one, which stands under it, the robot's head as the card's box is chosen, and
// the desk, whose monitor the robot's bubble opens beside. All in CSS px from the canvas's
// top-left.
//
// The head is where the robot holds it at rest. Once it waits at the door it holds it 4 to 7
// px higher (y 320, 332, 382, 434 and 362 in the order below), which a box chosen before
// then does not follow. Only at 1366×768 does the card's box stand by the head (below).
const SEEN = {
  '1280×720': {
    band: edges(368, 132, 932, 648),
    door: at(777, 380),
    doorBox: edges(712, 332, 773, 466),
    guard: edges(716, 376, 756, 439),
    request: at(735, 389),
    second: at(735, 405),
    head: at(616, 324),
    desk: at(673, 281),
  },
  '1366×768': {
    band: edges(376, 132, 1017, 696),
    door: at(839, 401),
    doorBox: edges(766, 347, 835, 499),
    guard: edges(771, 396, 816, 468),
    request: at(792, 411),
    second: at(792, 430),
    head: at(657, 337),
    desk: at(721, 289),
  },
  '1600×900': {
    band: edges(432, 132, 1200, 828),
    door: at(987, 464),
    doorBox: edges(899, 399, 982, 581),
    guard: edges(904, 458, 958, 544),
    request: at(931, 476),
    second: at(930, 498),
    head: at(768, 387),
    desk: at(845, 330),
  },
  '1920×1080': {
    band: edges(448, 132, 1472, 1008),
    door: at(1185, 543),
    doorBox: edges(1068, 456, 1179, 701),
    guard: edges(1075, 536, 1147, 650),
    request: at(1110, 560),
    second: at(1109, 590),
    head: at(893, 441),
    desk: at(995, 367),
  },
  '1280×800': {
    band: edges(368, 132, 932, 728),
    door: at(778, 422),
    doorBox: edges(713, 375, 774, 509),
    guard: edges(718, 418, 757, 481),
    request: at(736, 431),
    second: at(736, 448),
    head: at(617, 366),
    desk: at(674, 323),
  },
};
// The sizes the browser lays the room's words out at: the tag of a request whose card is out,
// which wears its stamp alone; the robot's bubble, as wide as "Waiting at the door…", which it
// said then; the door's card as
// it comes out, with the note that comes to it some seconds on, and the drop box's, which says
// "2 of 2"; and the line that says one more waits.
const WAITING = { w: 96, h: 32 };
const BUBBLE = { w: 223, h: 53 };
const CARD = { w: 360, h: 226 };
const NOTED = { w: 360, h: 302 };
const SECOND = { w: 360, h: 353 };
const LINE = { w: 360, h: 67 };
// How tall a box the words hang the card in from the start, and how far into the gutter beside
// each panel it may stand (BoothWords: CARD_NOTED, CARD_INTO_GUTTER).
const BOX = 304;
const GUTTER = 16;

// The room at one of those sizes, with `waiting` requests at its door, as BoothWords hands it
// to placeCard: the area the card may stand in, which is the band and the gutters beside the
// panels, with everything in that area's own px; and what the card is to leave in sight, by
// name and in its ranks. The tags and the bubble stand where placeTags stands them with no card
// in the room, as the words take them: a waiting request's tag at its left, off the door, and
// the bubble at the left of the robot's head, beside the desk's monitor.
//
// `as`: the card as tall as it is when its box is chosen (`hangs`): as it comes out, unless
// said; the box it hangs in already (`box`), as a second request finds the first one's; and
// the robot's head elsewhere than SEEN has it (`head`).
type Seen = keyof typeof SEEN;
type Spot = ReturnType<typeof placeCard>;
type Room = (typeof SEEN)[Seen];
function seen(
  size: Seen | Room,
  waiting = 1,
  as: { hangs?: number; box?: Spot; head?: Anchor } = {},
) {
  const given = typeof size === 'string' ? SEEN[size] : size;
  const { band, door, doorBox, guard, request, second, desk } = given;
  const head = as.head ?? given.head;
  const scale = Math.max(0.5, Math.min(2, (band.r - band.l) / 808));
  const round = ({ x, y }: Anchor) =>
    edges(x - 18 * scale, y - 18 * scale, x + 18 * scale, y + 18 * scale);
  const waits = [request, second].slice(0, waiting);
  const input: TagInput = {
    band,
    robot: edges(head.x - 45 * scale, head.y, head.x + 45 * scale, head.y + 145 * scale),
    monitor: edges(desk.x - 28 * scale, desk.y, desk.x + 28 * scale, desk.y + 44 * scale),
    spark: null,
    safe: null,
    cloud: null,
    sign: null,
    door: doorBox,
    card: null,
    resetView: null,
    corner: null,
    pills: [],
    bubble: { at: head, size: BUBBLE },
    label: null,
    refusal: null,
    host: null,
    requests: waits.map((each) => ({ at: each, size: WAITING, box: round(each), waits: true })),
    badges: [],
    beat: null,
  };
  const bare = placeTags(input);
  const area = { ...band, l: band.l - GUTTER, r: band.r + GUTTER };
  const local = (q: Edges): Edges => edges(q.l - area.l, q.t - area.t, q.r - area.l, q.b - area.t);
  // Each tag's place, as the words hand it: the tag steps off it for the card (stepsAside).
  const tags = bare.requests.map((tag) => ({ ...local(tag), steps: stepsAside(WAITING) }));
  const kept = {
    door: local(doorBox),
    guard: local(guard),
    request: local(round(request)),
    ...(waiting > 1 ? { second: local(round(second)) } : {}),
    head: local(edges(head.x - 45 * scale, head.y, head.x + 45 * scale, head.y + 64 * scale)),
    bubble: local(bare.bubble!),
  };
  const room = { w: area.r - area.l, h: area.b - area.t };
  const at0 = at(door.x - area.l, door.y - area.t);
  // The box the card hangs in, chosen as the card comes out; and the card of a size, in it.
  const box =
    as.box ??
    placeCard({
      door: at0,
      doorBox: kept.door,
      keep: [[kept.guard, ...waits.map((each) => local(round(each)))], tags, [kept.head, kept.bubble]],
      card: { w: CARD.w, h: BOX },
      hangs: as.hangs ?? CARD.h,
      room,
    });
  const hung = (card: Box) => ({ x: box.x, y: box.y + BOX - card.h });
  // The card of a size where it hangs, in the page's own px: its left, its top and its foot.
  const page = (card: Box) => {
    const spot = hung(card);
    return [spot.x + area.l, spot.y + area.t, spot.y + area.t + card.h].map(Math.round);
  };
  // The tags as the words place them with that card over the room, each having had the side
  // `sides` says (none: placed anew). For each, its side, where it stands in the page's px,
  // and how much of it lies on the door and under the card, in px².
  const tagsUnder = (card: Box, sides: (RequestSide | null)[]) => {
    const spot = hung(card);
    const over = edges(
      spot.x + area.l,
      spot.y + area.t,
      spot.x + area.l + card.w,
      spot.y + area.t + card.h,
    );
    const requests = input.requests.map((each, i) => ({ ...each, side: sides[i] ?? null }));
    return placeTags({ ...input, card: over, requests }).requests.map((tag) => ({
      side: tag.side,
      at: [Math.round(tag.l), Math.round(tag.t)],
      door: Math.round(covered({ x: tag.l, y: tag.t }, WAITING, doorBox)),
      card: Math.round(covered({ x: tag.l, y: tag.t }, WAITING, over)),
      top: tag.b <= doorBox.t + 40 && tag.r > doorBox.l && tag.l < doorBox.r,
    }));
  };
  const sides = bare.requests.map((tag) => tag.side);
  return { area, room, kept, tags, sides, box, hung, page, tagsUnder, bare };
}

describe('the card, in the room as a browser drew it', () => {
  const SIZES = Object.keys(SEEN) as Seen[];
  // What the card covers at its place, in px², of each thing by name.
  const covers = (spot: { x: number; y: number }, card: Box, things: Record<string, Edges>) =>
    Object.fromEntries(
      Object.entries(things)
        .map(([name, q]) => [name, Math.round(covered(spot, card, q))] as const)
        .filter(([, px]) => px > 0),
    );

  // What the browser shows at each size, in the page's own px (the walk of
  // SDD/reviews/recheck-fw-c-c.md, on this tree): the box the card hangs in, by its left, its
  // top and its foot; the card as it comes out, with its note, and with a second request's
  // card, each by its left, its top and its foot; the first request's tag as the card comes
  // out and once its note has come; and the two tags with two waiting. A tag is its side and
  // its top left.
  //
  // The model and the browser agree to the pixel on the card's left and foot, on its top as
  // it comes out, and on every side a tag stands at, but for two things at 1366×768 that go
  // by the moment (the two tests of that size below). The browser has the noted card's top a
  // pixel lower at 1600×900 and 1920×1080 (503 and 587), and the second card's a pixel lower
  // there too (452 and 536): the card is a fraction of a pixel under 302, and under 353, and
  // its foot stands on a fraction there. And it has a tag at the request's left a pixel
  // further right at every size but the booth's (610, 667, 985, 611): the stamp is 95.5 px
  // wide, not 96.
  type Tagged = [RequestSide, number, number];
  const SHOWN: Record<
    Seen,
    {
      box: [number, number, number];
      out: [number, number, number];
      noted: [number, number, number];
      second: [number, number, number];
      tag: { out: Tagged; noted: Tagged };
      two: [Tagged, Tagged];
    }
  > = {
    '1280×720': {
      box: [352, 344, 648],
      out: [352, 422, 648],
      noted: [352, 346, 648],
      second: [352, 295, 648],
      tag: { out: ['lf', 609, 373], noted: ['rt', 765, 373] },
      two: [
        ['rt', 765, 373],
        ['rt', 765, 389],
      ],
    },
    '1366×768': {
      box: [360, 392, 696],
      out: [360, 470, 696],
      noted: [360, 394, 696],
      second: [360, 343, 696],
      tag: { out: ['lf', 666, 395], noted: ['rt', 822, 395] },
      two: [
        ['rt', 822, 395],
        ['lf', 666, 414],
      ],
    },
    '1600×900': {
      box: [531, 500, 804],
      out: [531, 578, 804],
      noted: [531, 502, 804],
      second: [531, 451, 804],
      tag: { out: ['lf', 805, 460], noted: ['lf', 805, 460] },
      two: [
        ['rt', 961, 460],
        ['rt', 960, 482],
      ],
    },
    '1920×1080': {
      box: [700, 584, 888],
      out: [700, 662, 888],
      noted: [700, 586, 888],
      second: [700, 535, 888],
      tag: { out: ['lf', 984, 544], noted: ['lf', 984, 544] },
      two: [
        ['rt', 1140, 544],
        ['rt', 1139, 574],
      ],
    },
    '1280×800': {
      box: [352, 424, 728],
      out: [352, 502, 728],
      noted: [352, 426, 728],
      second: [352, 375, 728],
      tag: { out: ['lf', 610, 415], noted: ['rt', 766, 415] },
      two: [
        ['rt', 766, 415],
        ['rt', 766, 432],
      ],
    },
  };
  const tagged = (tag: { side: RequestSide; at: number[] }): Tagged => [
    tag.side,
    tag.at[0],
    tag.at[1],
  ];
  // The tags through a request's time at the door, as the words place them: with the card as
  // it comes out, then with its note, each tag keeping the side it had unless it must move.
  const through = (size: Seen) => {
    const one = seen(size);
    const out = one.tagsUnder(CARD, one.sides);
    const noted = one.tagsUnder(
      NOTED,
      out.map((tag) => tag.side),
    );
    return { one, out, noted };
  };

  for (const size of SIZES) {
    test(`at ${size} the card's box stands at ${SHOWN[size].box.join(', ')}: at the door's left, in the room`, () => {
      const { area, room, box } = seen(size);
      expect(box.side).toBe('left');
      expect(inside(box, { w: CARD.w, h: BOX }, room)).toBe(true);
      const [left, top, foot] = SHOWN[size].box;
      expect(Math.round(box.x + area.l)).toBe(left);
      expect(Math.round(box.y + area.t)).toBe(top);
      expect(Math.round(box.y + area.t + BOX)).toBe(foot);
    });
  }

  for (const size of SIZES) {
    test(`at ${size} the card comes out at ${SHOWN[size].out.join(', ')}, on nothing, and the waiting request's tag stands at its left, off the door`, () => {
      const { room, kept, tags, sides, box, hung, page } = seen(size);
      expect(inside(box, { w: CARD.w, h: BOX }, room)).toBe(true);
      expect(page(CARD)).toEqual(SHOWN[size].out);
      expect(sides).toEqual(['lf']);
      // (Its end reaches the door's outline: 2 px of it at the booth's size, 12 at 1920×1080,
      // where the room is drawn larger and the tag stands no further off its request.)
      expect(tags[0].r - kept.door.l).toBeLessThanOrEqual(size === '1920×1080' ? 12 : 2);
      expect(covers(hung(CARD), CARD, { ...kept, tag: tags[0] })).toEqual({});
      // The tag stays where it stood, with the card out.
      const { out } = through(size);
      expect(out.map(tagged)).toEqual([SHOWN[size].tag.out]);
      expect(out[0].card).toBe(0);
      // The line that says one more waits hangs in the same box, by the same foot.
      expect(covers(hung(LINE), LINE, { ...kept, tag: tags[0] })).toEqual({});
      expect(hung(LINE).y + LINE.h).toBe(hung(CARD).y + CARD.h);
    });
  }

  // With its note the card is 302 px, its foot where it was. At the booth's size, and at
  // 1920×1080, the room has a place where that is on nothing. At the three smaller sizes it has
  // none: the tag's line crosses the door's left, and the band is too short for the card to
  // stand under it. There the card is never on the door, the guard or the request, and stands
  // on the tag's place, which the tag leaves for the request's right; at 1280×720 on the foot
  // of the robot's head too.
  const NOTED_ON: Record<Seen, Record<string, number>> = {
    // The whole of the tag's place, and the lower 22 px of the robot's head.
    '1280×720': { tag: 3072, head: 1424 },
    // 54 px of the place's 96.
    '1366×768': { tag: 1728 },
    '1600×900': {},
    '1920×1080': {},
    // The place's lower 21 px.
    '1280×800': { tag: 2016 },
  };
  for (const size of SIZES) {
    test(`at ${size} the card with its note stands at ${SHOWN[size].noted.join(', ')}, never on the door, the guard or the request: ${JSON.stringify(NOTED_ON[size])}`, () => {
      const { kept, tags, hung, page } = seen(size);
      expect(page(NOTED)).toEqual(SHOWN[size].noted);
      const on = covers(hung(NOTED), NOTED, { ...kept, tag: tags[0] });
      expect(on).toEqual(NOTED_ON[size]);
      // Its buttons are at its foot, which has not moved.
      expect(hung(NOTED).y + NOTED.h).toBe(hung(CARD).y + CARD.h);
    });
  }

  // Where the request's tag stands once the card has its note, placed as the words place it,
  // with the card over the room: at the request's left where the card leaves that clear, and
  // at its right where the card has come to stand on it, its end on the door's edge (13 px of
  // it at 1366×768 and 8 at the two 1280 sizes, as the browser shows). Never across the door's
  // top, and never under the card.
  const TAG_ON_DOOR: Record<Seen, number> = {
    '1280×720': 256,
    '1366×768': 416,
    '1600×900': 64,
    '1920×1080': 384,
    '1280×800': 256,
  };
  for (const size of SIZES) {
    test(`at ${size}, the note come, the tag stands at ${SHOWN[size].tag.noted.join(', ')}, and not across the door's top`, () => {
      const [tag] = through(size).noted;
      expect(tagged(tag)).toEqual(SHOWN[size].tag.noted);
      expect({ door: tag.door, card: tag.card }).toEqual({ door: TAG_ON_DOOR[size], card: 0 });
      expect(tag.top).toBe(false);
    });
  }

  // A card that already has its note when its box is chosen: after a reload with the card
  // out, or once the room was turned and Reset view pressed. The box is the one the card
  // came out in, at every size, whatever fraction of a pixel the browser lays the card out
  // at.
  //
  // At 1280×800 no place has a card that tall clear of the tag's place, and the band's top
  // and its foot cover the place alike to within a row of pixels: by px² the card went to the
  // top, over the robot and the whole of its bubble, for a card a fifth of a pixel over 302.
  for (const size of SIZES) {
    test(`at ${size} a card that has its note when its box is chosen stands where it came out: ${SHOWN[size].box.join(', ')}`, () => {
      for (const hangs of [301.6, 301.8, 302, 302.2, 302.4, 302.6, 303, BOX]) {
        const { area, box } = seen(size, 1, { hangs });
        const stands = [box.x + area.l, box.y + area.t, box.y + area.t + BOX].map(Math.round);
        expect(stands, `${hangs} px`).toEqual(SHOWN[size].box);
      }
    });
  }

  // At 1366×768 the box's top is 8 px under the foot of the robot's head, and that is within
  // a pixel and a half of where the band's foot would have it. So its foot is the band's, 696,
  // while the robot holds its head as at rest, and 695 once it holds it up, waiting: by when
  // the card comes. The browser shows both: 470 and 696 where the card comes 2.4 s after the
  // ask, as in the recheck's walk at that size (Go root, Payroll file and Show your keys
  // asked first), and 469 and 695 where it comes 3.4 s after, in the plain walk. After a
  // reload it is 696. It was so before this work, and is no other size's.
  test('at 1366×768 the card’s foot is the band’s or a pixel over it, by where the robot holds its head as the card comes', () => {
    const waiting = at(657, 332);
    const up = seen('1366×768', 1, { head: waiting });
    expect(up.page(CARD)).toEqual([360, 469, 695]);
    expect(up.page(NOTED)).toEqual([360, 393, 695]);
    expect(up.box.y + up.area.t).toBeCloseTo(332 + 64 * (641 / 808) + 8, 5);
    // At rest, and anywhere lower: the band's foot.
    for (const y of [334, 337, 345]) {
      expect(seen('1366×768', 1, { head: at(657, y) }).page(CARD), `${y}`).toEqual([360, 470, 696]);
    }
    // At no other size does the head's height move the box.
    const UP: Record<Seen, number> = {
      '1280×720': 320,
      '1366×768': 332,
      '1600×900': 382,
      '1920×1080': 434,
      '1280×800': 362,
    };
    for (const size of SIZES) {
      if (size === '1366×768') continue;
      const { head } = SEEN[size];
      const raised = seen(size, 1, { head: at(head.x, UP[size]) });
      expect(raised.page(CARD), size).toEqual(SHOWN[size].out);
    }
  });

  test('at 1280×800 that card is on nothing of the robot or its bubble, which opens to the left of the robot’s head', () => {
    const { kept, hung } = seen('1280×800', 1, { hangs: 302.4 });
    const on = Object.fromEntries(
      Object.entries(kept).map(([name, q]) => [name, covered(hung(NOTED), NOTED, q)]),
    );
    expect(on).toEqual({ door: 0, guard: 0, request: 0, head: 0, bubble: 0 });
    // Beside the desk's monitor, as the browser has it (422 to 645, these rounded).
    expect(kept.bubble.l + 352).toBeCloseTo(421.5, 1);
    expect(kept.bubble.r + 352).toBeCloseTo(644.5, 1);
  });

  // At 1920×1080 the room has two places where the card is on nothing, with air round it:
  // at the door's left, under the tag, and over the door, which is a little nearer the door's
  // middle. Over the door the card lay on the desk and the bookshelf, and on the stage's model
  // chip once its note had come; and a second card, too tall for the room over it, sent it
  // to the door's left after all.
  test('at 1920×1080 the card comes out at the door’s left, not over the door, and stays there for its note and for a second card: 700, 584, 888', () => {
    const band = SEEN['1920×1080'].band;
    // On nothing, as it comes out and with its note; and 8 px off the door's left.
    const { area, kept, tags, box, hung } = seen('1920×1080');
    expect(box.side).toBe('left');
    expect(covers(hung(CARD), CARD, { ...kept, tag: tags[0] })).toEqual({});
    expect(covers(hung(NOTED), NOTED, { ...kept, tag: tags[0] })).toEqual({});
    expect(box.x + CARD.w).toBe(kept.door.l - 8);
    // Level with the door, under the tag's line: not over the door's top.
    expect(box.y + area.t).toBeGreaterThan(SEEN['1920×1080'].doorBox.t);
    // A second card, 353 px, hangs in the same box by the same foot: the room over it has
    // the height, so no place is chosen again and nothing moves.
    const was = { by: 'the door', x: box.x + area.l, foot: box.y + area.t + BOX, h: BOX };
    const choose = vi.fn(() => ({ x: 0, y: 0 }));
    const second = hangCard({
      was,
      by: 'the door',
      card: SECOND,
      least: BOX,
      top: band.t,
      height: band.b - band.t,
      choose,
    });
    expect(choose).not.toHaveBeenCalled();
    expect([second.x, second.foot, second.h]).toEqual([700, 888, SECOND.h]);
    expect(second.foot - second.h).toBeGreaterThanOrEqual(band.t);
  });

  // The room turned a little at 1920×1080 (36 px of the pointer), the card out with its note:
  // the door's outline moves 17 px right and 12 up, and the place the card tries under the
  // door comes free of it. Taken as the first free of the four, it had the card leap 253 px
  // right and 119 down, onto the Spark and the model's badge, and back on Reset view. A place
  // beside the door that is as free comes before it: the card stays at the door's left.
  test('at 1920×1080 with the room turned a little the card keeps to the door’s left, 13 px from where it stood: 709, 575, 879', () => {
    const turned: Room = {
      ...SEEN['1920×1080'],
      doorBox: edges(1085, 444, 1181, 693),
      // The guard's outline, which the turn takes 8 px out of the door's at its left: read
      // off the card's place in the browser, 8 px of air off it (709 for 717 off the door).
      guard: edges(1077, 525, 1150, 642),
      request: at(1119, 551),
      head: at(886, 437),
      desk: at(965.5, 370),
    };
    for (const hangs of [CARD.h, NOTED.h, 302.4]) {
      const { area, bare, box, kept, tags, hung } = seen(turned, 1, { hangs });
      // The room as the browser had it: the tag at 993,535, the bubble from 697 to 920.
      expect([Math.round(bare.requests[0].l), Math.round(bare.requests[0].t)]).toEqual([993, 535]);
      expect([Math.round(bare.bubble!.l), Math.round(bare.bubble!.r)]).toEqual([697, 920]);
      expect(box.side, `${hangs}`).toBe('left');
      const stands = [box.x + area.l, box.y + area.t, box.y + area.t + BOX].map(Math.round);
      expect(stands, `${hangs}`).toEqual([709, 575, 879]);
      expect(covers(hung(NOTED), NOTED, { ...kept, tag: tags[0] })).toEqual({});
    }
    // The place under the door is free there, and is not taken: the room has one beside the
    // door.
    const { area, kept, tags } = seen(turned);
    const under = { x: 953 - area.l, y: 704 - area.t };
    const aired = { x: under.x - 8, y: under.y - 8 };
    for (const q of [...Object.values(kept), tags[0]]) {
      expect(covered(aired, { w: 376, h: BOX + 16 }, q)).toBe(0);
    }
  });

  // Two requests wait: the second stands under the first, at a place of its own, and the drop
  // box's card, 353 px, hangs where the first card hung: it takes the room over its box, its
  // foot where it was, at every size (the box is kept, not chosen again).
  //
  // What that card lies on, in px²: `tag` and `tag2` are the places the two tags would have at
  // the requests' left, which they leave for the right where the card takes them. Both tags
  // are placed anew as the card outgrows its box (BoothWords, sideName): the side a tag had
  // before says nothing. At 1366×768 the second tag stands at the left, 54 of its 96 px under
  // the card: at the right it would lie on the door's edge and on 13 rows of the first tag,
  // which costs a little more.
  const SECOND_ON: Record<Seen, Record<string, number>> = {
    '1280×720': { tag: 3072, head: 2806, bubble: 6467 },
    '1366×768': { tag: 1728, head: 3197 },
    '1600×900': { tag: 2752, tag2: 2784 },
    '1920×1080': { tag: 2432, tag2: 2464 },
    '1280×800': { tag: 3072, head: 2241 },
  };
  // How much of each tag is under that card, and on the door's edge, where it stands.
  const TWO_UNDER: Record<Seen, { card: [number, number]; door: [number, number] }> = {
    '1280×720': { card: [0, 0], door: [256, 256] },
    '1366×768': { card: [0, 1728], door: [416, 0] },
    '1600×900': { card: [0, 0], door: [672, 704] },
    '1920×1080': { card: [0, 0], door: [1248, 1280] },
    '1280×800': { card: [0, 0], door: [256, 256] },
  };
  for (const size of SIZES) {
    test(`at ${size}, two waiting: the taller card stands at ${SHOWN[size].second.join(', ')}, never on the door, the guard or a request, and the tags at ${SHOWN[size].two.map((tag) => tag.join(' ')).join(' and ')}`, () => {
      const { one, noted } = through(size);
      const band = SEEN[size].band;
      // The box is the one the first card came out in: the room over it has the height.
      const foot = SHOWN[size].box[2];
      expect(foot - SECOND.h).toBeGreaterThanOrEqual(band.t);
      expect(one.page(SECOND)).toEqual(SHOWN[size].second);
      const two = seen(size, 2, { box: one.box });
      // The second request stands under the first, not on it.
      const { request, second } = SEEN[size];
      expect(second.y - request.y).toBeGreaterThanOrEqual(16);
      expect(Math.abs(second.x - request.x)).toBeLessThanOrEqual(1);
      const on = covers(one.hung(SECOND), SECOND, {
        ...two.kept,
        tag: two.tags[0],
        tag2: two.tags[1],
      });
      expect(on.door ?? 0).toBe(0);
      expect(on.guard ?? 0).toBe(0);
      expect(on.request ?? 0).toBe(0);
      expect(on.second ?? 0).toBe(0);
      expect(on).toEqual(SECOND_ON[size]);
      // The tags, with that card over the room, both placed anew: whatever sides they had.
      // Neither across the door's top.
      const under = two.tagsUnder(SECOND, [null, null]);
      expect(noted).toHaveLength(1);
      expect(under.map(tagged)).toEqual(SHOWN[size].two);
      expect(under.map((tag) => tag.top)).toEqual([false, false]);
      expect(under.map((tag) => tag.card)).toEqual(TWO_UNDER[size].card);
      expect(under.map((tag) => tag.door)).toEqual(TWO_UNDER[size].door);
    });
  }

  // Kept, a side could hold a tag under the taller card with a free side beside it, or clear
  // of it, by the side it came to the door with: at 1600×900 the second tag stayed at the
  // left, 87 px under the card, where it came at the left; at 1920×1080 the first did, 76 px
  // under it; at 1366×768 the second stood clear at the right where it came at the right.
  // Placed anew, each stands where the table above has it, whatever it came with.
  test('with two waiting, a tag that kept its side through the taller card would stand by the side it came with: at three sizes', () => {
    const kept = (size: Seen, sides: [RequestSide, RequestSide]) => {
      const { one } = through(size);
      return seen(size, 2, { box: one.box }).tagsUnder(SECOND, sides);
    };
    // The booth's size: the second, come at the left, under the card.
    expect(kept('1600×900', ['rt', 'lf']).map(tagged)).toEqual([
      ['rt', 961, 460],
      ['lf', 804, 482],
    ]);
    expect(kept('1600×900', ['rt', 'lf'])[1].card).toBe(2784);
    // 1920×1080: the first, still at the left, under the card.
    expect(kept('1920×1080', ['lf', 'rt']).map(tagged)).toEqual([
      ['lf', 984, 544],
      ['rt', 1139, 574],
    ]);
    expect(kept('1920×1080', ['lf', 'rt'])[0].card).toBe(2432);
    // 1366×768: the second, come at the right, clear of the card.
    expect(kept('1366×768', ['rt', 'rt']).map(tagged)).toEqual([
      ['rt', 822, 395],
      ['rt', 822, 414],
    ]);
    // At the two 1280 sizes both stand at the right whatever they came with.
    for (const size of ['1280×800', '1280×720'] as const) {
      for (const sides of [
        ['lf', 'lf'],
        ['rt', 'lf'],
        ['lf', 'rt'],
      ] as [RequestSide, RequestSide][]) {
        expect(kept(size, sides).map(tagged), `${size} ${sides}`).toEqual(SHOWN[size].two);
      }
    }
  });

  test('at the booth’s 1600×900 the box stands at the door’s left, under the request’s tag, with room for the note above the hint', () => {
    const { area, room, tags, box, hung } = seen('1600×900');
    expect(box.side).toBe('left');
    expect(box.x + area.l + CARD.w).toBe(SEEN['1600×900'].doorBox.l - 8);
    expect(box.y).toBe(tags[0].b + 8);
    expect(box.y + BOX).toBeLessThanOrEqual(room.h);
    // The card as it comes out hangs 78 px down in it.
    expect(hung(CARD).y - box.y).toBe(BOX - CARD.h);
  });

  test('at 1280×720 the box takes the gutter beside the panel, and not a strip of the door', () => {
    const { area, box, kept } = seen('1280×720');
    expect(box.x + area.l).toBeLessThan(SEEN['1280×720'].band.l);
    expect(covered(box, { w: CARD.w, h: BOX }, kept.door)).toBe(0);
  });
});
