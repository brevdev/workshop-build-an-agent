import { describe, expect, test } from 'vitest';
import { type Edges, freeBand, placeTags, type Point, type TagInput } from './placeTags';

// The mockup's stage, 1600 × 900: the free band between its panels is its 410..1218, from 130
// down to 840.
const ROOM = { w: 1600, h: 900 };
const BAND = freeBand(ROOM, { left: 410, right: 382, top: 130, bottom: 60 });

// The stage's own insets at 1600 × 900, as measured, and the band they leave.
const STAGE = freeBand(ROOM, { left: 432, right: 400, top: 132, bottom: 72 });

// The room with nothing over it, in `band`: a test says what stands in it.
function input(over: Partial<TagInput> = {}, band: Edges = BAND): TagInput {
  return {
    band,
    robot: null,
    monitor: null,
    spark: null,
    safe: null,
    cloud: null,
    sign: null,
    door: null,
    card: null,
    resetView: null,
    corner: null,
    refusal: null,
    pills: [],
    bubble: null,
    label: null,
    host: null,
    requests: [],
    badges: [],
    beat: null,
    ...over,
  };
}

// A flight of two requests as a browser drew it (see the test that replays it): t, x1, y1, x2,
// y2, arrived, the head's x and y, the bubble's width and height.
const FLIGHT: number[][] = [
  [620, 736, 281, 736, 281, 0, 771, 379, 330, 80],
  [665, 736, 281, 736, 281, 0, 771, 376, 330, 80],
  [715, 736, 281, 736, 281, 0, 769, 374, 330, 80],
  [765, 736, 281, 736, 281, 0, 767, 371, 330, 80],
  [815, 737, 282, 737, 282, 0, 764, 367, 330, 80],
  [865, 738, 282, 738, 282, 0, 760, 358, 330, 80],
  [915, 739, 282, 739, 282, 0, 758, 345, 330, 80],
  [965, 741, 283, 741, 283, 0, 757, 338, 330, 80],
  [1015, 744, 284, 744, 284, 0, 756, 327, 330, 80],
  [1065, 748, 285, 748, 285, 0, 757, 318, 330, 80],
  [1115, 753, 287, 753, 287, 0, 758, 311, 330, 80],
  [1165, 758, 290, 758, 290, 0, 759, 305, 330, 80],
  [1215, 765, 294, 765, 294, 0, 759, 302, 330, 80],
  [1265, 774, 298, 774, 298, 0, 758, 304, 330, 80],
  [1315, 784, 305, 784, 305, 0, 756, 300, 330, 80],
  [1365, 796, 314, 796, 314, 0, 753, 298, 330, 80],
  [1415, 810, 325, 810, 325, 0, 751, 295, 330, 80],
  [1465, 827, 341, 827, 341, 0, 749, 293, 330, 80],
  [1515, 844, 358, 844, 358, 0, 748, 291, 330, 80],
  [1565, 859, 375, 859, 375, 0, 748, 290, 330, 80],
  [1615, 872, 392, 872, 391, 0, 750, 291, 330, 80],
  [1665, 884, 407, 884, 407, 0, 752, 291, 330, 80],
  [1714, 894, 420, 894, 420, 0, 754, 290, 330, 80],
  [1764, 902, 433, 902, 433, 0, 755, 289, 330, 80],
  [1815, 909, 443, 909, 443, 0, 752, 291, 330, 80],
  [1865, 915, 452, 915, 452, 0, 752, 291, 330, 80],
  [1915, 920, 459, 920, 459, 0, 752, 291, 330, 80],
  [1965, 923, 465, 923, 465, 0, 752, 291, 330, 80],
  [2015, 926, 469, 926, 469, 0, 752, 291, 330, 80],
  [2065, 928, 472, 928, 472, 0, 752, 291, 330, 80],
  [2115, 929, 474, 929, 474, 0, 752, 291, 330, 80],
  [2164, 930, 475, 930, 475, 0, 752, 291, 330, 80],
  [2214, 930, 476, 930, 476, 0, 752, 291, 330, 80],
  [2264, 931, 476, 931, 476, 0, 752, 291, 330, 80],
  [2314, 931, 476, 931, 476, 0, 752, 291, 330, 80],
  [2364, 931, 476, 931, 476, 0, 752, 291, 330, 80],
  [2414, 931, 476, 931, 476, 0, 752, 291, 330, 80],
  [2464, 931, 476, 931, 476, 0, 752, 291, 330, 80],
  [2514, 931, 476, 931, 476, 0, 752, 291, 330, 80],
  [2564, 931, 476, 931, 476, 0, 750, 291, 330, 80],
  [2616, 931, 476, 931, 476, 1, 752, 291, 330, 80],
  [2665, 932, 477, 932, 477, 1, 756, 290, 330, 80],
  [2715, 935, 478, 935, 478, 1, 755, 289, 330, 80],
  [2765, 940, 479, 940, 479, 1, 753, 291, 330, 80],
  [2815, 947, 482, 947, 482, 1, 751, 292, 330, 80],
  [2865, 956, 485, 956, 485, 1, 749, 291, 330, 80],
  [2915, 968, 489, 968, 489, 1, 748, 291, 330, 80],
  [2965, 981, 493, 981, 493, 1, 748, 293, 330, 80],
  [3016, 999, 486, 999, 486, 1, 750, 295, 330, 80],
  [3072, 1022, 472, 1022, 472, 1, 752, 299, 330, 80],
  [3126, 1047, 457, 1047, 457, 1, 755, 302, 330, 80],
  [3176, 1073, 443, 1073, 443, 1, 758, 305, 330, 80],
  [3218, 1097, 431, 1097, 431, 1, 759, 310, 330, 80],
  [3277, 1117, 420, 1117, 420, 1, 760, 315, 330, 80],
  [3330, 1145, 406, 1145, 406, 1, 759, 325, 165, 40],
  [3375, 1169, 394, 1169, 394, 1, 759, 334, 257, 63],
  [3431, 1198, 381, 1198, 381, 1, 758, 343, 324, 79],
  [3487, 1225, 369, 1225, 369, 1, 758, 351, 341, 83],
  [3536, 1254, 357, 1254, 357, 1, 759, 358, 343, 83],
  [3595, 1282, 346, 1282, 346, 1, 761, 365, 337, 82],
  [3650, 1312, 335, 1312, 335, 1, 765, 372, 331, 81],
  [3699, 1341, 325, 1341, 325, 1, 768, 375, 330, 80],
  [3757, 1373, 315, 1373, 315, 1, 770, 377, 330, 80],
  [3811, 1404, 305, 1404, 305, 1, 771, 379, 330, 80],
  [3865, 1438, 296, 1438, 296, 1, 771, 382, 330, 80],
];

// How much of `b` the box `a` covers, in px².
function overlap(a: Edges, b: Edges): number {
  return (
    Math.max(0, Math.min(a.r, b.r) - Math.max(a.l, b.l)) *
    Math.max(0, Math.min(a.b, b.b) - Math.max(a.t, b.t))
  );
}

// The room as the mockup draws it with every piece in, at 1600 × 900: the robot on its rug, the
// desk's monitor behind it, the Spark and the cloud outside, the Gateway's sign, the door's three
// plates, and two requests at the door. Switchyard stands at the robot's side, and wears no tag.
const ROBOT: Edges = { l: 700, r: 790, t: 335, b: 480 };
const MONITOR: Edges = { l: 815, r: 865, t: 288, b: 330 };
const SPARK: Edges = { l: 990, r: 1085, t: 645, b: 735 };
const CLOUD: Edges = { l: 1098, r: 1195, t: 300, b: 355 };
const SIGN: Edges = { l: 1105, r: 1200, t: 470, b: 495 };
const HEAD = { x: 745, y: 335 };
const PILL = { w: 220, h: 26 };

const crowded = (): TagInput =>
  input({
    robot: ROBOT,
    monitor: MONITOR,
    spark: SPARK,
    cloud: CLOUD,
    sign: SIGN,
    pills: [
      { key: 'inference.example.com:443', at: { x: 905, y: 430 }, size: PILL },
      { key: 'api.open-meteo.com:443', at: { x: 905, y: 455 }, size: PILL },
      { key: 'api.tavily.com:443', at: { x: 905, y: 480 }, size: PILL },
    ],
    bubble: { at: HEAD, size: { w: 330, h: 110 } },
    // The pointer is on the desk.
    label: { at: { x: 840, y: 300 }, size: { w: 300, h: 58 } },
    host: { at: { x: 960, y: 380 }, size: { w: 190, h: 32 } },
    requests: [
      { at: { x: 935, y: 420 }, size: { w: 220, h: 30 } },
      { at: { x: 950, y: 400 }, size: { w: 220, h: 30 } },
    ],
    badges: [
      { id: 'nemotron_local', home: 'spark', size: { w: 230, h: 40 } },
      { id: 'frontier_a', home: 'cloud', size: { w: 230, h: 40 } },
    ],
    beat: { w: 460, h: 124 },
  });

describe('freeBand', () => {
  test('is what the panels leave of the room, and no less', () => {
    expect(BAND).toEqual({ l: 410, r: 1218, t: 130, b: 840 });
    // The stage's insets hold the gutter between a panel and what the room may draw: the band
    // adds none of its own.
    expect(STAGE).toEqual({ l: 432, r: 1200, t: 132, b: 828 });
    // With no panels over it: the room itself.
    expect(freeBand({ w: 800, h: 600 })).toEqual({ l: 0, r: 800, t: 0, b: 600 });
  });
});

describe('placeTags', () => {
  test('no tag covers the bubble in a crowded room', () => {
    const placed = placeTags(crowded());
    const bubble = placed.bubble!;
    expect(bubble).not.toBeNull();
    // The bubble opens beside the desk's monitor, which shows the agent's work, inside the band,
    // its tail still on the robot's head.
    expect(overlap(bubble, MONITOR)).toBe(0);
    expect(bubble.l).toBeGreaterThanOrEqual(BAND.l);
    expect(bubble.r).toBeLessThanOrEqual(BAND.r);
    expect((bubble.l + bubble.r) / 2 + bubble.tail).toBe(HEAD.x);
    const tags: [string, Edges][] = [
      ['the item label', placed.label!],
      ['the host tag', placed.host!],
      ...Object.entries(placed.pills),
      ...placed.requests.map((tag, i): [string, Edges] => [`request ${i}`, tag]),
      // A badge that found no place off the words is out of sight.
      ...Object.entries(placed.badges).filter(([, badge]) => !badge.away),
    ];
    expect(tags).toHaveLength(1 + 1 + 3 + 2 + 2);
    for (const [name, box] of tags) {
      expect(box, name).toBeDefined();
      expect(overlap(box, bubble), name).toBe(0);
    }
    // Nor does a badge cover the item label.
    for (const [name, box] of tags.slice(7)) expect(overlap(box, placed.label!), name).toBe(0);
    // Each tag is inside the band, but for the 8 px a request's tag and the host's may run past.
    for (const [name, box] of tags) {
      expect(box.l, name).toBeGreaterThanOrEqual(BAND.l);
      expect(box.r, name).toBeLessThanOrEqual(BAND.r + 8);
    }
  });

  test('the label falls back to the least covered place', () => {
    // A room 400 square, with three plates' pills in a column beside the thing pointed at: its
    // label's own places, over it and under it, are on the pills, and the places at its sides run
    // out of the band.
    const band: Edges = { l: 0, r: 400, t: 0, b: 400 };
    const pill = { w: 150, h: 30 };
    const pills = [
      { key: 'a:443', at: { x: 110, y: 95 }, size: pill },
      { key: 'b:443', at: { x: 110, y: 130 }, size: pill },
      { key: 'c:443', at: { x: 110, y: 165 }, size: pill },
    ];
    const label = { at: { x: 200, y: 120 }, size: { w: 160, h: 40 } };
    const free = placeTags(input({ pills, label }, band));
    expect(Object.values(free.pills)).toEqual([
      { l: 130, r: 280, t: 80, b: 110 },
      { l: 130, r: 280, t: 115, b: 145 },
      { l: 130, r: 280, t: 150, b: 180 },
    ]);
    // The least covered place is a little above its own: over the pills, on none of them.
    expect(free.label).toEqual({ l: 120, r: 280, t: 18, b: 58 });

    // With the robot's bubble there, that place is the bubble's: the label never covers it, and
    // takes the next least covered, under the pills.
    const bubble = { at: { x: 164, y: 60 }, size: { w: 200, h: 40 } };
    const spoken = placeTags(input({ pills, label, bubble }, band));
    expect(spoken.bubble).toMatchObject({ l: 100, r: 300, t: 20, b: 60 });
    expect(spoken.label).toEqual({ l: 120, r: 280, t: 226, b: 266 });
    expect(overlap(spoken.label!, spoken.bubble!)).toBe(0);
    for (const box of Object.values(spoken.pills)) expect(overlap(spoken.label!, box)).toBe(0);
  });

  test('badges step away from the bubble', () => {
    const badge = { id: 'nemotron_local', home: 'spark' as const, size: { w: 230, h: 40 } };
    // The robot stands by the Spark, and its bubble is over the badge's place under the Spark and
    // the one at its left: the badge goes over the Spark, off the bubble.
    const bubble = { at: { x: 1000, y: 790 }, size: { w: 330, h: 130 } };
    const moved = placeTags(input({ spark: SPARK, bubble, badges: [badge] }));
    expect(moved.bubble).toMatchObject({ l: 864, r: 1194, t: 660, b: 790 });
    expect(moved.badges.nemotron_local).toEqual({ l: 922.5, r: 1152.5, t: 595, b: 635, away: false });

    // The pointer is on the Spark, whose label stands over it: no place of the badge's is off the
    // bubble and the label, so it steps out while they speak.
    const label = { at: { x: 1037, y: 643 }, size: { w: 300, h: 50 } };
    const out = placeTags(input({ spark: SPARK, bubble, label, badges: [badge] }));
    expect(out.label).toEqual({ l: 887, r: 1187, t: 585, b: 635 });
    expect(out.badges.nemotron_local.away).toBe(true);

    // With neither, it stands under the Spark, as the mockup has it; a model in the cloud over
    // the cloud, and a second one over the first.
    const cloudy = placeTags(
      input({
        spark: SPARK,
        cloud: CLOUD,
        badges: [
          badge,
          { id: 'frontier_a', home: 'cloud', size: { w: 230, h: 40 } },
          { id: 'frontier_b', home: 'cloud', size: { w: 230, h: 40 } },
        ],
      }),
    );
    expect(cloudy.badges.nemotron_local).toEqual({ l: 922.5, r: 1152.5, t: 743, b: 783, away: false });
    expect(cloudy.badges.frontier_a).toEqual({ l: 982, r: 1212, t: 252, b: 292, away: false });
    expect(cloudy.badges.frontier_b).toEqual({ l: 982, r: 1212, t: 206, b: 246, away: false });
  });

  test("a badge over the cloud keeps off the agent's chips", () => {
    const badge = { id: 'frontier_a', home: 'cloud' as const, size: { w: 230, h: 40 } };
    const second = { id: 'frontier_b', home: 'cloud' as const, size: { w: 230, h: 40 } };
    const badges = (corner: Edges | null, all = [badge]) =>
      placeTags(input({ cloud: CLOUD, corner, badges: all })).badges;
    // The chips end over the badge's place: it stands over the cloud, as with none there.
    const over = { l: 900, r: 1212, t: 136, b: 240 };
    expect(badges(null).frontier_a).toEqual({ l: 982, r: 1212, t: 252, b: 292, away: false });
    expect(badges(over).frontier_a).toEqual({ l: 982, r: 1212, t: 252, b: 292, away: false });
    // A row more of them reaches into that place: the badge stands under the cloud, and a
    // second model's under the first's.
    const into = { ...over, b: 262 };
    expect(badges(into).frontier_a).toEqual({ l: 982, r: 1212, t: 361, b: 401, away: false });
    const two = badges(into, [badge, second]);
    expect(two.frontier_a).toEqual({ l: 982, r: 1212, t: 361, b: 401, away: false });
    expect(two.frontier_b).toEqual({ l: 982, r: 1212, t: 407, b: 447, away: false });
    // The approval card under the cloud, over a part of that place: the badge is rather out of
    // sight under it, while it waits, than on the chips.
    const card = { l: 700, r: 1000, t: 340, b: 520 };
    const waits = placeTags(input({ cloud: CLOUD, corner: into, card, badges: [badge] }));
    expect(waits.badges.frontier_a).toEqual({ l: 982, r: 1212, t: 361, b: 401, away: true });
    // Chips over every place the badge has: they stay for the whole pass, so the badge is not
    // out of sight for them as it is for the robot's words, which pass.
    const every = { l: 700, r: 1212, t: 136, b: 460 };
    expect(badges(every).frontier_a.away).toBe(false);
  });

  test('a badge keeps off the approval card, or steps out under it', () => {
    const badge = { id: 'nemotron_local', home: 'spark' as const, size: { w: 230, h: 40 } };
    // The card stands under the door, over the badge's place under the Spark: the badge goes
    // to the Spark's left.
    const card: Edges = { l: 880, r: 1212, t: 720, b: 830 };
    const moved = placeTags(input({ spark: SPARK, card, badges: [badge] }));
    expect(moved.badges.nemotron_local).toEqual({ l: 750, r: 980, t: 670, b: 710, away: false });
    // A card over every place of the badge's: it steps out while the card waits.
    const over: Edges = { l: 420, r: 1210, t: 300, b: 830 };
    const out = placeTags(input({ spark: SPARK, card: over, badges: [badge] }));
    expect(out.badges.nemotron_local.away).toBe(true);
  });

  test("a badge whose model's home is out of sight has no place", () => {
    const badge = { id: 'nemotron_local', home: 'spark' as const, size: { w: 230, h: 40 } };
    expect(placeTags(input({ badges: [badge] })).badges).toEqual({});
  });

  test('the label keeps off the caption of a beat', () => {
    // The pointer is on the safe while a piece is applying: its label's own place, over it, is
    // on the caption, and so are the places beside it and under it.
    const beat = { w: 460, h: 124 };
    const label = { at: { x: 900, y: 700 }, size: { w: 300, h: 40 } };
    const placed = placeTags(input({ beat, label }));
    expect(placed.beat).toEqual({ l: 584, r: 1044, t: 668, b: 792 });
    // It goes over the caption, the least covered place: on nothing.
    expect(placed.label).toEqual({ l: 750, r: 1050, t: 598, b: 638 });
    expect(overlap(placed.label!, placed.beat!)).toBe(0);
    // With no caption it stands over the safe.
    expect(placeTags(input({ label })).label).toEqual({ l: 750, r: 1050, t: 652, b: 692 });
  });

  test('the tags keep off Reset view, in its corner of the band', () => {
    // The stage's own band, and Reset view 12 px in from its corner with a little air round it.
    const resetView: Edges = { l: 1070, r: 1194, t: 778, b: 822 };
    const badge = { id: 'nemotron_local', home: 'spark' as const, size: { w: 230, h: 40 } };
    // A Spark low in the room: the badge's place under it is on Reset view.
    const spark: Edges = { l: 991, r: 1083, t: 660, b: 746 };
    const free = placeTags(input({ spark, badges: [badge] }, STAGE));
    expect(free.badges.nemotron_local).toEqual({ l: 922, r: 1152, t: 754, b: 794, away: false });
    expect(overlap(free.badges.nemotron_local, resetView)).toBeGreaterThan(0);
    // With Reset view there, the badge goes to the Spark's left.
    const moved = placeTags(input({ spark, resetView, badges: [badge] }, STAGE));
    expect(moved.badges.nemotron_local).toEqual({ l: 751, r: 981, t: 683, b: 723, away: false });
    // A request at the corner: its tag rides at its left rather than over the button.
    const request = { at: { x: 1150, y: 846 }, size: { w: 220, h: 30 } };
    const tagged = placeTags(input({ resetView, requests: [request] }, STAGE));
    expect(overlap(tagged.requests[0], resetView)).toBe(0);
    // And the label of a thing by the corner stands off it.
    const label = { at: { x: 1040, y: 826 }, size: { w: 300, h: 40 } };
    const named = placeTags(input({ resetView, label }, STAGE));
    expect(overlap(named.label!, resetView)).toBe(0);
    // The robot stands low and right in the band, as in a room turned or zoomed: its bubble
    // would open over the button, and opens at its left, its tail as near the head as it goes.
    const bubble = { at: { x: 1100, y: 800 }, size: { w: 300, h: 60 } };
    const onIt = placeTags(input({ bubble }, STAGE));
    expect(onIt.bubble).toMatchObject({ l: 876, r: 1176, t: 740, b: 800 });
    expect(overlap(onIt.bubble!, resetView)).toBeGreaterThan(0);
    const beside = placeTags(input({ resetView, bubble }, STAGE));
    expect(beside.bubble).toEqual({ l: 760, r: 1060, t: 740, b: 800, tail: 128 });
    expect(overlap(beside.bubble!, resetView)).toBe(0);
  });

  test("the pills stand beside their plates, one under another, under the Gateway's sign", () => {
    const placed = placeTags(crowded());
    expect(Object.entries(placed.pills)).toEqual([
      ['inference.example.com:443', { l: 925, r: 1145, t: 417, b: 443 }],
      // 4 px under the first; then the sign is in the way, and the next pills go under it.
      ['api.open-meteo.com:443', { l: 925, r: 1145, t: 499, b: 525 }],
      ['api.tavily.com:443', { l: 925, r: 1145, t: 529, b: 555 }],
    ]);
  });

  test('the bubble stays in the band, its tail as near the head as its corner lets it', () => {
    // A head at the band's left edge: the bubble opens to its right, as ever, and stays inside.
    const left = placeTags(input({ bubble: { at: { x: 420, y: 400 }, size: { w: 300, h: 60 } } }));
    expect(left.bubble).toEqual({ l: 410, r: 710, t: 340, b: 400, tail: -128 });
    // A head high in the room: the bubble keeps 20 px under the band's top.
    const high = placeTags(input({ bubble: { at: { x: 800, y: 140 }, size: { w: 300, h: 60 } } }));
    expect(high.bubble).toMatchObject({ t: 150, b: 210 });
    // The approval card beside the head: the bubble opens on the head's other side.
    const card: Edges = { l: 820, r: 1180, t: 250, b: 650 };
    const beside = placeTags(
      input({ card, bubble: { at: { x: 745, y: 335 }, size: { w: 300, h: 60 } } }),
    );
    expect(beside.bubble!.r).toBeLessThanOrEqual(card.l - 8);
    expect(overlap(beside.bubble!, card)).toBe(0);
  });

  test('a request’s tag rides over it, or on the side that covers least', () => {
    const size = { w: 220, h: 30 };
    const alone = placeTags(input({ requests: [{ at: { x: 935, y: 420 }, size }] }));
    expect(alone.requests).toEqual([{ l: 825, r: 1045, t: 364, b: 394, side: 'up' }]);
    // A second request at the same place: its tag goes under it, off the first one's.
    const two = placeTags(
      input({
        requests: [
          { at: { x: 935, y: 420 }, size },
          { at: { x: 935, y: 420 }, size },
        ],
      }),
    );
    expect(two.requests[1]).toEqual({ l: 825, r: 1045, t: 442, b: 472, side: 'dn' });
    // Nothing is tagged over the band's top.
    const high = placeTags(input({ requests: [{ at: { x: 935, y: 150 }, size }] }));
    expect(high.requests[0].side).toBe('dn');
  });

  test('a request’s tag hides neither its own request nor the door it stands at', () => {
    // The room with a request waiting, as a browser drew it at 1600 × 900: the door's outline,
    // the request at its middle, the robot beside it, and a tag as wide as a host and a stamp
    // are. The band ends 269 px right of the request: a tag at its right is pushed back over it.
    const door: Edges = { l: 899, t: 399, r: 982, b: 581 };
    const robot: Edges = { l: 726, t: 382, r: 812, b: 520 };
    const at = { x: 931, y: 476 };
    const box: Edges = { l: 914, t: 459, r: 948, b: 493 };
    const size = { w: 337, h: 32 };
    // Told of neither, it takes the place at the request's right, which covers nothing it
    // knows of: and stands on the request, across the door.
    const blind = placeTags(input({ robot, requests: [{ at, size }] }, STAGE)).requests[0];
    expect(blind.side).toBe('rt');
    expect(overlap(blind, box)).toBeGreaterThan(0);
    expect(overlap(blind, door)).toBeGreaterThan(2000);
    // Told of both, it stands at the request's left, off the request and off the door.
    const [tag] = placeTags(input({ robot, door, requests: [{ at, size, box }] }, STAGE)).requests;
    expect(tag.side).toBe('lf');
    expect(overlap(tag, box)).toBe(0);
    expect(overlap(tag, door)).toBeLessThan(100);
    // And over the request where nothing is in its way there, as ever.
    const clear = placeTags(
      input({ door, requests: [{ at: { x: 700, y: 300 }, size, box: { l: 683, t: 283, r: 717, b: 317 } }] }, STAGE),
    );
    expect(clear.requests[0].side).toBe('up');
  });

  test('a request’s tag keeps its side unless that side has come to cost much more than the best', () => {
    const size = { w: 220, h: 30 };
    const at = { x: 935, y: 420 };
    const side = (over: Partial<TagInput>, has: 'up' | 'dn' | 'lf' | 'rt' | null = 'dn') =>
      placeTags(input({ requests: [{ at, size, side: has }], ...over }, STAGE)).requests[0].side;
    // With nothing in its way it stands over its request; told the side it has, it keeps it.
    expect(side({}, null)).toBe('up');
    expect(side({})).toBe('dn');
    // Some of it on what the scene draws, or a sliver of it on a tag, is no reason to move:
    // the robot under its whole length, or a tenth of it under the bubble.
    const under: Edges = { l: 825, t: 442, r: 1045, b: 472 };
    expect(side({ robot: under })).toBe('dn');
    const bubble = (w: number) => ({ at: { x: 825 + 64, y: 480 }, size: { w, h: 38 } });
    expect(side({ bubble: bubble(22) })).toBe('dn');
    // Half of it under the bubble is: it gives way to words that have come over it.
    expect(side({ bubble: bubble(110) })).not.toBe('dn');
    // And it gives way sooner to what it must not hide: the door, the card, Reset view, and
    // its own request, a twentieth of it on any, where another side hides none.
    const strip: Edges = { l: 825, t: 442, r: 836, b: 472 };
    expect(side({ robot: strip })).toBe('dn');
    for (const hidden of [{ door: strip }, { card: strip }, { resetView: strip }]) {
      expect(side(hidden), Object.keys(hidden)[0]).not.toBe('dn');
    }
    const own = placeTags(
      input({ requests: [{ at, size, side: 'dn', box: { l: 918, t: 403, r: 952, b: 450 } }] }, STAGE),
    );
    expect(own.requests[0].side).not.toBe('dn');
    // Where every side hides something of those, it stays where it is rather than trade one
    // for another with every frame.
    const all: Edges = { l: 600, t: 300, r: 1200, b: 560 };
    expect(side({ door: all })).toBe('dn');
    expect(side({ door: all }, 'lf')).toBe('lf');
  });

  test('no tag takes the place another request’s tag keeps: two tags do not trade places', () => {
    const size = { w: 220, h: 30 };
    const at = { x: 935, y: 420 };
    // Two requests fly side by side, the first's tag over them and the second's at their left.
    // Words come over the first's: it moves, and not to the left, where the second's stands.
    const over = { at: { x: 825 + 64, y: 394 }, size: { w: 300, h: 34 } };
    const two = (second: 'lf' | null) =>
      placeTags(
        input(
          {
            bubble: over,
            requests: [
              { at, size, side: 'up' },
              { at, size, side: second },
            ],
          },
          STAGE,
        ),
      ).requests.map((tag) => tag.side);
    expect(two('lf')).toEqual(['dn', 'lf']);
    // Told nothing of where the second stands, the first may take any side.
    const blind = placeTags(
      input({ bubble: over, robot: { l: 825, t: 440, r: 1045, b: 475 }, requests: [{ at, size, side: 'up' }] }, STAGE),
    ).requests[0];
    expect(blind.side).toBe('lf');
    const seeing = placeTags(
      input(
        {
          bubble: over,
          robot: { l: 825, t: 440, r: 1045, b: 475 },
          requests: [
            { at, size, side: 'up' },
            { at, size, side: 'lf' },
          ],
        },
        STAGE,
      ),
    ).requests.map((tag) => tag.side);
    expect(seeing[0]).not.toBe('lf');
    expect(seeing[1]).toBe('lf');
  });

  test('on a flight as a browser drew it, two tags change side a few times, not at every turn', () => {
    // The Weather's two requests on their way from the weather station to the door and out,
    // as the scene gave them at 1600 × 900, every third frame: the time in ms, each request's
    // point, whether they have reached the door, the robot's head, and the size of its bubble,
    // which follows the robot as it walks to the station. The tags are as wide as their hosts,
    // and wider once the door has stamped them.
    const door: Edges = { l: 899, t: 399, r: 982, b: 581 };
    const hops = (remembers: boolean) => {
      const sides: ('up' | 'dn' | 'lf' | 'rt' | null)[] = [null, null];
      let changed = 0;
      for (const [, x1, y1, x2, y2, arrived, hx, hy, bw, bh] of FLIGHT) {
        const sizes = arrived === 1 ? [370, 290] : [278, 198];
        const points = [
          { x: x1, y: y1 },
          { x: x2, y: y2 },
        ];
        const placed = placeTags(
          input(
            {
              robot: { l: hx - 43, t: hy, r: hx + 43, b: hy + 138 },
              door,
              bubble: bw === 0 ? null : { at: { x: hx, y: hy }, size: { w: bw, h: bh } },
              requests: points.map((point, i) => ({
                at: point,
                size: { w: sizes[i], h: arrived === 1 ? 33 : 31 },
                box: { l: point.x - 17, t: point.y - 17, r: point.x + 17, b: point.y + 17 },
                side: remembers ? sides[i] : null,
              })),
            },
            STAGE,
          ),
        ).requests;
        placed.forEach((tag, i) => {
          if (sides[i] !== null && sides[i] !== tag.side) changed += 1;
          sides[i] = tag.side;
        });
      }
      return changed;
    };
    // Placed anew each frame, as they were: a dozen changes of side and more in three seconds.
    expect(hops(false)).toBeGreaterThanOrEqual(12);
    // Keeping their sides: a handful, each for something that came over a tag.
    expect(hops(true)).toBeLessThanOrEqual(6);
  });

  test('a waiting request’s tag does not go across the door’s top to be off the approval card: the door ranks over the tag', () => {
    // 1280 × 720, as a browser drew it: the door, the request that waits at it, and the card
    // with its note, which has no place there that is off the tag. The tag wears its stamp
    // alone while its card is out.
    const band = freeBand({ w: 1280, h: 720 }, { left: 368, right: 348, top: 132, bottom: 72 });
    const door: Edges = { l: 712, t: 332, r: 773, b: 466 };
    const at = { x: 735, y: 389 };
    const size = { w: 96, h: 32 };
    const box: Edges = { l: 722, t: 376, r: 748, b: 402 };
    const card: Edges = { l: 352, t: 346, r: 712, b: 648 };
    const one = { at, size, box, waits: true };
    const alone = placeTags(input({ door, requests: [one] }, band)).requests[0];
    expect(alone.side).toBe('lf');
    expect(overlap(alone, door)).toBe(0);
    expect(overlap(alone, card)).toBe(96 * 32);
    // The card comes to stand over it: it steps to its request's right, where it is seen, its
    // end 8 px on the door's edge, and not over the door's top and its lamp.
    const stepped = placeTags(input({ door, card, requests: [{ ...one, side: 'lf' }] }, band));
    expect(stepped.requests[0].side).toBe('rt');
    expect(overlap(stepped.requests[0], card)).toBe(0);
    expect(overlap(stepped.requests[0], door)).toBe(8 * 32);
    // With a second request waiting there too, one tag has the place at the right: the other
    // stands at the left, under the card, rather than go across the door's top.
    const both = placeTags(input({ door, card, requests: [one, one] }, band)).requests;
    expect(both.map((tag) => tag.side)).toEqual(['rt', 'lf']);
    for (const tag of both) expect(overlap(tag, door)).toBeLessThanOrEqual(8 * 32);
    // A request on its way, which waits for nobody, weighs the door as it weighs any tag: it
    // is the flight past the door that its tag is steadied for.
    const flying = { ...one, waits: false };
    const past = placeTags(input({ door, card, requests: [flying, flying] }, band)).requests;
    expect(past.map((tag) => tag.side)).toEqual(['rt', 'up']);
    expect(overlap(past[1], door)).toBeGreaterThan(1800);
  });

  test('a refusal’s words stand over their thing, as a label does, and the tags keep off them', () => {
    const size = { w: 300, h: 60 };
    // Over the desk, 8 px off it, its middle over the desk's.
    const desk = { x: 845, y: 330 };
    const alone = placeTags(input({ refusal: { at: desk, size } }, STAGE));
    expect(alone.refusal).toEqual({ l: 845 - 150, r: 845 + 150, t: 330 - 8 - 60, b: 330 - 8 });
    expect(placeTags(input({}, STAGE)).refusal).toBeNull();
    // The records cabinet stands by the band's left edge: its words stand beside it, inside
    // the band, rather than under the panel.
    const records = placeTags(input({ refusal: { at: { x: 523, y: 479 }, size } }, STAGE));
    expect(records.refusal!.l).toBeGreaterThanOrEqual(STAGE.l);
    expect(records.refusal!.l).toBeLessThan(523 + 60);
    // Off the robot, which shows that it was stopped, and off the door: where a label of what
    // the pointer is on would stand over either.
    const robot: Edges = { l: 726, t: 382, r: 812, b: 520 };
    const door: Edges = { l: 899, t: 399, r: 982, b: 581 };
    const cabinet = { at: { x: 523, y: 479 }, size };
    expect(overlap(placeTags(input({ label: cabinet, robot }, STAGE)).label!, robot)).toBeGreaterThan(0);
    expect(overlap(placeTags(input({ refusal: cabinet, robot }, STAGE)).refusal!, robot)).toBe(0);
    const guard = { at: { x: 911, y: 464 }, size };
    expect(overlap(placeTags(input({ label: guard, robot, door }, STAGE)).label!, door)).toBeGreaterThan(0);
    const stopped = placeTags(input({ refusal: guard, robot, door }, STAGE)).refusal!;
    expect(overlap(stopped, door)).toBe(0);
    expect(overlap(stopped, robot)).toBe(0);
    expect(stopped.l).toBeGreaterThanOrEqual(STAGE.l);
    expect(stopped.r).toBeLessThanOrEqual(STAGE.r);
    // Off the bubble, as a label is: at the desk, behind the robot, where the bubble opens.
    const bubble = { at: { x: 769, y: 382 }, size: { w: 300, h: 60 } };
    const said = placeTags(input({ bubble, refusal: { at: desk, size } }, STAGE));
    expect(overlap(said.refusal!, said.bubble!)).toBe(0);
    // The label of what the pointer is on stands clear of it, and a request's tag and a badge
    // keep off it as off the label.
    const pointed = placeTags(
      input({ refusal: { at: desk, size }, label: { at: desk, size } }, STAGE),
    );
    expect(overlap(pointed.label!, pointed.refusal!)).toBe(0);
    const request = { at: { x: 845, y: 310 }, size: { w: 220, h: 30 } };
    const tagged = placeTags(input({ refusal: { at: desk, size }, requests: [request] }, STAGE));
    expect(overlap(tagged.requests[0], tagged.refusal!)).toBe(0);
    const spark: Edges = { l: 700, t: 180, r: 800, b: 250 };
    const badged = placeTags(
      input(
        {
          spark,
          refusal: { at: { x: 750, y: 318 }, size },
          badges: [{ id: 'nemotron_local', home: 'spark', size: { w: 230, h: 40 } }],
        },
        STAGE,
      ),
    );
    expect(overlap(badged.badges.nemotron_local, badged.refusal!)).toBe(0);
  });

  // A refusal's words in the room as a browser drew it, the fake backend, every piece in: the
  // band, the door's outline, and for each ask the thing's point, the robot under its head,
  // the desk's monitor and the robot's bubble as it stood. The words are 300 × 85.
  const WORDS = { w: 300, h: 85 };
  const ROOMS = {
    '1366×768': {
      band: freeBand({ w: 1366, h: 768 }, { left: 376, right: 348, top: 132, bottom: 72 }),
      door: { l: 766, t: 347, r: 835, b: 499 },
      monitor: { l: 699, t: 289, r: 743, b: 324 },
      // Payroll file: the robot in the room's middle, saying what it reads.
      records: {
        at: { x: 452, y: 414 },
        robot: { l: 622, t: 332, r: 694, b: 447 },
        bubble: { at: { x: 658, y: 332 }, size: { w: 211, h: 53 } },
      },
      // Go root: the robot at the desk, its bubble over the desk.
      desk: {
        at: { x: 721, y: 289 },
        robot: { l: 646, t: 292, r: 718, b: 407 },
        bubble: { at: { x: 682, y: 292 }, size: { w: 330, h: 80 } },
      },
    },
    '1280×720': {
      band: freeBand({ w: 1280, h: 720 }, { left: 368, right: 348, top: 132, bottom: 72 }),
      door: { l: 712, t: 332, r: 773, b: 466 },
      monitor: { l: 654, t: 281, r: 692, b: 312 },
      records: {
        at: { x: 436, y: 391 },
        robot: { l: 586, t: 320, r: 648, b: 421 },
        bubble: { at: { x: 617, y: 320 }, size: { w: 210, h: 53 } },
      },
      desk: {
        at: { x: 673, y: 281 },
        robot: { l: 607, t: 284, r: 669, b: 385 },
        bubble: { at: { x: 638, y: 284 }, size: { w: 330, h: 80 } },
      },
    },
    '1600×900': {
      band: STAGE,
      door: { l: 899, t: 399, r: 982, b: 581 },
      monitor: { l: 817, t: 330, r: 873, b: 374 },
      records: {
        at: { x: 523, y: 479 },
        robot: { l: 724, t: 381, r: 814, b: 526 },
        bubble: { at: { x: 769, y: 381 }, size: { w: 211, h: 53 } },
      },
      // Go root, as its words come: the robot still in the room's middle.
      desk: {
        at: { x: 845, y: 330 },
        robot: { l: 724, t: 420, r: 814, b: 565 },
        bubble: { at: { x: 769, y: 420 }, size: { w: 330, h: 80 } },
      },
    },
  };
  // The words pinned at a thing in one of those rooms, and how far their box is from the
  // thing's point: 0 where the point is under them.
  function pinnedAt(size: keyof typeof ROOMS, thing: 'records' | 'desk', robot?: Edges) {
    const { band, door, monitor } = ROOMS[size];
    const { at, robot: stood, bubble } = ROOMS[size][thing];
    const placed = placeTags(
      input({ door, monitor, robot: robot ?? stood, bubble, refusal: { at, size: WORDS } }, band),
    );
    const box = placed.refusal!;
    const dx = Math.max(box.l - at.x, 0, at.x - box.r);
    const dy = Math.max(box.t - at.y, 0, at.y - box.b);
    return { box, off: Math.round(Math.hypot(dx, dy)), bubble: placed.bubble! };
  }

  test('at 1366 × 768 the records’ words stand at the cabinet from their first frame, not beside the robot', () => {
    const room = ROOMS['1366×768'];
    // Wherever the robot is as it walks, saying what it reads or not, they are at the
    // cabinet: never beside the robot, across the room, as a label of what the pointer is on
    // may be.
    // (Over the cabinet's place, under it, or one line further under it where the robot
    // itself stands at the cabinet: the cabinet's point over the words, or under them.)
    let far = 0;
    let places = 0;
    const { at } = room.records;
    for (let x = 420; x <= 760; x += 20) {
      for (let y = 250; y <= 520; y += 30) {
        const walking = { l: x - 36, t: y, r: x + 36, b: y + 115 };
        const { box, off } = pinnedAt('1366×768', 'records', walking);
        if (box.l > at.x || box.r < at.x || off > 152) far += 1;
        places += 1;
      }
    }
    expect(`${far} of ${places}`).toBe(`0 of ${places}`);
    // With the robot in the room's middle: under the cabinet, moved into the band. The
    // cabinet stands 76 px from the band's edge, and the words' places over and beside it are
    // outside the band or on the robot.
    const { box, off, bubble } = pinnedAt('1366×768', 'records');
    expect(box.l).toBe(room.band.l);
    expect(Math.round(box.t)).toBe(414 + 52);
    expect(off).toBeLessThanOrEqual(52);
    expect(overlap(box, room.records.robot)).toBe(0);
    expect(overlap(box, room.door)).toBe(0);
    expect(overlap(box, bubble)).toBe(0);
    // A place with no air between it and the robot is passed over for one that has it: the
    // robot 5 px off the place beside the cabinet, the words stand under the cabinet.
    const close = { l: 681, t: 332, r: 753, b: 447 };
    const aired = pinnedAt('1366×768', 'records', close).box;
    expect(Math.round(aired.t)).toBe(414 + 52);
  });

  test('at 1366 × 768 and 1280 × 720 the desk’s words stand at the desk, and the records’ at the cabinet', () => {
    // The desk with the robot at it and its bubble over it: the words stand under the desk,
    // at its left, their end under the robot.
    const desk = pinnedAt('1366×768', 'desk');
    expect(desk.off).toBeLessThanOrEqual(75);
    expect(overlap(desk.box, desk.bubble)).toBe(0);
    expect(overlap(desk.box, ROOMS['1366×768'].door)).toBe(0);
    // At 1280 × 720 the records' words stand under the cabinet, clear of the door, whose foot
    // they crossed.
    const small = ROOMS['1280×720'];
    const records = pinnedAt('1280×720', 'records');
    expect(records.box.l).toBe(small.band.l);
    expect(records.off).toBeLessThanOrEqual(52);
    expect(overlap(records.box, records.bubble)).toBe(0);
    expect(overlap(records.box, small.door)).toBe(0);
    expect(overlap(records.box, small.records.robot)).toBe(0);
    // And the desk's under the desk: with the robot at the desk and the door beside it no
    // place there is clear, and the least covered of the desk's own is a line under it.
    const under = pinnedAt('1280×720', 'desk');
    expect(under.box.l).toBeLessThanOrEqual(small.desk.at.x);
    expect(under.box.r).toBeGreaterThanOrEqual(small.desk.at.x);
    expect(under.off).toBeLessThanOrEqual(152);
    expect(overlap(under.box, under.bubble)).toBe(0);
    expect(overlap(under.box, small.desk.robot)).toBe(0);
  });

  // The desk's words between the cabinet and the door. At the two smaller sizes no place at
  // the desk is free of the robot, which stands at the desk, of its bubble and of the door,
  // and the least covered place lay on the top of the records cabinet, the other thing a
  // refusal is pinned at. So the desk's words are narrower there (BoothWords), and where no
  // place is free they stand under the desk on the robot's body, off its head, the cabinet
  // and the door. The robot's head and the cabinet as the words draw them (BoothWords, HEAD
  // and DRAWN.records, as large as the room is drawn), and the words as the browser lays
  // them out at each size.
  const BETWEEN = {
    '1366×768': {
      size: { w: 256, h: 85 },
      head: { l: 646, t: 292, r: 718, b: 343 },
      cabinet: { l: 427, t: 414, r: 477, b: 493 },
    },
    '1280×720': {
      size: { w: 225, h: 107 },
      head: { l: 607, t: 284, r: 669, b: 329 },
      cabinet: { l: 414, t: 391, r: 458, b: 461 },
    },
  };
  function deskWords(size: keyof typeof BETWEEN, over: Partial<TagInput> = {}, stood?: Point) {
    const { band, door, monitor } = ROOMS[size];
    const { at, robot, bubble } = ROOMS[size].desk;
    const { size: words, head, cabinet } = BETWEEN[size];
    const refusal = { at, size: words, stood, onBody: { head, off: [cabinet] } };
    const placed = placeTags(input({ door, monitor, robot, bubble, refusal, ...over }, band));
    return { box: placed.refusal!, bubble: placed.bubble!, at, door, robot, head, cabinet };
  }

  test.each(['1366×768', '1280×720'] as const)(
    'at %s the desk’s words stand under the desk, on the robot’s body: off the cabinet, the robot’s head, the door and the bubble',
    (size) => {
      const { box, bubble, at, door, robot, head, cabinet } = deskWords(size);
      expect(overlap(box, cabinet)).toBe(0);
      expect(overlap(box, head)).toBe(0);
      expect(overlap(box, door)).toBe(0);
      expect(overlap(box, bubble)).toBe(0);
      // With air round each: 10 px at the sides, 8 over and under, as a free place has.
      expect(box.l - cabinet.r >= 10 || box.t - cabinet.b >= 8 || cabinet.t - box.b >= 8).toBe(true);
      expect(door.l - box.r).toBeGreaterThanOrEqual(10);
      expect(box.t - head.b).toBeGreaterThanOrEqual(8);
      // Under the desk: the desk's point over them, a line or two under it, and the robot's
      // body behind them.
      expect(box.l).toBeLessThanOrEqual(at.x);
      expect(box.r).toBeGreaterThanOrEqual(at.x - 40);
      expect(box.t - at.y).toBeLessThan(90);
      expect(overlap(box, robot)).toBeGreaterThan(0);
      expect(box.l).toBeGreaterThanOrEqual(ROOMS[size].band.l);
    },
  );

  test('with a rule’s pill showing by the door the desk’s words stand there still, under the pill’s end: not on the door’s foot', () => {
    // At 1280 × 720, as a browser drew it: the model's call has just passed the door, and its
    // rule's pill shows beside its plate for a moment, across the only room there is between
    // the cabinet and the door.
    const pill = { key: 'host.openshell.internal:8000', at: { x: 660, y: 434 }, size: { w: 244, h: 29 } };
    const { box, door, head, cabinet } = deskWords('1280×720', { pills: [pill] });
    expect(overlap(box, cabinet)).toBe(0);
    expect(overlap(box, head)).toBe(0);
    expect(overlap(box, door)).toBe(0);
    // The pill's box, as placePills stands it: 20 px right of its plate, level with it.
    const shown = { l: 680, t: 419.5, r: 924, b: 448.5 };
    expect(overlap(box, shown)).toBeGreaterThan(0);
    expect(overlap(box, shown)).toBeLessThan(0.15 * 244 * 29);
    // The same place as with no pill: the words do not move as the pill comes and goes.
    const plain = deskWords('1280×720').box;
    expect([box.l, box.t]).toEqual([plain.l, plain.t]);
  });

  test('the desk’s words keep that place as the robot walks off; words with nothing said of the body stand as they did', () => {
    const first = deskWords('1366×768').box;
    const stood = { x: (first.l + first.r) / 2, y: first.b + 8 };
    // The robot walks back to the room's middle, under them, its bubble short: a place at the
    // desk is free now, and they stay where they are, the robot's body behind them still.
    const back = { l: 622, t: 332, r: 694, b: 447 };
    const said = { at: { x: 658, y: 332 }, size: { w: 211, h: 53 } };
    const kept = deskWords('1366×768', { robot: back, bubble: said }, stood).box;
    expect([kept.l, kept.t]).toEqual([first.l, first.t]);
    expect(overlap(kept, back)).toBeGreaterThan(0.25 * 256 * 85);
    // The records' words, and any with no word of the robot's body, take the least covered
    // place as before: nothing is free for them either here.
    const { band, door, monitor } = ROOMS['1366×768'];
    const { at, robot, bubble } = ROOMS['1366×768'].desk;
    const plain = placeTags(
      input({ door, monitor, robot, bubble, refusal: { at, size: WORDS } }, band),
    ).refusal!;
    expect(Math.abs(plain.l - 377)).toBeLessThanOrEqual(1);
    expect(Math.abs(plain.t - 345)).toBeLessThanOrEqual(1);
    expect(overlap(plain, BETWEEN['1366×768'].cabinet)).toBeGreaterThan(0);
  });

  test('at the booth’s 1600 × 900 the words stand where they stood: beside the cabinet and beside the desk', () => {
    const records = pinnedAt('1600×900', 'records');
    expect([Math.round(records.box.l), Math.round(records.box.t)]).toEqual([567, 536]);
    expect(overlap(records.box, ROOMS['1600×900'].records.robot)).toBe(0);
    // The desk's stand over the desk, or beside it where the robot's bubble is in the way, as
    // in the browser (889, 288): at the desk either way.
    const desk = pinnedAt('1600×900', 'desk');
    expect(desk.off).toBeLessThanOrEqual(44);
    expect(overlap(desk.box, desk.bubble)).toBe(0);
    expect(overlap(desk.box, ROOMS['1600×900'].desk.robot)).toBe(0);
  });

  test('a refusal’s words keep the place they have for their four seconds: the robot walking under them does not move them', () => {
    // Go root at 1366 × 768: the words come with the robot at the desk, and stand under the
    // desk at its left. Then the robot walks back to the room's middle, under them.
    const { band, door, monitor } = ROOMS['1366×768'];
    const { at, robot, bubble } = ROOMS['1366×768'].desk;
    const room = { door, monitor };
    const words = (over: Partial<TagInput>, stood?: Point | null) =>
      placeTags(
        input({ ...room, robot, bubble, refusal: { at, size: WORDS, stood }, ...over }, band),
      ).refusal!;
    const first = words({});
    const stood = { x: (first.l + first.r) / 2, y: first.b + 8 };
    const back = { l: 622, t: 332, r: 694, b: 447 };
    const said = { at: { x: 658, y: 332 }, size: { w: 211, h: 53 } };
    expect(overlap(first, back)).toBeGreaterThan(0);
    // Placed anew they would go elsewhere, off the robot.
    const anew = words({ robot: back, bubble: said });
    expect([anew.l, anew.t]).not.toEqual([first.l, first.t]);
    // They stay.
    const kept = words({ robot: back, bubble: said }, stood);
    expect([kept.l, kept.t]).toEqual([first.l, first.t]);
    // They give way to the robot's bubble, which nothing stands on, however little of it
    // comes over them: here a corner of it, less than the robot's worth, ...
    const over = { at: { x: 700, y: 370 }, size: { w: 211, h: 53 } };
    const away = { l: 880, t: 520, r: 952, b: 635 };
    const spoken = placeTags(
      input({ ...room, robot: away, bubble: over, refusal: { at, size: WORDS, stood } }, band),
    );
    expect(overlap(first, spoken.bubble!)).toBeGreaterThan(0);
    expect(overlap(first, spoken.bubble!)).toBeLessThan(0.25 * 300 * 85);
    expect(overlap(spoken.refusal!, spoken.bubble!)).toBe(0);
    expect([spoken.refusal!.l, spoken.refusal!.t]).not.toEqual([first.l, first.t]);
    // ... and to the approval card, which costs them as a tag does: more than a robot's worth.
    const card: Edges = { l: 360, t: 394, r: 720, b: 696 };
    const carded = words({ robot: back, bubble: said, card }, stood);
    expect(overlap(carded, card)).toBeLessThan(overlap(first, card));
  });

  test('the label of what the pointer is on stands as it did: its own places, as they are, and over the robot if need be', () => {
    // The desk at 1366 × 768, the robot at it and its bubble over it. The pointer is on the
    // desk: its label stands under it, its middle under the desk's, on the robot and the door,
    // which the pointed thing's label may cover. A refusal's words there keep off both.
    const { band, door, monitor } = ROOMS['1366×768'];
    const { at, robot, bubble } = ROOMS['1366×768'].desk;
    const room = { door, monitor, robot, bubble };
    const pointed = placeTags(input({ ...room, label: { at, size: WORDS } }, band)).label!;
    expect([pointed.l, pointed.t]).toEqual([721 - 150, 289 + 52]);
    expect(overlap(pointed, robot)).toBeGreaterThan(0);
    const pinned = placeTags(input({ ...room, refusal: { at, size: WORDS } }, band)).refusal!;
    expect(pinned.l).toBeLessThan(pointed.l);
    expect(overlap(pinned, door)).toBe(0);
  });

  test('the host tag rides over its place, or beside it', () => {
    const size = { w: 190, h: 32 };
    const over = placeTags(input({ host: { at: { x: 960, y: 380 }, size } }));
    expect(over.host).toEqual({ l: 865, r: 1055, t: 340, b: 372 });
    // The bubble is over that place, and over the ones beside it: the tag goes under.
    const bubble = { at: { x: 900, y: 380 }, size: { w: 330, h: 110 } };
    const beside = placeTags(input({ bubble, host: { at: { x: 960, y: 380 }, size } }));
    expect(overlap(beside.host!, beside.bubble!)).toBe(0);
  });

  test('the host tag takes the place that covers least, whatever it covers', () => {
    // Over its point it would cover a corner of the bubble; beside and under it, more of the
    // cloud. The other branch counts both alike: it stays over its point.
    const size = { w: 190, h: 32 };
    const bubble = { at: { x: 569, y: 470 }, size: { w: 300, h: 60 } };
    const cloud: Edges = { l: 500, r: 1100, t: 498, b: 560 };
    const placed = placeTags(input({ bubble, cloud, host: { at: { x: 800, y: 500 }, size } }));
    expect(placed.bubble).toMatchObject({ l: 505, r: 805, t: 410, b: 470 });
    expect(placed.host).toEqual({ l: 705, r: 895, t: 460, b: 492 });
    expect(overlap(placed.host!, placed.bubble!)).toBe(1000);
    // Under the cloud's weight, 1520 px² under its point, it would not have.
    expect(overlap({ l: 705, r: 895, t: 552, b: 584 }, cloud)).toBe(1520);
  });

  test('nothing is placed for Switchyard: its switch wears no tag', () => {
    // The switch shows that it works, and the model's own badge says which model it picked.
    expect(Object.keys(placeTags(crowded())).sort()).toEqual([
      'badges',
      'beat',
      'bubble',
      'host',
      'label',
      'pills',
      'refusal',
      'requests',
    ]);
  });

  test('the caption of a beat stands under the room, left of the Spark', () => {
    const size = { w: 460, h: 124 };
    // Between the band's left edge and the Spark, 14 px off it.
    const beside = placeTags(input({ spark: SPARK, beat: size }));
    expect(beside.beat).toEqual({ l: 463, r: 923, t: 668, b: 792 });
    // With no Spark in sight: in the band's middle.
    const middle = placeTags(input({ beat: size }));
    expect(middle.beat).toEqual({ l: 584, r: 1044, t: 668, b: 792 });
  });

  test('a caption taller than the band has under its place stands higher: its foot 10 px over the band’s', () => {
    // The stage at 1600 x 900, with the safe: the caption left of it, as narrow as that is.
    const band = STAGE;
    const safe = { l: 841, r: 927, t: 666, b: 776 };
    const placed = (h: number) => placeTags(input({ band, safe, beat: { w: 460, h } })).beat;
    // As tall as a caption with one bar is, it stands where every caption does.
    expect(placed(148)).toEqual({ l: 442, r: 827, t: 656, b: 804 });
    // The tallest that does: its foot 10 px over the band's.
    expect(placed(162)).toEqual({ l: 442, r: 827, t: 656, b: 818 });
    // With two bars under two lines it is taller than that, and stands as much higher.
    expect(placed(206)).toEqual({ l: 442, r: 827, t: 612, b: 818 });
    expect(overlap(placed(206)!, safe)).toBe(0);
    // And so wherever it stands: at its full width, in the band's middle.
    expect(placeTags(input({ band, beat: { w: 460, h: 206 } })).beat).toEqual({
      l: 586,
      r: 1046,
      t: 612,
      b: 818,
    });
  });

  test('a caption marked for the middle stands in the middle of the band, across and down, whatever stands there', () => {
    // The stage at 1600 x 900, whose band's middle is at 816, 480; and the robot, the safe
    // and the Spark as the room draws them there.
    const band = STAGE;
    const robot = { l: 735, r: 821, t: 360, b: 498 };
    const safe = { l: 841, r: 927, t: 666, b: 776 };
    const spark = { l: 986, r: 1078, t: 647, b: 733 };
    const beat = { w: 520, h: 200, middle: true };
    const middle = { l: 556, r: 1076, t: 380, b: 580 };
    expect(placeTags(input({ band, beat })).beat).toEqual(middle);
    // Over the robot, and no further left for the safe or the Spark under it.
    expect(placeTags(input({ band, robot, safe, spark, beat })).beat).toEqual(middle);
    expect(overlap(middle, robot)).toBeGreaterThan(0);
    // A height that leaves it half a px down: on a whole px.
    expect(placeTags(input({ band, safe, beat: { ...beat, h: 175 } })).beat).toEqual({
      l: 556,
      r: 1076,
      t: 393,
      b: 568,
    });
    // In a narrow band, as narrow as it is given: in that band's middle.
    const narrow = { ...band, l: 796 };
    expect(placeTags(input({ band: narrow, safe, beat: { ...beat, w: 384 } })).beat).toEqual({
      l: 806,
      r: 1190,
      t: 380,
      b: 580,
    });
    // The same caption not marked so stands under the room, left of the safe.
    expect(placeTags(input({ band, safe, beat: { w: 460, h: 124 } })).beat).toEqual({
      l: 442,
      r: 827,
      t: 656,
      b: 780,
    });
  });

  test('the room’s other words keep off a caption in the middle: the label of what is pointed at, and the models’ badges', () => {
    const band = STAGE;
    const safe = { l: 841, r: 927, t: 666, b: 776 };
    const spark = { l: 986, r: 1078, t: 647, b: 733 };
    const cloud = { l: 1049, r: 1151, t: 330, b: 387 };
    // As tall as the caption of two keys is laid out.
    const beat = { w: 520, h: 212, middle: true };
    const inBand = (box: Edges) =>
      box.l >= band.l && box.r <= band.r && box.t >= band.t && box.b <= band.b;
    // The pointer on the safe, whose name stands over it: under the caption's foot, off it.
    const named = { at: { x: 884, y: 666 }, size: { w: 274, h: 62 } };
    const overSafe = placeTags(input({ band, safe, spark, beat, label: named }));
    expect(overSafe.beat).toEqual({ l: 556, r: 1076, t: 374, b: 586 });
    expect(overlap(overSafe.label!, overSafe.beat!)).toBe(0);
    expect(inBand(overSafe.label!)).toBe(true);
    // The pointer on a tool that stands under the caption: every place of its label's own
    // is on the caption, and the label goes to the least covered, off it.
    const under = { at: { x: 770, y: 480 }, size: { w: 300, h: 40 } };
    const moved = placeTags(input({ band, safe, spark, beat, label: under }));
    expect(overlap(moved.label!, moved.beat!)).toBe(0);
    expect(inBand(moved.label!)).toBe(true);
    // With no caption that label stands over its tool, where the caption would be.
    const free = placeTags(input({ band, safe, spark, label: under })).label!;
    expect(overlap(free, moved.beat!)).toBeGreaterThan(0);
    // The models' badges, under the Spark and over the cloud, stand as they do with no
    // caption up: off it.
    const badges = [
      { id: 'nemotron_local', home: 'spark' as const, size: { w: 188, h: 51 } },
      { id: 'open_a', home: 'cloud' as const, size: { w: 188, h: 51 } },
    ];
    const worn = placeTags(input({ band, safe, spark, cloud, beat, badges }));
    expect(worn.badges).toEqual(placeTags(input({ band, safe, spark, cloud, badges })).badges);
    for (const badge of Object.values(worn.badges)) {
      expect(badge.away).toBe(false);
      expect(overlap(badge, worn.beat!)).toBe(0);
    }
    // A badge whose first place the caption is on takes its next, off the caption: a cloud
    // that stands by the caption's foot, its badge under it and not over it.
    const [badge] = badges.slice(1);
    const by = { l: 1049, r: 1151, t: 590, b: 647 };
    const stepped = placeTags(input({ band, cloud: by, beat, badges: [badge] }));
    expect(stepped.badges.open_a).toEqual({ l: 1006, r: 1194, t: 653, b: 704, away: false });
    expect(placeTags(input({ band, cloud: by, badges: [badge] })).badges.open_a.t).toBe(531);
    // And one with no place off the caption steps out while the caption is up, as it does
    // for the robot's words: a cloud that stands beside the caption.
    const beside = { l: 1049, r: 1151, t: 420, b: 477 };
    const out = placeTags(input({ band, cloud: beside, beat, badges: [badge] }));
    expect(out.badges.open_a.away).toBe(true);
    // A caption under the room is no such word: a badge on it stays in sight, as it did.
    const below = { l: 800, r: 900, t: 690, b: 740 };
    const plain = placeTags(input({ band, cloud: below, beat: { w: 460, h: 124 }, badges: [badge] }));
    expect(overlap(plain.badges.open_a, plain.beat!)).toBeGreaterThan(0);
    expect(plain.badges.open_a.away).toBe(false);
  });

  test('the caption of a beat keeps off the safe, which its beat brings and a key drops into', () => {
    const size = { w: 460, h: 124 };
    // The stage at 1600 x 900, and the safe and the Spark as the room draws them there.
    const band = STAGE;
    const safe = { l: 841, r: 927, t: 666, b: 776 };
    const spark = { l: 986, r: 1078, t: 647, b: 733 };
    // Before the safe: between the band's edge and the Spark, as wide as it is.
    const before = placeTags(input({ band, spark, beat: size }));
    expect(before.beat).toEqual({ l: 472, r: 932, t: 656, b: 780 });
    expect(overlap(before.beat!, safe)).toBeGreaterThan(0);
    // With the safe: left of it, 14 px off it and 10 px in from the band's edge, and as narrow
    // as that is.
    for (const over of [
      { band, spark, safe, beat: size },
      { band, safe, beat: size },
    ]) {
      const { beat } = placeTags(input(over));
      expect(beat).toEqual({ l: 442, r: 827, t: 656, b: 780 });
      expect(overlap(beat!, safe)).toBe(0);
      expect(overlap(beat!, spark)).toBe(0);
    }
    // In a band that has its width left of the safe, it is as wide as it is, in the middle of
    // what is left.
    const wide = { ...band, l: 300 };
    expect(placeTags(input({ band: wide, spark, safe, beat: size })).beat).toEqual({
      l: 333.5,
      r: 793.5,
      t: 656,
      b: 780,
    });
    // And where even its least width is not left beside the safe, it stands in the band's
    // middle, as wide as it is, as it does where the Spark leaves it no room.
    const narrow = { ...band, l: 500 };
    const middle = { l: 620, r: 1080, t: 656, b: 780 };
    expect(placeTags(input({ band: narrow, spark, safe, beat: size })).beat).toEqual(middle);
    expect(placeTags(input({ band: narrow, spark, beat: size })).beat).toEqual(middle);
    // The least it is made: 360 px.
    const least = { ...band, l: 457 };
    expect(placeTags(input({ band: least, spark, safe, beat: size })).beat).toEqual({
      l: 467,
      r: 827,
      t: 656,
      b: 780,
    });
    expect(placeTags(input({ band: { ...band, l: 458 }, spark, safe, beat: size })).beat).toEqual({
      l: 599,
      r: 1059,
      t: 656,
      b: 780,
    });
  });
});
