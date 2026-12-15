// The scene's parts and what the world gives them. The world (world.ts) owns the renderer, the
// camera, the clock and the loop; each part builds its share of the scene and carries out its own
// commands: the room part (booth/) the booth room, its objects and the robot, the tools part
// (booth/tools/) the tools on its floor, and the pieces part (booth/pieces/) the five pieces of
// the shell.
import type { Raycaster, Scene, Vector3 } from 'three';
import type { Beat, SceneCommand, ToolId } from './commands';
import type { QualityStep } from './engine/quality';
import type { Tweens } from './engine/tween';
import type { Anchor, Anchors, Picked } from './world';

export type PartContext = {
  // The part hangs its root group in it, GY up (layout.ts). Meshes it builds as it is made get the
  // mockup's shadows from the world (helpers.ts, shadowsFor); one it adds later calls shadowsFor
  // itself.
  scene: Scene;
  // The scene's animations, on its clock. A part animates through them, with itself or its objects
  // as owners, so that settle() ends everything; tweens.after() wakes the loop when it is due, so a
  // part that waits (a blink in a few seconds) needs no timer of its own.
  tweens: Tweens;
  // Calm motion: no camera moves, no bobbing and no walking. Every state change still shows.
  reducedMotion(): boolean;
  // The quality step the scene is at; setQuality tells the part when it changes.
  quality(): QualityStep;
  // Asks for a frame, for a change that comes from outside a command. Inside update(), return true
  // instead.
  wake(): void;
  // The ray from the camera through a point of the canvas, in CSS px from its top-left: what a
  // part asks, as a press comes (grab), what of its own is under the pointer. The raycaster is the
  // world's one, shared: it is good only until the next ray is asked for, and floorAt asks for
  // one, as the world's own pick does. Use what it meets before calling floorAt, or ask again.
  ray(x: number, y: number): Raycaster;
  // The point of the room's floor under a point of the canvas, in the room's frame, or null where
  // the floor is not under it: whether a thing dragged is over the floor. It sets the raycaster
  // that `ray` returns anew, to this point.
  floorAt(x: number, y: number): { x: number; z: number } | null;
  // The host's ears (WorldOptions), there whether or not the host listens: a tool dragged in the
  // room, as its drag starts, moves and ends, over the floor or off it; and the beat a piece
  // plays as it goes in, or null once its beats are over.
  onDragTool(id: ToolId, phase: 'start' | 'move' | 'end', onFloor: boolean): void;
  onBeat(beat: Beat | null): void;
};

// What a part's pick answers: what of its own the ray meets, or null. With it the part may say how
// far along the ray that is, in the scene's units, as an intersection's `distance` gives it. Each
// part knows only its own things, so the world tells which of two parts' answers is in front
// (world.ts, foremost): the nearer, where both say how far, and so the robot before a tool it
// stands in front of; else by their kinds, a plate, then a tool, then an object. The glass is
// the exception: it loses to any other answer however near it is, as everything in the room
// stands behind it. A part should give the distance whenever it has an intersection to take it
// from; the host never sees it.
export type PartPick = (NonNullable<Picked> & { distance?: number }) | null;

export interface ScenePart {
  // Every part hears every command and ignores the ones that are not its own.
  apply(command: SceneCommand): void;
  // Moves what moves to `now`, the clock's time in ms, `dt` ms after the last drawn frame (at most
  // 100, and 0 after the scene idled). True while the part still moves: the world draws another
  // frame.
  update(now: number, dt: number): boolean;
  // Puts the part's anchors into `into`, after each drawn frame: each a point in the scene's frame
  // (as getWorldPosition gives it), projected by `project` to CSS px on the canvas.
  anchors(into: Anchors, project: (p: Vector3) => Anchor): void;
  // What the ray from the pointer meets of the part's, or null, and how far along (PartPick).
  pick(ray: Raycaster): PartPick;
  // Dragging things in the room, for a part that has something to move. As a press comes on the
  // canvas, at a point in CSS px from its top-left, the world asks each part in turn whether it
  // takes it. The first to answer true holds the press: the room does not turn, `drag` hears each
  // move of the pointer once it is past a tap's wobble, and `release` hears where the press ends,
  // a tap's too, or where it was last when its pointer was lost. `lost` is true for a pointer
  // that was taken away rather than let go (cancelled, its capture lost, the look switched off):
  // what was dragged goes back where it stood, and nothing is taken out or dropped by it.
  grab?(x: number, y: number): boolean;
  drag?(x: number, y: number): void;
  release?(x: number, y: number, lost: boolean): void;
  setQuality(step: QualityStep): void;
  // Ends the part's own animations, those not run by the tweens, at their end state now.
  settle(): void;
  dispose(): void;
}
