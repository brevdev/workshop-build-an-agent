// The door opens for a request that gets to it, and for no other. The room part flies the
// requests (requests.ts) and the pieces part opens the door (pieces/index.ts), each by the
// commands, which say only when a request would arrive: here both are in one scene, on one
// clock, as in the world, each hearing every command in the world's order.
import { Raycaster } from 'three';
import { describe, expect, test } from 'vitest';
import { fakeCanvas, FULL, room } from '../../test/boothRoom';
import type { SceneCommand } from '../commands';
import type { PartContext } from '../parts';
import { createPiecesPart } from './pieces';
import { REACH_MS } from './reach';

fakeCanvas();

// The room part and the pieces part of one world, every piece in.
function world() {
  const made = room();
  const ctx: PartContext = {
    scene: made.scene,
    tweens: made.tweens,
    reducedMotion: () => false,
    quality: () => 0,
    wake: () => {},
    ray: () => new Raycaster(),
    floorAt: () => null,
    onDragTool: () => {},
    onBeat: () => {},
  };
  const pieces = createPiecesPart(ctx);
  const apply = (...commands: SceneCommand[]) => {
    for (const command of commands) {
      made.part.apply(command);
      pieces.apply(command);
    }
  };
  let at = 0;
  // The clock moves on by `ms`, a frame at a time; `seen` is asked after each frame.
  const run = (ms: number, seen: (at: number) => void = () => {}) => {
    for (let left = ms; left > 0; left -= 20) {
      const step = Math.min(20, left);
      made.frame(step);
      pieces.update(at, step);
      at += step;
      seen(at);
    }
  };
  apply({ kind: 'boothSync', state: FULL });
  made.settle();
  pieces.settle();
  run(40);
  const leaf = () => made.find('door:leaf').rotation.y;
  const out = () => made.find('capsules').children.filter((capsule) => capsule.visible).length;
  return { apply, run, leaf, out, now: () => at };
}

// A request the door let out, as the director sends it: it sets off, and the door flicks as
// it gets there.
const letOut = (id: string): SceneCommand[] => [
  { kind: 'capsule', via: 'tube', tone: 'ok', outcome: 'leaves', id },
  { kind: 'flick', arrives: REACH_MS },
];
const stopped = (id: string): SceneCommand => ({
  kind: 'capsule',
  via: 'tube',
  tone: 'bad',
  outcome: 'stopped',
  id,
});

describe('the door opens for a request that gets to it', () => {
  test('one let out rides to the door, and the door opens as it gets there', () => {
    const w = world();
    const from = w.now();
    w.apply(...letOut('a'));
    const opened: number[] = [];
    w.run(REACH_MS + 400, (at) => {
      if (w.leaf() > 0) opened.push(at - from);
    });
    expect(opened[0]).toBeGreaterThanOrEqual(REACH_MS);
    expect(opened[0]).toBeLessThanOrEqual(REACH_MS + 40);
  });

  test('one whose capsule the pool takes for a fourth request gets no flick at an empty door', () => {
    const w = world();
    const from = w.now();
    // Four inside two seconds, half a second apart: the fourth takes the capsule of the first,
    // the oldest in the air, which is a quarter of a second short of the door.
    w.apply(...letOut('a'));
    w.run(500);
    w.apply(...letOut('b'));
    w.run(500);
    w.apply(...letOut('c'));
    w.run(500);
    expect(w.out()).toBe(3);
    w.apply(...letOut('d'));
    expect(w.out()).toBe(3);
    // The door stays shut until the second request gets to it, half a second after the first
    // would have.
    const opened: number[] = [];
    w.run(REACH_MS + 600 - 1500, (at) => {
      if (w.leaf() > 0) opened.push(at - from);
    });
    expect(opened[0]).toBeGreaterThanOrEqual(REACH_MS + 500);
    expect(opened[0]).toBeLessThanOrEqual(REACH_MS + 540);
  });

  test('one that shows no capsule, as three requests stand at the door, gets no flick there', () => {
    const w = world();
    // Three wait for the visitor: every capsule stands at the door.
    w.apply(stopped('s1'), stopped('s2'), stopped('s3'));
    w.run(REACH_MS + 200);
    expect(w.out()).toBe(3);
    expect(w.leaf()).toBe(0);
    // A request is let out meanwhile: there is no capsule to show it by, and it is simply out.
    w.apply(...letOut('a'));
    expect(w.out()).toBe(3);
    let opened = false;
    w.run(REACH_MS + 800, () => {
      if (w.leaf() > 0) opened = true;
    });
    expect(opened).toBe(false);
    // A flick that is no request's, as the provider's, or one with no turn in play, is as ever.
    w.apply({ kind: 'flick' });
    w.run(200);
    expect(w.leaf()).toBeGreaterThan(0);
  });
});
