// The 3D room's world, the demo's design mockup made into a scene that plain commands drive: the
// renderer, the stage, the camera and the parts, drawn by a loop that runs only while something
// moves. The host (Room3D) makes one per canvas, feeds it the director's commands, and lays the
// room's words over it at the anchors it reports.
//
// The room it draws is the booth room, in three parts (parts.ts): the room itself, the tools on
// its floor, and the five pieces of the shell. Every command goes to every part, and each part
// acts on the objects it owns (commands.ts); a press on the canvas is offered to each part before
// it turns the room, so that a part can let a thing of its own be dragged.
import { Fog, type Material, type Mesh, Raycaster, Scene, Vector2, Vector3 } from 'three';
import { createBoothRoomPart } from './booth';
import { floorPoint } from './booth/floor';
import { createPiecesPart } from './booth/pieces';
import { createToolsPart } from './booth/tools';
import type { Beat, Insets, RoomObjectId, SceneCommand, ToolId } from './commands';
import { CameraRig, fogFor, reframe, UNFRAMED, viewFor } from './engine/camera';
import { attachLookControls, type LookControls, type LookInput } from './engine/controls';
import { HOME, isHome, type Look, mixLook, panned, turned, zoomed } from './engine/look';
import { Loop } from './engine/loop';
import { QualityGovernor, type QualityStep, WARM_UP_MS } from './engine/quality';
import { createRenderer, type Renderer } from './engine/renderer';
import { EASE, Tweens } from './engine/tween';
import { disposeTree, shadowsFor } from './helpers';
import { dropEnvironment, setEnvironment } from './materials';
import type { PartContext, PartPick, ScenePart } from './parts';
import { buildStage } from './stage';
import { createHook, dropHook, keepCommands } from './testHook';
import { hasWebGL2 } from './webgl';

export type Anchor = { x: number; y: number; visible: boolean }; // CSS px from the canvas's top-left
// A box on the canvas by its edges, in CSS px from the canvas's top-left: what a thing covers of
// it, as the camera sees it.
export type Outline = { l: number; t: number; r: number; b: number };
export type Anchors = {
  door: Anchor;
  robotHead: Anchor;
  dropBox: Anchor | null;
  // What the door, with the lamp over it once that is there, and the guard at it cover of the
  // canvas, each once it stands in the room and is in sight: the approval card, which comes
  // out at the door, leaves them in sight (components/Room3D/placeCard.ts). A point says where
  // a thing is, and not how large the room draws it.
  outlines?: { door?: Outline; guard?: Outline };
  // Where a request waits at the door, whether or not one is there now: the place of a request
  // that is on its way to wait, for the approval card to stand clear of from the start.
  doorWait?: Anchor;
  // Always there, and empty until a part fills them: what stands in and round the room, the
  // tools on its floor, the door's rule plates, each by its "host:port", and the requests on
  // their way, in the order the room part holds them, each with the id its `capsule` command
  // gave it, if it gave one, and `arrived` once it has reached the door (or the glass): the
  // words over the room stamp a request then, not as it sets off.
  objects: Partial<Record<RoomObjectId, Anchor>>;
  tools: Partial<Record<ToolId, Anchor>>;
  plates: Record<string, Anchor>;
  capsules: (Anchor & { id?: string; arrived?: boolean })[];
};
export type Picked =
  | { kind: 'tool'; id: ToolId }
  | { kind: 'object'; id: RoomObjectId }
  | { kind: 'plate'; host: string; port: number }
  | null;
// Why a world gives up for the flat room: its context was lost, it is too slow to draw, or
// something in it threw, as it was told of the session or as it drew a frame.
export type FallbackReason = 'context-lost' | 'too-slow' | 'error';
export type WorldOptions = {
  reducedMotion: boolean;
  quality: QualityStep; // where the governor starts
  governed: boolean; // false: never fall back for speed (?room=3d)
  still: boolean; // draw one frame per change and never animate (the take-home's still)
  onAnchors: (anchors: Anchors) => void; // after a drawn frame in which an anchor moved
  // The world gives up for the flat room; `why` is what was thrown, in its own words, where the
  // reason is an error the world caught.
  onFallback: (reason: FallbackReason, why?: string) => void;
  onStep: (step: QualityStep) => void; // as the governor steps quality down
  onFps: (fps: number, step: QualityStep) => void; // about once a second while drawing
  onReady: (info: { gpu: string }) => void;
  // As the attendee's look leaves the view's own (false), and as it comes home (true).
  onLook?: (home: boolean) => void;
  // A tool standing in the room is dragged: as the drag starts, as it moves, and as it ends, over
  // the room's floor or off it. Off the floor at its end, the visitor took the tool out.
  onDragTool?: (id: ToolId, phase: 'start' | 'move' | 'end', onFloor: boolean) => void;
  // The beat a piece plays as it goes in, for the caption over the room, and null once its beats
  // are over.
  onBeat?: (beat: Beat | null) => void;
};
export interface World {
  apply(commands: SceneCommand[]): void;
  resize(width: number, height: number): void; // CSS px
  // How much of the canvas the panels over it cover, in CSS px from each edge: the room is framed
  // in the rest. The first is where the room starts; a change slides it over.
  setInsets(insets: Insets): void;
  setReducedMotion(on: boolean): void;
  // Whether the attendee's hands turn, shift and zoom the room, and move what is in it. Off, the
  // look eases home and the canvas takes no hands, until it is on again.
  setLookEnabled(on: boolean): void;
  pick(x: number, y: number): Picked; // CSS px from the canvas's top-left
  // The point of the room's floor under a point of the canvas, in CSS px from its top-left, in
  // the room's frame; null where the floor is not under it: inside |x| ≤ 2.93 and |z| ≤ 1.93.
  floorAt(x: number, y: number): { x: number; z: number } | null;
  resetView(): void; // bring the attendee's look home: by the ease, or at once with calm motion
  settle(): void; // finish every animation at its end state now
  dispose(): void;
}

// How far an anchor moves, in CSS px, before the host hears of it.
const ANCHOR_MOVE = 0.5;

// How long the room is left alone, after the attendee last turned, zoomed or shifted it, before
// the look comes home by itself, so that the next attendee finds the room as designed; and how long
// the way home takes, as the camera's way back from a close look (camera.ts).
const LOOK_RETURN_MS = 30_000;
const LOOK_HOME_MS = 1400;
// The least the camera is taken to stand over the floor, for a drag across it, as a share of
// straight up: lower, a shift across the floor would run away under the pointer.
const PAN_SLOPE_MIN = 0.3;
// How long after the canvas takes a new size a change of the panels over it still belongs to
// that resize: the host hears of a page's new size and of its panels' new widths a moment apart.
const WITH_RESIZE_MS = 250;

const hidden = (): Anchor => ({ x: 0, y: 0, visible: false });

// The anchors before any part has put its own: nothing in sight.
const noAnchors = (): Anchors => ({
  door: hidden(),
  robotHead: hidden(),
  dropBox: null,
  objects: {},
  tools: {},
  plates: {},
  capsules: [],
});

// Throws Error('no-webgl2') where the browser has no WebGL2, or the canvas gives no context.
export function createWorld(canvas: HTMLCanvasElement, options: WorldOptions): World {
  if (!hasWebGL2()) throw new Error('no-webgl2');
  const clock = () => performance.now();
  const tweens = new Tweens(clock);
  const scene = new Scene();
  const rig = new CameraRig(tweens, 'room');
  let gl: Renderer;
  try {
    gl = createRenderer(canvas, scene, rig.camera);
  } catch {
    throw new Error('no-webgl2');
  }
  setEnvironment(gl.environment);
  buildStage(scene, gl.environment);

  let quality = options.quality;
  let reducedMotion = options.reducedMotion;
  let gone = false;
  let fell = false;
  let ready = false;
  let drawing = false;
  // A wake for the next tween that waits, while nothing moves.
  let later: ReturnType<typeof setTimeout> | null = null;
  // The canvas's size in CSS px, and the frame rate's count toward its next report.
  const size = { w: 0, h: 0 };
  const rate = { ms: 0, frames: 0 };
  let anchors: Anchors | null = null;

  // The room's first seconds are its warm-up, which no ruling counts.
  const governor = new QualityGovernor(options.quality, options.governed, WARM_UP_MS);
  const loop = new Loop(draw, onFrame);

  // The ray from the camera through a point of the canvas, in CSS px from its top-left: the
  // world's one ray, set anew for each pointer asked about. A canvas with no size yet has no
  // points: the ray then runs through its middle.
  const ray = new Raycaster();
  const pointer = new Vector2();
  function rayAt(x: number, y: number): Raycaster {
    if (size.w === 0 || size.h === 0) pointer.set(0, 0);
    else pointer.set((x / size.w) * 2 - 1, -(y / size.h) * 2 + 1);
    ray.setFromCamera(pointer, rig.camera);
    return ray;
  }

  function floorAt(x: number, y: number): { x: number; z: number } | null {
    if (gone || size.w === 0 || size.h === 0) return null;
    return floorPoint(rayAt(x, y).ray);
  }

  const ctx: PartContext = {
    scene,
    tweens,
    reducedMotion: () => reducedMotion,
    quality: () => quality,
    // A part's wake while it updates is its update's answer: return true instead.
    wake: () => {
      if (!drawing) loop.wake();
    },
    ray: rayAt,
    floorAt,
    onDragTool: (id, phase, onFloor) => options.onDragTool?.(id, phase, onFloor),
    onBeat: (beat) => options.onBeat?.(beat),
  };
  const parts: ScenePart[] = [
    createBoothRoomPart(ctx),
    createToolsPart(ctx),
    createPiecesPart(ctx),
  ];
  shadowsFor(scene);
  gl.setQuality(quality);
  for (const part of parts) part.setQuality(quality);
  // Every shader the room may draw compiles while it loads, before its first frame and the host's
  // onReady: those of what it still hides among them, the tools and the pieces to come, rather
  // than as each first drops in, a stall each that would count against the quality step.
  gl.warm();

  // What the camera frames, by the commands so far (camera.ts: the whole room, or a close look
  // while one is asked for), whether a snapshot has come yet, and whether the host has said what
  // the panels cover.
  let framing = UNFRAMED;
  let synced = false;
  let insetsSaid = false;
  // When the canvas last took a new size.
  let resizedAt = Number.NEGATIVE_INFINITY;

  // With calm motion the camera holds the whole room and never moves: a change of view cuts.
  function aim(cut: boolean): void {
    rig.go(viewFor(framing, reducedMotion), !cut && !reducedMotion && !options.still);
  }

  // The attendee's look over the view (look.ts), the hands that set it (controls.ts), and the way
  // home: when asked (Reset view, the home command, the look switched off), or by itself once the
  // room is left alone, each by the ease, or a cut with calm motion. The take-home's still room
  // takes no hands. `homing` owns the way home's tween, so a hand can cancel it.
  const homing = {};
  let look: Look = HOME;
  let home = true;
  let returnAt: ReturnType<typeof setTimeout> | null = null;
  let controls: LookControls | null = null;
  let lookOn = true;
  // The part that took the press under way, to drag a thing of its own.
  let holder: ScenePart | null = null;

  function setLook(next: Look): void {
    look = next;
    rig.setLook(next);
    hook.look = next;
    const now = isHome(next);
    if (now !== home) {
      home = now;
      options.onLook?.(now);
    }
    // A step of the way home comes while drawing, in the frame that draws it.
    if (!drawing) loop.wake();
  }

  // The attendee's hand: it ends any way home, and starts the wait for the next.
  function looked(next: Look): void {
    tweens.cancel(homing);
    setLook(next);
    if (returnAt !== null) clearTimeout(returnAt);
    returnAt = setTimeout(() => {
      returnAt = null;
      goHome();
    }, LOOK_RETURN_MS);
  }

  function goHome(): void {
    tweens.cancel(homing);
    if (home) return;
    if (reducedMotion || options.still) {
      setLook(HOME);
      return;
    }
    const from = look;
    tweens.to({}, {}, LOOK_HOME_MS, {
      owner: homing,
      ease: EASE.io,
      onUpdate: (e) => setLook(mixLook(from, HOME, e)),
      onDone: () => setLook(HOME),
    });
    loop.wake();
  }

  // The look comes home now, not after the wait: asked for.
  function comeHome(): void {
    if (returnAt !== null) clearTimeout(returnAt);
    returnAt = null;
    goHome();
  }

  if (!options.still) {
    const input: LookInput = {
      // A drag across the whole canvas turns the room once round, or from the floor to the top.
      turn: (dx, dy) => {
        if (size.w === 0 || size.h === 0) return;
        const dAz = (-2 * Math.PI * dx) / size.w;
        const dEl = (Math.PI * dy) / size.h;
        looked(turned(look, dAz, dEl, rig.viewOrbit.el));
      },
      // A shift keeps the floor under the pointer, near enough: so much of the scene a px of the
      // canvas is at the point the camera looks at, across the camera's right and, foreshortened
      // by how low the camera stands, along its way.
      pan: (dx, dy) => {
        if (size.h === 0) return;
        const { az, el, dist } = rig.orbit;
        const perPx = (2 * dist * Math.tan((rig.camera.fov * Math.PI) / 360)) / size.h;
        const across = -dx * perPx;
        const along = (dy * perPx) / Math.max(PAN_SLOPE_MIN, Math.sin(el));
        looked(
          panned(
            look,
            across * Math.cos(az) - along * Math.sin(az),
            -across * Math.sin(az) - along * Math.cos(az),
          ),
        );
      },
      zoom: (factor) => looked(zoomed(look, factor)),
    };
    // A press is offered to each part in turn before it turns the room: the first to take it
    // holds it, and hears where it is dragged and where it is let go.
    controls = attachLookControls(canvas, input, {
      grab: (x, y) => {
        holder = parts.find((part) => part.grab?.(x, y) === true) ?? null;
        if (holder !== null) loop.wake();
        return holder !== null;
      },
      drag: (x, y) => {
        holder?.drag?.(x, y);
        loop.wake();
      },
      release: (x, y, lost) => {
        holder?.release?.(x, y, lost);
        holder = null;
        loop.wake();
      },
    });
  }

  function settleAll(): void {
    tweens.settle();
    for (const part of parts) part.settle();
  }

  // A frame. What a part, a tween or the renderer throws in it ends the room, for the flat one
  // (broke): a loop left to die on it would leave a frozen picture on the page.
  function draw(_now: number, dt: number): boolean {
    if (later !== null) clearTimeout(later);
    later = null;
    if (fell) return false;
    drawing = true;
    let moving: boolean;
    try {
      const now = clock();
      moving = tweens.update(now);
      for (const part of parts) if (part.update(now, dt)) moving = true;
      // The fog keeps its depth round the room, however far the camera stands to fit it.
      if (scene.fog instanceof Fog) Object.assign(scene.fog, fogFor(rig.roomDist));
      gl.render();
      hook.programs = gl.programs();
      reportAnchors();
    } catch (error) {
      broke(error);
      return false;
    } finally {
      drawing = false;
    }
    if (!ready) {
      ready = true;
      hook.ready = true;
      options.onReady({ gpu: gl.gpu() });
    }
    if (options.still) return false;
    if (!moving) wakeForNext();
    return moving;
  }

  // Nothing renders while nothing moves; a tween that waits to start wakes the loop when it does.
  function wakeForNext(): void {
    const at = tweens.nextStart();
    if (at === null) return;
    later = setTimeout(
      () => {
        later = null;
        loop.wake();
      },
      Math.max(0, at - clock()),
    );
  }

  function onFrame(ms: number): void {
    rate.ms += ms;
    rate.frames += 1;
    if (rate.ms >= 1000) {
      const fps = Math.round((rate.frames * 1000) / rate.ms);
      rate.ms = 0;
      rate.frames = 0;
      hook.fps = fps;
      options.onFps(fps, quality);
    }
    const { step, fallback } = governor.frame(ms);
    if (fallback) fallBack('too-slow');
    else if (step !== quality) {
      setQuality(step);
      options.onStep(step);
    }
  }

  function setQuality(step: QualityStep): void {
    const glassGoes = quality < 1 && step >= 1;
    const shadowsGo = quality < 3 && step >= 3;
    quality = step;
    hook.step = step;
    gl.setQuality(step);
    for (const part of parts) part.setQuality(step);
    // Whether shadows are drawn is compiled into each material's shader.
    if (shadowsGo) {
      scene.traverse((o) => {
        const { material } = o as Partial<Mesh>;
        const all: Material[] = material === undefined ? [] : [material].flat();
        for (const m of all) m.needsUpdate = true;
      });
    }
    // A step that changes the materials, the glass at 1 and every shader at 3, compiles them now,
    // all at once, the hidden ones too: one stall at the step, rather than one more as each
    // hidden thing first shows.
    if (glassGoes || shadowsGo) {
      gl.warm();
      hook.programs = gl.programs();
    }
    loop.wake();
  }

  function fallBack(reason: FallbackReason, why?: string): void {
    if (fell || gone) return;
    fell = true;
    loop.stop();
    if (why === undefined) options.onFallback(reason);
    else options.onFallback(reason, why);
  }

  // Something in the room threw. Nothing above the world would catch it: thrown on to the host
  // it would unmount the page, and in a frame it would end the loop with the picture frozen.
  // The world says what it was, once, and gives up for the flat room, which draws the same
  // session. From then on it is told nothing and draws nothing, so nothing breaks twice.
  function broke(error: unknown): void {
    console.error('The 3D room stopped on an error, and the flat room takes its place:', error);
    fallBack('error', error instanceof Error ? error.message : String(error));
  }

  const point = new Vector3();
  function project(p: Vector3): Anchor {
    point.copy(p).project(rig.camera);
    return {
      x: (point.x * 0.5 + 0.5) * size.w,
      y: (-point.y * 0.5 + 0.5) * size.h,
      // In front of the camera and inside the canvas.
      visible: Math.abs(point.z) < 1 && Math.abs(point.x) <= 1 && Math.abs(point.y) <= 1,
    };
  }

  function reportAnchors(): void {
    const next = noAnchors();
    for (const part of parts) part.anchors(next, project);
    if (anchors !== null && !moved(anchors, next)) return;
    anchors = next;
    hook.anchors = next;
    options.onAnchors(next);
  }

  const world: World = {
    apply(commands) {
      if (gone || fell) return;
      keepCommands(hook, commands);
      let cut = false;
      try {
        for (const c of commands) {
          // The first snapshot is where the camera starts, not somewhere it travels to.
          if (c.kind === 'boothSync' && !synced) {
            synced = true;
            cut = true;
          }
          // The camera's own: the attendee's look comes home, so that what comes next is seen.
          if (c.kind === 'home') comeHome();
          framing = reframe(framing, c);
          // Every part hears every command, and acts on the objects it owns.
          for (const part of parts) part.apply(c);
        }
        aim(cut);
        if (options.still) settleAll();
      } catch (error) {
        broke(error);
        return;
      }
      loop.wake();
    },
    resize(width, height) {
      if (gone || width <= 0 || height <= 0 || (width === size.w && height === size.h)) return;
      size.w = width;
      size.h = height;
      resizedAt = clock();
      gl.setSize(width, height);
      rig.setSize(width, height);
      if (options.still) settleAll();
      loop.wake();
    },
    setInsets(insets) {
      if (gone) return;
      // The first framing is where the room starts; after it the room slides to its new place
      // as the panels change, or is there at once with calm motion. Panels that change with the
      // page's size are part of the resize, which cuts.
      const withResize = clock() - resizedAt < WITH_RESIZE_MS;
      rig.setInsets(insets, insetsSaid && !withResize && !reducedMotion && !options.still);
      insetsSaid = true;
      if (options.still) settleAll();
      loop.wake();
    },
    setReducedMotion(on) {
      if (gone) return;
      reducedMotion = on;
      aim(true);
      loop.wake();
    },
    setLookEnabled(on) {
      if (gone || on === lookOn) return;
      lookOn = on;
      controls?.setEnabled(on);
      if (!on) comeHome();
    },
    pick(x, y) {
      if (gone || size.w === 0 || size.h === 0) return null;
      const from = rayAt(x, y);
      return foremost(parts.map((part) => part.pick(from)));
    },
    floorAt,
    resetView() {
      if (gone) return;
      comeHome();
    },
    settle() {
      if (gone || fell) return;
      try {
        settleAll();
      } catch (error) {
        broke(error);
        return;
      }
      // Drawn now, so that what the test reads next, such as the anchors, is the room at rest.
      if (draw(clock(), 0)) loop.wake();
    },
    dispose() {
      if (gone) return;
      gone = true;
      loop.stop();
      if (later !== null) clearTimeout(later);
      if (returnAt !== null) clearTimeout(returnAt);
      controls?.dispose();
      // Before the renderer lets go of its context (renderer.ts): the loss that causes is no
      // fallback, and `gone` already says so to fallBack.
      canvas.removeEventListener('webglcontextlost', onLost);
      document.removeEventListener('visibilitychange', onVisibility);
      // Each part by itself: one left half told by the throw that felled the world may throw
      // as it goes, and the rest must go all the same, the renderer's context among it.
      for (const part of parts) {
        try {
          part.dispose();
        } catch (error) {
          console.error('A part of the 3D room threw as the room was let go:', error);
        }
      }
      disposeTree(scene);
      dropEnvironment(gl.environment);
      gl.dispose();
      dropHook(hook);
    },
  };

  const hook = createHook(world, quality);
  hook.programs = gl.programs();
  const onLost = () => fallBack('context-lost');
  canvas.addEventListener('webglcontextlost', onLost);
  // A hidden page draws nothing.
  const onVisibility = () => (document.hidden ? loop.pause() : loop.resume());
  document.addEventListener('visibilitychange', onVisibility);
  if (document.hidden) loop.pause();

  world.resize(canvas.clientWidth, canvas.clientHeight);
  loop.wake();
  return world;
}

// What a pick finds, of what each part found along the pointer's ray: the one in front. The glass
// is behind any other answer, however near it is, as everything in the room stands behind it.
// Of two others that both say how far along the ray they are, the nearer is in front. Else the
// kinds say: a rule plate, small on the door's face; then a tool, which a press may drag; then an
// object. Of two alike, the part asked first keeps it.
function foremost(found: PartPick[]): Picked {
  type Found = NonNullable<PartPick>;
  const glass = (p: Found) => p.kind === 'object' && p.id === 'glass';
  const rank = (p: Found) => (p.kind === 'plate' ? 0 : p.kind === 'tool' ? 1 : 2);
  const inFront = (a: Found, b: Found) => {
    if (glass(a) !== glass(b)) return glass(b);
    if (a.distance !== undefined && b.distance !== undefined && a.distance !== b.distance) {
      return a.distance < b.distance;
    }
    return rank(a) < rank(b);
  };
  let best: Found | null = null;
  for (const next of found) {
    if (next !== null && (best === null || inFront(next, best))) best = next;
  }
  if (best === null) return null;
  // The host hears what was found, not how far.
  const what = { ...best };
  delete what.distance;
  return what;
}

const isAnchor = (v: unknown): v is Anchor =>
  typeof v === 'object' &&
  v !== null &&
  typeof (v as Anchor).x === 'number' &&
  typeof (v as Anchor).y === 'number' &&
  typeof (v as Anchor).visible === 'boolean';

// Whether any anchor moved more than ANCHOR_MOVE, showed, hid, came or went. Every field of the
// anchors is compared, whatever its shape: an anchor, or none; anchors by name; a row of them.
function moved(a: unknown, b: unknown): boolean {
  if (isAnchor(a) && isAnchor(b)) {
    return (
      a.visible !== b.visible ||
      Math.abs(a.x - b.x) > ANCHOR_MOVE ||
      Math.abs(a.y - b.y) > ANCHOR_MOVE
    );
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length !== b.length || a.some((each, i) => moved(each, b[i]));
  }
  if (typeof a === 'object' && a !== null && typeof b === 'object' && b !== null) {
    if (Array.isArray(a) || Array.isArray(b) || isAnchor(a) || isAnchor(b)) return true;
    const [x, y] = [a as Record<string, unknown>, b as Record<string, unknown>];
    return [...new Set([...Object.keys(x), ...Object.keys(y)])].some((k) => moved(x[k], y[k]));
  }
  // One that is not there, on either side, or both.
  return (a ?? null) !== (b ?? null);
}
