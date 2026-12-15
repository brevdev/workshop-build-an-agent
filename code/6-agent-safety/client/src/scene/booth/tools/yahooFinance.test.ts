import { type Mesh, Vector3 } from 'three';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { alone, type Drawn, drawNothing } from '../../../test/boothTools';
import { M } from '../../materials';
import { TOOL_SLOTS } from '../layout';
import { buildYahooFinance, TICKER_LINE } from './yahooFinance';

let drawn: Drawn;

beforeEach(() => {
  drawn = drawNothing();
});

afterEach(() => {
  vi.restoreAllMocks();
});

// How much floor the board has round its middle: its slot's.
const FLOOR_R = TOOL_SLOTS.yahoo_finance.r;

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

describe('the ticker board', () => {
  test('it comes alive while the agent asks, and comes to rest as the answer comes, its line lit to the end', () => {
    const { tool, run, sparks } = alone(buildYahooFinance);
    // At rest: its screen lit low, with the line as the board has it, and no answer on it.
    expect(tool.live()).toBe(0);
    expect(tool.answered()).toBe(false);
    expect(tool.screen.emissiveIntensity).toBeCloseTo(1.5);
    tool.use();
    run(200);
    expect(tool.live()).toBeGreaterThan(0.2);
    expect(run(200)).toBe(true);
    // Alive: its screen brighter, and still moving, as its point runs along the line.
    expect(tool.live()).toBe(1);
    expect(tool.screen.emissiveIntensity).toBeCloseTo(2.6);
    expect(run(500)).toBe(true);
    expect(tool.answered()).toBe(false);

    // The answer: a burst of sparks from the line's end, at the screen's upper right, and the
    // board comes to rest with its line lit.
    tool.result({ kind: 'search' });
    expect(tool.answered()).toBe(true);
    expect(sparks.map((s) => s.n)).toEqual([10]);
    expect(sparks[0].at.x).toBeGreaterThan(0.2);
    expect(sparks[0].at.y).toBeGreaterThan(0.98 + 0.08);
    run(350);
    expect(tool.live()).toBeGreaterThan(0);
    // The call's end, which comes after its result, does not start the fade again.
    tool.idle();
    run(350);
    expect(tool.live()).toBe(0);
    expect(tool.screen.emissiveIntensity).toBeCloseTo(1.5);
    expect(tool.answered()).toBe(true);
    expect(run(20)).toBe(false);
  });

  test('a call that failed comes to rest too, with no sparks and no line lit', () => {
    const { tool, run, sparks } = alone(buildYahooFinance);
    tool.use();
    run(600);
    tool.idle();
    run(700);
    expect(tool.live()).toBe(0);
    expect(sparks).toEqual([]);
    expect(tool.answered()).toBe(false);
    expect(run(20)).toBe(false);
  });

  test("an answer's light stays until the next ask, and a clear takes it away", () => {
    const { tool, run } = alone(buildYahooFinance);
    tool.use();
    run(600);
    tool.result({ kind: 'search' });
    tool.idle();
    run(2000);
    expect(tool.answered()).toBe(true);
    expect(tool.live()).toBe(0);
    // A new ask begins with the line as it is at rest, and its answer lights it again.
    tool.use();
    expect(tool.answered()).toBe(false);
    run(600);
    tool.result({ kind: 'search' });
    expect(tool.answered()).toBe(true);
    // As new: at rest and unlit, at once.
    tool.use();
    run(300);
    tool.result({ kind: 'search' });
    tool.clear();
    expect(tool.answered()).toBe(false);
    expect(tool.live()).toBe(0);
    expect(tool.screen.emissiveIntensity).toBeCloseTo(1.5);
    expect(run(20)).toBe(false);
  });

  test('calls one after another, as the agent asks for a price and then for its history: each brings the board alive anew, and the last answer stays', () => {
    const { tool, run, sparks } = alone(buildYahooFinance);
    for (let call = 1; call <= 3; call += 1) {
      tool.use();
      expect(tool.answered(), `call ${call}`).toBe(false);
      run(600);
      expect(tool.live(), `call ${call}`).toBe(1);
      tool.result({ kind: 'search' });
      tool.idle();
      expect(sparks, `call ${call}`).toHaveLength(call);
      run(2000);
      expect(tool.live(), `call ${call}`).toBe(0);
      expect(tool.answered(), `call ${call}`).toBe(true);
    }
    expect(run(20)).toBe(false);
  });

  test("another tool's result shows nothing on it", () => {
    const { tool, run, sparks } = alone(buildYahooFinance);
    tool.use();
    run(600);
    tool.result({ kind: 'sent' });
    tool.result({ kind: 'weather', city: 'Berlin', reading: '8.6°C' });
    expect(sparks).toEqual([]);
    expect(tool.answered()).toBe(false);
    expect(tool.live()).toBe(1);
  });

  test('an answer that comes once the board is at rest shows nothing; one in the same tick as its call shows', () => {
    const { tool, run, sparks } = alone(buildYahooFinance);
    tool.result({ kind: 'search' });
    tool.use();
    run(600);
    tool.idle();
    run(700);
    tool.result({ kind: 'search' });
    expect(sparks).toEqual([]);
    expect(tool.answered()).toBe(false);
    // The board has not had a frame to come alive in: it is coming alive, and that is enough.
    tool.use();
    tool.result({ kind: 'search' });
    expect(sparks.map((s) => s.n)).toEqual([10]);
    expect(tool.answered()).toBe(true);
    run(700);
    expect(tool.live()).toBe(0);
    expect(run(20)).toBe(false);
  });

  test('with calm motion nothing moves', () => {
    const { tool, run } = alone(buildYahooFinance, true);
    tool.use();
    // Alive at once, and steady: no point runs and no strip.
    expect(tool.live()).toBe(1);
    expect(tool.screen.emissiveIntensity).toBeCloseTo(2.6);
    expect(run(100)).toBe(false);
    // The answer's line is lit at once, and the board at rest at once.
    tool.result({ kind: 'search' });
    expect(tool.answered()).toBe(true);
    expect(tool.live()).toBe(0);
    expect(run(100)).toBe(false);
    // A call that failed: alive at once, at rest at once.
    tool.use();
    expect(tool.live()).toBe(1);
    tool.idle();
    expect(tool.live()).toBe(0);
    expect(tool.answered()).toBe(false);
    expect(run(100)).toBe(false);
  });

  test('it stands within its floor', () => {
    const { tool, run, frame } = alone(buildYahooFinance);
    const within = () => {
      const all = corners(frame);
      expect(all.length).toBeGreaterThan(100);
      // Nothing of it reaches past its slot's floor, or under it (to a rounding).
      expect(Math.max(...all.map((p) => Math.hypot(p.x, p.z)))).toBeLessThanOrEqual(FLOOR_R);
      expect(Math.min(...all.map((p) => p.y))).toBeGreaterThan(-1e-6);
      return Math.max(...all.map((p) => p.y));
    };
    // Its name stands 1.24 up, just over the board's top edge.
    expect(tool.top.y).toBeCloseTo(1.24);
    const top = within();
    expect(top).toBeLessThanOrEqual(1.24);
    expect(top).toBeGreaterThan(1.1);
    tool.use();
    run(600);
    tool.result({ kind: 'search' });
    expect(within()).toBe(top);
  });

  test('it is a board on a stand with a rising line, and wears no word and no number', () => {
    const { tool, run, frame } = alone(buildYahooFinance);
    frame.updateMatrixWorld(true);
    // The board is over the post, most of the way up, leaning back a little, its face to
    // whoever stands before it.
    const middle = tool.board.getWorldPosition(new Vector3());
    expect(middle.x).toBeCloseTo(0);
    expect(middle.y).toBeCloseTo(0.98);
    const out = new Vector3(0, 0, 1).transformDirection(tool.board.matrixWorld);
    expect(out.z).toBeGreaterThan(0.98);
    expect(out.y).toBeGreaterThan(0.05);
    expect(out.y).toBeLessThan(0.15);
    // The line rises: it ends higher than it starts, by more than half the screen, with a dip
    // after each climb, and runs from the left edge to the right.
    const ys = TICKER_LINE.map(([, y]) => y);
    const xs = TICKER_LINE.map(([x]) => x);
    expect(ys[0] - ys.at(-1)!).toBeGreaterThan(0.5);
    expect(Math.min(...ys)).toBe(ys.at(-1));
    expect(Math.max(...ys)).toBe(ys[0]);
    const dips = ys.slice(1).filter((y, i) => y > ys[i]).length;
    expect(dips).toBeGreaterThanOrEqual(3);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    expect(xs[0]).toBeLessThan(0.1);
    expect(xs.at(-1)).toBeGreaterThan(0.9);
    for (const [x, y] of TICKER_LINE) {
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(1);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(1);
    }
    // The scene's own parts: the tools' graphite foot and white post, a chrome joint, a
    // graphite case round the screen.
    const worn = new Set<unknown>();
    tool.group.traverse((o) => worn.add((o as Mesh).material));
    for (const material of [M.graphite, M.white, M.chrome, tool.screen]) {
      expect(worn.has(material)).toBe(true);
    }
    // Whatever it shows, at rest, alive or answered, it writes nothing: no price, no stock's
    // name and no company's mark.
    tool.use();
    run(700);
    tool.result({ kind: 'search' });
    run(800);
    expect(drawn.written).toEqual([]);
    expect(drawn.pictures).toEqual([]);
  });
});
