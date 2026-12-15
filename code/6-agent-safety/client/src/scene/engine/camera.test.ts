import { Vector3 } from 'three';
import { describe, expect, test } from 'vitest';
import { CAM, DROPBOX_AT, FRAME_POINTS, GY, PEDESTAL } from '../booth/layout';
import type { BoothRoomState, Insets, SceneCommand } from '../commands';
import {
  CameraRig,
  fitRoom,
  fogFor,
  type Framing,
  INSETS_MS,
  reframe,
  UNFRAMED,
  viewFor,
} from './camera';
import { HOME } from './look';
import { Tweens } from './tween';

// The room's snapshot: every piece in, and no request waiting, unless told otherwise.
function booth(overrides: Partial<BoothRoomState> = {}): BoothRoomState {
  return {
    built: true,
    tools: ['weather'],
    homes: { spark: true, cloud: false },
    switchyard: false,
    pieces: ['sandbox', 'inference', 'tools', 'provider', 'approvals'],
    plates: [],
    lamp: 'idle',
    notesInside: true,
    dropBox: 'absent',
    sandboxName: 'my-agent',
    ...overrides,
  };
}

// The framing after `commands`, from a snapshot of the room unless told where from.
function after(commands: SceneCommand[], from?: Framing): Framing {
  const start = from ?? reframe(UNFRAMED, { kind: 'boothSync', state: booth() });
  return commands.reduce(reframe, start);
}

const view = (framing: Framing) => viewFor(framing, false);

describe('the camera’s framing', () => {
  test('a card waiting at the door keeps the look at it as the robot walks home', () => {
    const door = after([
      { kind: 'camera', focus: 'door' },
      { kind: 'walk', to: 'home' },
    ]);

    expect(view(door)).toBe('door');
  });

  test('a walk anywhere else keeps the look', () => {
    const door = after([
      { kind: 'camera', focus: 'door' },
      { kind: 'walk', to: 'desk' },
      { kind: 'walk', to: 'door' },
    ]);

    expect(view(door)).toBe('door');
  });

  test('camera room ends the look', () => {
    const framing = after([
      { kind: 'camera', focus: 'door' },
      { kind: 'camera', focus: 'room' },
    ]);
    expect(view(framing)).toBe('room');
  });

  test('the room is framed whole whatever stands in it: nothing going in or out moves the camera', () => {
    expect(view(UNFRAMED)).toBe('room');
    const empty = reframe(UNFRAMED, {
      kind: 'boothSync',
      state: booth({ built: false, tools: [], pieces: [], lamp: 'off', notesInside: false }),
    });
    expect(view(empty)).toBe('room');
    const busy = after(
      [
        { kind: 'arrive', tools: ['weather', 'calendar'] },
        { kind: 'piece', piece: 'sandbox', state: 'applying' },
        { kind: 'piece', piece: 'sandbox', state: 'in' },
        { kind: 'plate', host: 'api.github.com', port: 443, mine: true },
        { kind: 'lamp', look: 'amber' },
        { kind: 'home' },
      ],
      empty,
    );
    expect(view(busy)).toBe('room');
  });

  test('a snapshot with a request waiting at the door looks at it, and one without looks at the room', () => {
    const waiting = after([{ kind: 'boothSync', state: booth({ lamp: 'amber' }) }]);
    expect(view(waiting)).toBe('door');

    const door = after([{ kind: 'camera', focus: 'door' }]);
    expect(view(after([{ kind: 'boothSync', state: booth() }], door))).toBe('room');
  });

  test('calm motion holds the whole room, whatever look is asked for', () => {
    const door = after([{ kind: 'camera', focus: 'door' }]);

    expect(viewFor(door, true)).toBe('room');
    expect(viewFor(UNFRAMED, true)).toBe('room');
  });
});

type Size = { w: number; h: number };

// The page's sizes the stage is laid out for.
const SIZES: Size[] = [
  { w: 1280, h: 720 },
  { w: 1366, h: 768 },
  { w: 1440, h: 900 },
  { w: 1600, h: 900 },
  { w: 1920, h: 1080 },
];

const clamp = (lo: number, v: number, hi: number) => Math.min(hi, Math.max(lo, v));

// What the stage's panels cover at a page's width: the left panel and the chat, each with a 24 px
// gutter on both sides, the header over them and the hint under them. With the Technical dock in
// the left panel's place, the left is wider.
function stageInsets(w: number, technical = false): Insets {
  const left = technical ? clamp(480, 0.34 * w, 560) : clamp(320, 0.24 * w, 400);
  const chat = clamp(300, 0.22 * w, 400);
  return { left: 24 + left + 24, right: 24 + chat + 24, top: 132, bottom: 72 };
}

const NONE: Insets = { left: 0, right: 0, top: 0, bottom: 0 };

// What must stay in view, in the scene's frame: the layout's points are in the world's, GY up.
const COMPOSITION = FRAME_POINTS.map(([x, y, z]) => new Vector3(x, y + GY, z));

// The rect the panels leave free, and its middle.
function freeRect(size: Size, insets: Insets) {
  const w = size.w - insets.left - insets.right;
  const h = size.h - insets.top - insets.bottom;
  return { w, h, cx: insets.left + w / 2, cy: insets.top + h / 2 };
}

// Where three draws a point of the scene on the canvas, in CSS px from its top-left.
function drawnAt(rig: CameraRig, size: Size, p: Vector3): { x: number; y: number } {
  const q = p.clone().project(rig.camera);
  return { x: (q.x * 0.5 + 0.5) * size.w, y: (-q.y * 0.5 + 0.5) * size.h };
}

// The box round the whole composition as three draws it, and its middle.
function drawnBounds(rig: CameraRig, size: Size) {
  const at = COMPOSITION.map((p) => drawnAt(rig, size, p));
  const [xs, ys] = [at.map((p) => p.x), at.map((p) => p.y)];
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
  return { left, right, top, bottom, cx: (left + right) / 2, cy: (top + bottom) / 2 };
}

function framed(size: Size, insets: Insets): CameraRig {
  const rig = new CameraRig(new Tweens(() => 0), 'room');
  rig.setSize(size.w, size.h);
  rig.setInsets(insets);
  return rig;
}

describe('the room framed between the panels', () => {
  test('the whole composition stays between the panels', () => {
    for (const size of SIZES) {
      for (const technical of [false, true]) {
        const insets = stageInsets(size.w, technical);
        const rig = framed(size, insets);
        const said = `${size.w}x${size.h}${technical ? ', technical' : ''}`;
        // Every point of it, from the cabinets to the Gateway and from the glass's top to the
        // safe's foot, inside what the panels leave free, with 8 px to spare at the least.
        for (const point of COMPOSITION) {
          const { x, y } = drawnAt(rig, size, point);
          expect(x, `${said}: left of ${point.toArray()}`).toBeGreaterThanOrEqual(insets.left + 8);
          expect(x, `${said}: right of ${point.toArray()}`).toBeLessThanOrEqual(
            size.w - insets.right - 8,
          );
          expect(y, `${said}: over ${point.toArray()}`).toBeGreaterThanOrEqual(insets.top + 8);
          expect(y, `${said}: under ${point.toArray()}`).toBeLessThanOrEqual(
            size.h - insets.bottom - 8,
          );
        }
      }
    }
  });

  test('the composition stands in the middle of the free rect, and fills it but for 2% on each side the tighter way', () => {
    const screens = [
      ...SIZES.flatMap((size) => [false, true].map((technical) => [size, technical] as const)),
    ].map(([size, technical]) => ({ size, insets: stageInsets(size.w, technical) }));
    for (const { size, insets } of [...screens, { size: { w: 600, h: 900 }, insets: NONE }]) {
      const rig = framed(size, insets);
      const free = freeRect(size, insets);
      const box = drawnBounds(rig, size);
      expect(box.cx).toBeCloseTo(free.cx, 0);
      expect(box.cy).toBeCloseTo(free.cy, 0);
      const wide = (box.right - box.left) / free.w;
      const tall = (box.bottom - box.top) / free.h;
      // Never past the margin, and up to it along the way that is the tighter: the room is as
      // large as the free rect lets it be, as the other branch's page has it.
      expect(wide).toBeLessThanOrEqual(0.96 + 0.001);
      expect(tall).toBeLessThanOrEqual(0.96 + 0.001);
      expect(Math.max(wide, tall)).toBeGreaterThan(0.95);
    }
  });

  test('less room between the panels stands the camera farther off, and shifts the room over', () => {
    const size = { w: 1600, h: 900 };
    const open = fitRoom(size, NONE);
    const stage = fitRoom(size, { left: 432, right: 400, top: 0, bottom: 0 });
    const technical = fitRoom(size, { left: 592, right: 400, top: 0, bottom: 0 });
    expect(stage.dist).toBeGreaterThan(open.dist);
    expect(technical.dist).toBeGreaterThan(stage.dist);
    // A wider left panel moves the room to the right.
    expect(technical.shift.x).toBeGreaterThan(stage.shift.x);
    // The same panel on each side leaves the room on the canvas's middle, only smaller.
    const even = { left: 300, right: 300, top: 0, bottom: 0 };
    expect(drawnBounds(framed(size, even), size).cx).toBeCloseTo(size.w / 2, 0);
    expect(drawnBounds(framed(size, NONE), size).cx).toBeCloseTo(size.w / 2, 0);
  });

  test('a canvas with no size yet, or panels that leave nothing free, still frames the room', () => {
    expect(fitRoom({ w: 0, h: 0 }, NONE)).toEqual({ dist: CAM.dist, shift: { x: 0, y: 0 } });
    const covered = fitRoom({ w: 800, h: 600 }, { left: 500, right: 500, top: 0, bottom: 0 });
    expect(Number.isFinite(covered.dist)).toBe(true);
    expect(Number.isFinite(covered.shift.x)).toBe(true);
  });

  test('the drop box, its lid open, hides nothing in the room: it stays under the pedestal’s top edge', () => {
    for (const size of SIZES) {
      const rig = framed(size, stageInsets(size.w));
      // The box's back edge with the lid swung up, at each end, against the pedestal's top front
      // edge straight behind it: lower on the canvas.
      for (const x of [DROPBOX_AT.x - 0.42, DROPBOX_AT.x + 0.42]) {
        const lid = drawnAt(rig, size, new Vector3(x, GY + 1, DROPBOX_AT.z - 0.5));
        const edge = drawnAt(rig, size, new Vector3(x, GY + PEDESTAL.h, PEDESTAL.d / 2));
        expect(lid.y).toBeGreaterThan(edge.y);
      }
    }
  });

  test('a resize frames the room anew at once', () => {
    const [small, large] = [SIZES[1], SIZES[4]];
    const rig = framed(small, stageInsets(small.w));
    rig.setSize(large.w, large.h);
    rig.setInsets(stageInsets(large.w));
    const free = freeRect(large, stageInsets(large.w));
    const box = drawnBounds(rig, large);
    expect(box.cx).toBeCloseTo(free.cx, 0);
    expect(box.cy).toBeCloseTo(free.cy, 0);
  });

  test('panels that change slide the room to its new place, as the Technical dock’s does', () => {
    let now = 0;
    const tweens = new Tweens(() => now);
    const size = SIZES[1];
    const insets = stageInsets(size.w);
    const rig = new CameraRig(tweens, 'room');
    rig.setSize(size.w, size.h);
    rig.setInsets(insets);
    const from = drawnBounds(rig, size).cx;
    const technical = stageInsets(size.w, true);
    const to = freeRect(size, technical).cx;

    rig.setInsets(technical, true);
    // Nothing moves until the scene's clock does.
    expect(drawnBounds(rig, size).cx).toBeCloseTo(from, 0);
    now = INSETS_MS / 2;
    tweens.update(now);
    const half = drawnBounds(rig, size).cx;
    expect(half).toBeGreaterThan(from + 20);
    expect(half).toBeLessThan(to - 20);
    now = INSETS_MS;
    tweens.update(now);
    expect(drawnBounds(rig, size).cx).toBeCloseTo(to, 0);
  });

  test('a resize while the room slides ends the slide where it was going', () => {
    let now = 0;
    const tweens = new Tweens(() => now);
    const [small, large] = [SIZES[1], SIZES[4]];
    const rig = new CameraRig(tweens, 'room');
    rig.setSize(small.w, small.h);
    rig.setInsets(stageInsets(small.w));
    const next = stageInsets(large.w);
    rig.setInsets(next, true);
    rig.setSize(large.w, large.h);
    // There at once, and nothing left to move.
    expect(drawnBounds(rig, large).cx).toBeCloseTo(freeRect(large, next).cx, 0);
    now = INSETS_MS;
    expect(tweens.update(now)).toBe(false);
    expect(drawnBounds(rig, large).cx).toBeCloseTo(freeRect(large, next).cx, 0);
  });
});

describe('the fog round the room', () => {
  test('is the mockup’s at the mockup’s distance, and as deep at any other', () => {
    const own = fogFor(CAM.dist);
    expect(own.near).toBeCloseTo(24);
    expect(own.far).toBeCloseTo(44);
    const back = fogFor(41);
    expect(back.near - 41).toBeCloseTo(own.near - CAM.dist);
    expect(back.far - back.near).toBeCloseTo(20);
  });

  test('the rig says how far the whole room stands, whatever look is over it', () => {
    const size = SIZES[0];
    const insets = stageInsets(size.w, true);
    const rig = framed(size, insets);
    expect(rig.roomDist).toBeCloseTo(fitRoom(size, insets).dist);
    rig.go('door', false);
    rig.setLook({ ...HOME, zoom: 0.6 });
    expect(rig.roomDist).toBeCloseTo(fitRoom(size, insets).dist);
  });
});

describe('the attendee’s look over the view', () => {
  const target = (rig: CameraRig) => new Vector3(...rig.viewOrbit.look);

  test('rides over the view: so far of its distance, round it, across the floor, and home again', () => {
    const rig = new CameraRig(new Tweens(() => 0), 'room');
    const home = rig.camera.position.clone();
    const at = target(rig);
    const dist = rig.viewOrbit.dist;
    expect(at.toArray()).toEqual(CAM.target);
    expect(dist).toBeCloseTo(CAM.dist);
    rig.setLook({ ...HOME, zoom: 0.5 });
    expect(rig.camera.position.distanceTo(at)).toBeCloseTo(dist * 0.5);
    // Half a turn round: as far away, on the far side of the point it looks at.
    rig.setLook({ ...HOME, az: Math.PI });
    expect(rig.camera.position.distanceTo(at)).toBeCloseTo(dist);
    expect(rig.camera.position.x - at.x).toBeCloseTo(-(home.x - at.x));
    expect(rig.camera.position.z - at.z).toBeCloseTo(-(home.z - at.z));
    // A shift across the floor takes the camera and its point along.
    rig.setLook({ ...HOME, dx: 1, dz: -2 });
    expect(rig.camera.position.x).toBeCloseTo(home.x + 1);
    expect(rig.camera.position.z).toBeCloseTo(home.z - 2);
    rig.setLook(HOME);
    expect(rig.camera.position.distanceTo(home)).toBeCloseTo(0);
  });

  test('holds as the view changes under it: the director says what, the attendee from where', () => {
    const rig = new CameraRig(new Tweens(() => 0), 'room');
    rig.setLook({ ...HOME, zoom: 0.5 });
    rig.go('door', false);
    // The look at the door stands 15% closer than the whole room's, and the attendee's half of that.
    expect(rig.viewOrbit.dist).toBeCloseTo(CAM.dist * 0.85);
    expect(rig.camera.position.distanceTo(target(rig))).toBeCloseTo(rig.viewOrbit.dist * 0.5);
    expect(rig.look.zoom).toBe(0.5);
  });

  test('a close look keeps its share of the distance as the room is framed anew', () => {
    const size = SIZES[1];
    const insets = stageInsets(size.w);
    const rig = framed(size, insets);
    const whole = rig.viewOrbit.dist;
    expect(whole).toBeCloseTo(fitRoom(size, insets).dist);
    rig.go('door', false);
    expect(rig.viewOrbit.dist).toBeCloseTo(whole * 0.85);
    rig.setSize(1920, 1080);
    expect(rig.viewOrbit.dist).toBeCloseTo(fitRoom({ w: 1920, h: 1080 }, insets).dist * 0.85);
  });

  test('never looks from under the floor, whatever the look asks', () => {
    const rig = new CameraRig(new Tweens(() => 0), 'room');
    rig.setLook({ ...HOME, el: -5 });
    expect(rig.camera.position.y).toBeGreaterThan(target(rig).y);
    expect(rig.orbit.el).toBeCloseTo(0.12);
  });
});
