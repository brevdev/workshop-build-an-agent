// Where a tool stands on the booth room's floor (mockup 13, 2016–2196, as the live page leaves
// it): on its own slot when that is free, else on the first free spot of a short list, else on
// the nearest free point of a grid; how it stands there, on the robot's rug or off it, turned to
// face the camera; and the point of it that its requests leave from. Plain numbers, with no
// three, for the scene, the flat room and tests.
//
// A spot is free for a tool when it is inside the glass margin, out of the doorway, and clear of
// the furniture, of where the robot stands to use the room's things, and of the tools already in.
// The mockup asks one thing more, whether the robot can still walk round the tool to everything
// in the room: the walks are the room part's, and every slot of the layout leaves the way open.
import type { ToolId } from '../commands';
import {
  BOOKSHELF,
  CAB_IN,
  DESK,
  DOOR,
  FLOOR,
  FLOOR_EDGE,
  ROBOT_HOME,
  SWITCHYARD_AT,
  TOOL_SLOTS,
} from './layout';

type Spot = { x: number; z: number };
type Point = { x: number; y: number; z: number };
type Slots = Record<ToolId, Spot & { r: number }>;

// What takes floor: a circle r round its middle, or a rectangle hx by hz each way from its
// middle, turned by a.
type Circle = Spot & { r: number };
type Rect = Spot & { hx: number; hz: number; a: number };
type Shape = Circle | Rect;

// The tools, in the order the builder lists them.
export const TOOL_IDS: ToolId[] = [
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
];

// Whether an id that a command or a state carries is one of the room's tools.
export const isTool = (id: unknown): id is ToolId => (TOOL_IDS as unknown[]).includes(id);

// Good spots for a tool whose own slot is taken, tried in this order.
export const NICE: [number, number][] = [
  [-2.42, -1.47],
  [-1.62, 1.36],
  [-0.62, 1.52],
  [1.0, 1.53],
  [2.55, 1.55],
  [2.6, -1.2],
  [-2.45, -0.6],
  [-2.45, 1.0],
  [1.7, 1.55],
];

// The points tried when no spot of NICE is free: 0.2 apart, all over the floor.
const GRID: [number, number][] = [];
for (let i = 0; i <= 26; i++) {
  for (let j = 0; j <= 16; j++) GRID.push([-2.6 + i * 0.2, -1.6 + j * 0.2]);
}

// The furniture's footprints: the desk, the bookshelf, the notes cabinet where the sandbox stands
// it, and Switchyard. The last two keep their floor whether or not they have come in.
const FURNITURE: Rect[] = [
  { x: DESK.x, z: DESK.z, hx: 0.82, hz: 0.37, a: 0 },
  { x: BOOKSHELF.x, z: BOOKSHELF.z, hx: 0.45, hz: 0.23, a: 0 },
  { x: CAB_IN.x, z: CAB_IN.z, hx: 0.38, hz: 0.34, a: CAB_IN.yaw },
  {
    x: SWITCHYARD_AT.x,
    z: SWITCHYARD_AT.z,
    hx: 0.5 * SWITCHYARD_AT.s,
    hz: 0.29 * SWITCHYARD_AT.s,
    a: SWITCHYARD_AT.yaw,
  },
];

// Where the robot stands: at the desk, by the notes cabinet, at the bookshelf, to hold up a page,
// and at home.
const STANDS: Circle[] = [
  { x: -0.39, z: -0.6, r: 0.4 },
  { x: -1.55, z: 0.42, r: 0.4 },
  { x: 1.9, z: -0.8, r: 0.4 },
  { x: 0.25, z: 1.0, r: 0.4 },
  { x: ROBOT_HOME.x, z: ROBOT_HOME.z, r: 0.45 },
];

// The doorway: the floor inside the door, where the robot stands at it, and the corner beside
// it that mockup 13 kept clear for its guard, which stood inside. The guard stands outside the
// glass now, and the corner stays clear: the tools keep the places they had.
const DOORWAY: Shape[] = [
  { x: 2.47, z: DOOR.z, hx: 0.5, hz: 0.88, a: 0 },
  { x: 1.75, z: 0.4, r: 0.42 },
  { x: 2.14, z: 0.98, r: 0.18 },
];

// How far a tool keeps from the furniture, the robot's spots and the other tools; how far inside
// the floor's edge its own edge stays; how far a spot may be moved to bring it there; and how far
// past the floor's edge a point still counts as on it.
const GAP = 0.04;
const GLASS_MARGIN = 0.02;
const NUDGE = 0.2;
const EDGE_SLACK = 0.04;

// The rug at the robot's home: how far it reaches along x and along z, and how thick its felt is.
const RUG = { x: 1.05, z: 0.84, h: 0.025 };

// Where the camera stands over the floor, and the middle of the open room, for facingYaw.
const CAMERA = { x: 14.06, z: 13.95 };
const OPEN = { x: 0.2, z: 0.35 };

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

// How far a point of the floor is from a shape's edge: 0 inside it.
function away(o: Shape, x: number, z: number): number {
  if ('r' in o) return Math.max(0, Math.hypot(x - o.x, z - o.z) - o.r);
  const dx = x - o.x;
  const dz = z - o.z;
  const [cos, sin] = [Math.cos(o.a), Math.sin(o.a)];
  const along = dx * cos - dz * sin;
  const across = dx * sin + dz * cos;
  return Math.hypot(Math.max(0, Math.abs(along) - o.hx), Math.max(0, Math.abs(across) - o.hz));
}

// The spot a tool that takes r of floor stands on when put at (x, z), or null where it cannot
// stand: a spot a little into the glass margin is brought back to its edge.
function standAt(r: number, x: number, z: number, taken: Circle[]): Spot | null {
  if (Math.abs(x) > FLOOR_EDGE.x + EDGE_SLACK || Math.abs(z) > FLOOR_EDGE.z + EDGE_SLACK) {
    return null;
  }
  const mx = FLOOR_EDGE.x - r - GLASS_MARGIN;
  const mz = FLOOR_EDGE.z - r - GLASS_MARGIN;
  const spot = { x: clamp(x, -mx, mx), z: clamp(z, -mz, mz) };
  if (Math.hypot(spot.x - x, spot.z - z) > NUDGE) return null;
  if (DOORWAY.some((o) => away(o, spot.x, spot.z) < r)) return null;
  const inTheWay = [...FURNITURE, ...STANDS, ...taken];
  if (inTheWay.some((o) => away(o, spot.x, spot.z) < r + GAP)) return null;
  return spot;
}

// Where a tool stands, among the tools that took their places before it.
function place(id: ToolId, taken: Circle[], slots: Slots): Spot {
  const { x, z, r } = slots[id];
  const first = (spots: [number, number][]): Spot | null => {
    for (const [px, pz] of spots) {
      const spot = standAt(r, px, pz, taken);
      if (spot !== null) return spot;
    }
    return null;
  };
  const nearest = () =>
    [...GRID].sort((a, b) => Math.hypot(a[0] - x, a[1] - z) - Math.hypot(b[0] - x, b[1] - z));
  // The floor has room for every tool; should it ever not, the tool's own slot.
  return first([[x, z], ...NICE]) ?? first(nearest()) ?? { x, z };
}

// Where tool `id` stands in a room that holds the tools `placed`, in the order they came: on its
// own slot when that is free, else on the first free spot of NICE, else on the free point of the
// grid nearest its slot; never in the doorway or within the glass margin. Each tool of `placed`
// stands where this put it when it came, so a tool already among them is told its own place.
// An id among them that is no tool takes no floor. The slots are the layout's, unless given.
export function freeSpot(id: ToolId, placed: ToolId[], slots: Slots = TOOL_SLOTS): Spot {
  const before = placed.includes(id) ? placed.slice(0, placed.indexOf(id)) : placed;
  const taken: Circle[] = [];
  for (const other of new Set(before.filter(isTool))) {
    taken.push({ ...place(other, taken, slots), r: slots[other].r });
  }
  return place(id, taken, slots);
}

// Whether a point of the floor is on the robot's rug.
export function onRug(x: number, z: number): boolean {
  return ((x - ROBOT_HOME.x) / RUG.x) ** 2 + ((z - ROBOT_HOME.z) / RUG.z) ** 2 < 1;
}

// How high a thing stands at a point of the floor, in the room's frame: on the floor, or on the
// rug's felt.
export function standY(x: number, z: number): number {
  return FLOOR + (onRug(x, z) ? RUG.h : 0);
}

// The way a tool at (x, z) faces, as a turn about y: toward the camera, so that its front reads,
// and a little toward the middle of the room.
export function facingYaw(x: number, z: number): number {
  const toCamera = Math.atan2(CAMERA.x - x, CAMERA.z - z);
  const toRoom = wrap(Math.atan2(OPEN.x - x, OPEN.z - z) - toCamera);
  return toCamera + (Math.abs(toRoom) < 1.9 ? clamp(toRoom, -0.6, 0.6) * 0.42 : 0);
}

// A point of a part of a tool that leans back: the part's foot is at (0, y, z) in the tool's
// frame, it leans by `tilt`, a turn about x, and the point is `up` it and `out` before it.
function leaning(foot: { y: number; z: number }, tilt: number, up: number, out: number): Point {
  return {
    x: 0,
    y: foot.y + up * Math.cos(tilt) - out * Math.sin(tilt),
    z: foot.z + up * Math.sin(tilt) + out * Math.cos(tilt),
  };
}

// Where a tool's request leaves from, in the tool's own frame (x to its right, y up from its
// foot, z to its front), as the live page takes them: the weather station's cups, a point before
// the magnifier's lens along its aim, the top of the calendar's face, the middle of the easel's
// canvas, and the mailbox's mouth; and for GovInfo's lectern, which the live page did not have,
// the middle of its open book, over the gutter between its pages, on a desk that is tipped to
// the front; for Wikipedia's table the middle of its globe; for Open Library's cart the middle
// of its upper row of books; for The Met's plinth the belly of its vase; and for Yahoo
// Finance's board the middle of its screen, which leans back. The Code lab's runs stay inside:
// no request leaves from it; nor from Chart, which draws inside and calls nothing. The numbers
// are the tools' own (tools/): a test stands each tool in the room and holds these to the real
// cups, book, lens, face, canvas and mouth, within a millimetre.
const ORIGINS: Record<ToolId, Point | null> = {
  weather: { x: -0.11, y: 1.385, z: -0.02 },
  govinfo: leaning({ y: 0.845, z: 0 }, 0.6, 0.045, -0.004),
  web_search: leaning({ y: 0.9, z: -0.03 }, -0.2, 0, 0.12),
  wikipedia: { x: -0.12, y: 0.67, z: 0.02 },
  open_library: { x: 0, y: 0.63, z: 0.02 },
  the_met: { x: 0, y: 0.73, z: 0 },
  yahoo_finance: leaning({ y: 0.98, z: 0 }, -0.1, 0, 0.03),
  chart: null,
  calendar: leaning({ y: 0.495, z: 0.04 }, -0.22, 0.56, 0.02),
  codelab: null,
  easel: leaning({ y: 0.495, z: 0.14 }, -0.15, 0.27, 0.05),
  email: { x: 0, y: 0.82, z: 0.05 },
};

// The point that tool `id`'s request leaves from, in the room's frame (layout.ts: y is up from
// the mat's top, as everything in the room is placed), when the tools `placed` stand in the room
// in that order: a point of the tool, where freeSpot stands it and turned as it faces there. Null
// for the Code lab and for Chart, for a tool that is not among `placed`, and for an id that is
// no tool.
export function originOf(id: ToolId, placed: ToolId[], slots: Slots = TOOL_SLOTS): Point | null {
  if (!isTool(id) || !placed.includes(id)) return null;
  const own = ORIGINS[id];
  if (own === null) return null;
  const at = freeSpot(id, placed, slots);
  const yaw = facingYaw(at.x, at.z);
  const [cos, sin] = [Math.cos(yaw), Math.sin(yaw)];
  return {
    x: at.x + own.x * cos + own.z * sin,
    y: standY(at.x, at.z) + own.y,
    z: at.z - own.x * sin + own.z * cos,
  };
}
