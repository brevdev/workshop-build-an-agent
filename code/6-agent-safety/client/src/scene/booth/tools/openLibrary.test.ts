import { type Mesh, Vector3 } from 'three';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { alone, type Drawn, drawNothing } from '../../../test/boothTools';
import { M } from '../../materials';
import { TOOL_SLOTS } from '../layout';
import { buildOpenLibrary } from './openLibrary';

let drawn: Drawn;

beforeEach(() => {
  drawn = drawNothing();
});

afterEach(() => {
  vi.restoreAllMocks();
});

// How much floor the cart has round its middle: its slot's.
const FLOOR_R = TOOL_SLOTS.open_library.r;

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

describe('the library cart', () => {
  test('its strips light while the agent looks, and go dark as the answer comes', () => {
    const { tool, run, sparks } = alone(buildOpenLibrary);
    expect(tool.strips.emissiveIntensity).toBe(0);
    tool.use();
    run(250);
    expect(tool.strips.emissiveIntensity).toBeGreaterThan(0.2);
    expect(run(250)).toBe(true);
    // The glow is green. Lit, it shimmers a little, and never falls under three: bright
    // enough for the room's bloom to halo the shelves' edges.
    expect(tool.strips.emissive.getHexString()).toBe('76b900');
    const seen = new Set<number>();
    for (let i = 0; i < 40; i++) {
      run(10);
      seen.add(tool.strips.emissiveIntensity);
      expect(tool.strips.emissiveIntensity).toBeGreaterThanOrEqual(3);
      expect(tool.strips.emissiveIntensity).toBeLessThanOrEqual(6);
    }
    expect(seen.size).toBeGreaterThan(10);

    // The answer: a burst of sparks over the upper row, and the glow goes.
    tool.result({ kind: 'search' });
    expect(sparks.map((s) => s.n)).toEqual([10]);
    expect(sparks[0].at.y).toBeGreaterThan(0.7);
    expect(Math.abs(sparks[0].at.x)).toBeLessThan(0.1);
    run(350);
    expect(tool.strips.emissiveIntensity).toBeGreaterThan(0);
    // The call's end, which comes after its result, does not start the fade again.
    tool.idle();
    run(350);
    expect(tool.strips.emissiveIntensity).toBe(0);
    expect(run(20)).toBe(false);
  });

  test('a call that failed goes dark too, with no sparks and no book tipped out', () => {
    const { tool, run, sparks } = alone(buildOpenLibrary);
    tool.use();
    run(600);
    tool.idle();
    run(700);
    expect(tool.strips.emissiveIntensity).toBe(0);
    expect(sparks).toEqual([]);
    expect(tool.found.rotation.x).toBe(0);
    expect(run(20)).toBe(false);
  });

  test('an answer tips one book of the upper row out by its top, and a new look stands it back', () => {
    const { tool, run, frame } = alone(buildOpenLibrary);
    // As new, every book stands upright in its row.
    expect(tool.found.rotation.x).toBe(0);
    const book = tool.found.children[0] as Mesh;
    expect(tool.upper).toContain(book);
    expect(tool.upper.indexOf(book)).toBe(3);
    frame.updateMatrixWorld(true);
    const upright = book.getWorldPosition(new Vector3());
    tool.use();
    run(600);
    tool.result({ kind: 'search' });
    run(450);
    // Its top leans out to the front, its foot where it stood.
    expect(tool.found.rotation.x).toBeCloseTo(0.42);
    frame.updateMatrixWorld(true);
    const tipped = book.getWorldPosition(new Vector3());
    expect(tipped.z - upright.z).toBeGreaterThan(0.03);
    expect(tipped.x).toBeCloseTo(upright.x);
    const foot = tool.found.getWorldPosition(new Vector3());
    expect(foot.y).toBeCloseTo(0.52);
    // It is a green book, so that it reads against the shelf.
    expect(book.material).toBe(M.green);
    // It stays once the glow is gone, and through the call's end.
    tool.idle();
    run(800);
    expect(tool.found.rotation.x).toBeCloseTo(0.42);
    expect(tool.strips.emissiveIntensity).toBe(0);

    // A new look begins with the row whole, and its answer tips the book out again.
    tool.use();
    run(600);
    expect(tool.found.rotation.x).toBe(0);
    tool.result({ kind: 'search' });
    run(450);
    expect(tool.found.rotation.x).toBeCloseTo(0.42);

    // As new: dark and whole, at once.
    tool.use();
    run(300);
    tool.result({ kind: 'search' });
    tool.clear();
    expect(tool.found.rotation.x).toBe(0);
    expect(tool.strips.emissiveIntensity).toBe(0);
    expect(run(20)).toBe(false);
  });

  test('calls one after another, as the agent searches and then looks a book up: each lights the strips anew, and the last answer stays', () => {
    const { tool, run, sparks } = alone(buildOpenLibrary);
    for (let call = 1; call <= 3; call += 1) {
      tool.use();
      run(600);
      expect(tool.strips.emissiveIntensity, `call ${call}`).toBeGreaterThan(3);
      tool.result({ kind: 'search' });
      tool.idle();
      expect(sparks, `call ${call}`).toHaveLength(call);
      // The model thinks: the glow is gone, and the book stays out.
      run(2000);
      expect(tool.strips.emissiveIntensity, `call ${call}`).toBe(0);
      expect(tool.found.rotation.x, `call ${call}`).toBeCloseTo(0.42);
    }
    expect(run(20)).toBe(false);
  });

  test("another tool's result shows nothing on it", () => {
    const { tool, run, sparks } = alone(buildOpenLibrary);
    tool.use();
    run(600);
    tool.result({ kind: 'sent' });
    tool.result({ kind: 'weather', city: 'Berlin', reading: '8.6°C' });
    expect(sparks).toEqual([]);
    expect(tool.found.rotation.x).toBe(0);
    expect(tool.strips.emissiveIntensity).toBeGreaterThan(3);
  });

  test('an answer that comes once the strips are dark shows nothing; one in the same tick as its call shows', () => {
    const { tool, run, sparks } = alone(buildOpenLibrary);
    // With no call in sight, and long after one ended.
    tool.result({ kind: 'search' });
    tool.use();
    run(600);
    tool.idle();
    run(700);
    tool.result({ kind: 'search' });
    expect(sparks).toEqual([]);
    expect(tool.found.rotation.x).toBe(0);
    // The strips have not had a frame to light in: they are lighting, and that is enough.
    tool.use();
    tool.result({ kind: 'search' });
    expect(sparks.map((s) => s.n)).toEqual([10]);
    run(700);
    expect(tool.found.rotation.x).toBeCloseTo(0.42);
    expect(tool.strips.emissiveIntensity).toBe(0);
    expect(run(20)).toBe(false);
  });

  test('with calm motion nothing moves', () => {
    const { tool, run } = alone(buildOpenLibrary, true);
    tool.use();
    // Lit at once, and steady, at the middle of its shimmer.
    const lit = tool.strips.emissiveIntensity;
    expect(lit).toBeCloseTo(4.8);
    expect(run(100)).toBe(false);
    expect(tool.strips.emissiveIntensity).toBe(lit);
    // The answer's book is out at once, and the glow gone at once.
    tool.result({ kind: 'search' });
    expect(tool.found.rotation.x).toBe(0.42);
    expect(tool.strips.emissiveIntensity).toBe(0);
    expect(run(100)).toBe(false);
    // A new look stands it back at once; a call that failed is lit at once, dark at once.
    tool.use();
    expect(tool.found.rotation.x).toBe(0);
    tool.idle();
    expect(tool.strips.emissiveIntensity).toBe(0);
    expect(run(100)).toBe(false);
  });

  test('it stands within its floor', () => {
    const { tool, run, frame } = alone(buildOpenLibrary);
    const within = () => {
      const all = corners(frame);
      expect(all.length).toBeGreaterThan(100);
      // Nothing of it reaches past its slot's floor, or under it (to a rounding).
      expect(Math.max(...all.map((p) => Math.hypot(p.x, p.z)))).toBeLessThanOrEqual(FLOOR_R);
      expect(Math.min(...all.map((p) => p.y))).toBeGreaterThan(-1e-6);
      return Math.max(...all.map((p) => p.y));
    };
    // Its name stands 0.95 up, over its end boards.
    expect(tool.top.y).toBeCloseTo(0.95);
    const top = within();
    expect(top).toBeLessThanOrEqual(0.82);
    expect(top).toBeGreaterThan(0.75);
    // With its answer's book tipped out too.
    tool.use();
    run(600);
    tool.result({ kind: 'search' });
    run(450);
    expect(within()).toBe(top);
  });

  test('it is a cart with two shelves of books: four wheels, two end boards, a handle, and a row of books on each shelf, and wears no words', () => {
    const { tool, frame } = alone(buildOpenLibrary);
    frame.updateMatrixWorld(true);
    // Two rows of books, one over the other, each from the left end board to the right.
    expect(tool.upper).toHaveLength(9);
    expect(tool.lower).toHaveLength(8);
    const row = (books: Mesh[]) => books.map((book) => book.getWorldPosition(new Vector3()));
    const [upper, lower] = [row(tool.upper), row(tool.lower)];
    for (const [books, shelf] of [
      [upper, 0.52],
      [lower, 0.2],
    ] as const) {
      books.forEach((at, i) => {
        // Each stands on its shelf, after the one before it, between the end boards.
        expect(at.y, `book ${i}`).toBeGreaterThan(shelf + 0.07);
        expect(at.y, `book ${i}`).toBeLessThan(shelf + 0.12);
        if (i > 0) expect(at.x, `book ${i}`).toBeGreaterThan(books[i - 1].x + 0.04);
        expect(Math.abs(at.x), `book ${i}`).toBeLessThan(0.25);
      });
    }
    // The books are of several kinds: green, white, graphite and grey, in no two rows alike.
    const kinds = (books: Mesh[]) => new Set(books.map((book) => book.material));
    expect(kinds(tool.upper).size).toBeGreaterThanOrEqual(4);
    expect(kinds(tool.lower).size).toBeGreaterThanOrEqual(4);
    // The scene's own parts: white end boards, graphite shelves, rubber wheels, a chrome handle.
    const worn = new Map<unknown, number>();
    tool.group.traverse((o) => {
      const { material } = o as Mesh;
      if (material !== undefined) worn.set(material, (worn.get(material) ?? 0) + 1);
    });
    for (const material of [M.white, M.graphite, M.green, M.chrome, tool.strips]) {
      expect(worn.has(material)).toBe(true);
    }
    expect(worn.get(M.rubber)).toBe(4);
    expect(worn.get(tool.strips)).toBe(2);
    // It draws on no canvas: no letter, no name and no mark is written on it.
    expect(drawn.written).toEqual([]);
    expect(drawn.pictures).toEqual([]);
  });
});
