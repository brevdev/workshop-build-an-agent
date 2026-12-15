// What main's parts that stand in the booth room still read of main's room, the mockup's
// (docs/superpowers/mockups/3d-demo/index.html): plain numbers, with no three, so that pure code
// and tests can read them. The robot reads its floor and the audience's place, the capsules the
// door they wait at, and the drop box where it stood. The booth room's own numbers are its own
// (booth/layout.ts). Distances are the mockup's units; x runs to the door's side, y up, and z
// toward the front, where the camera is.
//
// Every position is in the world's frame, as the mockup's `world` group holds them: its origin is
// on the desk mat's top, GY above the scene's. Only CAMERA is in the scene's own frame.

type Vec3 = [number, number, number];

// The desk mat's top, which everything stands on.
export const GY = 0.035;

// The pedestal the room stands on: a block on the mat, centred on the world's origin.
export const PEDESTAL = { w: 6.9, h: 0.9, d: 4.8 };

// The room box: the glass case, w wide along x and d deep along z, h tall from its base at y,
// the pedestal's top, with panes t thick. floor is the room's floor, where the robot stands (the
// mockup's CASE and FLOOR).
export const ROOM = { w: 6.0, d: 4.0, h: 2.7, t: 0.05, y: 0.9, floor: 0.95 };

// The hatch: the one door, in the pane on the door's side (x = ROOM.w / 2), its middle at z and
// at height y. Its opening is w by h, centred cy above the case's base, as the mockup gives it
// local to that pane. It faces out along +x: face is that direction as a yaw.
export const DOOR = {
  x: ROOM.w / 2,
  y: ROOM.y + 1.07,
  z: 0.25,
  w: 1.25,
  h: 1.86,
  cy: 1.07,
  face: Math.PI / 2,
};

// The drop box, out of the agent's reach, on the mat: not the mockup's, it stands in front of the
// room's left side, away from the door, where the camera sees it clear of the pedestal.
export const OUTSIDE: Record<'dropBox', { x: number; y: number; z: number }> = {
  dropBox: { x: -2.6, y: 0, z: 3.3 },
};

// The camera (mockup 1334–1351, without its idle sway): it looks at a point from `az` round from
// the front toward the door's side and `el` up, `dist` away.
function orbit(look: Vec3, az: number, el: number, dist: number): { pos: Vec3; look: Vec3 } {
  const flat = dist * Math.cos(el);
  return {
    pos: [
      look[0] + flat * Math.sin(az),
      look[1] + dist * Math.sin(el),
      look[2] + flat * Math.cos(az),
    ],
    look,
  };
}

const TARGET: Vec3 = [1.0, 1.75, 0.75];
const AZ = 0.78;
const EL = 0.58;
// How far the camera stands: the mockup's 22.2, 7% closer (the owner's call of 2026-11-03), so that
// the room fills more of its panel. Any closer and the server tower outside the room touches the
// canvas's right edge at 1600 × 900.
const DIST = 22.2 * 0.93;

// The view of the full room with what stands outside.
export const CAMERA: { room: { pos: Vec3; look: Vec3 } } = { room: orbit(TARGET, AZ, EL, DIST) };
