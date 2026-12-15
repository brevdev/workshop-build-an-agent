import { type LatheGeometry, type Mesh, Vector3 } from 'three';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { alone, type Drawn, drawNothing } from '../../../test/boothTools';
import { M } from '../../materials';
import { TOOL_SLOTS } from '../layout';
import { buildTheMet } from './theMet';

let drawn: Drawn;

beforeEach(() => {
  drawn = drawNothing();
});

afterEach(() => {
  vi.restoreAllMocks();
});

// How much floor the plinth has round its middle: its slot's.
const FLOOR_R = TOOL_SLOTS.the_met.r;

// Every corner of every mesh of the tool that is in sight, in the room's frame.
function corners(frame: ReturnType<typeof alone>['frame']): Vector3[] {
  frame.updateMatrixWorld(true);
  const found: Vector3[] = [];
  frame.traverseVisible((o) => {
    const mesh = o as Mesh;
    if (!mesh.isMesh) return;
    const at = mesh.geometry.getAttribute('position');
    for (let i = 0; i < at.count; i++) {
      found.push(new Vector3().fromBufferAttribute(at, i).applyMatrix4(mesh.matrixWorld));
    }
  });
  return found;
}

describe('the plinth and its vase', () => {
  test('at rest its lamp is white and its beam a faint haze; while the agent looks both are green and the band glows, and they go back as the answer comes', () => {
    const { tool, run, sparks } = alone(buildTheMet);
    // At rest: a museum's own white light, low, and no glow on the vase.
    expect(tool.band.emissiveIntensity).toBe(0);
    expect(tool.lens.emissive.getHexString()).toBe('ffffff');
    expect(tool.lens.emissiveIntensity).toBeCloseTo(1.4);
    expect(tool.beam.color.getHexString()).toBe('ffffff');
    expect(tool.beam.opacity).toBeCloseTo(0.09);
    tool.use();
    run(250);
    expect(tool.band.emissiveIntensity).toBeGreaterThan(0.2);
    run(250);
    // Lit: the band at its full, bright enough for the room's bloom to halo the vase, and the
    // lamp and its beam NVIDIA's green.
    expect(tool.band.emissive.getHexString()).toBe('76b900');
    expect(tool.band.emissiveIntensity).toBeCloseTo(5);
    expect(tool.lens.emissive.getHexString()).toBe('76b900');
    expect(tool.lens.emissiveIntensity).toBeCloseTo(5);
    expect(tool.beam.color.getHexString()).toBe('76b900');
    expect(tool.beam.opacity).toBeCloseTo(0.29);

    // The answer: a burst of sparks from the vase's belly, and the light goes back to rest.
    tool.result({ kind: 'search' });
    expect(sparks.map((s) => s.n)).toEqual([10]);
    expect(sparks[0].at.y).toBeCloseTo(0.51 + 0.22);
    expect(Math.hypot(sparks[0].at.x, sparks[0].at.z)).toBeLessThan(1e-6);
    run(350);
    expect(tool.band.emissiveIntensity).toBeGreaterThan(0);
    // The call's end, which comes after its result, does not start the fade again.
    tool.idle();
    run(350);
    expect(tool.band.emissiveIntensity).toBe(0);
    expect(tool.lens.emissive.getHexString()).toBe('ffffff');
    expect(tool.lens.emissiveIntensity).toBeCloseTo(1.4);
    expect(tool.beam.opacity).toBeCloseTo(0.09);
    expect(run(20)).toBe(false);
  });

  test('a call that failed goes back to rest too, with no sparks and a bare label', () => {
    const { tool, run, sparks } = alone(buildTheMet);
    tool.use();
    run(600);
    tool.idle();
    run(700);
    expect(tool.band.emissiveIntensity).toBe(0);
    expect(sparks).toEqual([]);
    expect(tool.lines.visible).toBe(false);
    expect(run(20)).toBe(false);
  });

  test('an answer writes two green lines on the label, and a clear takes them away', () => {
    const { tool, run, frame } = alone(buildTheMet);
    // As new, the label is bare.
    expect(tool.lines.visible).toBe(false);
    expect(tool.lines.children).toHaveLength(2);
    tool.use();
    run(600);
    tool.result({ kind: 'search' });
    expect(tool.lines.visible).toBe(true);
    // Two short green lines, one under the other, on the plinth's front, under the vase.
    frame.updateMatrixWorld(true);
    const rows = tool.lines.children.map((line) => line.getWorldPosition(new Vector3()));
    for (const row of rows) {
      expect(row.z).toBeGreaterThan(0.145);
      expect(row.y).toBeGreaterThan(0.25);
      expect(row.y).toBeLessThan(0.4);
      expect(Math.abs(row.x)).toBeLessThan(0.08);
    }
    expect(rows[0].y).toBeGreaterThan(rows[1].y);
    for (const line of tool.lines.children as Mesh[]) expect(line.material).toBe(tool.ink);
    expect(tool.ink.color.getHexString()).toBe('76b900');
    // They stay once the light is back at rest, and through the call's end.
    tool.idle();
    run(800);
    expect(tool.lines.visible).toBe(true);
    expect(tool.band.emissiveIntensity).toBe(0);

    // A new look begins on a bare label, and its answer writes on it again.
    tool.use();
    expect(tool.lines.visible).toBe(false);
    run(600);
    tool.result({ kind: 'search' });
    expect(tool.lines.visible).toBe(true);

    // As new: at rest and bare, at once.
    tool.use();
    run(300);
    tool.result({ kind: 'search' });
    tool.clear();
    expect(tool.lines.visible).toBe(false);
    expect(tool.band.emissiveIntensity).toBe(0);
    expect(tool.beam.opacity).toBeCloseTo(0.09);
    expect(run(20)).toBe(false);
  });

  test('calls one after another, as the agent searches and then looks at one object: each lights the vase anew, and the last answer stays', () => {
    const { tool, run, sparks } = alone(buildTheMet);
    for (let call = 1; call <= 3; call += 1) {
      tool.use();
      expect(tool.lines.visible, `call ${call}`).toBe(false);
      run(600);
      expect(tool.band.emissiveIntensity, `call ${call}`).toBeGreaterThan(2);
      tool.result({ kind: 'search' });
      tool.idle();
      expect(tool.lines.visible, `call ${call}`).toBe(true);
      expect(sparks, `call ${call}`).toHaveLength(call);
      run(2000);
      expect(tool.band.emissiveIntensity, `call ${call}`).toBe(0);
      expect(tool.lines.visible, `call ${call}`).toBe(true);
    }
    expect(run(20)).toBe(false);
  });

  test("another tool's result shows nothing on it", () => {
    const { tool, run, sparks } = alone(buildTheMet);
    tool.use();
    run(600);
    tool.result({ kind: 'sent' });
    tool.result({ kind: 'weather', city: 'Berlin', reading: '8.6°C' });
    expect(sparks).toEqual([]);
    expect(tool.lines.visible).toBe(false);
    expect(tool.band.emissiveIntensity).toBeGreaterThan(2);
  });

  test('an answer that comes once the light is at rest shows nothing; one in the same tick as its call shows', () => {
    const { tool, run, sparks } = alone(buildTheMet);
    tool.result({ kind: 'search' });
    tool.use();
    run(600);
    tool.idle();
    run(700);
    tool.result({ kind: 'search' });
    expect(sparks).toEqual([]);
    expect(tool.lines.visible).toBe(false);
    // The vase has not had a frame to light in: it is lighting, and that is enough.
    tool.use();
    tool.result({ kind: 'search' });
    expect(sparks.map((s) => s.n)).toEqual([10]);
    expect(tool.lines.visible).toBe(true);
    run(700);
    expect(tool.band.emissiveIntensity).toBe(0);
    expect(run(20)).toBe(false);
  });

  test('with calm motion nothing moves', () => {
    const { tool, run } = alone(buildTheMet, true);
    tool.use();
    // Lit at once, and steady.
    expect(tool.band.emissiveIntensity).toBeCloseTo(5);
    expect(tool.beam.opacity).toBeCloseTo(0.29);
    expect(run(100)).toBe(false);
    // The answer is on the label at once, and the light at rest at once.
    tool.result({ kind: 'search' });
    expect(tool.lines.visible).toBe(true);
    expect(tool.band.emissiveIntensity).toBe(0);
    expect(tool.beam.opacity).toBeCloseTo(0.09);
    expect(run(100)).toBe(false);
    // A call that failed: lit at once, at rest at once.
    tool.use();
    expect(tool.band.emissiveIntensity).toBeCloseTo(5);
    tool.idle();
    expect(tool.band.emissiveIntensity).toBe(0);
    expect(run(100)).toBe(false);
  });

  test('it stands within its floor', () => {
    const { tool, run, frame } = alone(buildTheMet);
    const within = () => {
      const all = corners(frame);
      expect(all.length).toBeGreaterThan(100);
      // Nothing of it reaches past its slot's floor, or under it (to a rounding).
      expect(Math.max(...all.map((p) => Math.hypot(p.x, p.z)))).toBeLessThanOrEqual(FLOOR_R);
      expect(Math.min(...all.map((p) => p.y))).toBeGreaterThan(-1e-6);
      return Math.max(...all.map((p) => p.y));
    };
    // Its name stands 1.17 up, over the lamp's post.
    expect(tool.top.y).toBeCloseTo(1.17);
    const top = within();
    expect(top).toBeLessThanOrEqual(1.12);
    expect(top).toBeGreaterThan(1.08);
    expect(top).toBeGreaterThan(1);
    // With its answer on the label too.
    tool.use();
    run(600);
    tool.result({ kind: 'search' });
    expect(within()).toBe(top);
  });

  test('it is a plinth with a vase under a lamp: a white plinth, a dark vase turned from one outline with a green band and two handles, a lamp over it, and it wears no words', () => {
    const { tool, frame } = alone(buildTheMet);
    frame.updateMatrixWorld(true);
    // The vase stands on the plinth's top, in its middle.
    const foot = tool.vase.getWorldPosition(new Vector3());
    expect(foot.x).toBeCloseTo(0);
    expect(foot.y).toBeCloseTo(0.51);
    expect(foot.z).toBeCloseTo(0);
    // Its body is turned from one outline, as a potter's is: narrow at its foot, full at its
    // belly, narrow again at its neck, and flared at its lip.
    const body = tool.vase.children[0] as Mesh;
    expect(body.geometry.type).toBe('LatheGeometry');
    expect(body.material).toBe(M.graphite);
    const outline = (body.geometry as LatheGeometry).parameters.points;
    const widest = Math.max(...outline.map((p) => p.x));
    const belly = outline.find((p) => p.x === widest)!;
    // It is as wide as the plinth's top lets it be, and most of the plinth's own height.
    expect(widest).toBeCloseTo(0.115);
    expect(widest * 2).toBeGreaterThan(0.29 * 0.75);
    expect(widest * 2).toBeLessThan(0.29);
    expect(belly.y).toBeGreaterThan(0.15);
    expect(belly.y).toBeLessThan(0.28);
    const neck = Math.min(...outline.filter((p) => p.y > belly.y).map((p) => p.x));
    expect(neck).toBeLessThan(widest * 0.45);
    expect(outline.at(-1)!.x).toBeGreaterThan(neck + 0.01);
    expect(outline.at(-1)!.y).toBeCloseTo(0.4);
    // The band is round its belly, of the material that glows; and it has a handle each side.
    const worn = new Map<unknown, Mesh[]>();
    tool.group.traverse((o) => {
      const mesh = o as Mesh;
      if (mesh.material === undefined) return;
      worn.set(mesh.material, [...(worn.get(mesh.material) ?? []), mesh]);
    });
    const [ring] = worn.get(tool.band)!;
    expect(ring.getWorldPosition(new Vector3()).y).toBeCloseTo(0.51 + 0.22);
    const handles = tool.vase.children.filter(
      (child) => (child as Mesh).geometry?.type === 'TorusGeometry' && child !== ring,
    );
    expect(handles.map((handle) => Math.sign(handle.position.x)).sort()).toEqual([-1, 1]);
    // The lamp is over the vase: its lens above the vase's lip, and its beam down to the plinth.
    const [glass] = worn.get(tool.lens)!;
    const lamp = glass.getWorldPosition(new Vector3());
    expect(lamp.y).toBeGreaterThan(0.51 + 0.4 + 0.05);
    // Its shade is green, so that it reads against the desk's white top behind it.
    expect(worn.get(M.green)!.some((mesh) => mesh.parent === glass.parent)).toBe(true);
    expect(Math.hypot(lamp.x, lamp.z)).toBeLessThan(0.06);
    const [cone] = worn.get(tool.beam)!;
    expect(cone.geometry.type).toBe('ConeGeometry');
    // The beam is a glow: out of the builder's picture, as the room's soft shadows are.
    expect(cone.userData.baseOp).toBeCloseTo(0.09);
    // The scene's own parts: a white plinth on a graphite foot, and graphite for the lamp's
    // post, as the desk's lamp has.
    for (const material of [M.white, M.graphite]) expect(worn.has(material)).toBe(true);
    // It draws on no canvas: no letter, no name and no mark is written on it.
    expect(drawn.written).toEqual([]);
    expect(drawn.pictures).toEqual([]);
  });
});
