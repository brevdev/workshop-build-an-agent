// Where the booth room's robot stands for each of its spots (commands.ts, BoothSpot), as mockup 13
// has it: its SPOT table for the desk, the notes cabinet and the door, its home, and for a tool
// the place its toolSpot finds, by the tool on the side of the open floor, clear of the furniture
// and the other tools (mockup 13, 2016–2148). And the way it walks from one to another, round
// what stands on the floor: main's robot walks in straight legs, where the mockup's planned a
// path over a grid, so a way is one leg, or two through a point that clears everything. A tool
// stands where the tools part stands it (slots.ts, freeSpot), which is its own slot unless that
// was taken. Pure code, with no three.
import type { BoothSpot, Spot, ToolId } from '../commands';
import {
  BOOKSHELF,
  CAB_IN,
  CASE,
  DESK,
  ROBOT_HOME,
  SWITCHYARD_AT,
  TOOL_SLOTS,
} from './layout';
import { freeSpot } from './slots';

// Whether a spot is one of the booth room's: the content's other objects (commands.ts, Spot) are
// let be.
const BOOTH_SPOTS: readonly string[] = [
  ...Object.keys(TOOL_SLOTS),
  'desk',
  'notes',
  'records',
  'door',
  'home',
];
export const isBooth = (spot: Spot): spot is BoothSpot => BOOTH_SPOTS.includes(spot);

// A place on the floor, and the way the robot faces there: a yaw, 0 toward the front.
export type Stand = { x: number; z: number; face: number };

// What of the room changes where the robot can stand, and stands in the way of its walks:
// whether the notes cabinet is inside the glass, whether Switchyard stands in the room, and the
// tools that are in, in the order they came. The guard is not among them: its post is outside
// the glass, off the floor.
export type Floor = {
  notesInside: boolean;
  switchyard: boolean;
  tools: readonly ToolId[];
};

// A point of the floor.
export type Point = { x: number; z: number };

const SPOTS = {
  desk: { x: -0.39, z: -0.6, face: Math.PI },
  notes: { x: -1.55, z: 0.42, face: -Math.PI / 2 - 0.1 },
  door: { x: 1.75, z: 0.4, face: Math.PI / 2 },
  home: { x: ROBOT_HOME.x, z: ROBOT_HOME.z, face: ROBOT_HOME.yaw },
};

// How much floor the robot takes round its middle, and how far it keeps from the glass: where its
// middle may be, each way from the floor's.
const ROBOT_R = 0.45;
const WALL_R = 0.42;
const WALLS = { x: CASE.w / 2 - 0.05 - WALL_R, z: CASE.d / 2 - 0.05 - WALL_R };
// The middle of the open floor, which the robot comes to a tool from.
const OPEN = { x: 0.2, z: 0.35 };
// How far round the tool from there the robot tries, in turn, each first just clear of the tool
// and then a little further off.
const TURNS = [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.45, -1.45, 1.9, -1.9, 2.4, -2.4, Math.PI];
const CLEAR = [0.06, 0.2];

// A thing on the floor, as the room's plan has it: a circle r round its middle, or a rectangle
// hx by hz each way from it, turned `a`.
export type Shape =
  | { x: number; z: number; r: number }
  | { x: number; z: number; hx: number; hz: number; a: number };

// The furniture, as the mockup's plan has it: the desk, the bookshelf, the notes cabinet's place
// inside, a hair toward the front of where it stands, and Switchyard's.
const PLAN: Record<'desk' | 'shelf' | 'cabinet' | 'switchyard', Shape> = {
  desk: { x: DESK.x, z: DESK.z, hx: 0.82, hz: 0.37, a: 0 },
  shelf: { x: BOOKSHELF.x, z: BOOKSHELF.z, hx: 0.45, hz: 0.23, a: 0 },
  cabinet: { x: CAB_IN.x, z: CAB_IN.z + 0.01, hx: 0.38, hz: 0.34, a: CAB_IN.yaw },
  switchyard: {
    x: SWITCHYARD_AT.x,
    z: SWITCHYARD_AT.z,
    hx: 0.5 * SWITCHYARD_AT.s,
    hz: 0.29 * SWITCHYARD_AT.s,
    a: SWITCHYARD_AT.yaw,
  },
};
// Where the robot stands keeps clear of each, whether or not its thing stands there yet, as the
// mockup's plan keeps them.
const FURNITURE: Shape[] = Object.values(PLAN);

// How far a point of the floor is from a thing on it; 0 inside it.
export function away(shape: Shape, x: number, z: number): number {
  const [dx, dz] = [x - shape.x, z - shape.z];
  if ('r' in shape) return Math.max(0, Math.hypot(dx, dz) - shape.r);
  const [cos, sin] = [Math.cos(shape.a), Math.sin(shape.a)];
  const along = dx * cos - dz * sin;
  const across = dx * sin + dz * cos;
  return Math.hypot(
    Math.max(0, Math.abs(along) - shape.hx),
    Math.max(0, Math.abs(across) - shape.hz),
  );
}

// The floor a tool takes, where it stands among the tools that are in, or would if it came now.
function toolAt(id: ToolId, room: Floor): { x: number; z: number; r: number } {
  const { x, z } = freeSpot(id, [...room.tools]);
  return { x, z, r: TOOL_SLOTS[id].r };
}

// Where the robot stands by a tool, facing it, or null where no place round it is clear.
function byTool(id: ToolId, room: Floor): Stand | null {
  const { x, z, r } = toolAt(id, room);
  const others = room.tools.filter((other) => other !== id).map((other) => toolAt(other, room));
  const things = [...FURNITURE, ...others];
  const clear = (px: number, pz: number) =>
    Math.abs(px) <= WALLS.x &&
    Math.abs(pz) <= WALLS.z &&
    things.every((thing) => away(thing, px, pz) >= ROBOT_R);
  const toward = Math.atan2(OPEN.x - x, OPEN.z - z);
  for (const turn of TURNS) {
    for (const more of CLEAR) {
      const reach = r + ROBOT_R + more;
      const px = x + Math.sin(toward + turn) * reach;
      const pz = z + Math.cos(toward + turn) * reach;
      if (clear(px, pz)) return { x: px, z: pz, face: Math.atan2(x - px, z - pz) };
    }
  }
  return null;
}

// Where the robot stands for `spot`, or null where it stands nowhere for it and looks at it from
// where it is: a cabinet outside the glass, or a tool with no clear place round it.
export function standFor(spot: BoothSpot, room: Floor): Stand | null {
  if (spot === 'records') return null;
  if (spot === 'notes') return room.notesInside ? SPOTS.notes : null;
  if (spot === 'desk' || spot === 'door' || spot === 'home') return SPOTS[spot];
  return byTool(spot, room);
}

// The robot's body, round its middle, as main's robot is: what a walk keeps clear of every
// footprint. A leg is checked every CHECK along it, and a way may turn at the points of a grid
// GRID apart.
const BODY = 0.35;
const CHECK = 0.05;
const GRID = 0.2;

// What stands in the way of a walk: the desk and the bookshelf; the notes cabinet once it is
// inside, and Switchyard once it stands; and the tools that are in, each where it stands.
export function inTheWay(room: Floor): Shape[] {
  return [
    PLAN.desk,
    PLAN.shelf,
    ...(room.notesInside ? [PLAN.cabinet] : []),
    ...(room.switchyard ? [PLAN.switchyard] : []),
    ...room.tools.map((id) => toolAt(id, room)),
  ];
}

// Whether the body clears every thing along the straight leg between two points. An end that
// stands nearer a thing than the body is wide, as a step back can leave the robot, is no nearer
// it anywhere along the leg. The leg is checked the same way whichever end it starts from.
function legClear(a: Point, b: Point, things: Shape[]): boolean {
  const [p, q] = a.x < b.x || (a.x === b.x && a.z <= b.z) ? [a, b] : [b, a];
  const steps = Math.max(1, Math.ceil(Math.hypot(q.x - p.x, q.z - p.z) / CHECK));
  return things.every((thing) => {
    const least = Math.min(BODY, away(thing, p.x, p.z), away(thing, q.x, q.z)) - 1e-9;
    for (let i = 0; i <= steps; i++) {
      const x = p.x + ((q.x - p.x) * i) / steps;
      const z = p.z + ((q.z - p.z) * i) / steps;
      if (away(thing, x, z) < least) return false;
    }
    return true;
  });
}

// The way from one point of the floor to another, as the ends of its legs: straight there when
// the body clears everything on the way; else through the point that adds least to the way, of
// those that clear everything on both legs; else, in a room so full that no one point does,
// round whatever stands between, from point to point of the grid (roundabout). With no way at
// all, straight there.
export function routeFor(from: Point, to: Point, room: Floor): Point[] {
  const things = inTheWay(room);
  const end = { x: to.x, z: to.z };
  if (legClear(from, end, things)) return [end];
  const turns: { at: Point; length: number }[] = [];
  const [nx, nz] = [Math.floor(WALLS.x / GRID), Math.floor(WALLS.z / GRID)];
  for (let i = -nx; i <= nx; i++) {
    for (let j = -nz; j <= nz; j++) {
      const at = { x: i * GRID, z: j * GRID };
      if (things.some((thing) => away(thing, at.x, at.z) < BODY)) continue;
      const length =
        Math.hypot(at.x - from.x, at.z - from.z) + Math.hypot(end.x - at.x, end.z - at.z);
      turns.push({ at, length });
    }
  }
  turns.sort((a, b) => a.length - b.length);
  for (const { at } of turns) {
    if (legClear(from, at, things) && legClear(at, end, things)) return [at, end];
  }
  return roundabout(from, end, things) ?? [end];
}

// The eight points of the grid next to one of its points.
const NEXT: [number, number][] = [
  [-1, -1],
  [-1, 0],
  [-1, 1],
  [0, -1],
  [0, 1],
  [1, -1],
  [1, 0],
  [1, 1],
];

// A point of the grid on a way that is being found: how far it is from where the way starts, by
// the shortest way found so far, the point before it on that way (none: straight from the
// start), how far it is from where the way ends when the body reaches that clear from it, and
// whether its shortest way is settled.
type Step = {
  at: Point;
  i: number;
  j: number;
  far: number;
  before: Step | null;
  left: number;
  settled: boolean;
};

// The way round several things, where no one point clears both legs, as a room that holds ten
// tools can ask: the shortest from point to point of the grid, each to one of the eight next to
// it, that the body walks clear; then pulled taut, each leg going straight to the furthest
// point of the way that the body reaches clear. Null where the grid has no such way.
function roundabout(from: Point, end: Point, things: Shape[]): Point[] | null {
  const [nx, nz] = [Math.floor(WALLS.x / GRID), Math.floor(WALLS.z / GRID)];
  const steps = new Map<string, Step>();
  for (let i = -nx; i <= nx; i++) {
    for (let j = -nz; j <= nz; j++) {
      const at = { x: i * GRID, z: j * GRID };
      if (things.some((thing) => away(thing, at.x, at.z) < BODY)) continue;
      const far = legClear(from, at, things) ? Math.hypot(at.x - from.x, at.z - from.z) : Infinity;
      const left = legClear(at, end, things) ? Math.hypot(end.x - at.x, end.z - at.z) : Infinity;
      steps.set(`${i}:${j}`, { at, i, j, far, before: null, left, settled: false });
    }
  }
  // The nearest point not yet settled is settled next, and shortens the way to those next to it.
  let last: Step | null = null;
  let whole = Infinity;
  for (;;) {
    let near: Step | null = null;
    for (const step of steps.values()) {
      if (!step.settled && step.far < (near?.far ?? Infinity)) near = step;
    }
    if (near === null || near.far >= whole) break;
    near.settled = true;
    if (near.far + near.left < whole) {
      last = near;
      whole = near.far + near.left;
    }
    for (const [di, dj] of NEXT) {
      const next = steps.get(`${near.i + di}:${near.j + dj}`);
      if (next === undefined || next.settled) continue;
      const far = near.far + Math.hypot(di, dj) * GRID;
      if (far < next.far && legClear(near.at, next.at, things)) {
        next.far = far;
        next.before = near;
      }
    }
  }
  if (last === null) return null;
  const way: Point[] = [end];
  for (let step: Step | null = last; step !== null; step = step.before) way.unshift(step.at);
  way.unshift(from);
  const legs: Point[] = [];
  let at = 0;
  while (at < way.length - 1) {
    let to = way.length - 1;
    while (to > at + 1 && !legClear(way[at], way[to], things)) to -= 1;
    legs.push(way[to]);
    at = to;
  }
  return legs;
}
