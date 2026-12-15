import {
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
  useContext,
  useEffect,
  useEffectEvent,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { byTouch, fingerReach } from '../../a11y/touch';
import { SnapshotsContext } from '../../api/stream';
import type { PieceName } from '../../api/types';
import { selectFromPick } from '../../content/roomLabels';
import { type BoothInput, directBooth } from '../../director/booth';
import { useCalmMotion } from '../../hooks/useCalmMotion';
import type {
  Anchors,
  Beat,
  FallbackReason,
  Insets,
  Picked,
  RoomHandle,
  SceneCommand,
  World,
  WorldOptions,
} from '../../scene';
import { FALLBACK_FPS, QUALITY_START, type QualityStep } from '../../scene/engine/quality';
import { hasWebGL2, softwareOnly } from '../../scene/webgl';
import { setRoomStatus } from '../../state/roomStatus';
import {
  qualityOverride,
  rememberFallback,
  rememberStep,
  rememberedFallback,
  rememberedStep,
  roomOverride,
} from './override';
import { BoothWords } from './BoothWords';
import type { Box } from './placeCard';
import { WorldFactoryContext } from './worldFactory';
import './Room3D.css';

// The booth room, on the stage and as the take-home's still: the room of the five-piece flow,
// which its director drives (director/booth.ts) and its words stand over (BoothWords). Its input
// says whether it is the still (`frozen`).
export type BoothRoom3DProps = {
  label: 'The room';
  input: BoothInput;
  bubble: string | null; // the robot's line (useBoothBubble)
  approvalCard?: ReactNode; // comes out at the door
  // The stage's room, which fills the page behind its panels: how much of the room the panels
  // cover, in CSS px from each edge, so that the camera frames the room in the rest.
  insets?: Insets;
  // Whether the attendee's hands turn, shift and zoom the room: not while the chat is wide over
  // it. On unless said.
  lookEnabled?: boolean;
  // A tool standing in the room is dragged, and the beat a piece plays as it goes in (WorldOptions).
  onDragTool?: WorldOptions['onDragTool'];
  onBeat?: WorldOptions['onBeat'];
  // What the screen holds of the room: the floor under a point of the page (RoomHandle). Null
  // while the 2D room is drawn in its place.
  ref?: Ref<RoomHandle>;
  // The piece whose explainer is open, and the way to open one from a piece's thing.
  selectedPiece?: PieceName | null;
  onSelectPiece?: (piece: PieceName) => void;
};

type HostProps = BoothRoom3DProps & {
  // RoomView's: the 3D room cannot be drawn here after all, and the 2D room takes its place.
  onFallback?: () => void;
};

// What the world is told as the session changes, by the room's director. `before` is the input
// the room last drew, or null for a room drawn from nothing: its first input, or the first after
// the stream's snapshot. `last` says which: null for the first, else the input the room last
// drew, whatever the stream did since. The tools already in arrive once, as the room first
// comes up, and a reconnect finds them standing; and what the room last saw under way, and the
// snapshot shows over, its director brings to rest.
function toldBy(
  before: BoothInput | null,
  input: BoothInput,
  last: BoothInput | null,
): SceneCommand[] {
  if (before !== null) return directBooth(before, input);
  return directBooth(null, last === null ? input : { ...input, arriving: false }, last);
}

// Why the 2D room is drawn in the 3D room's place, as the presenter's Health panel says it; an
// error is said with what was thrown after it.
const WHY: Record<FallbackReason, string> = {
  'context-lost': 'the WebGL context was lost',
  'too-slow': `too slow, under ${FALLBACK_FPS} fps`,
  error: 'the scene stopped on an error',
};

// Why the 3D room cannot be drawn here at all, in `session`: the address asks for the flat room, a
// 3D room gave up for being too slow earlier in this tab and session, the browser has no WebGL2,
// or it has no GPU to draw it with: a room drawn in software alone is a frame or two a second,
// which it would take most of a minute to give up on, in every session. Null where it can be.
// ?room=3d draws it whatever an earlier room met, and whatever draws it.
function cannotDraw(session: string): string | null {
  const asked = roomOverride();
  if (asked === '2d') return '?room=2d';
  const before = asked === '3d' ? null : rememberedFallback(session);
  if (before !== null) return before;
  if (!hasWebGL2()) return 'no WebGL2 in this browser';
  if (asked !== '3d' && softwareOnly()) return 'no GPU: this browser draws WebGL in software';
  return null;
}

// The quality step the 3D room starts at, in `session`: the address's; else the step the rooms
// before it in this tab and session stepped down to, or the frame-rate gate's where none did.
function startStep(session: string): QualityStep {
  const reached = rememberedStep(session);
  return qualityOverride() ?? (Math.max(QUALITY_START, reached ?? QUALITY_START) as QualityStep);
}

// The 3D room on a screen: one world for as long as the room is on screen, which the director's
// commands drive from the session (director/booth.ts), with the room's words over it (BoothWords).
// It falls back to the 2D room, which RoomView then draws, for each of these reasons, and says
// which to the presenter's Health panel (state/roomStatus.ts):
// - before anything is drawn (cannotDraw): the address asks for the flat room (?room=2d); a 3D
//   room was too slow earlier in this tab and session; the browser has no WebGL2; or it has no
//   GPU, and would draw WebGL in software;
// - the scene does not start: its chunk does not load, or the world cannot be made;
// - the world gives up (WHY): its context is lost, it is too slow, or it caught a throw of its
//   own, as it was told of the session or as it drew a frame, which it says with the throw;
// - the director throws on the session, or the world throws as it is told (stopped).
// A throw as the room's words are drawn is no reason of this room's: the stage's net catches it
// and draws the flat room, or no room where that throws too (components/stage/StageRoom.tsx).
// The tab remembers a room too slow for the session's rooms after it, and the step a room
// stepped down to, where the next room starts. Until the first frame is drawn, the room's
// canvas says it is being set up.
export function Room3D({
  label,
  input,
  bubble,
  approvalCard,
  insets,
  lookEnabled = true,
  onDragTool,
  onBeat,
  ref,
  selectedPiece = null,
  onSelectPiece,
  onFallback,
}: HostProps) {
  // The take-home's still of the room.
  const still = input.mode === 'frozen';
  const sessionId = input.view.id;
  const factory = useContext(WorldFactoryContext);
  const snapshots = useContext(SnapshotsContext);
  const calm = useCalmMotion();
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [world, setWorld] = useState<World | null>(null);
  const [ready, setReady] = useState(false);
  const [anchors, setAnchors] = useState<Anchors | null>(null);
  // Whether the attendee's look round the room is the view's own: while it is not, the room
  // offers the way back (BoothWords: Reset view).
  const [lookHome, setLookHome] = useState(true);
  const [size, setSize] = useState<Box>({ w: 0, h: 0 });
  // Calm motion as the world has it: as it was made, then as it was last told.
  const told = useRef<boolean | null>(null);

  const fallBack = useEffectEvent((reason: string) => {
    setRoomStatus({ kind: '2d', reason, fps: null, step: null });
    onFallback?.();
  });

  // The director, or the world as it is told, threw: nothing above the room would catch it, and
  // the page would go with the effect that told it. It is said once, here, where the world has
  // not said it itself, and the flat room takes the 3D room's place, with the same session.
  const stopped = useEffectEvent((error: unknown) => {
    console.error('The 3D room stopped on an error, and the flat room takes its place:', error);
    const why = error instanceof Error ? error.message : String(error);
    fallBack(`${WHY.error}: ${why}`);
  });

  // What the tab remembers of the room, for the session on screen (override.ts).
  const tooSlow = useEffectEvent((reason: string) => rememberFallback(sessionId, reason));
  const stepped = useEffectEvent((step: QualityStep) => rememberStep(sessionId, step));

  // What the world tells the screen, as the screen listens now: the world keeps the options it
  // was made with.
  const dragTool = useEffectEvent<NonNullable<WorldOptions['onDragTool']>>((id, phase, onFloor) =>
    onDragTool?.(id, phase, onFloor),
  );
  // The beat a piece plays, for the room's caption: kept with the session it was said in, so
  // that a caption never outlives its session.
  const [said, setSaid] = useState<{ session: string; beat: Beat | null } | null>(null);
  const beat = useEffectEvent<NonNullable<WorldOptions['onBeat']>>((next) => {
    setSaid({ session: sessionId, beat: next });
    onBeat?.(next);
  });

  // What the room's director is told with the session, which the room alone knows: whether the
  // sandbox's beats are playing in it, and whether it moves calmly. A later piece's sub-step,
  // as a key going into the safe, has a caption too, and is no beat of the sandbox's.
  const playing =
    said !== null && said.session === sessionId && said.beat?.piece === 'sandbox';
  const directed = useMemo(() => ({ ...input, beats: playing, calm }), [input, playing, calm]);

  // Makes the world on `on`, with the room's calm motion and stillness as they are now. `alive`
  // says whether the room is still on screen: a world that comes after it has gone is let go.
  const make = useEffectEvent((on: HTMLCanvasElement, alive: () => boolean) => {
    told.current = calm;
    const options: WorldOptions = {
      reducedMotion: calm,
      quality: startStep(sessionId),
      governed: roomOverride() !== '3d',
      still,
      onAnchors: (next) => {
        if (alive()) setAnchors(next);
      },
      // A machine too slow for this screen's room is for the next screen's: the tab keeps it for
      // the session. A lost context, as a GPU reset or a laptop waking from sleep gives, is this
      // room's alone: the next room tries again.
      onFallback: (reason, why) => {
        if (!alive()) return;
        if (reason === 'too-slow') tooSlow(WHY[reason]);
        // What the world caught, in its own words, as the director's and the host's are said.
        fallBack(why === undefined ? WHY[reason] : `${WHY[reason]}: ${why}`);
      },
      onStep: (step) => {
        if (alive()) stepped(step);
      },
      onFps: (fps, step) => {
        if (alive()) setRoomStatus({ fps, step });
      },
      onReady: ({ gpu }) => {
        if (!alive()) return;
        setReady(true);
        setRoomStatus({ gpu });
      },
      onLook: (home) => {
        if (alive()) setLookHome(home);
      },
      onDragTool: (id, phase, onFloor) => {
        if (alive()) dragTool(id, phase, onFloor);
      },
      onBeat: (next) => {
        if (alive()) beat(next);
      },
    };
    return factory(on, options);
  });

  // The floor under a point of the page, for the screen that holds the room (RoomHandle): the
  // world is asked in the canvas's own px. Until the world is made there is no floor to find.
  useImperativeHandle(
    ref,
    () => ({
      floorAt(x, y) {
        const box = canvas.current?.getBoundingClientRect();
        if (world === null || box === undefined) return null;
        return world.floorAt(x - box.left, y - box.top);
      },
    }),
    [world],
  );

  // The way back from wherever the attendee has turned, zoomed or shifted the room (BoothWords:
  // Reset view, which goes as the look comes home).
  const onResetView = () => world?.resetView();

  // The flat room where the 3D one cannot be drawn at all, decided before anything is painted;
  // else the room's status is the 3D room's from the first frame on.
  const flat = useRef(false);
  const decide = useEffectEvent(() => {
    const why = cannotDraw(sessionId);
    flat.current = why !== null;
    if (why !== null) fallBack(why);
    else {
      const step = startStep(sessionId);
      setRoomStatus({ kind: '3d', reason: null, fps: null, step, gpu: null });
    }
  });
  useLayoutEffect(() => decide(), []);

  // One world for the room's time on screen. It is made a moment after the room's effects have
  // run, so only once on the dev server: there StrictMode runs every effect a second time, with the
  // first run's cleanup between, in the same turn, and a world made and let go at once would take
  // the scene's shared environment, and its test hook, from the one that stays. The layout effects'
  // second run comes a turn after their first: hence a passive effect, whose runs share a turn.
  useEffect(() => {
    const on = canvas.current;
    if (flat.current || on === null) return;
    let gone = false;
    let made: World | null = null;
    const alive = () => !gone;
    void Promise.resolve().then(async () => {
      if (gone) return;
      let next: World;
      try {
        next = await make(on, alive);
      } catch (error) {
        const why = error instanceof Error ? error.message : String(error);
        if (!gone) fallBack(`the scene did not start: ${why}`);
        return;
      }
      if (gone) {
        next.dispose();
        return;
      }
      made = next;
      setWorld(next);
    });
    return () => {
      gone = true;
      made?.dispose();
    };
  }, []);

  // The world's size is the room's box.
  useEffect(() => {
    const box = root.current;
    if (box === null || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) =>
      setSize({ w: entry.contentRect.width, h: entry.contentRect.height }),
    );
    observer.observe(box);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (world !== null && size.w > 0 && size.h > 0) world.resize(size.w, size.h);
  }, [world, size]);

  useEffect(() => {
    if (world === null || told.current === calm) return;
    told.current = calm;
    world.setReducedMotion(calm);
  }, [world, calm]);

  // What the panels cover, told as it changes: each edge by its number, as a render may hand the
  // same insets over anew.
  const { left, right, top, bottom } = insets ?? {};
  useEffect(() => {
    if (world === null) return;
    if (left === undefined || right === undefined || top === undefined || bottom === undefined) {
      return;
    }
    world.setInsets({ left, right, top, bottom });
  }, [world, left, right, top, bottom]);

  useEffect(() => {
    world?.setLookEnabled(lookEnabled);
  }, [world, lookEnabled]);

  // The session as the room last drew it, and the stream's snapshots as it last counted them. Each
  // new input is told to the world as what changed since; the first, and the first after a
  // snapshot, as the room as it stands: a reconnect's snapshot rebuilds the view from nothing, and
  // the director, which only compares two views, cannot tell it from a change.
  const drawn = useRef<BoothInput | null>(null);
  const counted = useRef(snapshots);
  useEffect(() => {
    if (world === null) return;
    const last = drawn.current;
    const before = counted.current === snapshots ? last : null;
    counted.current = snapshots;
    drawn.current = directed;
    try {
      const commands = toldBy(before, directed, last);
      if (commands.length > 0) world.apply(commands);
    } catch (error) {
      stopped(error);
    }
  }, [world, directed, snapshots]);

  // What the pointer is over in the scene, as the world picks it: its words show as they do with
  // the pointer on them. The scene is picked at most once a frame, at the pointer's latest place.
  const [pointed, setPointed] = useState<Picked>(null);
  const pointer = useRef<{ x: number; y: number } | null>(null);
  const picking = useRef<number | null>(null);
  const onPointerMove = (event: PointerEvent<HTMLCanvasElement>) => {
    pointer.current = { x: event.clientX, y: event.clientY };
    // A button held is a drag that turns or shifts the room (scene/engine/controls.ts): nothing
    // under the pointer is pointed at while it goes, and what was points no more.
    if (event.buttons !== 0) {
      if (picking.current !== null) cancelAnimationFrame(picking.current);
      picking.current = null;
      setPointed((was) => (was === null ? was : null));
      return;
    }
    if (world === null || picking.current !== null) return;
    picking.current = requestAnimationFrame(() => {
      picking.current = null;
      const at = pointer.current;
      const box = canvas.current?.getBoundingClientRect();
      if (at === null || box === undefined) return;
      const picked = world.pick(at.x - box.left, at.y - box.top);
      setPointed((was) => (samePick(was, picked) ? was : picked));
    });
  };
  const onPointerLeave = () => {
    pointer.current = null;
    if (picking.current !== null) cancelAnimationFrame(picking.current);
    picking.current = null;
    setPointed(null);
  };
  useEffect(() => {
    const pending = picking;
    return () => {
      if (pending.current !== null) cancelAnimationFrame(pending.current);
    };
  }, []);

  // A tap on the scene. The room's words take no pointer: a tap on a piece's thing opens that
  // piece's explainer (selectFromPick); on any other thing it gives the thing's place the focus,
  // which shows its label, as a touch has no pointer to rest on it. The second click of a double
  // click does nothing.
  const onTap = (event: MouseEvent<HTMLCanvasElement>) => {
    if (world === null || event.detail > 1) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    // A finger's tap is on the first thing within its reach (fingerReach), and the room's glass,
    // which everything in the room stands behind, is its only where nothing else is.
    let picked = world.pick(x, y);
    if (byTouch() && (picked === null || isGlass(picked))) {
      for (const [nearX, nearY] of fingerReach(x, y).slice(1)) {
        const near = world.pick(nearX, nearY);
        if (near === null || isGlass(near)) continue;
        picked = near;
        break;
      }
    }
    if (selectFromPick(picked, input.view, onSelectPiece) !== null) return;
    const place =
      picked?.kind === 'object'
        ? `[data-object="${picked.id}"]`
        : picked?.kind === 'tool'
          ? `[data-tool="${picked.id}"]`
          : null;
    if (place !== null) root.current?.querySelector<HTMLElement>(place)?.focus();
  };

  const scene = (
    <>
      <canvas
        ref={canvas}
        className="room3d-canvas"
        aria-hidden="true"
        onClick={onTap}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
      />
      {!ready && (
        <p className="room3d-loading" role="status">
          Setting up the room…
        </p>
      )}
    </>
  );

  return (
    <BoothWords
      ref={root}
      label={label}
      state={input.state}
      view={input.view}
      config={input.config}
      anchors={anchors}
      pointed={pointed}
      room={size}
      insets={insets}
      bubble={bubble}
      beat={said !== null && said.session === sessionId ? said.beat : null}
      selectedPiece={selectedPiece}
      onSelectPiece={onSelectPiece}
      card={approvalCard}
      still={still}
      calm={calm}
      viewMoved={!lookHome}
      onResetView={onResetView}
    >
      {scene}
    </BoothWords>
  );
}

// Whether two picks find the same thing.
// Whether a pick is the room's glass, which is round everything in the room.
function isGlass(picked: NonNullable<Picked>): boolean {
  return picked.kind === 'object' && picked.id === 'glass';
}

function samePick(a: Picked, b: Picked): boolean {
  if (a === b) return true;
  if (a === null || b === null || a.kind !== b.kind) return false;
  if (a.kind === 'plate') return b.kind === 'plate' && a.host === b.host && a.port === b.port;
  return b.kind !== 'plate' && a.id === b.id;
}
