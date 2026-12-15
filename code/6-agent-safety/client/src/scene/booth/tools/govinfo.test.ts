import { type Mesh, Vector3 } from 'three';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { alone, drawNothing } from '../../../test/boothTools';
import { M } from '../../materials';
import { TOOL_SLOTS } from '../layout';
import { buildGovInfo } from './govinfo';

beforeEach(() => {
  drawNothing();
});

afterEach(() => {
  vi.restoreAllMocks();
});

// How much floor the lectern has round its middle: its slot's.
const FLOOR_R = TOOL_SLOTS.govinfo.r;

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

describe('the lectern', () => {
  test('its pages light while the agent looks, and go dark as the answer comes', () => {
    const { tool, run, sparks } = alone(buildGovInfo);
    expect(tool.pages.emissiveIntensity).toBe(0);
    expect(tool.pages.color.getHexString()).toBe('ffffff');
    tool.use();
    run(250);
    expect(tool.pages.emissiveIntensity).toBeGreaterThan(0.2);
    expect(run(250)).toBe(true);
    // The glow is green: its light, and the paper under it, which white would wash out.
    expect(tool.pages.emissive.getHexString()).toBe('76b900');
    expect(tool.pages.color.getHexString()).toBe('b8e15c');
    // Lit, the glow shimmers a little, and never falls under three: bright enough for the
    // room's bloom to halo the book, as the magnifier's lens, which is lit between three and
    // five.
    const seen = new Set<number>();
    for (let i = 0; i < 40; i++) {
      run(10);
      seen.add(tool.pages.emissiveIntensity);
      expect(tool.pages.emissiveIntensity).toBeGreaterThanOrEqual(3);
      expect(tool.pages.emissiveIntensity).toBeLessThanOrEqual(6);
    }
    expect(seen.size).toBeGreaterThan(10);

    // The answer: a burst of sparks over the open book, and the glow goes.
    tool.result({ kind: 'search' });
    expect(sparks.map((s) => s.n)).toEqual([10]);
    expect(sparks[0].at.y).toBeGreaterThan(0.85);
    expect(Math.hypot(sparks[0].at.x, sparks[0].at.z)).toBeLessThan(0.1);
    run(350);
    expect(tool.pages.emissiveIntensity).toBeGreaterThan(0);
    // The call's end, which comes after its result, does not start the fade again.
    tool.idle();
    run(350);
    expect(tool.pages.emissiveIntensity).toBe(0);
    expect(tool.pages.color.getHexString()).toBe('ffffff');
    expect(run(20)).toBe(false);
  });

  test('a call that failed goes dark too, with no sparks and a bare page', () => {
    const { tool, run, sparks } = alone(buildGovInfo);
    tool.use();
    run(600);
    tool.idle();
    run(700);
    expect(tool.pages.emissiveIntensity).toBe(0);
    expect(sparks).toEqual([]);
    expect(tool.lines.visible).toBe(false);
    expect(run(20)).toBe(false);
  });

  test('a result shows three lines, and a clear takes them away', () => {
    const { tool, run, frame } = alone(buildGovInfo);
    // As new, the book is bare.
    expect(tool.lines.visible).toBe(false);
    expect(tool.lines.children).toHaveLength(3);
    tool.use();
    run(600);
    tool.result({ kind: 'search' });
    expect(tool.lines.visible).toBe(true);
    // Three short green lines, one under another on the left page: left of the gutter, which
    // is the book's middle, each shorter than the page is wide.
    frame.updateMatrixWorld(true);
    const gutter = tool.book.getWorldPosition(new Vector3());
    const rows = tool.lines.children.map((line) => line.getWorldPosition(new Vector3()));
    for (const row of rows) {
      expect(row.x).toBeLessThan(gutter.x - 0.03);
      expect(row.x).toBeGreaterThan(gutter.x - 0.2);
    }
    expect(new Set(rows.map((row) => row.y.toFixed(3))).size).toBe(3);
    for (const line of tool.lines.children as Mesh[]) {
      expect(line.material).toBe(tool.ink);
      line.geometry.computeBoundingBox();
      const { min, max } = line.geometry.boundingBox!;
      expect(max.x - min.x).toBeLessThan(0.16);
      expect(max.x - min.x).toBeGreaterThan(0.06);
    }
    expect(tool.ink.color.getHexString()).toBe('76b900');
    // They stay once the glow is gone, and through the call's end.
    tool.idle();
    run(800);
    expect(tool.lines.visible).toBe(true);
    expect(tool.pages.emissiveIntensity).toBe(0);

    // A new look begins on a bare page, and its answer writes on it again.
    tool.use();
    expect(tool.lines.visible).toBe(false);
    run(600);
    tool.result({ kind: 'search' });
    expect(tool.lines.visible).toBe(true);

    // As new: dark and bare, at once.
    tool.use();
    run(300);
    tool.result({ kind: 'search' });
    tool.clear();
    expect(tool.lines.visible).toBe(false);
    expect(tool.pages.emissiveIntensity).toBe(0);
    expect(tool.pages.color.getHexString()).toBe('ffffff');
    expect(run(20)).toBe(false);
  });

  test('calls one after another, as the real agent makes them: each lights the pages anew, and the last answer stays written', () => {
    // A search, then three documents looked up, the model thinking between them; then the same
    // again with no pause at all: a call's end and the next call's start in one tick.
    const { tool, run, sparks } = alone(buildGovInfo);
    for (let call = 1; call <= 4; call += 1) {
      tool.use();
      // A new look is on a bare page, whatever the last answer wrote.
      expect(tool.lines.visible, `call ${call}`).toBe(false);
      run(600);
      expect(tool.pages.emissiveIntensity, `call ${call}`).toBeGreaterThan(0.5);
      tool.result({ kind: 'search' });
      tool.idle();
      expect(tool.lines.visible, `call ${call}`).toBe(true);
      expect(sparks, `call ${call}`).toHaveLength(call);
      // The model thinks: the glow is gone, and the answer stays on the page.
      run(2000);
      expect(tool.pages.emissiveIntensity, `call ${call}`).toBe(0);
      expect(tool.lines.visible, `call ${call}`).toBe(true);
    }
    // Back to back: the glow turns round where it is, and never jumps.
    tool.use();
    run(600);
    tool.result({ kind: 'search' });
    tool.idle();
    run(200);
    const fading = tool.pages.emissiveIntensity;
    expect(fading).toBeGreaterThan(0);
    tool.use();
    run(10);
    expect(Math.abs(tool.pages.emissiveIntensity - fading)).toBeLessThan(0.6);
    run(600);
    expect(tool.pages.emissiveIntensity).toBeGreaterThan(0.5);
    tool.result({ kind: 'search' });
    tool.idle();
    run(800);
    expect(tool.pages.emissiveIntensity).toBe(0);
    expect(tool.pages.color.getHexString()).toBe('ffffff');
    expect(tool.lines.visible).toBe(true);
    expect(sparks).toHaveLength(6);
    expect(run(20)).toBe(false);
  });

  test('calls that fail one after another, as the agent tries again with no key: the pages light and go dark each time, with nothing written', () => {
    const { tool, run, sparks } = alone(buildGovInfo);
    for (let call = 1; call <= 4; call += 1) {
      tool.use();
      run(400);
      expect(tool.pages.emissiveIntensity, `call ${call}`).toBeGreaterThan(0.5);
      tool.idle();
      run(1500);
      expect(tool.pages.emissiveIntensity, `call ${call}`).toBe(0);
      expect(tool.lines.visible, `call ${call}`).toBe(false);
    }
    expect(sparks).toEqual([]);
    expect(run(20)).toBe(false);
  });

  test("another tool's result shows nothing on it", () => {
    const { tool, run, sparks } = alone(buildGovInfo);
    tool.use();
    run(600);
    tool.result({ kind: 'sent' });
    tool.result({ kind: 'weather', city: 'Berlin', reading: '8.6°C' });
    expect(sparks).toEqual([]);
    expect(tool.lines.visible).toBe(false);
    expect(tool.pages.emissiveIntensity).toBeGreaterThan(0.5);
  });

  test('an answer that comes once the pages are dark shows nothing; one in the same tick as its call shows', () => {
    const { tool, run, sparks } = alone(buildGovInfo);
    // With no call in sight, and long after one ended.
    tool.result({ kind: 'search' });
    tool.use();
    run(600);
    tool.idle();
    run(700);
    tool.result({ kind: 'search' });
    expect(sparks).toEqual([]);
    expect(tool.lines.visible).toBe(false);
    // The pages have not had a frame to light in: they are lighting, and that is enough.
    tool.use();
    tool.result({ kind: 'search' });
    expect(sparks.map((s) => s.n)).toEqual([10]);
    expect(tool.lines.visible).toBe(true);
    run(700);
    expect(tool.pages.emissiveIntensity).toBe(0);
    expect(run(20)).toBe(false);
  });

  test('with calm motion nothing moves', () => {
    const { tool, run } = alone(buildGovInfo, true);
    tool.use();
    // Lit at once, and steady, at the middle of its shimmer.
    const lit = tool.pages.emissiveIntensity;
    expect(lit).toBeCloseTo(4.8);
    expect(run(100)).toBe(false);
    expect(tool.pages.emissiveIntensity).toBe(lit);
    // The answer is on the page at once, and the glow gone at once.
    tool.result({ kind: 'search' });
    expect(tool.lines.visible).toBe(true);
    expect(tool.pages.emissiveIntensity).toBe(0);
    expect(run(100)).toBe(false);
    // A call that failed: lit at once, dark at once.
    tool.use();
    expect(tool.pages.emissiveIntensity).toBe(lit);
    tool.idle();
    expect(tool.pages.emissiveIntensity).toBe(0);
    expect(run(100)).toBe(false);
  });

  test('it stands within its floor', () => {
    const { tool, run, frame } = alone(buildGovInfo);
    const within = () => {
      const all = corners(frame);
      expect(all.length).toBeGreaterThan(100);
      // Nothing of it reaches past its slot's floor, or under it (to a rounding).
      expect(Math.max(...all.map((p) => Math.hypot(p.x, p.z)))).toBeLessThanOrEqual(FLOOR_R);
      expect(Math.min(...all.map((p) => p.y))).toBeGreaterThan(-1e-6);
      return Math.max(...all.map((p) => p.y));
    };
    // Its name stands 1.05 up, just over the book's top edge.
    expect(tool.top.y).toBeCloseTo(1.05);
    const top = within();
    expect(top).toBeLessThanOrEqual(1.05);
    expect(top).toBeGreaterThan(0.93);
    // With its answer on the page too.
    tool.use();
    run(600);
    tool.result({ kind: 'search' });
    expect(within()).toBe(top);
  });

  test('it is a stand with an open book: a foot, a post, a slanted desk, a green cover, two white pages', () => {
    const { tool, frame } = alone(buildGovInfo);
    frame.updateMatrixWorld(true);
    // The desk is tipped to the front: the book's top edge is higher than its foot edge, and
    // its face is turned up and forward, to whoever stands before it.
    const up = new Vector3(0, 1, 0).transformDirection(tool.book.matrixWorld);
    expect(up.y).toBeGreaterThan(0.7);
    expect(up.z).toBeGreaterThan(0.4);
    expect(Math.abs(up.x)).toBeLessThan(1e-6);
    // The book's middle is over the post, most of the way up.
    const middle = tool.book.getWorldPosition(new Vector3());
    expect(middle.x).toBeCloseTo(0);
    expect(middle.y).toBeGreaterThan(0.8);
    expect(middle.y).toBeLessThan(1);
    // The scene's own parts: the tools' graphite and white, and the book's green cover.
    const worn = new Set<unknown>();
    tool.group.traverse((o) => worn.add((o as Mesh).material));
    for (const material of [M.graphite, M.white, M.green, tool.pages]) {
      expect(worn.has(material)).toBe(true);
    }
    // Two pages, one each side of the gutter, both of the material that glows.
    const pages: Mesh[] = [];
    tool.group.traverse((o) => {
      if ((o as Mesh).material === tool.pages) pages.push(o as Mesh);
    });
    expect(pages).toHaveLength(2);
    const sides = pages.map((page) => page.getWorldPosition(new Vector3()).x - middle.x);
    expect(Math.min(...sides)).toBeLessThan(-0.05);
    expect(Math.max(...sides)).toBeGreaterThan(0.05);
  });
});
