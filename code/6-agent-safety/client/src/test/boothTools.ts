// For the tests of the booth room's tools, which jsdom cannot draw: canvases that draw nothing
// and keep what was put on them, one tool standing on its own with what the tools part gives it,
// and a picture as the room's copy of one.
import { Group, type Object3D, type Vector3 } from 'three';
import { vi } from 'vitest';
import type { ToolKit, ToolObject } from '../scene/booth/tools';
import { Tweens } from '../scene/engine/tween';

// What a test's canvases took: the words written on them, and the pictures drawn on them.
export type Drawn = { written: string[]; pictures: unknown[] };

// How wide the test's canvases measure a text: this many px for each of its characters.
export const CHAR_PX = 10;

// jsdom has no 2D canvas (test/setup.ts answers null), and the tools draw their screens, pages
// and pictures on canvases. From here until the test restores its mocks, every canvas takes any
// call, draws nothing, keeps the words written on it and the pictures drawn on it, and measures a
// text by its length.
export function drawNothing(): Drawn {
  const drawn: Drawn = { written: [], pictures: [] };
  const anything: unknown = new Proxy(() => anything, {
    get: (_target, key) => {
      if (key === Symbol.toPrimitive) return () => 0;
      if (key === 'then') return undefined;
      if (key === 'fillText') return (text: string) => drawn.written.push(text);
      if (key === 'drawImage') return (image: unknown) => drawn.pictures.push(image);
      if (key === 'measureText') return (text: string) => ({ width: text.length * CHAR_PX });
      return anything;
    },
    apply: () => anything,
    set: () => true,
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    () => anything as RenderingContext,
  );
  return drawn;
}

// One tool on its own, in a room's frame, with what the part gives it: the clock is the test's,
// and the sparks it asks for are kept, each with how many and where from, in the room's frame.
export function alone<T extends ToolObject>(build: (kit: ToolKit) => T, calm = false) {
  const clock = { now: 0 };
  const tweens = new Tweens(() => clock.now);
  const frame = new Group();
  const sparks: { n: number; at: Vector3 }[] = [];
  const wake = vi.fn();
  const toRoom = (from: Object3D, point: Vector3) => {
    frame.updateMatrixWorld(true);
    return frame.worldToLocal(from.localToWorld(point.clone()));
  };
  const tool = build({
    tweens,
    calm: () => calm,
    wake,
    room: frame,
    toRoom,
    sparkle: (from, point, n) => void sparks.push({ n, at: toRoom(from, point) }),
  });
  frame.add(tool.group);

  // The clock moved on by `ms`, a frame every 10 ms. True while the tool still moved at the end.
  function run(ms: number): boolean {
    let moving = false;
    for (let t = 0; t < ms; t += 10) {
      clock.now += 10;
      const tweening = tweens.update(clock.now);
      moving = (tool.update?.(clock.now, 10) ?? false) || tweening;
    }
    return moving;
  }

  return { tool, tweens, run, sparks, wake, frame };
}

// A picture as the room's copy of it: a canvas of the size given.
export function picture(width: number, height: number): HTMLCanvasElement {
  const copy = document.createElement('canvas');
  copy.width = width;
  copy.height = height;
  return copy;
}

// What a picture's promise does next, done.
export const loaded = () => new Promise((resolve) => setTimeout(resolve, 0));
