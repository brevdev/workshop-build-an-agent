import { type Mesh, type SphereGeometry, Vector3 } from 'three';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { alone, type Drawn, drawNothing } from '../../../test/boothTools';
import { M } from '../../materials';
import { TOOL_SLOTS } from '../layout';
import { buildWikipedia } from './wikipedia';

let drawn: Drawn;

beforeEach(() => {
  drawn = drawNothing();
});

afterEach(() => {
  vi.restoreAllMocks();
});

// How much floor the table has round its middle: its slot's.
const FLOOR_R = TOOL_SLOTS.wikipedia.r;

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

describe('the globe and its volumes', () => {
  test('its land lights and the globe turns while the agent looks, and both come to rest as the answer comes', () => {
    const { tool, run, sparks } = alone(buildWikipedia);
    expect(tool.land.emissiveIntensity).toBe(0);
    expect(tool.ball.rotation.y).toBe(0);
    tool.use();
    run(250);
    expect(tool.land.emissiveIntensity).toBeGreaterThan(0.2);
    expect(run(250)).toBe(true);
    // The glow is green, and at its full bright enough for the room's bloom to halo the ball.
    expect(tool.land.emissive.getHexString()).toBe('76b900');
    expect(tool.land.emissiveIntensity).toBeCloseTo(5);
    // Lit, it turns steadily: five radians a second, the same way all the time.
    const before = tool.ball.rotation.y;
    expect(before).toBeGreaterThan(0.5);
    run(1000);
    expect(tool.ball.rotation.y - before).toBeCloseTo(5, 1);

    // The answer: a burst of sparks from the globe's middle, and the glow goes as it runs down.
    tool.result({ kind: 'search' });
    expect(sparks.map((s) => s.n)).toEqual([10]);
    expect(sparks[0].at.x).toBeCloseTo(-0.12);
    expect(sparks[0].at.y).toBeCloseTo(0.67);
    run(450);
    expect(tool.land.emissiveIntensity).toBeGreaterThan(0);
    // The call's end, which comes after its result, does not start the fade again.
    tool.idle();
    run(450);
    expect(tool.land.emissiveIntensity).toBe(0);
    const stopped = tool.ball.rotation.y;
    expect(run(200)).toBe(false);
    expect(tool.ball.rotation.y).toBe(stopped);
  });

  test('a call that failed goes dark too, with no sparks and the row whole', () => {
    const { tool, run, sparks } = alone(buildWikipedia);
    tool.use();
    run(600);
    tool.idle();
    run(900);
    expect(tool.land.emissiveIntensity).toBe(0);
    expect(sparks).toEqual([]);
    expect(tool.ribbon.visible).toBe(false);
    expect(tool.volumes.map((volume) => volume.position.z)).toEqual([0, 0, 0, 0]);
    expect(run(20)).toBe(false);
  });

  test('an answer pulls one volume out with a green ribbon in it, and a new look pushes it back', () => {
    const { tool, run, frame } = alone(buildWikipedia);
    // As new, the row is whole and no ribbon shows.
    expect(tool.ribbon.visible).toBe(false);
    expect(tool.volumes).toHaveLength(4);
    tool.use();
    run(600);
    tool.result({ kind: 'search' });
    expect(tool.ribbon.visible).toBe(true);
    run(450);
    // The second volume from the globe stands out to the front, and no other.
    expect(tool.volumes.map((volume) => volume.position.z)).toEqual([0, 0.045, 0, 0]);
    // Its ribbon is green, and stands out of its top.
    expect(tool.ribbon.material).toBe(tool.ink);
    expect(tool.ink.color.getHexString()).toBe('76b900');
    frame.updateMatrixWorld(true);
    const ribbon = tool.ribbon.getWorldPosition(new Vector3());
    const volume = tool.volumes[1].getWorldPosition(new Vector3());
    expect(ribbon.y - volume.y).toBeGreaterThan(0.24 / 2);
    expect(ribbon.x).toBeCloseTo(volume.x);
    // It stays once the glow is gone, and through the call's end.
    tool.idle();
    run(1000);
    expect(tool.ribbon.visible).toBe(true);
    expect(tool.volumes[1].position.z).toBe(0.045);
    expect(tool.land.emissiveIntensity).toBe(0);

    // A new look begins with the row whole, and its answer pulls the volume out again.
    tool.use();
    expect(tool.ribbon.visible).toBe(false);
    run(600);
    expect(tool.volumes[1].position.z).toBe(0);
    tool.result({ kind: 'search' });
    run(450);
    expect(tool.volumes[1].position.z).toBe(0.045);

    // As new: dark, whole and at rest, at once.
    tool.use();
    run(300);
    tool.result({ kind: 'search' });
    tool.clear();
    expect(tool.ribbon.visible).toBe(false);
    expect(tool.volumes[1].position.z).toBe(0);
    expect(tool.land.emissiveIntensity).toBe(0);
    expect(tool.ball.rotation.y).toBe(0);
    expect(run(20)).toBe(false);
  });

  test('calls one after another, as the agent searches and then reads: each lights the globe anew, and the last answer stays', () => {
    const { tool, run, sparks } = alone(buildWikipedia);
    for (let call = 1; call <= 3; call += 1) {
      tool.use();
      expect(tool.ribbon.visible, `call ${call}`).toBe(false);
      run(600);
      expect(tool.land.emissiveIntensity, `call ${call}`).toBeGreaterThan(2);
      tool.result({ kind: 'search' });
      tool.idle();
      expect(tool.ribbon.visible, `call ${call}`).toBe(true);
      expect(sparks, `call ${call}`).toHaveLength(call);
      // The model thinks: the glow is gone, and the volume stays out.
      run(2000);
      expect(tool.land.emissiveIntensity, `call ${call}`).toBe(0);
      expect(tool.volumes[1].position.z, `call ${call}`).toBe(0.045);
    }
    // Back to back: the glow turns round where it is, and never jumps.
    tool.use();
    run(600);
    tool.result({ kind: 'search' });
    tool.idle();
    run(300);
    const fading = tool.land.emissiveIntensity;
    expect(fading).toBeGreaterThan(0);
    tool.use();
    run(10);
    expect(Math.abs(tool.land.emissiveIntensity - fading)).toBeLessThan(0.6);
    run(600);
    expect(tool.land.emissiveIntensity).toBeGreaterThan(2);
  });

  test("another tool's result shows nothing on it", () => {
    const { tool, run, sparks } = alone(buildWikipedia);
    tool.use();
    run(600);
    tool.result({ kind: 'sent' });
    tool.result({ kind: 'weather', city: 'Berlin', reading: '8.6°C' });
    expect(sparks).toEqual([]);
    expect(tool.ribbon.visible).toBe(false);
    expect(tool.land.emissiveIntensity).toBeGreaterThan(2);
  });

  test('an answer that comes once the globe is dark shows nothing; one in the same tick as its call shows', () => {
    const { tool, run, sparks } = alone(buildWikipedia);
    // With no call in sight, and long after one ended.
    tool.result({ kind: 'search' });
    tool.use();
    run(600);
    tool.idle();
    run(900);
    tool.result({ kind: 'search' });
    expect(sparks).toEqual([]);
    expect(tool.ribbon.visible).toBe(false);
    // The globe has not had a frame to light in: it is lighting, and that is enough.
    tool.use();
    tool.result({ kind: 'search' });
    expect(sparks.map((s) => s.n)).toEqual([10]);
    expect(tool.ribbon.visible).toBe(true);
    run(900);
    expect(tool.land.emissiveIntensity).toBe(0);
    expect(run(20)).toBe(false);
  });

  test('with calm motion nothing moves', () => {
    const { tool, run } = alone(buildWikipedia, true);
    tool.use();
    // Lit at once, and steady; the globe does not turn.
    expect(tool.land.emissiveIntensity).toBeCloseTo(5);
    expect(run(100)).toBe(false);
    expect(tool.ball.rotation.y).toBe(0);
    // The answer's volume is out at once, and the glow gone at once.
    tool.result({ kind: 'search' });
    expect(tool.ribbon.visible).toBe(true);
    expect(tool.volumes[1].position.z).toBe(0.045);
    expect(tool.land.emissiveIntensity).toBe(0);
    expect(run(100)).toBe(false);
    // A new look pushes it back at once; a call that failed is lit at once, dark at once.
    tool.use();
    expect(tool.volumes[1].position.z).toBe(0);
    tool.idle();
    expect(tool.land.emissiveIntensity).toBe(0);
    expect(run(100)).toBe(false);
  });

  test('it stands within its floor', () => {
    const { tool, run, frame } = alone(buildWikipedia);
    const within = () => {
      const all = corners(frame);
      expect(all.length).toBeGreaterThan(100);
      // Nothing of it reaches past its slot's floor, or under it (to a rounding).
      expect(Math.max(...all.map((p) => Math.hypot(p.x, p.z)))).toBeLessThanOrEqual(FLOOR_R);
      expect(Math.min(...all.map((p) => p.y))).toBeGreaterThan(-1e-6);
      return Math.max(...all.map((p) => p.y));
    };
    // It is low, to stand before the robot's rug without hiding the robot: its name stands 0.92
    // up, just over the globe's ring.
    expect(tool.top.y).toBeCloseTo(0.92);
    const top = within();
    expect(top).toBeLessThanOrEqual(0.92);
    expect(top).toBeGreaterThan(0.8);
    // With its answer's volume pulled out too, and the ribbon in it.
    tool.use();
    run(600);
    tool.result({ kind: 'search' });
    run(450);
    expect(within()).toBe(top);
  });

  test('it is a globe on a stand beside a row of volumes, on a low round table, and wears no words', () => {
    const { tool, frame } = alone(buildWikipedia);
    frame.updateMatrixWorld(true);
    // The ball is a ball, of the material that glows, held with its axis tipped.
    const ball = tool.ball.geometry as SphereGeometry;
    expect(ball.type).toBe('SphereGeometry');
    expect(ball.parameters.radius).toBeCloseTo(0.15);
    expect(tool.ball.material).toBe(tool.land);
    const up = new Vector3(0, 1, 0).transformDirection(tool.ball.matrixWorld);
    expect(up.y).toBeGreaterThan(0.85);
    expect(up.y).toBeLessThan(0.97);
    expect(up.x).toBeGreaterThan(0.25);
    // The volumes stand in a row to the right of the ball, one after another, green and white
    // by turns, all one height, their feet on the table.
    const middle = tool.ball.getWorldPosition(new Vector3());
    const row = tool.volumes.map((volume) => volume.getWorldPosition(new Vector3()));
    row.forEach((at, i) => {
      expect(at.x, `volume ${i}`).toBeGreaterThan(middle.x + 0.15);
      if (i > 0) expect(at.x - row[i - 1].x, `volume ${i}`).toBeCloseTo(0.056);
      expect(at.y, `volume ${i}`).toBeCloseTo(0.44 + 0.12);
      expect(at.z, `volume ${i}`).toBeCloseTo(0);
    });
    expect(tool.volumes.map((volume) => volume.material)).toEqual([
      M.green,
      M.white,
      M.green,
      M.white,
    ]);
    // The scene's own parts: the tools' graphite foot, the white table, chrome for the stand.
    const worn = new Set<unknown>();
    tool.group.traverse((o) => worn.add((o as Mesh).material));
    for (const material of [M.graphite, M.white, M.green, M.chrome, tool.land, tool.ink]) {
      expect(worn.has(material)).toBe(true);
    }
    // A globe's land and sea, and the lines of its grid: no letter, no name and no mark is
    // written on it.
    expect(drawn.written).toEqual([]);
    expect(drawn.pictures).toEqual([]);
  });
});
