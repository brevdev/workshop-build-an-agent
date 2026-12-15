import { type Fog, type Scene, Vector3 } from 'three';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { CASE, FLOOR, FLOOR_EDGE, FRAME_POINTS, GY } from './booth/layout';
import type { Beat, BoothRoomState, Insets, SceneCommand } from './commands';
import { fitRoom, INSETS_MS } from './engine/camera';
import { HOME, type Look } from './engine/look';
import { glassMat, M } from './materials';
import type { PartContext, PartPick, ScenePart } from './parts';
import {
  type Anchor,
  type Anchors,
  createWorld,
  type Picked,
  type World,
  type WorldOptions,
} from './world';

// jsdom has no WebGL, so the world here draws through a renderer that draws nothing, and its three
// parts are stand-ins: each keeps the commands it hears, answers a pick and a grab as the test
// says, and puts the anchors the test gives it. The camera, the look, the hands on the canvas and
// the world's own routing are the real ones.
type FakePart = ScenePart & {
  ctx: PartContext;
  applied: SceneCommand[];
  found: PartPick;
  points: (into: Anchors, project: (p: Vector3) => Anchor) => void;
};

const made = vi.hoisted(() => ({ parts: [] as unknown[], renderersGone: 0 }));

function fakePart(ctx: PartContext): FakePart {
  const part: FakePart = {
    ctx,
    applied: [],
    found: null,
    points: () => {},
    apply: (command) => {
      part.applied.push(command);
    },
    update: () => false,
    anchors: (into, project) => part.points(into, project),
    pick: () => part.found,
    setQuality: () => {},
    settle: () => {},
    dispose: () => {},
  };
  made.parts.push(part);
  return part;
}

vi.mock('./webgl', () => ({ hasWebGL2: () => true }));
vi.mock('./engine/renderer', async () => {
  const three = await import('three');
  return {
    createRenderer: (_canvas: HTMLCanvasElement, scene: Scene) => {
      // The mockup's fog, as the real renderer gives the scene.
      scene.fog = new three.Fog(0x0d0d0d, 24, 44);
      return {
        renderer: null,
        // Each world's own reflections, as the real renderer makes them.
        environment: new three.Texture(),
        render: () => {},
        setSize: () => {},
        setQuality: () => {},
        warm: () => {},
        programs: () => 0,
        gpu: () => 'none',
        dispose: () => {
          made.renderersGone += 1;
        },
      };
    },
  };
});
vi.mock('./booth', () => ({ createBoothRoomPart: (ctx: PartContext) => fakePart(ctx) }));
vi.mock('./booth/tools', () => ({ createToolsPart: (ctx: PartContext) => fakePart(ctx) }));
vi.mock('./booth/pieces', () => ({ createPiecesPart: (ctx: PartContext) => fakePart(ctx) }));

const SIZE = { w: 1366, h: 768 };

type Made = {
  world: World;
  canvas: HTMLCanvasElement;
  options: WorldOptions;
  // The room part, the tools part and the pieces part, in the order the world asks them.
  parts: [FakePart, FakePart, FakePart];
};

let worlds: Made[];

// A world on a canvas of the stage's tightest size, unless told to leave it unsized.
function make(overrides: Partial<WorldOptions> = {}, sized = true): Made {
  const canvas = document.createElement('canvas');
  document.body.append(canvas);
  const options: WorldOptions = {
    reducedMotion: false,
    quality: 0,
    governed: false,
    still: false,
    onAnchors: vi.fn(),
    onFallback: vi.fn(),
    onStep: vi.fn(),
    onFps: vi.fn(),
    onReady: vi.fn(),
    ...overrides,
  };
  const before = made.parts.length;
  const world = createWorld(canvas, options);
  if (sized) world.resize(SIZE.w, SIZE.h);
  const parts = made.parts.slice(before) as [FakePart, FakePart, FakePart];
  const one = { world, canvas, options, parts };
  worlds.push(one);
  return one;
}

beforeEach(() => {
  vi.useFakeTimers();
  worlds = [];
  made.parts.length = 0;
});

afterEach(() => {
  for (const { world, canvas } of worlds) {
    world.dispose();
    canvas.remove();
  }
  vi.useRealTimers();
  // The console a test silenced is the page's own again, whether the test passed or not.
  vi.restoreAllMocks();
});

// The attendee's look, as the world last set it (testHook.ts).
const look = (): Look => window.__room3d!.look;

// The anchors the host last heard of.
function heard(options: WorldOptions): Anchors {
  const calls = vi.mocked(options.onAnchors).mock.calls;
  return calls[calls.length - 1][0];
}

const clamp = (lo: number, v: number, hi: number) => Math.min(hi, Math.max(lo, v));

// What the stage's panels cover at a page's width: the left panel, or the wider Technical dock in
// its place, and the chat, each with a 24 px gutter on both sides, under the header and over the
// hint.
function stageInsets(w: number, technical = false): Insets {
  const left = technical ? clamp(480, 0.34 * w, 560) : clamp(320, 0.24 * w, 400);
  const chat = clamp(300, 0.22 * w, 400);
  return { left: 24 + left + 24, right: 24 + chat + 24, top: 132, bottom: 72 };
}

// The middle of what the panels leave free.
function freeMiddle(size: { w: number; h: number }, insets: Insets): { x: number; y: number } {
  return {
    x: insets.left + (size.w - insets.left - insets.right) / 2,
    y: insets.top + (size.h - insets.top - insets.bottom) / 2,
  };
}

// A part's anchors for everything that must stay in view (layout.ts, FRAME_POINTS), as a row.
const composition: FakePart['points'] = (into, project) => {
  for (const [x, y, z] of FRAME_POINTS) into.capsules.push(project(new Vector3(x, y + GY, z)));
};

// The middle of the box round a row of anchors.
function middleOf(at: Anchor[]): { x: number; y: number } {
  const [xs, ys] = [at.map((p) => p.x), at.map((p) => p.y)];
  return {
    x: (Math.min(...xs) + Math.max(...xs)) / 2,
    y: (Math.min(...ys) + Math.max(...ys)) / 2,
  };
}

type Point = { x: number; y: number };

// A pointer event as the browser sends one, in jsdom: a MouseEvent with the pointer's id on it.
function pointer(kind: string, at: Point, buttons = 1): Event {
  const init = {
    bubbles: true,
    cancelable: true,
    clientX: at.x,
    clientY: at.y,
    button: 0,
    buttons,
  };
  const Ctor = typeof PointerEvent === 'undefined' ? MouseEvent : PointerEvent;
  const event = new Ctor(kind, init);
  Object.defineProperty(event, 'pointerId', { value: 1 });
  if (!('pointerType' in event)) Object.defineProperty(event, 'pointerType', { value: 'mouse' });
  return event;
}

// A press at `from`, dragged to `to`, and let go.
function drag(canvas: HTMLCanvasElement, from: Point, to: Point): void {
  canvas.dispatchEvent(pointer('pointerdown', from));
  canvas.dispatchEvent(pointer('pointermove', to));
  canvas.dispatchEvent(pointer('pointerup', to, 0));
}

const BOOTH: BoothRoomState = {
  built: true,
  tools: ['weather', 'govinfo'],
  homes: { spark: true, cloud: false },
  switchyard: false,
  pieces: ['sandbox'],
  plates: [],
  lamp: 'off',
  notesInside: true,
  dropBox: 'absent',
  sandboxName: 'my-agent',
};

// One command of every kind the scene can be told: a kind added to SceneCommand and not here
// does not compile.
const EVERY: { [K in SceneCommand['kind']]: Extract<SceneCommand, { kind: K }> } = {
  walk: { kind: 'walk', to: 'records' },
  use: { kind: 'use', item: 'calendar', line: null },
  done: { kind: 'done', item: 'calendar', result: 'Tuesday' },
  mood: { kind: 'mood', mood: 'happy' },
  capsule: { kind: 'capsule', via: 'tube', tone: 'ok', outcome: 'leaves' },
  safe: { kind: 'safe' },
  camera: { kind: 'camera', focus: 'door' },
  notes: { kind: 'notes', to: 'dropbox' },
  brainIn: { kind: 'brainIn', colors: ['#76B900'] },
  boothSync: { kind: 'boothSync', state: BOOTH },
  piece: { kind: 'piece', piece: 'inference', state: 'in' },
  plate: { kind: 'plate', host: 'api.github.com', port: 443, mine: true },
  unplate: { kind: 'unplate', host: 'api.github.com', port: 443 },
  lamp: { kind: 'lamp', look: 'amber' },
  think: { kind: 'think', lane: 'spark', on: true },
  pick: { kind: 'pick', lane: 'cloud' },
  toolResult: {
    kind: 'toolResult',
    tool: 'weather',
    result: { kind: 'weather', city: 'Santa Clara', reading: '21.5°C' },
  },
  ring: { kind: 'ring', tool: 'easel' },
  home: { kind: 'home' },
  arrive: { kind: 'arrive', tools: ['weather', 'govinfo'] },
  leave: { kind: 'leave', tool: 'easel' },
  appear: { kind: 'appear', object: 'cloud' },
  todo: { kind: 'todo', lines: ['Send the slides'] },
  denyAtDoor: { kind: 'denyAtDoor', host: 'evil.example', port: 443 },
  flick: { kind: 'flick' },
};

describe('the world’s commands', () => {
  test('every command reaches every part', () => {
    const { world, parts } = make();
    const commands = Object.values(EVERY);
    world.apply(commands);
    expect(parts).toHaveLength(3);
    for (const part of parts) expect(part.applied).toEqual(commands);
    // In the order given, one apply after another.
    world.apply([EVERY.flick, EVERY.home]);
    for (const part of parts) expect(part.applied.slice(-2)).toEqual([EVERY.flick, EVERY.home]);
    // The test hook keeps them too.
    expect(window.__room3d!.commands.slice(-2)).toEqual([EVERY.flick, EVERY.home]);
  });

  test('a world that is gone tells its parts nothing more', () => {
    const { world, parts } = make();
    world.dispose();
    world.apply([EVERY.flick]);
    for (const part of parts) expect(part.applied).toEqual([]);
  });
});

// The room's first two seconds are its warm-up: it loads, compiles what it first shows, and the
// builder beside it draws its pictures of the tools in one hold. The governor rules on none of
// that (engine/quality.ts): a room that then keeps up keeps its quality for the session.
describe('the room’s first seconds, on a stepped clock', () => {
  // Frames `gap` ms apart, as the browser gives them, on the test's clock.
  function stepped() {
    const frames = { gap: 16 };
    vi.stubGlobal('requestAnimationFrame', (tick: FrameRequestCallback) =>
      setTimeout(() => tick(Date.now()), frames.gap),
    );
    vi.stubGlobal('cancelAnimationFrame', (id: number) => clearTimeout(id));
    return frames;
  }
  // The worlds go while the clock is still the test's: they stop their frames by it.
  afterEach(() => {
    for (const { world } of worlds) world.dispose();
    vi.unstubAllGlobals();
  });

  test('a first second at 32 fps with a 200 ms hold in it, then 60 fps: the room keeps full quality', () => {
    const frames = stepped();
    const { world, parts, options } = make({ governed: true });
    // Something moves throughout, as while an agent's tools arrive: frames follow one another.
    parts[0].update = () => true;
    world.apply([EVERY.home]);
    frames.gap = 31;
    vi.advanceTimersByTime(1000);
    frames.gap = 200;
    vi.advanceTimersByTime(200);
    frames.gap = 16;
    vi.advanceTimersByTime(6000);
    expect(options.onStep).not.toHaveBeenCalled();
    expect(options.onFallback).not.toHaveBeenCalled();
  });

  test('a room that cannot keep up after its warm-up steps down, one window later', () => {
    const frames = stepped();
    const { world, parts, options } = make({ governed: true });
    parts[0].update = () => true;
    world.apply([EVERY.home]);
    // 25 fps from the first frame on.
    frames.gap = 40;
    vi.advanceTimersByTime(3900);
    expect(options.onStep).not.toHaveBeenCalled();
    vi.advanceTimersByTime(300);
    expect(options.onStep).toHaveBeenCalledTimes(1);
    expect(options.onStep).toHaveBeenCalledWith(1);
  });
});

// Nothing above the world catches what a part throws: a command that broke one would unmount
// the page with the effect that sent it, and a frame that broke one would end the loop and
// leave a frozen picture. The world catches both, and gives up for the flat room.
describe('a net under the world', () => {
  test('a part that throws on a command stops the 3D room for the flat one, and says so once', () => {
    const { world, parts, options } = make();
    const said = vi.spyOn(console, 'error').mockImplementation(() => {});
    const broken = new Error('the door fell off');
    parts[2].apply = () => {
      throw broken;
    };
    expect(() => world.apply([EVERY.flick, EVERY.home])).not.toThrow();
    expect(options.onFallback).toHaveBeenCalledTimes(1);
    // With what was thrown, in its own words, for whoever says why the flat room is drawn.
    expect(options.onFallback).toHaveBeenCalledWith('error', 'the door fell off');
    expect(said).toHaveBeenCalledTimes(1);
    expect(said.mock.calls[0]).toContain(broken);
    // The room is told nothing more, and draws nothing more: whatever comes, it says so once.
    world.apply([EVERY.home]);
    world.settle();
    vi.advanceTimersByTime(200);
    expect(parts[0].applied).toEqual([EVERY.flick]);
    expect(options.onFallback).toHaveBeenCalledTimes(1);
    expect(said).toHaveBeenCalledTimes(1);
  });

  test('a throw in a frame stops the loop for the flat room: no frozen picture, and no frame after it', () => {
    const { world, parts, options } = make();
    const said = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.advanceTimersByTime(64);
    expect(options.onFallback).not.toHaveBeenCalled();
    let frames = 0;
    const broken = new Error('a tool is nowhere');
    parts[1].update = () => {
      frames += 1;
      throw broken;
    };
    world.apply([EVERY.home]);
    expect(() => vi.advanceTimersByTime(64)).not.toThrow();
    expect(frames).toBe(1);
    expect(options.onFallback).toHaveBeenCalledTimes(1);
    expect(options.onFallback).toHaveBeenCalledWith('error', 'a tool is nowhere');
    expect(said).toHaveBeenCalledTimes(1);
    expect(said.mock.calls[0]).toContain(broken);
    world.apply([EVERY.flick]);
    vi.advanceTimersByTime(1000);
    expect(frames).toBe(1);
    expect(options.onFallback).toHaveBeenCalledTimes(1);
  });

  test('a throw as the host settles the room is caught the same way', () => {
    const { world, parts, options } = make();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    parts[0].settle = () => {
      throw new Error('the robot will not sit still');
    };
    expect(() => world.settle()).not.toThrow();
    expect(options.onFallback).toHaveBeenCalledWith('error', 'the robot will not sit still');
  });

  test('a world that is gone says nothing of what breaks after it', () => {
    const { world, parts, options } = make();
    const said = vi.spyOn(console, 'error').mockImplementation(() => {});
    parts[0].apply = () => {
      throw new Error('too late');
    };
    world.dispose();
    world.apply([EVERY.flick]);
    expect(options.onFallback).not.toHaveBeenCalled();
    expect(said).not.toHaveBeenCalled();
  });

  // A part left half told by the throw that felled the world is the likeliest to throw as it
  // goes: the rest of the world must go all the same, its WebGL context with it.
  test('a part that throws as the world is disposed keeps nothing from going: the other parts, the renderer and the hook', () => {
    const { world, parts } = make();
    const said = vi.spyOn(console, 'error').mockImplementation(() => {});
    const went: number[] = [];
    const broken = new Error('half told');
    parts.forEach((part, i) => {
      part.dispose = () => {
        went.push(i);
        if (i === 0) throw broken;
      };
    });
    const before = made.renderersGone;
    expect(window.__room3d).toBeDefined();
    expect(() => world.dispose()).not.toThrow();
    expect(went).toEqual([0, 1, 2]);
    expect(made.renderersGone).toBe(before + 1);
    expect(window.__room3d).toBeUndefined();
    // Said once, with what was thrown.
    expect(said).toHaveBeenCalledTimes(1);
    expect(said.mock.calls[0]).toContain(broken);
    // And disposed once: a second call does nothing.
    world.dispose();
    expect(went).toEqual([0, 1, 2]);
  });

  test('the console is the page’s own again after the tests that silenced it, whether they passed or not', () => {
    expect(vi.isMockFunction(console.error)).toBe(false);
  });
});

describe('the world’s reflections', () => {
  test('a world that goes after a newer one was made leaves the newer one’s reflections be', () => {
    // A world whose scene loaded after its room had gone is let go once the next room's world
    // stands (Room3D): the materials every world shares reflect the newer world's environment
    // by then, and the late one's going must not take it from them.
    const late = make();
    const mine = M.chrome.envMap;
    expect(mine).not.toBeNull();
    const next = make();
    const theirs = M.chrome.envMap;
    expect(theirs).not.toBe(mine);
    late.world.dispose();
    for (const material of [M.chrome, M.brushed, glassMat]) expect(material.envMap).toBe(theirs);
    // The world whose reflections they are takes them with it.
    next.world.dispose();
    for (const material of [M.chrome, M.brushed, glassMat]) expect(material.envMap).toBeNull();
  });
});

describe('the world’s hands on the room', () => {
  test('the first part to grab gets the drag, and the room stays still', () => {
    const { canvas, parts } = make();
    const [room, tools, pieces] = parts;
    // The room part takes no presses at all; the tools part takes this one; the pieces part
    // would, were it asked.
    tools.grab = vi.fn(() => true);
    tools.drag = vi.fn();
    tools.release = vi.fn();
    pieces.grab = vi.fn(() => true);
    pieces.drag = vi.fn();
    pieces.release = vi.fn();

    canvas.dispatchEvent(pointer('pointerdown', { x: 700, y: 400 }));
    canvas.dispatchEvent(pointer('pointermove', { x: 760, y: 430 }));
    canvas.dispatchEvent(pointer('pointermove', { x: 820, y: 470 }));
    canvas.dispatchEvent(pointer('pointerup', { x: 820, y: 470 }, 0));

    expect(room.grab).toBeUndefined();
    expect(tools.grab).toHaveBeenCalledExactlyOnceWith(700, 400);
    expect(vi.mocked(tools.drag).mock.calls).toEqual([
      [760, 430],
      [820, 470],
    ]);
    expect(tools.release).toHaveBeenCalledExactlyOnceWith(820, 470, false);
    expect(pieces.grab).not.toHaveBeenCalled();
    expect(pieces.drag).not.toHaveBeenCalled();
    expect(pieces.release).not.toHaveBeenCalled();
    expect(look()).toEqual(HOME);

    // Let go, it holds nothing: the next press, which no part takes, turns the room.
    vi.mocked(tools.grab).mockReturnValue(false);
    vi.mocked(pieces.grab).mockReturnValue(false);
    drag(canvas, { x: 700, y: 400 }, { x: 760, y: 400 });
    expect(tools.drag).toHaveBeenCalledTimes(2);
    expect(tools.release).toHaveBeenCalledTimes(1);
    expect(look().az).not.toBe(0);
  });

  test('a part asked later takes the press the parts before it let be', () => {
    const { canvas, parts } = make();
    const [, tools, pieces] = parts;
    tools.grab = vi.fn(() => false);
    tools.drag = vi.fn();
    pieces.grab = vi.fn(() => true);
    pieces.drag = vi.fn();
    drag(canvas, { x: 700, y: 400 }, { x: 760, y: 430 });
    expect(tools.grab).toHaveBeenCalledTimes(1);
    expect(tools.drag).not.toHaveBeenCalled();
    expect(pieces.drag).toHaveBeenCalledExactlyOnceWith(760, 430);
    expect(look()).toEqual(HOME);
  });

  test('setLookEnabled(false) ignores drags', () => {
    const { world, canvas, parts } = make();
    parts[1].grab = vi.fn(() => true);
    world.setLookEnabled(false);
    drag(canvas, { x: 700, y: 400 }, { x: 900, y: 300 });
    canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: -100, cancelable: true }));
    expect(look()).toEqual(HOME);
    // Nothing in the room is taken either.
    expect(parts[1].grab).not.toHaveBeenCalled();

    world.setLookEnabled(true);
    parts[1].grab = undefined;
    drag(canvas, { x: 700, y: 400 }, { x: 900, y: 300 });
    expect(look().az).not.toBe(0);
  });

  test('setLookEnabled(false) eases a look the attendee turned back home', () => {
    const onLook = vi.fn();
    const { world, canvas } = make({ onLook });
    drag(canvas, { x: 700, y: 400 }, { x: 900, y: 300 });
    const turned = look();
    expect(onLook).toHaveBeenLastCalledWith(false);

    world.setLookEnabled(false);
    vi.advanceTimersByTime(700);
    expect(Math.abs(look().az)).toBeGreaterThan(0);
    expect(Math.abs(look().az)).toBeLessThan(Math.abs(turned.az));
    vi.advanceTimersByTime(800);
    expect(look()).toEqual(HOME);
    expect(onLook).toHaveBeenLastCalledWith(true);
  });

  test('the home command eases the look home, so that what comes next is seen', () => {
    const { world, canvas } = make();
    drag(canvas, { x: 700, y: 400 }, { x: 900, y: 300 });
    const turned = look();
    world.apply([{ kind: 'home' }, { kind: 'piece', piece: 'inference', state: 'in' }]);
    // On its way after half of LOOK_HOME_MS, and home by its end.
    vi.advanceTimersByTime(700);
    expect(Math.abs(look().az)).toBeLessThan(Math.abs(turned.az));
    expect(look()).not.toEqual(HOME);
    vi.advanceTimersByTime(800);
    expect(look()).toEqual(HOME);
  });

  test('with calm motion the home command brings the look home at once', () => {
    const { world, canvas } = make({ reducedMotion: true });
    drag(canvas, { x: 700, y: 400 }, { x: 900, y: 300 });
    expect(look()).not.toEqual(HOME);
    world.apply([{ kind: 'home' }]);
    expect(look()).toEqual(HOME);
  });
});

describe('the world’s floor', () => {
  // A point of the room's floor, in the scene's frame.
  const onFloor = (x: number, z: number) => new Vector3(x, GY + FLOOR, z);

  test('floorAt is null off the floor', () => {
    const { world, options, parts } = make();
    // Where the canvas shows three points level with the floor: one on it, one at its very edge,
    // and one past the edge, over the glass's base.
    parts[0].points = (into, project) => {
      into.objects.desk = project(onFloor(1, 0.5));
      into.objects.bookshelf = project(onFloor(-FLOOR_EDGE.x + 0.01, FLOOR_EDGE.z - 0.01));
      into.objects.safe = project(onFloor(FLOOR_EDGE.x + 0.05, 0));
    };
    world.settle();
    const { desk, bookshelf, safe } = heard(options).objects;

    const middle = world.floorAt(desk!.x, desk!.y)!;
    expect(middle.x).toBeCloseTo(1, 3);
    expect(middle.z).toBeCloseTo(0.5, 3);
    const corner = world.floorAt(bookshelf!.x, bookshelf!.y)!;
    expect(corner.x).toBeCloseTo(-FLOOR_EDGE.x + 0.01, 3);
    expect(corner.z).toBeCloseTo(FLOOR_EDGE.z - 0.01, 3);

    expect(world.floorAt(safe!.x, safe!.y)).toBeNull();
    // Far from the room, at the canvas's corners.
    expect(world.floorAt(2, 2)).toBeNull();
    expect(world.floorAt(SIZE.w - 2, SIZE.h - 2)).toBeNull();
  });

  test('floorAt follows the room as the panels shift it', () => {
    const { world, options, parts } = make();
    parts[0].points = (into, project) => {
      into.objects.desk = project(onFloor(1, 0.5));
    };
    world.settle();
    const before = heard(options).objects.desk!;
    world.setInsets({ left: 376, right: 349, top: 132, bottom: 72 });
    world.settle();
    const after = heard(options).objects.desk!;
    expect(Math.hypot(after.x - before.x, after.y - before.y)).toBeGreaterThan(10);
    const point = world.floorAt(after.x, after.y)!;
    expect(point.x).toBeCloseTo(1, 3);
    expect(point.z).toBeCloseTo(0.5, 3);
  });

  test('a world with no size yet, or gone, finds no floor', () => {
    const unsized = make({}, false);
    expect(unsized.world.floorAt(100, 100)).toBeNull();
    const gone = make();
    gone.world.dispose();
    expect(gone.world.floorAt(683, 384)).toBeNull();
  });

  test('the insets frame the whole composition between the panels', () => {
    const { world, options, parts } = make();
    const insets = stageInsets(SIZE.w);
    parts[0].points = composition;
    world.setInsets(insets);
    world.settle();
    const at = heard(options).capsules;
    expect(at).toHaveLength(FRAME_POINTS.length);
    for (const { x, y, visible } of at) {
      expect(visible).toBe(true);
      expect(x).toBeGreaterThanOrEqual(insets.left + 8);
      expect(x).toBeLessThanOrEqual(SIZE.w - insets.right - 8);
      expect(y).toBeGreaterThanOrEqual(insets.top + 8);
      expect(y).toBeLessThanOrEqual(SIZE.h - insets.bottom - 8);
    }
    expect(middleOf(at).x).toBeCloseTo(freeMiddle(SIZE, insets).x, 0);
    expect(middleOf(at).y).toBeCloseTo(freeMiddle(SIZE, insets).y, 0);
  });

  test('insets that change slide the room over, and are there at once with calm motion', () => {
    const insets = stageInsets(SIZE.w);
    const technical = stageInsets(SIZE.w, true);
    const [from, to] = [freeMiddle(SIZE, insets).x, freeMiddle(SIZE, technical).x];
    for (const reducedMotion of [false, true]) {
      const { world, options, parts } = make({ reducedMotion });
      parts[0].points = composition;
      // The first framing is where the room starts.
      world.setInsets(insets);
      vi.advanceTimersByTime(400);
      expect(Math.abs(middleOf(heard(options).capsules).x - from)).toBeLessThan(1);

      world.setInsets(technical);
      vi.advanceTimersByTime(32);
      const soon = middleOf(heard(options).capsules).x;
      if (reducedMotion) expect(Math.abs(soon - to)).toBeLessThan(1);
      else expect(soon).toBeLessThan(from + 20);
      vi.advanceTimersByTime(INSETS_MS + 80);
      expect(Math.abs(middleOf(heard(options).capsules).x - to)).toBeLessThan(1);
    }
  });

  test('insets that come with a resize are there at once, whichever comes first', () => {
    const { world, options, parts } = make();
    parts[0].points = composition;
    world.setInsets(stageInsets(SIZE.w));
    vi.advanceTimersByTime(400);
    const middle = () => middleOf(heard(options).capsules).x;

    // The page grows: its new size, then its panels' new widths.
    const large = { w: 1920, h: 1080 };
    world.resize(large.w, large.h);
    world.setInsets(stageInsets(large.w));
    vi.advanceTimersByTime(32);
    expect(Math.abs(middle() - freeMiddle(large, stageInsets(large.w)).x)).toBeLessThan(1);

    // And back, the panels' widths first: the slide they start ends as the size comes.
    vi.advanceTimersByTime(400);
    world.setInsets(stageInsets(SIZE.w));
    world.resize(SIZE.w, SIZE.h);
    vi.advanceTimersByTime(32);
    expect(Math.abs(middle() - freeMiddle(SIZE, stageInsets(SIZE.w)).x)).toBeLessThan(1);
  });
});

describe('the world’s fog', () => {
  test('the fog keeps its depth as the camera stands back', () => {
    const { world, parts } = make();
    const fog = parts[0].ctx.scene.fog as Fog;
    // The stage at its tightest; then with the Technical dock; then on a smaller page still.
    const screens = [
      { size: SIZE, insets: stageInsets(SIZE.w) },
      { size: SIZE, insets: stageInsets(SIZE.w, true) },
      { size: { w: 1280, h: 720 }, insets: stageInsets(1280, true) },
    ];
    const dists: number[] = [];
    for (const { size, insets } of screens) {
      world.resize(size.w, size.h);
      world.setInsets(insets);
      world.settle();
      const { dist } = fitRoom(size, insets);
      dists.push(dist);
      // It starts just short of the point the camera looks at, and ends as far past it as the
      // mockup's does: 24 and 44 for its own 23.3.
      expect(fog.near).toBeCloseTo(dist + 0.7);
      expect(fog.far).toBeCloseTo(dist + 20.7);
    }
    // With the dock the camera stands well back: fog left at 24 to 44 would have taken the room.
    expect(dists[1]).toBeGreaterThan(dists[0] + 5);
    expect(dists[2]).toBeGreaterThan(dists[1]);
  });

  test('the fog follows the room as it slides', () => {
    const { world, parts } = make();
    const fog = parts[0].ctx.scene.fog as Fog;
    world.setInsets(stageInsets(SIZE.w));
    vi.advanceTimersByTime(400);
    const before = fog.near;
    world.setInsets(stageInsets(SIZE.w, true));
    vi.advanceTimersByTime(INSETS_MS / 2);
    const after = fitRoom(SIZE, stageInsets(SIZE.w, true)).dist + 0.7;
    expect(fog.near).toBeGreaterThan(before + 0.5);
    expect(fog.near).toBeLessThan(after - 0.5);
    vi.advanceTimersByTime(INSETS_MS);
    expect(fog.near).toBeCloseTo(after);
  });
});

describe('the world’s anchors', () => {
  test("anchors report when a plate's anchor moves", () => {
    const { world, options, parts } = make();
    const plate = new Vector3(3.05, 2.7, 0.25);
    parts[2].points = (into, project) => {
      into.plates['api.github.com:443'] = project(plate);
    };
    world.settle();
    expect(options.onAnchors).toHaveBeenCalledTimes(1);
    const first = heard(options).plates['api.github.com:443'];
    expect(first.visible).toBe(true);

    // Nothing moved: the host hears nothing more.
    world.settle();
    expect(options.onAnchors).toHaveBeenCalledTimes(1);
    // Under half a px is no move either.
    plate.y += 0.0005;
    world.settle();
    expect(options.onAnchors).toHaveBeenCalledTimes(1);

    plate.y -= 0.24;
    world.settle();
    expect(options.onAnchors).toHaveBeenCalledTimes(2);
    const second = heard(options).plates['api.github.com:443'];
    expect(second.y).toBeGreaterThan(first.y + 5);
    expect(window.__room3d!.anchors).toBe(heard(options));
  });

  test('a plate, a tool, an object or a request that comes or goes is reported too', () => {
    const { world, options, parts } = make();
    const at = new Vector3(0, 2, 0);
    const shown: Record<'plate' | 'tool' | 'object' | 'capsule', boolean> = {
      plate: false,
      tool: false,
      object: false,
      capsule: false,
    };
    parts[1].points = (into, project) => {
      if (shown.plate) into.plates['api.github.com:443'] = project(at);
      if (shown.tool) into.tools.weather = project(at);
      if (shown.object) into.objects.safe = project(at);
      if (shown.capsule) into.capsules.push(project(at));
    };
    world.settle();
    let calls = 1;
    expect(options.onAnchors).toHaveBeenCalledTimes(calls);
    for (const what of ['plate', 'tool', 'object', 'capsule'] as const) {
      for (const on of [true, false]) {
        shown[what] = on;
        world.settle();
        calls += 1;
        expect(options.onAnchors, `${what} ${on ? 'came' : 'went'}`).toHaveBeenCalledTimes(calls);
      }
    }
  });

  test('the room’s anchors are always there, empty until a part fills them', () => {
    const { world, options } = make();
    world.settle();
    expect(heard(options)).toEqual({
      door: { x: 0, y: 0, visible: false },
      robotHead: { x: 0, y: 0, visible: false },
      dropBox: null,
      objects: {},
      tools: {},
      plates: {},
      capsules: [],
    });
  });
});

describe('the world’s pick', () => {
  test('a plate wins, then a tool, then an object, and the glass only with nothing behind it', () => {
    const { world, parts } = make();
    const [room, tools, pieces] = parts;
    const plate: Picked = { kind: 'plate', host: 'api.github.com', port: 443 };
    const tool: Picked = { kind: 'tool', id: 'weather' };
    const desk: Picked = { kind: 'object', id: 'desk' };
    const glass: Picked = { kind: 'object', id: 'glass' };

    expect(world.pick(683, 384)).toBeNull();
    room.found = desk;
    tools.found = tool;
    pieces.found = plate;
    expect(world.pick(683, 384)).toEqual(plate);
    pieces.found = glass;
    expect(world.pick(683, 384)).toEqual(tool);
    tools.found = null;
    expect(world.pick(683, 384)).toEqual(desk);
    // Whichever part names the glass, what stands behind it wins.
    room.found = glass;
    pieces.found = { kind: 'object', id: 'door' };
    expect(world.pick(683, 384)).toEqual({ kind: 'object', id: 'door' });
    pieces.found = null;
    expect(world.pick(683, 384)).toEqual(glass);
  });

  test('of two parts that say how far along the ray they found theirs, the nearer wins', () => {
    const { world, parts } = make();
    const [room, tools, pieces] = parts;
    // The robot stands in front of the weather station: the room part's answer is the nearer,
    // though a tool comes before an object by its kind.
    room.found = { kind: 'object', id: 'robot', distance: 20 };
    tools.found = { kind: 'tool', id: 'weather', distance: 22 };
    // What the host hears is what was found, and not how far.
    expect(world.pick(683, 384)).toStrictEqual({ kind: 'object', id: 'robot' });
    // The other way round, the tool.
    room.found = { kind: 'object', id: 'robot', distance: 23 };
    expect(world.pick(683, 384)).toStrictEqual({ kind: 'tool', id: 'weather' });
    // The same distance, or one that does not say: by their kinds, as before.
    room.found = { kind: 'object', id: 'robot', distance: 22 };
    expect(world.pick(683, 384)).toStrictEqual({ kind: 'tool', id: 'weather' });
    room.found = { kind: 'object', id: 'robot' };
    expect(world.pick(683, 384)).toStrictEqual({ kind: 'tool', id: 'weather' });
    tools.found = { kind: 'tool', id: 'weather' };
    room.found = { kind: 'object', id: 'robot', distance: 1 };
    expect(world.pick(683, 384)).toStrictEqual({ kind: 'tool', id: 'weather' });

    // A plate on the door's face, in front of the desk seen through the door; the desk, in front
    // of a plate it hides.
    tools.found = null;
    room.found = { kind: 'object', id: 'desk', distance: 21 };
    pieces.found = { kind: 'plate', host: 'api.github.com', port: 443, distance: 18 };
    expect(world.pick(683, 384)).toStrictEqual({
      kind: 'plate',
      host: 'api.github.com',
      port: 443,
    });
    pieces.found = { kind: 'plate', host: 'api.github.com', port: 443, distance: 24 };
    expect(world.pick(683, 384)).toStrictEqual({ kind: 'object', id: 'desk' });
  });

  test('the glass loses to what stands behind it, however near the glass is', () => {
    const { world, parts } = make();
    const [room, tools, pieces] = parts;
    pieces.found = { kind: 'object', id: 'glass', distance: 15 };
    room.found = { kind: 'object', id: 'desk', distance: 21 };
    expect(world.pick(683, 384)).toStrictEqual({ kind: 'object', id: 'desk' });
    tools.found = { kind: 'tool', id: 'easel', distance: 19 };
    expect(world.pick(683, 384)).toStrictEqual({ kind: 'tool', id: 'easel' });
    room.found = null;
    tools.found = null;
    expect(world.pick(683, 384)).toStrictEqual({ kind: 'object', id: 'glass' });
  });
});

describe('what the world gives its parts', () => {
  test('the host hears a tool dragged in the room, and a piece’s beat', () => {
    const onDragTool = vi.fn();
    const onBeat = vi.fn();
    const { parts } = make({ onDragTool, onBeat });
    const beat: Beat = {
      piece: 'sandbox',
      index: 0,
      total: 4,
      title: 'Sandbox',
      line: 'Nothing gets in or out yet.',
    };
    parts[1].ctx.onDragTool('weather', 'end', false);
    parts[2].ctx.onBeat(beat);
    parts[2].ctx.onBeat(null);
    expect(onDragTool).toHaveBeenCalledExactlyOnceWith('weather', 'end', false);
    expect(onBeat.mock.calls).toEqual([[beat], [null]]);
  });

  test('a host that listens for neither is told nothing, and nothing breaks', () => {
    const { parts } = make();
    expect(() => {
      parts[1].ctx.onDragTool('weather', 'start', true);
      parts[2].ctx.onBeat(null);
    }).not.toThrow();
  });

  test('a part finds what is under the pointer by the world’s ray, and the floor by floorAt', () => {
    const { world, options, parts } = make();
    const on = new Vector3(-1.2, GY + FLOOR, 0.8);
    parts[0].points = (into, project) => {
      into.objects.desk = project(on);
    };
    world.settle();
    const { x, y } = heard(options).objects.desk!;
    const { ray } = parts[1].ctx.ray(x, y);
    // From the camera, over the room's top, through that point of the floor.
    expect(ray.origin.y).toBeGreaterThan(CASE.y + CASE.h);
    expect(ray.distanceToPoint(on)).toBeLessThan(0.001);
    expect(parts[1].ctx.floorAt(x, y)).toEqual(world.floorAt(x, y));
    expect(parts[1].ctx.floorAt(x, y)!.x).toBeCloseTo(-1.2, 3);
  });
});
