import {
  type Mesh,
  type Object3D,
  Raycaster,
  type RingGeometry,
  Scene,
  type Sprite,
  Vector3,
} from 'three';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { alone, type Drawn, drawNothing, loaded, picture } from '../../test/boothTools';
import type { BoothRoomState, ToolId } from '../commands';
import { attachLookControls } from '../engine/controls';
import { Tweens } from '../engine/tween';
import type { PartContext } from '../parts';
import type { Anchor, Anchors } from '../world';
import { FLOOR, GY, TOOL_SLOTS } from './layout';
import { loadPicture } from './pictures';
import { facingYaw, freeSpot, originOf } from './slots';
import { createToolsPart } from './tools';
import { buildCalendar } from './tools/calendar';
import { buildEasel } from './tools/easel';
import { buildGovInfo } from './tools/govinfo';
import { buildMagnifier } from './tools/magnifier';
import { buildMailbox } from './tools/mailbox';
import { buildOpenLibrary } from './tools/openLibrary';
import { buildTheMet } from './tools/theMet';
import { buildWeather } from './tools/weather';
import { buildWikipedia } from './tools/wikipedia';
import { buildYahooFinance } from './tools/yahooFinance';

// The room's pictures come from the backend: here each is what the test says came back.
vi.mock('./pictures', () => ({ loadPicture: vi.fn() }));

let drawn: Drawn;

beforeEach(() => {
  drawn = drawNothing();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.mocked(loadPicture).mockReset();
});

const BOOTH: BoothRoomState = {
  built: false,
  tools: [],
  homes: { spark: true, cloud: false },
  switchyard: false,
  pieces: [],
  plates: [],
  lamp: 'off',
  notesInside: false,
  dropBox: 'absent',
  sandboxName: null,
};

// How high over its foot each tool's name stands (mockup 13's regItem).
const TOP: Record<ToolId, number> = {
  weather: 1.62,
  govinfo: 1.05,
  web_search: 1.3,
  wikipedia: 0.92,
  open_library: 0.95,
  the_met: 1.17,
  yahoo_finance: 1.24,
  chart: 1.3,
  calendar: 1.22,
  codelab: 1.05,
  easel: 1.5,
  email: 1.08,
};

// The tools part in a scene of its own, on a clock the test moves. The pointer is over the point
// of the floor that `over` names, and over the floor at all only while `onFloor` says so.
function room(calm = false) {
  const scene = new Scene();
  const clock = { now: 0 };
  const tweens = new Tweens(() => clock.now);
  // The dust and the sparks are timed by the page's clock, which is the world's: here, the test's.
  vi.spyOn(performance, 'now').mockImplementation(() => clock.now);
  const pointer = { over: { x: 0, z: 0 }, onFloor: true };
  const dragged = vi.fn();
  const wake = vi.fn();
  const ctx: PartContext = {
    scene,
    tweens,
    reducedMotion: () => calm,
    quality: () => 0,
    wake,
    // Straight down on the point the pointer is over.
    ray: () => {
      scene.updateMatrixWorld(true);
      return new Raycaster(new Vector3(pointer.over.x, 10, pointer.over.z), new Vector3(0, -1, 0));
    },
    floorAt: () => (pointer.onFloor ? pointer.over : null),
    onDragTool: dragged,
    onBeat: () => {},
  };
  const part = createToolsPart(ctx);

  // The clock moved on by `ms`, a frame every 10 ms. True while the part still moved at the end.
  function run(ms: number): boolean {
    let moving = false;
    for (let t = 0; t < ms; t += 10) {
      clock.now += 10;
      const tweening = tweens.update(clock.now);
      moving = part.update(clock.now, 10) || tweening;
    }
    return moving;
  }

  // Where each tool in the room has its name, in the scene's frame.
  function names(): Partial<Record<ToolId, Vector3>> {
    const hidden: Anchor = { x: 0, y: 0, visible: false };
    const into: Anchors = {
      door: hidden,
      robotHead: hidden,
      dropBox: null,
      objects: {},
      tools: {},
      plates: {},
      capsules: [],
    };
    const points: Vector3[] = [];
    // The world reports anchors after it has drawn a frame, which brings every matrix up to date.
    scene.updateMatrixWorld(true);
    // Each anchor's x is the place of its point among the points projected.
    part.anchors(into, (p) => ({ x: points.push(p.clone()) - 1, y: 0, visible: true }));
    const found: Partial<Record<ToolId, Vector3>> = {};
    for (const [id, anchor] of Object.entries(into.tools)) found[id as ToolId] = points[anchor.x];
    return found;
  }

  // How high a tool is over where it stands at rest.
  const lifted = (id: ToolId) => names()[id]!.y - (GY + FLOOR + TOP[id]);

  const meshes = (): Mesh[] => {
    const found: Mesh[] = [];
    scene.traverse((o) => {
      if ((o as Mesh).isMesh) found.push(o as Mesh);
    });
    return found;
  };
  // The ring on the floor.
  const ring = () => meshes().find((mesh) => mesh.geometry.type === 'RingGeometry' && shown(mesh))!;
  // Dust and sparks.
  const sprites = (): Sprite[] => {
    const found: Sprite[] = [];
    scene.traverse((o) => {
      if ((o as Sprite).isSprite && shown(o)) found.push(o as Sprite);
    });
    return found;
  };
  // The group a tool stands in, on the floor: the one at its place.
  const standing = (id: ToolId): Object3D => {
    const at = names()[id]!;
    const all: Object3D[] = [];
    scene.traverse((o) => void all.push(o));
    return all.find(
      (o) =>
        o.children.length > 0 &&
        Math.abs(o.position.x - at.x) < 1e-6 &&
        Math.abs(o.position.z - at.z) < 1e-6 &&
        Math.abs(o.position.y - FLOOR) < 0.03,
    )!;
  };

  return {
    scene,
    part,
    clock,
    tweens,
    pointer,
    dragged,
    wake,
    run,
    names,
    lifted,
    ring,
    sprites,
    standing,
  };
}

// Whether o is drawn: it and every group it is in.
function shown(o: Object3D): boolean {
  for (let at: Object3D | null = o; at !== null; at = at.parent) if (!at.visible) return false;
  return true;
}

const sync = (tools: ToolId[], built = false) =>
  ({ kind: 'boothSync', state: { ...BOOTH, tools, built } }) as const;

describe('the tools on the room’s floor', () => {
  test('a snapshot stands the agent’s tools at once, each on its free spot, facing the camera', () => {
    const { part, run, names, standing, sprites } = room();
    expect(names()).toEqual({});

    part.apply(sync(['weather', 'web_search', 'calendar']));
    expect(Object.keys(names()).sort()).toEqual(['calendar', 'weather', 'web_search']);
    for (const id of ['weather', 'web_search', 'calendar'] as const) {
      const at = names()[id]!;
      expect(at.x, id).toBeCloseTo(TOOL_SLOTS[id].x);
      expect(at.z, id).toBeCloseTo(TOOL_SLOTS[id].z);
      // On the floor, with nothing of a fall: the scene's frame is GY under the room's.
      expect(at.y, id).toBeCloseTo(GY + FLOOR + TOP[id]);
      expect(standing(id).rotation.y, id).toBeCloseTo(
        facingYaw(TOOL_SLOTS[id].x, TOOL_SLOTS[id].z),
      );
    }
    // Nothing fell, so no dust rose, and nothing moves.
    expect(sprites()).toEqual([]);
    expect(run(50)).toBe(false);

    // The next snapshot is the whole truth: the tools it lacks are gone at once.
    part.apply(sync(['easel']));
    expect(Object.keys(names())).toEqual(['easel']);
    expect(run(50)).toBe(false);
  });

  test('the ring stands at the free spot', () => {
    const { part, ring } = room();
    part.apply(sync(['weather']));
    expect(ring()).toBeUndefined();

    // A tool held over the floor: the ring is where it would stand, as wide as the floor it takes.
    part.apply({ kind: 'ring', tool: 'easel' });
    const spot = freeSpot('easel', ['weather']);
    expect(ring().position.x).toBeCloseTo(spot.x);
    expect(ring().position.z).toBeCloseTo(spot.z);
    expect(ring().position.y).toBeCloseTo(FLOOR + 0.012);
    const { innerRadius, outerRadius } = (ring().geometry as RingGeometry).parameters;
    expect([innerRadius, outerRadius]).toEqual([0.9, 1]);
    expect(ring().scale.x).toBeCloseTo(TOOL_SLOTS.easel.r);
    // It lies flat on the floor.
    expect(ring().rotation.x).toBeCloseTo(-Math.PI / 2);

    // For a tool that stands in the room, the ring is round where it stands.
    part.apply({ kind: 'ring', tool: 'weather' });
    expect(ring().position.x).toBeCloseTo(TOOL_SLOTS.weather.x);
    expect(ring().position.z).toBeCloseTo(TOOL_SLOTS.weather.z);
    expect(ring().scale.x).toBeCloseTo(TOOL_SLOTS.weather.r);

    part.apply({ kind: 'ring', tool: null });
    expect(ring()).toBeUndefined();
  });

  test('pick finds the tool under the pointer, and says how far along the ray it is', () => {
    const { scene, part } = room();
    part.apply(sync(['weather', 'calendar']));
    scene.updateMatrixWorld(true);
    const down = (x: number, z: number) =>
      new Raycaster(new Vector3(x, 10, z), new Vector3(0, -1, 0));

    const { x, z } = TOOL_SLOTS.calendar;
    const found = part.pick(down(x, z));
    expect(found).toMatchObject({ kind: 'tool', id: 'calendar' });
    // Its top is under 10 below where the ray starts, and over the floor.
    expect(found!.distance).toBeGreaterThan(10 - (GY + FLOOR + TOP.calendar));
    expect(found!.distance).toBeLessThan(10 - (GY + FLOOR));
    // The bare floor is no tool, and neither is one that is not in the room.
    expect(part.pick(down(0, 0))).toBeNull();
    expect(part.pick(down(TOOL_SLOTS.easel.x, TOOL_SLOTS.easel.z))).toBeNull();
  });

  test('a drag released off the floor reports removal', () => {
    const { part, pointer, dragged, run, names, lifted, ring } = room();
    part.apply(sync(['weather', 'calendar']));
    pointer.over = TOOL_SLOTS.weather;

    // The press is the tool's: the room does not turn.
    expect(part.grab!(100, 100)).toBe(true);
    expect(dragged).not.toHaveBeenCalled();

    // Past a tap's wobble the drag starts: the tool lifts 0.24 in 160 ms, in its place, with the
    // ring round it.
    part.drag!(110, 100);
    expect(dragged.mock.calls).toEqual([['weather', 'start', true]]);
    run(160);
    expect(lifted('weather')).toBeCloseTo(0.24);
    expect(lifted('calendar')).toBeCloseTo(0);
    expect(ring().position.x).toBeCloseTo(TOOL_SLOTS.weather.x);
    expect(ring().scale.x).toBeCloseTo(TOOL_SLOTS.weather.r);

    // Off the floor the tool is out of sight, and so is its ring: the page's chip follows the
    // pointer.
    pointer.onFloor = false;
    part.drag!(20, 100);
    expect(dragged.mock.calls.at(-1)).toEqual(['weather', 'move', false]);
    expect(names().weather).toBeUndefined();
    expect(ring()).toBeUndefined();

    // Let go there: the visitor took the tool out. Until the build says so it stands again.
    part.release!(20, 100, false);
    expect(dragged.mock.calls.at(-1)).toEqual(['weather', 'end', false]);
    expect(dragged).toHaveBeenCalledTimes(3);
    expect(lifted('weather')).toBeCloseTo(0);
    expect(ring()).toBeUndefined();
  });

  test('a drag released over the floor sets the tool back down', () => {
    const { part, pointer, dragged, run, lifted, ring } = room();
    part.apply(sync(['weather']));
    pointer.over = TOOL_SLOTS.weather;
    part.grab!(100, 100);
    part.drag!(110, 100);
    run(160);
    // Off the floor and back over it: the tool shows again, still held up.
    pointer.onFloor = false;
    part.drag!(20, 100);
    pointer.onFloor = true;
    part.drag!(120, 100);
    expect(dragged.mock.calls.at(-1)).toEqual(['weather', 'move', true]);
    expect(lifted('weather')).toBeCloseTo(0.24);

    part.release!(120, 100, false);
    expect(dragged.mock.calls.at(-1)).toEqual(['weather', 'end', true]);
    expect(ring()).toBeUndefined();
    // It settles back in 320 ms.
    run(160);
    expect(lifted('weather')).toBeGreaterThan(0);
    expect(lifted('weather')).toBeLessThan(0.24);
    run(160);
    expect(lifted('weather')).toBeCloseTo(0);
    expect(run(20)).toBe(false);
  });

  test('a tap on a tool drags nothing, and a press on the bare floor is not the tools’', () => {
    const { part, pointer, dragged, lifted } = room();
    part.apply(sync(['weather']));
    pointer.over = TOOL_SLOTS.weather;
    expect(part.grab!(100, 100)).toBe(true);
    part.release!(100, 100, false);
    expect(dragged).not.toHaveBeenCalled();
    expect(lifted('weather')).toBeCloseTo(0);

    pointer.over = { x: 0, z: 0 };
    expect(part.grab!(300, 300)).toBe(false);
    // What follows a press that was not taken moves nothing.
    part.drag!(310, 300);
    part.release!(310, 300, false);
    expect(dragged).not.toHaveBeenCalled();
  });

  test('the tools of a built agent stay where they are', () => {
    const { part, pointer, dragged } = room();
    part.apply(sync(['weather'], true));
    pointer.over = TOOL_SLOTS.weather;
    expect(part.grab!(100, 100)).toBe(false);
    expect(dragged).not.toHaveBeenCalled();
  });

  test('a drag under way when the agent is built ends with the tool in the room', () => {
    const { part, pointer, dragged, lifted, ring } = room();
    part.apply(sync(['weather']));
    pointer.over = TOOL_SLOTS.weather;
    part.grab!(100, 100);
    part.drag!(110, 100);
    part.apply(sync(['weather'], true));
    // The snapshot set it down, and what the pointer does next takes nothing out.
    expect(lifted('weather')).toBeCloseTo(0);
    pointer.onFloor = false;
    part.drag!(20, 100);
    part.release!(20, 100, false);
    expect(dragged.mock.calls).toEqual([
      ['weather', 'start', true],
      ['weather', 'end', true],
    ]);
    expect(ring()).toBeUndefined();
  });

  test('arrive drops each tool in turn', () => {
    const { part, run, names, lifted, sprites } = room();
    part.apply(sync([]));
    part.apply({ kind: 'arrive', tools: ['weather', 'web_search', 'calendar'] });

    // The first is over its place at once, 1.4 up; the others wait their turn, 250 ms apart.
    expect(Object.keys(names())).toEqual(['weather']);
    expect(lifted('weather')).toBeCloseTo(1.4);
    run(240);
    expect(Object.keys(names())).toEqual(['weather']);
    run(10);
    expect(Object.keys(names()).sort()).toEqual(['weather', 'web_search']);
    expect(names().web_search!.x).toBeCloseTo(TOOL_SLOTS.web_search.x);
    expect(lifted('web_search')).toBeCloseTo(1.4, 1);
    run(250);
    expect(Object.keys(names()).sort()).toEqual(['calendar', 'weather', 'web_search']);

    // In the end all three are down, on the floor, and nothing moves.
    run(3000);
    for (const id of ['weather', 'web_search', 'calendar'] as const) {
      expect(lifted(id), id).toBeCloseTo(0);
    }
    expect(sprites()).toEqual([]);
    expect(run(20)).toBe(false);
  });

  test('a tool falls for about 536 ms, lands in a puff of dust, bounces once and settles', () => {
    const { part, run, lifted, sprites, standing } = room();
    part.apply(sync([]));
    part.apply({ kind: 'arrive', tools: ['weather'] });
    // At 530 ms it is still in the air, stretched by its fall; at 540 it is down, in its dust.
    run(530);
    expect(lifted('weather')).toBeGreaterThan(0);
    expect(sprites()).toEqual([]);
    const body = standing('weather').children[0];
    expect(body.scale.y).toBeGreaterThan(1.07);
    run(10);
    expect(sprites().length).toBe(11 + 6);
    // The bounce, and the settle: 780 ms in all. The dust is gone soon after.
    run(200);
    expect(lifted('weather')).toBeGreaterThan(0.05);
    run(580);
    expect(lifted('weather')).toBeCloseTo(0);
    expect(body.scale.toArray()).toEqual([1, 1, 1]);
    run(1200);
    expect(sprites()).toEqual([]);
    expect(run(20)).toBe(false);
  });

  test('a tool already in the room does not arrive again', () => {
    const { part, run, names, lifted } = room();
    part.apply(sync(['weather']));
    part.apply({ kind: 'arrive', tools: ['weather', 'calendar', 'easel'] });
    // The weather station stays on the floor; the calendar is the first to come, and the easel
    // the next.
    expect(lifted('weather')).toBeCloseTo(0);
    expect(lifted('calendar')).toBeCloseTo(1.4);
    expect(names().easel).toBeUndefined();
    run(250);
    expect(lifted('easel')).toBeCloseTo(1.4);
    run(2000);
    expect(lifted('weather')).toBeCloseTo(0);
  });

  test('a snapshot lets the arrival of the tools it lists go on, and ends that of one it lacks', () => {
    const { part, run, names, lifted } = room();
    part.apply(sync([]));
    part.apply({ kind: 'arrive', tools: ['weather', 'calendar', 'easel'] });
    run(100);
    const falling = lifted('weather');
    expect(falling).toBeGreaterThan(1);
    expect(falling).toBeLessThan(1.4);

    // The snapshot names the weather station, which is falling, and the calendar, which waits
    // its turn: neither is cut short. The easel, which it lacks, does not come.
    part.apply(sync(['weather', 'calendar']));
    expect(lifted('weather')).toBeCloseTo(falling);
    expect(names().calendar).toBeUndefined();
    run(140);
    expect(names().calendar).toBeUndefined();
    run(10);
    expect(lifted('calendar')).toBeCloseTo(1.4);
    run(3000);
    expect(Object.keys(names()).sort()).toEqual(['calendar', 'weather']);
    expect(lifted('weather')).toBeCloseTo(0);
    expect(lifted('calendar')).toBeCloseTo(0);
    expect(run(20)).toBe(false);
  });

  test('with calm motion the tools are simply there', () => {
    const { part, run, names, lifted, sprites } = room(true);
    part.apply(sync([]));
    part.apply({ kind: 'arrive', tools: ['weather', 'web_search', 'calendar'] });
    expect(Object.keys(names()).sort()).toEqual(['calendar', 'weather', 'web_search']);
    for (const id of ['weather', 'web_search', 'calendar'] as const) {
      expect(lifted(id), id).toBeCloseTo(0);
    }
    expect(sprites()).toEqual([]);
    expect(run(20)).toBe(false);
  });

  test('settle ends an arrival with every tool on the floor', () => {
    const { part, tweens, run, names, lifted, sprites } = room();
    part.apply(sync([]));
    part.apply({ kind: 'arrive', tools: ['weather', 'web_search', 'calendar'] });
    run(100);
    // As the world settles: its tweens first, then each part.
    tweens.settle();
    part.settle();
    expect(Object.keys(names()).sort()).toEqual(['calendar', 'weather', 'web_search']);
    for (const id of ['weather', 'web_search', 'calendar'] as const) {
      expect(lifted(id), id).toBeCloseTo(0);
    }
    expect(sprites()).toEqual([]);
    expect(run(20)).toBe(false);
  });

  test('a call and its result reach the tool they name, in the room', async () => {
    const { part } = room();
    part.apply(sync(['weather']));
    drawn.written = [];
    part.apply({ kind: 'use', item: 'weather', line: 'get_weather(city="Berlin")' });
    part.apply({
      kind: 'toolResult',
      tool: 'weather',
      result: { kind: 'weather', city: 'Berlin', reading: '8.6°C, light drizzle' },
    });
    expect(drawn.written).toEqual(['BERLIN', '8.6°C', 'light drizzle']);

    // A tool that is not in the room hears nothing: no picture is asked for.
    part.apply({ kind: 'use', item: 'easel', line: null });
    part.apply({
      kind: 'toolResult',
      tool: 'easel',
      result: { kind: 'picture', url: '/api/workspace/pictures/robot.svg', where: 'easel' },
    });
    await loaded();
    expect(loadPicture).not.toHaveBeenCalled();
    // Nor do the room's own spots: the desk is the room part's.
    part.apply({ kind: 'use', item: 'desk', line: '$ ls' });
    part.apply({ kind: 'done', item: 'desk', result: null });
  });

  test("Chart's call, its chart and its end reach its whiteboard in the order the director sends them, and the chart is drawn on", async () => {
    const copy = picture(640, 400);
    vi.mocked(loadPicture).mockResolvedValue(copy);
    const { part, wake, run } = room();
    part.apply(sync(['chart', 'easel']));
    const url = '/api/workspace/charts/this-week-s-visitors-1793311800.svg';
    part.apply({ kind: 'use', item: 'chart', line: null });
    // The chart and the call's end come in one step: the end does not take the chart back.
    part.apply({
      kind: 'toolResult',
      tool: 'chart',
      result: { kind: 'picture', url, where: 'chart' },
    });
    part.apply({ kind: 'done', item: 'chart', result: null });
    await loaded();
    // It is asked for once, by the whiteboard alone: the easel beside it is not its place.
    expect(loadPicture).toHaveBeenCalledTimes(1);
    expect(loadPicture).toHaveBeenCalledWith(url);
    expect(drawn.pictures).toContain(copy);
    expect(wake).toHaveBeenCalled();
    // The marker crosses the board in a second and a half, and then the room is still.
    expect(run(1490)).toBe(true);
    run(10);
    expect(run(20)).toBe(false);
  });

  test('a call that ends with nothing to show brings its tool to rest', () => {
    const { part, run } = room();
    part.apply(sync(['web_search', 'codelab']));
    // The lens glows and the flasks bubble for as long as their calls run.
    part.apply({ kind: 'use', item: 'web_search', line: null });
    part.apply({ kind: 'use', item: 'codelab', line: null });
    expect(run(2000)).toBe(true);
    // A search that failed, and a run that wrote no picture: each is done, with no result.
    part.apply({ kind: 'done', item: 'web_search', result: null });
    expect(run(800)).toBe(true);
    part.apply({ kind: 'done', item: 'codelab', result: null });
    run(700);
    expect(run(20)).toBe(false);
  });

  test('a snapshot keeps what a result showed on a tool that stays, and brings its motion to rest', () => {
    const { part, run } = room();
    part.apply(sync(['weather', 'web_search']));
    part.apply({ kind: 'use', item: 'web_search', line: null });
    part.apply({
      kind: 'toolResult',
      tool: 'weather',
      result: { kind: 'weather', city: 'Berlin', reading: '8.6°C, light drizzle' },
    });
    run(600);
    drawn.written = [];
    // A snapshot as a change of mode sends one, or the take-home's still: the same tools.
    part.apply(sync(['weather', 'web_search'], true));
    // Nothing is drawn anew: the reading stays on the station's screen.
    expect(drawn.written).toEqual([]);
    // The lens, lit for a call, goes dark in its 700 ms.
    expect(run(690)).toBe(true);
    run(10);
    expect(run(20)).toBe(false);
  });

  test('a snapshot that drops a tool and brings it back shows it as new', () => {
    const { part, names } = room();
    part.apply(sync(['weather']));
    part.apply({
      kind: 'toolResult',
      tool: 'weather',
      result: { kind: 'weather', city: 'Berlin', reading: '8.6°C, light drizzle' },
    });
    part.apply(sync([]));
    expect(names()).toEqual({});
    drawn.written = [];
    part.apply(sync(['weather']));
    expect(drawn.written).toEqual(['', '--.-°C', 'no reading']);
  });

  test('a snapshot that drops a tool mid-call stops it, and a picture on its way to it is not shown', async () => {
    let arrives!: (copy: HTMLCanvasElement | null) => void;
    vi.mocked(loadPicture).mockReturnValue(
      new Promise((resolve) => {
        arrives = resolve;
      }),
    );
    const { part, tweens, wake, run, sprites } = room();
    part.apply(sync(['weather', 'codelab']));
    part.apply({ kind: 'use', item: 'weather', line: null });
    part.apply({ kind: 'use', item: 'codelab', line: null });
    part.apply({
      kind: 'toolResult',
      tool: 'codelab',
      result: { kind: 'picture', url: '/api/workspace/sales.svg', where: 'desk' },
    });
    run(100);
    part.apply(sync([]));
    // The cups and the flasks are off the scene's clock at once.
    expect(tweens.nextStart()).toBeNull();
    arrives(picture(640, 480));
    await loaded();
    expect(wake).not.toHaveBeenCalled();
    expect(sprites()).toEqual([]);
    expect(run(20)).toBe(false);
  });

  test('a snapshot mid-drag with the tool still listed leaves the drag alone', () => {
    const { part, pointer, dragged, run, lifted, ring } = room();
    part.apply(sync(['weather', 'calendar']));
    pointer.over = TOOL_SLOTS.weather;
    part.grab!(100, 100);
    part.drag!(110, 100);
    run(160);
    // The build's next snapshot, as another tool is added: the weather station stays, in the
    // build, so the visitor's hold on it goes on.
    part.apply(sync(['weather', 'calendar', 'easel']));
    expect(lifted('weather')).toBeCloseTo(0.24);
    expect(ring().position.x).toBeCloseTo(TOOL_SLOTS.weather.x);
    pointer.onFloor = false;
    part.drag!(20, 100);
    expect(dragged.mock.calls.at(-1)).toEqual(['weather', 'move', false]);
    part.release!(20, 100, false);
    expect(dragged.mock.calls.at(-1)).toEqual(['weather', 'end', false]);
  });

  test('a snapshot that drops the tool held ends the drag, and nothing is taken out by it', () => {
    const { part, pointer, dragged, names, ring } = room();
    part.apply(sync(['weather', 'calendar']));
    pointer.over = TOOL_SLOTS.weather;
    part.grab!(100, 100);
    part.drag!(110, 100);
    part.apply(sync(['calendar']));
    expect(names().weather).toBeUndefined();
    expect(ring()).toBeUndefined();
    pointer.onFloor = false;
    part.drag!(20, 100);
    part.release!(20, 100, false);
    expect(dragged.mock.calls).toEqual([
      ['weather', 'start', true],
      ['weather', 'end', true],
    ]);
  });

  test('with calm motion a held tool is up at once, and down at once', () => {
    const { part, pointer, lifted, run } = room(true);
    part.apply(sync(['weather']));
    pointer.over = TOOL_SLOTS.weather;
    part.grab!(100, 100);
    part.drag!(110, 100);
    expect(lifted('weather')).toBeCloseTo(0.24);
    expect(run(20)).toBe(false);
    part.release!(110, 100, false);
    expect(lifted('weather')).toBeCloseTo(0);
    expect(run(20)).toBe(false);
  });

  test('a drag whose pointer is lost over the floor puts the tool back', () => {
    const { part, pointer, dragged, run, lifted } = room();
    part.apply(sync(['weather']));
    pointer.over = TOOL_SLOTS.weather;
    part.grab!(100, 100);
    part.drag!(110, 100);
    run(160);
    part.release!(110, 100, true);
    expect(dragged.mock.calls.at(-1)).toEqual(['weather', 'end', true]);
    run(320);
    expect(lifted('weather')).toBeCloseTo(0);
  });

  test('a drag whose pointer is lost off the floor puts the tool back, and takes nothing out', () => {
    const { part, pointer, dragged, run, names, lifted, ring } = room();
    part.apply(sync(['weather']));
    pointer.over = TOOL_SLOTS.weather;
    part.grab!(100, 100);
    part.drag!(110, 100);
    run(160);
    pointer.onFloor = false;
    part.drag!(20, 100);
    expect(names().weather).toBeUndefined();

    // The pointer is cancelled where it is, over a panel: the tool is in the room again, where
    // it stood, and settles back from the visitor's hold in 320 ms.
    part.release!(20, 100, true);
    expect(dragged.mock.calls.at(-1)).toEqual(['weather', 'end', true]);
    expect(dragged).toHaveBeenCalledTimes(3);
    expect(names().weather!.x).toBeCloseTo(TOOL_SLOTS.weather.x);
    expect(lifted('weather')).toBeCloseTo(0.24);
    expect(ring()).toBeUndefined();
    run(160);
    expect(lifted('weather')).toBeGreaterThan(0);
    run(160);
    expect(lifted('weather')).toBeCloseTo(0);
    expect(run(20)).toBe(false);
  });

  test('the look switched off mid-drag puts the tool back', () => {
    const { part, pointer, dragged, run, names, lifted } = room();
    part.apply(sync(['weather']));
    // The hands on the canvas, as the world gives them to its parts.
    const canvas = document.createElement('canvas');
    document.body.append(canvas);
    const look = { turn: vi.fn(), pan: vi.fn(), zoom: vi.fn() };
    const controls = attachLookControls(canvas, look, {
      grab: (x, y) => part.grab!(x, y),
      drag: (x, y) => part.drag!(x, y),
      release: (x, y, lost) => part.release!(x, y, lost),
    });
    const send = (kind: string, x: number, y: number, buttons = 1) => {
      const event = new MouseEvent(kind, { bubbles: true, clientX: x, clientY: y, buttons });
      Object.defineProperty(event, 'pointerId', { value: 1 });
      Object.defineProperty(event, 'pointerType', { value: 'mouse' });
      canvas.dispatchEvent(event);
    };

    pointer.over = TOOL_SLOTS.weather;
    send('pointerdown', 100, 100);
    send('pointermove', 140, 100);
    expect(dragged.mock.calls).toEqual([['weather', 'start', true]]);
    pointer.onFloor = false;
    send('pointermove', 20, 100);
    expect(names().weather).toBeUndefined();

    // The chat is opened wide over the room: the look goes off, and the press with it.
    controls.setEnabled(false);
    expect(dragged.mock.calls.at(-1)).toEqual(['weather', 'end', true]);
    expect(names().weather).toBeDefined();
    run(320);
    expect(lifted('weather')).toBeCloseTo(0);
    // The room never turned.
    expect(look.turn).not.toHaveBeenCalled();
    controls.dispose();
    canvas.remove();
  });

  test('a tool taken out in sight goes in a puff, shrinking for 240 ms', () => {
    const { scene, part, run, names, sprites, standing } = room();
    part.apply(sync(['weather', 'calendar']));
    const slot = standing('weather');
    const body = slot.children[0];

    part.apply({ kind: 'leave', tool: 'weather' });
    // It is out of the room at once: it has no name, and the pointer does not find it.
    expect(Object.keys(names())).toEqual(['calendar']);
    scene.updateMatrixWorld(true);
    const { x, z } = TOOL_SLOTS.weather;
    expect(part.pick(new Raycaster(new Vector3(x, 10, z), new Vector3(0, -1, 0)))).toBeNull();
    // A small puff of dust, and it shrinks where it stood: by a quarter at half time.
    expect(sprites().length).toBe(8);
    expect(shown(slot)).toBe(true);
    run(120);
    expect(body.scale.toArray()).toEqual([0.75, 0.75, 0.75]);
    run(110);
    expect(shown(slot)).toBe(true);
    run(10);
    expect(shown(slot)).toBe(false);
    expect(body.scale.toArray()).toEqual([1, 1, 1]);
    // The calendar never moved; the dust is gone soon after.
    expect(names().calendar!.x).toBeCloseTo(TOOL_SLOTS.calendar.x);
    run(1200);
    expect(sprites()).toEqual([]);
    expect(run(20)).toBe(false);
  });

  test('with calm motion a tool taken out is gone at once', () => {
    const { part, run, names, sprites, standing } = room(true);
    part.apply(sync(['weather']));
    const slot = standing('weather');
    part.apply({ kind: 'leave', tool: 'weather' });
    expect(names()).toEqual({});
    expect(shown(slot)).toBe(false);
    expect(sprites()).toEqual([]);
    expect(run(20)).toBe(false);
  });

  test('settle mid-shrink leaves the tool gone', () => {
    const { part, tweens, run, names, sprites, standing } = room();
    part.apply(sync(['weather']));
    const slot = standing('weather');
    part.apply({ kind: 'leave', tool: 'weather' });
    run(100);
    tweens.settle();
    part.settle();
    expect(shown(slot)).toBe(false);
    expect(slot.children[0].scale.toArray()).toEqual([1, 1, 1]);
    expect(names()).toEqual({});
    expect(sprites()).toEqual([]);
    expect(run(20)).toBe(false);
  });

  test('a tool added again mid-shrink is in the room, whole', () => {
    const { part, run, names, lifted, standing } = room();
    part.apply(sync(['weather', 'calendar']));
    const weather = standing('weather');
    const calendar = standing('calendar');
    part.apply({
      kind: 'toolResult',
      tool: 'weather',
      result: { kind: 'weather', city: 'Berlin', reading: '8.6°C, light drizzle' },
    });

    // It arrives again, as a card dropped back on the floor brings it: it falls in, whole, and
    // as new.
    part.apply({ kind: 'leave', tool: 'weather' });
    run(100);
    drawn.written = [];
    part.apply({ kind: 'arrive', tools: ['weather'] });
    expect(drawn.written).toEqual(['', '--.-°C', 'no reading']);
    expect(lifted('weather')).toBeCloseTo(1.4);
    expect(weather.children[0].scale.toArray()).toEqual([1, 1, 1]);
    run(2000);
    expect(shown(weather)).toBe(true);
    expect(lifted('weather')).toBeCloseTo(0);
    expect(weather.children[0].scale.toArray()).toEqual([1, 1, 1]);

    // A snapshot names it again: it stands at once, whole, and the shrink's end does not hide it.
    part.apply({ kind: 'leave', tool: 'calendar' });
    run(100);
    part.apply(sync(['weather', 'calendar']));
    expect(calendar.children[0].scale.toArray()).toEqual([1, 1, 1]);
    expect(lifted('calendar')).toBeCloseTo(0);
    run(500);
    expect(shown(calendar)).toBe(true);
    expect(Object.keys(names()).sort()).toEqual(['calendar', 'weather']);
  });

  test('a snapshot without a tool that is shrinking away takes it out at once', () => {
    const { part, tweens, run, standing } = room();
    part.apply(sync(['weather']));
    const slot = standing('weather');
    part.apply({ kind: 'leave', tool: 'weather' });
    run(100);
    part.apply(sync([]));
    expect(shown(slot)).toBe(false);
    expect(slot.children[0].scale.toArray()).toEqual([1, 1, 1]);
    // Nothing of it is left on the clock.
    expect(tweens.nextStart()).toBeNull();
  });

  test('a leave for a tool that is not in the room does nothing', () => {
    const { part, run, names, sprites } = room();
    part.apply(sync(['weather']));
    part.apply({ kind: 'leave', tool: 'easel' });
    expect(Object.keys(names())).toEqual(['weather']);
    expect(sprites()).toEqual([]);
    expect(run(20)).toBe(false);
    // Nor for one that left already.
    part.apply({ kind: 'leave', tool: 'weather' });
    run(240);
    part.apply({ kind: 'leave', tool: 'weather' });
    expect(sprites().length).toBe(8);
  });

  test('a tool that waits its turn to arrive and is taken out never comes', () => {
    const { part, run, names } = room();
    part.apply(sync([]));
    part.apply({ kind: 'arrive', tools: ['weather', 'calendar', 'easel'] });
    part.apply({ kind: 'leave', tool: 'calendar' });
    run(3000);
    expect(Object.keys(names()).sort()).toEqual(['easel', 'weather']);
  });

  test('a tool taken out while it waited, and listed again, comes in its new turn and no sooner', () => {
    const { part, run, names, lifted } = room();
    part.apply(sync([]));
    // The calendar waits its turn, 250 ms after the weather station: taken out at 50 ms.
    part.apply({ kind: 'arrive', tools: ['weather', 'calendar'] });
    run(50);
    part.apply({ kind: 'leave', tool: 'calendar' });
    // At 100 ms it is listed again, after the easel: its turn is now at 350 ms.
    run(50);
    part.apply({ kind: 'arrive', tools: ['easel', 'calendar'] });
    run(150);
    expect(names().calendar).toBeUndefined();
    run(90);
    expect(names().calendar).toBeUndefined();
    run(10);
    expect(lifted('calendar')).toBeCloseTo(1.4);
    run(3000);
    expect(Object.keys(names()).sort()).toEqual(['calendar', 'easel', 'weather']);
    expect(run(20)).toBe(false);
  });

  test('a tool that waits its turn and is listed again takes the turn the later arrival gives it', () => {
    const { part, run, names, lifted } = room();
    part.apply(sync([]));
    // The easel's turn is 500 ms after the weather station.
    part.apply({ kind: 'arrive', tools: ['weather', 'calendar', 'easel'] });
    run(100);
    // Listed again at 100 ms, after the Code lab: its turn is now at 350 ms, and its only one.
    part.apply({ kind: 'arrive', tools: ['codelab', 'easel'] });
    run(240);
    expect(names().easel).toBeUndefined();
    run(10);
    expect(lifted('easel')).toBeCloseTo(1.4);
    const falling = () => lifted('easel');
    run(140);
    expect(falling()).toBeLessThan(1.4);
    // Its first turn, at 500 ms, does not start its fall again.
    const before = falling();
    run(10);
    expect(falling()).toBeLessThan(before);
    run(3000);
    expect(Object.keys(names()).sort()).toEqual(['calendar', 'codelab', 'easel', 'weather']);
    expect(lifted('easel')).toBeCloseTo(0);
    expect(run(20)).toBe(false);
  });

  test('a picture that comes back while its tool is shrinking away is not shown', async () => {
    let arrives!: (copy: HTMLCanvasElement | null) => void;
    vi.mocked(loadPicture).mockReturnValue(
      new Promise((resolve) => {
        arrives = resolve;
      }),
    );
    const { part, wake, run, sprites } = room();
    part.apply(sync(['easel', 'codelab']));
    part.apply({ kind: 'use', item: 'easel', line: null });
    part.apply({ kind: 'use', item: 'codelab', line: null });
    part.apply({
      kind: 'toolResult',
      tool: 'easel',
      result: { kind: 'picture', url: '/api/workspace/pictures/robot.svg', where: 'easel' },
    });
    part.apply({
      kind: 'toolResult',
      tool: 'codelab',
      result: { kind: 'picture', url: '/api/workspace/sales.svg', where: 'desk' },
    });
    run(100);
    part.apply({ kind: 'leave', tool: 'easel' });
    part.apply({ kind: 'leave', tool: 'codelab' });
    expect(sprites().length).toBe(8 + 8);

    // The pictures come back 100 ms into the shrink: nothing is painted, no sparks rise from the
    // easel, and no orb leaves the bench. Only the two puffs of dust are in the air.
    run(100);
    arrives(picture(640, 480));
    await loaded();
    run(10);
    expect(drawn.pictures).toEqual([]);
    expect(wake).not.toHaveBeenCalled();
    expect(sprites().length).toBe(8 + 8);
    run(2000);
    expect(sprites()).toEqual([]);
    expect(run(20)).toBe(false);
  });

  test('a tool taken out while it is held ends the drag, and its ring', () => {
    const { part, pointer, dragged, run, ring } = room();
    part.apply(sync(['weather']));
    pointer.over = TOOL_SLOTS.weather;
    part.grab!(100, 100);
    part.drag!(110, 100);
    run(160);
    expect(ring()).toBeDefined();

    part.apply({ kind: 'leave', tool: 'weather' });
    expect(ring()).toBeUndefined();
    pointer.onFloor = false;
    part.drag!(20, 100);
    part.release!(20, 100, false);
    // The host hears the drag end, with nothing for it to take out.
    expect(dragged.mock.calls).toEqual([
      ['weather', 'start', true],
      ['weather', 'end', true],
    ]);
  });

  test('a tool taken out mid-call comes to rest, and comes back as new', () => {
    const { part, tweens, run } = room();
    part.apply(sync(['weather', 'web_search', 'codelab']));
    part.apply({ kind: 'use', item: 'weather', line: null });
    part.apply({ kind: 'use', item: 'web_search', line: null });
    part.apply({ kind: 'use', item: 'codelab', line: null });
    part.apply({
      kind: 'toolResult',
      tool: 'weather',
      result: { kind: 'weather', city: 'Berlin', reading: '8.6°C, light drizzle' },
    });
    run(300);
    for (const tool of ['weather', 'web_search', 'codelab'] as const) {
      part.apply({ kind: 'leave', tool });
    }
    // Once they have shrunk away, their cups, lens and flasks are still: only the dust is left.
    run(240);
    expect(tweens.nextStart()).toBeNull();
    run(1200);
    expect(run(20)).toBe(false);

    drawn.written = [];
    part.apply({ kind: 'arrive', tools: ['weather'] });
    expect(drawn.written).toEqual(['', '--.-°C', 'no reading']);
  });

  test('a tool the room does not know is passed over, and the rest of the command holds', () => {
    const { part, run, names, ring } = room();
    const unknown = 'telescope' as ToolId;
    part.apply(sync(['weather', unknown, 'calendar']));
    expect(Object.keys(names()).sort()).toEqual(['calendar', 'weather']);
    part.apply({ kind: 'arrive', tools: [unknown, 'easel'] });
    expect(names().easel).toBeDefined();
    part.apply({ kind: 'ring', tool: unknown });
    expect(ring()).toBeUndefined();
    part.apply({ kind: 'toolResult', tool: unknown, result: { kind: 'search' } });
    part.apply({ kind: 'leave', tool: unknown });
    part.apply({ kind: 'use', item: unknown, line: null });
    part.apply({ kind: 'done', item: unknown, result: null });
    run(3000);
    expect(Object.keys(names()).sort()).toEqual(['calendar', 'easel', 'weather']);
  });

  test('a request leaves from the tool itself: its cups, its book, its lens, its top, its canvas, its mouth', () => {
    const { scene, part, standing } = room();
    const placed: ToolId[] = [
      'weather',
      'govinfo',
      'web_search',
      'wikipedia',
      'open_library',
      'the_met',
      'yahoo_finance',
      'chart',
      'calendar',
      'codelab',
      'easel',
      'email',
    ];
    part.apply(sync(placed));

    // The same tools, each on its own, for where those points are in the tool's own frame, as
    // the live page takes them: the cups, 0.12 before the lens along its aim, the top of the
    // calendar's face, the middle of the easel's canvas, and the mailbox's mouth; and the
    // middle of the lectern's open book, over the gutter between its pages.
    const own = (frame: Object3D, part: Object3D, point: Vector3): Vector3 => {
      frame.updateMatrixWorld(true);
      return part.localToWorld(point);
    };
    const weather = alone(buildWeather);
    const magnifier = alone(buildMagnifier);
    const calendar = alone(buildCalendar);
    const easel = alone(buildEasel);
    const mailbox = alone(buildMailbox);
    const lectern = alone(buildGovInfo);
    // And of the Berlin demo's tools that call a service: the middle of Wikipedia's globe, the
    // middle of the upper row of books on Open Library's cart, the belly of The Met's vase, and
    // the middle of Yahoo Finance's screen.
    const globe = alone(buildWikipedia);
    const cart = alone(buildOpenLibrary);
    const plinth = alone(buildTheMet);
    const ticker = alone(buildYahooFinance);
    const points: Partial<Record<ToolId, Vector3>> = {
      weather: own(weather.frame, weather.tool.cups, new Vector3()),
      govinfo: own(lectern.frame, lectern.tool.book, new Vector3(0, 0.03, 0)),
      web_search: own(magnifier.frame, magnifier.tool.aim, new Vector3(0, 0, 0.12)),
      wikipedia: own(globe.frame, globe.tool.ball, new Vector3()),
      open_library: own(cart.frame, cart.tool.group, new Vector3(0, 0.63, 0.02)),
      the_met: own(plinth.frame, plinth.tool.vase, new Vector3(0, 0.22, 0)),
      yahoo_finance: own(ticker.frame, ticker.tool.board, new Vector3(0, 0, 0.03)),
      calendar: own(calendar.frame, calendar.tool.face, new Vector3(0, 0.56, 0.02)),
      easel: own(easel.frame, easel.tool.canvas, new Vector3(0, 0.27, 0.05)),
      email: own(mailbox.frame, mailbox.tool.group, new Vector3(0, 0.82, 0.05)),
    };

    scene.updateMatrixWorld(true);
    for (const id of placed) {
      const origin = originOf(id, placed);
      const point = points[id];
      if (point === undefined) {
        // The Code lab's runs stay inside, and Chart draws inside: no request leaves from
        // either.
        expect(['codelab', 'chart']).toContain(id);
        expect(origin).toBeNull();
        continue;
      }
      // Where that point of the tool is in the room, as the part stands the tool: the scene's
      // frame is GY under the room's. The two agree within a millimetre.
      const real = standing(id).localToWorld(point.clone());
      const off = Math.hypot(origin!.x - real.x, origin!.y - (real.y - GY), origin!.z - real.z);
      expect(off, id).toBeLessThan(0.001);
    }
  });

  test('dispose takes the tools out of the scene', () => {
    const { scene, part } = room();
    part.apply(sync(['weather', 'easel']));
    part.dispose();
    expect(scene.children).toEqual([]);
  });

  test('dispose mid-arrival leaves nothing falling, and nothing to come', () => {
    const { scene, part, clock, tweens, run } = room();
    part.apply(sync([]));
    part.apply({ kind: 'arrive', tools: ['weather', 'web_search', 'calendar'] });
    run(100);
    part.dispose();
    // Nothing of the part's is left on the scene's clock.
    expect(tweens.nextStart()).toBeNull();
    expect(tweens.update(clock.now + 5000)).toBe(false);
    expect(scene.children).toEqual([]);
  });

  test('dispose mid-call stops every tool', () => {
    const { part, clock, tweens, run } = room();
    part.apply(sync(['weather', 'web_search', 'codelab', 'email']));
    // Two more are on their way in: the calendar falling, the easel waiting its turn.
    part.apply({ kind: 'arrive', tools: ['calendar', 'easel'] });
    for (const item of ['weather', 'web_search', 'codelab', 'email'] as const) {
      part.apply({ kind: 'use', item, line: null });
    }
    part.apply({
      kind: 'toolResult',
      tool: 'calendar',
      result: { kind: 'calendar', day: 'Thursday 2026-11-05:\nNo events.', refused: false },
    });
    part.apply({ kind: 'toolResult', tool: 'email', result: { kind: 'sent' } });
    run(100);
    expect(tweens.nextStart()).not.toBeNull();
    part.dispose();
    expect(tweens.nextStart()).toBeNull();
    expect(tweens.update(clock.now + 10_000)).toBe(false);
  });

  test('dispose with a picture on its way lets it come to nothing', async () => {
    let arrives!: (copy: HTMLCanvasElement | null) => void;
    vi.mocked(loadPicture).mockReturnValue(
      new Promise((resolve) => {
        arrives = resolve;
      }),
    );
    const { part, clock, tweens, wake, run } = room();
    part.apply(sync(['easel', 'codelab']));
    // Two more are on their way in: the weather station falling, the calendar waiting its turn.
    part.apply({ kind: 'arrive', tools: ['weather', 'calendar'] });
    part.apply({ kind: 'use', item: 'easel', line: null });
    part.apply({ kind: 'use', item: 'codelab', line: null });
    part.apply({
      kind: 'toolResult',
      tool: 'easel',
      result: { kind: 'picture', url: '/api/workspace/pictures/robot.svg', where: 'easel' },
    });
    part.apply({
      kind: 'toolResult',
      tool: 'codelab',
      result: { kind: 'picture', url: '/api/workspace/sales.svg', where: 'desk' },
    });
    run(100);
    expect(loadPicture).toHaveBeenCalledTimes(2);
    part.dispose();

    // The pictures come back to a room that is gone: nothing is drawn, moved or asked for.
    arrives(picture(640, 480));
    await loaded();
    expect(drawn.pictures).toEqual([]);
    expect(wake).not.toHaveBeenCalled();
    expect(tweens.nextStart()).toBeNull();
    expect(tweens.update(clock.now + 5000)).toBe(false);
  });
});
