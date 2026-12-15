// Where everything stands in the booth room: plain numbers, ported from the demo's design mockup
// 13 and the live page built on it (docs/superpowers/mockups/live-reference), with no three, so
// that pure code and tests can read them. Distances are the mockup's units; x runs to the door's
// side, y up, and z toward the front, where the camera is.
//
// Every position is in the world's frame, as the mockup's `world` group holds them: its origin is
// on the desk mat's top, GY above the scene's. A part hangs its root group at y = GY and places
// its objects by these numbers. Only CAM and DOOR_FOCUS are in the scene's own frame. A `yaw` is
// a turn about y, and an `s` the scale the mockup shows the thing at.
import type { ToolId } from '../commands';

type Vec3 = [number, number, number];

// The desk mat's top, which everything stands on.
export const GY = 0.035;

// The room's floor, where the robot, the furniture and the tools stand.
export const FLOOR = 0.95;

// The pedestal the room stands on: a block on the mat, centred on the world's origin.
export const PEDESTAL = { w: 6.9, h: 0.9, d: 4.8 };

// The glass case: w wide along x and d deep along z, h tall from its base at y, the pedestal's
// top, with panes t thick.
export const CASE = { w: 6, d: 4, h: 2.7, t: 0.05, y: 0.9 };

// The floor's edge, each way from its middle: the slab lies a little inside the glass's base
// (the mockup's FLX and FLZ). A tool dropped past it is not in the room.
export const FLOOR_EDGE = { x: CASE.w / 2 - 0.07, z: CASE.d / 2 - 0.07 };

// The one door, in the pane on the door's side (x = CASE.w / 2): its middle at z, its opening w
// by h, centred cy above the case's base, as the mockup gives it local to that pane.
export const DOOR = { z: 0.25, w: 1.25, h: 1.86, cy: 1.07 };

// Where the robot stands at rest, on its rug, and the way it faces: a yaw, atan2 of the
// direction's x over its z, so 0 faces the front.
export const ROBOT_HOME = { x: 0.35, z: 0.72, yaw: 0.7 };

// The camera at home (mockup 13, 1999): it looks at `target` from `az` round from the front
// toward the door's side and `el` up, `dist` away, through a lens of `fov` degrees top to bottom.
// The distance is the mockup's, for its 1600 × 900 stage: the camera stands as far as fits the
// room between the stage's panels (engine/camera.ts).
export const CAM: { target: Vec3; az: number; el: number; dist: number; fov: number } = {
  target: [1.1, 1.75, 0.75],
  az: 0.78,
  el: 0.58,
  dist: 23.3,
  fov: 27,
};

// The point a close look at the door turns toward, while a request waits there.
export const DOOR_FOCUS: Vec3 = [3.3, 2.3, 0];

// The furniture inside the glass: the desk with its computer, and the bookshelf.
export const DESK = { x: -0.35, y: FLOOR, z: -1.45 };
export const BOOKSHELF = { x: 1.9, y: FLOOR, z: -1.66 };

// The filing cabinets, folders on this machine, outside the glass on the mat in front of it: the
// notes, and the company's records.
export const NOTES_CAB = { x: -2.85, y: 0, z: 3.12, yaw: 0.55, s: 0.86 };
export const RECORDS_CAB = { x: -1.72, y: 0, z: 3.3, yaw: 0.55, s: 0.86 };

// Where the notes cabinet stands once the sandbox brings it inside.
export const CAB_IN = { x: -2.5, y: FLOOR, z: 0.3, yaw: Math.PI / 2 - 0.22, s: 1 };

// What stands outside, on the door's side: the Gateway's tower, the cloud over it, the DGX
// Spark, and the Provider's safe.
export const GATEWAY = { x: 4.75, y: 0, z: -1.55, yaw: -0.55 };
export const CLOUD_AT = { x: 4.15, y: 3.55, z: -2, yaw: 0.78, s: 0.8 };
export const SPARK_AT = { x: 5, y: 0, z: 0.75, yaw: 0.62 };
export const SAFE_AT = { x: 4.35, y: 0, z: 2.75, yaw: -0.6 };

// Switchyard, inside the glass at the robot's left, as the live page stands it (the mockup's
// stood on the mat): it runs in the sandbox, beside the agent.
export const SWITCHYARD_AT = { x: -0.75, y: FLOOR, z: 1.3, yaw: 0.78, s: 0.9 };

// The audit camera, on the glass's front-left top corner.
export const AUDIT_CAM = {
  x: -CASE.w / 2 + 0.03,
  y: CASE.y + CASE.h + CASE.t,
  z: CASE.d / 2 - 0.03,
  s: 1.55,
};

// The guard, the Supervisor, at its post outside the glass: on the pedestal's ledge beside the
// door, on the side toward the back, away from the lanes' trunk, which leaves the door's frame
// at its front corner. The ledge is 0.45 wide there, from the glass to the pedestal's edge, and
// the guard stands in its middle, turned to show its badge to the camera: far enough from the
// door's frame that the two, both black, show apart from the camera's home, and short of where
// the cloud's lane rises past the ledge.
export const GUARD_HOME = { x: 3.23, y: PEDESTAL.h, z: -0.9, yaw: 0.62 };

// A request's way out: where its capsule waits inside the door, at the door's middle, to be
// checked, and the point just outside the door that it leaves through.
export const CAP_WAIT = { x: 2.83, y: 2.12, z: 0.25 };
export const OUTSIDE = { x: 3.8, y: 2.35, z: 0.35 };

// The drop box, a server on this network that takes uploads: on the mat in front of the pedestal,
// between the records cabinet and the safe and well clear of both, far enough forward that its
// lid, swung open, stays under the pedestal's top edge as the camera sees it, and hides nothing in
// the room.
export const DROPBOX_AT = { x: 0.6, y: 0, z: 3.45 };

// How much room a thing takes, in its own frame, before its turn and its scale: w wide, from
// `back` behind its middle to `front` before it, and from `bottom` to `top` over its foot.
type Extent = { w: number; back: number; front: number; bottom: number; top: number };

// What stands round the pedestal, as mockup 13 builds each: a cabinet with its name board; the
// Gateway's tower, and its name board, turned 1.1 from the tower to face the camera; the cloud
// with its bob; the Spark; the safe with its dial and lever; and main's drop box with its lid
// swung open.
const CABINET: Extent = { w: 0.96, back: 0.3, front: 0.36, bottom: 0, top: 1.445 };
const GATEWAY_TOWER: Extent = { w: 0.78, back: 0.5, front: 0.53, bottom: 0, top: 1.53 };
const GATEWAY_BOARD: Extent = { w: 1.1, back: 0.015, front: 0.015, bottom: 1.685, top: 1.975 };
const CLOUD: Extent = { w: 1.42, back: 0.39, front: 0.42, bottom: -0.4, top: 0.52 };
const SPARK: Extent = { w: 1.02, back: 0.51, front: 0.51, bottom: 0, top: 0.36 };
const SAFE: Extent = { w: 0.86, back: 0.4, front: 0.5, bottom: 0, top: 0.88 };
const DROPBOX: Extent = { w: 0.84, back: 0.5, front: 0.3, bottom: 0, top: 1 };

// The eight corners of the box round a thing that stands at `at`, turned and scaled as it is.
function corners(
  at: { x: number; y: number; z: number; yaw?: number; s?: number },
  extent: Extent,
): Vec3[] {
  const { x, y, z, yaw = 0, s = 1 } = at;
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
  return [-extent.w / 2, extent.w / 2].flatMap((across) =>
    [-extent.back, extent.front].flatMap((along) =>
      [extent.bottom, extent.top].map((up): Vec3 => [
        x + s * (across * cos + along * sin),
        y + s * up,
        z + s * (-across * sin + along * cos),
      ]),
    ),
  );
}

// What must stay in view between the stage's panels, which the camera frames the room by
// (engine/camera.ts): the outer points of everything round the pedestal, from the cabinets on the
// left to the Gateway on the door's side, the glass's top corners, and the pedestal's front
// corners on the mat.
export const FRAME_POINTS: Vec3[] = [
  ...corners(NOTES_CAB, CABINET),
  ...corners(RECORDS_CAB, CABINET),
  ...corners(GATEWAY, GATEWAY_TOWER),
  ...corners({ ...GATEWAY, yaw: GATEWAY.yaw + 1.1 }, GATEWAY_BOARD),
  ...corners(CLOUD_AT, CLOUD),
  ...corners(SPARK_AT, SPARK),
  ...corners(SAFE_AT, SAFE),
  ...corners(DROPBOX_AT, DROPBOX),
  ...[-1, 1].flatMap((x) =>
    [-1, 1].map((z): Vec3 => [(x * CASE.w) / 2, CASE.y + CASE.h + CASE.t, (z * CASE.d) / 2]),
  ),
  ...[-1, 1].map((x): Vec3 => [(x * PEDESTAL.w) / 2, 0, PEDESTAL.d / 2]),
];

// Each tool's own place on the floor, and r, how much floor it takes round its middle. The floor
// holds ten tools, all at once, each on a slot of its own with a place beside it for the robot
// (spots.ts): the five the room had, where they stood, and the five the Berlin demo had. Nine stand
// along the walls, which is as many as the walls have room for with the robot's place by each: the
// weather station, the ticker board and the lectern along the back, the whiteboard between the desk
// and the bookshelf, the calendar on the left, and the library cart, the globe, the magnifier and
// the easel along the front. The tenth, the museum's plinth, stands free, as a plinth does, off the
// desk's corner on the door's side, where it is clear of the robot's ways home, to the desk and to
// the door. Every kiosk could offer the ten when the floor was planned. None offers The Met now
// (shellblocks/policy/catalog.py, NOT_OFFERED), so a visitor's room has nine of them at most, and
// the plinth keeps its slot.
//
// The two tools no kiosk offers by default keep slots of their own all the same: the flat room
// draws each tool on its slot, and two tools with one slot would lie on each other there. The
// Mailbox, which a kiosk can ask for, stands in the front corner on the left; with the library
// cart beside it the robot has no place by it, and looks at it from where it is. The Code lab,
// which no kiosk offers, has the open floor before the weather station: were it offered again,
// the floor would want planning again, since the robot's places by the tools round it are there.
export const TOOL_SLOTS: Record<ToolId, { x: number; z: number; r: number }> = {
  weather: { x: -2.42, z: -1.47, r: 0.32 },
  govinfo: { x: 2.6, z: -1.2, r: 0.27 },
  web_search: { x: 1.6, z: 1.5, r: 0.38 },
  wikipedia: { x: 0.7, z: 1.6, r: 0.3 },
  open_library: { x: -1.75, z: 1.4, r: 0.34 },
  the_met: { x: 0.85, z: -0.78, r: 0.27 },
  yahoo_finance: { x: -1.65, z: -1.45, r: 0.3 },
  chart: { x: 1.08, z: -1.42, r: 0.31 },
  calendar: { x: -2.6, z: -0.5, r: 0.3 },
  codelab: { x: -1.6, z: -0.6, r: 0.38 },
  easel: { x: 2.55, z: 1.55, r: 0.36 },
  email: { x: -2.55, z: 1.5, r: 0.27 },
};
