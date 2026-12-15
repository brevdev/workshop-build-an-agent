import { describe, expect, test } from 'vitest';
import { Loop } from './loop';

// A browser's frames, run by hand: requestAnimationFrame keeps the callback, and frame(t) runs the
// ones waiting, as the browser would at time t.
function frames() {
  let next = 1;
  const waiting = new Map<number, FrameRequestCallback>();
  return {
    raf: (cb: FrameRequestCallback) => {
      waiting.set(next, cb);
      return next++;
    },
    caf: (id: number) => {
      waiting.delete(id);
    },
    waiting: () => waiting.size,
    frame: (t: number) => {
      const due = [...waiting.values()];
      waiting.clear();
      for (const cb of due) cb(t);
    },
  };
}

// A loop whose draw says it still moves for `moving` frames, recording what it is told.
function loopOn(browser: ReturnType<typeof frames>, moving = 0) {
  const drawn: { now: number; dt: number }[] = [];
  const lengths: number[] = [];
  const loop = new Loop(
    (now, dt) => {
      drawn.push({ now, dt });
      return drawn.length <= moving;
    },
    (ms) => lengths.push(ms),
    browser.raf,
    browser.caf,
  );
  return { loop, drawn, lengths };
}

describe('Loop', () => {
  test('draws nothing until it is woken', () => {
    const browser = frames();
    const { drawn } = loopOn(browser);

    browser.frame(16);

    expect(drawn).toEqual([]);
    expect(browser.waiting()).toBe(0);
  });

  test('draws once on wake and stops when nothing moves', () => {
    const browser = frames();
    const { loop, drawn, lengths } = loopOn(browser);

    loop.wake();
    loop.wake();
    expect(browser.waiting()).toBe(1);
    browser.frame(100);

    expect(drawn).toEqual([{ now: 100, dt: 0 }]);
    expect(lengths).toEqual([]);
    expect(browser.waiting()).toBe(0);
  });

  test('keeps drawing while draw returns true', () => {
    const browser = frames();
    const { loop, drawn, lengths } = loopOn(browser, 2);

    loop.wake();
    browser.frame(100);
    browser.frame(116);
    browser.frame(150);
    browser.frame(166);

    expect(drawn).toEqual([
      { now: 100, dt: 0 },
      { now: 116, dt: 16 },
      { now: 150, dt: 34 },
    ]);
    // Each frame's length, from the one before: the first after a wake has none.
    expect(lengths).toEqual([16, 34]);
    expect(browser.waiting()).toBe(0);
  });

  test('the gap while it idled is not a frame', () => {
    const browser = frames();
    const { loop, drawn, lengths } = loopOn(browser);

    loop.wake();
    browser.frame(100);
    loop.wake();
    browser.frame(5000);

    expect(drawn.map((d) => d.dt)).toEqual([0, 0]);
    expect(lengths).toEqual([]);
  });

  test('a long frame tells its length, but moves things at most 100 ms', () => {
    const browser = frames();
    const { loop, drawn, lengths } = loopOn(browser, 1);

    loop.wake();
    browser.frame(100);
    browser.frame(900);

    expect(drawn.map((d) => d.dt)).toEqual([0, 100]);
    expect(lengths).toEqual([800]);
  });

  test('draws nothing while paused', () => {
    const browser = frames();
    const { loop, drawn } = loopOn(browser, 10);

    loop.wake();
    loop.pause();
    expect(browser.waiting()).toBe(0);
    loop.wake();
    browser.frame(100);
    expect(drawn).toEqual([]);

    loop.resume();
    browser.frame(5000);
    expect(drawn).toEqual([{ now: 5000, dt: 0 }]);
  });

  test('resumes only when something waits to be drawn', () => {
    const browser = frames();
    const { loop } = loopOn(browser);

    loop.pause();
    loop.resume();

    expect(browser.waiting()).toBe(0);
  });

  test('a woken frame drawn while drawing goes on', () => {
    const browser = frames();
    const drawn: number[] = [];
    const loop = new Loop(
      (now) => {
        drawn.push(now);
        if (drawn.length === 1) loop.wake();
        return false;
      },
      () => {},
      browser.raf,
      browser.caf,
    );

    loop.wake();
    browser.frame(100);
    browser.frame(116);
    browser.frame(132);

    expect(drawn).toEqual([100, 116]);
  });

  test('draws nothing once stopped', () => {
    const browser = frames();
    const { loop, drawn } = loopOn(browser, 10);

    loop.wake();
    loop.stop();
    loop.wake();
    loop.resume();
    browser.frame(100);

    expect(drawn).toEqual([]);
    expect(browser.waiting()).toBe(0);
  });
});
