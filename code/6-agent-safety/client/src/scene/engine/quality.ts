// How good the room looks, stepped down when the machine cannot keep up, and given up on for the
// 2D room when even the cheapest step is too slow. Nothing here imports three: the host reads
// QUALITY_START before the scene's chunk loads.

// Each step keeps the ones before it: 0 full; 1 plain glass, as the glass's transmission pass draws
// the scene a second time every frame; 2 no bloom; 3 no shadows; 4 pixel ratio 1.
export type QualityStep = 0 | 1 | 2 | 3 | 4;

// Where the governor starts, by the frame-rate gate's ruling (Task 1): full quality.
export const QUALITY_START: QualityStep = 0;

// The bar: 50 fps or better, and never below 30 fps for more than a second. Below 24 fps at the
// last step, the app draws the 2D room.
export const TARGET_FPS = 50;
export const FLOOR_FPS = 30;
export const FALLBACK_FPS = 24;

// How much drawing the governor looks at before each ruling.
export const WINDOW_MS = 2000;

// How much of a room's first drawing the governor leaves out of every ruling: its warm-up. In
// its first seconds a room loads, compiles what it first shows, and the builder beside it
// draws its pictures of the tools in one hold of a fifth to a half of a second
// (hooks/useToolPictures.ts, which waits 2.5 s from the builder's start, where the room's first
// frame comes 2.2 to 3.2 s after it): on a machine that then holds 60 fps, a first second at
// 32 fps with that hold in it cost the room a quality step, which the tab keeps for the
// session. A machine that cannot keep up is as slow after its warm-up, and steps down one
// window later than it did.
export const WARM_UP_MS = 2000;

const LAST_STEP: QualityStep = 4;

// "More than a second" of a window spent below a frame rate.
const TOO_LONG_MS = 1000;

export class QualityGovernor {
  private step: QualityStep;
  private readonly governed: boolean;
  // How much of the warm-up is still to draw, in ms of frames.
  private warming: number;
  private window: number[] = [];
  private spent = 0;

  // `warmUp` is how much drawing comes before the first window, in ms of frames: none unless
  // given; the world gives WARM_UP_MS.
  constructor(start: QualityStep, governed: boolean, warmUp = 0) {
    this.step = start;
    this.governed = governed;
    this.warming = warmUp;
  }

  // One drawn frame's length, in ms, from the frame before it. Every WINDOW_MS of frames the
  // governor rules once: a window that falls short of the bar takes one step down, or at the last
  // step, falls back when it cannot hold 24 fps. It never steps back up: a machine that could not
  // keep up once will not be trusted to again in the same room. Not governed, it never moves.
  // The frames of the warm-up are in no window, the one that runs over its end among them.
  frame(ms: number): { step: QualityStep; fallback: boolean } {
    if (!this.governed) return { step: this.step, fallback: false };
    if (this.warming > 0) {
      this.warming -= ms;
      return { step: this.step, fallback: false };
    }
    this.window.push(ms);
    this.spent += ms;
    if (this.spent < WINDOW_MS) return { step: this.step, fallback: false };

    const frames = this.window;
    this.window = [];
    this.spent = 0;
    if (!fallsShort(frames, TARGET_FPS, FLOOR_FPS)) return { step: this.step, fallback: false };
    if (this.step < LAST_STEP) {
      this.step = (this.step + 1) as QualityStep;
      return { step: this.step, fallback: false };
    }
    return { step: this.step, fallback: fallsShort(frames, FALLBACK_FPS, FALLBACK_FPS) };
  }
}

// The share of a window's frames, its slowest, that its rate leaves out: one at least.
const EXCUSED = 0.03;

// Whether a window's frames fall short: it drew fewer than `rate` frames a second, or more than a
// second of it went on frames slower than `floor` fps. The rate is the window's own, frames over
// time, as a 60 Hz screen that misses one refresh in three shows it: 45 fps, though most of its
// frames take 16.7 ms. The window's slowest 3% of frames are left out of it, so that a stall or
// two, such as shaders compiling as a piece first appears, or as a quality step changes the
// materials, does not cost the whole visit a step; a screen that misses one refresh in three or
// four misses far more than that, and still falls short. Those frames still count toward the
// second rule, as every frame does.
function fallsShort(frames: number[], rate: number, floor: number): boolean {
  const excused = Math.min(frames.length - 1, Math.max(1, Math.ceil(frames.length * EXCUSED)));
  const kept = [...frames].sort((a, b) => a - b).slice(0, frames.length - excused);
  const drawn = (kept.length * 1000) / kept.reduce((sum, ms) => sum + ms, 0);
  const slow = frames.filter((ms) => ms > 1000 / floor).reduce((sum, ms) => sum + ms, 0);
  return drawn < rate || slow > TOO_LONG_MS;
}
