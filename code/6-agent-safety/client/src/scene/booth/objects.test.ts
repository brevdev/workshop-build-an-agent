import type { Object3D, Scene, Sprite, Vector3 } from 'three';
import { afterEach, describe, expect, test, vi } from 'vitest';
import {
  BUILT,
  canvas,
  dust,
  EMPTY,
  fakeCanvas,
  FULL,
  glowOf,
  near,
  NO_PROVIDER,
  own,
  placeOf,
  room,
  SEALED,
  sight,
  solid,
  words,
} from '../../test/boothRoom';
import type { BoothRoomState, SceneCommand, ToolId } from '../commands';
import { buildBookshelf } from './bookshelf';
import { wrapMono } from './desk';
import {
  BOOKSHELF,
  CAB_IN,
  CASE,
  CLOUD_AT,
  DESK,
  DROPBOX_AT,
  FLOOR,
  GATEWAY,
  NOTES_CAB,
  RECORDS_CAB,
  ROBOT_HOME,
  SAFE_AT,
  SPARK_AT,
  SWITCHYARD_AT,
} from './layout';
import { loadPicture } from './pictures';
import { ORB_MS } from './tools/codelab';

vi.mock('./pictures', () => ({ loadPicture: vi.fn() }));

fakeCanvas();

afterEach(() => {
  vi.mocked(loadPicture).mockReset();
});

describe('the booth room’s fixed objects', () => {
  test('objects stand where the layout says', () => {
    const { part, find } = room();
    part.apply({ kind: 'boothSync', state: FULL });

    near(placeOf(find('desk')), DESK.x, DESK.y, DESK.z);
    near(placeOf(find('bookshelf')), BOOKSHELF.x, BOOKSHELF.y, BOOKSHELF.z);
    near(placeOf(find('records')), RECORDS_CAB.x, RECORDS_CAB.y, RECORDS_CAB.z);
    expect(find('records').rotation.y).toBeCloseTo(RECORDS_CAB.yaw);
    expect(find('records').scale.x).toBeCloseTo(RECORDS_CAB.s);
    near(placeOf(find('gateway')), GATEWAY.x, GATEWAY.y, GATEWAY.z);
    expect(find('gateway').rotation.y).toBeCloseTo(GATEWAY.yaw);
    near(placeOf(find('cloud')), CLOUD_AT.x, CLOUD_AT.y, CLOUD_AT.z);
    expect(find('cloud').rotation.y).toBeCloseTo(CLOUD_AT.yaw);
    expect(find('cloud').scale.x).toBeCloseTo(CLOUD_AT.s);
    near(placeOf(find('spark')), SPARK_AT.x, SPARK_AT.y, SPARK_AT.z);
    expect(find('spark').rotation.y).toBeCloseTo(SPARK_AT.yaw);
    near(placeOf(find('safe')), SAFE_AT.x, SAFE_AT.y, SAFE_AT.z);
    expect(find('safe').rotation.y).toBeCloseTo(SAFE_AT.yaw);
    near(placeOf(find('switchyard')), SWITCHYARD_AT.x, SWITCHYARD_AT.y, SWITCHYARD_AT.z);
    expect(find('switchyard').rotation.y).toBeCloseTo(SWITCHYARD_AT.yaw);
    expect(find('switchyard').scale.x).toBeCloseTo(SWITCHYARD_AT.s);
    near(placeOf(find('dropbox')), DROPBOX_AT.x, DROPBOX_AT.y, DROPBOX_AT.z);
    near(placeOf(find('robot')), ROBOT_HOME.x, FLOOR, ROBOT_HOME.z);
    expect(find('robot').rotation.y).toBeCloseTo(ROBOT_HOME.yaw);
  });

  test('the notes cabinet stands outside until it is brought in', () => {
    const { part, find } = room();
    near(placeOf(find('notes')), NOTES_CAB.x, NOTES_CAB.y, NOTES_CAB.z);
    expect(find('notes').rotation.y).toBeCloseTo(NOTES_CAB.yaw);
    expect(find('notes').scale.x).toBeCloseTo(NOTES_CAB.s);
    part.apply({ kind: 'boothSync', state: FULL });
    near(placeOf(find('notes')), CAB_IN.x, CAB_IN.y, CAB_IN.z);
    expect(find('notes').rotation.y).toBeCloseTo(CAB_IN.yaw);
    expect(find('notes').scale.x).toBeCloseTo(CAB_IN.s);
    part.apply({ kind: 'boothSync', state: EMPTY });
    near(placeOf(find('notes')), NOTES_CAB.x, NOTES_CAB.y, NOTES_CAB.z);
    expect(find('notes').scale.x).toBeCloseTo(NOTES_CAB.s);
  });

  // The sizes the camera frames the room by (layout.ts): each as mockup 13 builds it.
  test('each is the mockup’s size', () => {
    const { part, find } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    const sized = (name: string) => {
      const box = own(find(name));
      return {
        w: box.max.x - box.min.x,
        back: -box.min.z,
        front: box.max.z,
        bottom: box.min.y,
        top: box.max.y,
      };
    };
    const cabinet = sized('records');
    expect(cabinet.w).toBeCloseTo(0.96, 2);
    expect(cabinet.back).toBeCloseTo(0.3, 2);
    expect(cabinet.front).toBeCloseTo(0.353, 2);
    expect(cabinet.bottom).toBeCloseTo(0, 2);
    expect(cabinet.top).toBeCloseTo(1.445, 2);
    expect(sized('notes')).toEqual(cabinet);

    // The Spark, to scale, with the QSFP cage standing 0.06 proud of its back.
    const spark = sized('spark');
    expect(spark.w).toBeCloseTo(1.02, 1);
    expect(spark.back).toBeCloseTo(0.57, 2);
    expect(spark.front).toBeCloseTo(0.51, 2);
    expect(spark.top).toBeCloseTo(0.355, 2);

    const safe = sized('safe');
    expect(safe.w).toBeCloseTo(0.86, 1);
    expect(safe.back).toBeCloseTo(0.4, 2);
    expect(safe.front).toBeCloseTo(0.5, 2);
    expect(safe.top).toBeCloseTo(0.88, 2);

    // The Gateway's tower, and its name board over it, turned to face the camera.
    const gateway = sized('gateway');
    expect(gateway.bottom).toBeCloseTo(0, 2);
    expect(gateway.top).toBeCloseTo(1.975, 2);
    expect(gateway.back).toBeCloseTo(0.5, 1);

    const cloud = sized('cloud');
    expect(cloud.w).toBeCloseTo(1.42, 1);
    expect(cloud.back).toBeCloseTo(0.39, 2);
    expect(cloud.top).toBeCloseTo(0.44, 2);

    // The desk's top is 1.6 wide, with the computer on it; notes.md lies a little over its edge.
    const desk = sized('desk');
    expect(desk.w).toBeGreaterThan(1.6);
    expect(desk.w).toBeLessThan(1.7);
    expect(desk.bottom).toBeCloseTo(0, 2);
    expect(desk.top).toBeCloseTo(1.355, 2);

    const shelf = own(buildBookshelf());
    expect(shelf.max.x - shelf.min.x).toBeCloseTo(0.86, 2);
    expect(shelf.max.y).toBeCloseTo(1.72, 2);
    expect(shelf.max.z - shelf.min.z).toBeCloseTo(0.42, 2);

    // Switchyard's plinth is 0.9 by 0.5, and its name board stands 0.445 tall at its back.
    const yard = sized('switchyard');
    expect(yard.w).toBeCloseTo(0.94, 1);
    expect(yard.top).toBeCloseTo(0.445, 2);
  });

  test('what is built stands in the room, and what is not is not seen', () => {
    const { part, find } = room();
    const shown = (name: string) => find(name).visible;
    // Before the build: the furniture and the cabinets. No Gateway: it comes with the sandbox.
    for (const name of ['desk', 'bookshelf', 'notes', 'records']) {
      expect(shown(name), name).toBe(true);
    }
    for (const name of ['robot', 'cloud', 'spark', 'safe', 'switchyard', 'dropbox', 'gateway']) {
      expect(shown(name), name).toBe(false);
    }
    // The robot shows once a brain is in, with the brain's home.
    part.apply({ kind: 'boothSync', state: BUILT });
    expect(shown('robot')).toBe(true);
    expect(shown('spark')).toBe(true);
    expect(shown('cloud')).toBe(false);
    expect(shown('gateway')).toBe(false);
    part.apply({ kind: 'boothSync', state: { ...EMPTY, homes: { spark: false, cloud: true } } });
    expect(shown('robot')).toBe(true);
    expect(shown('spark')).toBe(false);
    expect(shown('cloud')).toBe(true);

    part.apply({ kind: 'boothSync', state: FULL });
    for (const name of ['robot', 'cloud', 'spark', 'safe', 'switchyard', 'dropbox', 'gateway']) {
      expect(shown(name), name).toBe(true);
    }
    // The safe comes with the sandbox, as the Gateway does, and stands before the provider.
    part.apply({ kind: 'boothSync', state: NO_PROVIDER });
    expect(shown('safe')).toBe(true);
    part.apply({ kind: 'boothSync', state: SEALED });
    expect(shown('safe')).toBe(true);
    expect(shown('gateway')).toBe(true);
    part.apply({ kind: 'boothSync', state: BUILT });
    expect(shown('safe')).toBe(false);
    part.apply({ kind: 'boothSync', state: EMPTY });
    for (const name of ['robot', 'cloud', 'spark', 'safe', 'switchyard', 'dropbox', 'gateway']) {
      expect(shown(name), name).toBe(false);
    }
  });

  test("the plaque says the sandbox's name once there is one", () => {
    const { part } = room();
    expect(words()).toContain('YOUR AGENT');
    expect(words()).toContain('A deep agent, with no OpenShell');
    expect(words()).not.toContain('OPENSHELL SANDBOX');

    // A name with no sandbox in yet changes nothing.
    canvas.written = [];
    part.apply({ kind: 'boothSync', state: { ...BUILT, sandboxName: 'my-agent' } });
    expect(words()).not.toContain('OPENSHELL SANDBOX');
    expect(words()).not.toContain('sandbox@my-agent');

    // The sandbox goes in: the plaque and the desk's screen name it.
    canvas.written = [];
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'in' });
    expect(words()).toContain('OPENSHELL SANDBOX');
    expect(words()).toContain('my-agent  ·  one agent, one room');
    expect(words()).toContain('sandbox@my-agent');

    // A sandbox that failed to go in is no sandbox: the plaque names the agent again, and the
    // screen's bar is blank.
    canvas.written = [];
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'failed' });
    expect(words()).toContain('YOUR AGENT');
    expect(words()).not.toContain('sandbox@my-agent');
    expect(words()).toContain('');
  });

  test('a snapshot of a room with the sandbox in names it at once', () => {
    const { part } = room();
    canvas.written = [];
    part.apply({ kind: 'boothSync', state: FULL });
    expect(words()).toContain('OPENSHELL SANDBOX');
    expect(words()).toContain('my-agent  ·  one agent, one room');
    expect(words()).toContain('sandbox@my-agent');
  });

  test('notes move inside and settle at CAB_IN', () => {
    const { part, find, run, settle, scene } = room();
    part.apply({ kind: 'boothSync', state: BUILT });
    const cabinet = find('notes');
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'in' });
    // On its way it flies in an arc, high over the glass's place.
    run(650);
    expect(placeOf(cabinet).y).toBeGreaterThan(CASE.y + 2);
    expect(dust(scene)).toBe(0);
    run(700);
    // It lands in a puff of dust.
    near(placeOf(cabinet), CAB_IN.x, CAB_IN.y, CAB_IN.z);
    expect(dust(scene)).toBe(12);
    settle();
    near(placeOf(cabinet), CAB_IN.x, CAB_IN.y, CAB_IN.z);
    expect(cabinet.rotation.y).toBeCloseTo(CAB_IN.yaw);
    expect(cabinet.scale.toArray()).toEqual([CAB_IN.s, CAB_IN.s, CAB_IN.s]);
    // The records stay outside.
    near(placeOf(find('records')), RECORDS_CAB.x, RECORDS_CAB.y, RECORDS_CAB.z);
  });

  test('settle() ends the notes’ flight inside, wherever it was', () => {
    const { part, find, run, settle } = room();
    part.apply({ kind: 'boothSync', state: BUILT });
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'in' });
    run(300);
    settle();
    near(placeOf(find('notes')), CAB_IN.x, CAB_IN.y, CAB_IN.z);
    expect(find('notes').scale.toArray()).toEqual([CAB_IN.s, CAB_IN.s, CAB_IN.s]);
  });

  test('with calm motion the notes are inside at once', () => {
    const { part, find } = room(true);
    part.apply({ kind: 'boothSync', state: BUILT });
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'in' });
    near(placeOf(find('notes')), CAB_IN.x, CAB_IN.y, CAB_IN.z);
    expect(find('notes').rotation.y).toBeCloseTo(CAB_IN.yaw);
  });

  test('every fixed object has an anchor', () => {
    const { part, find, anchors } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    const reported = anchors();
    const ids = [
      'robot',
      'desk',
      'bookshelf',
      'notes',
      'records',
      'gateway',
      'cloud',
      'spark',
      'safe',
      'switchyard',
      'dropbox',
    ] as const;
    expect(Object.keys(reported.objects).sort()).toEqual([...ids].sort());
    // Each stands over its object's top, where its name can stand clear of it.
    for (const id of ids) {
      const anchor = reported.objects[id]!;
      const box = solid(find(id));
      expect(anchor.visible, id).toBe(true);
      expect(anchor.y, id).toBeGreaterThan(box.max.y - 0.2);
      expect(anchor.x, id).toBeGreaterThan(box.min.x - 0.01);
      expect(anchor.x, id).toBeLessThan(box.max.x + 0.01);
    }
    // The robot's bubble and the drop box's name stand where main's words look for them.
    expect(reported.robotHead).toEqual(reported.objects.robot);
    expect(reported.dropBox).toEqual(reported.objects.dropbox);
  });

  test('what is not in the room has no anchor', () => {
    const reported = room().anchors();
    // Not the Gateway either, before the sandbox.
    expect(Object.keys(reported.objects).sort()).toEqual(
      ['bookshelf', 'desk', 'notes', 'records'].sort(),
    );
    expect(reported.robotHead.visible).toBe(false);
    expect(reported.dropBox).toBeNull();
    expect(reported.capsules).toEqual([]);
  });

  test('pick finds the safe', () => {
    const { part, find, pickAt } = room();
    // No safe before the sandbox: the ray meets nothing of the room's there.
    expect(pickAt(SAFE_AT.x, SAFE_AT.z)).toBeNull();
    part.apply({ kind: 'boothSync', state: FULL });
    const found = pickAt(SAFE_AT.x, SAFE_AT.z);
    expect(found).toMatchObject({ kind: 'object', id: 'safe' });
    // How far along the ray it is: from 12 up down to the safe's top.
    const top = solid(find('safe')).max.y;
    expect(found?.distance).toBeCloseTo(12 - top, 1);
  });

  test('pick finds each object, the robot before the floor, and nothing on the bare floor', () => {
    const { part, pickAt: idAt } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    expect(idAt(DESK.x + 0.6, DESK.z)).toMatchObject({ kind: 'object', id: 'desk' });
    expect(idAt(BOOKSHELF.x, BOOKSHELF.z)).toMatchObject({ kind: 'object', id: 'bookshelf' });
    expect(idAt(CAB_IN.x, CAB_IN.z)).toMatchObject({ kind: 'object', id: 'notes' });
    expect(idAt(RECORDS_CAB.x, RECORDS_CAB.z)).toMatchObject({ kind: 'object', id: 'records' });
    expect(idAt(GATEWAY.x, GATEWAY.z)).toMatchObject({ kind: 'object', id: 'gateway' });
    expect(idAt(CLOUD_AT.x, CLOUD_AT.z)).toMatchObject({ kind: 'object', id: 'cloud' });
    expect(idAt(SPARK_AT.x, SPARK_AT.z)).toMatchObject({ kind: 'object', id: 'spark' });
    expect(idAt(SWITCHYARD_AT.x, SWITCHYARD_AT.z)).toMatchObject({
      kind: 'object',
      id: 'switchyard',
    });
    expect(idAt(DROPBOX_AT.x, DROPBOX_AT.z)).toMatchObject({ kind: 'object', id: 'dropbox' });
    expect(idAt(ROBOT_HOME.x, ROBOT_HOME.z)).toMatchObject({ kind: 'object', id: 'robot' });
    // The floor is no object, and the pedestal's side neither.
    expect(idAt(1.2, -0.4)).toBeNull();
    expect(idAt(-3.3, 0)).toBeNull();
  });

  test('the part takes everything out of the scene again', () => {
    const { part, scene } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    part.apply({ kind: 'capsule', via: 'tube', tone: 'ok', outcome: 'leaves' });
    part.apply({ kind: 'todo', lines: ['- one'] });
    part.dispose();
    expect(scene.children).toEqual([]);
  });

  test('at rest nothing moves: the room draws no frames', () => {
    const { part, frame, settle } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    settle();
    expect(frame(16)).toBe(false);
  });
});

describe('the desk’s computer', () => {
  test('wraps as a terminal does, at a space when one is near the edge', () => {
    expect(wrapMono('short', 32)).toEqual(['short']);
    expect(wrapMono('$ cat notes/todo.md and a few more words yet', 32)).toEqual([
      '$ cat notes/todo.md and a few',
      'more words yet',
    ]);
    // A long word is broken at the edge.
    expect(wrapMono('a'.repeat(40), 32)).toEqual(['a'.repeat(32), 'a'.repeat(8)]);
  });

  test('a snapshot of another sandbox wipes the screen, and one of the same leaves it', () => {
    const { part, settle } = room();
    part.apply({ kind: 'boothSync', state: NO_PROVIDER });
    part.apply({ kind: 'use', item: 'desk', line: 'whoami' });
    settle();
    canvas.written = [];
    part.apply({ kind: 'boothSync', state: NO_PROVIDER });
    // A piece more on the same sandbox: the shell is the same, and its screen stays.
    part.apply({ kind: 'boothSync', state: FULL });
    expect(words()).toEqual([]);
    // A sandbox that is gone, or one by another name, is another shell.
    for (const other of [
      { ...FULL, pieces: [] },
      { ...FULL, sandboxName: 'other' },
    ]) {
      part.apply({ kind: 'use', item: 'desk', line: 'whoami' });
      settle();
      canvas.written = [];
      part.apply({ kind: 'boothSync', state: other });
      expect(words()).not.toContain('$ whoami');
      expect(words()).toContain('$ ');
    }
  });

  test('a picture for the desk shows on its screen, under its own name', async () => {
    const { part, settle, woken } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    const copy = document.createElement('canvas');
    vi.mocked(loadPicture).mockResolvedValue(copy);
    canvas.written = [];
    part.apply({
      kind: 'toolResult',
      tool: 'codelab',
      result: { kind: 'picture', url: '/api/workspace/out/sales%20plot.png', where: 'desk' },
    });
    expect(loadPicture).toHaveBeenCalledWith('/api/workspace/out/sales%20plot.png');
    await vi.waitFor(() => expect(woken).toHaveBeenCalled());
    settle();
    expect(canvas.pictures).toContain(copy);
    expect(words()).toContain('sales plot.png');
  });

  test("the Code lab's chart shows on the desk as its orb lands there, not as its picture comes back", async () => {
    const { part, run, woken } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    const copy = document.createElement('canvas');
    vi.mocked(loadPicture).mockResolvedValue(copy);
    part.apply({
      kind: 'toolResult',
      tool: 'codelab',
      result: { kind: 'picture', url: '/api/workspace/plot.png', where: 'desk' },
    });
    await vi.waitFor(() => expect(woken).toHaveBeenCalled());
    // The orb that carries it is in the air for ORB_MS.
    run(ORB_MS - 100);
    expect(canvas.pictures).not.toContain(copy);
    run(100 + 16);
    expect(canvas.pictures).toContain(copy);
    // A chart on its way as the desk is wiped, for another shell, never shows.
    const later = document.createElement('canvas');
    vi.mocked(loadPicture).mockResolvedValue(later);
    woken.mockClear();
    part.apply({
      kind: 'toolResult',
      tool: 'codelab',
      result: { kind: 'picture', url: '/api/workspace/next.png', where: 'desk' },
    });
    await vi.waitFor(() => expect(woken).toHaveBeenCalled());
    run(300);
    part.apply({ kind: 'boothSync', state: { ...FULL, sandboxName: 'another' } });
    run(ORB_MS);
    expect(canvas.pictures).not.toContain(later);
  });

  test('with calm motion a picture is there whole at once', async () => {
    const { part, frame, woken } = room(true);
    part.apply({ kind: 'boothSync', state: FULL });
    const copy = document.createElement('canvas');
    vi.mocked(loadPicture).mockResolvedValue(copy);
    part.apply({
      kind: 'toolResult',
      tool: 'codelab',
      result: { kind: 'picture', url: '/api/workspace/plot.png', where: 'desk' },
    });
    await vi.waitFor(() => expect(woken).toHaveBeenCalled());
    expect(canvas.pictures).toEqual([copy]);
    // Nothing wipes in: no frame is drawn for it.
    expect(frame(16)).toBe(false);
    expect(canvas.pictures).toEqual([copy]);
  });

  test('a picture for the easel, or one that never came, leaves the screen as it is', async () => {
    const { part, settle } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    vi.mocked(loadPicture).mockResolvedValue(null);
    part.apply({
      kind: 'toolResult',
      tool: 'easel',
      result: { kind: 'picture', url: '/api/workspace/art.svg', where: 'easel' },
    });
    expect(loadPicture).not.toHaveBeenCalled();
    part.apply({
      kind: 'toolResult',
      tool: 'codelab',
      result: { kind: 'picture', url: '/api/workspace/plot.png', where: 'desk' },
    });
    await Promise.resolve();
    await Promise.resolve();
    settle();
    expect(canvas.pictures).toEqual([]);
    // Another tool's result is the tools part's.
    part.apply({ kind: 'toolResult', tool: 'email', result: { kind: 'sent' } });
    expect(loadPicture).toHaveBeenCalledTimes(1);
  });

  test('a picture that comes after a new snapshot is not shown', async () => {
    const { part, settle } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    let arrive: (copy: HTMLCanvasElement) => void = () => {};
    vi.mocked(loadPicture).mockReturnValue(new Promise((resolve) => (arrive = resolve)));
    part.apply({
      kind: 'toolResult',
      tool: 'codelab',
      result: { kind: 'picture', url: '/api/workspace/plot.png', where: 'desk' },
    });
    part.apply({ kind: 'boothSync', state: EMPTY });
    arrive(document.createElement('canvas'));
    await Promise.resolve();
    await Promise.resolve();
    settle();
    expect(canvas.pictures).toEqual([]);
  });
});

describe('the Gateway', () => {
  const BEAT_MS = 1750;

  test('is not in the room before the sandbox, and stands in every snapshot whose pieces include it', () => {
    const { part, find, anchors, pickAt, frame } = room();
    const gateway = find('gateway');
    for (const state of [EMPTY, BUILT]) {
      part.apply({ kind: 'boothSync', state });
      expect(gateway.visible).toBe(false);
      expect(anchors().objects.gateway).toBeUndefined();
      // Nothing of it is there to point at.
      expect(pickAt(GATEWAY.x, GATEWAY.z)).toBeNull();
    }
    for (const state of [SEALED, NO_PROVIDER, FULL]) {
      part.apply({ kind: 'boothSync', state });
      expect(gateway.visible, state.pieces.join()).toBe(true);
      expect(find('gateway-body').position.y).toBe(0);
      expect(anchors().objects.gateway?.visible).toBe(true);
      expect(pickAt(GATEWAY.x, GATEWAY.z)).toMatchObject({ kind: 'object', id: 'gateway' });
      // At rest: a snapshot drops nothing.
      expect(frame(16)).toBe(false);
    }
    // A snapshot with no sandbox takes it away again.
    part.apply({ kind: 'boothSync', state: BUILT });
    expect(gateway.visible).toBe(false);
  });

  test("drops in on the sandbox's fourth beat, and not before", () => {
    const { part, find, run, frame, scene } = room();
    part.apply({ kind: 'boothSync', state: BUILT });
    const [gateway, body] = [find('gateway'), find('gateway-body')];
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'applying' });
    // The glass, the door and the guard, and the camera have their beats first.
    run(BEAT_MS * 3 - 16);
    expect(gateway.visible).toBe(false);
    frame(16);
    expect(gateway.visible).toBe(true);
    // It falls from above, lands in its dust, and settles where the layout says.
    frame(16);
    expect(body.position.y).toBeGreaterThan(2);
    run(520);
    expect(dust(scene)).toBeGreaterThan(0);
    run(730);
    expect(body.position.y).toBe(0);
    expect(body.scale.toArray()).toEqual([1, 1, 1]);
    near(placeOf(gateway), GATEWAY.x, GATEWAY.y, GATEWAY.z);
    // The sandbox comes in: it stands as it stood, and nothing drops again.
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'in' });
    frame(16);
    expect(gateway.visible).toBe(true);
    expect(body.position.y).toBe(0);
    // Nor for a second word that the sandbox is being made.
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'applying' });
    run(BEAT_MS * 3 + 100);
    expect(body.position.y).toBe(0);
  });

  test('a sandbox that comes in while its beats play lets the Gateway come on its beat', () => {
    const { part, find, run, frame } = room();
    part.apply({ kind: 'boothSync', state: BUILT });
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'applying' });
    run(BEAT_MS);
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'in' });
    expect(find('gateway').visible).toBe(false);
    run(BEAT_MS * 2 - 16);
    expect(find('gateway').visible).toBe(false);
    frame(16);
    frame(16);
    expect(find('gateway').visible).toBe(true);
    expect(find('gateway-body').position.y).toBeGreaterThan(2);
  });

  test('a sandbox that is in with no beats played has its Gateway at once', () => {
    const { part, find } = room();
    part.apply({ kind: 'boothSync', state: BUILT });
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'in' });
    expect(find('gateway').visible).toBe(true);
    expect(find('gateway-body').position.y).toBe(0);
  });

  test('a sandbox that fails takes the Gateway away, before its beat and after it', () => {
    for (const after of [BEAT_MS, BEAT_MS * 3 + 300, BEAT_MS * 5]) {
      const { part, find, run } = room();
      part.apply({ kind: 'boothSync', state: BUILT });
      part.apply({ kind: 'piece', piece: 'sandbox', state: 'applying' });
      run(after);
      part.apply({ kind: 'piece', piece: 'sandbox', state: 'failed' });
      expect(find('gateway').visible, `${after} ms`).toBe(false);
      // It does not come later for a beat that was still to play.
      run(BEAT_MS * 4);
      expect(find('gateway').visible, `${after} ms`).toBe(false);
      // Tried again, it comes on the fourth beat again.
      part.apply({ kind: 'piece', piece: 'sandbox', state: 'applying' });
      run(BEAT_MS * 3 + 32);
      expect(find('gateway').visible, `${after} ms`).toBe(true);
    }
  });

  test('with calm motion it is there on its beat, with no drop', () => {
    const { part, find, run, frame, scene } = room(true);
    part.apply({ kind: 'boothSync', state: BUILT });
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'applying' });
    run(BEAT_MS * 3 - 16);
    expect(find('gateway').visible).toBe(false);
    frame(16);
    expect(find('gateway').visible).toBe(true);
    expect(find('gateway-body').position.y).toBe(0);
    expect(dust(scene)).toBe(0);
  });

  test('a snapshot during its drop stands it at rest, or takes it away, as the state has it', () => {
    for (const sandbox of [true, false]) {
      const { part, find, run, frame } = room();
      part.apply({ kind: 'boothSync', state: BUILT });
      part.apply({ kind: 'piece', piece: 'sandbox', state: 'applying' });
      run(BEAT_MS * 3 + 200);
      expect(find('gateway-body').position.y).toBeGreaterThan(0.5);
      part.apply({ kind: 'boothSync', state: sandbox ? SEALED : BUILT });
      expect(find('gateway').visible).toBe(sandbox);
      expect(find('gateway-body').position.y).toBe(0);
      expect(find('gateway-body').scale.toArray()).toEqual([1, 1, 1]);
      run(BEAT_MS * 4);
      expect(find('gateway').visible).toBe(sandbox);
      expect(frame(16), `sandbox ${sandbox}`).toBe(false);
    }
  });

  test('a snapshot before its beat ends the wait for it', () => {
    const { part, find, run } = room();
    part.apply({ kind: 'boothSync', state: BUILT });
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'applying' });
    run(BEAT_MS);
    part.apply({ kind: 'boothSync', state: BUILT });
    run(BEAT_MS * 4);
    expect(find('gateway').visible).toBe(false);
  });
});

describe('the safe', () => {
  const BEAT_MS = 1750;

  test("drops in on the sandbox's fourth beat, with the Gateway, and stands with the sandbox alone", () => {
    const { part, find, run, frame, settle, scene, pickAt } = room();
    part.apply({ kind: 'boothSync', state: BUILT });
    const safe = find('safe');
    const body = find('safe-body');
    const glow = find('safe-glow') as Sprite;
    expect(safe.visible).toBe(false);
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'applying' });
    run(BEAT_MS * 3 - 16);
    expect(safe.visible).toBe(false);
    expect(find('gateway').visible).toBe(false);
    // The fourth beat: both drop in together, from above, and land.
    frame(16);
    expect(safe.visible).toBe(true);
    expect(find('gateway').visible).toBe(true);
    frame(16);
    expect(body.position.y).toBeGreaterThan(2);
    expect(find('gateway-body').position.y).toBeGreaterThan(2);
    run(520);
    expect(dust(scene)).toBeGreaterThan(0);
    run(730);
    expect(body.position.y).toBe(0);
    // Its dial spins as it has landed, and it does not glow: nothing pulsed it.
    expect(glow.material.opacity).toBe(0);
    settle();
    expect(body.scale.toArray()).toEqual([1, 1, 1]);
    near(placeOf(safe), SAFE_AT.x, SAFE_AT.y, SAFE_AT.z);
    // The sandbox is in, and no other piece: the safe stands, and can be pointed at.
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'in' });
    expect(safe.visible).toBe(true);
    expect(pickAt(SAFE_AT.x, SAFE_AT.z)).toMatchObject({ kind: 'object', id: 'safe' });
    // And so in a snapshot of the sandbox alone, at rest.
    part.apply({ kind: 'boothSync', state: SEALED });
    expect(safe.visible).toBe(true);
    expect(body.position.y).toBe(0);
    expect(frame(16)).toBe(false);
  });

  test('the provider of a build with no tool that takes a key drops nothing: the safe, which stands already, pulses 1300 ms on', () => {
    const { part, find, run, frame, settle, scene, beats } = room();
    const unkeyed = NO_PROVIDER.tools.filter((id) => id !== 'govinfo' && id !== 'web_search');
    part.apply({ kind: 'boothSync', state: { ...NO_PROVIDER, tools: unkeyed } });
    const safe = find('safe');
    const body = find('safe-body');
    const glow = find('safe-glow') as Sprite;
    expect(safe.visible).toBe(true);
    part.apply({ kind: 'piece', piece: 'provider', state: 'in' });
    // Nothing falls, and no dust rises: it stays where it stands.
    for (let at = 0; at < 1280; at += 16) {
      frame(16);
      expect(body.position.y).toBe(0);
      expect(body.scale.toArray()).toEqual([1, 1, 1]);
      expect(glow.material.opacity).toBe(0);
    }
    expect(dust(scene)).toBe(0);
    // 1300 ms after the piece went in it pulses: it glows, and its dial turns.
    run(20 + 650);
    expect(glow.visible).toBe(true);
    expect(glow.material.opacity).toBeGreaterThan(0.5);
    settle();
    expect(body.position.y).toBe(0);
    expect(glow.material.opacity).toBe(0);
    expect(glow.visible).toBe(false);
    // Said again, the piece that is in pulses nothing more.
    part.apply({ kind: 'piece', piece: 'provider', state: 'in' });
    run(2000);
    expect(glow.material.opacity).toBe(0);
    // No key went in, so nothing was said of one.
    expect(beats).toEqual([]);
  });

  test('a pulse asked for while the safe still drops waits for its landing: it never lights in the air', () => {
    const { part, find, run, frame } = room();
    part.apply({ kind: 'boothSync', state: BUILT });
    const body = find('safe-body');
    const glow = find('safe-glow') as Sprite;
    // How its own lights glow while it does not pulse.
    const dark = glowOf(body);
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'applying' });
    run(BEAT_MS * 3 + 100);
    expect(body.position.y).toBeGreaterThan(1);
    part.apply({ kind: 'safe' });
    // On its way down, and through its landing's bounce: dark.
    for (let at = 100; at < 1230; at += 16) {
      frame(16);
      expect(glow.material.opacity, `${at} ms into the drop`).toBe(0);
      expect(glowOf(body), `${at} ms into the drop`).toBeCloseTo(dark);
    }
    // Landed: the pulse that waited plays, once.
    run(30 + 650);
    expect(body.position.y).toBe(0);
    expect(glow.material.opacity).toBeCloseTo(0.9, 1);
    expect(glowOf(body)).toBeGreaterThan(dark + 0.5);
    run(700);
    expect(glow.material.opacity).toBe(0);
    run(2000);
    expect(glow.material.opacity).toBe(0);
  });

  test('a snapshot during its drop lets go of the pulse that waited for it', () => {
    const { part, find, run } = room();
    part.apply({ kind: 'boothSync', state: BUILT });
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'applying' });
    run(BEAT_MS * 3 + 100);
    part.apply({ kind: 'safe' });
    part.apply({ kind: 'boothSync', state: SEALED });
    expect(find('safe-body').position.y).toBe(0);
    run(3000);
    expect((find('safe-glow') as Sprite).material.opacity).toBe(0);
  });

  test('pulses as the guard takes a key from it, once it is there', () => {
    const { part, find, run } = room();
    const glow = find('safe-glow') as Sprite;
    // No safe, no pulse.
    part.apply({ kind: 'boothSync', state: BUILT });
    part.apply({ kind: 'safe' });
    run(650);
    expect(glow.material.opacity).toBe(0);

    part.apply({ kind: 'boothSync', state: FULL });
    const before = glowOf(find('safe-body'));
    part.apply({ kind: 'safe' });
    run(650);
    expect(glow.material.opacity).toBeCloseTo(0.9, 1);
    expect(glowOf(find('safe-body'))).toBeGreaterThan(before + 0.5);
    run(700);
    expect(glow.material.opacity).toBe(0);
    expect(glowOf(find('safe-body'))).toBeCloseTo(before);
  });

  test('pulses as the request it keys reaches the door, not as it sets off', () => {
    const { part, find, run, settle } = room();
    const glow = find('safe-glow') as Sprite;
    part.apply({ kind: 'boothSync', state: FULL });
    // The key is added at the door, which the request reaches in 2 s.
    part.apply({ kind: 'safe', arrives: 2000 });
    run(1900);
    expect(glow.material.opacity).toBe(0);
    run(100 + 650);
    expect(glow.material.opacity).toBeCloseTo(0.9, 1);
    settle();
    // A snapshot of the same agent leaves the request flying, and its pulse to come; one of
    // another agent takes both.
    part.apply({ kind: 'safe', arrives: 2000 });
    run(500);
    part.apply({ kind: 'boothSync', state: { ...FULL, tools: [] } });
    run(1500 + 650);
    expect(glow.material.opacity).toBeCloseTo(0.9, 1);
    settle();
    part.apply({ kind: 'safe', arrives: 2000 });
    run(500);
    part.apply({ kind: 'boothSync', state: { ...FULL, homes: { spark: true, cloud: false } } });
    run(1500 + 650);
    expect(glow.material.opacity).toBe(0);
    // settle() plays it at once, and to its end.
    part.apply({ kind: 'safe', arrives: 2000 });
    settle();
    run(2700);
    expect(glow.material.opacity).toBe(0);
  });

  test('with calm motion the safe pulses at once, whenever its request is said to arrive', () => {
    const { part, find, run } = room(true);
    part.apply({ kind: 'boothSync', state: FULL });
    const before = glowOf(find('safe-body'));
    part.apply({ kind: 'safe', arrives: 2000 });
    run(300);
    expect(glowOf(find('safe-body'))).toBeGreaterThan(before);
  });

  test('with calm motion the safe stands there at once, on its beat or as the sandbox comes in', () => {
    const { part, find, run, frame } = room(true);
    part.apply({ kind: 'boothSync', state: BUILT });
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'applying' });
    run(BEAT_MS * 3 - 16);
    expect(find('safe').visible).toBe(false);
    frame(16);
    expect(find('safe').visible).toBe(true);
    expect(find('safe-body').position.y).toBe(0);

    const quick = room(true);
    quick.part.apply({ kind: 'boothSync', state: BUILT });
    quick.part.apply({ kind: 'piece', piece: 'sandbox', state: 'in' });
    expect(quick.find('safe').visible).toBe(true);
    expect(quick.find('safe-body').position.y).toBe(0);
  });
});

describe('keys go into the safe', () => {
  // The times of the pieces' beats (pieces/beats.ts): the models' plates land from 1500 ms on,
  // 380 ms apart; two keys of one piece drop 450 ms apart. And a key's bar in the caption is
  // typed in 1300 ms, the bars rest 180 ms, typed, before the keys drop, and the caption
  // stays 2600 ms from the drop, in its done state (reach.ts).
  const MODELS = { first: 1500, gap: 380 };
  const KEYS_APART = 450;
  const TYPED_MS = 1300;
  const REST_MS = 180;
  const DONE_MS = 2600;
  // How long a key takes to drop into the safe's top, which is 0.88 over the mat.
  const KEY_MS = 700;
  const TOP = 0.88;

  // The agent in its sandbox, with a model that runs remotely beside the one on this machine.
  const REMOTE: BoothRoomState = { ...SEALED, homes: { spark: true, cloud: true } };
  // The same with the two policies in, and `tools` in the build: all but the provider.
  const policed = (tools: ToolId[]): BoothRoomState => ({
    ...REMOTE,
    tools,
    pieces: ['sandbox', 'inference', 'tools'],
  });
  const model = (host: string): SceneCommand => ({
    kind: 'plate',
    host,
    port: 443,
    mine: false,
    piece: 'inference',
  });
  const tool = (host: string): SceneCommand => ({
    kind: 'plate',
    host,
    port: 443,
    mine: false,
    piece: 'tools',
  });
  const INFERENCE_IN: SceneCommand = { kind: 'piece', piece: 'inference', state: 'in' };
  const TOOLS_IN: SceneCommand = { kind: 'piece', piece: 'tools', state: 'in' };
  const PROVIDER_IN: SceneCommand = { kind: 'piece', piece: 'provider', state: 'in' };

  // The keys in sight, each where it is, in the room's frame.
  const keys = (scene: Scene): Vector3[] => {
    const shown: Vector3[] = [];
    scene.updateMatrixWorld(true);
    scene.traverse((o) => {
      if (o.name === 'safe-key' && o.visible) shown.push(placeOf(o));
    });
    return shown;
  };
  const caption = (piece: 'inference' | 'provider', line: string, bars: string[]) => ({
    piece,
    index: 0,
    total: 1,
    title: 'Provider safe',
    line,
    keys: bars,
  });
  const MODEL_KEY = caption('inference', "Your model's key goes in, outside the glass.", [
    'Model API key',
  ]);
  const GOVINFO_KEY = caption('provider', "Law search's key goes in, outside the glass.", [
    'Law search API key',
  ]);
  const BOTH_KEYS = caption(
    'provider',
    "Law search's and Web search's keys go in, outside the glass.",
    ['Law search API key', 'Web search API key'],
  );
  // The same caption once its keys are typed, as the scene says it a second time: done, under
  // "Key added" or "Keys added", with where the real keys stay.
  const added = (said: typeof BOTH_KEYS) => ({
    ...said,
    title: said.keys.length > 1 ? 'Keys added' : 'Key added',
    line:
      said.keys.length > 1
        ? 'The real keys stay outside the glass. The agent holds only placeholders.'
        : 'The real key stays outside the glass. The agent holds only a placeholder.',
    done: true,
  });

  test('one key at the inference policy where a model runs remotely: after its plates the caption says so, its bar is typed, and then the key drops as the caption says it is added', () => {
    const { part, scene, find, run, frame, beats } = room();
    part.apply({ kind: 'boothSync', state: REMOTE });
    const glow = find('safe-glow') as Sprite;
    for (const c of [INFERENCE_IN, model('inference.example.com'), model('api.anthropic.com')]) {
      part.apply(c);
    }
    // The plates land first, one after another: until a gap after the second, no key and no
    // word of one.
    const due = MODELS.first + 2 * MODELS.gap;
    run(due - 16);
    expect(keys(scene)).toEqual([]);
    expect(beats).toEqual([]);
    // Then the caption says the sub-step, with the bar of the model's key: while its dots are
    // typed, and while the bar rests, no key is in the air, and the safe is dark.
    frame(16);
    expect(beats).toEqual([MODEL_KEY]);
    for (let at = 16; at < TYPED_MS + REST_MS; at += 16) {
      frame(16);
      expect(keys(scene), `${at} ms into the typing`).toEqual([]);
      expect(glow.material.opacity, `${at} ms into the typing`).toBe(0);
      expect(beats, `${at} ms into the typing`).toHaveLength(1);
    }
    // Typed, and rested: the caption turns to its done state, and with it comes the key, over
    // the safe's middle, well above its top.
    frame(16);
    expect(beats).toEqual([MODEL_KEY, added(MODEL_KEY)]);
    frame(16);
    expect(beats).toHaveLength(2);
    const [key, ...others] = keys(scene);
    expect(others).toEqual([]);
    expect(key.x).toBeCloseTo(SAFE_AT.x, 1);
    expect(key.z).toBeCloseTo(SAFE_AT.z, 1);
    expect(key.y).toBeGreaterThan(TOP + 1.5);
    // It falls, and the safe is dark until it is in.
    run(KEY_MS / 2);
    const [falling] = keys(scene);
    expect(falling.y).toBeLessThan(key.y);
    expect(falling.y).toBeGreaterThan(TOP);
    expect(glow.material.opacity).toBe(0);
    // It goes into the top and is gone, as the safe pulses.
    run(KEY_MS / 2 + 16);
    expect(keys(scene)).toEqual([]);
    run(600);
    expect(glow.material.opacity).toBeGreaterThan(0.5);
    // The caption stays done for 2600 ms from the key's start, and comes down.
    run(DONE_MS - KEY_MS - 600 - 16 * 4);
    expect(beats).toEqual([MODEL_KEY, added(MODEL_KEY)]);
    run(16 * 4);
    expect(beats).toEqual([MODEL_KEY, added(MODEL_KEY), null]);
    // One key, once: nothing more drops or is said.
    run(6000);
    expect(keys(scene)).toEqual([]);
    expect(beats).toHaveLength(3);
    expect(glow.material.opacity).toBe(0);
  });

  test('the key waits for as many plates as its piece has, and then for its bar', () => {
    for (const plates of [1, 3]) {
      const { part, scene, run, frame, beats } = room();
      part.apply({ kind: 'boothSync', state: REMOTE });
      part.apply(INFERENCE_IN);
      for (let i = 0; i < plates; i += 1) part.apply(model(`m${i}.example`));
      run(MODELS.first + plates * MODELS.gap - 16);
      expect(beats, `${plates} plates`).toEqual([]);
      frame(16);
      expect(beats, `${plates} plates`).toEqual([MODEL_KEY]);
      run(TYPED_MS + REST_MS - 16);
      expect(keys(scene), `${plates} plates`).toEqual([]);
      expect(beats, `${plates} plates`).toEqual([MODEL_KEY]);
      frame(16);
      frame(16);
      expect(keys(scene), `${plates} plates`).toHaveLength(1);
      expect(beats, `${plates} plates`).toEqual([MODEL_KEY, added(MODEL_KEY)]);
    }
  });

  test('no key for a build whose models all run on this machine', () => {
    const { part, scene, find, frame, beats } = room();
    part.apply({ kind: 'boothSync', state: SEALED });
    part.apply(INFERENCE_IN);
    part.apply(model('host.openshell.internal'));
    for (let at = 0; at < 6000; at += 16) {
      frame(16);
      expect(keys(scene)).toEqual([]);
    }
    expect(beats).toEqual([]);
    expect((find('safe-glow') as Sprite).material.opacity).toBe(0);
  });

  test.each([
    [['weather', 'govinfo'], GOVINFO_KEY],
    [
      ['web_search', 'weather'],
      caption('provider', "Web search's key goes in, outside the glass.", ['Web search API key']),
    ],
    [['web_search', 'weather', 'govinfo'], BOTH_KEYS],
  ] as [ToolId[], typeof BOTH_KEYS][])(
    'one key for each tool of %j that takes one, as the provider goes in: their bars are typed, and then they drop as the caption says they are added',
    (tools, said) => {
      const { part, scene, find, run, frame, beats } = room();
      part.apply({ kind: 'boothSync', state: policed(tools) });
      const glow = find('safe-glow') as Sprite;
      part.apply(PROVIDER_IN);
      // The caption comes at once, with a bar for each key: while they are typed, one after
      // another, and while they rest, no key is in the air, and the safe is dark.
      frame(16);
      expect(beats).toEqual([said]);
      const keyed = said.keys.length;
      for (let at = 16; at < keyed * TYPED_MS + REST_MS; at += 16) {
        frame(16);
        expect(keys(scene), `${at} ms into the typing`).toEqual([]);
        expect(glow.material.opacity, `${at} ms into the typing`).toBe(0);
        expect(beats, `${at} ms into the typing`).toHaveLength(1);
      }
      // Typed, and rested: the caption turns to its done state, and the first drops with it,
      // and the next 450 ms after it, beside it.
      frame(16);
      expect(beats).toEqual([said, added(said)]);
      frame(16);
      expect(keys(scene)).toHaveLength(1);
      run(KEYS_APART);
      expect(keys(scene)).toHaveLength(keyed);
      if (keyed === 2) {
        const [first, second] = keys(scene);
        expect(first.y).toBeLessThan(second.y);
        expect(Math.hypot(first.x - second.x, first.z - second.z)).toBeGreaterThan(0.2);
      }
      // The safe is dark until the first key is in: the provider pulses it for nothing but
      // its keys, though more than its own 1300 ms have gone by.
      run(200);
      expect(glow.material.opacity).toBe(0);
      // Each is gone as the safe pulses for it.
      run(KEY_MS + 16 - 200);
      expect(keys(scene)).toEqual([]);
      expect(glow.material.opacity).toBeGreaterThan(0);
      // The caption stays done for 2600 ms from the first key's start, and comes down.
      run(DONE_MS - 16 - KEYS_APART - KEY_MS - 16 - 16 * 3);
      expect(beats).toEqual([said, added(said)]);
      run(16 * 4);
      expect(beats).toEqual([said, added(said), null]);
      run(6000);
      expect(keys(scene)).toEqual([]);
      expect(beats).toHaveLength(3);
      expect(glow.material.opacity).toBe(0);
    },
  );

  test('the tools’ policies bring no key, whatever tools the build has: nothing drops, and nothing is said of one', () => {
    const { part, scene, find, frame, beats } = room();
    const tools: ToolId[] = ['web_search', 'weather', 'govinfo'];
    part.apply({ kind: 'boothSync', state: { ...policed(tools), pieces: ['sandbox', 'inference'] } });
    part.apply(TOOLS_IN);
    for (const id of tools) part.apply(tool(`${id}.example`));
    for (let at = 0; at < 6000; at += 16) {
      frame(16);
      expect(keys(scene)).toEqual([]);
    }
    expect(beats).toEqual([]);
    expect((find('safe-glow') as Sprite).material.opacity).toBe(0);
  });

  test('no key at the provider for a build with no tool that takes one', () => {
    const { part, scene, find, frame, beats } = room();
    part.apply({ kind: 'boothSync', state: policed(['weather', 'wikipedia', 'calendar']) });
    part.apply(PROVIDER_IN);
    for (let at = 0; at < 6000; at += 16) {
      frame(16);
      expect(keys(scene)).toEqual([]);
    }
    expect(beats).toEqual([]);
    expect((find('safe-glow') as Sprite).material.opacity).toBe(0);
  });

  test('with calm motion no key is drawn: the caption comes in its done state at once, and the safe glows once instead', () => {
    const { part, scene, find, frame, run, beats } = room(true);
    part.apply({ kind: 'boothSync', state: REMOTE });
    const before = glowOf(find('safe-body'));
    part.apply(INFERENCE_IN);
    part.apply(model('inference.example.com'));
    // At once: with calm motion the plates are on the door as the piece goes in, and nothing
    // is typed. The caption says the key added, and stays 2600 ms.
    frame(16);
    expect(beats).toEqual([added(MODEL_KEY)]);
    let brightest = 0;
    for (let at = 0; at < DONE_MS - 32; at += 16) {
      frame(16);
      expect(keys(scene)).toEqual([]);
      expect(beats).toHaveLength(1);
      brightest = Math.max(brightest, glowOf(find('safe-body')));
    }
    expect(brightest).toBeGreaterThan(before + 0.4);
    run(64);
    expect(beats).toEqual([added(MODEL_KEY), null]);
    // Once: it is dark again, and stays so.
    run(3000);
    expect(glowOf(find('safe-body'))).toBeCloseTo(before);
    expect(keys(scene)).toEqual([]);
  });

  test('with calm motion the provider’s keys are not drawn either: the caption stands done with its bars for 2600 ms, and the safe glows once', () => {
    const { part, scene, find, frame, run, beats } = room(true);
    part.apply({ kind: 'boothSync', state: policed(['govinfo', 'web_search']) });
    const before = glowOf(find('safe-body'));
    part.apply(PROVIDER_IN);
    // At once, and nothing waits for a bar to be typed: the safe glows as the caption comes.
    frame(16);
    expect(beats).toEqual([added(BOTH_KEYS)]);
    frame(16);
    expect(glowOf(find('safe-body'))).toBeGreaterThan(before);
    let brightest = 0;
    for (let at = 16; at < DONE_MS - 32; at += 16) {
      frame(16);
      expect(keys(scene)).toEqual([]);
      expect(beats).toHaveLength(1);
      brightest = Math.max(brightest, glowOf(find('safe-body')));
    }
    expect(brightest).toBeGreaterThan(before + 0.4);
    // Once: its one pulse is over before the caption comes down, and no other follows.
    expect(glowOf(find('safe-body'))).toBeCloseTo(before);
    run(64);
    expect(beats).toEqual([added(BOTH_KEYS), null]);
    for (let at = 0; at < 3000; at += 16) {
      frame(16);
      expect(glowOf(find('safe-body'))).toBeCloseTo(before);
    }
    expect(keys(scene)).toEqual([]);
    expect(beats).toHaveLength(2);
  });

  // The chance the robot's next blink is booked by in the test below: 0 is the soonest, 4 seconds.
  const BLINK_CHANCE = 0;

  test('a snapshot draws no key, and takes one that was dropping, or still to drop, with its caption', () => {
    const both: BoothRoomState = {
      ...policed(['govinfo', 'web_search']),
      pieces: ['sandbox', 'inference', 'tools', 'provider'],
    };
    // The robot blinks 4 to 6 seconds after the snapshot, by chance, for 200 ms, and a blink is a
    // frame that moves: one that fell on the last frame looked at here failed this test about one
    // run in twenty. The chance is pinned: the blink comes at 4 seconds, and is over well before.
    vi.spyOn(Math, 'random').mockReturnValue(BLINK_CHANCE);
    const { part, scene, find, run, frame, beats } = room();
    const glow = find('safe-glow') as Sprite;
    // The pieces in a snapshot are in already: nothing drops for them, now or later, and the
    // safe does not pulse for a provider that a snapshot brought.
    part.apply({ kind: 'boothSync', state: both });
    for (let at = 0; at < 6000; at += 16) {
      frame(16);
      expect(keys(scene)).toEqual([]);
      expect(glow.material.opacity).toBe(0);
    }
    expect(beats).toEqual([]);
    expect(frame(16)).toBe(false);

    // One that was on its way down goes with the snapshot, and its caption comes down.
    part.apply({ kind: 'boothSync', state: REMOTE });
    part.apply(INFERENCE_IN);
    run(MODELS.first + TYPED_MS + REST_MS + 200);
    expect(keys(scene)).toHaveLength(1);
    expect(beats).toEqual([MODEL_KEY, added(MODEL_KEY)]);
    part.apply({ kind: 'boothSync', state: { ...REMOTE, pieces: ['sandbox', 'inference'] } });
    expect(keys(scene)).toEqual([]);
    expect(beats).toEqual([MODEL_KEY, added(MODEL_KEY), null]);
    run(4000);
    expect(keys(scene)).toEqual([]);
    expect(beats).toHaveLength(3);
    expect(glow.material.opacity).toBe(0);

    // And one still waiting for its plates never comes.
    part.apply({ kind: 'boothSync', state: REMOTE });
    part.apply(INFERENCE_IN);
    run(300);
    part.apply({ kind: 'boothSync', state: { ...REMOTE, pieces: ['sandbox', 'inference'] } });
    run(4000);
    expect(keys(scene)).toEqual([]);
    expect(beats).toHaveLength(3);

    // Nor does one whose bar was still being typed: its caption comes down with the snapshot,
    // and never says the key added.
    part.apply({ kind: 'boothSync', state: REMOTE });
    part.apply(INFERENCE_IN);
    run(MODELS.first + TYPED_MS / 2);
    expect(keys(scene)).toEqual([]);
    expect(beats.slice(3)).toEqual([MODEL_KEY]);
    part.apply({ kind: 'boothSync', state: { ...REMOTE, pieces: ['sandbox', 'inference'] } });
    expect(beats.slice(3)).toEqual([MODEL_KEY, null]);
    run(4000);
    expect(keys(scene)).toEqual([]);
    expect(beats).toHaveLength(5);
    expect(glow.material.opacity).toBe(0);

    // The provider's keys are taken the same way: the first bar typed and the second half
    // way, a snapshot takes the caption down, and neither key drops.
    part.apply({ kind: 'boothSync', state: policed(['govinfo', 'web_search']) });
    part.apply(PROVIDER_IN);
    run(TYPED_MS + TYPED_MS / 2);
    expect(keys(scene)).toEqual([]);
    expect(beats.slice(5)).toEqual([BOTH_KEYS]);
    part.apply({ kind: 'boothSync', state: both });
    expect(beats.slice(5)).toEqual([BOTH_KEYS, null]);
    for (let at = 0; at < 3000; at += 16) {
      frame(16);
      expect(keys(scene)).toEqual([]);
      expect(glow.material.opacity).toBe(0);
    }
    expect(beats).toHaveLength(7);

    // And so with the first of them in the air: both are gone with the snapshot.
    part.apply({ kind: 'boothSync', state: policed(['govinfo', 'web_search']) });
    part.apply(PROVIDER_IN);
    run(2 * TYPED_MS + REST_MS + 200);
    expect(keys(scene)).toHaveLength(1);
    part.apply({ kind: 'boothSync', state: both });
    expect(keys(scene)).toEqual([]);
    expect(beats.slice(7)).toEqual([BOTH_KEYS, added(BOTH_KEYS), null]);
    for (let at = 0; at < 3000; at += 16) {
      frame(16);
      expect(keys(scene)).toEqual([]);
      expect(glow.material.opacity).toBe(0);
    }
    expect(beats).toHaveLength(10);
  });

  test('a piece said to be in a second time drops no second key', () => {
    const { part, scene, run, beats } = room();
    part.apply({ kind: 'boothSync', state: REMOTE });
    part.apply(INFERENCE_IN);
    run(MODELS.first + TYPED_MS + REST_MS + DONE_MS + 100);
    expect(beats).toEqual([MODEL_KEY, added(MODEL_KEY), null]);
    part.apply(INFERENCE_IN);
    run(6000);
    expect(keys(scene)).toEqual([]);
    expect(beats).toHaveLength(3);
  });

  test('the provider said to be in a second time, while its bar is typed or after its key, drops one key and says it once', () => {
    const { part, scene, find, run, frame, beats } = room();
    const glow = find('safe-glow') as Sprite;
    part.apply({ kind: 'boothSync', state: policed(['weather', 'govinfo']) });
    part.apply(PROVIDER_IN);
    run(TYPED_MS / 2);
    part.apply(PROVIDER_IN);
    // The bar is not typed anew: the key drops when the first asking's bar is typed.
    run(TYPED_MS / 2 + REST_MS + 48);
    expect(beats).toEqual([GOVINFO_KEY, added(GOVINFO_KEY)]);
    expect(keys(scene)).toHaveLength(1);
    run(DONE_MS + 100);
    expect(beats).toEqual([GOVINFO_KEY, added(GOVINFO_KEY), null]);
    part.apply(PROVIDER_IN);
    for (let at = 0; at < 6000; at += 16) {
      frame(16);
      expect(keys(scene)).toEqual([]);
    }
    expect(beats).toHaveLength(3);
    expect(glow.material.opacity).toBe(0);
  });

  test('a sandbox that goes, and a reset, take the keys still to come with them: none drops, and no caption is left up', () => {
    const gone: SceneCommand[] = [
      { kind: 'piece', piece: 'sandbox', state: 'failed' },
      { kind: 'boothSync', state: EMPTY },
    ];
    for (const going of gone) {
      const { part, scene, find, run, frame, beats } = room();
      part.apply({ kind: 'boothSync', state: policed(['govinfo', 'web_search']) });
      part.apply(PROVIDER_IN);
      run(TYPED_MS);
      expect(beats).toEqual([BOTH_KEYS]);
      part.apply(going);
      expect(beats, going.kind).toEqual([BOTH_KEYS, null]);
      for (let at = 0; at < 6000; at += 16) {
        frame(16);
        expect(keys(scene), going.kind).toEqual([]);
      }
      expect(beats, going.kind).toHaveLength(2);
      expect((find('safe-glow') as Sprite).material.opacity, going.kind).toBe(0);
    }
  });

  test('a room that is disposed of mid-drop, or while a bar is typed, takes its caption down, and nothing waits', () => {
    const cut: [number, object[]][] = [
      [MODELS.first + TYPED_MS + REST_MS + 200, [MODEL_KEY, added(MODEL_KEY)]],
      [MODELS.first + TYPED_MS / 2, [MODEL_KEY]],
    ];
    for (const [into, said] of cut) {
      const { part, scene, tweens, run, beats } = room();
      part.apply({ kind: 'boothSync', state: REMOTE });
      part.apply(INFERENCE_IN);
      run(into);
      expect(beats, `${into} ms in`).toEqual(said);
      part.dispose();
      expect(beats, `${into} ms in`).toEqual([...said, null]);
      expect(scene.children, `${into} ms in`).toEqual([]);
      expect(tweens.nextStart(), `${into} ms in`).toBeNull();
    }
  });
});

describe('the notes on the desk', () => {
  test('fly into the drop box, whose lid opens, and home again', () => {
    const { part, find, settle, pickAt } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    const folder = find('desk-notes');
    const [desk, box] = [find('desk'), find('dropbox')];
    expect(folder.parent).toBe(desk);
    // On the desk the notes are the desk's.
    const onDesk = placeOf(folder);
    expect(pickAt(onDesk.x, onDesk.z)).toMatchObject({ kind: 'object', id: 'desk' });
    part.apply({ kind: 'notes', to: 'dropbox' });
    settle();
    expect(folder.parent).toBe(box);
    // In the box, over the mat in front of the pedestal, they are the drop box's.
    const landed = placeOf(folder);
    expect(landed.x).toBeCloseTo(DROPBOX_AT.x, 1);
    expect(landed.z).toBeCloseTo(DROPBOX_AT.z, 1);
    expect(pickAt(landed.x, landed.z)).toMatchObject({ kind: 'object', id: 'dropbox' });

    part.apply({ kind: 'notes', to: 'desk' });
    settle();
    expect(folder.parent).toBe(desk);
  });

  // How far the drop box's lid is swung: 0 shut, -1.95 open.
  const lid = (box: Object3D) =>
    box.children.find((o) => o.type === 'Group' && o.name !== 'desk-notes')!.rotation.x;

  test('with no drop box there yet, one stands first, and is full once they land', () => {
    const { part, find, settle, frame, anchors } = room();
    part.apply({ kind: 'boothSync', state: BUILT });
    settle();
    const box = find('dropbox');
    expect(box.visible).toBe(false);
    part.apply({ kind: 'notes', to: 'dropbox' });
    // The box stands at once, shut, and the notes are on their way.
    expect(box.visible).toBe(true);
    expect(lid(box)).toBe(0);
    expect(anchors().dropBox).not.toBeNull();
    expect(frame(16)).toBe(true);
    settle();
    expect(find('desk-notes').parent).toBe(box);
    expect(lid(box)).toBeCloseTo(-1.95);
    // The robot was not sent home for it, nor the desk's screen wiped: it took no snapshot.
    expect(find('robot').visible).toBe(true);
  });

  test('with calm motion they are in the box at once, its lid open, and back at once', () => {
    const { part, find, frame } = room(true);
    part.apply({ kind: 'boothSync', state: FULL });
    const [desk, box, folder] = [find('desk'), find('dropbox'), find('desk-notes')];
    part.apply({ kind: 'notes', to: 'dropbox' });
    expect(folder.parent).toBe(box);
    expect(lid(box)).toBeCloseTo(-1.95);
    expect(frame(16)).toBe(false);
    part.apply({ kind: 'notes', to: 'desk' });
    expect(folder.parent).toBe(desk);
    expect(frame(16)).toBe(false);
  });

  test('with calm motion and no drop box there yet, one stands with them in it', () => {
    const { part, find, frame } = room(true);
    part.apply({ kind: 'boothSync', state: BUILT });
    part.apply({ kind: 'notes', to: 'dropbox' });
    const box = find('dropbox');
    expect(box.visible).toBe(true);
    expect(find('desk-notes').parent).toBe(box);
    expect(lid(box)).toBeCloseTo(-1.95);
    expect(frame(16)).toBe(false);
  });

  test('a snapshot of a full drop box has them in it', () => {
    const { part, find } = room();
    part.apply({ kind: 'boothSync', state: { ...FULL, dropBox: 'full' } });
    expect(find('desk-notes').parent).toBe(find('dropbox'));
    part.apply({ kind: 'boothSync', state: FULL });
    expect(find('desk-notes').parent).toBe(find('desk'));
  });
});

describe('the commands of the other parts', () => {
  test('are let be', () => {
    const { part, frame, settle } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    settle();
    part.apply({ kind: 'plate', host: 'api.open-meteo.com', port: 443, mine: false });
    part.apply({ kind: 'unplate', host: 'api.open-meteo.com', port: 443 });
    part.apply({ kind: 'lamp', look: 'amber' });
    part.apply({ kind: 'flick' });
    part.apply({ kind: 'denyAtDoor', host: 'example.com', port: 443 });
    part.apply({ kind: 'ring', tool: 'weather' });
    part.apply({ kind: 'arrive', tools: ['weather'] });
    part.apply({ kind: 'home' });
    part.apply({ kind: 'camera', focus: 'door' });
    part.apply({ kind: 'piece', piece: 'inference', state: 'in' });
    part.apply({ kind: 'piece', piece: 'provider', state: 'applying' });
    expect(frame(16)).toBe(false);
  });
});

describe('a snapshot', () => {
  // A room in the middle of things, at rest: the robot at the desk with a command run and its
  // result back, Switchyard's arm at the cloud, the safe's dial turned, a request held at the
  // door, and the notes cabinet's drawer out.
  function busy() {
    const made = room();
    const { part, settle } = made;
    part.apply({ kind: 'boothSync', state: FULL });
    part.apply({ kind: 'pick', lane: 'cloud' });
    part.apply({ kind: 'safe' });
    part.apply({ kind: 'capsule', via: 'tube', tone: 'bad', outcome: 'stopped', id: 'line-4' });
    part.apply({ kind: 'walk', to: 'notes' });
    part.apply({ kind: 'use', item: 'notes', line: null });
    settle();
    part.apply({ kind: 'walk', to: 'desk' });
    part.apply({ kind: 'use', item: 'desk', line: 'ls notes' });
    settle();
    part.apply({ kind: 'done', item: 'desk', result: 'todo.md' });
    settle();
    return made;
  }

  test('equal to the last changes nothing in sight', () => {
    const { part, scene, frame, anchors } = busy();
    const before = sight(scene);
    canvas.written = [];
    part.apply({ kind: 'boothSync', state: FULL });
    expect(sight(scene)).toEqual(before);
    // Nothing was drawn again: not the plaque, not the screen.
    expect(canvas.written).toEqual([]);
    expect(anchors().capsules.map((each) => each.id)).toEqual(['line-4']);
    expect(frame(16)).toBe(false);
  });

  test('that only adds a tool leaves the robot and the screen as they were', () => {
    const { part, scene, find } = busy();
    part.apply({ kind: 'boothSync', state: { ...FULL, tools: ['weather'] } });
    const before = sight(scene);
    const at = find('robot').position.clone();
    canvas.written = [];
    part.apply({ kind: 'boothSync', state: { ...FULL, tools: ['weather', 'easel'] } });
    expect(sight(scene)).toEqual(before);
    expect(find('robot').position).toEqual(at);
    expect(at.z).toBeCloseTo(-0.6);
    expect(canvas.written).toEqual([]);
  });

  test('that only confirms a sandbox that went in by its piece keeps the terminal', () => {
    const { part, settle } = room();
    part.apply({ kind: 'boothSync', state: { ...BUILT, sandboxName: 'my-agent' } });
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'in' });
    part.apply({ kind: 'use', item: 'desk', line: 'whoami' });
    settle();
    part.apply({ kind: 'done', item: 'desk', result: 'sandbox' });
    canvas.written = [];
    part.apply({
      kind: 'boothSync',
      state: { ...BUILT, sandboxName: 'my-agent', pieces: ['sandbox'], notesInside: true },
    });
    // Nothing is drawn again: the room showed that sandbox already.
    expect(words()).toEqual([]);
    // And what was run in it is still on the terminal, over the next command.
    part.apply({ kind: 'use', item: 'desk', line: 'ls' });
    settle();
    expect(words()).toEqual(
      expect.arrayContaining(['sandbox@my-agent', '$ whoami', 'sandbox', '$ ls']),
    );
  });

  test('the sandbox going in starts the terminal fresh, as a reload then would find it', () => {
    const { part, settle } = room();
    part.apply({ kind: 'boothSync', state: { ...BUILT, sandboxName: 'my-agent' } });
    // What the agent with no shell ran at the desk.
    part.apply({ kind: 'use', item: 'desk', line: 'cat todo.md' });
    settle();
    part.apply({ kind: 'done', item: 'desk', result: '- one' });
    canvas.written = [];
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'in' });
    expect(words()).toEqual(expect.arrayContaining(['sandbox@my-agent', '$ ']));
    expect(words()).not.toContain('$ cat todo.md');
    expect(words()).not.toContain('- one');
    // The same piece told again changes nothing.
    part.apply({ kind: 'use', item: 'desk', line: 'whoami' });
    settle();
    canvas.written = [];
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'in' });
    expect(words()).toEqual([]);
  });

  test('a picture asked for before the sandbox went in does not show on its terminal', async () => {
    const { part, settle } = room();
    part.apply({ kind: 'boothSync', state: { ...BUILT, sandboxName: 'my-agent' } });
    let arrive: (copy: HTMLCanvasElement) => void = () => {};
    vi.mocked(loadPicture).mockReturnValue(new Promise((resolve) => (arrive = resolve)));
    part.apply({
      kind: 'toolResult',
      tool: 'codelab',
      result: { kind: 'picture', url: '/api/workspace/plot.png', where: 'desk' },
    });
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'in' });
    arrive(document.createElement('canvas'));
    await Promise.resolve();
    await Promise.resolve();
    settle();
    expect(canvas.pictures).toEqual([]);
  });

  test('with the sandbox’s name, as the seal begins, leaves the robot where it stands', () => {
    const { part, find, settle } = room();
    part.apply({ kind: 'boothSync', state: BUILT });
    part.apply({ kind: 'walk', to: 'desk' });
    part.apply({ kind: 'use', item: 'desk', line: 'whoami' });
    settle();
    canvas.written = [];
    part.apply({ kind: 'boothSync', state: { ...BUILT, sandboxName: 'my-agent' } });
    expect(find('robot').position.z).toBeCloseTo(-0.6);
    // The screen is another shell's now: wiped.
    expect(words()).toContain('$ ');
    expect(words()).not.toContain('$ whoami');
  });

  test('of another agent starts the room over: the robot home, the screen wiped', () => {
    const { part, scene, find, frame, anchors } = busy();
    part.apply({ kind: 'think', lane: 'spark', on: true });
    part.apply({ kind: 'todo', lines: ['- one'] });
    canvas.written = [];
    const other = { ...FULL, homes: { spark: true, cloud: false }, sandboxName: 'other' };
    part.apply({ kind: 'boothSync', state: other });
    near(placeOf(find('robot')), ROBOT_HOME.x, FLOOR, ROBOT_HOME.z);
    expect(find('cloud').visible).toBe(false);
    expect(words()).toContain('sandbox@other');
    expect(words()).not.toContain('$ ls notes');
    expect(anchors().capsules).toEqual([]);
    expect(find('todo-page').visible).toBe(false);
    expect(find('notes-drawer').position.z).toBeCloseTo(0.29);
    // Nothing thinks, nothing is picked: Switchyard points at the Spark, and the room is still.
    expect(find('switchyard-arm').rotation.z).toBeCloseTo(-0.6);
    expect(frame(16)).toBe(false);
    // And the same again changes nothing.
    const before = sight(scene);
    part.apply({ kind: 'boothSync', state: other });
    expect(sight(scene)).toEqual(before);
  });

  test('of a room not built yet hides the agent, and wipes its screen', () => {
    const { part, find } = busy();
    canvas.written = [];
    part.apply({ kind: 'boothSync', state: EMPTY });
    expect(find('robot').visible).toBe(false);
    near(placeOf(find('robot')), ROBOT_HOME.x, FLOOR, ROBOT_HOME.z);
    expect(words()).toContain('$ ');
    expect(words()).not.toContain('$ ls notes');
  });

  test('during the cabinet’s flight stands it where the state has it', () => {
    for (const notesInside of [true, false]) {
      const { part, find, run, frame } = room();
      part.apply({ kind: 'boothSync', state: BUILT });
      part.apply({ kind: 'piece', piece: 'sandbox', state: 'in' });
      run(400);
      part.apply({
        kind: 'boothSync',
        state: { ...BUILT, pieces: ['sandbox'], notesInside },
      });
      const stands = notesInside ? CAB_IN : NOTES_CAB;
      near(placeOf(find('notes')), stands.x, stands.y, stands.z);
      expect(find('notes').scale.toArray()).toEqual([stands.s, stands.s, stands.s]);
      expect(frame(16), `inside ${notesInside}`).toBe(false);
    }
  });

  test('during the safe’s drop stands it at rest, or takes it away, as the state has it', () => {
    for (const sandbox of [true, false]) {
      const { part, find, run, frame } = room();
      part.apply({ kind: 'boothSync', state: BUILT });
      part.apply({ kind: 'piece', piece: 'sandbox', state: 'applying' });
      run(1750 * 3 + 300);
      expect(find('safe-body').position.y).toBeGreaterThan(0.5);
      part.apply({ kind: 'boothSync', state: sandbox ? SEALED : BUILT });
      expect(find('safe').visible).toBe(sandbox);
      expect(find('safe-body').position.y).toBe(0);
      expect(find('safe-body').scale.toArray()).toEqual([1, 1, 1]);
      run(2000);
      expect((find('safe-glow') as Sprite).material.opacity).toBe(0);
      expect(frame(16), `sandbox ${sandbox}`).toBe(false);
    }
  });

  test('before the provider’s pulse leaves the safe dark: it does not pulse later for a piece the snapshot brought', () => {
    for (const provider of [true, false]) {
      const { part, find, run, frame } = room();
      part.apply({ kind: 'boothSync', state: NO_PROVIDER });
      part.apply({ kind: 'piece', piece: 'provider', state: 'in' });
      run(300);
      part.apply({ kind: 'boothSync', state: provider ? FULL : NO_PROVIDER });
      expect(find('safe').visible).toBe(true);
      run(2000);
      expect((find('safe-glow') as Sprite).material.opacity).toBe(0);
      expect(frame(16), `provider ${provider}`).toBe(false);
    }
  });

  test('during a walk lets the same agent walk on, and puts another home', () => {
    const { part, find, run, frame } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    part.apply({ kind: 'walk', to: 'desk' });
    run(300);
    part.apply({ kind: 'boothSync', state: FULL });
    run(2000);
    expect(find('robot').position.z).toBeCloseTo(-0.6);

    part.apply({ kind: 'walk', to: 'door' });
    run(1200);
    part.apply({ kind: 'boothSync', state: { ...FULL, homes: { spark: true, cloud: false } } });
    near(placeOf(find('robot')), ROBOT_HOME.x, FLOOR, ROBOT_HOME.z);
    expect(frame(16)).toBe(false);

    // On the first leg of a way of two, round Switchyard: neither leg goes on.
    part.apply({ kind: 'walk', to: 'codelab' });
    run(400);
    part.apply({ kind: 'boothSync', state: FULL });
    near(placeOf(find('robot')), ROBOT_HOME.x, FLOOR, ROBOT_HOME.z);
    run(3000);
    near(placeOf(find('robot')), ROBOT_HOME.x, FLOOR, ROBOT_HOME.z);
    expect(frame(16)).toBe(false);
  });

  test('during a thought leaves the same agent thinking, and stops another’s', () => {
    const { part, find, run } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    const dark = glowOf(find('spark'));
    part.apply({ kind: 'think', lane: 'spark', on: true });
    run(100);
    part.apply({ kind: 'boothSync', state: FULL });
    run(100);
    expect(glowOf(find('spark'))).toBeGreaterThan(dark + 3);
    part.apply({ kind: 'boothSync', state: { ...FULL, built: false } });
    expect(glowOf(find('spark'))).toBeCloseTo(dark);
  });
});

describe('pictures that come out of order', () => {
  test('the one asked for last is the one that shows', async () => {
    const { part, settle } = room();
    part.apply({ kind: 'boothSync', state: FULL });
    const [older, newer] = [document.createElement('canvas'), document.createElement('canvas')];
    const arrive: ((copy: HTMLCanvasElement) => void)[] = [];
    vi.mocked(loadPicture).mockImplementation(
      () => new Promise((resolve) => arrive.push(resolve)),
    );
    for (const name of ['first.png', 'second.png']) {
      part.apply({
        kind: 'toolResult',
        tool: 'codelab',
        result: { kind: 'picture', url: `/api/workspace/${name}`, where: 'desk' },
      });
    }
    // The second comes first, and the first after it.
    arrive[1](newer);
    await Promise.resolve();
    await Promise.resolve();
    arrive[0](older);
    await Promise.resolve();
    await Promise.resolve();
    settle();
    expect(canvas.pictures).toContain(newer);
    expect(canvas.pictures).not.toContain(older);
    expect(words()).toContain('second.png');
    expect(words()).not.toContain('first.png');
  });
});

describe('a room that is disposed of', () => {
  test('while the Gateway and the safe drop in stops both where they are', () => {
    const { part, scene, tweens, run } = room();
    part.apply({ kind: 'boothSync', state: BUILT });
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'applying' });
    run(1750 * 3 + 200);
    part.apply({ kind: 'safe' });
    part.dispose();
    expect(scene.children).toEqual([]);
    expect(tweens.nextStart()).toBeNull();
    expect(tweens.update(performance.now() + 60_000)).toBe(false);
  });

  test('stops everything that moved, and shows no picture that comes after', async () => {
    const { part, scene, tweens, run, woken } = room();
    part.apply({ kind: 'boothSync', state: { ...NO_PROVIDER, pieces: [], notesInside: false } });
    let arrive: (copy: HTMLCanvasElement) => void = () => {};
    vi.mocked(loadPicture).mockReturnValue(new Promise((resolve) => (arrive = resolve)));
    // Mid-flight, mid-walk, with the sandbox's fourth beat and the provider's pulse still to
    // come, a picture on its way, and everything else that moves.
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'applying' });
    part.apply({ kind: 'piece', piece: 'sandbox', state: 'in' });
    part.apply({ kind: 'piece', piece: 'provider', state: 'in' });
    part.apply({ kind: 'walk', to: 'codelab' });
    part.apply({ kind: 'use', item: 'desk', line: 'python plot.py' });
    part.apply({ kind: 'capsule', via: 'tube', tone: 'ok', outcome: 'leaves', id: 'line-1' });
    part.apply({ kind: 'notes', to: 'dropbox' });
    part.apply({ kind: 'think', lane: 'spark', on: true });
    part.apply({ kind: 'pick', lane: 'cloud' });
    part.apply({ kind: 'todo', lines: ['- one'] });
    part.apply({ kind: 'mood', mood: 'happy' });
    part.apply({ kind: 'brainIn', colors: ['#76B900'] });
    part.apply({
      kind: 'toolResult',
      tool: 'codelab',
      result: { kind: 'picture', url: '/api/workspace/plot.png', where: 'desk' },
    });
    run(200);
    part.dispose();
    expect(scene.children).toEqual([]);
    // Nothing runs, and nothing waits to.
    expect(tweens.nextStart()).toBeNull();
    arrive(document.createElement('canvas'));
    await Promise.resolve();
    await Promise.resolve();
    expect(tweens.nextStart()).toBeNull();
    expect(canvas.pictures).toEqual([]);
    expect(woken).not.toHaveBeenCalled();
    expect(tweens.update(performance.now() + 60_000)).toBe(false);
  });
});
