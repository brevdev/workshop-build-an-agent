// The booth room's part for its tests (scene/booth), which jsdom cannot draw: the part in a scene
// of its own on a clock the test moves, canvases that keep what is written and drawn on them, the
// room's states, and what a test reads of the scene.
import {
  AdditiveBlending,
  Box3,
  type Material,
  type Mesh,
  type MeshStandardMaterial,
  type Object3D,
  PerspectiveCamera,
  Raycaster,
  Scene,
  type Sprite,
  Vector3,
} from 'three';
import { afterEach, beforeEach, expect, vi } from 'vitest';
import { createBoothRoomPart } from '../scene/booth';
import { GY } from '../scene/booth/layout';
import type { Beat, BoothRoomState, ToolId } from '../scene/commands';
import { Tweens } from '../scene/engine/tween';
import type { PartContext } from '../scene/parts';
import type { Anchor, Anchors } from '../scene/world';

// jsdom has no 2D canvas (test/setup.ts answers null), and the room draws its screens, its boards
// and the robot's eyes on canvases: with fakeCanvas() every canvas takes any call and draws
// nothing, and keeps the words written on it, each with the colour it was written in, and the
// pictures drawn on it.
export const canvas: { written: { text: string; style: string }[]; pictures: unknown[] } = {
  written: [],
  pictures: [],
};

export const words = (): string[] => canvas.written.map((each) => each.text);

function nothingDrawn(): unknown {
  let style = '';
  const anything: unknown = new Proxy(() => anything, {
    get: (_target, key) => {
      if (key === Symbol.toPrimitive) return () => 0;
      if (key === 'then') return undefined;
      if (key === 'fillText') return (text: string) => canvas.written.push({ text, style });
      if (key === 'drawImage') return (picture: unknown) => canvas.pictures.push(picture);
      return anything;
    },
    apply: () => anything,
    set: (_target, key, value) => {
      if (key === 'fillStyle') style = String(value);
      return true;
    },
  });
  return anything;
}

// Before each test of the file that calls it: such canvases, with nothing on them yet.
export function fakeCanvas(): void {
  beforeEach(() => {
    canvas.written = [];
    canvas.pictures = [];
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
      () => nothingDrawn() as RenderingContext,
    );
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });
}

// Every tool the room knows, in the builder's order.
export const TOOLS: ToolId[] = [
  'weather',
  'govinfo',
  'web_search',
  'wikipedia',
  'open_library',
  'the_met',
  'yahoo_finance',
  'chart',
  'calendar',
  'codelab',
  'easel',
  'email',
];

// The ten tools the room's floor holds at once, in the builder's order, with a place for the
// robot by each (scene/booth/layout.ts): the nine every kiosk can offer, and The Met, which
// every kiosk offered when the floor was planned and none offers now
// (shellblocks/policy/catalog.py, NOT_OFFERED), and whose plinth keeps its place. Not the Code
// lab, which no kiosk offers either, nor the Mailbox, which a kiosk must ask for.
export const TEN_TOOLS: ToolId[] = TOOLS.filter((id) => id !== 'codelab' && id !== 'email');

// The room before anything is built, with a model on the Spark, and with everything in it that
// its floor holds at once: the ten tools.
export const EMPTY: BoothRoomState = {
  built: false,
  tools: [],
  homes: { spark: false, cloud: false },
  switchyard: false,
  pieces: [],
  plates: [],
  lamp: 'off',
  notesInside: false,
  dropBox: 'absent',
  sandboxName: null,
};
export const BUILT: BoothRoomState = {
  ...EMPTY,
  built: true,
  homes: { spark: true, cloud: false },
};
export const FULL: BoothRoomState = {
  ...EMPTY,
  built: true,
  tools: TEN_TOOLS,
  homes: { spark: true, cloud: true },
  switchyard: true,
  pieces: ['sandbox', 'inference', 'tools', 'provider', 'approvals'],
  lamp: 'idle',
  notesInside: true,
  dropBox: 'empty',
  sandboxName: 'my-agent',
};
// The same, before the provider goes in.
export const NO_PROVIDER: BoothRoomState = { ...FULL, pieces: ['sandbox', 'inference', 'tools'] };
// The built agent with the sandbox alone round it.
export const SEALED: BoothRoomState = {
  ...BUILT,
  pieces: ['sandbox'],
  notesInside: true,
  sandboxName: 'my-agent',
};

// The room part in a scene of its own, on a clock the test moves, the page's own clock with it,
// which the robot and the room's dust read: `run` plays so many ms of frames, and `settle` ends
// everything, as the world's settle does.
export function room(calm = false) {
  const scene = new Scene();
  let now = 1000;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  const tweens = new Tweens(() => now);
  const woken = vi.fn();
  // What the part says of a piece's beat, as the host hears it, the newest last.
  const beats: (Beat | null)[] = [];
  const ctx: PartContext = {
    scene,
    tweens,
    reducedMotion: () => calm,
    quality: () => 0,
    wake: woken,
    ray: () => new Raycaster(),
    floorAt: () => null,
    onDragTool: () => {},
    onBeat: (beat) => beats.push(beat),
  };
  const part = createBoothRoomPart(ctx);
  // A frame `ms` after the last: as the world's loop has it, a part is told of at most 100 ms.
  const frame = (ms: number): boolean => {
    now += ms;
    const moving = tweens.update(now);
    return part.update(now, Math.min(ms, 100)) || moving;
  };
  return {
    scene,
    part,
    tweens,
    woken,
    beats,
    frame,
    run(ms: number): void {
      for (let left = ms; left > 0; left -= 16) frame(Math.min(16, left));
    },
    settle(): void {
      tweens.settle();
      part.settle();
    },
    find: (name: string): Object3D => {
      const found = scene.getObjectByName(name);
      if (found === undefined) throw new Error(`nothing in the room is named ${name}`);
      return found;
    },
    // What the pointer finds straight down onto a point of the room, as after a drawn frame,
    // which leaves every object where it stands.
    pickAt(x: number, z: number) {
      scene.updateMatrixWorld(true);
      const ray = new Raycaster(new Vector3(x, 12, z), new Vector3(0, -1, 0));
      // The room's glows are sprites, which a ray meets by where the camera is.
      ray.camera = new PerspectiveCamera();
      return part.pick(ray);
    },
    // The anchors the part reports, as after a drawn frame, each as the point it gave, in the
    // scene's frame: a test reads where the point is, not where it is drawn.
    anchors(): Anchors {
      scene.updateMatrixWorld(true);
      const hidden: Anchor = { x: 0, y: 0, visible: false };
      const into: Anchors = {
        door: hidden,
        robotHead: hidden,
        dropBox: null,
        objects: {},
        tools: {},
        plates: {},
        capsules: [],
      };
      part.anchors(into, (p) => ({ x: p.x, y: p.y, visible: true }));
      return into;
    },
  };
}

export type TestRoom = ReturnType<typeof room>;

// Where a thing stands, in the room's frame: the scene's, GY lower.
export function placeOf(o: Object3D): Vector3 {
  const p = o.getWorldPosition(new Vector3());
  p.y -= GY;
  return p;
}

export function near(p: Vector3, x: number, y: number, z: number, digits = 3): void {
  expect(p.x, 'x').toBeCloseTo(x, digits);
  expect(p.y, 'y').toBeCloseTo(y, digits);
  expect(p.z, 'z').toBeCloseTo(z, digits);
}

// The box round every solid mesh under `root`, as it stands: its soft shadow left out.
export function solid(root: Object3D): Box3 {
  root.updateWorldMatrix(true, true);
  const box = new Box3();
  root.traverse((o) => {
    if ((o as Mesh).isMesh && o.userData.baseOp === undefined) box.expandByObject(o);
  });
  return box;
}

// The same, in the thing's own frame: before its place, its turn and its scale.
export function own(root: Object3D): Box3 {
  const { position, rotation, scale, parent } = root;
  const [p, r, s] = [position.clone(), rotation.clone(), scale.clone()];
  parent?.remove(root);
  position.set(0, 0, 0);
  rotation.set(0, 0, 0);
  scale.set(1, 1, 1);
  const box = solid(root);
  position.copy(p);
  rotation.copy(r);
  scale.copy(s);
  parent?.add(root);
  return box;
}

// How brightly the materials under `root` glow, all told.
export function glowOf(root: Object3D): number {
  const seen = new Set<Material>();
  root.traverse((o) => {
    for (const m of ([] as Material[]).concat((o as Mesh).material ?? [])) seen.add(m);
  });
  let sum = 0;
  for (const m of seen) sum += (m as MeshStandardMaterial).emissiveIntensity ?? 0;
  return sum;
}

// The room's dust: its nameless sprites in sight that are no glow. The to-do page and the
// sleeping robot's z's, which have names, are no dust.
export function dust(scene: Scene): number {
  let count = 0;
  scene.traverse((o) => {
    const sprite = o as Sprite;
    const own = sprite.isSprite && sprite.visible && sprite.name === '';
    if (own && sprite.material.blending !== AdditiveBlending) count += 1;
  });
  return count;
}

// The sleeping robot's z's that are in sight (scene/booth/zs.ts).
export function zs(scene: Scene): Sprite[] {
  const found: Sprite[] = [];
  scene.traverse((o) => {
    if ((o as Sprite).isSprite && o.visible && /^z-\d$/.test(o.name)) found.push(o as Sprite);
  });
  return found;
}

// The room's sparks: its nameless sprites drawn added to what is behind them.
export function sparks(scene: Scene): Sprite[] {
  const found: Sprite[] = [];
  scene.traverse((o) => {
    const sprite = o as Sprite;
    if (sprite.isSprite && sprite.material.blending === AdditiveBlending && sprite.name === '') {
      found.push(sprite);
    }
  });
  return found;
}

// Everything in sight, as words: where each thing of the scene is, how it is turned and scaled,
// whether it shows, and how its materials glow and fade. Two that are equal look the same.
export function sight(scene: Scene): string[] {
  scene.updateMatrixWorld(true);
  const seen: string[] = [];
  const n = (v: number) => v.toFixed(5);
  scene.traverse((o) => {
    const { position: p, quaternion: q, scale: s } = o;
    const looks = ([] as Material[])
      .concat((o as Mesh).material ?? [])
      .map((m) => `${n((m as MeshStandardMaterial).emissiveIntensity ?? 0)}/${n(m.opacity)}`);
    seen.push(
      [
        o.type,
        o.name,
        o.visible,
        o.parent?.name ?? '',
        [p.x, p.y, p.z, q.x, q.y, q.z, q.w, s.x, s.y, s.z].map(n).join(' '),
        looks.join(' '),
      ].join('|'),
    );
  });
  return seen;
}
