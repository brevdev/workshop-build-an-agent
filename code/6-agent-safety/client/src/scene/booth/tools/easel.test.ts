import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { alone, type Drawn, drawNothing, loaded, picture } from '../../../test/boothTools';
import { loadPicture } from '../pictures';
import { buildEasel } from './easel';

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

describe('the easel', () => {
  test('its canvas is cleaned for the call, and the picture that comes back is painted on', async () => {
    const copy = picture(1024, 512);
    vi.mocked(loadPicture).mockResolvedValue(copy);
    const { tool, run, sparks, wake } = alone(buildEasel);
    expect(tool.painted()).toBe(0);
    tool.use();
    tool.result({ kind: 'picture', url: '/api/workspace/pictures/robot.svg', where: 'easel' });
    expect(loadPicture).toHaveBeenCalledWith('/api/workspace/pictures/robot.svg');
    expect(drawn.pictures).toEqual([]);
    await loaded();
    // The room's copy is drawn onto the easel's own canvas, and that onto its face as it is
    // painted: in sparks from the canvas's middle.
    expect(drawn.pictures).toContain(copy);
    expect(wake).toHaveBeenCalled();
    expect(sparks.map((s) => s.n)).toEqual([12]);
    expect(sparks[0].at.y).toBeGreaterThan(0.7);
    expect(tool.painted()).toBe(0);
    run(900);
    expect(tool.painted()).toBeCloseTo(0.5);
    expect(run(890)).toBe(true);
    run(10);
    expect(tool.painted()).toBe(1);
    expect(run(20)).toBe(false);

    // The next call starts from a clean canvas.
    tool.use();
    expect(tool.painted()).toBe(0);
  });

  test('a picture that is refused leaves the canvas clean', async () => {
    vi.mocked(loadPicture).mockResolvedValue(null);
    const { tool, run, sparks, wake } = alone(buildEasel);
    tool.use();
    tool.result({ kind: 'picture', url: '/api/workspace/pictures/tainted.svg', where: 'easel' });
    await loaded();
    expect(drawn.pictures).toEqual([]);
    expect(sparks).toEqual([]);
    expect(wake).not.toHaveBeenCalled();
    expect(tool.painted()).toBe(0);
    expect(run(20)).toBe(false);
  });

  test('a picture that comes back after the next call began is not painted', async () => {
    const late = picture(512, 416);
    vi.mocked(loadPicture).mockResolvedValue(late);
    const { tool, run } = alone(buildEasel);
    tool.use();
    tool.result({ kind: 'picture', url: '/api/workspace/pictures/one.svg', where: 'easel' });
    tool.use();
    await loaded();
    expect(drawn.pictures).not.toContain(late);
    expect(tool.painted()).toBe(0);
    expect(run(20)).toBe(false);
  });

  test('a picture for the desk is not the easel’s', () => {
    const { tool } = alone(buildEasel);
    tool.result({ kind: 'picture', url: '/api/workspace/sales.svg', where: 'desk' });
    expect(loadPicture).not.toHaveBeenCalled();
  });

  test('with calm motion the picture is there at once', async () => {
    const copy = picture(512, 416);
    vi.mocked(loadPicture).mockResolvedValue(copy);
    const { tool, run } = alone(buildEasel, true);
    tool.use();
    tool.result({ kind: 'picture', url: '/api/workspace/pictures/robot.svg', where: 'easel' });
    await loaded();
    expect(drawn.pictures).toContain(copy);
    expect(tool.painted()).toBe(1);
    expect(run(20)).toBe(false);
  });

  test('as new its canvas is clean, and a picture on its way is dropped', async () => {
    const copy = picture(512, 416);
    vi.mocked(loadPicture).mockResolvedValue(copy);
    const { tool, run } = alone(buildEasel);
    tool.result({ kind: 'picture', url: '/api/workspace/pictures/robot.svg', where: 'easel' });
    await loaded();
    run(900);
    tool.result({ kind: 'picture', url: '/api/workspace/pictures/two.svg', where: 'easel' });
    tool.clear();
    await loaded();
    expect(tool.painted()).toBe(0);
    expect(run(20)).toBe(false);
  });

  test('settle mid-painting leaves the whole picture on the canvas', async () => {
    vi.mocked(loadPicture).mockResolvedValue(picture(512, 416));
    const { tool, tweens, run } = alone(buildEasel);
    tool.use();
    tool.result({ kind: 'picture', url: '/api/workspace/pictures/robot.svg', where: 'easel' });
    await loaded();
    run(600);
    expect(tool.painted()).toBeLessThan(1);
    tweens.settle();
    expect(tool.painted()).toBe(1);
    expect(run(20)).toBe(false);
  });
});
