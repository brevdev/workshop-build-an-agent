import { describe, expect, test } from 'vitest';
import { QualityGovernor, type QualityStep, WARM_UP_MS, WINDOW_MS } from './quality';

// Frames for `forMs` of drawing, as the loop reports them: `ms` each, or a pattern of lengths over
// and over; the answer to the last.
function frames(governor: QualityGovernor, ms: number | number[], forMs: number) {
  const pattern = typeof ms === 'number' ? [ms] : ms;
  let answer = { step: 0 as QualityStep, fallback: false };
  for (let spent = 0, i = 0; spent < forMs; i += 1) {
    const length = pattern[i % pattern.length];
    answer = governor.frame(length);
    spent += length;
  }
  return answer;
}

describe('QualityGovernor', () => {
  test('holds at a fast window', () => {
    const governor = new QualityGovernor(0, true);

    expect(frames(governor, 16, WINDOW_MS)).toEqual({ step: 0, fallback: false });
  });

  test('steps down one step after a slow window', () => {
    const governor = new QualityGovernor(0, true);

    expect(frames(governor, 25, WINDOW_MS)).toEqual({ step: 1, fallback: false });
  });

  // On a 60 Hz screen a room a little over its budget misses the refresh now and then: most frames
  // take one refresh, 16.7 ms, and the late ones two, 33.3 ms. Its typical frame looks like 60 fps,
  // and none is below 30 fps, but it draws 45 or 48 frames a second.
  test.each([
    ['one frame in three', [16.7, 16.7, 33.3]],
    ['one frame in four', [16.7, 16.7, 16.7, 33.3]],
  ])('steps down on a 60 Hz screen that misses the refresh on %s', (_, pattern) => {
    const governor = new QualityGovernor(0, true);

    expect(frames(governor, pattern, WINDOW_MS)).toEqual({ step: 1, fallback: false });
  });

  test('steps down when the window spent over a second below 30 fps', () => {
    const governor = new QualityGovernor(0, true);

    // 0.9 s at 62.5 fps, then 1.1 s at 25 fps.
    frames(governor, 16, 900);
    expect(frames(governor, 40, 1100)).toEqual({ step: 1, fallback: false });
  });

  test('steps down for over a second below 30 fps even when the window keeps its rate', () => {
    const governor = new QualityGovernor(0, true);

    // 0.9 s at 100 fps, then 1.1 s at 25 fps: 59 frames a second over the window.
    frames(governor, 10, 900);
    expect(frames(governor, 40, 1100)).toEqual({ step: 1, fallback: false });
  });

  test('a stutter under a second, in a window that keeps its rate, holds', () => {
    const governor = new QualityGovernor(0, true);

    // 1.6 s at 62.5 fps, then 0.4 s at 25 fps: 56 frames a second over the window.
    frames(governor, 16, 1600);
    expect(frames(governor, 40, 400)).toEqual({ step: 0, fallback: false });
  });

  test('one long frame, such as a shader compiling, holds', () => {
    const governor = new QualityGovernor(0, true);

    governor.frame(800);
    expect(frames(governor, 16, WINDOW_MS)).toEqual({ step: 0, fallback: false });
  });

  // The slowest few of a window's frames are left out of its rate: a stall or two, as when a block
  // first drops in and its shaders compile, or a quality step recompiles them, costs no step.
  test.each([
    ['two 300 ms stalls', [300, 300]],
    ['three 200 ms stalls', [200, 200, 200]],
  ])('%s among 60 fps frames hold', (_, stalls) => {
    const governor = new QualityGovernor(0, true);

    for (const ms of stalls) governor.frame(ms);
    expect(frames(governor, 16.7, WINDOW_MS)).toEqual({ step: 0, fallback: false });
  });

  test('stalls spread over a window hold as well as stalls together', () => {
    const governor = new QualityGovernor(0, true);

    // 60 fps, with a 300 ms stall a third and two thirds of the way through.
    const pattern = [...Array<number>(28).fill(16.7), 300, ...Array<number>(28).fill(16.7), 300];
    expect(frames(governor, pattern, WINDOW_MS)).toEqual({ step: 0, fallback: false });
  });

  test('more stalls than the few left out, as when shaders compile one after another, step down', () => {
    const governor = new QualityGovernor(0, true);

    for (let i = 0; i < 10; i += 1) governor.frame(100);
    expect(frames(governor, 16.7, WINDOW_MS)).toEqual({ step: 1, fallback: false });
  });

  test('steps down one step per window, in order', () => {
    const governor = new QualityGovernor(0, true);

    expect(frames(governor, 30, WINDOW_MS).step).toBe(1);
    expect(frames(governor, 30, WINDOW_MS).step).toBe(2);
    expect(frames(governor, 30, WINDOW_MS).step).toBe(3);
    expect(frames(governor, 30, WINDOW_MS).step).toBe(4);
    expect(frames(governor, 30, WINDOW_MS)).toEqual({ step: 4, fallback: false });
  });

  test('falls back at the last step below 24 fps', () => {
    const governor = new QualityGovernor(4, true);

    expect(frames(governor, 50, WINDOW_MS)).toEqual({ step: 4, fallback: true });
  });

  test('does not fall back before the last step', () => {
    const governor = new QualityGovernor(3, true);

    expect(frames(governor, 50, WINDOW_MS)).toEqual({ step: 4, fallback: false });
  });

  test('never falls back when not governed', () => {
    const governor = new QualityGovernor(3, false);

    expect(frames(governor, 500, 5 * WINDOW_MS)).toEqual({ step: 3, fallback: false });
  });

  test('never steps back up', () => {
    const governor = new QualityGovernor(0, true);

    frames(governor, 25, WINDOW_MS);
    expect(frames(governor, 8, 3 * WINDOW_MS)).toEqual({ step: 1, fallback: false });
  });

  // The room's first seconds, as a browser on the GPU drew them (the browser tests' finding 5):
  // its first second at 32 fps, as it loads and compiles what it first shows, with one hold of
  // about 200 ms in it as the builder's pictures of the tools are drawn; then 60 fps.
  function firstSeconds(governor: QualityGovernor) {
    frames(governor, 31, 1000);
    governor.frame(200);
    return frames(governor, 16.7, 2 * WINDOW_MS);
  }

  test('with no warm-up, a first second at 32 fps and one hold cost the room a step for good', () => {
    // The governor as it was: what the room met at the plain address.
    expect(firstSeconds(new QualityGovernor(0, true))).toEqual({ step: 1, fallback: false });
  });

  test('the room’s first two seconds are a warm-up, which no ruling counts', () => {
    expect(WARM_UP_MS).toBe(2000);
    expect(firstSeconds(new QualityGovernor(0, true, WARM_UP_MS))).toEqual({
      step: 0,
      fallback: false,
    });
    // However slow they are: two seconds at 4 fps, then a room that keeps up.
    const stalled = new QualityGovernor(0, true, WARM_UP_MS);
    frames(stalled, 250, WARM_UP_MS);
    expect(frames(stalled, 16.7, 3 * WINDOW_MS)).toEqual({ step: 0, fallback: false });
  });

  test('a machine that cannot keep up still steps down, a window after its warm-up, and a window at a time from then', () => {
    const governor = new QualityGovernor(0, true, WARM_UP_MS);
    // 40 fps throughout.
    expect(frames(governor, 25, WARM_UP_MS).step).toBe(0);
    expect(frames(governor, 25, WINDOW_MS - 25).step).toBe(0);
    expect(governor.frame(25).step).toBe(1);
    expect(frames(governor, 25, WINDOW_MS).step).toBe(2);
  });

  test('the frame that runs over the warm-up’s end is the warm-up’s: the first window starts after it', () => {
    const governor = new QualityGovernor(0, true, WARM_UP_MS);
    frames(governor, 16.7, WARM_UP_MS - 100);
    // A hold that began inside the warm-up and ended a second after it.
    governor.frame(1100);
    governor.frame(1100);
    // The second is the window's: over a second below 30 fps costs the step, as ever.
    expect(frames(governor, 16.7, WINDOW_MS).step).toBe(1);
    const other = new QualityGovernor(0, true, WARM_UP_MS);
    frames(other, 16.7, WARM_UP_MS - 100);
    other.frame(1100);
    expect(frames(other, 16.7, 2 * WINDOW_MS).step).toBe(0);
  });

  test('a room that is not governed has no warm-up to speak of: it never moves', () => {
    const governor = new QualityGovernor(2, false, WARM_UP_MS);
    expect(frames(governor, 500, 5 * WINDOW_MS)).toEqual({ step: 2, fallback: false });
  });
});
