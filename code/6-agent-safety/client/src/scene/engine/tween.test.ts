import { describe, expect, test } from 'vitest';
import { EASE, Tweens } from './tween';

// Tweens on a clock the test sets, starting at 1 s.
function onAClock() {
  const clock = { now: 1000 };
  return { clock, tweens: new Tweens(() => clock.now) };
}

describe('Tweens', () => {
  test('a tween reaches its end value at its time', () => {
    const { tweens } = onAClock();
    const target = { v: 0 };
    tweens.to(target, { v: 10 }, 100);

    expect(tweens.update(1050)).toBe(true);
    expect(target.v).toBe(5);
    expect(tweens.update(1100)).toBe(false);
    expect(target.v).toBe(10);
  });

  test('eases by the curve it is given', () => {
    const { tweens } = onAClock();
    const target = { v: 0 };
    tweens.to(target, { v: 10 }, 100, { ease: EASE.inQ });

    tweens.update(1050);

    expect(target.v).toBe(2.5);
  });

  test('settle ends every tween and runs onDone', () => {
    const { tweens } = onAClock();
    const a = { v: 0 };
    const b = { x: 1, y: 1 };
    const done: string[] = [];
    tweens.to(a, { v: 10 }, 300, { onDone: () => done.push('a') });
    tweens.to(b, { x: 3, y: -1 }, 900, { delay: 500, onDone: () => done.push('b') });
    tweens.after(2000, () => done.push('c'));

    tweens.settle();

    expect(a.v).toBe(10);
    expect(b).toEqual({ x: 3, y: -1 });
    expect(done).toEqual(['a', 'b', 'c']);
    expect(tweens.update(1000)).toBe(false);
    expect(tweens.nextStart()).toBeNull();
  });

  test('settle also ends the tweens that an onDone starts', () => {
    const { tweens } = onAClock();
    const door = { angle: 0 };
    tweens.to(door, { angle: 1 }, 240, {
      onDone: () => tweens.to(door, { angle: 0 }, 520),
    });

    tweens.settle();

    expect(door.angle).toBe(0);
  });

  test('cancel stops only its owner’s tweens', () => {
    const { tweens } = onAClock();
    const door = { v: 0 };
    const guard = { v: 0 };
    const done: string[] = [];
    tweens.to(door, { v: 1 }, 100, { owner: 'door', onDone: () => done.push('door') });
    tweens.after(50, () => done.push('door later'), 'door');
    tweens.to(guard, { v: 1 }, 100, { owner: 'guard', onDone: () => done.push('guard') });

    tweens.cancel('door');
    tweens.update(1200);

    expect(door.v).toBe(0);
    expect(guard.v).toBe(1);
    expect(done).toEqual(['guard']);
  });

  test('a dropped frame catches up', () => {
    const { tweens } = onAClock();
    const target = { v: 0 };
    let ended = false;
    tweens.to(target, { v: 10 }, 300, { onDone: () => (ended = true) });

    expect(tweens.update(2000)).toBe(false);
    expect(target.v).toBe(10);
    expect(ended).toBe(true);
  });

  test('a tween started as another ends keeps the frames coming', () => {
    const { clock, tweens } = onAClock();
    const door = { angle: 0 };
    tweens.to(door, { angle: 1 }, 50, {
      onDone: () => tweens.to(door, { angle: 0 }, 500),
    });

    // The frame began at 1050; by the time the first tween ends in it, the clock reads 1060.
    clock.now = 1060;

    expect(tweens.update(1050)).toBe(true);
  });

  test('a tween that waits does not run, and says when it starts', () => {
    const { tweens } = onAClock();
    const target = { v: 0 };
    tweens.to(target, { v: 10 }, 100, { delay: 4000 });
    tweens.after(2500, () => {});

    expect(tweens.update(1100)).toBe(false);
    expect(target.v).toBe(0);
    expect(tweens.nextStart()).toBe(3500);
  });

  test('a tween starts from where its target is when it starts, not when it was made', () => {
    const { tweens } = onAClock();
    const target = { v: 0 };
    tweens.to(target, { v: 10 }, 100, { delay: 100 });
    target.v = 6;

    tweens.update(1150);

    expect(target.v).toBe(8);
  });

  test('after runs its function at its time, once', () => {
    const { tweens } = onAClock();
    let calls = 0;
    tweens.after(200, () => (calls += 1));

    tweens.update(1100);
    expect(calls).toBe(0);
    tweens.update(1200);
    tweens.update(1300);
    expect(calls).toBe(1);
  });

  test('onUpdate sees each step, eased, for what a value cannot say', () => {
    const { tweens } = onAClock();
    const seen: number[] = [];
    tweens.to({}, {}, 100, { onUpdate: (k) => seen.push(k) });

    tweens.update(1000);
    tweens.update(1050);
    tweens.update(1100);

    expect(seen).toEqual([0, 0.5, 1]);
  });
});

describe('EASE', () => {
  test('every curve starts at 0 and ends at 1', () => {
    const curves = [EASE.lin, EASE.inQ, EASE.inC, EASE.outC, EASE.outQ, EASE.io, EASE.back(2.2)];
    for (const ease of curves) {
      expect(ease(0)).toBeCloseTo(0);
      expect(ease(1)).toBeCloseTo(1);
    }
  });
});
