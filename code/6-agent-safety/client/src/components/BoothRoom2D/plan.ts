// The flat room's plan: the booth room seen from straight above, x across and z down, in the
// layout's own units (scene/booth/layout.ts), so that everything stands where it does in the 3D
// room, and a point of the picture is a point of the room. Here are the plan's numbers, and what
// of the room a state has standing in it: the picture (BoothPicture) draws by them, and the room
// (BoothRoom2D) lays its names and its buttons over the picture by the same. Plain numbers: no
// React and no three.
import {
  AUDIT_CAM,
  BOOKSHELF,
  CAB_IN,
  CASE,
  CLOUD_AT,
  DESK,
  DOOR,
  DROPBOX_AT,
  FLOOR_EDGE,
  GATEWAY,
  GUARD_HOME,
  NOTES_CAB,
  PEDESTAL,
  RECORDS_CAB,
  ROBOT_HOME,
  SAFE_AT,
  SPARK_AT,
  SWITCHYARD_AT,
  TOOL_SLOTS,
} from '../../scene/booth/layout';
import type { BoothRoomState, PieceName, ToolId } from '../../scene/commands';

// The picture's frame: the plan, from the cabinets on the left to the Spark on the door's side and
// from the cloud at the back to the drop box in front, and under it a band for the words of the
// door's plates.
export const FRAME = { x: -3.75, z: -2.75, w: 9.7, h: 8.55 };

// Where the band for the plates' words starts, under everything that stands in front of the
// pedestal.
export const PLATES_FROM = 4;

// A share of the picture, to three places: a CSS percentage.
const share = (part: number, whole: number): string =>
  `${Math.round((part / whole) * 100_000) / 1000}%`;

// A place across the picture from its left, down it from its top, and above its foot, as a share
// of its box.
export const across = (x: number): string => share(x - FRAME.x, FRAME.w);
export const down = (z: number): string => share(z - FRAME.z, FRAME.h);
export const above = (z: number): string => share(FRAME.z + FRAME.h - z, FRAME.h);

// A thing's box on the plan: its middle, and how much of the plan it takes across and down.
export type Box = { x: number; z: number; w: number; d: number };

// A box as the place of its element over the picture: its middle's, and its size, which the
// stylesheet centres on that place.
export function placeOf(box: Box): { left: string; top: string; width: string; height: string } {
  return {
    left: across(box.x),
    top: down(box.z),
    width: share(box.w, FRAME.w),
    height: share(box.d, FRAME.h),
  };
}

// The door in the plan: a slab in the pane on the door's side, from its head to its foot.
export const DOOR_AT = {
  x: CASE.w / 2,
  head: DOOR.z - DOOR.w / 2,
  foot: DOOR.z + DOOR.w / 2,
};

// The hatch beside the door's foot, which the models' lanes leave by, and where each lane ends:
// at the Spark's port, and at the mast its dots rise from to the cloud (the live page's lanes).
export const HATCH = { x: 3.12, z: 0.92 };
export const SPARK_PORT = { x: SPARK_AT.x - 0.43, z: SPARK_AT.z - 0.03 };
export const CLOUD_MAST = { x: 4.02, z: 0.12 };

// How tall the robot is drawn, from under its feet to its antenna's tip, and how far under its
// feet its shadow reaches: it stands on ROBOT_HOME, upright on the plan, as the guard does at
// its post.
const ROBOT_TALL = 1.4;
const ROBOT_FOOT = 0.04;

// Each thing's box: where it stands, and the size it is drawn at. The picture draws it by its
// box, and the room lays its name, and its button where it is one, over the same box.
export const BOXES = {
  glass: { x: 0, z: 0, w: CASE.w, d: CASE.d },
  robot: {
    x: ROBOT_HOME.x,
    z: ROBOT_HOME.z + ROBOT_FOOT - ROBOT_TALL / 2,
    w: 0.98,
    d: ROBOT_TALL,
  },
  desk: { x: DESK.x, z: DESK.z, w: 1.6, d: 0.7 },
  bookshelf: { x: BOOKSHELF.x, z: BOOKSHELF.z, w: 0.86, d: 0.42 },
  switchyard: { x: SWITCHYARD_AT.x, z: SWITCHYARD_AT.z, w: 0.8, d: 0.4 },
  notesOutside: { x: NOTES_CAB.x, z: NOTES_CAB.z, w: 0.52, d: 0.64 },
  notesInside: { x: CAB_IN.x, z: CAB_IN.z, w: 0.52, d: 0.64 },
  records: { x: RECORDS_CAB.x, z: RECORDS_CAB.z, w: 0.52, d: 0.64 },
  // The camera turns about the glass's corner: its box is as far each way as its lens reaches.
  camera: { x: AUDIT_CAM.x, z: AUDIT_CAM.z, w: 0.88, d: 0.88 },
  guard: { x: GUARD_HOME.x, z: GUARD_HOME.z, w: 0.36, d: 0.8 },
  door: { x: DOOR_AT.x, z: DOOR.z, w: 0.24, d: DOOR.w + 0.22 },
  // The lanes' box: from the door's outer face to the Spark's port, and from over the mast to
  // under the hatch.
  lanes: {
    x: (DOOR_AT.x + 0.12 + SPARK_PORT.x) / 2,
    z: (CLOUD_MAST.z - 0.3 + HATCH.z + 0.15) / 2,
    w: SPARK_PORT.x - (DOOR_AT.x + 0.12),
    d: HATCH.z + 0.15 - (CLOUD_MAST.z - 0.3),
  },
  // The lamp, over the door's head.
  lamp: { x: DOOR_AT.x, z: DOOR_AT.head - 0.36, w: 0.26, d: 0.26 },
  gateway: { x: GATEWAY.x, z: GATEWAY.z, w: 0.64, d: 0.84 },
  cloud: { x: CLOUD_AT.x, z: CLOUD_AT.z, w: 0.84, d: 0.62 },
  spark: { x: SPARK_AT.x, z: SPARK_AT.z, w: 0.86, d: 0.86 },
  safe: { x: SAFE_AT.x, z: SAFE_AT.z, w: 0.74, d: 0.74 },
  dropBox: { x: DROPBOX_AT.x, z: DROPBOX_AT.z, w: 0.84, d: 0.6 },
} satisfies Record<string, Box>;

// Whether a thing stands in the glass: its box's middle is inside the glass's own. The glass
// lies under everything that stands in it (BoothRoom2D).
export function inGlass(box: Box): boolean {
  const { x, z, w, d } = BOXES.glass;
  return Math.abs(box.x - x) <= w / 2 && Math.abs(box.z - z) <= d / 2;
}

// A tool's box: round its slot, as much floor as the tool takes.
export function toolBox(id: ToolId): Box {
  const { x, z, r } = TOOL_SLOTS[id];
  return { x, z, w: 2 * r, d: 2 * r };
}

// What of the room a state has standing in it, decided here once, for the picture and for the
// names over it alike.
export type Present = {
  // The robot is there once it has a brain. It sleeps while the sandbox is in and the
  // inference policy is not: the agent cannot reach its model then, as in the 3D room
  // (scene/booth/index.ts).
  robot: boolean;
  asleep: boolean;
  spark: boolean;
  cloud: boolean;
  switchyard: boolean;
  // The sandbox piece: the glass, its camera, the door, the guard outside at it, and the
  // Gateway's tower and the Provider's safe, neither of which is in the room before it.
  sandbox: boolean;
  // The inference piece, and its lanes where a model has a home to run one to.
  inference: boolean;
  lanes: boolean;
  lamp: boolean;
  dropBox: boolean;
  // Whether the door wears any plate: their words stand under the plan, at the end of a leader.
  plates: boolean;
  // Where the notes cabinet stands: outside, or inside the glass.
  notes: Box;
  // The sandbox's name for the pedestal's plaque, once the sandbox is in and has one.
  plaque: string | null;
};

export function present(state: BoothRoomState): Present {
  const has = (piece: PieceName) => state.pieces.includes(piece);
  const { spark, cloud } = state.homes;
  return {
    robot: state.built || spark || cloud,
    asleep: has('sandbox') && !has('inference'),
    spark,
    cloud,
    switchyard: state.switchyard,
    sandbox: has('sandbox'),
    inference: has('inference'),
    lanes: has('inference') && (spark || cloud),
    lamp: state.lamp !== 'off',
    dropBox: state.dropBox !== 'absent',
    plates: state.plates.length > 0,
    notes: state.notesInside ? BOXES.notesInside : BOXES.notesOutside,
    plaque: has('sandbox') ? state.sandboxName : null,
  };
}

// The plaque on the pedestal's front edge, between the glass's foot and the pedestal's own: its
// middle, and how wide it may be, from clear of the camera on the front-left corner to short of
// the pedestal's corner on the door's side.
const PLAQUE_FROM = BOXES.camera.x + BOXES.camera.w / 2 + 0.08;
const PLAQUE_TO = PEDESTAL.w / 2 - 0.2;
export const PLAQUE_AT = {
  x: (PLAQUE_FROM + PLAQUE_TO) / 2,
  z: (CASE.d + PEDESTAL.d) / 4,
  w: PLAQUE_TO - PLAQUE_FROM,
};

// The approval card's dock: the card's right side stands against the door's inner side, and its
// foot where the band of the plates' words starts (a little over it, by the stylesheet), from
// which it rises as tall as it is. So it covers neither the door nor what the plates say.
export const DOCK = { x: DOOR_AT.x - BOXES.door.w / 2 - 0.08, z: PLATES_FROM };

// The point of the room's floor under a point of the page, a pointer's clientX and clientY, in the
// room's frame (x to the door's side, z toward the front), as the 3D room answers it
// (scene/booth/floor.ts, floorPoint): null where the floor is not under the point, past its edge
// or off the picture, and while the picture has no size. `plan` is the picture's box on the page.
export function floorUnder(
  plan: Pick<DOMRect, 'left' | 'top' | 'width' | 'height'>,
  clientX: number,
  clientY: number,
): { x: number; z: number } | null {
  if (plan.width <= 0 || plan.height <= 0) return null;
  const x = FRAME.x + ((clientX - plan.left) / plan.width) * FRAME.w;
  const z = FRAME.z + ((clientY - plan.top) / plan.height) * FRAME.h;
  if (Math.abs(x) > FLOOR_EDGE.x || Math.abs(z) > FLOOR_EDGE.z) return null;
  return { x, z };
}
