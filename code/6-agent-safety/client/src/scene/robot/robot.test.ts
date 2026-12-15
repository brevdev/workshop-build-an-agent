import {
  Box3,
  type Mesh,
  type MeshPhysicalMaterial,
  type MeshStandardMaterial,
  type Object3D,
  Vector3,
} from 'three';
import { afterAll, beforeAll, describe, expect, test, vi } from 'vitest';
import { Tweens } from '../engine/tween';
import { BRAIN_IN_MS, Robot, SLEEP_MS, WAKE_MS } from './robot';

// jsdom has no 2D canvas, which the robot draws its eyes on: a context that takes every call and
// draws nothing stands in for it here. It keeps the calls of each canvas's last drawing, which
// starts as the robot's eyes do, with the whole canvas filled: what eyesOf reads.
const nothing: () => unknown = new Proxy(() => nothing, {
  get: () => nothing,
  apply: () => nothing,
  set: () => true,
});
const drawings = new WeakMap<HTMLCanvasElement, string[]>();
function standIn(canvas: HTMLCanvasElement): unknown {
  const calls: string[] = [];
  drawings.set(canvas, calls);
  return new Proxy(
    {},
    {
      get: (_, name) => () => {
        if (name === 'fillRect') calls.length = 0;
        calls.push(String(name));
        return nothing;
      },
      set: () => true,
    },
  );
}
const getContext = HTMLCanvasElement.prototype.getContext;
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement) {
    return standIn(this);
  } as unknown as typeof getContext;
});
afterAll(() => {
  HTMLCanvasElement.prototype.getContext = getContext;
});

// A robot on a clock the test moves, with calm motion as `calm` says, and its own pace if given.
function made(calm = false, pace?: ConstructorParameters<typeof Robot>[2]) {
  const clock = { now: 0 };
  const tweens = new Tweens(() => clock.now);
  const robot = new Robot(tweens, () => calm, pace);
  // Moves the clock on by `ms`, and the robot with it, every limb and its head where it goes.
  const step = (ms: number) => {
    clock.now += ms;
    tweens.update(clock.now);
    robot.update(clock.now, 10_000);
  };
  // Plays `ms` of frames, 16 ms apart, as the room draws them: what one move starts as it ends
  // starts on time.
  const run = (ms: number) => {
    for (let left = ms; left > 0; left -= 16) step(Math.min(16, left));
  };
  return { robot, tweens, clock, step, run };
}

// Its arms, by the meshes the robot marks as an arm's: the left one, at -x, first.
function armsOf(robot: Robot): Object3D[] {
  const arms: Object3D[] = [];
  robot.root.traverse((o) => {
    if (o.userData.arm && o.parent !== null) arms.push(o.parent);
  });
  return arms.sort((a, b) => a.position.x - b.position.x);
}

// Its head: what its eyes, the one material that glows by a map, are drawn on.
function headOf(robot: Robot): Object3D {
  let head: Object3D | null = null;
  robot.root.traverse((o) => {
    const material = (o as Mesh).material as MeshPhysicalMaterial | undefined;
    if (material?.emissiveMap) head = o.parent;
  });
  if (head === null) throw new Error('the robot has no eyes');
  return head;
}

// The middle of an arm's hand, its rounded end, in the robot's frame (its root's, before its
// scale): the arm's capsule is 0.2 long between its two ends, its middle 0.14 down the arm.
function handOf(robot: Robot, arm: Object3D): Vector3 {
  robot.root.updateMatrixWorld(true);
  const mesh = arm.children[0] as Mesh;
  return robot.root.worldToLocal(mesh.localToWorld(new Vector3(0, -0.24, 0)));
}

// The two materials that glow: its eyes', drawn by a map, and its antenna's.
function glowsOf(robot: Robot): { eyes: MeshStandardMaterial; antenna: MeshStandardMaterial } {
  const glowing: MeshStandardMaterial[] = [];
  robot.root.traverse((o) => {
    const material = (o as Mesh).material as MeshStandardMaterial | undefined;
    if (material?.emissive?.getHex() && !glowing.includes(material)) glowing.push(material);
  });
  const eyes = glowing.find((m) => m.emissiveMap !== null);
  const antenna = glowing.find((m) => m.emissiveMap === null);
  if (glowing.length !== 2 || eyes === undefined || antenna === undefined) {
    throw new Error(`the robot has ${glowing.length} glowing materials, not its eyes and antenna`);
  }
  return { eyes, antenna };
}

// The eyes it drew last, by the shapes on their screen: arcs when happy, chevrons when stopped,
// two hanging curves when shut in its sleep, one of them a bar again when it peeks, else two
// rounded bars, open.
function eyesOf(robot: Robot): 'happy' | 'stopped' | 'open' | 'shut' | 'peek' {
  const screen = glowsOf(robot).eyes.emissiveMap?.image as HTMLCanvasElement;
  const drawn = drawings.get(screen) ?? [];
  if (drawn.includes('quadraticCurveTo')) return drawn.includes('roundRect') ? 'peek' : 'shut';
  if (drawn.includes('arc')) return 'happy';
  if (drawn.includes('lineTo')) return 'stopped';
  if (drawn.includes('roundRect')) return 'open';
  throw new Error('the robot has drawn no eyes');
}

// The tip of an arm, in the robot's frame (its root's, before its scale).
function tipOf(robot: Robot, arm: Object3D): Vector3 {
  robot.root.updateMatrixWorld(true);
  const mesh = arm.children[0] as Mesh;
  mesh.geometry.computeBoundingBox();
  const tip = new Vector3(0, mesh.geometry.boundingBox!.min.y, 0);
  return robot.root.worldToLocal(mesh.localToWorld(tip));
}

describe('the robot', () => {
  test('marks its two arms, one each side', () => {
    const { robot } = made();
    const [left, right] = armsOf(robot);
    expect(armsOf(robot)).toHaveLength(2);
    expect(left.position.x).toBeLessThan(0);
    expect(right.position.x).toBeGreaterThan(0);
  });

  test('at rest on a wall, both hands come up forward, in front of its body, alike', () => {
    const { robot, step } = made();
    const [left, right] = armsOf(robot);
    const hanging = tipOf(robot, left);
    robot.pose = 'rest';
    step(16);
    const l = tipOf(robot, left);
    const r = tipOf(robot, right);
    expect(l.z).toBeGreaterThan(0.25);
    expect(l.y).toBeGreaterThan(hanging.y + 0.3);
    expect(r.z).toBeCloseTo(l.z, 6);
    expect(r.y).toBeCloseTo(l.y, 6);
    expect(r.x).toBeCloseTo(-l.x, 6);
  });

  test('a glance turns its head to the right and down as the audience sees it, and no further than its reach', () => {
    const { robot, step } = made();
    const head = headOf(robot);
    robot.glance = { x: 1, y: 0 };
    step(16);
    // Facing the audience, along +z, its head turns toward +x, the audience's right.
    const right = head.rotation.y;
    expect(right).toBeGreaterThan(0.3);
    expect(head.rotation.x).toBeCloseTo(0, 6);
    robot.glance = { x: 0, y: 1 };
    step(16);
    expect(head.rotation.y).toBeCloseTo(0, 6);
    // A turn about x that brings its face down.
    expect(head.rotation.x).toBeGreaterThan(0.15);
    robot.glance = { x: -0.5, y: 0 };
    step(16);
    expect(head.rotation.y).toBeCloseTo(-right / 2, 6);
    robot.glance = { x: 4, y: 0 };
    step(16);
    expect(head.rotation.y).toBeCloseTo(right, 6);
    // Without a glance it looks where `look` says again.
    robot.glance = null;
    robot.look = new Vector3(0, 1, 10);
    step(16);
    expect(head.rotation.y).toBeCloseTo(0, 6);
  });

  test('waves with its left arm up, swinging it to and fro, and puts it back', () => {
    const { robot, step } = made();
    const [left, right] = armsOf(robot);
    robot.pose = 'rest';
    step(16);
    const rested = { left: left.rotation.clone(), hand: handOf(robot, right) };
    robot.wave();
    const swings: number[] = [];
    let highest = 0;
    for (let t = 0; t < 4000; t += 20) {
      step(20);
      swings.push(left.rotation.z);
      highest = Math.max(highest, tipOf(robot, left).y);
      // The other hand stays on the wall: at its height, however the robot stands, and no more
      // than a hair further forward, its arm pivoting as its shoulder rises.
      const hand = handOf(robot, right);
      expect(Math.abs(hand.y - rested.hand.y)).toBeLessThan(0.001);
      expect(Math.abs(hand.x - rested.hand.x)).toBeLessThan(0.001);
      expect(Math.abs(hand.z - rested.hand.z)).toBeLessThan(0.02);
    }
    // Up by its head: its hand above its shoulder by most of its arm's length, as high as its short
    // arms go.
    expect(highest - left.position.y).toBeGreaterThan(0.25);
    // To and fro: the arm turns one way and back, more than once.
    const turns = swings
      .slice(1)
      .map((z, i) => Math.sign(z - swings[i]))
      .filter((sign, i, signs) => sign !== 0 && i > 0 && sign !== signs[i - 1]);
    expect(turns.length).toBeGreaterThanOrEqual(4);
    // And back on the wall.
    expect(left.rotation.z).toBeCloseTo(rested.left.z, 6);
    expect(left.rotation.x).toBeCloseTo(rested.left.x, 6);
  });

  test('neither waves nor hops with calm motion', () => {
    const { robot, step } = made(true);
    const [left] = armsOf(robot);
    robot.pose = 'rest';
    step(16);
    const rested = left.rotation.clone();
    const bob = robot.root.children[0];
    robot.wave();
    robot.hopOnce();
    for (let t = 0; t < 2000; t += 50) {
      step(50);
      expect(left.rotation.z).toBeCloseTo(rested.z, 6);
      expect(bob.position.y).toBe(0);
    }
  });

  test('hops on its own, up and down again', () => {
    const { robot, step } = made();
    const bob = robot.root.children[0];
    robot.hopOnce();
    step(200);
    expect(bob.position.y).toBeGreaterThan(0.1);
    step(400);
    expect(bob.position.y).toBe(0);
  });

  test('brainIn cheers and hops, as a happy mood does', () => {
    const { robot, step } = made();
    const bob = robot.root.children[0];
    const [left, right] = armsOf(robot);
    step(16);
    const hanging = { left: left.rotation.z, right: right.rotation.z };
    robot.brainIn();
    step(200);
    expect(bob.position.y).toBeGreaterThan(0.1);
    step(100);
    // Both arms up, out to its sides.
    expect(left.rotation.z).toBeLessThan(hanging.left - 1);
    expect(right.rotation.z).toBeGreaterThan(hanging.right + 1);
    step(2000);
    expect(bob.position.y).toBe(0);
    expect(left.rotation.z).toBeCloseTo(hanging.left, 6);
    expect(right.rotation.z).toBeCloseTo(hanging.right, 6);
  });

  test("the landing's hop, while the hover's is in the air, carries on from there: never down to the floor", () => {
    const { robot, step } = made();
    const bob = robot.root.children[0];
    // A model's card over the room: the robot turns happy, and hops.
    robot.setMood('happy');
    step(150);
    const high = bob.position.y;
    expect(high).toBeGreaterThan(0.2);
    // Its brain lands while it is still in the air.
    robot.brainIn();
    let last = high;
    for (let t = 10; t <= 300; t += 10) {
      step(10);
      const y = bob.position.y;
      // No drop from one frame to the next, and nowhere near the floor till the hop comes down.
      expect(Math.abs(y - last), `${t} ms`).toBeLessThan(0.03);
      expect(y, `${t} ms`).toBeGreaterThan(0.15);
      last = y;
    }
    step(200);
    expect(bob.position.y).toBe(0);
  });

  test('brainIn beams for BRAIN_IN_MS, then shows its mood again', () => {
    const { robot, step } = made();
    step(16);
    expect(eyesOf(robot)).toBe('open');
    robot.brainIn();
    step(16);
    expect(eyesOf(robot)).toBe('happy');
    // The beam is its own: its mood stays as it was.
    expect(robot.mood).toBe('idle');
    step(BRAIN_IN_MS - 100);
    expect(eyesOf(robot)).toBe('happy');
    step(100);
    expect(eyesOf(robot)).toBe('open');
    expect(robot.mood).toBe('idle');
    // A mood that comes while it beams shows once the beam is over.
    robot.brainIn();
    step(16);
    robot.setMood('stopped');
    step(16);
    expect(eyesOf(robot)).toBe('happy');
    step(BRAIN_IN_MS);
    expect(eyesOf(robot)).toBe('stopped');
  });

  test('with calm motion brainIn neither hops nor cheers', () => {
    const { robot, step } = made(true);
    const bob = robot.root.children[0];
    const [left, right] = armsOf(robot);
    step(16);
    const hanging = { left: left.rotation.z, right: right.rotation.z };
    robot.brainIn();
    for (let t = 50; t <= BRAIN_IN_MS + 600; t += 50) {
      step(50);
      expect(bob.position.y).toBe(0);
      expect(left.rotation.z).toBeCloseTo(hanging.left, 6);
      expect(right.rotation.z).toBeCloseTo(hanging.right, 6);
      // Its eyes beam all the same, for as long.
      expect(eyesOf(robot), `${t} ms`).toBe(t < BRAIN_IN_MS ? 'happy' : 'open');
    }
  });

  test('a snapshot ends a beam at once, and so does a stop for good', () => {
    const placed = made();
    placed.robot.brainIn();
    placed.step(16);
    expect(eyesOf(placed.robot)).toBe('happy');
    placed.robot.placeAt(0, 0, 0);
    expect(eyesOf(placed.robot)).toBe('open');
    placed.step(BRAIN_IN_MS);
    expect(eyesOf(placed.robot)).toBe('open');
    const stopped = made();
    stopped.robot.brainIn();
    stopped.step(16);
    stopped.robot.stop();
    stopped.step(16);
    expect(eyesOf(stopped.robot)).toBe('open');
  });

  test('blinks at the pace it is given', () => {
    const { tweens, clock, step } = made(false, { blinkEvery: { from: 3000, to: 3000 } });
    step(16);
    expect(tweens.nextStart()).toBe(clock.now + 3000);
    const plain = made();
    plain.step(16);
    expect(plain.tweens.nextStart()! - plain.clock.now).toBeGreaterThanOrEqual(4000);
  });

  test("turns its head at the pace it is given, the room's own unless told", () => {
    const turned = (pace?: { lookRate: number }) => {
      const { robot } = made(false, pace);
      robot.glance = { x: 1, y: 0 };
      robot.update(100, 100);
      return headOf(robot).rotation.y;
    };
    const full = (() => {
      const { robot, step } = made();
      robot.glance = { x: 1, y: 0 };
      step(16);
      return headOf(robot).rotation.y;
    })();
    // The room's: 5 a second, about two fifths of the way in 0.1 s.
    expect(turned()).toBeCloseTo(full * (1 - Math.exp(-0.5)), 6);
    expect(turned({ lookRate: 15 })).toBeCloseTo(full * (1 - Math.exp(-1.5)), 6);
  });

  test('it stands a little taller while it waves, so that its short arm clears a wall', () => {
    const { robot, step } = made();
    const bob = robot.root.children[0];
    robot.pose = 'rest';
    step(16);
    robot.wave();
    let tallest = 0;
    for (let t = 0; t < 2000; t += 20) {
      step(20);
      tallest = Math.max(tallest, bob.position.y);
    }
    // About 14 px on the idle screen: enough for its arm, and not so much that its other hand
    // leaves the wall.
    expect(tallest).toBeGreaterThan(0.08);
    expect(tallest).toBeLessThan(0.12);
    expect(bob.position.y).toBe(0);
  });

  test('a hop ends a wave: its arm comes back to the wall, and the hop takes on its lift smoothly', () => {
    const { robot, step } = made();
    const bob = robot.root.children[0];
    const [left] = armsOf(robot);
    robot.pose = 'rest';
    step(16);
    const rested = left.rotation.clone();
    robot.wave();
    step(700);
    const lifted = bob.position.y;
    expect(lifted).toBeGreaterThan(0.05);
    robot.hopOnce();
    step(1);
    // No drop as the hop begins: it rises from where the wave had it.
    expect(Math.abs(bob.position.y - lifted)).toBeLessThan(0.01);
    step(500);
    expect(bob.position.y).toBe(0);
    expect(left.rotation.z).toBeCloseTo(rested.z, 6);
    expect(left.rotation.x).toBeCloseTo(rested.x, 6);
  });

  test('with a plain glow its eyes and antenna show their own green, for a view without bloom', () => {
    const plain = made(false, { glow: 'plain' });
    plain.step(16);
    const own = glowsOf(plain.robot);
    // At 1 and past the tone mapping: their green as it is.
    expect(own.eyes.emissiveIntensity).toBe(1);
    expect(own.eyes.toneMapped).toBe(false);
    expect(own.antenna.emissiveIntensity).toBe(1);
    expect(own.antenna.toneMapped).toBe(false);
    // Its eyes drawn alone, where its eye picture is lit, with no gloss of their own: the face
    // behind them keeps its own black gloss, tone mapped as the rest of it.
    const eyes = own.eyes as MeshPhysicalMaterial;
    expect(eyes.transparent).toBe(true);
    expect(eyes.alphaMap).toBe(eyes.emissiveMap);
    expect(eyes.clearcoat).toBe(0);
    expect(eyes.specularIntensity).toBe(0);
    // The room's, as bright as its bloom wants them, on a glossy face.
    const room = made();
    room.step(16);
    const bloomed = glowsOf(room.robot);
    const roomEyes = bloomed.eyes as MeshPhysicalMaterial;
    expect(roomEyes.emissiveIntensity).toBe(8);
    expect(roomEyes.toneMapped).toBe(true);
    expect(roomEyes.transparent).toBe(false);
    expect(roomEyes.alphaMap).toBeNull();
    expect(roomEyes.clearcoat).toBe(1);
    expect(bloomed.antenna.emissiveIntensity).toBe(7);
    expect(bloomed.antenna.toneMapped).toBe(true);
  });
});

// How high its head is over the floor it stands on, by where its neck is.
function headHeight(robot: Robot): number {
  robot.root.updateMatrixWorld(true);
  return headOf(robot).getWorldPosition(new Vector3()).y;
}

// The lowest point of it, its soft shadow apart, over the floor it stands on: by every point of
// its meshes, not by the boxes round them.
function lowestOf(robot: Robot): number {
  robot.root.updateMatrixWorld(true);
  const box = new Box3();
  robot.root.traverse((o) => {
    if ((o as Mesh).isMesh && o.userData.baseOp === undefined) box.expandByObject(o, true);
  });
  return box.min.y;
}

describe('the robot asleep', () => {
  test('lies down on its side on the floor in about a second, its eyes shut and its antenna low', () => {
    const { robot, step, run, clock, tweens } = made();
    step(16);
    const standing = headHeight(robot);
    const lit = glowsOf(robot).antenna.emissiveIntensity;
    expect(SLEEP_MS).toBeGreaterThan(800);
    expect(SLEEP_MS).toBeLessThan(1300);
    robot.lieDown();
    expect(robot.slumber).toBe('asleep');
    expect(robot.lying()).toBe(false);
    // Its eyes droop first: bars still, and it stands yet.
    run(100);
    expect(eyesOf(robot)).toBe('open');
    expect(headHeight(robot)).toBeCloseTo(standing, 6);
    // Then it sinks: half way through it is neither up nor down.
    run(450);
    expect(headHeight(robot)).toBeLessThan(standing - 0.05);
    expect(robot.lying()).toBe(false);
    run(SLEEP_MS - 550 + 16);
    expect(robot.lying()).toBe(true);
    expect(eyesOf(robot)).toBe('shut');
    // On its side: its head is low, and off to its own +x of where its feet stood.
    const head = headOf(robot).getWorldPosition(new Vector3());
    expect(head.y).toBeLessThan(standing * 0.6);
    expect(head.x).toBeGreaterThan(0.2);
    // Its antenna's light is low, and still green.
    const { antenna, eyes } = glowsOf(robot);
    expect(antenna.emissiveIntensity).toBeLessThan(lit / 4);
    expect(antenna.emissiveIntensity).toBeGreaterThan(0);
    expect(antenna.emissive.g).toBeGreaterThan(antenna.emissive.r);
    expect(eyes.emissive.g).toBeGreaterThan(eyes.emissive.r);
    // Asleep it is idle, holds nothing, and is still: no frame is asked for, and no blink booked.
    expect(robot.mood).toBe('idle');
    expect(robot.pose).toBeNull();
    expect(robot.update(clock.now, 16)).toBe(false);
    expect(tweens.update(clock.now)).toBe(false);
    expect(tweens.nextStart()).toBeNull();
  });

  test('settles with a small bounce, and no more', () => {
    const { robot, step, run } = made();
    const bob = robot.root.children[0];
    robot.lieDown();
    run(SLEEP_MS + 16);
    const rest = bob.position.y;
    robot.placeAt(0, 0, 0);
    robot.lieDown();
    let highest = 0;
    // From where it has sunk onto the floor to where it rests.
    run(SLEEP_MS - 330);
    for (let t = 0; t < 330; t += 10) {
      step(10);
      highest = Math.max(highest, bob.position.y - rest);
    }
    expect(highest).toBeGreaterThan(0.02);
    expect(highest).toBeLessThan(0.1);
    step(16);
    expect(bob.position.y).toBeCloseTo(rest, 6);
  });

  test('nothing of it goes under the floor on its way down, in its sleep, or on its way up', () => {
    const { robot, step } = made();
    step(16);
    robot.lieDown();
    for (let t = 0; t < SLEEP_MS + 100; t += 16) {
      step(16);
      expect(lowestOf(robot), `down, ${t} ms`).toBeGreaterThan(-0.02);
    }
    robot.stir(true);
    for (let t = 0; t < 600; t += 16) {
      step(16);
      expect(lowestOf(robot), `stirred, ${t} ms`).toBeGreaterThan(-0.02);
    }
    robot.getUp(() => {});
    for (let t = 0; t < WAKE_MS + 100; t += 16) {
      step(16);
      expect(lowestOf(robot), `up, ${t} ms`).toBeGreaterThan(-0.02);
    }
    // And it stands on the floor again.
    expect(lowestOf(robot)).toBeCloseTo(0, 2);
  });

  test('stirs without getting up: one eye half open and its head up a little, and sinks back', () => {
    const { robot, step, run } = made();
    const bob = robot.root.children[0];
    robot.lieDown(true);
    step(16);
    const lain = { y: bob.position.y, roll: bob.rotation.z, head: headOf(robot).rotation.z };
    robot.stir(true);
    run(600);
    expect(eyesOf(robot)).toBe('peek');
    expect(headOf(robot).rotation.z).toBeGreaterThan(lain.head + 0.2);
    // Its body stays where it lies: it is asleep, though not lying still.
    expect(robot.slumber).toBe('asleep');
    expect(robot.lying()).toBe(false);
    expect(bob.position.y).toBeCloseTo(lain.y, 6);
    expect(bob.rotation.z).toBeCloseTo(lain.roll, 6);
    // No red: its eyes and its antenna stay green.
    const { antenna, eyes } = glowsOf(robot);
    expect(antenna.emissive.g).toBeGreaterThan(antenna.emissive.r);
    expect(eyes.emissive.g).toBeGreaterThan(eyes.emissive.r);
    robot.stir(false);
    run(600);
    expect(eyesOf(robot)).toBe('shut');
    expect(headOf(robot).rotation.z).toBeCloseTo(lain.head, 6);
    expect(robot.lying()).toBe(true);
    // Awake, there is nothing to stir.
    robot.placeAt(0, 0, 0);
    robot.stir(true);
    run(600);
    expect(eyesOf(robot)).toBe('open');
  });

  test('wakes: its eyes open, it gets up, stretches both arms up once while its eyes beam, and stands idle', () => {
    const { robot, step, run } = made();
    const [left, right] = armsOf(robot);
    step(16);
    const standing = headHeight(robot);
    const hanging = { left: left.rotation.z, right: right.rotation.z };
    expect(WAKE_MS).toBeGreaterThanOrEqual(1300);
    expect(WAKE_MS).toBeLessThanOrEqual(2000);
    robot.lieDown(true);
    step(16);
    const stood = vi.fn();
    robot.getUp(stood);
    expect(robot.slumber).toBe('waking');
    // Its eyes open first, while it still lies.
    run(300);
    expect(eyesOf(robot)).toBe('open');
    expect(headHeight(robot)).toBeLessThan(standing * 0.8);
    // It gets up.
    run(500);
    expect(headHeight(robot)).toBeCloseTo(standing, 2);
    // It stretches: both arms up over its head, and its eyes beam.
    run(280);
    expect(left.rotation.z).toBeLessThan(hanging.left - 2);
    expect(right.rotation.z).toBeGreaterThan(hanging.right + 2);
    expect(eyesOf(robot)).toBe('happy');
    expect(headHeight(robot)).toBeGreaterThan(standing);
    expect(stood).not.toHaveBeenCalled();
    expect(robot.slumber).toBe('waking');
    // Once, and it stands: awake, its arms down, its antenna's light back.
    run(WAKE_MS - 1080 + 16);
    expect(stood).toHaveBeenCalledTimes(1);
    expect(robot.slumber).toBe('awake');
    expect(left.rotation.z).toBeCloseTo(hanging.left, 6);
    expect(right.rotation.z).toBeCloseTo(hanging.right, 6);
    expect(headHeight(robot)).toBeCloseTo(standing, 6);
    expect(glowsOf(robot).antenna.emissiveIntensity).toBe(7);
    expect(glowsOf(robot).eyes.emissiveIntensity).toBe(8);
    // Its eyes beam for as long as when it is given a brain, and then show its mood: idle.
    expect(eyesOf(robot)).toBe('happy');
    run(BRAIN_IN_MS);
    expect(eyesOf(robot)).toBe('open');
    expect(robot.mood).toBe('idle');
    run(10_000);
    expect(stood).toHaveBeenCalledTimes(1);
  });

  test('it does not blink in its sleep, and blinks again once it is up', () => {
    const { robot, step, run, tweens } = made();
    step(16);
    // Awake and idle, a blink is booked.
    expect(tweens.nextStart()).not.toBeNull();
    robot.lieDown(true);
    step(16);
    expect(tweens.nextStart()).toBeNull();
    for (let t = 0; t < 12_000; t += 100) {
      run(100);
      expect(eyesOf(robot)).toBe('shut');
    }
    robot.getUp(() => {}, true);
    step(16);
    expect(tweens.nextStart()).not.toBeNull();
  });

  test('at once, as a snapshot has it: asleep, and awake with no stretch and no beam', () => {
    const { robot, step, tweens, clock } = made();
    step(16);
    const standing = headHeight(robot);
    robot.setMood('stopped');
    robot.pose = 'reach';
    robot.lieDown(true);
    // Down, shut-eyed and still, with nothing left of what it was at.
    expect(robot.lying()).toBe(true);
    expect(eyesOf(robot)).toBe('shut');
    expect(headHeight(robot)).toBeLessThan(standing * 0.6);
    expect(robot.mood).toBe('idle');
    expect(robot.pose).toBeNull();
    expect(tweens.update(clock.now)).toBe(false);
    const stood = vi.fn();
    robot.getUp(stood, true);
    expect(stood).toHaveBeenCalledTimes(1);
    expect(robot.slumber).toBe('awake');
    expect(headHeight(robot)).toBeCloseTo(standing, 6);
    expect(eyesOf(robot)).toBe('open');
    expect(tweens.update(clock.now)).toBe(false);
    // Awake already, it stands as it is, and says so.
    robot.getUp(stood);
    expect(stood).toHaveBeenCalledTimes(2);
    expect(robot.slumber).toBe('awake');
    // And a snapshot that stands it somewhere wakes it.
    robot.lieDown(true);
    robot.placeAt(1, 2, 0);
    expect(robot.slumber).toBe('awake');
    expect(eyesOf(robot)).toBe('open');
    expect(headHeight(robot)).toBeGreaterThan(standing);
  });

  test('with calm motion it is asleep or awake at once: nothing eases, rises or tips', () => {
    const { robot, step, run, tweens, clock } = made(true);
    const bob = robot.root.children[0];
    step(16);
    const standing = headHeight(robot);
    robot.lieDown();
    expect(robot.lying()).toBe(true);
    expect(eyesOf(robot)).toBe('shut');
    const lain = { height: headHeight(robot), y: bob.position.y, roll: bob.rotation.z };
    expect(lain.height).toBeLessThan(standing * 0.6);
    // Nothing runs, and nothing is on its way: frame after frame it lies as it lay.
    expect(tweens.update(clock.now)).toBe(false);
    expect(tweens.nextStart()).toBeNull();
    for (let t = 0; t < 3000; t += 100) {
      clock.now += 100;
      expect(tweens.update(clock.now)).toBe(false);
      expect(robot.update(clock.now, 100)).toBe(false);
      expect(bob.position.y).toBe(lain.y);
      expect(bob.rotation.z).toBe(lain.roll);
    }
    // Stirred, its eye is half open at once, and its head stays down.
    robot.stir(true);
    expect(tweens.update(clock.now)).toBe(false);
    expect(robot.update(clock.now, 16)).toBe(false);
    expect(eyesOf(robot)).toBe('peek');
    expect(headOf(robot).rotation.z).toBe(0);
    expect(headHeight(robot)).toBe(lain.height);
    robot.stir(false);
    expect(robot.update(clock.now, 16)).toBe(false);
    expect(eyesOf(robot)).toBe('shut');
    // It wakes at once, standing, and only its eyes beam.
    const [left] = armsOf(robot);
    const stood = vi.fn();
    robot.getUp(stood);
    expect(stood).toHaveBeenCalledTimes(1);
    expect(robot.slumber).toBe('awake');
    expect(headHeight(robot)).toBeCloseTo(standing, 6);
    expect(bob.position.y).toBe(0);
    expect(bob.rotation.z).toBe(0);
    const hanging = left.rotation.z;
    expect(eyesOf(robot)).toBe('happy');
    for (let t = 0; t < BRAIN_IN_MS - 100; t += 100) {
      clock.now += 100;
      expect(tweens.update(clock.now)).toBe(false);
      expect(robot.update(clock.now, 100)).toBe(false);
      expect(bob.position.y).toBe(0);
      expect(left.rotation.z).toBe(hanging);
    }
    run(200);
    expect(eyesOf(robot)).toBe('open');
  });

  test('the point over its head comes down with it, to just over its head where it lies', () => {
    const { robot, step } = made();
    step(16);
    const up = robot.headTop(new Vector3());
    robot.lieDown(true);
    const down = robot.headTop(new Vector3());
    const head = headOf(robot).localToWorld(new Vector3(0, 0.34, 0));
    // Over the middle of its head, which lies on its side: no higher than its head is wide.
    expect(down.x).toBeCloseTo(head.x, 6);
    expect(down.z).toBeCloseTo(head.z, 6);
    expect(down.y).toBeGreaterThan(head.y + 0.3);
    expect(down.y).toBeLessThan(head.y + 0.6);
    expect(down.y).toBeLessThan(up.y - 0.4);
    robot.getUp(() => {}, true);
    expect(robot.headTop(new Vector3()).y).toBeCloseTo(up.y, 6);
  });
});
