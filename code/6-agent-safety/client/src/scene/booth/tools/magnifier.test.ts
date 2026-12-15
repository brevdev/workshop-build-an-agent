import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { alone, drawNothing } from '../../../test/boothTools';
import { buildMagnifier } from './magnifier';

beforeEach(() => {
  drawNothing();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('the magnifier', () => {
  test('its lens lights in half a second while the agent searches, and shimmers', () => {
    const { tool, run } = alone(buildMagnifier);
    expect(tool.lens.emissiveIntensity).toBe(0);
    tool.use();
    run(250);
    expect(tool.lens.emissiveIntensity).toBeGreaterThan(0.5);
    expect(run(250)).toBe(true);
    // Lit, between three and five, as its shimmer has it.
    const seen = new Set<number>();
    for (let i = 0; i < 40; i++) {
      run(10);
      seen.add(tool.lens.emissiveIntensity);
      expect(tool.lens.emissiveIntensity).toBeGreaterThanOrEqual(3);
      expect(tool.lens.emissiveIntensity).toBeLessThanOrEqual(5);
    }
    expect(seen.size).toBeGreaterThan(10);
  });

  test('the results put it out in 700 ms, in a burst of sparks before the lens', () => {
    const { tool, run, sparks } = alone(buildMagnifier);
    tool.use();
    run(600);
    tool.result({ kind: 'search' });
    expect(sparks.map((s) => s.n)).toEqual([10]);
    // Before the glass, which is 0.9 up its stand.
    expect(sparks[0].at.y).toBeGreaterThan(0.85);
    expect(sparks[0].at.z).toBeGreaterThan(0.05);
    run(350);
    expect(tool.lens.emissiveIntensity).toBeGreaterThan(0);
    // The call's end, which comes after its result, does not start the fade again.
    tool.idle();
    run(350);
    expect(tool.lens.emissiveIntensity).toBe(0);
    expect(run(20)).toBe(false);
  });

  test('a search with no results goes dark too, with no sparks', () => {
    const { tool, run, sparks } = alone(buildMagnifier);
    tool.use();
    run(600);
    tool.idle();
    run(700);
    expect(tool.lens.emissiveIntensity).toBe(0);
    expect(sparks).toEqual([]);
    expect(run(20)).toBe(false);
  });

  test('with calm motion it is lit at once, steady, and dark at once', () => {
    const { tool, run } = alone(buildMagnifier, true);
    tool.use();
    expect(tool.lens.emissiveIntensity).toBeCloseTo(4);
    expect(run(100)).toBe(false);
    expect(tool.lens.emissiveIntensity).toBeCloseTo(4);
    tool.result({ kind: 'search' });
    expect(tool.lens.emissiveIntensity).toBe(0);
  });

  test('as new it is dark', () => {
    const { tool, run } = alone(buildMagnifier);
    tool.use();
    run(300);
    tool.clear();
    expect(tool.lens.emissiveIntensity).toBe(0);
    expect(run(20)).toBe(false);
  });

  test('results that come just after the call’s end still burst from the lit lens', () => {
    const { tool, run, sparks } = alone(buildMagnifier);
    tool.use();
    run(600);
    // The call's end and its results, the wrong way round: the lens has only begun to go dark.
    tool.idle();
    tool.result({ kind: 'search' });
    expect(sparks.map((s) => s.n)).toEqual([10]);
    run(700);
    expect(tool.lens.emissiveIntensity).toBe(0);
    expect(run(20)).toBe(false);
  });

  test('results that come once the lens is dark show nothing', () => {
    const { tool, run, sparks } = alone(buildMagnifier);
    // With no call in sight, and long after one ended.
    tool.result({ kind: 'search' });
    tool.use();
    run(600);
    tool.idle();
    run(700);
    tool.result({ kind: 'search' });
    expect(sparks).toEqual([]);
    expect(tool.lens.emissiveIntensity).toBe(0);
    expect(run(20)).toBe(false);
  });

  test('results that come in the same tick as their call still burst from the lens', () => {
    const { tool, run, sparks } = alone(buildMagnifier);
    // The lens has not had a frame to light in: it is lighting, and that is enough.
    tool.use();
    tool.result({ kind: 'search' });
    expect(sparks.map((s) => s.n)).toEqual([10]);
    run(700);
    expect(tool.lens.emissiveIntensity).toBe(0);
    expect(run(20)).toBe(false);
  });
});
