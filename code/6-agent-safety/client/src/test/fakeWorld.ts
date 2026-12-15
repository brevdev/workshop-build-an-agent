// A world for the tests, which jsdom cannot draw: it keeps the commands it is given, answers a pick
// and a point of the floor as the test says, and says where the room's words stand, at fixed
// points, as it is made. Room3D takes it through WorldFactoryContext, in place of the scene's
// chunk.
import type { WorldFactory } from '../components/Room3D/worldFactory';
import type { Anchors, Insets, Picked, World, WorldOptions } from '../scene';
import type { SceneCommand } from '../scene/commands';

// Where the fake room's words stand, in CSS px from its canvas's top-left: the door, the robot's
// head and the drop box at the points the scene gives them, from a canvas of 600 × 560 scaled to
// 800 × 600, whether the room holds them or not: the host decides what it shows from the
// session, not from the anchors. The rest are there and empty, as the world gives them before a
// part fills them.
export const FAKE_ANCHORS: Anchors = {
  door: { x: 573, y: 301, visible: true },
  robotHead: { x: 368, y: 216, visible: true },
  dropBox: { x: 109, y: 322, visible: true },
  objects: {},
  tools: {},
  plates: {},
  capsules: [],
};

export class FakeWorld implements World {
  // Each apply's commands, in the order given.
  applied: SceneCommand[][] = [];
  options: WorldOptions;
  canvas: HTMLCanvasElement;
  // Calm motion as the world has it now: as made, then as setReducedMotion last said.
  reducedMotion: boolean;
  // The last size the host gave it, in CSS px.
  size: { width: number; height: number } | null = null;
  // What a pick answers, which a test sets, and the points it was asked about.
  picked: Picked = null;
  picks: { x: number; y: number }[] = [];
  // How often the host asked for the attendee's look to come home.
  resets = 0;
  // What the panels cover, as the host last said, and how often it said: null until it does.
  insets: Insets | null = null;
  insetsSet = 0;
  // Whether the attendee's hands are on the room, as the host last said.
  lookEnabled = true;
  // What floorAt answers, which a test sets, and the points it was asked about.
  floor: { x: number; z: number } | null = null;
  floorAsks: { x: number; y: number }[] = [];
  disposed = false;

  constructor(canvas: HTMLCanvasElement, options: WorldOptions) {
    this.canvas = canvas;
    this.options = options;
    this.reducedMotion = options.reducedMotion;
    options.onAnchors(FAKE_ANCHORS);
  }

  apply(commands: SceneCommand[]): void {
    this.applied.push(commands);
  }

  resize(width: number, height: number): void {
    this.size = { width, height };
  }

  setInsets(insets: Insets): void {
    this.insets = insets;
    this.insetsSet += 1;
  }

  setReducedMotion(on: boolean): void {
    this.reducedMotion = on;
  }

  setLookEnabled(on: boolean): void {
    this.lookEnabled = on;
  }

  pick(x: number, y: number): Picked {
    this.picks.push({ x, y });
    return this.picked;
  }

  floorAt(x: number, y: number): { x: number; z: number } | null {
    this.floorAsks.push({ x, y });
    return this.floor;
  }

  resetView(): void {
    this.resets += 1;
  }

  settle(): void {}

  dispose(): void {
    this.disposed = true;
  }
}

// A factory of fake worlds, and the worlds it made, the newest last.
export function fakeWorldFactory(): { factory: WorldFactory; worlds: FakeWorld[] } {
  const worlds: FakeWorld[] = [];
  const factory: WorldFactory = async (canvas, options) => {
    const world = new FakeWorld(canvas, options);
    worlds.push(world);
    return world;
  };
  return { factory, worlds };
}
