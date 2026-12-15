import { type Mesh, Vector3 } from 'three';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { alone, type Drawn, drawNothing, loaded, picture } from '../../../test/boothTools';
import { M } from '../../materials';
import { TOOL_SLOTS } from '../layout';
import { loadPicture } from '../pictures';
import { buildChart, CHART_BARS } from './chart';

// The room's pictures come from the backend: here each is what the test says came back.
vi.mock('../pictures', () => ({ loadPicture: vi.fn() }));

let drawn: Drawn;

beforeEach(() => {
  drawn = drawNothing();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.mocked(loadPicture).mockReset();
});

// How much floor the whiteboard has round its middle: its slot's.
const FLOOR_R = TOOL_SLOTS.chart.r;
const CHART = '/api/workspace/charts/this-week-s-visitors-1793311800.svg';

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

describe('the whiteboard', () => {
  test('its board is wiped for the call, and the chart that comes back is drawn onto it from the left', async () => {
    const copy = picture(640, 400);
    vi.mocked(loadPicture).mockResolvedValue(copy);
    const { tool, run, sparks, wake } = alone(buildChart);
    // At rest it shows its own three bars.
    expect(tool.showing()).toBe('bars');
    tool.use();
    expect(tool.showing()).toBe('clean');
    tool.result({ kind: 'picture', url: CHART, where: 'chart' });
    expect(loadPicture).toHaveBeenCalledWith(CHART);
    expect(drawn.pictures).toEqual([]);
    // The call's end comes in the same tick as its result: the chart is on its way, and the
    // board stays clean for it.
    tool.idle();
    expect(tool.showing()).toBe('clean');
    await loaded();
    // The room's copy is drawn onto the board's own canvas, and that onto its face as the
    // marker crosses it: in sparks from the board's middle.
    expect(drawn.pictures).toContain(copy);
    expect(wake).toHaveBeenCalled();
    expect(tool.showing()).toBe('chart');
    expect(sparks.map((s) => s.n)).toEqual([12]);
    expect(sparks[0].at.y).toBeCloseTo(0.98);
    expect(tool.drawn()).toBe(0);
    run(750);
    expect(tool.drawn()).toBeCloseTo(0.5);
    expect(run(740)).toBe(true);
    run(10);
    expect(tool.drawn()).toBe(1);
    expect(run(20)).toBe(false);
    // It stays, through the model's thinking and its answer.
    run(3000);
    expect(tool.showing()).toBe('chart');
    expect(tool.drawn()).toBe(1);

    // The next call starts from a clean board.
    tool.use();
    expect(tool.showing()).toBe('clean');
    expect(tool.drawn()).toBe(0);
  });

  test('a call that draws nothing leaves the three bars again', () => {
    const { tool, run, sparks } = alone(buildChart);
    tool.use();
    expect(tool.showing()).toBe('clean');
    run(500);
    // The tool said why it could not draw: no chart comes, and the call ends.
    tool.idle();
    expect(tool.showing()).toBe('bars');
    expect(loadPicture).not.toHaveBeenCalled();
    expect(sparks).toEqual([]);
    expect(run(20)).toBe(false);
  });

  test('a chart that cannot be shown leaves the three bars again', async () => {
    vi.mocked(loadPicture).mockResolvedValue(null);
    const { tool, run, sparks } = alone(buildChart);
    tool.use();
    tool.result({ kind: 'picture', url: CHART, where: 'chart' });
    tool.idle();
    expect(tool.showing()).toBe('clean');
    await loaded();
    expect(drawn.pictures).toEqual([]);
    expect(sparks).toEqual([]);
    expect(tool.showing()).toBe('bars');
    expect(run(20)).toBe(false);
  });

  test('a chart that comes back after the next call began is not drawn', async () => {
    const late = picture(640, 400);
    vi.mocked(loadPicture).mockResolvedValue(late);
    const { tool, run } = alone(buildChart);
    tool.use();
    tool.result({ kind: 'picture', url: CHART, where: 'chart' });
    tool.use();
    await loaded();
    expect(drawn.pictures).not.toContain(late);
    expect(tool.showing()).toBe('clean');
    expect(run(20)).toBe(false);
  });

  test("a picture for the easel or the desk is not the whiteboard's, nor is another tool's result", () => {
    const { tool } = alone(buildChart);
    tool.use();
    tool.result({ kind: 'picture', url: '/api/workspace/pictures/robot.svg', where: 'easel' });
    tool.result({ kind: 'picture', url: '/api/workspace/sales.svg', where: 'desk' });
    tool.result({ kind: 'search' });
    expect(loadPicture).not.toHaveBeenCalled();
    expect(tool.showing()).toBe('clean');
  });

  test('with calm motion the chart is there at once', async () => {
    const copy = picture(640, 400);
    vi.mocked(loadPicture).mockResolvedValue(copy);
    const { tool, run } = alone(buildChart, true);
    tool.use();
    tool.result({ kind: 'picture', url: CHART, where: 'chart' });
    await loaded();
    expect(drawn.pictures).toContain(copy);
    expect(tool.drawn()).toBe(1);
    expect(run(20)).toBe(false);
  });

  test('as new its board shows the three bars, and a chart on its way is dropped', async () => {
    const copy = picture(640, 400);
    vi.mocked(loadPicture).mockResolvedValue(copy);
    const { tool, run } = alone(buildChart);
    tool.result({ kind: 'picture', url: CHART, where: 'chart' });
    await loaded();
    run(700);
    expect(tool.showing()).toBe('chart');
    tool.result({ kind: 'picture', url: '/api/workspace/charts/two.svg', where: 'chart' });
    tool.clear();
    await loaded();
    expect(tool.showing()).toBe('bars');
    expect(tool.drawn()).toBe(0);
    expect(run(20)).toBe(false);
  });

  test('settle mid-drawing leaves the whole chart on the board', async () => {
    vi.mocked(loadPicture).mockResolvedValue(picture(640, 400));
    const { tool, tweens, run } = alone(buildChart);
    tool.use();
    tool.result({ kind: 'picture', url: CHART, where: 'chart' });
    await loaded();
    run(500);
    expect(tool.drawn()).toBeLessThan(1);
    tweens.settle();
    expect(tool.drawn()).toBe(1);
    expect(run(20)).toBe(false);
  });

  test('it stands within its floor', async () => {
    vi.mocked(loadPicture).mockResolvedValue(picture(640, 400));
    const { tool, run, frame } = alone(buildChart);
    const within = () => {
      const all = corners(frame);
      expect(all.length).toBeGreaterThan(100);
      // Nothing of it reaches past its slot's floor, or under it (to a rounding).
      expect(Math.max(...all.map((p) => Math.hypot(p.x, p.z)))).toBeLessThanOrEqual(FLOOR_R);
      expect(Math.min(...all.map((p) => p.y))).toBeGreaterThan(-1e-6);
      return Math.max(...all.map((p) => p.y));
    };
    // Its name stands 1.3 up, over its posts.
    expect(tool.top.y).toBeCloseTo(1.3);
    const top = within();
    expect(top).toBeLessThanOrEqual(1.3);
    expect(top).toBeGreaterThan(1.15);
    // With a chart on it too.
    tool.use();
    tool.result({ kind: 'picture', url: CHART, where: 'chart' });
    await loaded();
    run(1600);
    expect(within()).toBe(top);
  });

  test('it is a whiteboard on wheels with three bars: two feet on four wheels, two posts, a white board in a frame, a tray with markers, and it wears no words', () => {
    const { tool, frame } = alone(buildChart);
    frame.updateMatrixWorld(true);
    // The board is upright, over the middle, its face to whoever stands before it.
    const middle = tool.board.getWorldPosition(new Vector3());
    expect(middle.x).toBeCloseTo(0);
    expect(middle.y).toBeCloseTo(0.98);
    const out = new Vector3(0, 0, 1).transformDirection(tool.board.matrixWorld);
    expect(out.z).toBeCloseTo(1);
    // Three bars, each taller than the one before, in NVIDIA's greens and no other colour.
    expect(CHART_BARS).toHaveLength(3);
    const tall = CHART_BARS.map(([share]) => share);
    expect(tall).toEqual([...tall].sort((a, b) => a - b));
    expect(new Set(tall).size).toBe(3);
    expect(Math.max(...tall)).toBeLessThanOrEqual(1);
    expect(CHART_BARS.map(([, green]) => green)).toEqual(['#8dc63f', '#76B900', '#5a8f00']);
    // The scene's own parts: four rubber wheels, two chrome posts, a white board in graphite.
    const worn = new Map<unknown, number>();
    tool.group.traverse((o) => {
      const { material } = o as Mesh;
      if (material !== undefined) worn.set(material, (worn.get(material) ?? 0) + 1);
    });
    expect(worn.get(M.rubber)).toBe(4);
    expect(worn.get(M.chrome)).toBe(2);
    for (const material of [M.white, M.graphite, M.green]) expect(worn.has(material)).toBe(true);
    // At rest it writes nothing: no word, no number and no mark, only its bars.
    expect(drawn.written).toEqual([]);
    expect(drawn.pictures).toEqual([]);
  });
});
