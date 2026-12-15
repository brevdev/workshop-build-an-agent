import { describe, expect, test } from 'vitest';
import {
  EL_MAX,
  EL_MIN,
  HOME,
  isHome,
  mixLook,
  PAN_MAX,
  panned,
  turned,
  ZOOM_MAX,
  ZOOM_MIN,
  zoomed,
} from './look';

// The room's own view looks from 0.58 up (layout.ts, EL).
const VIEW_EL = 0.58;

describe('the attendee’s look', () => {
  test('starts home, and a turn, a zoom or a shift takes it away', () => {
    expect(isHome(HOME)).toBe(true);
    expect(isHome(turned(HOME, 0.3, 0, VIEW_EL))).toBe(false);
    expect(isHome(zoomed(HOME, 0.8))).toBe(false);
    expect(isHome(panned(HOME, 0.5, 0))).toBe(false);
    // As near as makes no difference is home: what a way home ends at.
    expect(isHome({ az: 1e-4, el: -1e-4, zoom: 1 + 1e-4, dx: 0, dz: 1e-4 })).toBe(true);
  });

  test('turns the shorter way round, and never under the floor or straight down', () => {
    const round = turned(HOME, 2 * Math.PI + 0.25, 0, VIEW_EL);
    expect(round.az).toBeCloseTo(0.25);
    // Down as far as it goes: the camera stays EL_MIN up from the floor.
    const low = turned(HOME, 0, -5, VIEW_EL);
    expect(VIEW_EL + low.el).toBeCloseTo(EL_MIN);
    // And up as far as it goes.
    const high = turned(HOME, 0, 5, VIEW_EL);
    expect(VIEW_EL + high.el).toBeCloseTo(EL_MAX);
    // A step within the bounds is taken whole.
    expect(turned(HOME, 0, 0.2, VIEW_EL).el).toBeCloseTo(0.2);
  });

  test('zooms between its bounds, by a factor each step', () => {
    expect(zoomed(HOME, 0.8).zoom).toBeCloseTo(0.8);
    expect(zoomed(zoomed(HOME, 0.8), 0.5).zoom).toBeCloseTo(ZOOM_MIN);
    expect(zoomed(HOME, 10).zoom).toBeCloseTo(ZOOM_MAX);
    expect(zoomed(HOME, 1)).toEqual(HOME);
  });

  test('shifts across the floor, so far each way', () => {
    expect(panned(HOME, 0.5, -0.25)).toEqual({ ...HOME, dx: 0.5, dz: -0.25 });
    expect(panned(HOME, 100, -100)).toEqual({ ...HOME, dx: PAN_MAX, dz: -PAN_MAX });
  });

  test('the way home runs the shorter way round, and ends home', () => {
    const away = { az: 3, el: 0.2, zoom: 0.7, dx: 1, dz: -1 };
    const half = mixLook(away, HOME, 0.5);
    expect(half.az).toBeCloseTo(1.5);
    expect(half.el).toBeCloseTo(0.1);
    expect(half.zoom).toBeCloseTo(0.85);
    expect(half.dx).toBeCloseTo(0.5);
    expect(half.dz).toBeCloseTo(-0.5);
    expect(mixLook(away, HOME, 1)).toEqual(HOME);
    // From past half a turn, home is the other way round.
    expect(mixLook({ ...HOME, az: -3 }, HOME, 0.5).az).toBeCloseTo(-1.5);
  });
});
