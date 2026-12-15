import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { alone, drawNothing } from '../../../test/boothTools';
import { buildMailbox } from './mailbox';

beforeEach(() => {
  drawNothing();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('the mailbox', () => {
  test('its door drops open as the agent posts, and shuts again', () => {
    const { tool, run } = alone(buildMailbox);
    tool.use();
    run(240);
    expect(tool.door.rotation.x).toBeCloseTo(1);
    run(380);
    expect(tool.door.rotation.x).toBeCloseTo(1);
    run(150);
    expect(tool.door.rotation.x).toBeGreaterThan(0);
    expect(tool.door.rotation.x).toBeLessThan(1);
    run(150);
    expect(tool.door.rotation.x).toBeCloseTo(0);
    expect(run(20)).toBe(false);
    // Posting raises no flag.
    expect(tool.flag.rotation.x).toBe(0);
  });

  test('its flag goes up only for mail that was sent', () => {
    const { tool, run, sparks } = alone(buildMailbox);
    tool.result({ kind: 'search' });
    tool.idle();
    run(600);
    expect(tool.flag.rotation.x).toBe(0);
    expect(sparks).toEqual([]);

    tool.result({ kind: 'sent' });
    expect(sparks.map((s) => s.n)).toEqual([10]);
    run(260);
    // A little past the quarter turn, and back to it.
    run(260);
    expect(tool.flag.rotation.x).toBeCloseTo(-Math.PI / 2);
    expect(run(20)).toBe(false);
  });

  test('with calm motion the door stays shut, and the flag is up at once', () => {
    const { tool, run } = alone(buildMailbox, true);
    tool.use();
    expect(run(100)).toBe(false);
    expect(tool.door.rotation.x).toBe(0);
    tool.result({ kind: 'sent' });
    expect(tool.flag.rotation.x).toBeCloseTo(-Math.PI / 2);
  });

  test('as new its door is shut and its flag is down', () => {
    const { tool, run } = alone(buildMailbox);
    tool.use();
    tool.result({ kind: 'sent' });
    run(200);
    tool.clear();
    expect(tool.door.rotation.x).toBe(0);
    expect(tool.flag.rotation.x).toBe(0);
    expect(run(700)).toBe(false);
    expect(tool.door.rotation.x).toBe(0);
  });
});
