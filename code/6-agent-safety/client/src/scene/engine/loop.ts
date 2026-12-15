// The frame loop, which draws only when there is something to draw: a frame once woken, and on
// for as long as the drawing says something still moves. Nothing renders when nothing moves.

// The most a frame moves things by, in ms: after a long frame, a hitch or a slow machine, the
// scene catches up by the clock rather than leaping.
const MAX_DT = 100;

export class Loop {
  private readonly draw: (now: number, dt: number) => boolean;
  private readonly onFrame: (ms: number) => void;
  private readonly raf: (cb: FrameRequestCallback) => number;
  private readonly caf: (id: number) => void;
  // The frame asked for, if any.
  private handle: number | null = null;
  // The last frame's time, while frames follow one another; null once the loop has idled.
  private last: number | null = null;
  private paused = false;
  private stopped = false;
  // Whether a frame was wanted while paused, to draw on resume.
  private wanted = false;

  // `draw` draws a frame at `now`, the frame's time in ms, `dt` ms after the frame before it (0
  // after the loop idled), and says whether something still moves. `onFrame` hears each drawn
  // frame's length, from the frame before it, while frames follow one another: the gap while the
  // loop idled is not a frame.
  constructor(
    draw: (now: number, dt: number) => boolean,
    onFrame: (ms: number) => void,
    raf: (cb: FrameRequestCallback) => number = (cb) => requestAnimationFrame(cb),
    caf: (id: number) => void = (id) => cancelAnimationFrame(id),
  ) {
    this.draw = draw;
    this.onFrame = onFrame;
    this.raf = raf;
    this.caf = caf;
  }

  // Asks for a frame: a change to draw, or something that starts to move.
  wake(): void {
    if (this.stopped) return;
    if (this.paused) {
      this.wanted = true;
      return;
    }
    this.handle ??= this.raf(this.tick);
  }

  // Draws nothing until resume(), as while the page is hidden.
  pause(): void {
    if (this.stopped || this.paused) return;
    this.paused = true;
    if (this.handle !== null) {
      this.caf(this.handle);
      this.handle = null;
      this.wanted = true;
    }
    this.last = null;
  }

  resume(): void {
    if (this.stopped || !this.paused) return;
    this.paused = false;
    if (this.wanted) {
      this.wanted = false;
      this.wake();
    }
  }

  // For good: the world is gone.
  stop(): void {
    this.stopped = true;
    if (this.handle !== null) this.caf(this.handle);
    this.handle = null;
  }

  private readonly tick = (now: number): void => {
    this.handle = null;
    const ms = this.last === null ? null : now - this.last;
    if (ms !== null) this.onFrame(ms);
    // What hears a frame may stop the loop: a fallback ends the world.
    if (this.stopped || this.paused) return;
    const more = this.draw(now, ms === null ? 0 : Math.min(ms, MAX_DT));
    if (this.stopped || this.paused) return;
    if (more) this.handle ??= this.raf(this.tick);
    this.last = this.handle === null ? null : now;
  };
}
