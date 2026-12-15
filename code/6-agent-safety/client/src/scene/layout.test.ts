import { describe, expect, test } from 'vitest';
import { CAMERA, DOOR, OUTSIDE, PEDESTAL, ROOM } from './layout';

// Inside the glass, on the floor plan: the room's width along x and its depth along z.
function inside(p: { x: number; z: number }): boolean {
  return Math.abs(p.x) < ROOM.w / 2 && Math.abs(p.z) < ROOM.d / 2;
}

describe('layout', () => {
  test('the drop box stands outside the room', () => {
    const box = OUTSIDE.dropBox;

    expect(inside(box)).toBe(false);
    // On the desk mat, off the pedestal, on the side away from the door.
    expect(box.y).toBe(0);
    expect(Math.abs(box.x) > PEDESTAL.w / 2 || Math.abs(box.z) > PEDESTAL.d / 2).toBe(true);
    expect(Math.sign(box.x)).toBe(-Math.sign(DOOR.x));
  });

  test('the camera looks down at the whole room from the front and the door’s side', () => {
    const { pos, look } = CAMERA.room;
    expect([...pos, ...look].every(Number.isFinite)).toBe(true);
    expect(pos[1]).toBeGreaterThan(look[1] + 5);
    expect(pos[0]).toBeGreaterThan(look[0]);
    expect(pos[2]).toBeGreaterThan(look[2]);
  });

  test('the view keeps the mockup’s distance, 7% closer', () => {
    const { pos, look } = CAMERA.room;
    const dist = Math.hypot(pos[0] - look[0], pos[1] - look[1], pos[2] - look[2]);

    expect(dist).toBeCloseTo(22.2 * 0.93);
  });
});
