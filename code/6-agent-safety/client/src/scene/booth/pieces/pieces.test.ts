import {
  type Material,
  type Mesh,
  type MeshPhysicalMaterial,
  type MeshStandardMaterial,
  type Object3D,
  type PointLight,
  Raycaster,
  Scene,
  type Sprite,
  Vector3,
} from 'three';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { Beat, BoothRoomState, PieceName, Plate, SceneCommand } from '../../commands';
import { Tweens } from '../../engine/tween';
import type { PartContext } from '../../parts';
import type { Anchor, Anchors } from '../../world';
import { AUDIT_CAM, CASE, DOOR, GUARD_HOME, GY, PEDESTAL } from '../layout';
import { KEY_TYPING } from '../reach';
import { createPiecesPart } from '.';
import { keyBeat, keyedTools, partTweens } from './beats';

// jsdom has no 2D canvas (test/setup.ts answers null), and the glass's glint, the lanes' pulses
// and the soft sprites are drawn on canvases as they are made: here every canvas takes any call
// and draws nothing.
function nothingDrawn(): unknown {
  const anything: unknown = new Proxy(() => anything, {
    get: (_target, key) => {
      if (key === Symbol.toPrimitive) return () => 0;
      if (key === 'then') return undefined;
      return anything;
    },
    apply: () => anything,
    set: () => true,
  });
  return anything;
}

beforeEach(() => {
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    () => nothingDrawn() as RenderingContext,
  );
});

afterEach(() => {
  vi.restoreAllMocks();
});

// The live page's beat, and a frame of the test's clock, both in ms.
const BEAT_MS = 1750;
const FRAME = 50;

const NOTHING: BoothRoomState = {
  built: true,
  tools: [],
  homes: { spark: true, cloud: false },
  switchyard: false,
  pieces: [],
  plates: [],
  lamp: 'off',
  notesInside: false,
  dropBox: 'absent',
  sandboxName: null,
};
const ALL: PieceName[] = ['sandbox', 'inference', 'tools', 'provider', 'approvals'];
const MODEL = { host: 'inference.example.com', port: 443 };
const WEATHER = { host: 'api.open-meteo.com', port: 443 };
const GITHUB = { host: 'raw.githubusercontent.com', port: 443 };
const named = (plate: { host: string; port: number }) => `plate:${plate.host}:${plate.port}`;
// A plate as the director sends it: a model endpoint's is the inference policy's, a tool host's
// the tools' network policies'. One the visitor let in at the door has no piece.
type Host = { host: string; port: number };
const model = (at: Host): Plate => ({ ...at, mine: false, piece: 'inference' });
const tool = (at: Host): Plate => ({ ...at, mine: false, piece: 'tools' });

// Where the i-th plate rests on the door, in the scene's frame (mockup 13, addRuleChip): beside
// the door on the side toward the front, 0.1 proud of the pane, one under another 0.24 apart,
// seven to a column, the columns 0.31 apart.
const slot = (i: number) =>
  new Vector3(
    CASE.w / 2 - CASE.t / 2 + 0.1,
    GY + CASE.y + DOOR.cy + 0.72 - (i % 7) * 0.24,
    DOOR.z + DOOR.w / 2 + 0.16 + Math.floor(i / 7) * 0.31,
  );

// The pieces part in a scene of its own, on a clock the test moves: the scene's clock, which is
// the page's (world.ts), as the part's dust and sparks take it.
function room(options: { calm?: boolean } = {}) {
  let now = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  const beats: (Beat | null)[] = [];
  const scene = new Scene();
  const tweens = new Tweens(() => now);
  const ctx: PartContext = {
    scene,
    tweens,
    reducedMotion: () => options.calm ?? false,
    quality: () => 0,
    wake: () => {},
    ray: () => new Raycaster(),
    floorAt: () => null,
    onDragTool: () => {},
    onBeat: (beat) => beats.push(beat),
  };
  const part = createPiecesPart(ctx);
  const points = new Map<Anchor, Vector3>();

  const find = (name: string): Object3D | undefined => scene.getObjectByName(name);
  const get = (name: string): Object3D => {
    const found = find(name);
    if (found === undefined) throw new Error(`nothing in the scene is named ${name}`);
    return found;
  };
  const material = <M extends Material>(name: string) => (get(name) as Mesh).material as M;

  return {
    scene,
    part,
    tweens,
    beats,
    apply: (...commands: SceneCommand[]) => commands.forEach((c) => part.apply(c)),
    sync: (over: Partial<BoothRoomState> = {}) =>
      part.apply({ kind: 'boothSync', state: { ...NOTHING, ...over } }),
    // The clock moves on by `ms`, a frame at a time, as the world draws: the tweens, then the
    // part. True when the part itself still moves at the last frame.
    run(ms: number): boolean {
      const end = now + ms;
      let moving = false;
      do {
        now = Math.min(end, now + FRAME);
        tweens.update(now);
        moving = part.update(now, FRAME);
      } while (now < end);
      return moving;
    },
    // The clock moves on by `ms` for the scene's tweens alone, as after the part has gone.
    time(ms: number): void {
      const end = now + ms;
      do {
        now = Math.min(end, now + FRAME);
        tweens.update(now);
      } while (now < end);
    },
    // Every animation ended, as the world's settle() ends them.
    settle(): void {
      tweens.settle();
      part.settle();
    },
    get,
    has: (name: string) => find(name) !== undefined,
    // How many things in the scene have that name.
    count(name: string): number {
      let n = 0;
      scene.traverse((o) => {
        if (o.name === name) n += 1;
      });
      return n;
    },
    // How many grains of dust and sparks are in the air: the sprites in the part's own group.
    sparks: () =>
      scene.children.flatMap((group) => group.children).filter((o) => (o as Sprite).isSprite)
        .length,
    // Whether the thing of that name is drawn: there, with it and all it hangs from shown.
    shown(name: string): boolean {
      for (let at: Object3D | null = find(name) ?? null; at !== null; at = at.parent) {
        if (!at.visible) return false;
      }
      return find(name) !== undefined;
    },
    // Where it stands, in the scene's frame.
    at(name: string): Vector3 {
      scene.updateMatrixWorld(true);
      return get(name).getWorldPosition(new Vector3());
    },
    // How bright a light or a lit thing glows, and in what tone.
    glow: (name: string) => material<MeshStandardMaterial>(name).emissiveIntensity,
    tone: (name: string) => material<MeshStandardMaterial>(name).emissive.getHexString(),
    light: (name: string) => (get(name) as PointLight).intensity,
    // The glow on the glass's green edges.
    edges: () =>
      ((get('pane:solid') as Mesh).material as MeshStandardMaterial[])[1].emissiveIntensity,
    anchors(): Anchors {
      const into: Anchors = {
        door: { x: 0, y: 0, visible: false },
        robotHead: { x: 0, y: 0, visible: false },
        dropBox: null,
        objects: {},
        tools: {},
        plates: {},
        capsules: [],
      };
      part.anchors(into, (p) => {
        const anchor = { x: p.x, y: p.y, visible: true };
        points.set(anchor, p.clone());
        return anchor;
      });
      return into;
    },
    // The point of the scene an anchor stands at.
    where(anchor: Anchor | undefined): Vector3 {
      const point = anchor === undefined ? undefined : points.get(anchor);
      if (point === undefined) throw new Error('no such anchor');
      return point;
    },
    // What the part finds along a ray from `from` toward `to`, both in the scene's frame.
    pick(from: Vector3, to: Vector3) {
      scene.updateMatrixWorld(true);
      return part.pick(new Raycaster(from, to.clone().sub(from).normalize()));
    },
  };
}

function near(actual: Vector3, expected: Vector3, digits = 3): void {
  expect(actual.x, 'x').toBeCloseTo(expected.x, digits);
  expect(actual.y, 'y').toBeCloseTo(expected.y, digits);
  expect(actual.z, 'z').toBeCloseTo(expected.z, digits);
}

const beat = (index: number, title: string, line: string): Beat => ({
  piece: 'sandbox',
  index,
  total: 4,
  title,
  line,
});

// What the sandbox brings: the glass, the door in it, the guard at the door and the camera.
const SANDBOX = ['glass', 'door', 'guard', 'auditCam'];

describe('the sandbox', () => {
  test('the sandbox piece shows the glass, then the door and the guard together, then the camera', () => {
    const r = room();
    for (const name of SANDBOX) expect(r.shown(name), name).toBe(false);

    r.apply({ kind: 'piece', piece: 'sandbox', state: 'applying' });
    expect(r.beats).toEqual([beat(0, 'Sandbox', 'Nothing gets in or out yet.')]);
    expect(r.shown('glass')).toBe(true);
    // It drops in from above, its pane on the door's side whole.
    expect(r.get('glass').position.y).toBeGreaterThan(3);
    expect(r.shown('pane:solid')).toBe(true);
    for (const name of ['door', 'guard', 'auditCam']) expect(r.shown(name), name).toBe(false);

    // The door and the guard arrive on the same beat: the door is cut in the glass and falls
    // into its place as the guard drops to its post beside it.
    r.run(BEAT_MS - FRAME);
    expect(r.shown('door')).toBe(false);
    expect(r.shown('guard')).toBe(false);
    r.run(FRAME);
    expect(r.beats.at(-1)).toEqual(beat(1, 'Supervisor', 'Checks every connection at the door.'));
    expect(r.shown('door')).toBe(true);
    expect(r.shown('guard')).toBe(true);
    expect(r.shown('pane:solid')).toBe(false);
    expect(r.shown('pane:door')).toBe(true);
    expect(r.get('door').position.y).toBeGreaterThan(1);
    expect(r.get('guard').position.y).toBeGreaterThan(1.5);
    expect(r.shown('auditCam')).toBe(false);

    r.run(BEAT_MS);
    expect(r.beats.at(-1)).toEqual(beat(2, 'Audit log', 'Records every connection, allowed or refused.'));
    expect(r.shown('auditCam')).toBe(true);
    expect(r.get('door').position.y).toBeCloseTo(0);

    // The fourth beat names the Gateway, which stands outside and is the room part's to bring:
    // nothing of the pieces' own comes with it.
    r.run(BEAT_MS);
    expect(r.beats.at(-1)).toEqual(
      beat(3, 'Gateway', 'Keeps the sandboxes, their policies and keys.'),
    );

    // The beats are over 200 ms after the fourth's time, and each thing stands where the layout
    // says.
    r.run(BEAT_MS + 200);
    expect(r.beats).toHaveLength(5);
    expect(r.beats.at(-1)).toBeNull();
    near(r.at('glass'), new Vector3(0, GY + CASE.y, 0));
    near(r.at('auditCam'), new Vector3(AUDIT_CAM.x, GY + AUDIT_CAM.y, AUDIT_CAM.z));
    near(r.at('guard'), new Vector3(GUARD_HOME.x, GY + GUARD_HOME.y, GUARD_HOME.z));

    r.apply({ kind: 'piece', piece: 'sandbox', state: 'in' });
    r.run(2000);
    for (const name of SANDBOX) expect(r.shown(name), name).toBe(true);
    expect(r.beats).toHaveLength(5);
    // At rest the door's ring is its idle green.
    expect(r.tone('door:ring')).toBe('76b900');
    expect(r.glow('door:ring')).toBe(3);
  });

  test('the four beats, in their order, each for 1750 ms, and over 200 ms after the last', () => {
    const r = room();
    r.apply({ kind: 'piece', piece: 'sandbox', state: 'applying' });
    // Each beat is said as it begins, and not a frame sooner.
    const said = () => r.beats.map((b) => (b === null ? null : [b.index, b.title, b.line]));
    const BEATS = [
      [0, 'Sandbox', 'Nothing gets in or out yet.'],
      [1, 'Supervisor', 'Checks every connection at the door.'],
      [2, 'Audit log', 'Records every connection, allowed or refused.'],
      [3, 'Gateway', 'Keeps the sandboxes, their policies and keys.'],
    ];
    expect(said()).toEqual(BEATS.slice(0, 1));
    for (const next of [1, 2, 3]) {
      r.run(BEAT_MS - FRAME);
      expect(said(), `before beat ${next + 1}`).toEqual(BEATS.slice(0, next));
      r.run(FRAME);
      expect(said(), `beat ${next + 1}`).toEqual(BEATS.slice(0, next + 1));
    }
    // Every one says it is one of four, for the caption's count.
    expect(r.beats.every((b) => b?.piece === 'sandbox' && b.total === 4)).toBe(true);
    // The fourth holds as long as the others, and 200 ms more: 7200 ms from the first.
    r.run(BEAT_MS + 200 - FRAME);
    expect(said()).toEqual(BEATS);
    r.run(FRAME);
    expect(said()).toEqual([...BEATS, null]);
    expect(r.run(FRAME)).toBe(true);
    // Nothing more is said while the sandbox is still being made, however long it takes.
    r.run(20_000);
    expect(r.beats).toHaveLength(5);
  });

  test("the guard's post is outside the glass, on the pedestal, beside the door", () => {
    const r = room();
    r.sync({ pieces: ['sandbox'] });
    const post = r.at('guard');
    // Past the pane on the door's side, short of the pedestal's edge, on the pedestal's top.
    expect(post.x).toBeGreaterThan(CASE.w / 2 + 0.16);
    expect(post.x).toBeLessThan(PEDESTAL.w / 2 - 0.16);
    expect(post.y).toBeCloseTo(GY + PEDESTAL.h);
    // Toward the back of the door's frame, clear of the door's opening.
    expect(post.z).toBeLessThan(DOOR.z - DOOR.w / 2 - 0.11 - 0.2);
    expect(post.z).toBeGreaterThan(-CASE.d / 2);
  });

  test("the glass's glow pulses every 1500 ms while the sandbox is still being made, until it is in", () => {
    const r = room();
    r.apply({ kind: 'piece', piece: 'sandbox', state: 'applying' });
    r.run(BEAT_MS * 4 + 200);
    expect(r.edges()).toBeCloseTo(0.05);
    // Half way through a pulse of 1450 ms, at its peak of 0.5.
    expect(r.run(725)).toBe(true);
    expect(r.edges()).toBeCloseTo(0.05 + 3.2 * 0.5, 2);
    // Dark between two pulses, and at its peak again 1500 ms after the first.
    r.run(750);
    expect(r.edges()).toBeCloseTo(0.05);
    r.run(750);
    expect(r.edges()).toBeCloseTo(0.05 + 3.2 * 0.5, 2);

    r.apply({ kind: 'piece', piece: 'sandbox', state: 'in' });
    expect(r.run(FRAME)).toBe(false);
    expect(r.edges()).toBeCloseTo(0.05);
  });

  test('a sandbox that comes in before its beats are over lets them play out', () => {
    const r = room();
    r.apply({ kind: 'piece', piece: 'sandbox', state: 'applying' });
    r.run(BEAT_MS);
    r.apply({ kind: 'piece', piece: 'sandbox', state: 'in' });
    r.run(BEAT_MS * 3 + 200);
    expect(r.beats.map((b) => b?.title ?? null)).toEqual([
      'Sandbox',
      'Supervisor',
      'Audit log',
      'Gateway',
      null,
    ]);
    for (const name of SANDBOX) expect(r.shown(name), name).toBe(true);
    // In already: no glow waits for it.
    expect(r.run(725)).toBe(false);
    expect(r.edges()).toBeCloseTo(0.05);
  });

  test('a failed sandbox hides the glass, the door, the guard and the camera again', () => {
    const r = room();
    r.apply({ kind: 'piece', piece: 'sandbox', state: 'applying' });
    r.run(BEAT_MS * 2 + 100);
    for (const name of SANDBOX) expect(r.shown(name), name).toBe(true);
    r.apply({ kind: 'piece', piece: 'sandbox', state: 'failed' });
    for (const name of SANDBOX) expect(r.shown(name), name).toBe(false);
    expect(r.beats.at(-1)).toBeNull();
    const said = r.beats.length;
    // Nothing of it comes back, and nothing more is said.
    expect(r.run(6000)).toBe(false);
    for (const name of SANDBOX) expect(r.shown(name), name).toBe(false);
    expect(r.beats).toHaveLength(said);

    // Tried again, the beats play from the first.
    r.apply({ kind: 'piece', piece: 'sandbox', state: 'applying' });
    expect(r.beats.at(-1)).toEqual(beat(0, 'Sandbox', 'Nothing gets in or out yet.'));
    expect(r.shown('glass')).toBe(true);
  });

  test('a sandbox that fails while its glass glows for it goes dark and goes', () => {
    const r = room();
    r.apply({ kind: 'piece', piece: 'sandbox', state: 'applying' });
    r.run(BEAT_MS * 4 + 200);
    expect(r.run(725)).toBe(true);
    expect(r.edges()).toBeGreaterThan(1);
    const said = r.beats.length;
    r.apply({ kind: 'piece', piece: 'sandbox', state: 'failed' });
    expect(r.run(FRAME)).toBe(false);
    expect(r.edges()).toBeCloseTo(0.05);
    for (const name of SANDBOX) expect(r.shown(name), name).toBe(false);
    // Its beats were over: nothing more is said of them.
    expect(r.beats).toHaveLength(said);
    expect(r.run(3000)).toBe(false);
    expect(r.edges()).toBeCloseTo(0.05);
  });

  test('a sandbox that is in with no beats played is there at once, with nothing said', () => {
    const r = room();
    r.apply({ kind: 'piece', piece: 'sandbox', state: 'in' });
    for (const name of SANDBOX) expect(r.shown(name), name).toBe(true);
    expect(r.get('glass').position.y).toBe(0);
    expect(r.get('door').position.y).toBe(0);
    expect(r.shown('pane:door')).toBe(true);
    expect(r.beats).toEqual([]);
  });

  test('settle() leaves them all standing at rest, their beats over', () => {
    const r = room();
    r.apply({ kind: 'piece', piece: 'sandbox', state: 'applying' });
    r.settle();
    for (const name of SANDBOX) {
      expect(r.shown(name), name).toBe(true);
      expect(r.get(name).position.y, name).toBe(0);
      expect(r.get(name).scale.toArray(), name).toEqual([1, 1, 1]);
    }
    expect(r.beats.map((b) => b?.index ?? null)).toEqual([0, 1, 2, 3, null]);
  });

  test('with calm motion each appears in place on its beat, and the glow holds steady', () => {
    const r = room({ calm: true });
    r.apply({ kind: 'piece', piece: 'sandbox', state: 'applying' });
    expect(r.shown('glass')).toBe(true);
    expect(r.get('glass').position.y).toBe(0);
    expect(r.shown('door')).toBe(false);
    expect(r.shown('guard')).toBe(false);
    r.run(BEAT_MS);
    expect(r.shown('door')).toBe(true);
    expect(r.get('door').position.y).toBe(0);
    expect(r.shown('guard')).toBe(true);
    expect(r.get('guard').position.y).toBe(0);
    expect(r.shown('auditCam')).toBe(false);
    r.run(BEAT_MS);
    expect(r.shown('auditCam')).toBe(true);
    expect(r.get('auditCam').position.y).toBe(0);
    r.run(BEAT_MS * 2 + 200);
    expect(r.beats.map((b) => b?.index ?? null)).toEqual([0, 1, 2, 3, null]);
    // Still being made: the edges glow, and nothing moves.
    expect(r.run(700)).toBe(false);
    const steady = r.edges();
    expect(steady).toBeGreaterThan(0.05);
    r.run(400);
    expect(r.edges()).toBe(steady);
    r.apply({ kind: 'piece', piece: 'sandbox', state: 'in' });
    r.run(FRAME);
    expect(r.edges()).toBeCloseTo(0.05);
  });
});

describe('the inference policy', () => {
  test('with the sandbox alone the door is there, and the inference policy brings none', () => {
    const r = room();
    r.sync({ pieces: ['sandbox'] });
    // The door stands in its pane, cut, with no rule on it and no lane from it.
    expect(r.shown('door')).toBe(true);
    expect(r.shown('pane:solid')).toBe(false);
    expect(r.shown('pane:door')).toBe(true);
    expect(r.get('door').position.y).toBe(0);
    expect(r.anchors().plates).toEqual({});
    expect(r.shown('lane:spark')).toBe(false);
    r.run(FRAME);
    expect(r.tone('door:ring')).toBe('76b900');
    expect(r.glow('door:ring')).toBe(3);

    const local = { host: 'host.openshell.internal', port: 8000 };
    r.apply(
      { kind: 'piece', piece: 'inference', state: 'in' },
      { kind: 'plate', ...model(MODEL) },
      { kind: 'plate', ...model(local) },
    );
    // The door stays where it stands: nothing of it falls in again, and no dust rises at it.
    expect(r.count('door')).toBe(1);
    expect(r.get('door').position.y).toBe(0);
    r.run(FRAME);
    expect(r.get('door').position.y).toBe(0);
    expect(r.sparks()).toBe(0);
    expect(r.tone('door:ring')).toBe('76b900');
    expect(r.glow('door:ring')).toBe(3);

    // The plates wait for the lanes: the first 1500 ms on, the next 380 ms later.
    r.run(1400);
    expect(r.get('door').position.y).toBe(0);
    expect(r.shown('lane:spark')).toBe(true);
    expect(r.shown(named(MODEL))).toBe(false);
    r.run(50);
    expect(r.shown(named(MODEL))).toBe(true);
    expect(r.shown(named(local))).toBe(false);
    r.run(380);
    expect(r.shown(named(local))).toBe(true);

    r.settle();
    near(r.at(named(MODEL)), slot(0));
    near(r.at(named(local)), slot(1));
    expect(Object.keys(r.anchors().plates)).toEqual([
      'inference.example.com:443',
      'host.openshell.internal:8000',
    ]);
    // At rest the ring is its idle green.
    r.run(FRAME);
    expect(r.glow('door:ring')).toBe(3);
  });

  test('plates that came just before their piece wait for its beat all the same', () => {
    const r = room();
    r.sync({ pieces: ['sandbox'] });
    r.apply({ kind: 'plate', ...model(MODEL) }, { kind: 'piece', piece: 'inference', state: 'in' });
    r.run(1450);
    expect(r.shown(named(MODEL))).toBe(false);
    r.run(50);
    expect(r.shown(named(MODEL))).toBe(true);
  });

  test.each([FRAME, FRAME * 4])(
    'plates that come %i ms before the inference policy wait for it, and land on its beats',
    (early) => {
      const r = room();
      r.sync({ pieces: ['sandbox'] });
      const local = { host: 'host.openshell.internal', port: 8000 };
      r.apply({ kind: 'plate', ...model(MODEL) }, { kind: 'plate', ...model(local) });
      r.run(early);
      // Nothing lands ahead of its piece: no plate, no sparks, and nothing waits to move.
      expect(r.has(named(MODEL))).toBe(false);
      expect(r.sparks()).toBe(0);
      expect(r.tweens.nextStart()).toBeNull();
      expect(r.anchors().plates).toEqual({});

      r.apply({ kind: 'piece', piece: 'inference', state: 'in' });
      r.run(1450);
      expect(r.has(named(MODEL))).toBe(false);
      r.run(50);
      expect(r.shown(named(MODEL))).toBe(true);
      expect(r.has(named(local))).toBe(false);
      r.run(380);
      expect(r.shown(named(local))).toBe(true);
      r.settle();
      near(r.at(named(MODEL)), slot(0));
      near(r.at(named(local)), slot(1));
    },
  );

  test("the models' plates that come once their piece has been in a while land at once, one after another", () => {
    const r = room();
    r.sync({ pieces: ['sandbox'] });
    r.apply({ kind: 'piece', piece: 'inference', state: 'in' });
    r.run(4000);
    const local = { host: 'host.openshell.internal', port: 8000 };
    r.apply({ kind: 'plate', ...model(MODEL) }, { kind: 'plate', ...model(local) });
    r.run(FRAME);
    expect(r.shown(named(MODEL))).toBe(true);
    expect(r.has(named(local))).toBe(false);
    r.run(380);
    expect(r.shown(named(local))).toBe(true);
  });

  test('lanes only for picked homes', () => {
    const lanes = (homes: BoothRoomState['homes'], pieces: PieceName[]) => {
      const r = room();
      r.sync({ homes, pieces });
      return { spark: r.shown('lane:spark'), cloud: r.shown('lane:cloud') };
    };
    const inn: PieceName[] = ['sandbox', 'inference'];
    expect(lanes({ spark: true, cloud: false }, inn)).toEqual({ spark: true, cloud: false });
    expect(lanes({ spark: false, cloud: true }, inn)).toEqual({ spark: false, cloud: true });
    expect(lanes({ spark: true, cloud: true }, inn)).toEqual({ spark: true, cloud: true });
    expect(lanes({ spark: false, cloud: false }, inn)).toEqual({ spark: false, cloud: false });
    // No lane before the inference policy, whatever the homes.
    expect(lanes({ spark: true, cloud: true }, ['sandbox'])).toEqual({
      spark: false,
      cloud: false,
    });

    // As the piece goes in, they draw themselves out from the door, 650 ms after it.
    const r = room();
    r.sync({ homes: { spark: false, cloud: true }, pieces: ['sandbox'] });
    r.apply({ kind: 'piece', piece: 'inference', state: 'in' });
    r.run(600);
    expect(r.shown('lane:cloud')).toBe(false);
    r.run(50);
    expect(r.shown('lane:cloud')).toBe(true);
    expect(r.shown('lane:spark')).toBe(false);
    const fiber = (r.get('fiber:cloud') as Mesh).geometry;
    expect(fiber.drawRange.count).toBe(0);
    r.settle();
    expect(fiber.drawRange.count).toBe(Infinity);
  });

  test('think glows the lane until it stops', () => {
    const r = room();
    r.sync({ homes: { spark: true, cloud: true }, pieces: ['sandbox', 'inference'] });
    r.run(FRAME);
    expect(r.glow('fiber:spark')).toBe(11);
    expect(r.glow('fiber:cloud')).toBe(11);

    r.apply({ kind: 'think', lane: 'spark', on: true });
    expect(r.run(FRAME)).toBe(true);
    expect(r.glow('fiber:spark')).toBe(20);
    // The way out of the door glows with it; the cloud's own stretch does not.
    expect(r.glow('fiber:trunk')).toBe(20);
    expect(r.glow('fiber:cloud')).toBe(11);
    // It glows for as long as the model thinks.
    expect(r.run(8000)).toBe(true);
    expect(r.glow('fiber:spark')).toBe(20);

    r.apply({ kind: 'think', lane: 'spark', on: false });
    r.run(450);
    expect(r.glow('fiber:spark')).toBeLessThan(20);
    expect(r.glow('fiber:spark')).toBeGreaterThan(11);
    expect(r.run(450)).toBe(false);
    expect(r.glow('fiber:spark')).toBe(11);
    expect(r.glow('fiber:trunk')).toBe(11);

    r.apply({ kind: 'think', lane: 'cloud', on: true });
    r.run(FRAME);
    expect(r.glow('fiber:cloud')).toBe(20);
    expect(r.glow('fiber:spark')).toBe(11);
    // settle() ends no thinking: the lane glows until the model stops.
    r.settle();
    r.run(FRAME);
    expect(r.glow('fiber:cloud')).toBe(20);
    r.apply({ kind: 'think', lane: 'cloud', on: false });
    r.settle();
    expect(r.glow('fiber:cloud')).toBe(11);
  });

  test('a lane left thinking for 30 s goes dark by itself', () => {
    const r = room();
    r.sync({ homes: { spark: true, cloud: false }, pieces: ['sandbox', 'inference'] });
    r.apply({ kind: 'think', lane: 'spark', on: true });
    expect(r.run(29_000)).toBe(true);
    expect(r.glow('fiber:spark')).toBe(20);
    r.run(2000);
    expect(r.glow('fiber:spark')).toBe(11);
  });

  test('with calm motion a thinking lane glows, and nothing moves', () => {
    const r = room({ calm: true });
    r.sync({ homes: { spark: true, cloud: false }, pieces: ['sandbox', 'inference'] });
    r.apply({ kind: 'think', lane: 'spark', on: true });
    expect(r.run(FRAME)).toBe(false);
    expect(r.glow('fiber:spark')).toBe(20);
  });
});

describe('the plates on the door', () => {
  test('plate and unplate', () => {
    const r = room();
    r.sync({ pieces: ['sandbox', 'inference'], plates: [model(MODEL)] });
    // A snapshot's plate is on the door at once.
    near(r.at(named(MODEL)), slot(0));

    // A new one drops onto the door, under the last.
    r.apply({ kind: 'plate', ...GITHUB, mine: true });
    r.run(FRAME);
    expect(r.shown(named(GITHUB))).toBe(true);
    expect(r.at(named(GITHUB)).y).toBeGreaterThan(slot(1).y + 0.5);
    r.settle();
    near(r.at(named(GITHUB)), slot(1));
    expect(Object.keys(r.anchors().plates)).toEqual([
      'inference.example.com:443',
      'raw.githubusercontent.com:443',
    ]);
    near(r.where(r.anchors().plates['raw.githubusercontent.com:443']), slot(1));

    // The one the visitor let in has a white rim.
    const rim = (plate: typeof MODEL) => r.get(named(plate)).getObjectByName('rim')!;
    expect(rim(GITHUB).visible).toBe(true);
    expect(rim(MODEL).visible).toBe(false);
    expect(((rim(GITHUB) as Mesh).material as MeshStandardMaterial).emissive.getHexString()).toBe(
      'ffffff',
    );

    // The same plate again is still one plate, and takes what the command says of whose it is.
    r.apply({ kind: 'plate', ...GITHUB, mine: false });
    r.settle();
    expect(Object.keys(r.anchors().plates)).toHaveLength(2);
    expect(rim(GITHUB).visible).toBe(false);

    // Taken off, it is gone, and the rest close up.
    r.apply({ kind: 'unplate', ...MODEL });
    r.settle();
    expect(r.shown(named(MODEL))).toBe(false);
    near(r.at(named(GITHUB)), slot(0));
    expect(Object.keys(r.anchors().plates)).toEqual(['raw.githubusercontent.com:443']);

    // One that is not there changes nothing.
    r.apply({ kind: 'unplate', host: 'nowhere.example', port: 443 });
    r.settle();
    expect(Object.keys(r.anchors().plates)).toEqual(['raw.githubusercontent.com:443']);
  });

  test("the tools' plates land 450 ms apart, the first 380 ms after the piece", () => {
    const r = room();
    r.sync({ pieces: ['sandbox', 'inference'], plates: [model(MODEL)] });
    const geo = { host: 'geocoding-api.open-meteo.com', port: 443 };
    r.apply(
      { kind: 'piece', piece: 'tools', state: 'in' },
      { kind: 'plate', ...tool(WEATHER) },
      { kind: 'plate', ...tool(geo) },
    );
    r.run(350);
    expect(r.shown(named(WEATHER))).toBe(false);
    r.run(30);
    expect(r.shown(named(WEATHER))).toBe(true);
    expect(r.shown(named(geo))).toBe(false);
    r.run(450);
    expect(r.shown(named(geo))).toBe(true);
    r.settle();
    near(r.at(named(WEATHER)), slot(1));
    near(r.at(named(geo)), slot(2));
  });

  test("an eighth plate starts a second column, clear of the glass's base and the lane's plug", () => {
    const r = room();
    const plates = Array.from({ length: 8 }, (_, i) => ({ host: `h${i}.example`, port: 443 }));
    r.sync({
      pieces: ['sandbox', 'inference', 'tools'],
      plates: plates.map((p) => ({ ...p, mine: false })),
    });
    near(r.at(named(plates[6])), slot(6));
    const eighth = r.at(named(plates[7]));
    expect(eighth.y).toBeCloseTo(slot(0).y);
    // A plate is 0.27 wide: the columns do not touch.
    expect(eighth.z).toBeGreaterThan(slot(0).z + 0.27);
  });

  test.each([FRAME, FRAME * 4])(
    "the tools' plates that come %i ms before their piece wait for it, and land 450 ms apart",
    (early) => {
      // Whatever the door already holds: a model's plate, or nothing yet.
      for (const held of [[model(MODEL)], []]) {
        const r = room();
        r.sync({ pieces: ['sandbox', 'inference'], plates: held });
        const geo = { host: 'geocoding-api.open-meteo.com', port: 443 };
        r.apply({ kind: 'plate', ...tool(WEATHER) }, { kind: 'plate', ...tool(geo) });
        r.run(early);
        expect(r.has(named(WEATHER)), `${held.length} held`).toBe(false);
        expect(r.has(named(geo))).toBe(false);
        expect(r.tweens.nextStart()).toBeNull();

        r.apply({ kind: 'piece', piece: 'tools', state: 'in' });
        r.run(350);
        expect(r.has(named(WEATHER))).toBe(false);
        r.run(30);
        expect(r.shown(named(WEATHER))).toBe(true);
        expect(r.has(named(geo))).toBe(false);
        r.run(450);
        expect(r.shown(named(geo))).toBe(true);
        r.settle();
        near(r.at(named(WEATHER)), slot(held.length));
        near(r.at(named(geo)), slot(held.length + 1));
        expect(Object.keys(r.anchors().plates)).toHaveLength(held.length + 2);
      }
    },
  );

  test("a tools' plate that comes while the models' are still landing waits for its piece all the same", () => {
    const r = room();
    r.sync({ pieces: ['sandbox'] });
    const local = { host: 'host.openshell.internal', port: 8000 };
    r.apply(
      { kind: 'piece', piece: 'inference', state: 'in' },
      { kind: 'plate', ...model(MODEL) },
      { kind: 'plate', ...model(local) },
    );
    // The first model's plate is on its way down; the second is booked for 1880 ms.
    r.run(1600);
    expect(r.shown(named(MODEL))).toBe(true);
    expect(r.has(named(local))).toBe(false);
    r.apply({ kind: 'plate', ...tool(WEATHER) });
    r.run(300);
    expect(r.shown(named(local))).toBe(true);
    // It takes no turn among them, however long the door stands.
    r.run(3000);
    expect(r.has(named(WEATHER))).toBe(false);
    expect(r.tweens.nextStart()).toBeNull();

    r.apply({ kind: 'piece', piece: 'tools', state: 'in' });
    r.run(350);
    expect(r.has(named(WEATHER))).toBe(false);
    r.run(30);
    expect(r.shown(named(WEATHER))).toBe(true);
    r.settle();
    near(r.at(named(WEATHER)), slot(2));
  });

  test('a plate with no piece of its own goes up at once where the door stands, and waits for the sandbox, which brings the door, where it does not', () => {
    // An older caller's plate, then a host the visitor let in: neither is held for the tools.
    const r = room();
    r.sync({ pieces: ['sandbox', 'inference'], plates: [model(MODEL)] });
    r.run(2000);
    r.apply({ kind: 'plate', ...WEATHER, mine: false }, { kind: 'plate', ...GITHUB, mine: true });
    r.run(FRAME);
    expect(r.shown(named(WEATHER))).toBe(true);
    expect(r.has(named(GITHUB))).toBe(false);
    r.run(380);
    expect(r.shown(named(GITHUB))).toBe(true);
    r.settle();
    near(r.at(named(WEATHER)), slot(1));
    near(r.at(named(GITHUB)), slot(2));

    // The door stands with the sandbox alone: there it goes up at once too.
    const alone = room();
    alone.sync({ pieces: ['sandbox'] });
    alone.apply({ kind: 'plate', ...GITHUB, mine: true });
    alone.run(FRAME);
    expect(alone.shown(named(GITHUB))).toBe(true);
    alone.settle();
    near(alone.at(named(GITHUB)), slot(0));

    // With no sandbox there is no door, and nowhere for it to go up: it waits, and comes with
    // the sandbox.
    const bare = room();
    bare.sync();
    bare.apply({ kind: 'plate', ...GITHUB, mine: true });
    bare.run(FRAME * 4);
    expect(bare.has(named(GITHUB))).toBe(false);
    expect(bare.tweens.nextStart()).toBeNull();
    bare.apply({ kind: 'piece', piece: 'sandbox', state: 'in' });
    bare.run(FRAME);
    expect(bare.shown(named(GITHUB))).toBe(true);
    bare.settle();
    near(bare.at(named(GITHUB)), slot(0));
  });

  test("a plate whose piece is in goes up at once: a model's that comes late is not held for the tools", () => {
    const local = { host: 'host.openshell.internal', port: 8000 };
    const geo = { host: 'geocoding-api.open-meteo.com', port: 443 };
    // After the tools' piece is in.
    const r = room();
    r.sync({
      pieces: ['sandbox', 'inference', 'tools'],
      plates: [model(MODEL), tool(WEATHER)],
    });
    r.run(2000);
    r.apply({ kind: 'plate', ...model(local) });
    r.run(FRAME);
    expect(r.shown(named(local))).toBe(true);
    r.settle();
    near(r.at(named(local)), slot(2));
    r.apply({ kind: 'plate', ...tool(geo) });
    r.run(FRAME);
    expect(r.shown(named(geo))).toBe(true);

    // And before it: the inference policy is in, so its plate is not the tools' to wait for.
    const before = room();
    before.sync({ pieces: ['sandbox', 'inference'], plates: [model(MODEL)] });
    before.run(2000);
    before.apply({ kind: 'plate', ...model(local) });
    before.run(FRAME);
    expect(before.shown(named(local))).toBe(true);
  });

  test('a plate taken off again before its piece arrives never shows', () => {
    const r = room();
    r.sync({ pieces: ['sandbox', 'inference'], plates: [model(MODEL)] });
    r.apply({ kind: 'plate', ...tool(WEATHER) });
    r.run(FRAME);
    r.apply({ kind: 'unplate', ...WEATHER });
    r.run(FRAME);
    r.apply({ kind: 'piece', piece: 'tools', state: 'in' });
    r.run(3000);
    expect(r.has(named(WEATHER))).toBe(false);
    expect(Object.keys(r.anchors().plates)).toEqual(['inference.example.com:443']);

    // Nor a model's that waited for the inference policy.
    const bare = room();
    bare.sync({ pieces: ['sandbox'] });
    bare.apply({ kind: 'plate', ...model(MODEL) });
    bare.run(FRAME);
    bare.apply({ kind: 'unplate', ...MODEL });
    bare.apply({ kind: 'piece', piece: 'inference', state: 'in' });
    bare.run(3000);
    expect(bare.has(named(MODEL))).toBe(false);
    expect(bare.anchors().plates).toEqual({});
  });

  test('a plate taken off and put back while it is still leaving is one plate on the door', () => {
    for (const between of [0, FRAME]) {
      const r = room();
      r.sync({
        pieces: ['sandbox', 'inference', 'tools'],
        plates: [model(MODEL), tool(WEATHER)],
      });
      r.apply({ kind: 'plate', ...tool(WEATHER) }, { kind: 'unplate', ...WEATHER });
      if (between > 0) r.run(between);
      r.apply({ kind: 'plate', ...tool(WEATHER) });
      r.settle();
      expect(r.count(named(WEATHER)), `${between} ms apart`).toBe(1);
      near(r.at(named(WEATHER)), slot(1));
      expect(Object.keys(r.anchors().plates)).toEqual([
        'inference.example.com:443',
        'api.open-meteo.com:443',
      ]);
    }
  });

  test('the door has room for 21 plates: one more waits, unseen, until one goes', () => {
    const r = room();
    const plates = Array.from({ length: 22 }, (_, i) => ({ host: `h${i}.example`, port: 443 }));
    r.sync({ pieces: ALL, plates: plates.map((p) => ({ ...p, mine: false })), lamp: 'idle' });
    // Three columns of seven, the last still on the glass; the 22nd would hang over its corner.
    near(r.at(named(plates[20])), slot(20));
    expect(slot(20).z + 0.135).toBeLessThan(CASE.d / 2 - CASE.t);
    expect(slot(21).z + 0.135).toBeGreaterThan(CASE.d / 2);
    expect(r.has(named(plates[21]))).toBe(false);
    expect(Object.keys(r.anchors().plates)).toHaveLength(21);
    expect(r.anchors().plates['h21.example:443']).toBeUndefined();

    // One that comes by itself past the door's room waits as well.
    r.apply({ kind: 'plate', ...GITHUB, mine: true });
    r.run(2000);
    expect(r.has(named(GITHUB))).toBe(false);
    expect(r.run(FRAME)).toBe(false);
    expect(r.tweens.nextStart()).toBeNull();

    // Room frees: the first that waited lands in the last place, and the next still has none.
    r.apply({ kind: 'unplate', ...plates[3] });
    r.settle();
    near(r.at(named(plates[21])), slot(20));
    expect(r.has(named(GITHUB))).toBe(false);
    expect(Object.keys(r.anchors().plates)).toHaveLength(21);
    r.apply({ kind: 'unplate', ...plates[4] });
    r.settle();
    near(r.at(named(GITHUB)), slot(20));
    expect(Object.keys(r.anchors().plates)).toHaveLength(21);
  });

  test('with calm motion everything of a piece stands at once as the piece goes in', () => {
    const r = room({ calm: true });
    r.sync({ pieces: ['sandbox'] });
    const local = { host: 'host.openshell.internal', port: 8000 };
    // Ahead of their pieces, frames before: they wait all the same.
    r.apply({ kind: 'plate', ...model(MODEL) }, { kind: 'plate', ...tool(WEATHER) });
    r.run(FRAME * 4);
    expect(r.has(named(MODEL))).toBe(false);
    expect(r.has(named(WEATHER))).toBe(false);

    // The lanes, and the model's plate on the door, in place, with nothing moving or waiting to.
    r.apply({ kind: 'piece', piece: 'inference', state: 'in' });
    expect(r.get('door').position.y).toBe(0);
    expect(r.shown('lane:spark')).toBe(true);
    expect((r.get('fiber:spark') as Mesh).geometry.drawRange.count).toBe(Infinity);
    near(r.at(named(MODEL)), slot(0));
    expect(r.has(named(WEATHER))).toBe(false);
    expect(r.sparks()).toBe(0);
    expect(r.tweens.nextStart()).toBeNull();

    r.apply({ kind: 'piece', piece: 'tools', state: 'in' });
    near(r.at(named(WEATHER)), slot(1));
    // One that comes once its piece is in is on the door at once.
    r.apply({ kind: 'plate', ...model(local) });
    near(r.at(named(local)), slot(2));
    expect(r.sparks()).toBe(0);
    expect(r.tweens.nextStart()).toBeNull();
    expect(r.run(FRAME)).toBe(false);
  });

  test('a plate that has gone leaves nothing behind for a snapshot to stop', () => {
    // How many owners of animations a snapshot stops, after so many plates have come and gone.
    const stopped = (cycles: number) => {
      const r = room();
      r.sync({ pieces: ALL, lamp: 'idle' });
      for (let i = 0; i < cycles; i += 1) {
        r.apply({ kind: 'plate', ...GITHUB, mine: true });
        r.settle();
        r.apply({ kind: 'unplate', ...GITHUB });
        r.settle();
      }
      const cancel = vi.spyOn(r.tweens, 'cancel');
      r.sync({ pieces: ALL, lamp: 'idle' });
      return new Set(cancel.mock.calls.map(([owner]) => owner)).size;
    };
    expect(stopped(5)).toBe(stopped(0));
  });
});

describe('the sub-step of a key going into the safe', () => {
  test('names whose key it is, under the safe\'s own name, with a bar for each key, in each wording', () => {
    const said = (piece: 'inference' | 'provider', tools: Parameters<typeof keyedTools>[0] = []) =>
      keyBeat(piece, tools);
    expect(said('inference')).toEqual({
      piece: 'inference',
      index: 0,
      total: 1,
      title: 'Provider safe',
      line: "Your model's key goes in, outside the glass.",
      keys: ['Model API key'],
    });
    // The model's key is the model's, whatever tools the build has.
    expect(said('inference', ['govinfo', 'web_search'])).toEqual(said('inference'));
    // A tool's key goes in with the provider, which is the piece its caption is numbered by.
    expect(said('provider', ['weather', 'govinfo'])).toEqual({
      piece: 'provider',
      index: 0,
      total: 1,
      title: 'Provider safe',
      line: "Law search's key goes in, outside the glass.",
      keys: ['Law search API key'],
    });
    expect(said('provider', ['web_search'])).toMatchObject({
      line: "Web search's key goes in, outside the glass.",
      keys: ['Web search API key'],
    });
    // Both, in the builder's order whichever came first.
    for (const tools of [
      ['govinfo', 'web_search'],
      ['web_search', 'calendar', 'govinfo'],
    ] as Parameters<typeof keyedTools>[0][]) {
      expect(said('provider', tools)).toMatchObject({
        line: "Law search's and Web search's keys go in, outside the glass.",
        keys: ['Law search API key', 'Web search API key'],
      });
    }
    // While a key is typed, its sub-step is not marked done.
    expect(said('inference').done).toBeUndefined();
    expect(said('provider', ['govinfo', 'web_search']).done).toBeUndefined();
  });

  test('once its keys are typed the same sub-step is said done: that the keys are added, and where the real ones stay', () => {
    const one = 'The real key stays outside the glass. The agent holds only a placeholder.';
    const more = 'The real keys stay outside the glass. The agent holds only placeholders.';
    // The same piece, the same bars, in the same order: only its title and its line change.
    expect(keyBeat('inference', [], true)).toEqual({
      ...keyBeat('inference'),
      title: 'Key added',
      line: one,
      done: true,
    });
    expect(keyBeat('provider', ['weather', 'govinfo'], true)).toEqual({
      ...keyBeat('provider', ['weather', 'govinfo']),
      title: 'Key added',
      line: one,
      done: true,
    });
    expect(keyBeat('provider', ['web_search', 'govinfo'], true)).toEqual({
      ...keyBeat('provider', ['web_search', 'govinfo']),
      title: 'Keys added',
      line: more,
      done: true,
    });
  });

  test('a bar says whose key it is and no more: no key, nor a part of one, is in a beat', () => {
    const beats = [
      keyBeat('inference'),
      keyBeat('provider', ['govinfo']),
      keyBeat('provider', ['govinfo', 'web_search']),
      keyBeat('inference', [], true),
      keyBeat('provider', ['govinfo', 'web_search'], true),
    ];
    for (const { keys } of beats) {
      for (const name of keys ?? []) expect(name).toMatch(/^(Model|Law search|Web search) API key$/);
    }
  });

  test('a key is typed into its bar in eight dots, in 1300 ms for them all, the bars rest 180 ms before the keys drop, and the caption stays done for 2600 ms', () => {
    expect(KEY_TYPING).toEqual({ dots: 8, ms: 1300, rest: 180, done: 2600 });
  });

  test('the tools that take a key are GovInfo and Web Search, and no other', () => {
    expect(keyedTools(['weather', 'web_search', 'calendar', 'govinfo'])).toEqual([
      'govinfo',
      'web_search',
    ]);
    expect(
      keyedTools([
        'weather',
        'wikipedia',
        'open_library',
        'the_met',
        'yahoo_finance',
        'chart',
        'calendar',
        'codelab',
        'easel',
        'email',
      ]),
    ).toEqual([]);
    expect(keyedTools([])).toEqual([]);
  });
});

describe("the part's tweens", () => {
  test('an owner released is stopped and forgotten: a snapshot has nothing of it to stop', () => {
    const tweens = new Tweens(() => 0);
    const anim = partTweens(tweens);
    const gone = {};
    const kept = {};
    const value = { k: 0 };
    anim.to(value, { k: 1 }, 100, { owner: gone });
    anim.after(100, () => {}, kept);
    anim.release(gone);
    tweens.settle();
    expect(value.k).toBe(0);

    anim.after(100, () => {}, kept);
    const cancel = vi.spyOn(tweens, 'cancel');
    anim.stopAll();
    expect(cancel.mock.calls.map(([owner]) => owner)).toEqual([kept]);
    expect(tweens.nextStart()).toBeNull();
  });
});

describe('the lamp over the door', () => {
  test('lamp looks', () => {
    const r = room();
    r.sync({ pieces: ['sandbox', 'inference', 'tools', 'provider'] });
    // No lamp before the fifth piece.
    expect(r.shown('lamp')).toBe(false);

    // It rises over the door's frame and lights, a steady low amber.
    r.apply({ kind: 'piece', piece: 'approvals', state: 'in' });
    expect(r.shown('lamp')).toBe(true);
    r.settle();
    r.run(FRAME);
    const idle = r.glow('lamp:lens');
    expect(r.tone('lamp:lens')).toBe('ffb300');
    expect(idle).toBeGreaterThan(0);
    expect(r.run(300)).toBe(false);
    expect(r.glow('lamp:lens')).toBe(idle);
    expect(r.light('light:amber')).toBe(0);
    expect(r.tone('door:ring')).toBe('76b900');

    // While a request waits for the visitor it pulses, the door's ring and its light with it, and
    // the door rattles in its frame.
    r.apply({ kind: 'lamp', look: 'amber' });
    const seen = new Set<number>();
    let rattled = false;
    for (let i = 0; i < 40; i += 1) {
      expect(r.run(FRAME)).toBe(true);
      seen.add(r.glow('lamp:lens'));
      expect(r.glow('lamp:lens')).toBeGreaterThan(idle);
      expect(r.light('light:amber')).toBeGreaterThan(0);
      rattled ||= r.get('door:leaf').rotation.y > 0.01;
    }
    expect(seen.size).toBeGreaterThan(10);
    expect(rattled).toBe(true);
    expect(r.tone('door:ring')).toBe('ffb300');

    // Decided: steady and low again, the door still.
    r.apply({ kind: 'lamp', look: 'idle' });
    expect(r.run(FRAME)).toBe(false);
    expect(r.glow('lamp:lens')).toBe(idle);
    expect(r.light('light:amber')).toBe(0);
    expect(r.tone('door:ring')).toBe('76b900');
    expect(r.get('door:leaf').rotation.y).toBe(0);

    r.apply({ kind: 'lamp', look: 'off' });
    r.run(FRAME);
    expect(r.glow('lamp:lens')).toBe(0);
  });

  test('a snapshot with a request waiting shows the lamp amber at once', () => {
    const r = room();
    r.sync({ pieces: ALL, lamp: 'amber' });
    expect(r.shown('lamp')).toBe(true);
    expect(r.run(FRAME)).toBe(true);
    expect(r.light('light:amber')).toBeGreaterThan(0);
    expect(r.tone('door:ring')).toBe('ffb300');
  });

  test('with calm motion a waiting lamp glows amber, steady, and the door is still', () => {
    const r = room({ calm: true });
    r.sync({ pieces: ALL, lamp: 'idle' });
    r.run(FRAME);
    const idle = r.glow('lamp:lens');
    r.apply({ kind: 'lamp', look: 'amber' });
    expect(r.run(FRAME)).toBe(false);
    const amber = r.glow('lamp:lens');
    expect(amber).toBeGreaterThan(idle);
    r.run(700);
    expect(r.glow('lamp:lens')).toBe(amber);
    expect(r.get('door:leaf').rotation.y).toBe(0);
  });
});

describe('requests at the door', () => {
  test('one let through flicks the door open, its ring green, and shut again', () => {
    const r = room();
    r.sync({ pieces: ['sandbox', 'inference'], plates: [model(MODEL)] });
    r.run(FRAME);
    expect(r.glow('door:ring')).toBe(3);

    const resting = r.get('guard:wave').rotation.z;
    r.apply({ kind: 'flick' });
    r.run(250);
    expect(r.get('door:leaf').rotation.y).toBeCloseTo(0.85);
    expect(r.glow('door:ring')).toBe(9);
    expect(r.tone('door:ring')).toBe('76b900');
    // The plates' lights flash as it passes, and the guard waves it on.
    expect(r.glow(`${named(MODEL)}:led`)).toBeGreaterThan(12);
    expect(r.get('guard:wave').rotation.z).toBeLessThan(resting - 0.5);

    r.settle();
    r.run(FRAME);
    expect(r.get('door:leaf').rotation.y).toBe(0);
    expect(r.glow('door:ring')).toBe(3);
    expect(r.glow(`${named(MODEL)}:led`)).toBe(8.5);
    expect(r.get('guard:wave').rotation.z).toBeCloseTo(resting);
  });

  test('the camera turns to each request it records at the door, and its light blinks', () => {
    const r = room();
    r.sync({ pieces: ['sandbox', 'inference'] });
    r.run(FRAME);
    const base = r.get('auditCam:head').rotation.y;
    const steady = r.glow('auditCam:led');
    expect(steady).toBeGreaterThan(0);
    // From the front-left corner the door is a little to the right of where it rests looking.
    const toDoor = Math.atan2(CASE.w / 2 - AUDIT_CAM.x, DOOR.z - AUDIT_CAM.z);

    for (const request of [
      { kind: 'flick' },
      { kind: 'denyAtDoor', host: 'evil.example', port: 443 },
    ] satisfies SceneCommand[]) {
      r.apply(request);
      r.run(FRAME);
      expect(r.glow('auditCam:led'), request.kind).toBeGreaterThan(steady + 4);
      r.run(650);
      expect(r.get('auditCam:head').rotation.y, request.kind).toBeCloseTo(toDoor, 2);
      expect(r.glow('auditCam:led'), request.kind).toBe(steady);
      // It looks for 1700 ms, and turns back.
      r.run(900);
      expect(r.get('auditCam:head').rotation.y, request.kind).toBeCloseTo(toDoor, 2);
      r.settle();
      expect(r.get('auditCam:head').rotation.y, request.kind).toBe(base);
    }
  });

  test('with nothing of the shell in the room a request at the door moves nothing', () => {
    const r = room();
    r.sync();
    r.apply({ kind: 'flick' }, { kind: 'denyAtDoor', host: 'evil.example', port: 443 });
    expect(r.tweens.nextStart()).toBeNull();
    expect(r.run(FRAME)).toBe(false);
  });

  test("one stopped turns the ring red and puts the guard's hand up, for a moment", () => {
    const r = room();
    r.sync({ pieces: ['sandbox', 'inference'], plates: [model(MODEL)] });
    r.run(FRAME);
    expect(r.tone('guard:badge')).toBe('76b900');
    const down = r.get('guard:hand').rotation.z;

    r.apply({ kind: 'denyAtDoor', host: 'evil.example', port: 443 });
    r.run(FRAME);
    // No rule let it through: the rules' green lights do not flash for it.
    expect(r.glow(`${named(MODEL)}:led`)).toBe(8.5);
    r.run(350);
    expect(r.glow(`${named(MODEL)}:led`)).toBe(8.5);
    expect(r.tone('door:ring')).toBe('f44336');
    expect(r.light('light:red')).toBeGreaterThan(0);
    expect(r.tone('guard:badge')).toBe('f44336');
    expect(r.get('guard:hand').rotation.z).toBeGreaterThan(down + 2);
    // It holds for 1500 ms.
    r.run(1000);
    expect(r.tone('door:ring')).toBe('f44336');

    r.settle();
    r.run(FRAME);
    expect(r.tone('door:ring')).toBe('76b900');
    expect(r.glow('door:ring')).toBe(3);
    expect(r.light('light:red')).toBe(0);
    expect(r.tone('guard:badge')).toBe('76b900');
    expect(r.get('guard:hand').rotation.z).toBeCloseTo(down);
  });

  test('a stop that comes with its request plays as the request arrives, not as it sets off', () => {
    const RED = 'f44336';
    const IDLE = '76b900';
    const stop = { kind: 'denyAtDoor', host: 'evil.example', port: 443, arrives: 2000 } as const;
    const r = room();
    r.sync({ pieces: ['sandbox', 'inference'], plates: [model(MODEL)] });
    r.run(FRAME);
    const down = r.get('guard:hand').rotation.z;
    const stopping = () => r.tone('door:ring') === RED && r.get('guard:hand').rotation.z > down + 2;
    const atRest = () =>
      r.tone('door:ring') === IDLE && Math.abs(r.get('guard:hand').rotation.z - down) < 1e-6;

    // The request is on its way for 2 s: the guard has nothing to stop yet.
    r.apply(stop);
    r.run(1900);
    expect(atRest()).toBe(true);
    expect(r.light('light:red')).toBe(0);
    // It arrives: the hand goes up and the ring turns red, for their 1500 ms from then.
    r.run(100 + 350);
    expect(stopping()).toBe(true);
    r.run(1000);
    expect(r.tone('door:ring')).toBe(RED);
    r.run(600);
    expect(atRest()).toBe(true);

    // A snapshot of the same agent leaves the request flying, and so leaves its stop to come:
    // it plays as the request arrives, on the room the snapshot drew.
    const same = { pieces: ['sandbox', 'inference'] as PieceName[], plates: [model(MODEL)] };
    r.apply(stop);
    r.run(500);
    r.sync(same);
    r.run(1400);
    expect(atRest()).toBe(true);
    r.run(100 + 350);
    expect(stopping()).toBe(true);
    r.run(1600);
    expect(atRest()).toBe(true);
    // A home that came in since the last snapshot is the same agent's still.
    r.apply({ kind: 'appear', object: 'cloud' });
    r.apply(stop);
    r.run(500);
    r.sync({ ...same, homes: { spark: true, cloud: true } });
    r.run(1500 + 350);
    expect(stopping()).toBe(true);
    r.run(1600);

    // A snapshot of another agent takes the request away, and its stop with it: another build,
    // or other homes for its models. Nothing plays later.
    for (const other of [{ built: false }, { homes: { spark: true, cloud: false } }]) {
      r.sync({ ...same, homes: { spark: true, cloud: true } });
      r.apply(stop);
      r.run(500);
      r.sync({ ...same, homes: { spark: true, cloud: true }, ...other });
      for (let at = 0; at < 2400; at += 300) {
        r.run(300);
        expect(r.tone('door:ring')).toBe(IDLE);
        expect(r.light('light:red')).toBe(0);
      }
    }
    r.sync(same);
    r.run(FRAME);

    // settle() plays it at once, and to its end: it does not come later.
    r.apply(stop);
    r.settle();
    r.run(FRAME);
    expect(atRest()).toBe(true);
    r.run(2400);
    expect(atRest()).toBe(true);

    // A stop with no request in flight, as ever, is at once.
    r.apply({ kind: 'denyAtDoor', host: 'evil.example', port: 443 });
    r.run(350);
    expect(stopping()).toBe(true);
  });

  test('one let through flicks the door as its request arrives, not as it sets off', () => {
    const r = room();
    r.sync({ pieces: ['sandbox', 'inference'], plates: [model(MODEL)] });
    r.run(FRAME);
    const resting = r.get('guard:wave').rotation.z;
    const looking = r.get('auditCam:head').rotation.y;
    const pass = { kind: 'flick', arrives: 2000 } as const;
    const shut = () =>
      r.get('door:leaf').rotation.y === 0 &&
      r.glow('door:ring') === 3 &&
      r.glow(`${named(MODEL)}:led`) === 8.5 &&
      Math.abs(r.get('guard:wave').rotation.z - resting) < 1e-6 &&
      r.get('auditCam:head').rotation.y === looking;
    const open = () => r.get('door:leaf').rotation.y > 0.8 && r.glow('door:ring') === 9;

    // The request is on its way for 2 s: the door is shut, the guard and the camera still.
    r.apply(pass);
    for (let at = 0; at < 1900; at += 100) {
      r.run(100);
      expect(shut(), `${at + 100} ms`).toBe(true);
    }
    // It arrives: the leaf swings open, the ring green, the guard waves it on, the plates flash
    // and the camera turns.
    r.run(100 + 250);
    expect(open()).toBe(true);
    expect(r.glow(`${named(MODEL)}:led`)).toBeGreaterThan(12);
    expect(r.get('guard:wave').rotation.z).toBeLessThan(resting - 0.5);
    expect(r.get('auditCam:head').rotation.y).not.toBe(looking);
    r.settle();
    r.run(FRAME);
    expect(shut()).toBe(true);

    // Each request has its own: two that set off a second apart open the door a second apart.
    r.apply(pass);
    r.run(1000);
    r.apply(pass);
    r.run(1000 + 250);
    expect(open()).toBe(true);
    r.run(650);
    expect(r.get('door:leaf').rotation.y).toBeLessThan(0.8);
    r.run(100 + 250);
    expect(open()).toBe(true);
    r.settle();
    r.run(FRAME);

    // A snapshot of the same agent leaves the request flying, and its flick to come; one of
    // another agent takes the request away, and its flick with it.
    const same = { pieces: ['sandbox', 'inference'] as PieceName[], plates: [model(MODEL)] };
    r.apply(pass);
    r.run(500);
    r.sync(same);
    r.run(1400);
    expect(shut()).toBe(true);
    r.run(100 + 250);
    expect(open()).toBe(true);
    r.settle();
    r.apply(pass);
    r.run(500);
    r.sync({ ...same, built: false });
    for (let at = 0; at < 2400; at += 300) {
      r.run(300);
      expect(r.get('door:leaf').rotation.y).toBe(0);
    }
    r.sync(same);
    r.run(FRAME);

    // settle() plays it at once, and to its end: it does not come later.
    r.apply(pass);
    r.settle();
    r.run(FRAME);
    expect(shut()).toBe(true);
    r.run(2400);
    expect(shut()).toBe(true);

    // One with no request in flight, as ever, is at once.
    r.apply({ kind: 'flick' });
    r.run(250);
    expect(open()).toBe(true);
  });

  test('with calm motion a flick is at once, whenever its request is said to arrive', () => {
    const r = room({ calm: true });
    r.sync({ pieces: ['sandbox', 'inference'], plates: [model(MODEL)] });
    r.run(FRAME);
    const steady = r.glow('auditCam:led');
    r.apply({ kind: 'flick', arrives: 2000 });
    r.run(FRAME);
    // The camera's light blinks for the request it records: the door itself does not move.
    expect(r.glow('auditCam:led')).toBeGreaterThan(steady);
    expect(r.tweens.nextStart() ?? 0).toBeLessThan(2000);
  });

  test('one stop for one request: a later stop for its host joins the one that waits for it', () => {
    const RED = 'f44336';
    const IDLE = '76b900';
    const r = room();
    r.sync({ pieces: ['sandbox', 'inference'], plates: [model(MODEL)] });
    r.run(FRAME);
    const down = r.get('guard:hand').rotation.z;
    const up = () => r.get('guard:hand').rotation.z > down + 2;
    const evil = { kind: 'denyAtDoor', host: 'evil.example', port: 443 } as const;

    // The agent's request sets off; a command's own try for the same host lands a view later,
    // while the request is still on its way.
    r.apply({ ...evil, arrives: 2000 });
    r.run(800);
    r.apply(evil);
    r.run(350);
    expect(r.tone('door:ring')).toBe(IDLE);
    expect(up()).toBe(false);
    // The hand goes up once, as the request arrives, and comes down 1500 ms on: it is not
    // raised a second time, nor held up longer.
    r.run(850 + 350);
    expect(r.tone('door:ring')).toBe(RED);
    expect(up()).toBe(true);
    r.run(1300);
    expect(r.tone('door:ring')).toBe(IDLE);
    expect(up()).toBe(false);

    // Two for it in one view, as the director sends them, are one stop too.
    r.apply({ ...evil, arrives: 2000 }, { ...evil, arrives: 2000 });
    r.run(2000 + 350);
    expect(up()).toBe(true);
    r.run(1300);
    expect(up()).toBe(false);

    // A stop for another host meanwhile is its own, at once; and once the request has arrived,
    // a later stop for its host is at once again.
    r.apply({ ...evil, arrives: 2000 });
    r.apply({ kind: 'denyAtDoor', host: 'evil.example', port: 8443 });
    r.run(350);
    expect(r.tone('door:ring')).toBe(RED);
    r.run(1650 + 1500 + 300);
    expect(r.tone('door:ring')).toBe(IDLE);
    r.apply(evil);
    r.run(350);
    expect(r.tone('door:ring')).toBe(RED);
  });

  test('with calm motion a stop is at once, whenever its request is said to arrive', () => {
    const r = room({ calm: true });
    r.sync({ pieces: ['sandbox', 'inference'], plates: [model(MODEL)] });
    r.run(FRAME);
    r.apply({ kind: 'denyAtDoor', host: 'evil.example', port: 443, arrives: 2000 });
    r.run(FRAME);
    expect(r.tone('door:ring')).toBe('f44336');
    expect(r.tone('guard:badge')).toBe('f44336');
  });

  test('a request let through while a stop waits for its own shows at once, and the stop after', () => {
    const r = room();
    r.sync({ pieces: ['sandbox', 'inference'], plates: [model(MODEL)] });
    r.run(FRAME);
    r.apply({ kind: 'denyAtDoor', host: 'evil.example', port: 443, arrives: 2000 });
    r.apply({ kind: 'flick' });
    r.run(350);
    // The door is green for the one that passed: the stop has not played yet.
    expect(r.tone('door:ring')).toBe('76b900');
    expect(r.glow('door:ring')).toBe(9);
    r.run(1650 + 350);
    expect(r.tone('door:ring')).toBe('f44336');
  });

  test('of two requests at the door at once the ring shows the later, and rests when that is over', () => {
    const ring = (r: ReturnType<typeof room>) => `${r.tone('door:ring')} ${r.glow('door:ring')}`;
    const RED = 'f44336';
    const IDLE = '76b900 3';
    const PASS = '76b900 9';

    // One let through while one is stopped: green, the leaf open; then at rest, not red again.
    let r = room();
    r.sync({ pieces: ['sandbox', 'inference'] });
    r.apply({ kind: 'denyAtDoor', host: 'evil.example', port: 443 });
    r.run(500);
    expect(r.tone('door:ring')).toBe(RED);
    r.apply({ kind: 'flick' });
    r.run(250);
    expect(ring(r)).toBe(PASS);
    expect(r.get('door:leaf').rotation.y).toBeCloseTo(0.85);
    r.run(600);
    expect(ring(r)).toBe(IDLE);
    expect(r.light('light:red')).toBe(0);
    r.settle();
    r.run(FRAME);
    expect(ring(r)).toBe(IDLE);
    expect(r.get('door:leaf').rotation.y).toBe(0);

    // One stopped while the door is open for another: red, the leaf shut at once; red for its
    // whole 1500 ms, then at rest.
    r = room();
    r.sync({ pieces: ['sandbox', 'inference'] });
    r.apply({ kind: 'flick' });
    r.run(300);
    expect(ring(r)).toBe(PASS);
    r.apply({ kind: 'denyAtDoor', host: 'evil.example', port: 443 });
    r.run(350);
    expect(r.tone('door:ring')).toBe(RED);
    expect(r.get('door:leaf').rotation.y).toBeCloseTo(0);
    r.run(1100);
    expect(r.tone('door:ring')).toBe(RED);
    r.run(100);
    expect(ring(r)).toBe(IDLE);
    expect(r.get('door:leaf').rotation.y).toBe(0);

    // Two stopped in a row: red from the first to 1500 ms after the second, its glow anew.
    r = room();
    r.sync({ pieces: ['sandbox', 'inference'] });
    r.apply({ kind: 'denyAtDoor', host: 'evil.example', port: 443 });
    r.run(1000);
    const faded = r.light('light:red');
    r.apply({ kind: 'denyAtDoor', host: 'worse.example', port: 443 });
    r.run(FRAME);
    expect(r.light('light:red')).toBeGreaterThan(faded);
    r.run(1400);
    expect(r.tone('door:ring')).toBe(RED);
    r.run(100);
    expect(ring(r)).toBe(IDLE);
    expect(r.light('light:red')).toBe(0);
  });

  test("with the sandbox alone a request stopped at the door turns its ring red and raises the guard's hand", () => {
    const r = room();
    r.sync({ pieces: ['sandbox'] });
    r.run(FRAME);
    const down = r.get('guard:hand').rotation.z;
    r.apply({ kind: 'denyAtDoor', host: 'inference.example.com', port: 443 });
    r.run(400);
    expect(r.shown('door')).toBe(true);
    expect(r.tone('door:ring')).toBe('f44336');
    expect(r.light('light:red')).toBeGreaterThan(0);
    expect(r.tone('guard:badge')).toBe('f44336');
    expect(r.get('guard:hand').rotation.z).toBeGreaterThan(down + 2);
    // For its 1500 ms, and then both are at rest again.
    r.run(1000);
    expect(r.tone('door:ring')).toBe('f44336');
    r.settle();
    r.run(FRAME);
    expect(r.tone('door:ring')).toBe('76b900');
    expect(r.glow('door:ring')).toBe(3);
    expect(r.tone('guard:badge')).toBe('76b900');
    expect(r.get('guard:hand').rotation.z).toBeCloseTo(down);
  });

  test('with the sandbox alone a request let through flicks the door open, and the guard waves it on', () => {
    const r = room();
    r.sync({ pieces: ['sandbox'] });
    r.run(FRAME);
    const resting = r.get('guard:wave').rotation.z;
    r.apply({ kind: 'flick' });
    r.run(250);
    expect(r.get('door:leaf').rotation.y).toBeCloseTo(0.85);
    expect(r.glow('door:ring')).toBe(9);
    expect(r.get('guard:wave').rotation.z).toBeLessThan(resting - 0.5);
    r.settle();
    r.run(FRAME);
    expect(r.get('door:leaf').rotation.y).toBe(0);
    expect(r.glow('door:ring')).toBe(3);
  });

  test('the provider going in flicks the door, 1300 ms on, as the key is swapped there', () => {
    const r = room();
    r.sync({ pieces: ['sandbox', 'inference', 'tools'] });
    r.apply({ kind: 'piece', piece: 'provider', state: 'in' });
    r.run(1250);
    expect(r.get('door:leaf').rotation.y).toBe(0);
    r.run(50 + 250);
    expect(r.get('door:leaf').rotation.y).toBeCloseTo(0.85);
    r.settle();
    expect(r.get('door:leaf').rotation.y).toBe(0);
  });

  test('a request waiting keeps the ring amber once a stop’s red is over', () => {
    const r = room();
    r.sync({ pieces: ALL, lamp: 'idle' });
    r.apply({ kind: 'denyAtDoor', ...GITHUB }, { kind: 'lamp', look: 'amber' });
    r.run(400);
    expect(r.tone('door:ring')).toBe('f44336');
    r.run(1500);
    expect(r.tone('door:ring')).toBe('ffb300');
    expect(r.tone('guard:badge')).toBe('ffb300');
  });
});

describe('a snapshot', () => {
  test('draws the pieces present, the plates and the lamp at rest, with nothing moving', () => {
    const r = room();
    r.sync({
      pieces: ALL,
      homes: { spark: true, cloud: true },
      plates: [model(MODEL), { ...GITHUB, mine: true }],
      lamp: 'idle',
    });
    for (const name of [
      'glass',
      'auditCam',
      'guard',
      'door',
      'lamp',
      'lane:spark',
      'lane:cloud',
      named(MODEL),
      named(GITHUB),
    ]) {
      expect(r.shown(name), name).toBe(true);
    }
    expect(r.get('door').position.y).toBe(0);
    expect(r.get('door:leaf').rotation.y).toBe(0);
    near(r.at(named(GITHUB)), slot(1));
    expect(r.tweens.nextStart()).toBeNull();
    expect(r.run(FRAME)).toBe(false);
    expect(r.beats).toEqual([]);

    // A later one with nothing in takes them all away.
    r.sync();
    for (const name of ['glass', 'auditCam', 'guard', 'door', 'lamp', 'lane:spark', 'lane:cloud']) {
      expect(r.shown(name), name).toBe(false);
    }
    expect(r.anchors().plates).toEqual({});
  });

  test('shows the plates whose piece is in, and keeps the rest to go up with their piece', () => {
    const r = room();
    r.sync({ pieces: ['sandbox', 'inference'], plates: [model(MODEL), tool(WEATHER)] });
    near(r.at(named(MODEL)), slot(0));
    expect(r.has(named(WEATHER))).toBe(false);
    expect(Object.keys(r.anchors().plates)).toEqual(['inference.example.com:443']);
    expect(r.tweens.nextStart()).toBeNull();
    expect(r.run(2000)).toBe(false);
    expect(r.has(named(WEATHER))).toBe(false);
    r.apply({ kind: 'piece', piece: 'tools', state: 'in' });
    r.run(350);
    expect(r.has(named(WEATHER))).toBe(false);
    r.run(30);
    expect(r.shown(named(WEATHER))).toBe(true);
    r.settle();
    near(r.at(named(WEATHER)), slot(1));

    // With the sandbox alone the door stands, and the visitor's plate, which waits for no
    // piece, is on it; each other goes up with its own piece: the model's with the inference
    // policy, the tool's with the tools.
    const bare = room();
    bare.sync({
      pieces: ['sandbox'],
      plates: [model(MODEL), tool(WEATHER), { ...GITHUB, mine: true }],
    });
    for (const plate of [MODEL, WEATHER]) expect(bare.has(named(plate))).toBe(false);
    near(bare.at(named(GITHUB)), slot(0));
    expect(Object.keys(bare.anchors().plates)).toEqual(['raw.githubusercontent.com:443']);
    expect(bare.tweens.nextStart()).toBeNull();
    bare.apply({ kind: 'piece', piece: 'inference', state: 'in' });
    bare.run(1450);
    expect(bare.has(named(MODEL))).toBe(false);
    bare.run(50);
    expect(bare.shown(named(MODEL))).toBe(true);
    bare.settle();
    expect(bare.has(named(WEATHER))).toBe(false);
    bare.apply({ kind: 'piece', piece: 'tools', state: 'in' });
    bare.settle();
    near(bare.at(named(GITHUB)), slot(0));
    near(bare.at(named(MODEL)), slot(1));
    near(bare.at(named(WEATHER)), slot(2));

    // With no sandbox there is no door: none stands, whatever the snapshot lists.
    const none = room();
    none.sync({ plates: [model(MODEL), tool(WEATHER), { ...GITHUB, mine: true }] });
    for (const plate of [MODEL, WEATHER, GITHUB]) expect(none.has(named(plate))).toBe(false);
    expect(none.anchors().plates).toEqual({});
    expect(none.tweens.nextStart()).toBeNull();
  });

  test('takes a plate that was on its way off the door with it', () => {
    const r = room();
    const both = [model(MODEL), tool(WEATHER)];
    r.sync({ pieces: ['sandbox', 'inference', 'tools'], plates: both });
    r.apply({ kind: 'unplate', ...WEATHER });
    r.run(100);
    // Still shrinking away.
    expect(r.has(named(WEATHER))).toBe(true);
    r.sync({ pieces: ['sandbox', 'inference', 'tools'], plates: both.slice(0, 1) });
    expect(r.has(named(WEATHER))).toBe(false);
    expect(r.tweens.nextStart()).toBeNull();
    expect(r.run(1000)).toBe(false);
    expect(r.count(named(MODEL))).toBe(1);
    near(r.at(named(MODEL)), slot(0));

    // And one that says it is back shows it whole, in its place.
    r.apply({ kind: 'unplate', ...MODEL });
    r.run(100);
    r.sync({ pieces: ['sandbox', 'inference', 'tools'], plates: both });
    expect(r.count(named(MODEL))).toBe(1);
    expect(r.get(named(MODEL)).scale.toArray()).toEqual([1, 1, 1]);
    near(r.at(named(MODEL)), slot(0));
    near(r.at(named(WEATHER)), slot(1));
  });

  test('ends the beats under way', () => {
    const r = room();
    r.apply({ kind: 'piece', piece: 'sandbox', state: 'applying' });
    r.run(BEAT_MS);
    r.sync();
    expect(r.beats.at(-1)).toBeNull();
    expect(r.shown('glass')).toBe(false);
    const said = r.beats.length;
    expect(r.run(6000)).toBe(false);
    expect(r.beats).toHaveLength(said);
  });
});

describe('what the page reads of the pieces', () => {
  test('anchors: the glass, the camera, the guard, the door, the lane, the lamp and each plate, once they are there', () => {
    const r = room();
    r.sync();
    const none = r.anchors();
    expect(none.objects).toEqual({});
    expect(none.plates).toEqual({});
    expect(none.door.visible).toBe(false);

    expect(none.outlines ?? {}).toEqual({});

    // The sandbox alone: its glass, its camera, its guard and the door, with the door's point
    // for the approval card; no lane, no lamp and no plate yet.
    r.sync({ pieces: ['sandbox'] });
    const alone = r.anchors();
    expect(Object.keys(alone.objects).sort()).toEqual(['camera', 'door', 'glass', 'guard']);
    expect(alone.door.visible).toBe(true);
    expect(alone.plates).toEqual({});
    // The guard and the door are there to be covered.
    expect(Object.keys(alone.outlines ?? {}).sort()).toEqual(['door', 'guard']);

    r.sync({ pieces: ALL, plates: [model(MODEL)], lamp: 'idle' });
    const all = r.anchors();
    expect(Object.keys(all.objects).sort()).toEqual([
      'camera',
      'door',
      'glass',
      'guard',
      'lamp',
      'lane',
    ]);
    // The mockup's points: over the middle of the room, over the camera, over the door's middle;
    // and the guard's, over its head at its post outside the glass.
    near(r.where(all.objects.glass), new Vector3(0, GY + 2.65, 0));
    near(
      r.where(all.objects.guard),
      new Vector3(GUARD_HOME.x, GY + GUARD_HOME.y + 1.2, GUARD_HOME.z),
    );
    near(
      r.where(all.objects.camera),
      new Vector3(-CASE.w / 2, GY + CASE.y + CASE.h + 0.75, CASE.d / 2),
    );
    near(r.where(all.objects.door), new Vector3(CASE.w / 2, GY + CASE.y + DOOR.cy + 0.55, DOOR.z));
    // The lamp stands over the door's frame, at its middle.
    const lamp = r.where(all.objects.lamp);
    expect(lamp.y).toBeGreaterThan(GY + CASE.y + DOOR.cy + DOOR.h / 2 + 0.11);
    expect(lamp.y).toBeLessThan(GY + CASE.y + CASE.h);
    expect(lamp.z).toBeCloseTo(DOOR.z);
    expect(lamp.x).toBeGreaterThan(CASE.w / 2 - 0.1);
    expect(lamp.x).toBeLessThan(CASE.w / 2 + 0.2);
    // Where the approval card meets the door (the mockup's DOOR_ANCHOR).
    near(
      r.where(all.door),
      new Vector3(CASE.w / 2 + 0.12, GY + CASE.y + DOOR.cy + 0.12, DOOR.z - DOOR.w / 2 - 0.14),
    );
    near(r.where(all.plates['inference.example.com:443']), slot(0));
    // What the door and the guard cover of the canvas, for the approval card to leave in sight
    // (here each point is drawn at its own x and y): the door from its frame's foot, across its
    // frame, up to the lamp over it; the guard from the pedestal's top to over its head.
    const { door, guard } = all.outlines!;
    const foot = GY + CASE.y + DOOR.cy - DOOR.h / 2;
    expect(door!.t).toBeLessThan(foot);
    expect(door!.t).toBeGreaterThan(foot - 0.2);
    expect(door!.b).toBeCloseTo(all.objects.lamp!.y);
    expect(door!.l).toBeLessThanOrEqual(CASE.w / 2);
    expect(door!.r).toBeGreaterThanOrEqual(CASE.w / 2);
    expect(guard!.t).toBeCloseTo(GY + PEDESTAL.h);
    expect(guard!.b).toBeGreaterThan(GY + PEDESTAL.h + 0.83);
    expect(guard!.l).toBeLessThan(GUARD_HOME.x - 0.16);
    expect(guard!.r).toBeGreaterThan(GUARD_HOME.x + 0.16);
    // With no lamp the door's outline ends at its frame's top.
    r.sync({ pieces: ['sandbox', 'inference'], plates: [model(MODEL)] });
    const framed = r.anchors().outlines!.door!;
    expect(framed.b).toBeGreaterThan(GY + CASE.y + DOOR.cy + DOOR.h / 2);
    expect(framed.b).toBeLessThan(door!.b);
  });

  test('a plate answers a pick with its host, its port and how far along the ray it is', () => {
    const r = room();
    r.sync({
      pieces: ['sandbox', 'inference'],
      plates: [model(MODEL), { ...GITHUB, mine: true }],
    });
    const from = slot(1).setX(20);
    const found = r.pick(from, slot(1));
    expect(found).toMatchObject({ kind: 'plate', host: GITHUB.host, port: GITHUB.port });
    expect(found?.distance).toBeGreaterThan(20 - slot(1).x - 0.06);
    expect(found?.distance).toBeLessThan(20 - slot(1).x);
  });

  test('the door, the camera and the lamp answer as objects', () => {
    const r = room();
    r.sync({ pieces: ALL, lamp: 'idle' });
    const door = new Vector3(CASE.w / 2, GY + CASE.y + DOOR.cy, DOOR.z);
    expect(r.pick(door.clone().setX(20), door)).toMatchObject({ kind: 'object', id: 'door' });
    const camera = new Vector3(AUDIT_CAM.x, GY + AUDIT_CAM.y, AUDIT_CAM.z);
    expect(r.pick(camera.clone().setY(20), camera)).toMatchObject({
      kind: 'object',
      id: 'camera',
    });
    const lamp = r.where(r.anchors().objects.lamp).clone();
    lamp.y -= 0.1;
    expect(r.pick(lamp.clone().setX(20), lamp)).toMatchObject({ kind: 'object', id: 'lamp' });
  });

  test('the glass answers where nothing else of the pieces is under the ray, and never before one', () => {
    const r = room();
    r.sync({ pieces: ['sandbox', 'inference'] });
    // Through the front pane and the empty room: the glass, as far off as its front pane.
    const middle = new Vector3(-1, GY + CASE.y + CASE.h / 2, 0);
    const glass = r.pick(middle.clone().setZ(20), middle);
    expect(glass).toMatchObject({ kind: 'object', id: 'glass' });
    expect(glass?.distance).toBeCloseTo(20 - CASE.d / 2, 1);
    // Through the front pane onto the end of the door's frame behind it: the door.
    const frame = new Vector3(CASE.w / 2 - 0.05, GY + CASE.y + DOOR.cy + DOOR.h / 2 + 0.05, DOOR.z);
    expect(r.pick(frame.clone().setZ(20), frame)).toMatchObject({ kind: 'object', id: 'door' });
    // Off the room altogether: nothing.
    const off = new Vector3(0, GY + CASE.y + CASE.h + 3, 0);
    expect(r.pick(off.clone().setZ(20), off)).toBeNull();

    // And nothing of a piece that is not in.
    r.sync();
    expect(r.pick(middle.clone().setZ(20), middle)).toBeNull();
  });

  test('the guard answers as itself, outside the glass, before the pane it stands at', () => {
    const r = room();
    r.sync({ pieces: ['sandbox'] });
    const body = new Vector3(GUARD_HOME.x, GY + GUARD_HOME.y + 0.35, GUARD_HOME.z);
    // From the door's side: the guard, nearer than the pane behind it.
    const found = r.pick(body.clone().setX(20), body);
    expect(found).toMatchObject({ kind: 'object', id: 'guard' });
    expect(found?.distance).toBeLessThan(20 - CASE.w / 2 - 0.05);
    expect(found?.distance).toBeGreaterThan(20 - GUARD_HOME.x - 0.3);
    // From the front, along the ledge, past the glass's corner: the guard, with no pane between.
    const along = r.pick(body.clone().setZ(20), body);
    expect(along).toMatchObject({ kind: 'object', id: 'guard' });
    expect(along?.distance).toBeGreaterThan(20 - GUARD_HOME.z - 0.3);
    // From across the room, through both of the glass's sides: the guard still, and not the
    // glass it is seen through.
    expect(r.pick(body.clone().setX(-20), body)).toMatchObject({ kind: 'object', id: 'guard' });
    // The door is beside it, not before it: a ray onto the door's middle finds the door.
    const door = new Vector3(CASE.w / 2, GY + CASE.y + DOOR.cy, DOOR.z);
    expect(r.pick(door.clone().setX(20), door)).toMatchObject({ kind: 'object', id: 'door' });
    // Not in the room: nothing of it to find.
    r.sync();
    expect(r.pick(body.clone().setX(20), body)).toBeNull();
  });

  test('a lane answers along its run, a little wider than its fiber, before the glass and not before the door', () => {
    const r = room();
    r.sync({ homes: { spark: true, cloud: false }, pieces: ['sandbox', 'inference'] });
    const above = (p: Vector3) => p.clone().setY(20);
    const fromSide = (p: Vector3) => p.clone().setX(20);
    const LANE = { kind: 'object', id: 'lane' };

    // Straight down onto the fiber where it runs along the mat to the Spark, through a point of
    // its way: the lane, as far off as the fiber.
    const onMat = new Vector3(3.98, GY + 0.035, 0.66);
    const lane = r.pick(above(onMat), onMat);
    expect(lane).toMatchObject(LANE);
    expect(lane?.distance).toBeCloseTo(20 - onMat.y - 0.032, 2);
    // Beside it, past the fiber's own 0.032: still the lane, for a pointer that is a few pixels
    // off a thing five pixels wide. Further off: nothing.
    const beside = (d: number) => onMat.clone().add(new Vector3(0.685, 0, 0.728).multiplyScalar(d));
    expect(r.pick(above(beside(0.07)), beside(0.07))).toMatchObject(LANE);
    expect(r.pick(above(beside(0.2)), beside(0.2))).toBeNull();

    // Where the fiber comes down past the glass's base, seen from the door's side: the lane and
    // its margin are before the glass.
    const bend = new Vector3(3.46, GY + 0.98, 0.98);
    expect(r.pick(fromSide(bend), bend)).toMatchObject(LANE);
    const wide = bend.clone().setZ(bend.z + 0.07);
    expect(r.pick(fromSide(wide), wide)).toMatchObject(LANE);

    // Where it leaves the door's frame: the fiber itself is in front of the frame, and answers;
    // its margin gives way to the frame behind it.
    const plug = new Vector3(3.12, GY + 1.12, 0.92);
    expect(r.pick(fromSide(plug), plug)).toMatchObject(LANE);
    const margin = plug.clone().setY(plug.y + 0.075);
    expect(r.pick(fromSide(margin), margin)).toMatchObject({ kind: 'object', id: 'door' });

    // With no lane out, the same rays find what is behind: nothing, the glass, the door.
    r.sync({ homes: { spark: false, cloud: false }, pieces: ['sandbox', 'inference'] });
    expect(r.pick(above(onMat), onMat)).toBeNull();
    expect(r.pick(fromSide(bend), bend)).toMatchObject({ kind: 'object', id: 'glass' });
    expect(r.pick(fromSide(plug), plug)).toMatchObject({ kind: 'object', id: 'door' });
  });

  test("the lane is known by the middle of its fiber: the Spark's when both lanes show", () => {
    const lane = (
      homes: BoothRoomState['homes'],
      pieces: PieceName[] = ['sandbox', 'inference'],
    ) => {
      const r = room();
      r.sync({ homes, pieces });
      const anchor = r.anchors().objects.lane;
      if (anchor === undefined) return null;
      const at = r.where(anchor).clone();
      // It stands on the lane: straight down onto it finds the lane.
      expect(r.pick(at.clone().setY(20), at)).toMatchObject({ kind: 'object', id: 'lane' });
      return at;
    };
    const spark = lane({ spark: true, cloud: false })!;
    const cloud = lane({ spark: false, cloud: true })!;
    const both = lane({ spark: true, cloud: true })!;
    // Half way from the door to the Spark's port, where the fiber reaches the mat; and half way
    // to the cloud's mast, a little up the pedestal's side.
    near(spark, new Vector3(3.61, GY + 0.1, 0.92), 1);
    near(cloud, new Vector3(3.58, GY + 0.27, 1.0), 1);
    expect(cloud.y).toBeGreaterThan(spark.y);
    near(both, spark);
    // No lane, no point: with no home picked, and before the inference policy.
    expect(lane({ spark: false, cloud: false })).toBeNull();
    expect(lane({ spark: true, cloud: true }, ['sandbox'])).toBeNull();
  });

  test('from quality step 1 the glass is plain: no second pass through it', () => {
    const r = room();
    const body = () => (r.get('pane:solid') as Mesh).material as MeshPhysicalMaterial[];
    expect(body()[0].transmission).toBe(1);
    r.part.setQuality(1);
    expect(body()[0].transmission).toBe(0);
    r.part.setQuality(0);
    expect(body()[0].transmission).toBe(1);
  });

  test('dispose takes everything out of the scene', () => {
    const r = room();
    r.sync({ pieces: ALL, plates: [model(MODEL)], lamp: 'amber' });
    r.part.dispose();
    expect(r.scene.children).toEqual([]);
  });

  test('dispose ends everything under way: nothing of the part moves after it', () => {
    const r = room();
    const local = { host: 'host.openshell.internal', port: 8000 };
    // A sandbox in its beats, a door falling in, plates on their way, a request passing.
    r.apply({ kind: 'piece', piece: 'sandbox', state: 'applying' });
    r.run(100);
    r.apply(
      { kind: 'piece', piece: 'sandbox', state: 'in' },
      { kind: 'piece', piece: 'inference', state: 'in' },
      { kind: 'plate', ...model(MODEL) },
      { kind: 'plate', ...model(local) },
    );
    r.run(1650);
    r.apply({ kind: 'flick' }, { kind: 'think', lane: 'spark', on: true });
    r.run(100);
    // The door and the guard have just come, the first plate is dropping, the next is booked,
    // the leaf swings.
    expect(r.beats.at(-1)?.title).toBe('Supervisor');
    expect(r.get('door').position.y).toBeGreaterThan(0);
    expect(r.has(named(MODEL))).toBe(true);
    expect(r.has(named(local))).toBe(false);
    expect(r.get('door:leaf').rotation.y).toBeGreaterThan(0);

    r.part.dispose();
    expect(r.scene.children).toEqual([]);
    expect(r.tweens.nextStart()).toBeNull();
    // Its caption comes down with it, and nothing is said after.
    expect(r.beats.at(-1)).toBeNull();
    const said = r.beats.length;
    r.time(8000);
    expect(r.beats).toHaveLength(said);
    expect(r.scene.children).toEqual([]);
  });

  test('dispose with no caption up says nothing', () => {
    const r = room();
    r.sync({ pieces: ALL, lamp: 'idle' });
    r.part.dispose();
    expect(r.beats).toEqual([]);
  });
});
