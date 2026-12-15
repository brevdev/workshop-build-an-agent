import { Vector3 } from 'three';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { alone, drawNothing } from '../../test/boothTools';
import type { ToolId } from '../commands';
import { DOOR, FLOOR, FLOOR_EDGE, ROBOT_HOME, TOOL_SLOTS } from './layout';
import { facingYaw, freeSpot, NICE, onRug, originOf, standY, TOOL_IDS } from './slots';
import { buildGovInfo } from './tools/govinfo';

afterEach(() => {
  vi.restoreAllMocks();
});

// So many orders of `items`, drawn by a generator of its own, the same ones every run: each a
// shuffle of the one before.
function orders<T>(items: T[], n: number): T[][] {
  let seed = 20261113;
  const next = () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
  const drawn: T[][] = [];
  let order = [...items];
  for (let i = 0; i < n; i++) {
    order = [...order];
    for (let at = order.length - 1; at > 0; at--) {
      const other = Math.floor(next() * (at + 1));
      [order[at], order[other]] = [order[other], order[at]];
    }
    drawn.push(order);
  }
  return drawn;
}

// How far a point of the floor is from the doorway's rectangle, as mockup 13 keeps it clear: half
// a unit each way along x from 2.47, and 0.88 each way along z from the door's middle.
const fromDoorway = (x: number, z: number) =>
  Math.hypot(Math.max(0, Math.abs(x - 2.47) - 0.5), Math.max(0, Math.abs(z - DOOR.z) - 0.88));

// How far inside the floor's edge a tool that takes r of floor must stand: the glass margin.
const margin = (r: number) => ({ x: FLOOR_EDGE.x - r - 0.02, z: FLOOR_EDGE.z - r - 0.02 });

// The layout's slots, but for one tool's, which is put at `at`, taking r of floor.
const slotsWith = (id: ToolId, at: { x: number; z: number }, r = TOOL_SLOTS[id].r) => ({
  ...TOOL_SLOTS,
  [id]: { ...at, r },
});

describe('where a tool stands', () => {
  test('freeSpot prefers the tool’s slot', () => {
    for (const id of TOOL_IDS) {
      const { x, z } = TOOL_SLOTS[id];
      // Into an empty room, and into one that holds every other tool.
      for (const placed of [[], TOOL_IDS.filter((other) => other !== id)]) {
        const spot = freeSpot(id, placed);
        expect(spot.x, id).toBeCloseTo(x);
        expect(spot.z, id).toBeCloseTo(z);
      }
    }
    // A tool that stands in the room already is asked about its own place.
    expect(freeSpot('weather', ['weather', 'calendar'])).toEqual({ x: -2.42, z: -1.47 });
  });

  test('the tools are twelve, in the order the builder lists them', () => {
    expect(TOOL_IDS).toEqual([
      'weather',
      'govinfo',
      'web_search',
      'wikipedia',
      'open_library',
      'the_met',
      'yahoo_finance',
      'chart',
      'calendar',
      'codelab',
      'easel',
      'email',
    ]);
  });

  test('all twelve tools stand on their own slots, whichever order they come in', () => {
    // A tool stands on its own slot unless the furniture, the robot's spots, the doorway, the
    // glass or a tool that came before it is in the way. Nothing of the room is in the way of
    // any slot: each tool stands on its own, alone in the room.
    for (const id of TOOL_IDS) {
      const spot = freeSpot(id, []);
      // On its slot, to a rounding: the easel's is a hair into the glass margin, and is
      // brought back to its edge.
      const off = Math.hypot(spot.x - TOOL_SLOTS[id].x, spot.z - TOOL_SLOTS[id].z);
      expect(off, id).toBeLessThanOrEqual(1e-9);
    }
    // And no tool on its slot is in the way of another's: no two of them share floor, each
    // keeps its own, and a gap, from every other. So whatever came before a tool stands on a
    // slot of its own, clear of this one's, and the order changes nothing.
    for (const a of TOOL_IDS) {
      for (const b of TOOL_IDS) {
        if (a === b) continue;
        const [p, q] = [TOOL_SLOTS[a], TOOL_SLOTS[b]];
        expect(Math.hypot(p.x - q.x, p.z - q.z), `${a} and ${b}`).toBeGreaterThanOrEqual(
          p.r + q.r + 0.04,
        );
      }
    }
    // Twelve tools come in 479 million orders: here are four hundred of them, drawn the same
    // every run, and the builder's own, forward and backward.
    const all = [TOOL_IDS, [...TOOL_IDS].reverse(), ...orders(TOOL_IDS, 400)];
    expect(new Set(all.map((order) => order.join())).size).toBe(402);
    for (const placed of all) {
      for (const id of TOOL_IDS) {
        const spot = freeSpot(id, placed);
        const off = Math.hypot(spot.x - TOOL_SLOTS[id].x, spot.z - TOOL_SLOTS[id].z);
        if (off > 1e-9) {
          expect.fail(`${id} stands off its slot when the tools come as ${placed.join(', ')}`);
        }
      }
    }
    // The five the room had stand where they stood.
    expect(freeSpot('weather', TOOL_IDS)).toEqual({ x: -2.42, z: -1.47 });
    expect(freeSpot('govinfo', TOOL_IDS)).toEqual({ x: 2.6, z: -1.2 });
    expect(freeSpot('web_search', TOOL_IDS)).toEqual({ x: 1.6, z: 1.5 });
    expect(freeSpot('calendar', TOOL_IDS)).toEqual({ x: -2.6, z: -0.5 });
    expect(freeSpot('easel', TOOL_IDS).x).toBeCloseTo(2.55);
    expect(freeSpot('easel', TOOL_IDS).z).toBeCloseTo(1.55);
  });

  test('freeSpot avoids the doorway', () => {
    // No slot of the layout is in it.
    for (const id of TOOL_IDS) {
      const spot = freeSpot(id, TOOL_IDS);
      expect(fromDoorway(spot.x, spot.z), id).toBeGreaterThanOrEqual(TOOL_SLOTS[id].r);
    }
    // A tool whose own slot were in the doorway stands at the first free spot of NICE instead.
    const inDoorway = slotsWith('easel', { x: 2.4, z: DOOR.z });
    expect(fromDoorway(2.4, DOOR.z)).toBe(0);
    expect(freeSpot('easel', [], inDoorway)).toEqual({ x: NICE[0][0], z: NICE[0][1] });
    // With the weather station on that one, the next that is clear of Switchyard.
    const next = freeSpot('easel', ['weather'], inDoorway);
    expect(next.x).toBeCloseTo(1);
    expect(next.z).toBeCloseTo(1.53);
    // One too wide for any spot of NICE takes the nearest free point of the grid, and that one is
    // out of the doorway too.
    const wide = freeSpot('easel', [], slotsWith('easel', { x: 2.4, z: DOOR.z }, 0.62));
    expect(wide.x).toBeCloseTo(0.8);
    expect(wide.z).toBeCloseTo(-0.4);
    expect(fromDoorway(wide.x, wide.z)).toBeGreaterThanOrEqual(0.62);
  });

  test('a tool whose slot another stands on takes the first free spot of NICE', () => {
    const shared = slotsWith('calendar', TOOL_SLOTS.weather);
    expect(freeSpot('calendar', [], shared)).toEqual({ x: -2.42, z: -1.47 });
    expect(freeSpot('calendar', ['weather'], shared)).toEqual({ x: NICE[1][0], z: NICE[1][1] });
    // The tools already in keep the places they took, in the order they came.
    expect(freeSpot('weather', ['calendar'], shared)).toEqual({ x: NICE[1][0], z: NICE[1][1] });
  });

  test('no tool stands within the glass margin', () => {
    for (const id of TOOL_IDS) {
      const { r } = TOOL_SLOTS[id];
      const spot = freeSpot(id, TOOL_IDS);
      expect(Math.abs(spot.x), id).toBeLessThanOrEqual(margin(r).x + 1e-9);
      expect(Math.abs(spot.z), id).toBeLessThanOrEqual(margin(r).z + 1e-9);
    }
    // A slot a hair into the margin is brought back to its edge; one well into it is given up.
    const hair = freeSpot('email', [], slotsWith('email', { x: 2.75, z: -1.2 }));
    expect(hair.x).toBeCloseTo(margin(0.27).x);
    expect(hair.z).toBeCloseTo(-1.2);
    const well = freeSpot('email', [], slotsWith('email', { x: 2.92, z: -1.2 }));
    expect(well).toEqual({ x: NICE[0][0], z: NICE[0][1] });
  });

  test('a tool faces the camera, turned a little toward the room', () => {
    // Mockup 13's facingYaw, at each slot.
    const yaws: Record<ToolId, number> = {
      weather: 0.8795,
      govinfo: 0.3956,
      web_search: 0.7858,
      wikipedia: 0.8247,
      open_library: 1.1518,
      the_met: 0.479,
      yahoo_finance: 0.7969,
      chart: 0.4493,
      calendar: 1.0326,
      codelab: 0.9326,
      easel: 0.7482,
      email: 1.1796,
    };
    for (const id of TOOL_IDS) {
      expect(facingYaw(TOOL_SLOTS[id].x, TOOL_SLOTS[id].z), id).toBeCloseTo(yaws[id], 4);
    }
  });

  test('a tool on the robot’s rug stands on its felt', () => {
    expect(onRug(ROBOT_HOME.x, ROBOT_HOME.z)).toBe(true);
    expect(onRug(ROBOT_HOME.x + 1.04, ROBOT_HOME.z)).toBe(true);
    expect(onRug(ROBOT_HOME.x + 1.06, ROBOT_HOME.z)).toBe(false);
    // The rug is squeezed front to back.
    expect(onRug(ROBOT_HOME.x, ROBOT_HOME.z + 0.83)).toBe(true);
    expect(onRug(ROBOT_HOME.x, ROBOT_HOME.z + 0.85)).toBe(false);
    expect(standY(ROBOT_HOME.x, ROBOT_HOME.z)).toBeCloseTo(FLOOR + 0.025);
    expect(standY(TOOL_SLOTS.weather.x, TOOL_SLOTS.weather.z)).toBe(FLOOR);
  });
});

describe('where a tool’s request leaves from', () => {
  // The point given back in the tool's own frame: from where the tool stands, turned back from
  // the way it faces, and down to its foot.
  const inItsFrame = (
    point: { x: number; y: number; z: number },
    at: { x: number; z: number },
  ): { x: number; y: number; z: number } => {
    const yaw = facingYaw(at.x, at.z);
    const [dx, dz] = [point.x - at.x, point.z - at.z];
    return {
      x: dx * Math.cos(yaw) - dz * Math.sin(yaw),
      y: point.y - standY(at.x, at.z),
      z: dx * Math.sin(yaw) + dz * Math.cos(yaw),
    };
  };

  test('it is a point of the tool, over where the tool stands and turned as it faces', () => {
    // The mailbox's mouth: 0.82 up it, 0.05 before its middle.
    const mouth = originOf('email', ['email'])!;
    const { x, z } = TOOL_SLOTS.email;
    const yaw = facingYaw(x, z);
    expect(mouth.x).toBeCloseTo(x + 0.05 * Math.sin(yaw));
    expect(mouth.y).toBeCloseTo(FLOOR + 0.82);
    expect(mouth.z).toBeCloseTo(z + 0.05 * Math.cos(yaw));
    // The weather station's cups: to its left, at the top of their mast.
    const cups = inItsFrame(originOf('weather', TOOL_IDS)!, TOOL_SLOTS.weather);
    expect(cups.x).toBeCloseTo(-0.11);
    expect(cups.y).toBeCloseTo(1.385);
    expect(cups.z).toBeCloseTo(-0.02);
  });

  test("GovInfo's request leaves from its book", () => {
    // The middle of the open book, over the gutter between its pages: over the lectern's
    // middle, most of the way up it, a little to its front, as the desk is tipped.
    const at = TOOL_SLOTS.govinfo;
    const book = inItsFrame(originOf('govinfo', TOOL_IDS)!, at);
    expect(book.x).toBeCloseTo(0);
    expect(book.y).toBeCloseTo(0.8844, 3);
    expect(book.z).toBeCloseTo(0.0221, 3);
    // Held to the real object: the lectern as the tools part builds it, its book's own middle,
    // 0.03 over the cover, within a millimetre.
    drawNothing();
    const { tool, frame } = alone(buildGovInfo);
    frame.updateMatrixWorld(true);
    const real = tool.book.localToWorld(new Vector3(0, 0.03, 0));
    expect(Math.hypot(book.x - real.x, book.y - real.y, book.z - real.z)).toBeLessThan(0.001);
    // Alone in the room or with every tool in, it is the same point of it.
    expect(originOf('govinfo', ['govinfo'])).toEqual(originOf('govinfo', TOOL_IDS));
    expect(originOf('govinfo', ['weather'])).toBeNull();
  });

  test('the Code lab and Chart have none, and neither has a tool that is not in the room', () => {
    expect(originOf('codelab', TOOL_IDS)).toBeNull();
    expect(originOf('codelab', ['codelab'])).toBeNull();
    // Chart draws inside and calls nothing: no request leaves from it.
    expect(originOf('chart', TOOL_IDS)).toBeNull();
    expect(originOf('chart', ['chart'])).toBeNull();
    expect(originOf('weather', [])).toBeNull();
    expect(originOf('weather', ['calendar', 'easel'])).toBeNull();
    for (const id of TOOL_IDS) {
      expect(originOf(id, TOOL_IDS) === null, id).toBe(id === 'codelab' || id === 'chart');
    }
  });

  test('it follows a tool that stands off its own slot', () => {
    // The calendar's slot is the weather station's here: alone it stands on it, and with the
    // weather station in before it, on the first free spot of NICE.
    const shared = slotsWith('calendar', TOOL_SLOTS.weather);
    const alone = originOf('calendar', ['calendar'], shared)!;
    const moved = originOf('calendar', ['weather', 'calendar'], shared)!;
    expect(Math.hypot(moved.x - alone.x, moved.z - alone.z)).toBeGreaterThan(2);
    // In both places it is the same point of the calendar, its top, as it faces there.
    const top = inItsFrame(alone, TOOL_SLOTS.weather);
    const topMoved = inItsFrame(moved, { x: NICE[1][0], z: NICE[1][1] });
    expect(top.x).toBeCloseTo(0);
    expect(top.y).toBeGreaterThan(1);
    expect(topMoved.x).toBeCloseTo(top.x);
    expect(topMoved.y).toBeCloseTo(top.y);
    expect(topMoved.z).toBeCloseTo(top.z);
    // The order the tools came in is what places them: the calendar first keeps the slot.
    expect(originOf('calendar', ['calendar', 'weather'], shared)).toEqual(alone);
  });

  test('an id that is no tool is passed over, wherever it comes', () => {
    const unknown = 'telescope' as ToolId;
    // Among the tools in the room it takes no floor, and stands for nothing.
    expect(freeSpot('weather', [unknown, 'calendar'])).toEqual(freeSpot('weather', ['calendar']));
    expect(freeSpot('calendar', ['weather', unknown, 'calendar'])).toEqual(
      freeSpot('calendar', ['weather', 'calendar']),
    );
    const shared = slotsWith('calendar', TOOL_SLOTS.weather);
    expect(freeSpot('calendar', [unknown, 'weather'], shared)).toEqual(
      freeSpot('calendar', ['weather'], shared),
    );
    expect(originOf('email', [unknown, 'email', unknown])).toEqual(originOf('email', ['email']));
    expect(originOf('codelab', [unknown, 'codelab'])).toBeNull();
    // Asked for itself, it has no point a request leaves from, in the room or not.
    expect(originOf(unknown, ['weather', unknown])).toBeNull();
    expect(originOf(unknown, [])).toBeNull();
  });

  test('a tool on the robot’s rug is the felt’s height up', () => {
    const onTheRug = slotsWith('email', { x: ROBOT_HOME.x, z: ROBOT_HOME.z - 0.8 });
    expect(freeSpot('email', [], onTheRug)).toEqual({ x: ROBOT_HOME.x, z: ROBOT_HOME.z - 0.8 });
    expect(originOf('email', ['email'], onTheRug)!.y).toBeCloseTo(FLOOR + 0.025 + 0.82);
  });
});
