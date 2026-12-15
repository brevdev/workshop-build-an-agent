// The scene's animations, timed by the clock and not by frames, so that each ends on time however
// few frames the machine draws: a dropped frame catches up (mockup 323–338).

export type Ease = (k: number) => number;

// The mockup's curves.
export const EASE = {
  lin: (k: number) => k,
  inQ: (k: number) => k * k,
  inC: (k: number) => k * k * k,
  outC: (k: number) => 1 - Math.pow(1 - k, 3),
  outQ: (k: number) => 1 - (1 - k) * (1 - k),
  io: (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2),
  // Overshoots by `s` and settles back, as a thing dropped in place does.
  back:
    (s = 1.7): Ease =>
    (k: number) =>
      1 + (s + 1) * Math.pow(k - 1, 3) + s * Math.pow(k - 1, 2),
};

export type TweenOptions = {
  // Linear unless given.
  ease?: Ease;
  // What cancel(owner) stops: a part, or one of its objects.
  owner?: unknown;
  // ms to wait before it starts.
  delay?: number;
  onDone?: () => void;
  // Each step, eased (e) and as time (k), both 0 to 1: for what a value cannot say, such as a
  // wobble that dies away.
  onUpdate?: (e: number, k: number) => void;
};

// The numeric properties of T, each optional.
type NumbersOf<T> = { [K in keyof T]?: T[K] extends number ? number : never };

type Tween = {
  target: Record<string, number>;
  to: Record<string, number>;
  // The target's values as the tween started, taken at its first step.
  from: Record<string, number> | null;
  t0: number;
  ms: number;
  ease: Ease;
  owner: unknown;
  onDone?: () => void;
  onUpdate?: (e: number, k: number) => void;
};

// How many rounds settle() runs, each ending the tweens that the round before started: enough for
// any sequence of steps, and a stop for an animation that starts itself again forever.
const SETTLE_ROUNDS = 32;

export class Tweens {
  private tweens: Tween[] = [];
  private readonly clock: () => number;

  constructor(clock: () => number = () => performance.now()) {
    this.clock = clock;
  }

  // Moves the target's numeric properties to `props` over `ms`, from wherever they are when it
  // starts.
  to<T extends object>(
    target: T,
    props: NumbersOf<T>,
    ms: number,
    options: TweenOptions = {},
  ): void {
    this.tweens.push({
      target: target as Record<string, number>,
      to: props as Record<string, number>,
      from: null,
      t0: this.clock() + (options.delay ?? 0),
      ms,
      ease: options.ease ?? EASE.lin,
      owner: options.owner,
      onDone: options.onDone,
      onUpdate: options.onUpdate,
    });
  }

  // Runs fn once, `ms` from now, on the scene's clock.
  after(ms: number, fn: () => void, owner?: unknown): void {
    this.to({}, {}, 0, { delay: ms, onDone: fn, owner });
  }

  // Stops the owner's tweens where they are, without their onDone. A tween with no owner cannot
  // be cancelled.
  cancel(owner: unknown): void {
    if (owner === undefined) return;
    this.tweens = this.tweens.filter((tween) => tween.owner !== owner);
  }

  // Steps every tween that has started to `now`, the clock's time. True while one runs, counting
  // one that a tween's end started just now, a little after the frame's `now`; one that waits to
  // start does not count, and nextStart() says when it will.
  update(now: number): boolean {
    for (const tween of [...this.tweens]) {
      if (!this.tweens.includes(tween) || now < tween.t0) continue;
      this.step(tween, tween.ms > 0 ? Math.min(1, (now - tween.t0) / tween.ms) : 1);
    }
    const due = Math.max(now, this.clock());
    return this.tweens.some((tween) => tween.t0 <= due);
  }

  // When the next tween that waits will start, or null when none waits: what the world wakes its
  // loop for, rather than drawing frames in which nothing moves.
  nextStart(): number | null {
    if (this.tweens.length === 0) return null;
    return Math.min(...this.tweens.map((tween) => tween.t0));
  }

  // Ends every tween now, at its end value, in the order they would have ended, with their onDone.
  settle(): void {
    for (let round = 0; round < SETTLE_ROUNDS && this.tweens.length > 0; round += 1) {
      const ending = [...this.tweens].sort((a, b) => a.t0 + a.ms - (b.t0 + b.ms));
      for (const tween of ending) if (this.tweens.includes(tween)) this.step(tween, 1);
    }
  }

  private step(tween: Tween, k: number): void {
    const { target, to } = tween;
    if (tween.from === null) {
      tween.from = {};
      for (const key of Object.keys(to)) tween.from[key] = target[key];
    }
    const e = tween.ease(k);
    for (const key of Object.keys(to)) {
      target[key] = k >= 1 ? to[key] : tween.from[key] + (to[key] - tween.from[key]) * e;
    }
    tween.onUpdate?.(e, k);
    if (k < 1) return;
    this.tweens = this.tweens.filter((other) => other !== tween);
    tween.onDone?.();
  }
}
