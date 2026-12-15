import { describe, expect, test } from 'vitest';
import type { ToolId } from '../commands';
import {
  AUDIT_CAM,
  BOOKSHELF,
  CAB_IN,
  CAM,
  CAP_WAIT,
  CASE,
  CLOUD_AT,
  DESK,
  DOOR,
  DOOR_FOCUS,
  DROPBOX_AT,
  FLOOR,
  FLOOR_EDGE,
  FRAME_POINTS,
  GATEWAY,
  GUARD_HOME,
  GY,
  NOTES_CAB,
  OUTSIDE,
  PEDESTAL,
  RECORDS_CAB,
  ROBOT_HOME,
  SAFE_AT,
  SPARK_AT,
  SWITCHYARD_AT,
  TOOL_SLOTS,
} from './layout';

const TOOLS: ToolId[] = [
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

// Inside the glass, on the floor plan: the case's width along x and its depth along z.
function inside(p: { x: number; z: number }): boolean {
  return Math.abs(p.x) < CASE.w / 2 && Math.abs(p.z) < CASE.d / 2;
}

describe('the booth room’s layout', () => {
  test('the room’s frame and its camera are mockup 13’s', () => {
    expect(GY).toBe(0.035);
    expect(FLOOR).toBe(0.95);
    expect(CASE).toEqual({ w: 6, d: 4, h: 2.7, t: 0.05, y: 0.9 });
    expect(DOOR).toEqual({ z: 0.25, w: 1.25, h: 1.86, cy: 1.07 });
    expect(PEDESTAL).toEqual({ w: 6.9, h: 0.9, d: 4.8 });
    expect(ROBOT_HOME).toEqual({ x: 0.35, z: 0.72, yaw: 0.7 });
    expect(CAM).toEqual({ target: [1.1, 1.75, 0.75], az: 0.78, el: 0.58, dist: 23.3, fov: 27 });
    expect(DOOR_FOCUS).toEqual([3.3, 2.3, 0]);
  });

  test('the floor is the slab inside the glass’s base: 2.93 by 1.93 from its middle', () => {
    expect(FLOOR_EDGE.x).toBeCloseTo(2.93);
    expect(FLOOR_EDGE.z).toBeCloseTo(1.93);
    // The case stands on the pedestal's top, and the floor a little over it.
    expect(CASE.y).toBe(PEDESTAL.h);
    expect(FLOOR).toBeGreaterThan(CASE.y);
  });

  test('each tool has its slot on the floor, clear of the floor’s edge', () => {
    expect(TOOL_SLOTS).toEqual({
      // The five the room had, where they stood.
      weather: { x: -2.42, z: -1.47, r: 0.32 },
      govinfo: { x: 2.6, z: -1.2, r: 0.27 },
      web_search: { x: 1.6, z: 1.5, r: 0.38 },
      calendar: { x: -2.6, z: -0.5, r: 0.3 },
      easel: { x: 2.55, z: 1.55, r: 0.36 },
      // The globe, along the front between the robot's rug and the magnifier.
      wikipedia: { x: 0.7, z: 1.6, r: 0.3 },
      // The library cart, along the front on the left, where the Code lab stood.
      open_library: { x: -1.75, z: 1.4, r: 0.34 },
      // The museum's plinth, free on the floor off the desk's corner on the door's side.
      the_met: { x: 0.85, z: -0.78, r: 0.27 },
      // The ticker board, by the back wall between the weather station and the desk.
      yahoo_finance: { x: -1.65, z: -1.45, r: 0.3 },
      // The whiteboard, by the back wall between the desk and the bookshelf.
      chart: { x: 1.08, z: -1.42, r: 0.31 },
      // The two no kiosk offers by default: the Code lab on the open floor before the weather
      // station, and the Mailbox in the front corner on the left.
      codelab: { x: -1.6, z: -0.6, r: 0.38 },
      email: { x: -2.55, z: 1.5, r: 0.27 },
    });
    expect(Object.keys(TOOL_SLOTS).sort()).toEqual([...TOOLS].sort());
    for (const id of TOOLS) {
      const { x, z, r } = TOOL_SLOTS[id];
      expect(Math.abs(x) + r, `${id} keeps off the glass along x`).toBeLessThan(FLOOR_EDGE.x);
      expect(Math.abs(z) + r, `${id} keeps off the glass along z`).toBeLessThan(FLOOR_EDGE.z);
    }
  });

  test('no two tools have one slot: the flat room draws each tool on its own', () => {
    for (const a of TOOLS) {
      for (const b of TOOLS) {
        if (a === b) continue;
        const [p, q] = [TOOL_SLOTS[a], TOOL_SLOTS[b]];
        expect(Math.hypot(p.x - q.x, p.z - q.z), `${a} and ${b}`).toBeGreaterThan(p.r + q.r);
      }
    }
    // The whiteboard's slot is clear of the desk on its left and the bookshelf on its right:
    // 0.82 and 0.45 are half their widths. And the ticker board's is clear of the desk on its
    // right, and of the weather station on its left.
    const { x, r } = TOOL_SLOTS.chart;
    expect(x - r).toBeGreaterThan(DESK.x + 0.82);
    expect(x + r).toBeLessThan(BOOKSHELF.x - 0.45);
    const ticker = TOOL_SLOTS.yahoo_finance;
    expect(ticker.x + ticker.r).toBeLessThan(DESK.x - 0.82);
    expect(ticker.x - ticker.r).toBeGreaterThan(TOOL_SLOTS.weather.x + TOOL_SLOTS.weather.r);
  });

  test('what the agent lives with stands inside the glass, on the floor', () => {
    expect(DESK).toEqual({ x: -0.35, y: FLOOR, z: -1.45 });
    expect(BOOKSHELF).toEqual({ x: 1.9, y: FLOOR, z: -1.66 });
    expect(CAB_IN).toEqual({ x: -2.5, y: FLOOR, z: 0.3, yaw: Math.PI / 2 - 0.22, s: 1 });
    expect(SWITCHYARD_AT).toEqual({ x: -0.75, y: FLOOR, z: 1.3, yaw: 0.78, s: 0.9 });
    for (const [name, p] of Object.entries({
      DESK,
      BOOKSHELF,
      CAB_IN,
      SWITCHYARD_AT,
    })) {
      expect(inside(p), `${name} stands inside`).toBe(true);
    }
    expect(inside(ROBOT_HOME)).toBe(true);
  });

  test('the guard stands outside the glass, on the pedestal, beside the door', () => {
    expect(GUARD_HOME).toEqual({ x: 3.23, y: PEDESTAL.h, z: -0.9, yaw: 0.62 });
    expect(inside(GUARD_HOME)).toBe(false);
    // Its body, 0.16 round its middle, is past the glass on the door's side and short of the
    // pedestal's edge: it stands on the ledge between them, on the pedestal's top.
    expect(GUARD_HOME.x - 0.16).toBeGreaterThan(CASE.w / 2);
    expect(GUARD_HOME.x + 0.16).toBeLessThan(PEDESTAL.w / 2);
    expect(Math.abs(GUARD_HOME.z) + 0.16).toBeLessThan(PEDESTAL.d / 2);
    expect(GUARD_HOME.y).toBe(CASE.y);
    // Beside the door's frame, 0.11 round its opening, on the side toward the back: away from
    // the lanes' trunk, which leaves the frame's front corner, and near enough to be at the door.
    const frameBack = DOOR.z - DOOR.w / 2 - 0.11;
    expect(GUARD_HOME.z + 0.24).toBeLessThan(frameBack);
    expect(frameBack - GUARD_HOME.z).toBeLessThan(0.6);
  });

  test('the cabinets, the Gateway, the Spark and the safe stand outside, on the mat', () => {
    expect(NOTES_CAB).toEqual({ x: -2.85, y: 0, z: 3.12, yaw: 0.55, s: 0.86 });
    expect(RECORDS_CAB).toEqual({ x: -1.72, y: 0, z: 3.3, yaw: 0.55, s: 0.86 });
    expect(GATEWAY).toEqual({ x: 4.75, y: 0, z: -1.55, yaw: -0.55 });
    expect(SPARK_AT).toEqual({ x: 5, y: 0, z: 0.75, yaw: 0.62 });
    expect(SAFE_AT).toEqual({ x: 4.35, y: 0, z: 2.75, yaw: -0.6 });
    for (const [name, p] of Object.entries({
      NOTES_CAB,
      RECORDS_CAB,
      GATEWAY,
      SPARK_AT,
      SAFE_AT,
    })) {
      expect(inside(p), `${name} stands outside the glass`).toBe(false);
      expect(
        Math.abs(p.x) > PEDESTAL.w / 2 || Math.abs(p.z) > PEDESTAL.d / 2,
        `${name} stands off the pedestal`,
      ).toBe(true);
    }
  });

  test('the cloud floats outside, over the glass’s top, on the door’s side', () => {
    expect(CLOUD_AT).toEqual({ x: 4.15, y: 3.55, z: -2, yaw: 0.78, s: 0.8 });
    expect(CLOUD_AT.x).toBeGreaterThan(CASE.w / 2);
    expect(CLOUD_AT.y).toBeGreaterThan(CASE.y + CASE.h - 0.5);
  });

  test('the audit camera sits on the glass’s front-left top corner', () => {
    expect(AUDIT_CAM.x).toBeCloseTo(-2.97);
    expect(AUDIT_CAM.y).toBeCloseTo(3.65);
    expect(AUDIT_CAM.z).toBeCloseTo(1.97);
    expect(AUDIT_CAM.s).toBe(1.55);
  });

  test('a request waits just inside the door, and leaves through it', () => {
    expect(CAP_WAIT).toEqual({ x: 2.83, y: 2.12, z: 0.25 });
    expect(OUTSIDE).toEqual({ x: 3.8, y: 2.35, z: 0.35 });
    // The door is in the pane on the door's side, at x = CASE.w / 2, its middle at DOOR.z.
    expect(CAP_WAIT.x).toBeLessThan(CASE.w / 2);
    expect(OUTSIDE.x).toBeGreaterThan(CASE.w / 2);
    expect(Math.abs(CAP_WAIT.z - DOOR.z)).toBeLessThan(DOOR.w / 2);
    expect(Math.abs(OUTSIDE.z - DOOR.z)).toBeLessThan(DOOR.w / 2);
  });

  test('the drop box stands on the mat in front of the pedestal, between the records and the safe', () => {
    expect(DROPBOX_AT).toEqual({ x: 0.6, y: 0, z: 3.45 });
    // In front of the pedestal's front edge, with room behind it for its lid to swing back.
    expect(DROPBOX_AT.z - 0.5).toBeGreaterThan(PEDESTAL.d / 2);
    expect(DROPBOX_AT.x).toBeGreaterThan(RECORDS_CAB.x);
    expect(DROPBOX_AT.x).toBeLessThan(SAFE_AT.x);
    // At least 0.6 clear of each, by the circles round their footprints: the box's own, 0.84 by
    // 0.8 with its lid open; the cabinet's with its name board, 0.96 by 0.66 at 0.86 of its size;
    // the safe's with its dial, 0.86 by 0.9.
    const reach = {
      box: Math.hypot(0.42, 0.5),
      cabinet: 0.86 * Math.hypot(0.48, 0.36),
      safe: Math.hypot(0.43, 0.5),
    };
    const apart = (a: { x: number; z: number }, b: { x: number; z: number }) =>
      Math.hypot(a.x - b.x, a.z - b.z);
    expect(apart(DROPBOX_AT, RECORDS_CAB) - reach.box - reach.cabinet).toBeGreaterThanOrEqual(0.6);
    expect(apart(DROPBOX_AT, SAFE_AT) - reach.box - reach.safe).toBeGreaterThanOrEqual(0.6);
  });

  test('the frame’s points reach round all that stands round the pedestal, and over the glass', () => {
    expect(FRAME_POINTS.every((p) => p.length === 3 && p.every(Number.isFinite))).toBe(true);
    const [xs, ys, zs] = [0, 1, 2].map((i) => FRAME_POINTS.map((p) => p[i]));
    // The notes cabinet's far side on the left, and the Gateway's tower and name board on the
    // door's side; the cloud at the back, and the drop box in front.
    expect(Math.min(...xs)).toBeLessThan(NOTES_CAB.x - 0.3);
    expect(Math.max(...xs)).toBeGreaterThan(GATEWAY.x + 0.5);
    expect(Math.min(...zs)).toBeLessThan(CLOUD_AT.z - 0.2);
    expect(Math.max(...zs)).toBeGreaterThan(DROPBOX_AT.z + 0.2);
    // From the mat up past the glass's top, to the cloud's.
    expect(Math.min(...ys)).toBe(0);
    expect(Math.max(...ys)).toBeGreaterThan(CLOUD_AT.y + 0.3);
    // The glass's four top corners and the pedestal's two front ones are among them.
    for (const x of [-1, 1]) {
      for (const z of [-1, 1]) {
        const corner = [(x * CASE.w) / 2, CASE.y + CASE.h + CASE.t, (z * CASE.d) / 2];
        expect(FRAME_POINTS).toContainEqual(corner);
      }
      expect(FRAME_POINTS).toContainEqual([(x * PEDESTAL.w) / 2, 0, PEDESTAL.d / 2]);
    }
    // The Gateway's name board, turned to face the camera, reaches past its tower at the top.
    expect(FRAME_POINTS.some(([x, y]) => x > GATEWAY.x + 0.45 && y > 1.9)).toBe(true);
    // The Spark and the safe, to their far corners.
    expect(
      FRAME_POINTS.some(([x, , z]) => x > SPARK_AT.x + 0.5 && Math.abs(z - SPARK_AT.z) < 1),
    ).toBe(true);
    expect(FRAME_POINTS.some(([x, y, z]) => y === 0 && z > SAFE_AT.z + 0.5 && x > 4)).toBe(true);
  });
});
