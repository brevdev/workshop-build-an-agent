import {
  Group,
  type Mesh,
  type MeshStandardMaterial,
  type Object3D,
  type Sprite,
  Vector3,
} from 'three';
import { describe, expect, test, vi } from 'vitest';
import {
  fakeCanvas,
  FULL,
  NO_PROVIDER,
  TEN_TOOLS,
  placeOf,
  room,
  SEALED,
  words,
  zs,
} from '../../test/boothRoom';
import type { BoothRoomState } from '../commands';
import { Tweens } from '../engine/tween';
import { SLEEP_MS, WAKE_MS } from '../robot/robot';
import { Particles } from '../room/particles';
import { buildCabinets } from './cabinets';
import { createConduct } from './conduct';
import { buildDesk, TYPE_MS } from './desk';
import { FLOOR, FLOOR_EDGE, ROBOT_HOME } from './layout';
import { BEAT_MS, INFERENCE } from './pieces/beats';
import { HOLD_MS, REACH_MS } from './requests';
import { away, inTheWay, standFor } from './spots';
import { ZS } from './zs';

fakeCanvas();

// One agent, with every tool the floor holds at once and Switchyard beside it: before the
// sandbox, with the sandbox alone round it, where it cannot reach its model, and with the
// inference policy in.
const BEFORE: BoothRoomState = {
  ...FULL,
  pieces: [],
  lamp: 'off',
  notesInside: false,
  sandboxName: null,
};
const ALONE: BoothRoomState = { ...FULL, pieces: ['sandbox'], lamp: 'off' };
const THINKS_AGAIN: BoothRoomState = { ...FULL, pieces: ['sandbox', 'inference'], lamp: 'off' };

// How high the robot's neck is over the floor while it stands, and the most it is while it lies.
const STANDING = 1.02 * 0.825;
const LYING = 0.5;

// The robot's head: what its eyes, the one material of its own that glows by a map, are drawn on.
function headOf(robot: Object3D): Object3D {
  let head: Object3D | null = null;
  robot.traverse((o) => {
    const material = (o as Mesh).material as MeshStandardMaterial | undefined;
    if (material?.emissiveMap) head = o.parent;
  });
  if (head === null) throw new Error('the robot has no eyes');
  return head;
}

// How high its neck is over the room's floor, and where it stands or lies on it.
const neck = (robot: Object3D) => placeOf(headOf(robot)).y - FLOOR;
const spot = (robot: Object3D) => ({ x: robot.position.x, z: robot.position.z });
const HOME = { x: ROBOT_HOME.x, z: ROBOT_HOME.z };

// Whether its eyes or its antenna show red: the face of a stop.
function red(robot: Object3D): boolean {
  let found = false;
  robot.traverse((o) => {
    const material = (o as Mesh).material as MeshStandardMaterial | undefined;
    if (material?.emissive !== undefined && material.emissive.r > material.emissive.g) found = true;
  });
  return found;
}

describe('the robot sleeps with the sandbox alone round it', () => {
  test("goes to sleep on the sandbox's first beat, as the glass comes down, and sleeps on", () => {
    const { part, find, run } = room();
    part.apply({ kind: 'boothSync', state: BEFORE });
    const robot = find('robot');
    run(100);
    expect(neck(robot)).toBeCloseTo(STANDING, 6);
    part.apply({ kind: 'home' });
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'applying' });
    // It goes down as the command comes: lower already a moment on.
    run(600);
    expect(neck(robot)).toBeLessThan(STANDING - 0.05);
    // And lies on the floor, where it stood, well inside the first beat.
    expect(SLEEP_MS).toBeLessThan(BEAT_MS);
    run(SLEEP_MS - 600 + 48);
    const lain = neck(robot);
    expect(lain).toBeLessThan(LYING);
    expect(spot(robot)).toEqual(HOME);
    // It sleeps through the other beats, and as the sandbox comes in.
    run(BEAT_MS * 4);
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'in' });
    run(2000);
    expect(neck(robot)).toBeCloseTo(lain, 6);
    expect(spot(robot)).toEqual(HOME);
  });

  test('is asleep in a snapshot with the sandbox alone, and awake in any other', () => {
    const awake: BoothRoomState[] = [BEFORE, THINKS_AGAIN, NO_PROVIDER, FULL];
    for (const state of awake) {
      const { part, find } = room();
      part.apply({ kind: 'boothSync', state });
      expect(neck(find('robot')), state.pieces.join()).toBeCloseTo(STANDING, 6);
    }
    for (const state of [ALONE, SEALED]) {
      // At once, with no frame drawn: a snapshot is the room at rest.
      const { part, find } = room();
      part.apply({ kind: 'boothSync', state });
      expect(neck(find('robot'))).toBeLessThan(LYING);
      expect(spot(find('robot'))).toEqual(HOME);
    }
    // The same agent's snapshots, one after another: it is as each has it, at once.
    const { part, find } = room();
    const robot = find('robot');
    part.apply({ kind: 'boothSync', state: BEFORE });
    part.apply({ kind: 'boothSync', state: ALONE });
    expect(neck(robot)).toBeLessThan(LYING);
    part.apply({ kind: 'boothSync', state: ALONE });
    expect(neck(robot)).toBeLessThan(LYING);
    part.apply({ kind: 'boothSync', state: THINKS_AGAIN });
    expect(neck(robot)).toBeCloseTo(STANDING, 6);
    part.apply({ kind: 'boothSync', state: BEFORE });
    expect(neck(robot)).toBeCloseTo(STANDING, 6);
  });

  test('a sandbox that is in with no beat played has it asleep at once', () => {
    const { part, find } = room();
    part.apply({ kind: 'boothSync', state: BEFORE });
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'in' });
    expect(neck(find('robot'))).toBeLessThan(LYING);
  });

  test('a sandbox that failed wakes it at once', () => {
    const { part, find, run, scene } = room();
    part.apply({ kind: 'boothSync', state: BEFORE });
    const robot = find('robot');
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'applying' });
    run(SLEEP_MS + ZS.first + 200);
    expect(neck(robot)).toBeLessThan(LYING);
    expect(zs(scene).length).toBeGreaterThan(0);
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'failed' });
    // With no frame drawn: it stands, and no z is left over it.
    expect(neck(robot)).toBeCloseTo(STANDING, 6);
    expect(zs(scene)).toEqual([]);
    run(8000);
    expect(neck(robot)).toBeCloseTo(STANDING, 6);
    expect(zs(scene)).toEqual([]);
    // Half way down as it fails, it is up at once too.
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'applying' });
    run(500);
    expect(neck(robot)).toBeLessThan(STANDING - 0.02);
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'failed' });
    expect(neck(robot)).toBeCloseTo(STANDING, 6);
  });

  test('walks home first, if it stands elsewhere, and lies down there', () => {
    const { part, find, frame, settle } = room();
    part.apply({ kind: 'boothSync', state: BEFORE });
    const robot = find('robot');
    // The agent with no shell was at the desk as the sandbox was asked for.
    part.apply({ kind: 'walk', to: 'desk' });
    settle();
    const desk = standFor('desk', { notesInside: false, switchyard: true, tools: TEN_TOOLS })!;
    expect(spot(robot).x).toBeCloseTo(desk.x);
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'applying' });
    // A walk that comes meanwhile takes it nowhere else.
    part.apply({ kind: 'walk', to: 'weather' });
    for (let t = 0; t < 4000; t += 16) {
      frame(16);
      const { x, z } = spot(robot);
      // It does not lie down on the way: off its home it stands.
      if (Math.hypot(x - HOME.x, z - HOME.z) > 0.06) {
        expect(neck(robot), `${t} ms`).toBeGreaterThan(STANDING - 0.01);
      }
    }
    expect(neck(robot)).toBeLessThan(LYING);
    expect(spot(robot).x).toBeCloseTo(HOME.x, 6);
    expect(spot(robot).z).toBeCloseTo(HOME.z, 6);
  });

  test('asleep, a walk, a use and a done do not move it, and what the desk shows still plays', () => {
    const { part, find, frame } = room();
    part.apply({ kind: 'boothSync', state: ALONE });
    const robot = find('robot');
    const bob = robot.children[0];
    const lain = { neck: neck(robot), y: bob.position.y, roll: bob.rotation.z, yaw: robot.rotation.y };
    // Frame after frame, it lies where it lay.
    const still = (ms: number) => {
      for (let t = 0; t < ms; t += 16) {
        frame(16);
        expect(spot(robot)).toEqual(HOME);
        expect(robot.rotation.y).toBe(lain.yaw);
        expect(neck(robot)).toBeCloseTo(lain.neck, 6);
        expect(bob.position.y).toBe(lain.y);
        expect(bob.rotation.z).toBe(lain.roll);
      }
    };
    part.apply({ kind: 'walk', to: 'desk' });
    part.apply({ kind: 'use', item: 'desk', line: 'ls -la notes' });
    still(TYPE_MS + 1500);
    // The desk types the command by itself.
    expect(words()).toContain('$ ls -la notes');
    part.apply({ kind: 'done', item: 'desk', result: 'todo.md' });
    expect(words()).toContain('todo.md');
    still(1000);
    part.apply({ kind: 'walk', to: 'weather' });
    part.apply({ kind: 'use', item: 'weather', line: null });
    still(2500);
    part.apply({ kind: 'done', item: 'weather', result: null });
    part.apply({ kind: 'walk', to: 'home' });
    part.apply({ kind: 'todo', lines: ['- one'] });
    still(2500);
  });

  test("a turn stirs it, and the turn's end puts it back: no stopped face, no step back", () => {
    const { part, find, frame, run } = room();
    part.apply({ kind: 'boothSync', state: ALONE });
    const robot = find('robot');
    const head = headOf(robot);
    const bob = robot.children[0];
    const lain = { y: bob.position.y, roll: bob.rotation.z, head: head.rotation.z };
    // It lies where it lay, through everything: it does not get up, hop or step back, and its
    // eyes and its antenna are never red.
    const asleepStill = (ms: number) => {
      for (let t = 0; t < ms; t += 16) {
        frame(16);
        expect(spot(robot)).toEqual(HOME);
        expect(bob.position.y).toBe(lain.y);
        expect(bob.rotation.z).toBe(lain.roll);
        expect(red(robot)).toBe(false);
      }
    };
    // The ask: its head comes up a little.
    part.apply({ kind: 'mood', mood: 'thinking' });
    asleepStill(900);
    expect(head.rotation.z).toBeGreaterThan(lain.head + 0.2);
    // The request rides to the door and is stopped there, as the director sends it: it sets
    // off from over its head where it lies.
    part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'stopped', id: 'line-1' });
    part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'returns', id: 'line-1' });
    part.apply({ kind: 'mood', mood: 'stopped' });
    frame(1);
    const [request] = find('capsules').children.filter((capsule) => capsule.visible);
    expect(placeOf(request).y - FLOOR).toBeLessThan(1.2);
    expect(Math.abs(placeOf(request).x - placeOf(head).x)).toBeLessThan(0.5);
    // On its way the robot stays stirred.
    asleepStill(REACH_MS - 100);
    expect(head.rotation.z).toBeGreaterThan(lain.head + 0.2);
    // Stopped at the door: its eye shuts and it sinks back.
    asleepStill(100 + 1400);
    expect(head.rotation.z).toBeCloseTo(lain.head, 2);
    // The stop's face goes after its hold, and gives the turn's mood back: that does not stir
    // it again.
    for (let t = 0; t < HOLD_MS + 2000; t += 16) {
      frame(16);
      expect(Math.abs(head.rotation.z - lain.head)).toBeLessThan(0.05);
    }
    part.apply({ kind: 'walk', to: 'home' });
    part.apply({ kind: 'mood', mood: 'idle' });
    asleepStill(1500);
    expect(head.rotation.z).toBeCloseTo(lain.head, 6);
    // A turn that ends in joy puts it back too, with no hop: and one that ends stopped, with
    // no request of its own, shows no red and steps nowhere.
    for (const ending of ['happy', 'stopped'] as const) {
      part.apply({ kind: 'mood', mood: 'thinking' });
      asleepStill(900);
      expect(head.rotation.z).toBeGreaterThan(lain.head + 0.2);
      part.apply({ kind: 'safe' });
      part.apply({ kind: 'mood', mood: ending });
      asleepStill(1500);
      expect(head.rotation.z).toBeCloseTo(lain.head, 2);
    }
    run(100);
  });
});

describe('where it lies', () => {
  // Every point of the robot's meshes, its soft shadow apart, on the floor plan.
  const pointsOf = (robot: Object3D): { x: number; z: number }[] => {
    robot.updateWorldMatrix(true, true);
    const points: { x: number; z: number }[] = [];
    const at = new Vector3();
    robot.traverse((o) => {
      const mesh = o as Mesh;
      if (!mesh.isMesh || o.userData.baseOp !== undefined) return;
      const place = mesh.geometry.getAttribute('position');
      for (let i = 0; i < place.count; i += 1) {
        at.fromBufferAttribute(place, i).applyMatrix4(mesh.matrixWorld);
        points.push({ x: at.x, z: at.z });
      }
    });
    return points;
  };

  test('asleep among the ten tools and Switchyard, nothing of it is in the floor of a tool, the desk, the bookshelf, the cabinet or Switchyard, nor past the floor edge inside the glass', () => {
    const { part, find } = room();
    part.apply({ kind: 'boothSync', state: ALONE });
    const points = pointsOf(find('robot'));
    expect(points.length).toBeGreaterThan(1000);
    // What stands on the floor of that room, as the robot's walks have it (spots.ts): each
    // tool by the floor it takes, the furniture by its plan.
    const things = inTheWay({ notesInside: true, switchyard: true, tools: TEN_TOOLS });
    expect(things).toHaveLength(TEN_TOOLS.length + 4);
    let least = Infinity;
    for (const thing of things) {
      for (const { x, z } of points) least = Math.min(least, away(thing, x, z));
    }
    // Clear of them all: the nearest, Switchyard, the globe and the plinth, are each about
    // 0.36 off, a quarter of the robot's height.
    expect(least).toBeGreaterThan(0.3);
    // And on the floor, which lies inside the glass's base.
    const across = Math.max(...points.map(({ x }) => Math.abs(x)));
    const deep = Math.max(...points.map(({ z }) => Math.abs(z)));
    expect(across).toBeLessThan(FLOOR_EDGE.x - 0.5);
    expect(deep).toBeLessThan(FLOOR_EDGE.z - 0.5);
  });

  test('it keeps as clear on its way down and on its way up', () => {
    const { part, find, frame } = room();
    part.apply({ kind: 'boothSync', state: BEFORE });
    const robot = find('robot');
    const things = inTheWay({ notesInside: true, switchyard: true, tools: TEN_TOOLS });
    const least = () => {
      let gap = Infinity;
      for (const thing of things) {
        for (const { x, z } of pointsOf(robot)) gap = Math.min(gap, away(thing, x, z));
      }
      return gap;
    };
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'applying' });
    for (let t = 0; t < SLEEP_MS + 100; t += 48) {
      for (let f = 0; f < 3; f += 1) frame(16);
      expect(least(), `down, ${t} ms`).toBeGreaterThan(0.1);
    }
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'in' });
    part.apply({ kind: 'piece', piece: 'inference', state: 'in' });
    for (let t = 0; t < INFERENCE.lanes + WAKE_MS + 100; t += 48) {
      for (let f = 0; f < 3; f += 1) frame(16);
      expect(least(), `up, ${t} ms`).toBeGreaterThan(0.1);
    }
  });
});

describe('a turn that is over in the view that first shows it', () => {
  // As the director sends such a run, which a quick backend and the fake give: the stopped
  // request and its return, the stop's face, and only then the ask and the run's end.
  const inOneBreath = (part: ReturnType<typeof room>['part']) => {
    part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'stopped', id: 'line-1' });
    part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'returns', id: 'line-1' });
    part.apply({ kind: 'mood', mood: 'stopped' });
    part.apply({ kind: 'mood', mood: 'thinking' });
    part.apply({ kind: 'walk', to: 'home' });
    part.apply({ kind: 'mood', mood: 'idle' });
  };

  test('stirs it all the same, while its request rides to the door, and the stop there puts it back', () => {
    const { part, find, frame, scene } = room();
    part.apply({ kind: 'boothSync', state: ALONE });
    const robot = find('robot');
    const head = headOf(robot);
    const bob = robot.children[0];
    const lain = { y: bob.position.y, roll: bob.rotation.z, head: head.rotation.z };
    const asleepStill = (ms: number) => {
      for (let t = 0; t < ms; t += 16) {
        frame(16);
        expect(spot(robot)).toEqual(HOME);
        expect(bob.position.y).toBe(lain.y);
        expect(bob.rotation.z).toBe(lain.roll);
        expect(red(robot)).toBe(false);
      }
    };
    inOneBreath(part);
    // Its head comes up, and stays up for the ride: the ask and the end came together, and
    // the end alone does not put it back.
    asleepStill(900);
    expect(head.rotation.z).toBeGreaterThan(lain.head + 0.2);
    expect(zs(scene)).toEqual([]);
    asleepStill(REACH_MS - 900 - 100);
    expect(head.rotation.z).toBeGreaterThan(lain.head + 0.2);
    // Stopped at the door: it sinks back.
    asleepStill(100 + 1400);
    expect(head.rotation.z).toBeCloseTo(lain.head, 2);
    // And the stop's face that goes after its hold does not stir it again.
    for (let t = 0; t < HOLD_MS + 2000; t += 16) {
      frame(16);
      expect(Math.abs(head.rotation.z - lain.head)).toBeLessThan(0.05);
    }
  });

  test('the ask in a view of its own, then the stop and the end together: stirred from the ask until the stop at the door', () => {
    // The third order the fake gives, as the scene's own log had it: mood thinking; then, a
    // view on, the stopped request, its return, the stop's face, the walk home and the end.
    const { part, find, frame, scene } = room();
    part.apply({ kind: 'boothSync', state: ALONE });
    const robot = find('robot');
    const head = headOf(robot);
    const bob = robot.children[0];
    const lain = { y: bob.position.y, roll: bob.rotation.z, head: head.rotation.z };
    const asleepStill = (ms: number) => {
      for (let t = 0; t < ms; t += 16) {
        frame(16);
        expect(spot(robot)).toEqual(HOME);
        expect(bob.position.y).toBe(lain.y);
        expect(bob.rotation.z).toBe(lain.roll);
        expect(red(robot)).toBe(false);
      }
    };
    part.apply({ kind: 'mood', mood: 'thinking' });
    asleepStill(400);
    part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'stopped', id: 'line-1' });
    part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'returns', id: 'line-1' });
    part.apply({ kind: 'mood', mood: 'stopped' });
    part.apply({ kind: 'walk', to: 'home' });
    part.apply({ kind: 'mood', mood: 'idle' });
    // The run is over, and its request rides on: the robot stays stirred, and breathes no z.
    asleepStill(REACH_MS - 100);
    expect(head.rotation.z).toBeGreaterThan(lain.head + 0.2);
    expect(zs(scene)).toEqual([]);
    // Stopped at the door: it sinks back, and is not stirred again as the stop's face goes.
    asleepStill(100 + 1400);
    expect(head.rotation.z).toBeCloseTo(lain.head, 2);
    for (let t = 0; t < HOLD_MS + 2000; t += 16) {
      frame(16);
      expect(Math.abs(head.rotation.z - lain.head)).toBeLessThan(0.05);
    }
  });

  test('woken while its request still rides, it stands idle: the stop of its sleep is no face of its own', () => {
    const { part, find, frame } = room();
    part.apply({ kind: 'boothSync', state: ALONE });
    const robot = find('robot');
    inOneBreath(part);
    for (let t = 0; t < 600; t += 16) frame(16);
    // The inference policy goes in before the request has reached the door: it is stopped
    // there while the robot gets up.
    expect(INFERENCE.lanes + 600).toBeLessThan(REACH_MS);
    expect(REACH_MS).toBeLessThan(600 + INFERENCE.lanes + WAKE_MS);
    part.apply({ kind: 'piece', piece: 'inference', state: 'in' });
    // Through its waking, the stop, the stop's hold and after: never red, and it steps
    // nowhere.
    for (let t = 0; t < INFERENCE.lanes + WAKE_MS + HOLD_MS + 4000; t += 16) {
      frame(16);
      expect(red(robot), `${t} ms`).toBe(false);
      expect(spot(robot)).toEqual(HOME);
    }
    expect(neck(robot)).toBeCloseTo(STANDING, 6);
    // Not thinking: the turn had ended. Its head is level, as at rest, not tipped aside.
    expect(Math.abs(headOf(robot).rotation.z)).toBeLessThan(0.01);
  });

  test('awake by the time a request of its sleep is stopped, it shows no stop either', () => {
    const { part, find, frame } = room();
    part.apply({ kind: 'boothSync', state: ALONE });
    const robot = find('robot');
    inOneBreath(part);
    // A snapshot with the inference policy in stands it awake at once, the request on its way.
    part.apply({ kind: 'boothSync', state: THINKS_AGAIN });
    expect(neck(robot)).toBeCloseTo(STANDING, 6);
    for (let t = 0; t < REACH_MS + HOLD_MS + 3000; t += 16) {
      frame(16);
      expect(red(robot), `${t} ms`).toBe(false);
      expect(spot(robot)).toEqual(HOME);
    }
    // And a request that sets off once it is awake is stopped for it as ever: red, and a
    // step back.
    part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'stopped', id: 'line-2' });
    part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'returns', id: 'line-2' });
    part.apply({ kind: 'mood', mood: 'stopped' });
    for (let t = 0; t < REACH_MS + 600; t += 16) frame(16);
    expect(red(robot)).toBe(true);
    expect(spot(robot)).not.toEqual(HOME);
  });
});

describe('the robot wakes with the inference policy', () => {
  test('wakes as the lanes to its models are drawn, gets up, stretches, and stands at home', () => {
    const { part, find, frame, run } = room();
    part.apply({ kind: 'boothSync', state: ALONE });
    const robot = find('robot');
    const bob = robot.children[0];
    const lain = neck(robot);
    part.apply({ kind: 'home' });
    part.apply({ kind: 'piece', piece: 'inference', state: 'in' });
    // Until the lanes are drawn it sleeps on.
    run(INFERENCE.lanes - 32);
    expect(neck(robot)).toBeCloseTo(lain, 6);
    // Then it gets up: half way a moment on.
    run(32 + 450);
    expect(neck(robot)).toBeGreaterThan(lain + 0.05);
    expect(neck(robot)).toBeLessThan(STANDING);
    // It stands, and stretches: taller than it stands, once.
    let tallest = 0;
    for (let t = 450; t < WAKE_MS + 64; t += 16) {
      frame(16);
      tallest = Math.max(tallest, neck(robot));
    }
    expect(tallest).toBeGreaterThan(STANDING + 0.03);
    expect(tallest).toBeLessThan(STANDING + 0.1);
    // And stands at home, facing as it faces there, still.
    expect(neck(robot)).toBeCloseTo(STANDING, 6);
    expect(spot(robot)).toEqual(HOME);
    expect(robot.rotation.y).toBeCloseTo(ROBOT_HOME.yaw, 6);
    expect(bob.rotation.z).toBe(0);
    run(4000);
    expect(neck(robot)).toBeCloseTo(STANDING, 6);
    expect(spot(robot)).toEqual(HOME);
    // Awake, it walks again.
    part.apply({ kind: 'walk', to: 'desk' });
    run(4000);
    expect(spot(robot)).not.toEqual(HOME);
  });

  test('the joy at the piece is its waking: it does not hop after', () => {
    const { part, find, frame } = room();
    part.apply({ kind: 'boothSync', state: ALONE });
    const robot = find('robot');
    const bob = robot.children[0];
    // As the director sends them: the piece, and the robot's notice of it.
    part.apply({ kind: 'home' });
    part.apply({ kind: 'piece', piece: 'inference', state: 'in' });
    part.apply({ kind: 'mood', mood: 'happy' });
    for (let t = 0; t < INFERENCE.lanes + WAKE_MS + 64; t += 16) frame(16);
    expect(neck(robot)).toBeCloseTo(STANDING, 6);
    // Standing, it stays on the floor: a hop would lift it a quarter of its height.
    for (let t = 0; t < 3000; t += 16) {
      frame(16);
      expect(bob.position.y).toBe(0);
    }
  });

  test('with calm motion it is asleep at once and awake at once', () => {
    const { part, find, frame, scene } = room(true);
    part.apply({ kind: 'boothSync', state: BEFORE });
    const robot = find('robot');
    const bob = robot.children[0];
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'applying' });
    // With no frame drawn.
    const lain = { neck: neck(robot), y: bob.position.y, roll: bob.rotation.z };
    expect(lain.neck).toBeLessThan(LYING);
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'in' });
    for (let t = 0; t < 3000; t += 100) {
      frame(100);
      expect(neck(robot)).toBe(lain.neck);
      expect(bob.position.y).toBe(lain.y);
      expect(bob.rotation.z).toBe(lain.roll);
    }
    // A turn opens its eye, and nothing of it rises.
    part.apply({ kind: 'mood', mood: 'thinking' });
    for (let t = 0; t < 1000; t += 100) {
      frame(100);
      expect(headOf(robot).rotation.z).toBe(0);
      expect(bob.position.y).toBe(lain.y);
    }
    part.apply({ kind: 'mood', mood: 'idle' });
    part.apply({ kind: 'piece', piece: 'inference', state: 'in' });
    // Awake as the piece comes, with no frame drawn, and it neither rises nor stretches after.
    expect(neck(robot)).toBeCloseTo(STANDING, 6);
    expect(zs(scene)).toEqual([]);
    for (let t = 0; t < 3000; t += 100) {
      frame(100);
      expect(neck(robot)).toBeCloseTo(STANDING, 6);
      expect(bob.position.y).toBe(0);
      expect(bob.rotation.z).toBe(0);
    }
  });

  test('a snapshot cuts its waking short, and takes the wake that waited with it', () => {
    const { part, find, run } = room();
    part.apply({ kind: 'boothSync', state: ALONE });
    const robot = find('robot');
    const lain = neck(robot);
    // Half way up, a snapshot of the room with the inference policy in: it stands.
    part.apply({ kind: 'piece', piece: 'inference', state: 'in' });
    run(INFERENCE.lanes + 450);
    expect(neck(robot)).toBeLessThan(STANDING);
    part.apply({ kind: 'boothSync', state: THINKS_AGAIN });
    expect(neck(robot)).toBeCloseTo(STANDING, 6);
    run(3000);
    expect(neck(robot)).toBeCloseTo(STANDING, 6);
    // And one with the sandbox alone, as the wake still waits for the lanes: it sleeps on.
    part.apply({ kind: 'boothSync', state: ALONE });
    expect(neck(robot)).toBeCloseTo(lain, 6);
    part.apply({ kind: 'piece', piece: 'inference', state: 'in' });
    run(200);
    part.apply({ kind: 'boothSync', state: ALONE });
    run(5000);
    expect(neck(robot)).toBeCloseTo(lain, 6);
  });
});

// The robot's conduct alone, with the desk and the cabinets it turns to, on a clock the test
// moves: `run` plays so many ms of frames.
function alone(calm = false) {
  let now = 1000;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  const tweens = new Tweens(() => now);
  const root = new Group();
  const fx = new Particles(root);
  const desk = buildDesk(tweens, () => calm);
  const cabinets = buildCabinets(tweens, fx, () => calm);
  cabinets.moveNotesInside(false);
  root.add(desk.group, cabinets.notes, cabinets.records);
  const conduct = createConduct({
    tweens,
    calm: () => calm,
    root,
    fx,
    desk,
    cabinets,
    room: () => ({ notesInside: true, switchyard: true, tools: TEN_TOOLS }),
  });
  conduct.reset(true);
  const run = (ms: number) => {
    for (let left = ms; left > 0; left -= 16) {
      now += Math.min(16, left);
      tweens.update(now);
      conduct.update(now, Math.min(16, left));
    }
  };
  return { conduct, run, tweens, root };
}

describe('what a turn asks of the robot while it sleeps and while it gets up', () => {
  test('a mood, a walk and a use that come while it gets up happen once it stands', () => {
    const { conduct, run } = alone();
    const { robot } = conduct;
    conduct.sleep(true);
    expect(conduct.slumber()).toBe('asleep');
    conduct.wake(false);
    expect(conduct.slumber()).toBe('waking');
    run(400);
    // A turn starts while it is still on its way up.
    conduct.mood('thinking');
    conduct.walk('desk');
    conduct.use('desk', 'ls -la notes');
    expect(robot.mood).toBe('idle');
    // Until it stands none of it has begun: it gets up where it lay, and nothing is typed.
    run(WAKE_MS - 400 - 64);
    expect(conduct.slumber()).toBe('waking');
    expect(robot.mood).toBe('idle');
    expect({ x: robot.root.position.x, z: robot.root.position.z }).toEqual(HOME);
    expect(words().some((text) => text.includes('ls'))).toBe(false);
    // It stands: it thinks, and sets off.
    run(128);
    expect(conduct.slumber()).toBe('awake');
    expect(robot.mood).toBe('thinking');
    run(5000);
    const desk = standFor('desk', { notesInside: true, switchyard: true, tools: TEN_TOOLS })!;
    expect(robot.root.position.x).toBeCloseTo(desk.x);
    expect(robot.root.position.z).toBeCloseTo(desk.z);
    expect(words()).toContain('$ ls -la notes');
    // And the end of that turn, as ever.
    conduct.done('desk', 'todo.md');
    conduct.walk('home');
    conduct.mood('happy');
    expect(robot.mood).toBe('happy');
  });

  test('a turn that stirred it goes on as it wakes: it stands thinking', () => {
    const { conduct, run } = alone();
    const { robot } = conduct;
    conduct.sleep(true);
    conduct.mood('thinking');
    // Asleep, it is stirred, and takes no mood.
    expect(robot.mood).toBe('idle');
    expect(robot.lying()).toBe(false);
    expect(conduct.slumber()).toBe('asleep');
    conduct.wake(false);
    run(WAKE_MS + 64);
    expect(conduct.slumber()).toBe('awake');
    expect(robot.mood).toBe('thinking');
  });

  test('a turn that ended while it slept leaves it idle as it wakes', () => {
    for (const ending of ['idle', 'happy', 'stopped'] as const) {
      const { conduct, run } = alone();
      const { robot } = conduct;
      conduct.sleep(true);
      conduct.mood('thinking');
      conduct.mood(ending);
      expect(robot.mood).toBe('idle');
      conduct.wake(false);
      run(WAKE_MS + 64);
      expect(robot.mood, ending).toBe('idle');
      expect({ x: robot.root.position.x, z: robot.root.position.z }).toEqual(HOME);
    }
  });

  test("a stop's face that goes does not stir it again, and a new turn does", () => {
    const { conduct, run } = alone();
    const { robot } = conduct;
    conduct.sleep(true);
    conduct.mood('thinking');
    run(600);
    expect(robot.lying()).toBe(false);
    conduct.mood('stopped');
    run(600);
    expect(robot.lying()).toBe(true);
    // The mood from before the stop, shown again as the stop's face goes.
    conduct.mood('thinking', 'again');
    run(600);
    expect(robot.lying()).toBe(true);
    conduct.mood('thinking');
    run(600);
    expect(robot.lying()).toBe(false);
  });

  test('stirred for a request that never says it was stopped, it sinks back when the ride is over', () => {
    const { conduct, run } = alone();
    const { robot } = conduct;
    conduct.sleep(true);
    // The ask and the end in one breath, the turn's stopped request on its way.
    conduct.mood('thinking', 'set', true);
    conduct.mood('idle', 'set', true);
    run(600);
    expect(robot.lying()).toBe(false);
    // No stop is ever shown for it, as when its capsule went meanwhile: it does not lie there
    // with one eye open for good.
    run(REACH_MS - 600 - 100);
    expect(robot.lying()).toBe(false);
    run(100 + 400 + 600);
    expect(robot.lying()).toBe(true);
    // The turn had ended: it wakes idle.
    conduct.wake(false);
    run(WAKE_MS + 64);
    expect(robot.mood).toBe('idle');
  });

  test('a stop shown while a request rides puts it back at once, and a new ask stirs it anew', () => {
    const { conduct, run } = alone();
    const { robot } = conduct;
    conduct.sleep(true);
    conduct.mood('thinking', 'set', true);
    conduct.mood('idle', 'set', true);
    run(600);
    expect(robot.lying()).toBe(false);
    conduct.mood('stopped', 'slept', true);
    run(600);
    expect(robot.lying()).toBe(true);
    // The wait to sink back went with it: a new ask is not cut short by the old one's time.
    conduct.mood('thinking');
    run(REACH_MS + 2000);
    expect(robot.lying()).toBe(false);
  });

  test('asleep, it does not beam for a brain, nor turn to hold up a page', () => {
    const { conduct, run } = alone();
    const { robot } = conduct;
    const bob = robot.root.children[0];
    conduct.sleep(true);
    const lain = { y: bob.position.y, yaw: robot.root.rotation.y };
    conduct.brainIn(['#76B900']);
    conduct.todo(['- one']);
    for (let t = 0; t < 2000; t += 100) {
      run(100);
      expect(bob.position.y).toBe(lain.y);
      expect(robot.root.rotation.y).toBe(lain.yaw);
    }
    expect(robot.lying()).toBe(true);
  });

  test('sent to sleep again while it gets up, it lies down again and forgets what waited', () => {
    const { conduct, run } = alone();
    const { robot } = conduct;
    conduct.sleep(true);
    conduct.wake(false);
    run(500);
    conduct.walk('desk');
    conduct.sleep(false);
    run(SLEEP_MS + 64);
    expect(conduct.slumber()).toBe('asleep');
    expect(robot.lying()).toBe(true);
    run(5000);
    expect({ x: robot.root.position.x, z: robot.root.position.z }).toEqual(HOME);
  });
});

describe("the sleeping robot's z's", () => {
  // The letters in sight, by their names.
  const names = (found: Sprite[]) => found.map((z) => z.name).sort();

  test('rise in a puff soon after it lies down, each larger than the one before, and fade', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.9);
    const { part, frame, scene } = room();
    part.apply({ kind: 'boothSync', state: ALONE });
    expect(zs(scene)).toEqual([]);
    const seen = new Map<string, { from: number; to: number; size: number; faded: number }>();
    for (let t = 0; t < ZS.first + 2 * ZS.gap + ZS.rise + 200; t += 16) {
      frame(16);
      for (const z of zs(scene)) {
        const y = placeOf(z).y;
        const was = seen.get(z.name);
        // Each rises, frame after frame.
        if (was !== undefined) expect(y).toBeGreaterThanOrEqual(was.to);
        seen.set(z.name, {
          from: was?.from ?? y,
          to: y,
          size: Math.max(was?.size ?? 0, z.scale.x),
          faded: z.material.opacity,
        });
      }
    }
    // Three letters, the first the smallest, each from over its head to well above it, faded
    // out at the end of its way.
    expect([...seen.keys()].sort()).toEqual(['z-0', 'z-1', 'z-2']);
    const [first, second, third] = ['z-0', 'z-1', 'z-2'].map((name) => seen.get(name)!);
    expect(first.size).toBeLessThan(second.size);
    expect(second.size).toBeLessThan(third.size);
    for (const z of [first, second, third]) {
      expect(z.from - FLOOR).toBeLessThan(1.1);
      expect(z.to - z.from).toBeGreaterThan(0.6);
      expect(z.faded).toBeLessThan(0.1);
    }
    // And then none is in sight.
    expect(zs(scene)).toEqual([]);
  });

  test('a puff is of two letters or three', () => {
    for (const [chance, letters] of [
      [0.1, ['z-0', 'z-1']],
      [0.9, ['z-0', 'z-1', 'z-2']],
    ] as const) {
      vi.spyOn(Math, 'random').mockReturnValue(chance);
      const { part, frame, scene } = room();
      part.apply({ kind: 'boothSync', state: ALONE });
      const seen = new Set<string>();
      for (let t = 0; t < ZS.first + 2 * ZS.gap + ZS.rise + 200; t += 16) {
        frame(16);
        for (const z of zs(scene)) seen.add(z.name);
      }
      expect([...seen].sort()).toEqual([...letters]);
    }
  });

  test('the next puff is booked 4 to 6 seconds on, as its blink is, and the room is still until then', () => {
    for (const [chance, wait] of [
      [0, 4000],
      [0.999, 5998],
    ] as const) {
      vi.spyOn(Math, 'random').mockReturnValue(chance);
      const { part, frame, scene, tweens } = room();
      part.apply({ kind: 'boothSync', state: ALONE });
      // The first puff, to its end, and the frame after it, which books the next.
      for (let t = 0; zs(scene).length === 0; t += 16) {
        expect(t).toBeLessThan(ZS.first + 100);
        frame(16);
      }
      while (zs(scene).length > 0) frame(16);
      frame(16);
      // The next waits on the scene's tweens, which wake the frames for it: nothing runs now.
      const due = tweens.nextStart();
      expect(due).not.toBeNull();
      expect(due! - performance.now()).toBeGreaterThan(wait - 64);
      expect(due! - performance.now()).toBeLessThanOrEqual(wait);
      // Between the two the room draws nothing: no frame says that anything moves.
      while (performance.now() + 100 < due!) {
        expect(frame(100)).toBe(false);
        expect(zs(scene)).toEqual([]);
      }
      // And then it comes.
      for (let t = 0; t < 400; t += 16) frame(16);
      expect(names(zs(scene))).toContain('z-0');
    }
  });

  test('none rises while it is awake, while it goes down, while it is stirred, or once it wakes', () => {
    const { part, frame, run, scene } = room();
    const never = (ms: number) => {
      for (let t = 0; t < ms; t += 16) {
        frame(16);
        expect(zs(scene)).toEqual([]);
      }
    };
    part.apply({ kind: 'boothSync', state: BEFORE });
    never(8000);
    // Not before it lies: the first comes ZS.first after.
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'applying' });
    never(SLEEP_MS + ZS.first - 64);
    run(200);
    expect(names(zs(scene))).toEqual(['z-0']);
    // A turn stirs it: the letters go, and none comes while its eye is open.
    part.apply({ kind: 'mood', mood: 'thinking' });
    never(8000);
    // It sinks back, and breathes again.
    part.apply({ kind: 'mood', mood: 'idle' });
    never(ZS.first - 64);
    run(600);
    expect(zs(scene).length).toBeGreaterThan(0);
    // It wakes: none from the moment it starts up.
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'in' });
    part.apply({ kind: 'piece', piece: 'inference', state: 'in' });
    run(INFERENCE.lanes + 32);
    never(WAKE_MS + 8000);
  });

  test('with calm motion two stand still over it, and none moves', () => {
    const { part, frame, scene, tweens } = room(true);
    part.apply({ kind: 'boothSync', state: ALONE });
    // There with the snapshot, with no frame drawn.
    const still = zs(scene);
    expect(names(still)).toEqual(['z-0', 'z-1']);
    expect(still[0].scale.x).toBeLessThan(still[1].scale.x);
    const where = still.map((z) => ({
      at: placeOf(z).toArray(),
      size: z.scale.x,
      opacity: z.material.opacity,
    }));
    expect(where.every(({ opacity }) => opacity === 1)).toBe(true);
    // Over its head, the larger the higher.
    expect(where[0].at[1] - FLOOR).toBeGreaterThan(0.7);
    expect(where[1].at[1]).toBeGreaterThan(where[0].at[1] + 0.2);
    for (let t = 0; t < 8000; t += 100) {
      expect(frame(100)).toBe(false);
      const now = zs(scene);
      expect(names(now)).toEqual(['z-0', 'z-1']);
      now.forEach((z, i) => {
        expect(placeOf(z).toArray()).toEqual(where[i].at);
        expect(z.scale.x).toBe(where[i].size);
        expect(z.material.opacity).toBe(where[i].opacity);
      });
    }
    // Nothing is booked for them.
    expect(tweens.nextStart()).toBeNull();
    // Awake, none stands.
    part.apply({ kind: 'boothSync', state: THINKS_AGAIN });
    expect(zs(scene)).toEqual([]);
    frame(100);
    expect(zs(scene)).toEqual([]);
  });

  test('a robot that is not in sight breathes none', () => {
    const { part, frame, scene } = room();
    part.apply({
      kind: 'boothSync',
      state: { ...ALONE, homes: { spark: false, cloud: false } },
    });
    for (let t = 0; t < 8000; t += 100) {
      frame(100);
      expect(zs(scene)).toEqual([]);
    }
  });
});
