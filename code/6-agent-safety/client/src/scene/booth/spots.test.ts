import { describe, expect, test, vi } from 'vitest';
import { TEN_TOOLS } from '../../test/boothRoom';
import type { BoothSpot, ToolId } from '../commands';
import { CASE, GUARD_HOME, ROBOT_HOME, TOOL_SLOTS } from './layout';
import { freeSpot } from './slots';
import { away, type Floor, inTheWay, routeFor, type Stand, standFor } from './spots';

// Where a tool stands, as the tools part has it, but for a test that says otherwise.
vi.mock('./slots', async (original) => {
  const real = await original<typeof import('./slots')>();
  return { ...real, freeSpot: vi.fn(real.freeSpot) };
});

describe('where the robot stands', () => {
  // The room with the ten tools in that its floor holds at once.
  const free: Floor = { notesInside: true, switchyard: true, tools: TEN_TOOLS };

  test('at the mockup’s spots for the desk, the notes, the door and home', () => {
    expect(standFor('desk', free)).toEqual({ x: -0.39, z: -0.6, face: Math.PI });
    expect(standFor('notes', free)).toEqual({ x: -1.55, z: 0.42, face: -Math.PI / 2 - 0.1 });
    expect(standFor('door', free)).toEqual({ x: 1.75, z: 0.4, face: Math.PI / 2 });
    expect(standFor('home', free)).toEqual({
      x: ROBOT_HOME.x,
      z: ROBOT_HOME.z,
      face: ROBOT_HOME.yaw,
    });
  });

  test('nowhere for a cabinet outside the glass: it looks at it from where it is', () => {
    expect(standFor('records', free)).toBeNull();
    expect(standFor('notes', { ...free, notesInside: false })).toBeNull();
  });

  test('by each tool, on its open side, facing it, clear of everything in the room', () => {
    for (const id of TEN_TOOLS) {
      const stand = standFor(id, free);
      const slot = TOOL_SLOTS[id];
      expect(stand, id).not.toBeNull();
      const { x, z, face } = stand!;
      // Just clear of the tool: its own room, the robot's, and a little more.
      const apart = Math.hypot(x - slot.x, z - slot.z);
      expect(apart, id).toBeGreaterThanOrEqual(slot.r + 0.45 + 0.06 - 1e-9);
      expect(apart, id).toBeLessThanOrEqual(slot.r + 0.45 + 0.2 + 1e-9);
      // Facing the tool.
      expect(Math.sin(face), id).toBeCloseTo((slot.x - x) / apart);
      expect(Math.cos(face), id).toBeCloseTo((slot.z - z) / apart);
      // Inside the glass, with the robot's own room to the walls.
      expect(Math.abs(x), id).toBeLessThanOrEqual(CASE.w / 2 - 0.05 - 0.42);
      expect(Math.abs(z), id).toBeLessThanOrEqual(CASE.d / 2 - 0.05 - 0.42);
      // Clear of the other tools.
      for (const other of TEN_TOOLS) {
        if (other === id) continue;
        const o = TOOL_SLOTS[other];
        expect(Math.hypot(x - o.x, z - o.z), `${id} by ${other}`).toBeGreaterThanOrEqual(
          o.r + 0.45,
        );
      }
      // And of the furniture: the desk, the bookshelf, the notes cabinet and Switchyard.
      const furniture = inTheWay({ ...free, tools: [] });
      expect(furniture).toHaveLength(4);
      for (const thing of furniture) {
        expect(away(thing, x, z), id).toBeGreaterThanOrEqual(0.45 - 1e-9);
      }
      // The guard is none of its concern: its post is outside the glass, more than the
      // robot's own room away from anywhere the robot stands.
      expect(GUARD_HOME.x - x, id).toBeGreaterThan(0.45 + 0.22);
    }
  });

  test('the Mailbox, in its corner, has a place for the robot until the library cart stands beside it', () => {
    // A kiosk that asks for the Mailbox has eleven tools. Its corner, between the notes
    // cabinet and the library cart, leaves the robot no place by it once the cart is in: the
    // robot then looks at it from where it is, as at a cabinet outside the glass.
    const without = TEN_TOOLS.filter((id) => id !== 'open_library');
    expect(standFor('email', { ...free, tools: [...without, 'email'] })).not.toBeNull();
    expect(standFor('email', { ...free, tools: [...TEN_TOOLS, 'email'] })).toBeNull();
    // Every other tool keeps its place with the Mailbox in.
    for (const id of TEN_TOOLS) {
      expect(standFor(id, { ...free, tools: [...TEN_TOOLS, 'email'] }), id).not.toBeNull();
    }
  });

  test('the first place round a tool is the one toward the open floor', () => {
    // The plinth's is free: straight toward the middle of the room.
    const slot = TOOL_SLOTS.the_met;
    const stand = standFor('the_met', free)!;
    const toward = Math.atan2(0.2 - slot.x, 0.35 - slot.z);
    expect(Math.atan2(stand.x - slot.x, stand.z - slot.z)).toBeCloseTo(toward);
    // The weather station's is too, alone in the room; with the ticker board beside it, which
    // stands in that place, the robot stands a turn further round it.
    const alone = standFor('weather', { ...free, tools: ['weather'] })!;
    const weather = TOOL_SLOTS.weather;
    const open = Math.atan2(0.2 - weather.x, 0.35 - weather.z);
    expect(Math.atan2(alone.x - weather.x, alone.z - weather.z)).toBeCloseTo(open);
    const beside = standFor('weather', free)!;
    expect(Math.atan2(beside.x - weather.x, beside.z - weather.z)).toBeCloseTo(open - 0.35);
  });
});

describe('the robot’s way between two spots', () => {
  // The robot's body, round its middle; and the room with everything standing in it.
  const BODY = 0.35;
  const EVERYTHING: Floor = { notesInside: true, switchyard: true, tools: TEN_TOOLS };
  const SPOTS: BoothSpot[] = ['desk', 'notes', 'door', 'home', ...TEN_TOOLS];
  const stand = (spot: BoothSpot, room: Floor): Stand => standFor(spot, room)!;

  // How near the body's middle comes to anything in its way, walking the legs from `from`.
  function nearest(from: Stand, legs: { x: number; z: number }[], room: Floor): number {
    let least = Infinity;
    let at = { x: from.x, z: from.z };
    for (const to of legs) {
      const steps = Math.ceil(Math.hypot(to.x - at.x, to.z - at.z) / 0.01);
      for (let i = 0; i <= steps; i++) {
        const [x, z] = [at.x + ((to.x - at.x) * i) / steps, at.z + ((to.z - at.z) * i) / steps];
        for (const thing of inTheWay(room)) least = Math.min(least, away(thing, x, z));
      }
      at = to;
    }
    return least;
  }

  test('in its way are the furniture, the tools that are in and Switchyard, and not the guard', () => {
    // The desk, the bookshelf, the notes cabinet inside and Switchyard; ten tools.
    expect(TEN_TOOLS).toHaveLength(10);
    expect(inTheWay(EVERYTHING)).toHaveLength(4 + 10);
    // Before the build: the desk and the bookshelf alone.
    const bare: Floor = { notesInside: false, switchyard: false, tools: [] };
    expect(inTheWay(bare)).toHaveLength(2);
    expect(inTheWay({ ...EVERYTHING, switchyard: false })).toHaveLength(13);
    expect(inTheWay({ ...EVERYTHING, tools: ['weather'] })).toHaveLength(4 + 1);
    // The guard's post is outside the glass, on the pedestal's ledge: nothing in the robot's
    // way stands there.
    expect(GUARD_HOME.x).toBeGreaterThan(CASE.w / 2);
    for (const thing of inTheWay(EVERYTHING)) {
      expect(away(thing, GUARD_HOME.x, GUARD_HOME.z)).toBeGreaterThan(0.22);
    }
    // The desk's footprint, as the mockup's plan has it: 0.82 by 0.37 each way from its middle.
    expect(away(inTheWay(EVERYTHING)[0], -0.35, -1.45)).toBe(0);
    expect(away(inTheWay(EVERYTHING)[0], -0.35 + 0.82 + 0.3, -1.45)).toBeCloseTo(0.3);
    expect(away(inTheWay(EVERYTHING)[0], -0.35, -1.45 + 0.37 + 0.5)).toBeCloseTo(0.5);
  });

  test('every pair of spots keeps the body clear of every footprint along its whole way', () => {
    for (const a of SPOTS) {
      for (const b of SPOTS) {
        if (a === b) continue;
        const [from, to] = [stand(a, EVERYTHING), stand(b, EVERYTHING)];
        const legs = routeFor(from, to, EVERYTHING);
        // One leg, or two through a via-point, ending where it was going.
        expect(legs.length, `${a} to ${b}`).toBeLessThanOrEqual(2);
        expect(legs[legs.length - 1], `${a} to ${b}`).toEqual({ x: to.x, z: to.z });
        const least = nearest(from, legs, EVERYTHING);
        expect(least, `${a} to ${b}`).toBeGreaterThanOrEqual(BODY - 0.002);
      }
    }
  });

  test('with any one, two or three of the ten tools in, the robot has a place by each and a clear way between any two spots', () => {
    // The usual build has two or three tools. Every such build, with the sandbox's things in
    // the room and with none of them, as before the sandbox.
    const builds: ToolId[][] = [];
    TEN_TOOLS.forEach((a, i) => {
      builds.push([a]);
      TEN_TOOLS.slice(i + 1).forEach((b, j) => {
        builds.push([a, b]);
        for (const c of TEN_TOOLS.slice(i + j + 2)) builds.push([a, b, c]);
      });
    });
    expect(builds).toHaveLength(10 + 45 + 120);
    for (const tools of builds) {
      for (const sandbox of [true, false]) {
        const room: Floor = { notesInside: sandbox, switchyard: sandbox, tools };
        const things = inTheWay(room);
        const spots: BoothSpot[] = ['desk', 'door', 'home', ...tools];
        const stands = spots.map((spot) => standFor(spot, room));
        stands.forEach((at, i) => expect(at, `${spots[i]} of ${tools.join(', ')}`).not.toBeNull());
        for (const from of stands) {
          for (const to of stands) {
            if (from === to) continue;
            const legs = routeFor(from!, to!, room);
            expect(legs.length, tools.join(', ')).toBeLessThanOrEqual(2);
            let least = Infinity;
            let at = { x: from!.x, z: from!.z };
            for (const leg of legs) {
              const steps = Math.ceil(Math.hypot(leg.x - at.x, leg.z - at.z) / 0.03);
              for (let i = 0; i <= steps; i++) {
                const x = at.x + ((leg.x - at.x) * i) / steps;
                const z = at.z + ((leg.z - at.z) * i) / steps;
                for (const thing of things) least = Math.min(least, away(thing, x, z));
              }
              at = leg;
            }
            if (least < BODY - 0.002) {
              expect.fail(`a way of ${tools.join(', ')} comes ${least.toFixed(3)} near something`);
            }
          }
        }
      }
    }
  });

  test('a straight way that is clear stays one leg', () => {
    const one = (a: BoothSpot, b: BoothSpot, room = EVERYTHING) =>
      routeFor(stand(a, room), stand(b, room), room);
    for (const [a, b] of [
      ['home', 'desk'],
      ['home', 'door'],
      ['desk', 'door'],
      ['home', 'web_search'],
      ['notes', 'calendar'],
      // Along the door's side, past the door: the guard stands outside the glass.
      ['easel', 'govinfo'],
    ] as [BoothSpot, BoothSpot][]) {
      const to = stand(b, EVERYTHING);
      expect(one(a, b), `${a} to ${b}`).toEqual([{ x: to.x, z: to.z }]);
    }
  });

  test('a straight way through something goes round it by a via-point, hardly longer', () => {
    // The pairs whose straight line puts the body into Switchyard, the magnifier, the
    // whiteboard or the globe; and, the last four, into the museum's plinth, which stands
    // free off the desk's corner, and is a little further to go round.
    for (const [a, b, longer] of [
      ['home', 'open_library', 0.25],
      ['open_library', 'web_search', 0.25],
      ['notes', 'web_search', 0.25],
      ['home', 'notes', 0.25],
      ['door', 'open_library', 0.25],
      ['easel', 'web_search', 0.25],
      ['easel', 'wikipedia', 0.25],
      ['notes', 'easel', 0.25],
      ['calendar', 'chart', 0.25],
      ['govinfo', 'the_met', 0.25],
      ['chart', 'open_library', 0.25],
      ['desk', 'govinfo', 0.4],
      ['govinfo', 'weather', 0.4],
      ['chart', 'desk', 0.4],
      ['chart', 'yahoo_finance', 0.4],
    ] as [BoothSpot, BoothSpot, number][]) {
      const [from, to] = [stand(a, EVERYTHING), stand(b, EVERYTHING)];
      expect(nearest(from, [to], EVERYTHING), `${a} to ${b}, straight`).toBeLessThan(BODY);
      const legs = routeFor(from, to, EVERYTHING);
      expect(legs, `${a} to ${b}`).toHaveLength(2);
      const [via] = legs;
      const straight = Math.hypot(to.x - from.x, to.z - from.z);
      const round =
        Math.hypot(via.x - from.x, via.z - from.z) + Math.hypot(to.x - via.x, to.z - via.z);
      expect(round - straight, `${a} to ${b}`).toBeLessThan(longer);
      // And the same way back.
      const back = routeFor(to, from, EVERYTHING);
      expect(back, `${b} to ${a}`).toEqual([via, { x: from.x, z: from.z }]);
    }
  });

  test('only what stands is in the way: Switchyard and a tool when they are in', () => {
    const way = (a: BoothSpot, b: BoothSpot, room: Floor) =>
      routeFor(stand(a, EVERYTHING), stand(b, EVERYTHING), room);
    expect(way('home', 'open_library', EVERYTHING)).toHaveLength(2);
    expect(way('home', 'open_library', { ...EVERYTHING, switchyard: false })).toHaveLength(1);
    // Past the door, inside it: the guard stands outside the glass, and is in no way.
    expect(way('easel', 'govinfo', EVERYTHING)).toHaveLength(1);
    expect(way('web_search', 'easel', EVERYTHING)).toHaveLength(2);
    expect(way('web_search', 'easel', { ...EVERYTHING, tools: ['easel'] })).toHaveLength(1);
  });

  test('with no way round, it walks straight', () => {
    // From inside the desk's footprint to the far side of it: no single turn clears the desk.
    const legs = routeFor({ x: -0.35, z: -1.45 }, { x: -0.35, z: -0.6 }, EVERYTHING);
    expect(legs[legs.length - 1]).toEqual({ x: -0.35, z: -0.6 });
  });
});

describe('a tool that stands off its own slot', () => {
  // The calendar, stood in the middle of the floor, on the straight way from the robot's home to
  // the desk, as the tools part might stand it where its own slot was taken.
  const MOVED = { x: -0.1, z: 0.1 };
  // Every tool but the museum's plinth, which stands off the desk's other corner: with the
  // calendar here too, the two would leave the robot no way from its home to the desk at all.
  const room: Floor = {
    notesInside: true,
    switchyard: true,
    tools: TEN_TOOLS.filter((id) => id !== 'the_met'),
  };

  function moved<T>(run: () => T): T {
    const real = vi.mocked(freeSpot).getMockImplementation()!;
    vi.mocked(freeSpot).mockImplementation((id, placed, slots) =>
      id === 'calendar' ? MOVED : real(id, placed, slots),
    );
    try {
      return run();
    } finally {
      vi.mocked(freeSpot).mockImplementation(real);
    }
  }

  test('is stood by where it really is', () => {
    const stand = moved(() => standFor('calendar', room))!;
    const apart = Math.hypot(stand.x - MOVED.x, stand.z - MOVED.z);
    expect(apart).toBeGreaterThanOrEqual(TOOL_SLOTS.calendar.r + 0.45 + 0.06 - 1e-9);
    expect(apart).toBeLessThanOrEqual(TOOL_SLOTS.calendar.r + 0.45 + 0.2 + 1e-9);
    expect(Math.sin(stand.face)).toBeCloseTo((MOVED.x - stand.x) / apart);
    // Not by its slot in the layout.
    const slot = TOOL_SLOTS.calendar;
    expect(Math.hypot(stand.x - slot.x, stand.z - slot.z)).toBeGreaterThan(1.5);
  });

  test('is in the way where it really is, and no longer on its slot', () => {
    const things = moved(() => inTheWay(room));
    expect(things).toContainEqual({ ...MOVED, r: TOOL_SLOTS.calendar.r });
    expect(things).not.toContainEqual(TOOL_SLOTS.calendar);
  });

  test('is walked round', () => {
    const home = { x: ROBOT_HOME.x, z: ROBOT_HOME.z };
    const desk = standFor('desk', room)!;
    // With the calendar on its slot the way to the desk is straight.
    expect(routeFor(home, desk, room)).toHaveLength(1);
    const legs = moved(() => routeFor(home, desk, room));
    expect(legs).toHaveLength(2);
    const calendar = { ...MOVED, r: TOOL_SLOTS.calendar.r };
    let at = home;
    for (const to of legs) {
      for (let i = 0; i <= 200; i++) {
        const [x, z] = [at.x + ((to.x - at.x) * i) / 200, at.z + ((to.z - at.z) * i) / 200];
        expect(away(calendar, x, z)).toBeGreaterThanOrEqual(0.35 - 0.002);
      }
      at = to;
    }
  });

  test('a tool that is not in takes no floor, and the robot stands by where it would come', () => {
    const none: Floor = { ...room, tools: [] };
    expect(inTheWay(none)).toHaveLength(4);
    const stand = standFor('easel', none)!;
    const slot = TOOL_SLOTS.easel;
    // Nothing else is in its way: straight toward the open floor from its slot.
    const toward = Math.atan2(0.2 - slot.x, 0.35 - slot.z);
    expect(Math.atan2(stand.x - slot.x, stand.z - slot.z)).toBeCloseTo(toward);
  });
});

describe('a room so full that one turn is not enough', () => {
  // The Code lab stood by Switchyard, the Mailbox free in the floor's middle, toward the
  // bookshelf, and the calendar by the back wall behind it, between the desk and the bookshelf:
  // with the lectern in its corner, the way from the Code lab to the lectern has to go round
  // Switchyard's corner and then round the Mailbox, and no one point of the floor sees both
  // ends. No tool stands so on its own slot: the layout's ten leave every way one turn at most.
  const STOOD: Partial<Record<string, { x: number; z: number }>> = {
    codelab: { x: -1.75, z: 1.35 },
    email: { x: 0.9, z: -0.45 },
    calendar: { x: 0.96, z: -1.42 },
  };
  const room: Floor = {
    notesInside: true,
    switchyard: true,
    tools: ['codelab', 'govinfo', 'email', 'calendar'],
  };

  function full<T>(run: () => T): T {
    const real = vi.mocked(freeSpot).getMockImplementation()!;
    vi.mocked(freeSpot).mockImplementation(
      (id, placed, slots) => STOOD[id] ?? real(id, placed, slots),
    );
    try {
      return run();
    } finally {
      vi.mocked(freeSpot).mockImplementation(real);
    }
  }

  // How near the body's middle comes to anything in its way, walking the legs from `from`.
  function nearest(from: { x: number; z: number }, legs: { x: number; z: number }[]): number {
    let least = Infinity;
    let at = from;
    for (const to of legs) {
      const steps = Math.ceil(Math.hypot(to.x - at.x, to.z - at.z) / 0.01);
      for (let i = 0; i <= steps; i++) {
        const [x, z] = [at.x + ((to.x - at.x) * i) / steps, at.z + ((to.z - at.z) * i) / steps];
        for (const thing of inTheWay(room)) least = Math.min(least, away(thing, x, z));
      }
      at = to;
    }
    return least;
  }

  test('the robot walks round both, in three legs, clear of everything all the way', () => {
    full(() => {
      const [from, to] = [standFor('codelab', room)!, standFor('govinfo', room)!];
      // Straight there the body would walk into the Mailbox.
      expect(nearest(from, [to])).toBeLessThan(0.35);
      const legs = routeFor(from, to, room);
      expect(legs).toHaveLength(3);
      expect(legs[2]).toEqual({ x: to.x, z: to.z });
      expect(nearest(from, legs)).toBeGreaterThanOrEqual(0.35 - 0.002);
      // Hardly longer than the straight way it could not take.
      let round = 0;
      let at: { x: number; z: number } = from;
      for (const leg of legs) {
        round += Math.hypot(leg.x - at.x, leg.z - at.z);
        at = leg;
      }
      expect(round - Math.hypot(to.x - from.x, to.z - from.z)).toBeLessThan(0.4);
      // And back, clear all the way too.
      const back = routeFor(to, from, room);
      expect(back[back.length - 1]).toEqual({ x: from.x, z: from.z });
      expect(nearest(to, back)).toBeGreaterThanOrEqual(0.35 - 0.002);
    });
  });

  test('a way that one turn clears still takes one turn', () => {
    full(() => {
      const [from, to] = [standFor('home', room)!, standFor('govinfo', room)!];
      expect(routeFor(from, to, room).length).toBeLessThanOrEqual(2);
    });
  });
});
