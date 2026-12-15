import { Vector3 } from 'three';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { alone, drawNothing, loaded, picture } from '../../../test/boothTools';
import { loadPicture } from '../pictures';
import { buildCodeLab, DESK_SCREEN } from './codelab';

// The room's pictures come from the backend: here each is what the test says came back.
vi.mock('../pictures', () => ({ loadPicture: vi.fn() }));

beforeEach(() => {
  drawNothing();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.mocked(loadPicture).mockReset();
});

describe('the code lab', () => {
  test('its flasks come to the boil while the agent’s code runs, and calm when it is done', () => {
    const { tool, run } = alone(buildCodeLab);
    expect(tool.liquid.emissiveIntensity).toBeCloseTo(1.6);
    expect(run(100)).toBe(false);
    expect(tool.bubbles.some((bubble) => bubble.visible)).toBe(false);

    tool.use();
    expect(run(400)).toBe(true);
    // Between 1.6 + 8 × 0.7 and 1.6 + 8, as the glow flickers; and the bubbles rise.
    expect(tool.liquid.emissiveIntensity).toBeGreaterThanOrEqual(7.2);
    expect(tool.liquid.emissiveIntensity).toBeLessThanOrEqual(9.6);
    expect(tool.bubbles.filter((bubble) => bubble.visible).length).toBeGreaterThan(9);
    const before = tool.bubbles.map((bubble) => bubble.position.y);
    run(50);
    expect(tool.bubbles.some((bubble, i) => bubble.position.y !== before[i])).toBe(true);

    // The run wrote no picture: it is done, and the flasks calm in 700 ms.
    tool.idle();
    run(700);
    expect(tool.liquid.emissiveIntensity).toBeCloseTo(1.6);
    expect(tool.bubbles.some((bubble) => bubble.visible)).toBe(false);
    expect(run(20)).toBe(false);
  });

  test('the chart flies to the desk in an orb, once its picture has come back', async () => {
    vi.mocked(loadPicture).mockResolvedValue(picture(640, 480));
    const { tool, run, sparks, wake, frame } = alone(buildCodeLab);
    tool.use();
    run(400);
    tool.result({ kind: 'picture', url: '/api/workspace/sales.svg', where: 'desk' });
    expect(loadPicture).toHaveBeenCalledWith('/api/workspace/sales.svg');
    // Until the picture is here nothing leaves the bench, and the call's end does not calm it.
    expect(tool.orb.visible).toBe(false);
    tool.idle();
    await loaded();
    expect(wake).toHaveBeenCalled();
    expect(tool.orb.visible).toBe(true);
    // The orb is the room's, not the bench's: it starts over the middle flask's mouth.
    expect(tool.orb.parent).toBe(frame);
    expect(tool.orb.position.toArray()).toEqual([0.02, 0.78, -0.04]);

    // Half way it is on its arc, which rises over the straight way between the two: 0.9 at the
    // curve's control point, so 1.8 × t × (1 - t) at t along it.
    run(550);
    const from = new Vector3(0.02, 0.78, -0.04);
    const t = (tool.orb.position.x - from.x) / (DESK_SCREEN.x - from.x);
    expect(t).toBeGreaterThan(0.3);
    expect(t).toBeLessThan(0.7);
    const straight = from.y + t * (DESK_SCREEN.y - from.y);
    expect(tool.orb.position.y).toBeCloseTo(straight + 1.8 * t * (1 - t));
    expect(tool.liquid.emissiveIntensity).toBeGreaterThan(7);
    // In 1100 ms it is at the desk's screen, and gone, in sparks; then the flasks calm.
    run(550);
    expect(tool.orb.visible).toBe(false);
    expect(tool.orb.position.distanceTo(DESK_SCREEN)).toBeCloseTo(0);
    expect(sparks).toEqual([{ n: 10, at: DESK_SCREEN }]);
    expect(run(690)).toBe(true);
    run(10);
    expect(tool.liquid.emissiveIntensity).toBeCloseTo(1.6);
    expect(run(20)).toBe(false);
  });

  test('the desk’s screen is where mockup 13 stands it', () => {
    // On the desk at (-0.35, 0.95, -1.45): the monitor's screen, 1.095 over the floor.
    expect(DESK_SCREEN.x).toBeCloseTo(-0.394, 3);
    expect(DESK_SCREEN.y).toBeCloseTo(0.95 + 1.095);
    expect(DESK_SCREEN.z).toBeCloseTo(-1.5103, 3);
  });

  test('a picture that is refused sends no orb: the flasks just calm', async () => {
    vi.mocked(loadPicture).mockResolvedValue(null);
    const { tool, run, sparks } = alone(buildCodeLab);
    tool.use();
    run(400);
    tool.result({ kind: 'picture', url: '/api/workspace/sales.svg', where: 'desk' });
    tool.idle();
    await loaded();
    expect(tool.orb.visible).toBe(false);
    run(700);
    expect(tool.liquid.emissiveIntensity).toBeCloseTo(1.6);
    expect(sparks).toEqual([]);
    expect(run(20)).toBe(false);
  });

  test('a picture for the easel is not the bench’s', () => {
    const { tool } = alone(buildCodeLab);
    tool.result({ kind: 'picture', url: '/api/workspace/pictures/robot.svg', where: 'easel' });
    tool.result({ kind: 'search' });
    expect(loadPicture).not.toHaveBeenCalled();
  });

  test('a picture that comes back after the bench was cleared flies nowhere', async () => {
    vi.mocked(loadPicture).mockResolvedValue(picture(640, 480));
    const { tool, run } = alone(buildCodeLab);
    tool.use();
    run(400);
    tool.result({ kind: 'picture', url: '/api/workspace/sales.svg', where: 'desk' });
    tool.clear();
    await loaded();
    expect(tool.orb.visible).toBe(false);
    expect(tool.liquid.emissiveIntensity).toBeCloseTo(1.6);
    expect(run(20)).toBe(false);
  });

  test('with calm motion the flasks glow, steady, and no orb flies', async () => {
    vi.mocked(loadPicture).mockResolvedValue(picture(640, 480));
    const { tool, run } = alone(buildCodeLab, true);
    tool.use();
    expect(tool.liquid.emissiveIntensity).toBeCloseTo(1.6 + 8 * 0.85);
    expect(run(100)).toBe(false);
    expect(tool.bubbles.some((bubble) => bubble.visible)).toBe(false);
    tool.result({ kind: 'picture', url: '/api/workspace/sales.svg', where: 'desk' });
    tool.idle();
    await loaded();
    expect(tool.orb.visible).toBe(false);
    expect(tool.liquid.emissiveIntensity).toBeCloseTo(1.6);
  });

  test('a second chart, asked for while the first is in the air, flies in its place', async () => {
    vi.mocked(loadPicture).mockResolvedValue(picture(640, 480));
    const { tool, run, sparks } = alone(buildCodeLab);
    tool.use();
    run(400);
    tool.result({ kind: 'picture', url: '/api/workspace/sales.svg', where: 'desk' });
    tool.idle();
    await loaded();
    run(800);
    const onItsWay = tool.orb.position.clone();

    // The next run's chart: the orb starts again from the bench.
    tool.use();
    tool.result({ kind: 'picture', url: '/api/workspace/costs.svg', where: 'desk' });
    tool.idle();
    await loaded();
    expect(tool.orb.visible).toBe(true);
    expect(tool.orb.position.toArray()).toEqual([0.02, 0.78, -0.04]);
    expect(tool.orb.position.distanceTo(onItsWay)).toBeGreaterThan(0.5);
    // When the first would have landed, the orb is still in the air, and nothing has landed.
    run(300);
    expect(tool.orb.visible).toBe(true);
    expect(sparks).toEqual([]);
    expect(tool.liquid.emissiveIntensity).toBeGreaterThan(7);
    // It lands once, 1100 ms after it left, and then the flasks calm.
    run(800);
    expect(tool.orb.visible).toBe(false);
    expect(sparks).toEqual([{ n: 10, at: DESK_SCREEN }]);
    run(700);
    expect(tool.liquid.emissiveIntensity).toBeCloseTo(1.6);
    expect(run(20)).toBe(false);
  });

  test('a second chart that is refused leaves the first to land as it would', async () => {
    vi.mocked(loadPicture).mockResolvedValueOnce(picture(640, 480)).mockResolvedValueOnce(null);
    const { tool, run, sparks } = alone(buildCodeLab);
    tool.use();
    run(400);
    tool.result({ kind: 'picture', url: '/api/workspace/sales.svg', where: 'desk' });
    tool.idle();
    await loaded();
    run(500);
    tool.use();
    tool.result({ kind: 'picture', url: '/api/workspace/tainted.svg', where: 'desk' });
    tool.idle();
    await loaded();
    // The first chart's orb flies on, over flasks that still boil, and lands in its sparks.
    run(500);
    expect(tool.orb.visible).toBe(true);
    expect(tool.liquid.emissiveIntensity).toBeGreaterThan(7);
    run(100);
    expect(tool.orb.visible).toBe(false);
    expect(sparks).toEqual([{ n: 10, at: DESK_SCREEN }]);
    run(700);
    expect(tool.liquid.emissiveIntensity).toBeCloseTo(1.6);
    expect(run(20)).toBe(false);
  });

  test('a call that starts while a chart is in the air keeps the flasks going when it lands', async () => {
    vi.mocked(loadPicture).mockResolvedValue(picture(640, 480));
    const { tool, run } = alone(buildCodeLab);
    tool.use();
    run(400);
    tool.result({ kind: 'picture', url: '/api/workspace/sales.svg', where: 'desk' });
    tool.idle();
    await loaded();
    run(500);
    // The agent runs more code before the first chart has landed.
    tool.use();
    run(600);
    expect(tool.orb.visible).toBe(false);
    run(1000);
    expect(tool.liquid.emissiveIntensity).toBeGreaterThan(7);
    expect(run(20)).toBe(true);
    // That call's own end calms them.
    tool.idle();
    run(700);
    expect(tool.liquid.emissiveIntensity).toBeCloseTo(1.6);
    expect(run(20)).toBe(false);
  });

  test('a chart that comes after its call’s end brings the flasks back to the boil for its flight', async () => {
    vi.mocked(loadPicture).mockResolvedValue(picture(640, 480));
    const { tool, run } = alone(buildCodeLab);
    tool.use();
    run(400);
    // The call's end comes before its result: the flasks start to calm, and the chart stops that.
    tool.idle();
    run(100);
    tool.result({ kind: 'picture', url: '/api/workspace/sales.svg', where: 'desk' });
    await loaded();
    expect(tool.orb.visible).toBe(true);
    run(900);
    expect(tool.liquid.emissiveIntensity).toBeGreaterThan(7);
    run(200);
    expect(tool.orb.visible).toBe(false);
    run(700);
    expect(tool.liquid.emissiveIntensity).toBeCloseTo(1.6);
    expect(run(20)).toBe(false);
  });

  test('settle mid-flight lands the chart and leaves the flasks calm', async () => {
    vi.mocked(loadPicture).mockResolvedValue(picture(640, 480));
    const { tool, tweens, run, sparks } = alone(buildCodeLab);
    tool.use();
    run(400);
    tool.result({ kind: 'picture', url: '/api/workspace/sales.svg', where: 'desk' });
    tool.idle();
    await loaded();
    run(500);
    tweens.settle();
    expect(tool.orb.visible).toBe(false);
    expect(sparks).toEqual([{ n: 10, at: DESK_SCREEN }]);
    expect(run(20)).toBe(false);
    expect(tool.liquid.emissiveIntensity).toBeCloseTo(1.6);
    expect(tool.bubbles.some((bubble) => bubble.visible)).toBe(false);
  });

  test('a call that starts and ends while a chart is in the air leaves the flasks calm after it lands', async () => {
    vi.mocked(loadPicture).mockResolvedValue(picture(640, 480));
    const { tool, run } = alone(buildCodeLab);
    tool.use();
    run(400);
    tool.result({ kind: 'picture', url: '/api/workspace/sales.svg', where: 'desk' });
    tool.idle();
    await loaded();
    run(300);
    // A second run, with no picture, begins and is done before the first chart has landed.
    tool.use();
    run(100);
    tool.idle();
    expect(tool.orb.visible).toBe(true);
    expect(tool.liquid.emissiveIntensity).toBeGreaterThan(7);
    // The orb lands, 1100 ms after it left, and with no call running the flasks calm.
    run(700);
    expect(tool.orb.visible).toBe(false);
    run(700);
    expect(tool.liquid.emissiveIntensity).toBeCloseTo(1.6);
    expect(run(20)).toBe(false);
    // And they stay calm.
    expect(run(5000)).toBe(false);
    expect(tool.liquid.emissiveIntensity).toBeCloseTo(1.6);
  });

  test('two calls that begin and end in one tick, the first with a chart, leave the flasks calm', async () => {
    vi.mocked(loadPicture).mockResolvedValue(picture(640, 480));
    const { tool, run } = alone(buildCodeLab);
    tool.use();
    tool.result({ kind: 'picture', url: '/api/workspace/sales.svg', where: 'desk' });
    tool.idle();
    tool.use();
    tool.idle();
    await loaded();
    expect(tool.orb.visible).toBe(true);
    run(1100);
    expect(tool.orb.visible).toBe(false);
    run(700);
    expect(tool.liquid.emissiveIntensity).toBeCloseTo(1.6);
    expect(run(20)).toBe(false);
    expect(run(5000)).toBe(false);
  });

  test('two calls that begin and end in one tick, the first with a picture that is refused, leave the flasks calm', async () => {
    vi.mocked(loadPicture).mockResolvedValue(null);
    const { tool, run } = alone(buildCodeLab);
    tool.use();
    tool.result({ kind: 'picture', url: '/api/workspace/tainted.svg', where: 'desk' });
    tool.idle();
    tool.use();
    tool.idle();
    await loaded();
    expect(tool.orb.visible).toBe(false);
    run(700);
    expect(tool.liquid.emissiveIntensity).toBeCloseTo(1.6);
    expect(run(20)).toBe(false);
    expect(run(5000)).toBe(false);
  });

  test('a chart that lands, or is refused, while its call still runs leaves the flasks to the call’s end', async () => {
    vi.mocked(loadPicture).mockResolvedValueOnce(picture(640, 480)).mockResolvedValueOnce(null);
    const { tool, run } = alone(buildCodeLab);
    tool.use();
    run(400);
    tool.result({ kind: 'picture', url: '/api/workspace/sales.svg', where: 'desk' });
    await loaded();
    run(1100);
    expect(tool.orb.visible).toBe(false);
    run(700);
    expect(tool.liquid.emissiveIntensity).toBeGreaterThan(7);
    tool.result({ kind: 'picture', url: '/api/workspace/tainted.svg', where: 'desk' });
    await loaded();
    run(700);
    expect(tool.liquid.emissiveIntensity).toBeGreaterThan(7);
    // The call's end calms them.
    tool.idle();
    run(700);
    expect(tool.liquid.emissiveIntensity).toBeCloseTo(1.6);
    expect(run(20)).toBe(false);
  });

  test('as new no call is running: a chart that comes to a bench cleared mid-call calms it as it lands', async () => {
    vi.mocked(loadPicture).mockResolvedValue(picture(640, 480));
    const { tool, run } = alone(buildCodeLab);
    tool.use();
    run(200);
    tool.clear();
    expect(tool.liquid.emissiveIntensity).toBeCloseTo(1.6);
    tool.result({ kind: 'picture', url: '/api/workspace/sales.svg', where: 'desk' });
    await loaded();
    run(1100);
    expect(tool.orb.visible).toBe(false);
    run(700);
    expect(tool.liquid.emissiveIntensity).toBeCloseTo(1.6);
    expect(run(20)).toBe(false);
  });
});
