import { Group, type Mesh, type MeshStandardMaterial, type Object3D, Vector3 } from 'three';
import { describe, expect, test, vi } from 'vitest';
import {
  dust,
  fakeCanvas,
  FULL,
  near,
  placeOf,
  room,
  type TestRoom,
  TOOLS,
} from '../../test/boothRoom';
import type { ToolId } from '../commands';
import { Tweens } from '../engine/tween';
import { Particles } from '../room/particles';
import { CAP_WAIT, FLOOR, GY, OUTSIDE, ROBOT_HOME } from './layout';
import { createRequests, HOLD_MS, REACH_MS } from './requests';
import { originOf } from './slots';

fakeCanvas();

describe('the requests on their way', () => {
  const capsules = (find: (name: string) => Object3D) =>
    find('capsules').children.filter((capsule) => capsule.visible);

  test('fly from the robot to the door, wait there, and leave through it', () => {
    const { part, find, frame } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    expect(capsules(find)).toEqual([]);
    part.apply({ kind: 'capsule', via: 'tube', tone: 'ok', outcome: 'leaves' });
    const [capsule] = capsules(find);
    // It sets off from over the robot's head.
    frame(1);
    const overHead = new Vector3(ROBOT_HOME.x, FLOOR + 1.6, ROBOT_HOME.z);
    expect(placeOf(capsule).distanceTo(overHead)).toBeLessThan(0.5);
    // To the door's middle, where it waits to be checked.
    frame(1700);
    near(placeOf(capsule), CAP_WAIT.x, CAP_WAIT.y, CAP_WAIT.z);
    frame(300);
    near(placeOf(capsule), CAP_WAIT.x, CAP_WAIT.y, CAP_WAIT.z);
    // Out through the door.
    frame(360);
    near(placeOf(capsule), OUTSIDE.x, OUTSIDE.y, OUTSIDE.z);
    // And away.
    frame(900);
    expect(capsules(find)).toEqual([]);
  });

  test('are reported while they fly, in the order the room holds them', () => {
    const { part, find, frame, anchors } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    expect(anchors().capsules).toEqual([]);
    part.apply({ kind: 'capsule', via: 'tube', tone: 'ok', outcome: 'leaves' });
    frame(1700);
    part.apply({ kind: 'capsule', via: 'fiber', tone: 'key', outcome: 'leaves' });
    frame(300);
    const reported = anchors().capsules;
    expect(reported).toHaveLength(2);
    const flying = capsules(find).map((capsule) => capsule.getWorldPosition(new Vector3()));
    expect(reported.map(({ x, y }) => [x, y])).toEqual(flying.map(({ x, y }) => [x, y]));
    expect(reported[0].x).toBeCloseTo(CAP_WAIT.x);
    expect(reported[0].y).toBeCloseTo(CAP_WAIT.y + GY);
  });

  test('the room says where a request waits at the door, whether or not one is there', () => {
    const { part, settle, anchors } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    // With none out: the place is the door's, not a request's.
    const empty = anchors().doorWait!;
    expect(empty.x).toBeCloseTo(CAP_WAIT.x);
    expect(empty.y).toBeCloseTo(CAP_WAIT.y + GY);
    // One stopped stands at that very place.
    part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'stopped' });
    settle();
    const [held] = anchors().capsules;
    expect(anchors().doorWait!.x).toBeCloseTo(held.x);
    expect(anchors().doorWait!.y).toBeCloseTo(held.y);
  });

  test('one that is stopped holds at the door, and goes back to the robot', () => {
    const { part, find, settle, frame, anchors } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'stopped' });
    settle();
    const [held] = capsules(find);
    near(placeOf(held), CAP_WAIT.x, CAP_WAIT.y, CAP_WAIT.z);
    expect(anchors().capsules).toHaveLength(1);

    part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'returns' });
    frame(260);
    frame(1450);
    // Back where it set off from, it is gone.
    expect(capsules(find)).toEqual([]);
    expect(anchors().capsules).toEqual([]);
  });

  test('a snapshot of the same agent leaves them be, and one of another takes them away', () => {
    const { part, find } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'stopped' });
    part.apply({ kind: 'boothSync', state: { ...FULL, tools: [] } });
    expect(capsules(find)).toHaveLength(1);
    part.apply({ kind: 'boothSync', state: { ...FULL, built: false } });
    expect(capsules(find)).toEqual([]);
  });
});

describe('which request is which', () => {
  const capsules = (find: (name: string) => Object3D) =>
    find('capsules').children.filter((capsule) => capsule.visible);

  test('each is reported with the id its command gave it, and one with none wears none', () => {
    const { part, frame, anchors } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    part.apply({ kind: 'capsule', via: 'tube', tone: 'ok', outcome: 'leaves', id: 'line-7' });
    frame(100);
    part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'stopped' });
    frame(100);
    const reported = anchors().capsules;
    expect(reported.map((each) => each.id)).toEqual(['line-7', undefined]);
    expect('id' in reported[1]).toBe(false);
  });

  test('a capsule that hides drops its id, and the next request does not wear it', () => {
    const { part, frame, anchors } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    part.apply({ kind: 'capsule', via: 'tube', tone: 'ok', outcome: 'leaves', id: 'line-7' });
    for (const ms of [1700, 300, 360, 900]) frame(ms);
    expect(anchors().capsules).toEqual([]);
    // The same capsule goes again, for a request with no id.
    part.apply({ kind: 'capsule', via: 'tube', tone: 'ok', outcome: 'leaves' });
    frame(100);
    expect(anchors().capsules.map((each) => each.id)).toEqual([undefined]);
  });

  test('the fourth out takes the oldest one’s capsule, and its id goes with it', () => {
    const { part, frame, anchors } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    for (const id of ['a', 'b', 'c', 'd']) {
      part.apply({ kind: 'capsule', via: 'tube', tone: 'ok', outcome: 'leaves', id });
      frame(100);
    }
    expect(
      anchors()
        .capsules.map((each) => each.id)
        .sort(),
    ).toEqual(['b', 'c', 'd']);
  });

  test('returns brings back the capsule with that id, not whichever is held', () => {
    const { part, find, frame, anchors } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'stopped', id: 'first' });
    frame(1000);
    part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'stopped', id: 'second' });
    // Both stand at the door, the first at its middle and the second beside it, under it;
    // the second to get there is the one held.
    frame(1000);
    frame(2000);
    const [first, second] = capsules(find);
    near(placeOf(first), CAP_WAIT.x, CAP_WAIT.y, CAP_WAIT.z);
    near(placeOf(second), CAP_WAIT.x, CAP_WAIT.y - 0.34, CAP_WAIT.z);

    part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'returns', id: 'first' });
    frame(260);
    frame(700);
    // The first is on its way back; the second holds at the door, where it stood.
    const door = new Vector3(CAP_WAIT.x, CAP_WAIT.y, CAP_WAIT.z);
    expect(placeOf(first).distanceTo(door)).toBeGreaterThan(0.5);
    near(placeOf(second), CAP_WAIT.x, CAP_WAIT.y - 0.34, CAP_WAIT.z);
    frame(800);
    expect(anchors().capsules.map((each) => each.id)).toEqual(['second']);
  });

  test('a return for an id no capsule wears returns nothing, and leaves the held one be', () => {
    const { part, find, frame, settle, anchors } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'stopped', id: 'held' });
    settle();
    const [held] = capsules(find);
    part.apply({ kind: 'capsule', via: 'tube', tone: 'ok', outcome: 'returns', id: 'reply' });
    // Nothing flies, and the request held at the door is still there, and still reported.
    expect(frame(16)).toBe(false);
    frame(500);
    expect(capsules(find)).toEqual([held]);
    near(placeOf(held), CAP_WAIT.x, CAP_WAIT.y, CAP_WAIT.z);
    expect(anchors().capsules.map((each) => each.id)).toEqual(['held']);
    // With no capsule out at all, the same: nothing comes from the door.
    part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'returns', id: 'held' });
    frame(260);
    frame(1450);
    part.apply({ kind: 'capsule', via: 'tube', tone: 'ok', outcome: 'returns', id: 'reply' });
    expect(capsules(find)).toEqual([]);
    // A return with no id at all is the held one's, as before: with none held, one from the door.
    part.apply({ kind: 'capsule', via: 'tube', tone: 'ok', outcome: 'returns' });
    near(placeOf(capsules(find)[0]), CAP_WAIT.x, CAP_WAIT.y, CAP_WAIT.z);
  });

  test('one id is one capsule’s: a newer request for it takes it from the older', () => {
    const { part, find, frame, anchors } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    part.apply({ kind: 'capsule', via: 'tube', tone: 'ok', outcome: 'leaves', id: 'a' });
    frame(600);
    part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'stopped', id: 'a' });
    frame(100);
    // Two capsules are out, and exactly one wears the id: the one sent last.
    expect(anchors().capsules.map((each) => each.id)).toEqual([undefined, 'a']);
    // The first flies on through the door and away; the second reaches the door and holds.
    for (const ms of [1000, 300, 360, 900]) frame(ms);
    const [held] = capsules(find);
    expect(capsules(find)).toHaveLength(1);
    near(placeOf(held), CAP_WAIT.x, CAP_WAIT.y, CAP_WAIT.z);
    expect(anchors().capsules.map((each) => each.id)).toEqual(['a']);
    // And it is the one a return for the id brings back, once it has held there.
    frame(1400);
    part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'returns', id: 'a' });
    frame(260);
    frame(700);
    expect(placeOf(held).x).toBeLessThan(CAP_WAIT.x - 0.3);
    frame(800);
    expect(capsules(find)).toEqual([]);
  });
});

// A request the door stopped, and the visitor is not to decide, is sent back in the same breath
// (director/boothFeed.ts): the room keeps the return until the request has reached the door and
// held there, as the live page holds it (its lvNetDenied: 1.4 s).
describe('a stopped request holds at the door before it goes back', () => {
  const capsules = (find: (name: string) => Object3D) =>
    find('capsules').children.filter((capsule) => capsule.visible);
  const DOOR = new Vector3(CAP_WAIT.x, CAP_WAIT.y, CAP_WAIT.z);
  // How long after it sets off a stopped request has reached the door and held there.
  const REACH_AND_HOLD = 1700 + 300 + HOLD_MS;
  const stopped = (part: TestRoom['part'], id?: string, tone: 'bad' | 'key' = 'bad') => {
    part.apply({ kind: 'capsule', via: 'tube', tone, outcome: 'stopped', ...(id ? { id } : {}) });
    part.apply({ kind: 'capsule', via: 'tube', tone, outcome: 'returns', ...(id ? { id } : {}) });
  };

  test('stopped then returns in one batch: it reaches the door, holds 1.4 s, then goes back, and none is left', () => {
    const { part, find, frame, anchors } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    stopped(part, 'line-1');
    const [request] = capsules(find);
    expect(capsules(find)).toHaveLength(1);
    // It is on its way out, not turned back: further from where it set off at each step.
    const from = new Vector3(ROBOT_HOME.x, FLOOR + 1.6, ROBOT_HOME.z);
    frame(600);
    const early = placeOf(request).distanceTo(from);
    frame(600);
    expect(placeOf(request).distanceTo(from)).toBeGreaterThan(early);
    // It reaches the door.
    frame(500);
    frame(300);
    near(placeOf(request), CAP_WAIT.x, CAP_WAIT.y, CAP_WAIT.z);
    // And holds there for 1.4 s, still wearing its id for its tag.
    expect(HOLD_MS).toBe(1400);
    frame(HOLD_MS - 10);
    near(placeOf(request), CAP_WAIT.x, CAP_WAIT.y, CAP_WAIT.z);
    expect(anchors().capsules.map((each) => each.id)).toEqual(['line-1']);
    // Then it goes back the way it came.
    frame(10);
    frame(260);
    frame(700);
    expect(placeOf(request).distanceTo(DOOR)).toBeGreaterThan(0.5);
    frame(750);
    expect(capsules(find)).toEqual([]);
    expect(anchors().capsules).toEqual([]);
  });

  test('a return that comes while it holds waits for the rest of its hold', () => {
    const { part, find, frame } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'stopped', id: 'line-1' });
    frame(1700);
    frame(300);
    frame(600);
    part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'returns', id: 'line-1' });
    const [request] = capsules(find);
    frame(790);
    near(placeOf(request), CAP_WAIT.x, CAP_WAIT.y, CAP_WAIT.z);
    frame(10);
    frame(260);
    frame(1450);
    expect(capsules(find)).toEqual([]);
  });

  test('with no id it is the newest request stopped whose return is kept', () => {
    const { part, find, frame } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    stopped(part);
    frame(1000);
    // Still on its way: no second one comes from the door for the return.
    expect(capsules(find)).toHaveLength(1);
    for (const ms of [1000, HOLD_MS, 260, 1450]) frame(ms);
    expect(capsules(find)).toEqual([]);
  });

  test('a request stopped for a key keeps its color on the way back', () => {
    const { part, find, frame } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    stopped(part, 'line-1', 'key');
    const [request] = capsules(find);
    const band = () =>
      (request.children[1] as Mesh<never, MeshStandardMaterial>).material.emissive.getHex();
    for (const ms of [1700, 300]) frame(ms);
    const amber = band();
    for (const ms of [HOLD_MS, 260, 700]) frame(ms);
    expect(placeOf(request).distanceTo(DOOR)).toBeGreaterThan(0.5);
    expect(band()).toBe(amber);
  });

  test('settle plays it out: nothing is left at the door', () => {
    const { part, find, settle, anchors } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    stopped(part, 'line-1');
    settle();
    expect(capsules(find)).toEqual([]);
    expect(anchors().capsules).toEqual([]);
    // One with no return, which waits for the visitor, is still there after a settle.
    part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'stopped', id: 'line-2' });
    settle();
    expect(anchors().capsules.map((each) => each.id)).toEqual(['line-2']);
  });

  test('a snapshot of the same agent lets it go back; one of another takes it, and nothing comes back after', () => {
    const { part, find, frame } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    stopped(part, 'line-1');
    frame(500);
    part.apply({ kind: 'boothSync', state: { ...FULL, tools: [] } });
    for (const ms of [1200, 300, HOLD_MS]) frame(ms);
    expect(capsules(find)).toHaveLength(1);
    for (const ms of [260, 1450]) frame(ms);
    expect(capsules(find)).toEqual([]);

    stopped(part, 'line-2');
    frame(500);
    part.apply({ kind: 'boothSync', state: { ...FULL, built: false } });
    expect(capsules(find)).toEqual([]);
    // The return that was kept went with its request: none comes from the door later.
    for (const ms of [1500, HOLD_MS, 260, 1450]) {
      frame(ms);
      expect(capsules(find)).toEqual([]);
    }
  });

  test('a stopped request on its way keeps its capsule when a fourth request needs one, and still holds and goes back', () => {
    const { part, find, frame, run, anchors } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    const ids = () =>
      anchors()
        .capsules.map((each) => each.id)
        .sort();
    // Four out: the capsule taken for the fourth, which leaves a second later, is the older of
    // the two that leave, not the stopped one's, whose stop the door has yet to play.
    stopped(part, 'a');
    for (const id of ['b', 'c']) {
      part.apply({ kind: 'capsule', via: 'tube', tone: 'ok', outcome: 'leaves', id });
    }
    frame(1000);
    part.apply({ kind: 'capsule', via: 'tube', tone: 'ok', outcome: 'leaves', id: 'd' });
    expect(ids()).toEqual(['a', 'c', 'd']);
    // The stopped one reaches the door, holds there, and turns back as its hold ends; the
    // third is long out and away, the fourth flying off.
    run(REACH_AND_HOLD - 1000 + 16);
    expect(ids()).toEqual(['a', 'd']);
    run(260 + 1450 + 100);
    expect(capsules(find)).toEqual([]);
  });

  test('one that waited at the door, and is let out, goes out through the door at once', () => {
    const { part, find, frame, settle, anchors } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'stopped', id: 'line-1' });
    settle();
    part.apply({ kind: 'capsule', via: 'tube', tone: 'ok', outcome: 'passes', id: 'line-1' });
    // No second one sets off from the robot: the one at the door is the one that goes. It was
    // stopped, and wears the door's stamp no more: it goes out with no tag.
    frame(16);
    expect(capsules(find)).toHaveLength(1);
    expect(placeOf(capsules(find)[0]).distanceTo(DOOR)).toBeLessThan(0.05);
    expect(anchors().capsules.map((each) => each.id)).toEqual([undefined]);
    expect(anchors().capsules.map((each) => each.arrived)).toEqual([true]);
    // It stands there no longer: out through the door as the door opens, and away.
    frame(344);
    near(placeOf(capsules(find)[0]), OUTSIDE.x, OUTSIDE.y, OUTSIDE.z);
    frame(900);
    expect(capsules(find)).toEqual([]);
  });

  test('a yes for a request that does not stand at the door lets nothing fly', () => {
    const { part, find, frame, anchors } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    // The room never drew it, or it went back with no card: no request sets off for the yes.
    part.apply({ kind: 'capsule', via: 'tube', tone: 'ok', outcome: 'passes', id: 'line-9' });
    frame(16);
    expect(capsules(find)).toEqual([]);
    // Nor does one that only flies there yet, for another id, go out for it.
    part.apply({ kind: 'capsule', via: 'tube', tone: 'ok', outcome: 'leaves', id: 'line-2' });
    frame(500);
    part.apply({ kind: 'capsule', via: 'tube', tone: 'ok', outcome: 'passes', id: 'line-9' });
    frame(16);
    expect(anchors().capsules.map((each) => each.id)).toEqual(['line-2']);
  });
});

// What the room says of a request, and when: it has arrived once it has reached the door, which
// is when the door's stamp goes on its tag, the guard's hand goes up and the robot shows it was
// stopped.
describe('a request arrives at the door', () => {
  const capsules = (find: (name: string) => Object3D) =>
    find('capsules').children.filter((capsule) => capsule.visible);
  const stoppedAt = (part: TestRoom['part'], id: string) =>
    part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'stopped', id });
  const arrived = (anchors: TestRoom['anchors']) =>
    Object.fromEntries(anchors().capsules.map((each) => [each.id ?? '', each.arrived]));

  test('REACH_MS after it sets off, by the capsules’ own times: the color of its stop comes then', () => {
    const { part, find, run, anchors } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    stoppedAt(part, 'line-1');
    const [request] = capsules(find);
    const band = () =>
      (request.children[1] as Mesh<never, MeshStandardMaterial>).material.emissive.getHex();
    const flying = band();
    // Main's capsule rides 1700 ms to the door and takes 300 ms more to stop there
    // (room/tube.ts), a frame or two late as frames go.
    expect(REACH_MS).toBe(1700 + 300);
    run(REACH_MS - 32);
    expect(band()).toBe(flying);
    expect(arrived(anchors)).toEqual({ 'line-1': false });
    run(48);
    expect(band()).not.toBe(flying);
    expect(arrived(anchors)).toEqual({ 'line-1': true });
    near(placeOf(request), CAP_WAIT.x, CAP_WAIT.y, CAP_WAIT.z);
  });

  test('one that leaves has arrived as it reaches the door, and one that comes back is there already', () => {
    const { part, run, frame, anchors } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    part.apply({ kind: 'capsule', via: 'tube', tone: 'ok', outcome: 'leaves', id: 'out' });
    run(REACH_MS - 32);
    expect(arrived(anchors)).toEqual({ out: false });
    run(48);
    expect(arrived(anchors)).toEqual({ out: true });
    // A reply comes from the door.
    part.apply({ kind: 'capsule', via: 'tube', tone: 'ok', outcome: 'returns' });
    frame(16);
    expect(anchors().capsules.every((each) => each.arrived === true)).toBe(true);
  });

  test('with calm motion one stopped has arrived as it is sent', () => {
    const { part, anchors } = room(true);
    part.apply({ kind: 'boothSync', state: FULL });
    stoppedAt(part, 'line-1');
    expect(arrived(anchors)).toEqual({ 'line-1': true });
  });

  test('a request stopped in a snapshot’s own breath stands at the door at once: the room at rest', () => {
    const { part, find, frame, anchors } = room();
    // As the director opens a room with a request waiting: the snapshot, the lamp, the request.
    part.apply({ kind: 'boothSync', state: FULL });
    part.apply({ kind: 'lamp', look: 'amber' });
    stoppedAt(part, 'line-1');
    const [request] = capsules(find);
    near(placeOf(request), CAP_WAIT.x, CAP_WAIT.y, CAP_WAIT.z);
    expect(arrived(anchors)).toEqual({ 'line-1': true });
    expect(frame(16)).toBe(false);
    // A room that comes back with it standing there already keeps the one it has.
    part.apply({ kind: 'boothSync', state: FULL });
    part.apply({ kind: 'lamp', look: 'amber' });
    stoppedAt(part, 'line-1');
    expect(capsules(find)).toEqual([request]);
    // It is a request like any other: the visitor's no sends it back the way it came.
    part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'returns', id: 'line-1' });
    for (const ms of [HOLD_MS, 260, 1450]) frame(ms);
    expect(capsules(find)).toEqual([]);
    // Once anything else has come since the snapshot, a request flies as ever; and so does one
    // after a snapshot of a room where none waits, whose lamp is not lit after it.
    part.apply({ kind: 'boothSync', state: FULL });
    part.apply({ kind: 'lamp', look: 'amber' });
    part.apply({ kind: 'denyAtDoor', host: 'x.example', port: 443 });
    stoppedAt(part, 'line-2');
    expect(arrived(anchors)).toEqual({ 'line-2': false });
    part.apply({ kind: 'boothSync', state: { ...FULL, built: false } });
    part.apply({ kind: 'boothSync', state: FULL });
    stoppedAt(part, 'line-3');
    expect(arrived(anchors)).toEqual({ 'line-3': false });
    // Nor does a lamp that is lit amber later, with no snapshot before it, or one set idle.
    part.apply({ kind: 'boothSync', state: { ...FULL, built: false } });
    part.apply({ kind: 'boothSync', state: FULL });
    part.apply({ kind: 'home' });
    part.apply({ kind: 'lamp', look: 'amber' });
    stoppedAt(part, 'line-4');
    expect(arrived(anchors)).toEqual({ 'line-4': false });
    part.apply({ kind: 'boothSync', state: { ...FULL, built: false } });
    part.apply({ kind: 'boothSync', state: FULL });
    part.apply({ kind: 'lamp', look: 'idle' });
    stoppedAt(part, 'line-5');
    expect(arrived(anchors)).toEqual({ 'line-5': false });
  });

  test('two that wait in a room drawn at rest both stand at the door, and each answers to its own decision', () => {
    const { part, run, anchors } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    part.apply({ kind: 'lamp', look: 'amber' });
    stoppedAt(part, 'first');
    stoppedAt(part, 'second');
    expect(anchors().capsules.map((each) => each.id)).toEqual(['first', 'second']);
    expect(arrived(anchors)).toEqual({ first: true, second: true });
    // A request that flies out past them takes neither with it.
    part.apply({ kind: 'capsule', via: 'tube', tone: 'ok', outcome: 'leaves', id: 'third' });
    run(REACH_MS + 360 + 900 + 200);
    expect(
      anchors()
        .capsules.map((each) => each.id)
        .sort(),
    ).toEqual(['first', 'second']);
    expect(arrived(anchors)).toEqual({ first: true, second: true });
    // The visitor lets the second out: the other stands there, waiting still.
    part.apply({ kind: 'capsule', via: 'tube', tone: 'ok', outcome: 'passes', id: 'second' });
    run(360 + 900 + 200);
    expect(anchors().capsules.map((each) => each.id)).toEqual(['first']);
    expect(arrived(anchors)).toEqual({ first: true });
  });

  test("the robot's stopped face comes as its request is stamped at the door, not as it sets off", () => {
    const { part, find, run } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    const robot = find('robot');
    const home = robot.position.clone();
    // As the director sends them: the request, its return, and the robot's face.
    stoppedAt(part, 'line-1');
    part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'returns', id: 'line-1' });
    part.apply({ kind: 'mood', mood: 'stopped' });
    run(REACH_MS - 64);
    expect(robot.position.distanceTo(home)).toBeCloseTo(0, 5);
    // It steps back as the request is stopped.
    run(64 + 800);
    expect(robot.position.distanceTo(home)).toBeGreaterThan(0.1);
  });

  test('a stopped face that is no request’s comes at once', () => {
    const { part, find, run } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    const robot = find('robot');
    const home = robot.position.clone();
    // A request, then something else, then the face: the records kept out of reach, say.
    stoppedAt(part, 'line-1');
    part.apply({ kind: 'safe' });
    part.apply({ kind: 'mood', mood: 'stopped' });
    run(800);
    expect(robot.position.distanceTo(home)).toBeGreaterThan(0.1);
  });
});

// Two requests may wait for the visitor at once, each with its own card: main's capsules hold
// one at the door and let it go as they take the next, so the room stands it there again.
describe('two requests wait at the door', () => {
  const capsules = (find: (name: string) => Object3D) =>
    find('capsules').children.filter((capsule) => capsule.visible);
  const DOOR = new Vector3(CAP_WAIT.x, CAP_WAIT.y, CAP_WAIT.z);
  const send = (
    part: TestRoom['part'],
    outcome: 'leaves' | 'stopped' | 'returns' | 'passes',
    id: string,
    tone: 'ok' | 'bad' = 'bad',
  ) => part.apply({ kind: 'capsule', via: 'tube', tone, outcome, id });
  // The ids of the requests that stand at the door: at its middle, or at one of the places
  // beside it, under it and over it.
  const waiting = (room: TestRoom) =>
    room
      .anchors()
      .capsules.filter(
        ({ x, y }) => Math.abs(x - CAP_WAIT.x) < 0.05 && Math.abs(y - CAP_WAIT.y - GY) < 0.4,
      )
      .map((each) => each.id)
      .sort();

  function two() {
    const made = room();
    made.part.apply({ kind: 'boothSync', state: FULL });
    send(made.part, 'stopped', 'a');
    made.run(REACH_MS + HOLD_MS + 200);
    // The second sets off: the first is still there, with its id, all the way.
    send(made.part, 'stopped', 'b');
    made.run(600);
    expect(waiting(made)).toEqual(['a']);
    made.run(REACH_MS + HOLD_MS);
    expect(waiting(made)).toEqual(['a', 'b']);
    return made;
  }

  test('the first stays at the door as the second comes', () => {
    const made = two();
    expect(capsules(made.find)).toHaveLength(2);
  });

  test('a yes to the earlier lets that one out, and leaves the later at the door', () => {
    const made = two();
    send(made.part, 'passes', 'a', 'ok');
    made.run(200);
    expect(waiting(made)).toEqual(['b']);
    made.run(160 + 900 + 200);
    // The one let out is out and away; the other still waits, where it was: beside the
    // door's middle, under it.
    expect(capsules(made.find)).toHaveLength(1);
    expect(waiting(made)).toEqual(['b']);
    const beside = DOOR.clone().setY(DOOR.y - 0.34);
    expect(placeOf(capsules(made.find)[0]).distanceTo(beside)).toBeLessThan(0.05);
    // And it answers to its own decision after.
    send(made.part, 'returns', 'b');
    made.run(260 + 1450 + 100);
    expect(capsules(made.find)).toEqual([]);
  });

  test('a yes to the later, a no to the earlier: each acts on its own', () => {
    const made = two();
    send(made.part, 'passes', 'b', 'ok');
    made.run(360 + 900 + 200);
    expect(waiting(made)).toEqual(['a']);
    send(made.part, 'returns', 'a');
    made.run(260 + 1450 + 100);
    expect(capsules(made.find)).toEqual([]);
  });

  test('one that the room stood there again still goes back the way it came', () => {
    const made = room();
    made.part.apply({ kind: 'boothSync', state: FULL });
    // The first from the weather station; the second, from the robot, takes its place a while.
    made.part.apply({
      kind: 'capsule',
      via: 'tube',
      tone: 'bad',
      outcome: 'stopped',
      id: 'a',
      from: 'weather',
    });
    made.run(REACH_MS + HOLD_MS + 200);
    send(made.part, 'stopped', 'b');
    made.run(REACH_MS + HOLD_MS + 200);
    send(made.part, 'returns', 'a');
    made.run(260 + 1400);
    const cups = originOf('weather', TOOLS)!;
    const back = capsules(made.find).find((each) => placeOf(each).distanceTo(DOOR) > 0.5)!;
    expect(placeOf(back).distanceTo(new Vector3(cups.x, cups.y, cups.z))).toBeLessThan(0.3);
  });

  // Main's capsules are three, and when all three are out they take the oldest for the next.
  test('one that waits is never taken for a new flight: the oldest in the air is', () => {
    const made = two();
    const ids = () =>
      made
        .anchors()
        .capsules.map((each) => each.id)
        .sort();
    // Two wait, and two more set off, a moment apart: the first of those in the air gives up
    // its capsule to the second, and both that wait stand where they stood.
    send(made.part, 'leaves', 'f1', 'ok');
    made.run(300);
    expect(ids()).toEqual(['a', 'b', 'f1']);
    send(made.part, 'leaves', 'f2', 'ok');
    made.run(300);
    expect(ids()).toEqual(['a', 'b', 'f2']);
    expect(waiting(made)).toEqual(['a', 'b']);
    // With one waiting and three in the air, the same: the oldest in the air goes.
    const one = room();
    one.part.apply({ kind: 'boothSync', state: FULL });
    send(one.part, 'stopped', 'w');
    one.run(REACH_MS + HOLD_MS + 200);
    for (const id of ['f1', 'f2', 'f3']) {
      send(one.part, 'leaves', id, 'ok');
      one.run(300);
    }
    expect(
      one
        .anchors()
        .capsules.map((each) => each.id)
        .sort(),
    ).toEqual(['f2', 'f3', 'w']);
    expect(waiting(one)).toEqual(['w']);
  });

  test('with three waiting none is taken: a fourth request is not shown, and one stopped takes its turn', () => {
    const made = two();
    send(made.part, 'stopped', 'c');
    made.run(REACH_MS + HOLD_MS + 200);
    expect(waiting(made)).toEqual(['a', 'b', 'c']);
    // One that leaves is simply out: nothing flies, and the three wait on.
    send(made.part, 'leaves', 'x', 'ok');
    made.run(300);
    expect(waiting(made)).toEqual(['a', 'b', 'c']);
    expect(capsules(made.find)).toHaveLength(3);
    // One that is stopped waits out of sight.
    send(made.part, 'stopped', 'd');
    made.run(300);
    expect(waiting(made)).toEqual(['a', 'b', 'c']);
    // The visitor says no to the one that came last: the fourth stands at the door in its turn.
    send(made.part, 'returns', 'c');
    made.run(260 + 1450 + 200);
    expect(waiting(made)).toEqual(['a', 'b', 'd']);
  });

  test('a fourth that waits out of sight stands at the door as soon as any of the three has gone', () => {
    const made = two();
    send(made.part, 'stopped', 'c');
    made.run(REACH_MS + HOLD_MS + 200);
    send(made.part, 'stopped', 'd');
    made.run(300);
    expect(waiting(made)).toEqual(['a', 'b', 'c']);
    // The visitor says no to the first, not to the one that came to the door last: once it is
    // back, the fourth stands at the door, beside the two that wait there still.
    send(made.part, 'returns', 'a');
    made.run(260 + 1450 + 500);
    expect(waiting(made)).toEqual(['b', 'c', 'd']);
    expect(capsules(made.find)).toHaveLength(3);
    expect(made.anchors().capsules.every((each) => each.arrived)).toBe(true);
    // Each of the three answers to its own decision after, the one that stood there last too.
    send(made.part, 'passes', 'd', 'ok');
    made.run(360 + 900 + 200);
    expect(waiting(made)).toEqual(['b', 'c']);
    send(made.part, 'returns', 'c');
    made.run(260 + 1450 + 200);
    expect(waiting(made)).toEqual(['b']);
    send(made.part, 'returns', 'b');
    made.run(260 + 1450 + 200);
    expect(capsules(made.find)).toEqual([]);
  });

  test('a request told to the room again, as its card comes, is the one request: on its way, at the door, or out of sight', () => {
    // On its way to the door.
    const one = room();
    one.part.apply({ kind: 'boothSync', state: FULL });
    send(one.part, 'stopped', 'w');
    one.run(600);
    send(one.part, 'stopped', 'w');
    expect(capsules(one.find)).toHaveLength(1);
    one.run(REACH_MS + HOLD_MS + 200);
    expect(waiting(one)).toEqual(['w']);
    // Standing there.
    send(one.part, 'stopped', 'w');
    one.run(REACH_MS + HOLD_MS + 200);
    expect(capsules(one.find)).toHaveLength(1);
    expect(waiting(one)).toEqual(['w']);
    // Its own decision still finds it.
    send(one.part, 'passes', 'w', 'ok');
    one.run(360 + 900 + 200);
    expect(capsules(one.find)).toEqual([]);

    // Out of sight, behind three that wait: its turn comes once, and one request stands for it.
    const made = two();
    send(made.part, 'stopped', 'c');
    made.run(REACH_MS + HOLD_MS + 200);
    send(made.part, 'stopped', 'd');
    send(made.part, 'stopped', 'd');
    made.run(300);
    send(made.part, 'returns', 'a');
    made.run(260 + 1450 + 500);
    expect(waiting(made)).toEqual(['b', 'c', 'd']);
    send(made.part, 'returns', 'b');
    made.run(260 + 1450 + 500);
    expect(waiting(made)).toEqual(['c', 'd']);
  });

  test('one that was to go back after its hold stays when it is told to the room again; one on its way back rides there again', () => {
    // Stopped and sent back in one breath, as one nobody is asked about; then its card comes
    // while it holds at the door.
    const one = room();
    one.part.apply({ kind: 'boothSync', state: FULL });
    send(one.part, 'stopped', 'w');
    send(one.part, 'returns', 'w');
    one.run(REACH_MS + 300);
    send(one.part, 'stopped', 'w');
    one.run(HOLD_MS + 260 + 1450 + 500);
    expect(waiting(one)).toEqual(['w']);
    expect(capsules(one.find)).toHaveLength(1);
    // The visitor's no still sends it back.
    send(one.part, 'returns', 'w');
    one.run(260 + 1450 + 200);
    expect(capsules(one.find)).toEqual([]);

    // Its card comes once it is on its way back: a request rides to the door again and holds,
    // and the one that goes back is nobody's.
    const back = room();
    back.part.apply({ kind: 'boothSync', state: FULL });
    send(back.part, 'stopped', 'w');
    send(back.part, 'returns', 'w');
    back.run(REACH_MS + HOLD_MS + 300);
    send(back.part, 'stopped', 'w');
    expect(back.anchors().capsules.map((each) => each.id)).toEqual([undefined, 'w']);
    back.run(REACH_MS + HOLD_MS + 500);
    expect(waiting(back)).toEqual(['w']);
    expect(capsules(back.find)).toHaveLength(1);
  });

  test('a request told again is told to the face as one that has held: the mood after it is shown at once', () => {
    const made = room();
    made.part.apply({ kind: 'boothSync', state: FULL });
    send(made.part, 'stopped', 'w');
    made.run(REACH_MS + HOLD_MS + 200);
    const robot = made.find('robot');
    const home = robot.position.clone();
    // Its card comes: told again; and a stop of the room's own right after it, as the records
    // kept out of reach. The robot steps back at once: it waits for no request to arrive.
    send(made.part, 'stopped', 'w');
    made.part.apply({ kind: 'mood', mood: 'stopped' });
    made.run(800);
    expect(robot.position.distanceTo(home)).toBeGreaterThan(0.1);
  });

  test('a stopped request still on its way is never taken for another: it gets to the door, where its stop is', () => {
    const made = room();
    made.part.apply({ kind: 'boothSync', state: FULL });
    const ids = () =>
      made
        .anchors()
        .capsules.map((each) => each.id)
        .sort();
    // Three requests stopped, a moment apart, all still in the air: the guard's hand goes up
    // for each as it arrives (the pieces part, by the time the director gave it).
    for (const id of ['a', 'b', 'c']) {
      send(made.part, 'stopped', id);
      made.run(200);
    }
    // Two more set off meanwhile. Neither takes the capsule of one that is on its way to be
    // stopped: there would be a stop at the door with no request there.
    send(made.part, 'leaves', 'x', 'ok');
    made.run(100);
    expect(ids()).toEqual(['a', 'b', 'c']);
    send(made.part, 'stopped', 'd');
    made.run(100);
    expect(ids()).toEqual(['a', 'b', 'c']);
    made.run(REACH_MS);
    expect(waiting(made)).toEqual(['a', 'b', 'c']);
  });

  test('another request that goes out through the door takes neither with it', () => {
    const made = two();
    send(made.part, 'leaves', 'c', 'ok');
    made.run(REACH_MS + 360 + 900 + 200);
    expect(waiting(made)).toEqual(['a', 'b']);
    expect(capsules(made.find)).toHaveLength(2);
  });
});

describe('with calm motion a request does not fly', () => {
  const capsules = (find: (name: string) => Object3D) =>
    find('capsules').children.filter((capsule) => capsule.visible);

  test('one that is stopped stands at the door at once, and is gone when its hold ends', () => {
    const { part, find, frame, anchors } = room(true);
    part.apply({ kind: 'boothSync', state: FULL });
    // As the director sends them for a request the visitor is not to decide: together.
    part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'stopped', id: 'line-9' });
    part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'returns', id: 'line-9' });
    const [held] = capsules(find);
    near(placeOf(held), CAP_WAIT.x, CAP_WAIT.y, CAP_WAIT.z);
    expect(anchors().capsules.map((each) => each.id)).toEqual(['line-9']);
    // Nothing moves, and it holds there for its time.
    expect(frame(16)).toBe(false);
    frame(HOLD_MS - 32);
    expect(capsules(find)).toEqual([held]);
    near(placeOf(held), CAP_WAIT.x, CAP_WAIT.y, CAP_WAIT.z);
    frame(16);
    expect(capsules(find)).toEqual([]);
    expect(frame(16)).toBe(false);
  });

  test('one that has held there already is gone as it returns', () => {
    const { part, find, frame } = room(true);
    part.apply({ kind: 'boothSync', state: FULL });
    part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'stopped', id: 'line-9' });
    frame(HOLD_MS);
    expect(capsules(find)).toHaveLength(1);
    part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'returns', id: 'line-9' });
    expect(capsules(find)).toEqual([]);
    expect(frame(16)).toBe(false);
  });

  // Requests that wait beside one another, each in sight: two at one point draw as one capsule.
  const apart = (found: Object3D[]) => {
    const places = found.map((capsule) => placeOf(capsule));
    return Math.min(
      ...places.flatMap((a, i) => places.slice(i + 1).map((b) => a.distanceTo(b))),
    );
  };

  test('three that stand at the door at once, with calm motion or in a room drawn at rest, stand at three places', () => {
    const { part, find, anchors } = room(true);
    part.apply({ kind: 'boothSync', state: FULL });
    for (const id of ['a', 'b', 'c']) {
      part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'stopped', id });
    }
    const out = capsules(find);
    expect(out).toHaveLength(3);
    // The first at the door's middle, where a flight ends; the others under it and over it.
    near(placeOf(out[0]), CAP_WAIT.x, CAP_WAIT.y, CAP_WAIT.z);
    expect(apart(out)).toBeGreaterThanOrEqual(0.3);
    // Each is reported where it stands, for its tag.
    const ys = anchors().capsules.map((each) => Math.round(each.y * 100));
    expect(new Set(ys).size).toBe(3);
    // One that is decided leaves the others where they stand.
    const before = out.slice(1).map((capsule) => placeOf(capsule).clone());
    part.apply({ kind: 'capsule', via: 'tube', tone: 'ok', outcome: 'passes', id: 'a' });
    out.slice(1).forEach((capsule, i) => expect(placeOf(capsule).distanceTo(before[i])).toBe(0));
    // And the next to come takes the place that is free.
    part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'stopped', id: 'd' });
    const again = capsules(find).filter((capsule) => !out.slice(1).includes(capsule));
    expect(again).toHaveLength(1);
    near(placeOf(again[0]), CAP_WAIT.x, CAP_WAIT.y, CAP_WAIT.z);
  });

  test('one that waits stays where it stands as another comes to stand beside it: they are never at one point', () => {
    const { part, find, frame } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'stopped', id: 'a' });
    for (let at = 0; at < REACH_MS + 200; at += 100) frame(100);
    const middle = new Vector3(CAP_WAIT.x, CAP_WAIT.y, CAP_WAIT.z);
    const atTheMiddle = () =>
      capsules(find).filter((capsule) => placeOf(capsule).distanceTo(middle) < 0.001);
    expect(atTheMiddle()).toHaveLength(1);
    // A second request sets off: the one that waits is at the door's middle all the way.
    part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'stopped', id: 'b' });
    for (let at = 0; at < REACH_MS + 200; at += 100) {
      frame(100);
      expect(atTheMiddle(), `${at + 100} ms`).toHaveLength(1);
    }
    // The second has come to its own place, under the first: its flight ends there.
    const both = capsules(find);
    expect(both).toHaveLength(2);
    expect(apart(both)).toBeGreaterThanOrEqual(0.3);
    // A third: three, at three places, the first two where they stood.
    const before = both.map((capsule) => placeOf(capsule).clone());
    part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'stopped', id: 'c' });
    for (let at = 0; at < REACH_MS + 200; at += 100) frame(100);
    const three = capsules(find);
    expect(three).toHaveLength(3);
    expect(apart(three)).toBeGreaterThanOrEqual(0.3);
    for (const place of before) {
      expect(three.some((capsule) => placeOf(capsule).distanceTo(place) < 0.001)).toBe(true);
    }
  });

  test('two that are stopped both stand at the door, and each goes with its own answer', () => {
    const { part, find, frame, anchors } = room(true);
    const ids = () =>
      anchors()
        .capsules.map((each) => each.id)
        .sort();
    const send = (outcome: 'leaves' | 'stopped' | 'returns' | 'passes', id?: string) =>
      part.apply({
        kind: 'capsule',
        via: 'tube',
        tone: outcome === 'leaves' || outcome === 'passes' ? 'ok' : 'bad',
        outcome,
        ...(id === undefined ? {} : { id }),
      });
    part.apply({ kind: 'boothSync', state: FULL });
    send('stopped', 'a');
    send('stopped', 'b');
    // Both wait for the visitor, and both stand at the door, the newer beside the older: the
    // older at the door's middle, the newer under it, and not at one point, where two would
    // be seen as one.
    expect(ids()).toEqual(['a', 'b']);
    expect(anchors().capsules.every((each) => each.arrived)).toBe(true);
    const [older, newer] = capsules(find);
    near(placeOf(older), CAP_WAIT.x, CAP_WAIT.y, CAP_WAIT.z);
    near(placeOf(newer), CAP_WAIT.x, CAP_WAIT.y - 0.34, CAP_WAIT.z);
    expect(frame(16)).toBe(false);
    // With no id, a return takes away the newest, once it has held there; the older stays.
    send('returns');
    expect(ids()).toEqual(['a', 'b']);
    frame(HOLD_MS);
    expect(ids()).toEqual(['a']);
    expect(anchors().capsules[0].arrived).toBe(true);
    near(placeOf(capsules(find)[0]), CAP_WAIT.x, CAP_WAIT.y, CAP_WAIT.z);
    // One that leaves takes nothing with it.
    send('leaves', 'c');
    expect(ids()).toEqual(['a']);
    // Each of two is gone with its own answer, whichever is answered first.
    send('stopped', 'd');
    expect(ids()).toEqual(['a', 'd']);
    send('returns', 'a');
    expect(ids()).toEqual(['d']);
    send('returns', 'd');
    frame(HOLD_MS);
    expect(capsules(find)).toEqual([]);
    // One that is let out leaves the other, which goes back after its hold.
    send('stopped', 'e');
    send('stopped', 'f');
    send('passes', 'e');
    expect(ids()).toEqual(['f']);
    send('returns', 'f');
    frame(HOLD_MS);
    expect(capsules(find)).toEqual([]);
    // Two that are sent back as they are stopped both hold at the door, and both go.
    send('stopped', 'g');
    send('returns', 'g');
    send('stopped', 'h');
    send('returns', 'h');
    expect(ids()).toEqual(['g', 'h']);
    frame(HOLD_MS);
    expect(capsules(find)).toEqual([]);
  });

  test('one that leaves is simply out, and one that comes back simply back', () => {
    const { part, find, frame } = room(true);
    part.apply({ kind: 'boothSync', state: FULL });
    part.apply({ kind: 'capsule', via: 'tube', tone: 'ok', outcome: 'leaves', id: 'line-3' });
    expect(capsules(find)).toEqual([]);
    part.apply({ kind: 'capsule', via: 'tube', tone: 'ok', outcome: 'returns', id: 'line-3' });
    expect(capsules(find)).toEqual([]);
    expect(frame(16)).toBe(false);
  });

  test('one that waits at the door and is let out is simply out', () => {
    const { part, find, frame } = room(true);
    part.apply({ kind: 'boothSync', state: FULL });
    part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'stopped', id: 'line-4' });
    expect(capsules(find)).toHaveLength(1);
    part.apply({ kind: 'capsule', via: 'tube', tone: 'ok', outcome: 'passes', id: 'line-4' });
    expect(capsules(find)).toEqual([]);
    expect(frame(16)).toBe(false);
  });
});

// The requests alone, in a room's group of their own, with where the robot's head is and where
// each tool's requests leave from as the test says.
describe('where a request leaves from', () => {
  const HEAD = new Vector3(0.35, 2.6, 0.72);
  const CUPS = { x: -2.5, y: 2.3, z: -1.5 };

  function alone(calm = false) {
    let now = 1000;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    const tweens = new Tweens(() => now);
    const root = new Group();
    const fx = new Particles(root);
    const head = new Vector3().copy(HEAD);
    // Calm motion, which a test can switch.
    const motion = { calm };
    const requests = createRequests({
      tweens,
      fx,
      calm: () => motion.calm,
      head: () => head.clone(),
      originOf: (tool: ToolId) => (tool === 'weather' ? CUPS : null),
    });
    root.add(requests.group);
    const frame = (ms: number) => {
      now += ms;
      tweens.update(now);
      fx.update(now);
    };
    const out = () => requests.group.children.filter((capsule) => capsule.visible);
    return { requests, root, head, frame, out, motion };
  }

  test('the room is told as a stopped request reaches the door, and once it has held there', () => {
    const { requests, frame } = alone();
    const told: string[] = [];
    const watch = { arrived: () => told.push('arrived'), held: () => told.push('held') };
    requests.send({ outcome: 'stopped', tone: 'bad', id: 'first' }, { watch });
    frame(REACH_MS - 1);
    expect(told).toEqual([]);
    frame(1);
    expect(told).toEqual(['arrived']);
    frame(HOLD_MS - 1);
    expect(told).toEqual(['arrived']);
    frame(1);
    expect(told).toEqual(['arrived', 'held']);
    // With calm motion it has arrived as it is sent; and nothing is told of one taken away.
    const calm = alone(true);
    calm.requests.send({ outcome: 'stopped', tone: 'bad', id: 'first' }, { watch });
    expect(told).toEqual(['arrived', 'held', 'arrived']);
    calm.frame(HOLD_MS);
    expect(told).toEqual(['arrived', 'held', 'arrived', 'held']);
    // One that another comes to stand beside while it holds keeps its own time at the door.
    const aside = alone(true);
    const names = (who: string) => ({
      arrived: () => told.push(`${who} arrived`),
      held: () => told.push(`${who} held`),
    });
    told.length = 0;
    aside.requests.send({ outcome: 'stopped', tone: 'bad', id: 'a' }, { watch: names('a') });
    aside.frame(HOLD_MS / 2);
    aside.requests.send({ outcome: 'stopped', tone: 'bad', id: 'b' }, { watch: names('b') });
    expect(told).toEqual(['a arrived', 'b arrived']);
    aside.frame(HOLD_MS / 2);
    expect(told).toEqual(['a arrived', 'b arrived', 'a held']);
    aside.frame(HOLD_MS / 2);
    expect(told).toEqual(['a arrived', 'b arrived', 'a held', 'b held']);
    // So is one that is let out before its hold has run out.
    const early = alone();
    told.length = 0;
    early.requests.send({ outcome: 'stopped', tone: 'bad', id: 'a' }, { watch: names('a') });
    early.frame(REACH_MS);
    early.frame(HOLD_MS / 2);
    early.requests.send({ outcome: 'passes', tone: 'ok', id: 'a' });
    expect(told).toEqual(['a arrived', 'a held']);
    // One stopped while every capsule stands at the door is not shown: it is at the door, and
    // has held there, as it is sent.
    const full = alone();
    for (const id of ['a', 'b', 'c']) {
      full.requests.send({ outcome: 'stopped', tone: 'bad', id });
      full.frame(REACH_MS);
      full.frame(HOLD_MS);
    }
    told.length = 0;
    full.requests.send({ outcome: 'stopped', tone: 'bad', id: 'd' }, { watch: names('d') });
    expect(told).toEqual(['d arrived', 'd held']);
    expect(full.out()).toHaveLength(3);
    told.length = 0;
    told.push('arrived', 'held', 'arrived', 'held');
    const gone = alone();
    gone.requests.send({ outcome: 'stopped', tone: 'bad', id: 'first' }, { watch });
    gone.requests.clear();
    gone.frame(REACH_MS + HOLD_MS);
    expect(told).toHaveLength(4);
  });

  test('from the tool it is for, where that tool has a place for it', () => {
    const { requests, frame, out } = alone();
    requests.send({ outcome: 'leaves', tone: 'ok', from: 'weather' });
    frame(0);
    const [capsule] = out();
    near(capsule.position, CUPS.x, CUPS.y, CUPS.z);
    frame(1700);
    near(capsule.position, CAP_WAIT.x, CAP_WAIT.y, CAP_WAIT.z);
  });

  test('from over the robot’s head, for a tool with no place for it, or for no tool', () => {
    for (const from of ['codelab', undefined] as const) {
      const { requests, frame, out } = alone();
      requests.send({ outcome: 'stopped', tone: 'bad', from });
      frame(0);
      near(out()[0].position, HEAD.x, HEAD.y, HEAD.z);
    }
  });

  test('each goes back the way it came, whatever set off meanwhile, and lands in a puff', () => {
    const { requests, root, head, frame, out } = alone();
    requests.send({ outcome: 'stopped', tone: 'bad', id: 'first', from: 'weather' });
    frame(1700);
    frame(300);
    frame(HOLD_MS);
    requests.send({ outcome: 'returns', tone: 'bad', id: 'first' });
    frame(100);
    // The robot has walked on, and another request sets off from where its head is now.
    head.set(1.5, 2.6, -0.5);
    requests.send({ outcome: 'leaves', tone: 'ok', id: 'second' });
    const [first] = out();
    frame(160);
    frame(1440);
    // The first is nearly back where it set off, at the weather station.
    expect(first.position.distanceTo(new Vector3(CUPS.x, CUPS.y, CUPS.z))).toBeLessThan(0.05);
    frame(10);
    expect(first.visible).toBe(false);
    // Its puff of dust is there, not where the second set off.
    const cups = new Vector3(CUPS.x, CUPS.y, CUPS.z);
    const puffs = root.children.filter(
      (o) => o.type === 'Sprite' && o.position.distanceTo(cups) < 0.5,
    );
    expect(puffs).toHaveLength(6);
    expect(dust(root as never)).toBe(6);
  });

  test('one stopped with calm motion goes back its own way once calm motion is off', () => {
    const { requests, frame, out, motion } = alone(true);
    requests.send({ outcome: 'stopped', tone: 'bad', id: 'first', from: 'weather' });
    const [first] = out();
    near(first.position, CAP_WAIT.x, CAP_WAIT.y, CAP_WAIT.z);
    motion.calm = false;
    requests.send({ outcome: 'returns', tone: 'bad', id: 'first' });
    // It has not held there yet: it goes once it has.
    frame(HOLD_MS);
    frame(260);
    frame(1440);
    // Nearly back at the weather station, where its request was made: not where the robot's
    // head was when the room was made.
    expect(first.position.distanceTo(new Vector3(CUPS.x, CUPS.y, CUPS.z))).toBeLessThan(0.05);
  });

  test('with calm motion one that leaves from a tool is not shown either', () => {
    const { requests, out } = alone(true);
    requests.send({ outcome: 'leaves', tone: 'ok', from: 'weather' });
    expect(out()).toEqual([]);
  });
});

// In the room, where a tool's requests leave from is the tools part's to say (slots.ts).
describe('a request for a tool that stands in the room', () => {
  const capsules = (find: (name: string) => Object3D) =>
    find('capsules').children.filter((capsule) => capsule.visible);
  const HEAD = new Vector3(ROBOT_HOME.x, FLOOR + 1.6, ROBOT_HOME.z);

  test('leaves from the weather station’s cups, within a millimetre', () => {
    const { part, find, frame } = room();
    part.apply({ kind: 'boothSync', state: { ...FULL, tools: ['weather'] } });
    part.apply({
      kind: 'capsule',
      via: 'tube',
      tone: 'ok',
      outcome: 'leaves',
      id: 'line-1',
      from: 'weather',
    });
    frame(0);
    const [capsule] = capsules(find);
    const cups = originOf('weather', ['weather'])!;
    // The capsule's own place is in the requests' frame, which is the room's, as the cups' is.
    expect(capsule.parent).toBe(find('capsules'));
    expect(find('capsules').position.toArray()).toEqual([0, 0, 0]);
    expect(find('capsules').parent!.position.toArray()).toEqual([0, GY, 0]);
    expect(capsule.position.distanceTo(new Vector3(cups.x, cups.y, cups.z))).toBeLessThan(0.001);
  });

  test('leaves from the robot’s head when its tool is not in, or has no place for it', () => {
    for (const from of ['weather', 'codelab'] as const) {
      const { part, find, frame } = room();
      part.apply({ kind: 'boothSync', state: { ...FULL, tools: ['codelab'] } });
      part.apply({ kind: 'capsule', via: 'tube', tone: 'ok', outcome: 'leaves', from });
      frame(0);
      expect(capsules(find)[0].position.distanceTo(HEAD), from).toBeLessThan(0.5);
    }
  });

  test('follows the tools as they arrive and leave', () => {
    const { part, find, frame } = room();
    part.apply({ kind: 'boothSync', state: { ...FULL, tools: ['weather'] } });
    // Where the newest request for the mailbox sets off, of the three this test sends.
    const sent = () => {
      part.apply({ kind: 'capsule', via: 'tube', tone: 'ok', outcome: 'leaves', from: 'email' });
      frame(0);
      const out = capsules(find);
      return out[out.length - 1].position;
    };
    // The mailbox is not in: from over the robot's head.
    expect(sent().distanceTo(HEAD)).toBeLessThan(0.5);
    // It arrives after the weather station: from its mouth, where it stands then.
    part.apply({ kind: 'arrive', tools: ['email'] });
    const mouth = originOf('email', ['weather', 'email'])!;
    expect(sent().distanceTo(new Vector3(mouth.x, mouth.y, mouth.z))).toBeLessThan(0.001);
    // And once it has left, from over the robot's head again.
    part.apply({ kind: 'leave', tool: 'email' });
    expect(sent().distanceTo(HEAD)).toBeLessThan(0.5);
  });
});
