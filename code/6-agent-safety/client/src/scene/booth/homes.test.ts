import type { Material, Mesh, MeshStandardMaterial } from 'three';
import { describe, expect, test } from 'vitest';
import {
  BUILT,
  dust,
  EMPTY,
  fakeCanvas,
  FULL,
  glowOf,
  placeOf,
  room,
  sparks,
} from '../../test/boothRoom';
import type { BoothRoomState } from '../commands';
import { CLOUD_AT, FLOOR, SPARK_AT, SWITCHYARD_AT } from './layout';

fakeCanvas();

describe('where the models run', () => {
  test('a model that thinks lights its home until it stops', () => {
    const { part, find, frame, run } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    const [spark, cloud] = [find('spark'), find('cloud')];
    const dark = { spark: glowOf(spark), cloud: glowOf(cloud) };

    part.apply({ kind: 'think', lane: 'spark', on: true });
    run(100);
    expect(glowOf(spark)).toBeGreaterThan(dark.spark + 3);
    expect(glowOf(cloud)).toBeCloseTo(dark.cloud);
    // It shimmers while it thinks: frames are drawn.
    expect(frame(16)).toBe(true);
    part.apply({ kind: 'think', lane: 'spark', on: false });
    run(2500);
    expect(glowOf(spark)).toBeCloseTo(dark.spark);
    expect(frame(16)).toBe(false);

    part.apply({ kind: 'think', lane: 'cloud', on: true });
    run(100);
    expect(glowOf(cloud)).toBeGreaterThan(dark.cloud + 5);
    expect(glowOf(spark)).toBeCloseTo(dark.spark);
    part.apply({ kind: 'think', lane: 'cloud', on: false });
    run(3000);
    expect(glowOf(cloud)).toBeCloseTo(dark.cloud);
  });

  test('settle() ends a glow that fades, and keeps one that is on', () => {
    const { part, find, run, settle } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    const spark = find('spark');
    const dark = glowOf(spark);
    part.apply({ kind: 'think', lane: 'spark', on: true });
    run(100);
    settle();
    expect(glowOf(spark)).toBeGreaterThan(dark + 3);
    part.apply({ kind: 'think', lane: 'spark', on: false });
    run(100);
    settle();
    expect(glowOf(spark)).toBeCloseTo(dark);
  });

  test('with calm motion a thinking model’s home glows steadily', () => {
    const { part, find, frame } = room(true);
    part.apply({ kind: 'boothSync', state: FULL });
    const dark = glowOf(find('spark'));
    part.apply({ kind: 'think', lane: 'spark', on: true });
    frame(16);
    expect(glowOf(find('spark'))).toBeGreaterThan(dark + 3);
    expect(frame(16)).toBe(false);
  });

  test('Switchyard’s arm points at the model it picked', () => {
    const { part, find, run, settle, frame } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    const arm = find('switchyard-arm');
    // At rest it points down, at the Spark.
    expect(arm.rotation.z).toBeCloseTo(-0.6);
    part.apply({ kind: 'pick', lane: 'cloud' });
    // It swings up on its spring, past its mark and back.
    run(120);
    expect(arm.rotation.z).toBeGreaterThan(-0.6);
    expect(frame(16)).toBe(true);
    run(3000);
    expect(arm.rotation.z).toBeCloseTo(0.6, 2);
    expect(frame(16)).toBe(false);
    part.apply({ kind: 'pick', lane: 'spark' });
    settle();
    expect(arm.rotation.z).toBeCloseTo(-0.6);
    // A snapshot of the same agent leaves its pick; one of another puts it back at rest.
    part.apply({ kind: 'pick', lane: 'cloud' });
    settle();
    part.apply({ kind: 'boothSync', state: FULL });
    expect(arm.rotation.z).toBeCloseTo(0.6);
    part.apply({ kind: 'boothSync', state: { ...FULL, built: false } });
    expect(arm.rotation.z).toBeCloseTo(-0.6);
    // And so does one in which Switchyard went and came back.
    part.apply({ kind: 'pick', lane: 'cloud' });
    settle();
    part.apply({ kind: 'boothSync', state: { ...FULL, built: false, switchyard: false } });
    part.apply({ kind: 'boothSync', state: { ...FULL, built: false } });
    expect(arm.rotation.z).toBeCloseTo(-0.6);
  });

  test('the model picked glows, and Switchyard’s way to it glows the brighter, gently', () => {
    const { part, find, run } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    const [yard, cloud, spark] = [find('switchyard'), find('cloud'), find('spark')];
    const rest = { yard: glowOf(yard), cloud: glowOf(cloud), spark: glowOf(spark) };
    part.apply({ kind: 'pick', lane: 'cloud' });
    run(50);
    // The way to the cloud is the brighter of the two now, and it and the lamp swell a little
    // with the pick: all told less than the old flash put on one light.
    expect(glowOf(yard)).toBeGreaterThan(rest.yard + 3);
    expect(glowOf(yard)).toBeLessThan(rest.yard + 4.5);
    expect(glowOf(cloud)).toBeGreaterThan(rest.cloud + 5);
    expect(glowOf(spark)).toBeCloseTo(rest.spark);
    // The swell dies down; the way to the model it picked stays the brighter, and the cloud
    // keeps a little of its glow.
    run(4000);
    expect(glowOf(yard)).toBeCloseTo(rest.yard + 2.4);
    expect(glowOf(cloud)).toBeGreaterThan(rest.cloud + 2);
    expect(glowOf(cloud)).toBeLessThan(rest.cloud + 4);
  });

  test('Switchyard’s lights hold steady while a model thinks: nothing blinks', () => {
    const { part, find, frame, run } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    const yard = find('switchyard');
    part.apply({ kind: 'pick', lane: 'cloud' });
    // Once the pick's swell has died down, the model thinks on for seconds, as a real one does.
    run(3000);
    const steady = glowOf(yard);
    part.apply({ kind: 'think', lane: 'cloud', on: true });
    for (let t = 0; t < 4000; t += 16) {
      frame(16);
      expect(glowOf(yard)).toBeCloseTo(steady);
    }
    part.apply({ kind: 'think', lane: 'cloud', on: false });
    run(3000);
    expect(glowOf(yard)).toBeCloseTo(steady);
    // And one that starts to think with nothing picked moves none of Switchyard's lights.
    part.apply({ kind: 'boothSync', state: { ...FULL, built: false } });
    const rest = glowOf(yard);
    part.apply({ kind: 'think', lane: 'spark', on: true });
    for (let t = 0; t < 1000; t += 16) {
      frame(16);
      expect(glowOf(yard)).toBeCloseTo(rest);
    }
  });

  test('none of Switchyard’s lights is bright enough to bloom, at rest or on a pick', () => {
    // The scene's bloom takes up what is brighter than 2.5 (engine/renderer.ts), which a light
    // of this green reaches at an intensity of about 7: under 5, none flares over the room.
    const { part, find, frame } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    const yard = find('switchyard');
    const brightest = () => {
      let most = 0;
      yard.traverse((o) => {
        for (const m of ([] as Material[]).concat((o as Mesh).material ?? [])) {
          most = Math.max(most, (m as MeshStandardMaterial).emissiveIntensity ?? 0);
        }
      });
      return most;
    };
    expect(brightest()).toBeGreaterThan(1);
    expect(brightest()).toBeLessThan(5);
    for (const lane of ['cloud', 'spark', 'spark'] as const) {
      part.apply({ kind: 'pick', lane });
      part.apply({ kind: 'think', lane, on: true });
      for (let t = 0; t < 1500; t += 16) {
        frame(16);
        expect(brightest()).toBeLessThan(5);
      }
      part.apply({ kind: 'think', lane, on: false });
    }
  });

  test('with calm motion Switchyard’s arm is where it points at once', () => {
    const { part, find, frame } = room(true);
    part.apply({ kind: 'boothSync', state: FULL });
    part.apply({ kind: 'pick', lane: 'cloud' });
    expect(find('switchyard-arm').rotation.z).toBeCloseTo(0.6);
    // The picked home's glow dies down to what it keeps, and then nothing moves.
    for (let t = 0; t < 2000; t += 16) frame(16);
    expect(frame(16)).toBe(false);
    expect(find('switchyard-arm').rotation.z).toBeCloseTo(0.6);
  });

  test('with no Switchyard in the room a pick moves nothing', () => {
    const { part, find, frame } = room();
    part.apply({ kind: 'boothSync', state: { ...FULL, switchyard: false } });
    const cloud = glowOf(find('cloud'));
    part.apply({ kind: 'pick', lane: 'cloud' });
    expect(frame(16)).toBe(false);
    expect(glowOf(find('cloud'))).toBeCloseTo(cloud);
  });

  test('Switchyard points at the only home there is', () => {
    const { part, find } = room();
    part.apply({
      kind: 'boothSync',
      state: { ...FULL, homes: { spark: false, cloud: true } },
    });
    expect(find('switchyard-arm').rotation.z).toBeCloseTo(0.6);
  });
});

describe('a model that thinks for too long', () => {
  test('stops glowing after 30 s, as if it had stopped', () => {
    const { part, find, frame, run } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    const spark = find('spark');
    const dark = glowOf(spark);
    part.apply({ kind: 'think', lane: 'spark', on: true });
    run(29_900);
    expect(glowOf(spark)).toBeGreaterThan(dark + 3);
    expect(frame(16)).toBe(true);
    // Past 30 s its glow dies down, as it does when the model stops.
    run(3000);
    expect(glowOf(spark)).toBeCloseTo(dark);
  });

  test('a new thought starts its 30 s again', () => {
    const { part, find, run } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    const spark = find('spark');
    const dark = glowOf(spark);
    part.apply({ kind: 'think', lane: 'spark', on: true });
    run(20_000);
    part.apply({ kind: 'think', lane: 'spark', on: true });
    run(20_000);
    expect(glowOf(spark)).toBeGreaterThan(dark + 3);
    run(13_000);
    expect(glowOf(spark)).toBeCloseTo(dark);
  });

  // With calm motion nothing else is booked: the robot does not blink.
  test('a steady glow ends on time though no frame is drawn meanwhile', () => {
    const { part, find, frame, run, tweens } = room(true);
    part.apply({ kind: 'boothSync', state: { ...FULL, switchyard: false } });
    const cloud = find('cloud');
    const dark = glowOf(cloud);
    part.apply({ kind: 'think', lane: 'cloud', on: true });
    // It glows steadily: no frames, but the loop is woken when the 30 s are up.
    expect(frame(16)).toBe(false);
    expect(tweens.nextStart()).toBeCloseTo(performance.now() - 16 + 30_000);
    frame(29_984);
    expect(glowOf(cloud)).toBeLessThan(dark + 7);
    expect(frame(16)).toBe(true);
    run(3000);
    expect(glowOf(cloud)).toBeCloseTo(dark);
    expect(frame(16)).toBe(false);
    // A thought that stopped in time leaves nothing booked.
    part.apply({ kind: 'think', lane: 'cloud', on: true });
    part.apply({ kind: 'think', lane: 'cloud', on: false });
    run(3000);
    expect(tweens.nextStart()).toBeNull();
  });
});

describe('a home that comes in, in sight', () => {
  const NO_HOMES: BoothRoomState = { ...EMPTY, built: false };

  test('the Spark drops in from 1.7, lands in a puff of dust, and glows a moment', () => {
    const { part, find, frame, run, scene } = room();
    part.apply({ kind: 'boothSync', state: NO_HOMES });
    const [spark, body] = [find('spark'), find('spark-body')];
    part.apply({ kind: 'appear', object: 'spark' });
    expect(spark.visible).toBe(true);
    // The robot shows with its first brain's home.
    expect(find('robot').visible).toBe(true);
    frame(16);
    expect(placeOf(body).y).toBeGreaterThan(1.6);
    expect(placeOf(body).y).toBeLessThan(1.7);
    const dark = glowOf(spark);
    run(520);
    expect(placeOf(body).y).toBeLessThan(0.1);
    expect(dust(scene)).toBe(12);
    expect(sparks(scene).length).toBeGreaterThanOrEqual(8);
    expect(glowOf(spark)).toBeGreaterThan(dark + 7);
    // It settles, its glow dies down, and the room is at rest.
    run(3000);
    expect(body.position.y).toBe(0);
    expect(body.scale.toArray()).toEqual([1, 1, 1]);
    expect(glowOf(spark)).toBeCloseTo(dark);
    expect(placeOf(spark).x).toBeCloseTo(SPARK_AT.x);
    expect(frame(16)).toBe(false);
  });

  test('the cloud floats down 1.1 in a second, growing, with a sparkle', () => {
    const { part, find, frame, run, scene } = room();
    part.apply({ kind: 'boothSync', state: NO_HOMES });
    const [cloud, body] = [find('cloud'), find('cloud-body')];
    const before = sparks(scene).length;
    part.apply({ kind: 'appear', object: 'cloud' });
    expect(cloud.visible).toBe(true);
    expect(find('robot').visible).toBe(true);
    frame(1);
    expect(placeOf(body).y).toBeCloseTo(CLOUD_AT.y + 1.1, 1);
    expect(body.scale.x).toBeCloseTo(0.6, 1);
    // Half-way through its second it is most of the way down: it eases out.
    run(499);
    expect(placeOf(body).y).toBeLessThan(CLOUD_AT.y + 0.2);
    expect(placeOf(body).y).toBeGreaterThan(CLOUD_AT.y);
    const dark = glowOf(cloud);
    run(510);
    expect(placeOf(body).y).toBeCloseTo(CLOUD_AT.y);
    expect(body.scale.toArray()).toEqual([1, 1, 1]);
    expect(sparks(scene).length - before).toBe(12);
    expect(glowOf(cloud)).toBeGreaterThan(dark + 4);
    // Its glow dies down, and the room is at rest, before the robot's first blink.
    run(2400);
    expect(glowOf(cloud)).toBeCloseTo(dark);
    expect(frame(16)).toBe(false);
  });

  test('Switchyard drops in from 1.5, lands in a puff, and its lamp swells a little', () => {
    const { part, find, frame, run, scene } = room();
    part.apply({ kind: 'boothSync', state: { ...BUILT, homes: { spark: true, cloud: true } } });
    const [yard, body] = [find('switchyard'), find('switchyard-body')];
    part.apply({ kind: 'appear', object: 'switchyard' });
    expect(yard.visible).toBe(true);
    frame(16);
    expect(placeOf(body).y).toBeGreaterThan(FLOOR + 1.4);
    expect(placeOf(body).y).toBeLessThan(FLOOR + 1.5);
    run(520);
    expect(dust(scene)).toBe(12);
    const lit = glowOf(yard);
    run(3000);
    // Its swell has died down, a little as it was; it stands at rest, and it points at the Spark.
    expect(glowOf(yard)).toBeLessThan(lit - 0.3);
    expect(glowOf(yard)).toBeGreaterThan(lit - 1);
    expect(body.position.y).toBe(0);
    expect(body.scale.toArray()).toEqual([1, 1, 1]);
    expect(placeOf(yard).x).toBeCloseTo(SWITCHYARD_AT.x);
    expect(find('switchyard-arm').rotation.z).toBeCloseTo(-0.6);
    expect(frame(16)).toBe(false);
  });

  test('with calm motion each simply stands', () => {
    const { part, find, frame, scene } = room(true);
    part.apply({ kind: 'boothSync', state: NO_HOMES });
    for (const object of ['spark', 'cloud', 'switchyard'] as const) {
      part.apply({ kind: 'appear', object });
      expect(find(object).visible, object).toBe(true);
      expect(find(`${object}-body`).position.y, object).toBe(0);
      expect(find(`${object}-body`).scale.toArray(), object).toEqual([1, 1, 1]);
    }
    expect(dust(scene)).toBe(0);
    expect(frame(16)).toBe(false);
  });

  test('settle() mid-arrival leaves it standing at rest', () => {
    const { part, find, run, settle, frame } = room();
    part.apply({ kind: 'boothSync', state: NO_HOMES });
    const dark = glowOf(find('spark'));
    for (const object of ['spark', 'cloud', 'switchyard'] as const) {
      part.apply({ kind: 'appear', object });
      run(200);
      settle();
      expect(find(object).visible, object).toBe(true);
      expect(find(`${object}-body`).position.y, object).toBe(0);
      expect(find(`${object}-body`).scale.toArray(), object).toEqual([1, 1, 1]);
    }
    expect(glowOf(find('spark'))).toBe(dark);
    expect(frame(16)).toBe(false);
  });

  test('a snapshot mid-arrival leaves it standing at rest', () => {
    const { part, find, run, frame } = room();
    part.apply({ kind: 'boothSync', state: NO_HOMES });
    for (const object of ['spark', 'cloud', 'switchyard'] as const) {
      part.apply({ kind: 'appear', object });
    }
    run(200);
    part.apply({
      kind: 'boothSync',
      state: { ...NO_HOMES, homes: { spark: true, cloud: true }, switchyard: true },
    });
    for (const object of ['spark', 'cloud', 'switchyard'] as const) {
      expect(find(object).visible, object).toBe(true);
      expect(find(`${object}-body`).position.y, object).toBe(0);
      expect(find(`${object}-body`).scale.toArray(), object).toEqual([1, 1, 1]);
    }
    expect(frame(16)).toBe(false);
  });

  test('one that already stands does nothing', () => {
    const { part, find, frame, settle, scene } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    settle();
    for (const object of ['spark', 'cloud', 'switchyard'] as const) {
      part.apply({ kind: 'appear', object });
      expect(find(`${object}-body`).position.y, object).toBe(0);
    }
    expect(dust(scene)).toBe(0);
    expect(frame(16)).toBe(false);
  });

  test('Switchyard follows the homes that come in, and keeps its pick', () => {
    const { part, find, settle } = room();
    part.apply({
      kind: 'boothSync',
      state: { ...FULL, homes: { spark: false, cloud: true } },
    });
    const [yard, arm] = [find('switchyard'), find('switchyard-arm')];
    part.apply({ kind: 'pick', lane: 'cloud' });
    settle();
    expect(arm.rotation.z).toBeCloseTo(0.6);
    const before = glowOf(yard);
    part.apply({ kind: 'appear', object: 'spark' });
    settle();
    // The way to the Spark is lit now, and the arm still points at the cloud it picked.
    expect(glowOf(yard)).toBeCloseTo(before + 1.2);
    expect(arm.rotation.z).toBeCloseTo(0.6);
  });

  test('with nothing picked, Switchyard turns to the Spark as it comes in', () => {
    const { part, find, settle } = room();
    part.apply({
      kind: 'boothSync',
      state: { ...FULL, homes: { spark: false, cloud: true } },
    });
    expect(find('switchyard-arm').rotation.z).toBeCloseTo(0.6);
    part.apply({ kind: 'appear', object: 'spark' });
    settle();
    expect(find('switchyard-arm').rotation.z).toBeCloseTo(-0.6);
  });

  test('a snapshot whose homes say otherwise still wins', () => {
    const { part, find, settle } = room();
    part.apply({ kind: 'boothSync', state: NO_HOMES });
    part.apply({ kind: 'appear', object: 'spark' });
    part.apply({ kind: 'appear', object: 'switchyard' });
    settle();
    part.apply({ kind: 'boothSync', state: NO_HOMES });
    for (const name of ['spark', 'switchyard', 'robot']) {
      expect(find(name).visible, name).toBe(false);
    }
  });
});
