import { Box3, type Mesh, type Object3D, Ray, Scene, Vector3 } from 'three';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { Tweens } from '../engine/tween';
import type { PartContext } from '../parts';
import { createBoothRoomPart } from '.';
import { buildFloor, buildMat, buildPedestal, floorPoint } from './floor';
import { CASE, FLOOR, FLOOR_EDGE, GY, PEDESTAL, ROBOT_HOME } from './layout';

// jsdom has no 2D canvas (test/setup.ts answers null), and the floor's boards, the rug and the
// plaque are drawn on canvases as they are made: here every canvas takes any call, draws nothing,
// and keeps the words written on it.
let written: string[];

function nothingDrawn(): unknown {
  const anything: unknown = new Proxy(() => anything, {
    get: (_target, key) => {
      if (key === Symbol.toPrimitive) return () => 0;
      if (key === 'then') return undefined;
      if (key === 'fillText') return (text: string) => written.push(text);
      return anything;
    },
    apply: () => anything,
    set: () => true,
  });
  return anything;
}

beforeEach(() => {
  written = [];
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    () => nothingDrawn() as RenderingContext,
  );
});

afterEach(() => {
  vi.restoreAllMocks();
});

// The box round every solid mesh under `root`: its soft shadow, which spreads past it, left out.
function solid(root: Object3D): Box3 {
  root.updateMatrixWorld(true);
  const box = new Box3();
  root.traverse((o) => {
    if ((o as Mesh).isMesh && o.userData.baseOp === undefined) box.expandByObject(o);
  });
  return box;
}

describe('what the booth room stands on', () => {
  test('the pedestal is the mockup’s block, on the mat, with its plaque on the front', () => {
    const { group } = buildPedestal();
    const box = solid(group);
    expect(box.min.y).toBeCloseTo(0);
    expect(box.max.y).toBeCloseTo(PEDESTAL.h);
    expect(box.max.x - box.min.x).toBeCloseTo(PEDESTAL.w);
    expect(box.min.z).toBeCloseTo(-PEDESTAL.d / 2);
    // The plaque stands a little proud of the front face.
    expect(box.max.z).toBeGreaterThan(PEDESTAL.d / 2);
    expect(box.max.z).toBeLessThan(PEDESTAL.d / 2 + 0.05);
  });

  test('the plaque names the agent, and the sandbox once there is one', () => {
    const { plaque } = buildPedestal();
    expect(written).toEqual(['YOUR AGENT', 'A deep agent, with no OpenShell']);
    written = [];
    plaque.draw('my-agent');
    expect(written).toEqual(['OPENSHELL SANDBOX', 'my-agent  ·  one agent, one room']);
    written = [];
    plaque.draw(null);
    expect(written).toEqual(['YOUR AGENT', 'A deep agent, with no OpenShell']);
  });

  test('the floor is the slab inside the glass’s base, with the robot’s rug at its home', () => {
    const [slab, rug] = buildFloor().children;
    const floor = solid(slab);
    expect(floor.max.y).toBeCloseTo(FLOOR);
    expect(floor.max.x).toBeCloseTo(FLOOR_EDGE.x);
    expect(floor.min.x).toBeCloseTo(-FLOOR_EDGE.x);
    expect(floor.max.z).toBeCloseTo(FLOOR_EDGE.z);
    expect(floor.max.x).toBeLessThan(CASE.w / 2);

    const felt = solid(rug);
    expect((felt.min.x + felt.max.x) / 2).toBeCloseTo(ROBOT_HOME.x);
    expect((felt.min.z + felt.max.z) / 2).toBeCloseTo(ROBOT_HOME.z);
    // A disc 1.05 across its radius, squeezed front to back, lying on the floor.
    expect(felt.max.x - felt.min.x).toBeCloseTo(2.1);
    expect(felt.max.z - felt.min.z).toBeCloseTo(2.1 * 0.8);
    expect(felt.min.y).toBeCloseTo(FLOOR);
    expect(felt.max.y).toBeCloseTo(FLOOR + 0.025);
  });

  test('the mat lies on the desk, under the pedestal and what stands outside the room', () => {
    const mat = solid(buildMat(null));
    expect(mat.max.y).toBeLessThan(GY + 0.01);
    expect(mat.max.y).toBeGreaterThan(0);
    expect(mat.max.x - mat.min.x).toBeGreaterThan(19.5);
    expect(mat.max.x - mat.min.x).toBeLessThan(19.7);
    expect(mat.min.x).toBeLessThan(-PEDESTAL.w / 2);
    expect(mat.max.x).toBeGreaterThan(5.5);
  });

  test('the room part puts them in the scene, GY up, and takes them out again', () => {
    const scene = new Scene();
    const ctx: PartContext = {
      scene,
      tweens: new Tweens(() => 0),
      reducedMotion: () => false,
      quality: () => 0,
      wake: () => {},
      ray: () => {
        throw new Error('no pointer in this test');
      },
      floorAt: () => null,
      onDragTool: () => {},
      onBeat: () => {},
    };
    const part = createBoothRoomPart(ctx);
    // The mat lies in the scene's own frame, and the room's group stands on it, GY up, with the
    // pedestal first in it and the floor on that. The room's objects stand on them
    // (objects.test.ts).
    scene.updateMatrixWorld(true);
    const [mat, root] = scene.children;
    expect(solid(mat).min.y).toBeCloseTo(0);
    expect(root.position.y).toBe(GY);
    const [pedestal, floor] = root.children;
    expect(solid(pedestal).max.y).toBeCloseTo(GY + PEDESTAL.h);
    expect(solid(floor).max.y).toBeCloseTo(GY + FLOOR + 0.025);
    part.dispose();
    expect(scene.children).toEqual([]);
  });
});

describe('the point of the floor under a ray', () => {
  const down = new Vector3(0, -1, 0);
  const over = (x: number, z: number) => new Ray(new Vector3(x, 10, z), down);

  test('is where the ray meets the floor, in the room’s frame', () => {
    expect(floorPoint(over(1.2, -0.5))).toEqual({ x: 1.2, z: -0.5 });
    // Aslant, as the camera sees it: the point is on the floor's top, GY + FLOOR up.
    const from = new Vector3(14.8, 14.5, 14.6);
    const to = new Vector3(-2, GY + FLOOR, 1.5);
    const point = floorPoint(new Ray(from, to.clone().sub(from).normalize()))!;
    expect(point.x).toBeCloseTo(-2);
    expect(point.z).toBeCloseTo(1.5);
  });

  test('is null past the floor’s edge, and for a ray that never comes down to it', () => {
    expect(floorPoint(over(FLOOR_EDGE.x - 0.001, FLOOR_EDGE.z - 0.001))).not.toBeNull();
    expect(floorPoint(over(FLOOR_EDGE.x + 0.001, 0))).toBeNull();
    expect(floorPoint(over(0, -FLOOR_EDGE.z - 0.001))).toBeNull();
    expect(floorPoint(new Ray(new Vector3(0, 10, 0), new Vector3(0, 1, 0)))).toBeNull();
    expect(floorPoint(new Ray(new Vector3(0, 10, 0), new Vector3(1, 0, 0)))).toBeNull();
  });
});
