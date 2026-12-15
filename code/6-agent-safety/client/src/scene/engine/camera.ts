// The camera (mockup 13, 1998–2014, without its idle sway): it looks at the booth room from its
// home view (booth/layout.ts, CAM), or from a close look at the door, and eases between them as
// the mockup's does, round the point it looks at. It never sways on its own: it moves only when
// the view changes, by the framing that the commands leave, as the panels over the room change
// (fitRoom), and as the attendee turns, zooms or shifts it (look.ts), which rides over whichever
// view it is at.
//
// The room fills the page behind the stage's panels, so the home view is framed in what the
// panels leave free, whatever the page's shape. What is framed is the whole composition, as the
// mockup's stage frames it: the room and everything that stands round it, from the cabinets to
// the Gateway (booth/layout.ts, FRAME_POINTS). The camera stands as far off as fits it in the
// free rect, and the picture is shifted (the camera's view offset, as the live page slides its
// room for the Technical dock) until it is in the rect's middle. The fog keeps its depth round
// the room as the camera stands back (fogFor).
import { PerspectiveCamera } from 'three';
import { CAM, DOOR_FOCUS, FRAME_POINTS, GY } from '../booth/layout';
import type { Insets, SceneCommand } from '../commands';
import { wrapA } from '../helpers';
import { clamp, EL_MAX, EL_MIN, HOME, type Look } from './look';
import { EASE, type Tweens } from './tween';

// The whole room, or a close look at the door while a request waits there.
export type CameraView = 'room' | 'door';

// What the camera frames, as the commands leave it: the close look asked for, if any.
export type Framing = { look: Exclude<CameraView, 'room'> | null };

export const UNFRAMED: Framing = { look: null };

// The framing once `c` is applied.
export function reframe(framing: Framing, c: SceneCommand): Framing {
  switch (c.kind) {
    // A snapshot: the lamp over the door says whether a request waits there.
    case 'boothSync':
      return { look: c.state.lamp === 'amber' ? 'door' : null };
    case 'camera':
      return { look: c.focus === 'room' ? null : c.focus };
    default:
      return framing;
  }
}

// The view a framing asks for: the whole room, or the close look asked for. Calm motion holds
// the whole room.
export function viewFor(framing: Framing, reducedMotion: boolean): CameraView {
  return reducedMotion ? 'room' : (framing.look ?? 'room');
}

type Vec3 = [number, number, number];

// A close look, as the mockup's camFocus gives it at `amt` of its full strength: the camera's
// target moves 80% of the way to `point`, it comes 15% closer, and turns 0.06 and `turn` further
// round and 0.03 lower. The door's point is the mockup's.
const LOOKS: Record<Exclude<CameraView, 'room'>, { point: Vec3; amt: number; turn: number }> = {
  door: { point: DOOR_FOCUS, amt: 1, turn: 0 },
};

// How long each move takes, as the mockup's: toward a close look, and back from one.
const TO_LOOK_MS = 1200;
const FROM_LOOK_MS = 1400;

// How long the room takes to slide to its new place as the panels over it change: the live
// page's slide as its Technical dock opens.
export const INSETS_MS = 520;

// Where the camera is, as the mockup sets it: the point it looks at, how far round from the front
// and how far up it looks from, and how far away.
export type Orbit = { look: Vec3; az: number; el: number; dist: number };

// A view's orbit, its distance as a share of the whole room's: that one is the fit's to say.
function orbitOf(view: CameraView): Orbit {
  if (view === 'room') return { look: [...CAM.target], az: CAM.az, el: CAM.el, dist: 1 };
  const { point, amt, turn } = LOOKS[view];
  const k = 0.8 * amt;
  return {
    look: [0, 1, 2].map((i) => CAM.target[i] + (point[i] - CAM.target[i]) * k) as Vec3,
    az: CAM.az + 0.06 + turn,
    el: CAM.el - 0.03,
    dist: 1 - 0.15 * amt,
  };
}

// The way from one orbit to another, `e` of the way along: the shorter way round.
function mix(a: Orbit, b: Orbit, e: number): Orbit {
  const along = (x: number, y: number) => x + (y - x) * e;
  return {
    look: [along(a.look[0], b.look[0]), along(a.look[1], b.look[1]), along(a.look[2], b.look[2])],
    az: a.az + wrapA(b.az - a.az) * e,
    el: along(a.el, b.el),
    dist: along(a.dist, b.dist),
  };
}

// A view's orbit with the attendee's look over it: turned round and up from the view's angle,
// within the look's bounds, so far of the view's distance, and its point shifted across the floor.
export function composed(orbit: Orbit, look: Look): Orbit {
  return {
    look: [orbit.look[0] + look.dx, orbit.look[1], orbit.look[2] + look.dz],
    az: orbit.az + look.az,
    el: clamp(orbit.el + look.el, EL_MIN, EL_MAX),
    dist: orbit.dist * look.zoom,
  };
}

// How the whole room is framed: how far off the camera stands, in place of the mockup's own
// distance, and how far the picture is shifted from where the camera would draw it, in CSS px to
// the right and down.
export type Fit = { dist: number; shift: { x: number; y: number } };

const NO_INSETS: Insets = { left: 0, right: 0, top: 0, bottom: 0 };

// How much of the free rect is left clear on each side of the composition: little, so that the
// room is as large as the other branch's page has it, whose composition all but fills the band
// between its panels. On the stage's narrowest free rect, a 1280 px page with the Technical dock,
// it is still 8 px.
const MARGIN = 0.02;

// The nearest and the farthest the camera stands to fit the room: nearer, what stands in front of
// the pedestal would come at the lens; farther than any page asks for, where panels leave only a
// sliver free, the search stops, well inside what the lens draws.
const DIST_MIN = 6;
const DIST_MAX = 120;

// A point as the home view sees it, from the point the camera looks at: across, up, and toward
// the camera, in the scene's units.
type Seen = { x: number; y: number; back: number };

function seen(p: Vec3): Seen {
  const [sinAz, cosAz] = [Math.sin(CAM.az), Math.cos(CAM.az)];
  const [sinEl, cosEl] = [Math.sin(CAM.el), Math.cos(CAM.el)];
  const d = [p[0] - CAM.target[0], p[1] - CAM.target[1], p[2] - CAM.target[2]];
  return {
    x: d[0] * cosAz - d[2] * sinAz,
    y: -d[0] * sinEl * sinAz + d[1] * cosEl - d[2] * sinEl * cosAz,
    back: d[0] * cosEl * sinAz + d[1] * sinEl + d[2] * cosEl * cosAz,
  };
}

// What must stay in view, as the home view sees it: the layout's points are in the world's frame,
// GY over the scene's.
const COMPOSITION = FRAME_POINTS.map(([x, y, z]) => seen([x, y + GY, z]));

// The room framed in a canvas `size`, in CSS px, of which panels cover `insets` from each edge:
// the camera as near as keeps the box round the composition, as it is drawn, within the rect the
// panels leave free, with MARGIN of that rect to spare on every side, and the box in the rect's
// middle. A canvas with no size yet keeps the mockup's own distance.
export function fitRoom(size: { w: number; h: number }, insets: Insets = NO_INSETS): Fit {
  if (size.w <= 0 || size.h <= 0) return { dist: CAM.dist, shift: { x: 0, y: 0 } };
  // How many px a unit across takes, one unit from the lens.
  const focal = size.h / 2 / Math.tan((CAM.fov * Math.PI) / 360);
  const free = {
    w: Math.max(1, size.w - insets.left - insets.right),
    h: Math.max(1, size.h - insets.top - insets.bottom),
  };
  // The box round the composition as the camera draws it from `dist` away, in px from the
  // canvas's middle.
  const box = (dist: number) => {
    const at = COMPOSITION.map((p) => ({
      x: (focal * p.x) / (dist - p.back),
      y: (-focal * p.y) / (dist - p.back),
    }));
    const [xs, ys] = [at.map((p) => p.x), at.map((p) => p.y)];
    return {
      left: Math.min(...xs),
      right: Math.max(...xs),
      top: Math.min(...ys),
      bottom: Math.max(...ys),
    };
  };
  const fits = (dist: number) => {
    const { left, right, top, bottom } = box(dist);
    return right - left <= free.w * (1 - 2 * MARGIN) && bottom - top <= free.h * (1 - 2 * MARGIN);
  };
  // The composition looks smaller the farther the camera stands: the nearest distance that fits
  // is found by halving, to well under a px.
  let near = DIST_MIN;
  let far = DIST_MAX;
  for (let i = 0; i < 40; i++) {
    const between = (near + far) / 2;
    if (fits(between)) far = between;
    else near = between;
  }
  const { left, right, top, bottom } = box(far);
  return {
    dist: far,
    shift: {
      x: insets.left + free.w / 2 - size.w / 2 - (left + right) / 2,
      y: insets.top + free.h / 2 - size.h / 2 - (top + bottom) / 2,
    },
  };
}

// Where the fog starts and ends for a camera that stands `dist` from the point it looks at, to
// fit the whole room: as deep round the room as the mockup's, which runs from 24 to 44 for its
// own distance of 23.3. Left where the mockup has it, the fog would take the room as the camera
// stands back for a narrow page or the Technical dock.
export function fogFor(dist: number): { near: number; far: number } {
  return { near: dist + 0.7, far: dist + 20.7 };
}

export class CameraRig {
  readonly camera = new PerspectiveCamera(CAM.fov, 16 / 9, 0.1, 200);
  private readonly tweens: Tweens;
  // The view's own orbit, as the camera eases to it, its distance a share of the whole room's.
  private at: Orbit;
  private current: CameraView;
  private looking: Look = HOME;
  // The canvas, the panels over it as the room slides to them, and the framing they give.
  private size = { w: 0, h: 0 };
  private insets = NO_INSETS;
  private fit = fitRoom(this.size);
  // The owner of the slide as the panels change, and the insets it slides to, while it does.
  private readonly sliding = {};
  private slidingTo: Insets | null = null;

  constructor(tweens: Tweens, view: CameraView) {
    this.tweens = tweens;
    this.current = view;
    this.at = orbitOf(view);
    this.place();
  }

  get view(): CameraView {
    return this.current;
  }

  // The attendee's look, over the view.
  get look(): Look {
    return this.looking;
  }

  setLook(look: Look): void {
    this.looking = look;
    this.place();
  }

  // The view's own orbit, as the camera eases to it, without the attendee's look.
  get viewOrbit(): Orbit {
    return { ...this.at, dist: this.at.dist * this.fit.dist };
  }

  // Where the camera stands now: the view's orbit with the attendee's look over it.
  get orbit(): Orbit {
    return composed(this.viewOrbit, this.looking);
  }

  // How far the camera stands to fit the whole room, as it is framed now: whatever view it is
  // at, and whatever look is over it. The fog goes by it (fogFor).
  get roomDist(): number {
    return this.fit.dist;
  }

  // Turns to a view: at once, or by the mockup's ease. Asked at once for the view it is easing
  // to, it gets there now.
  go(view: CameraView, animate: boolean): void {
    if (view === this.current && animate) return;
    const ms = view === 'room' ? FROM_LOOK_MS : TO_LOOK_MS;
    this.current = view;
    this.tweens.cancel(this);
    const from = this.at;
    const to = orbitOf(view);
    if (!animate) {
      this.at = to;
      this.place();
      return;
    }
    this.tweens.to({}, {}, ms, {
      owner: this,
      ease: EASE.io,
      onUpdate: (e) => {
        this.at = mix(from, to, e);
        this.place();
      },
    });
  }

  // The canvas's size, in CSS px: the room is framed anew in it at once. A slide under way ends
  // where it was going: a page that changes its size changes its panels with it, and the two
  // are one cut.
  setSize(width: number, height: number): void {
    if (this.slidingTo !== null) {
      this.tweens.cancel(this.sliding);
      this.insets = this.slidingTo;
      this.slidingTo = null;
    }
    this.size = { w: width, h: height };
    this.frame();
  }

  // How much of the canvas the panels over it cover: the room is framed in the rest, at once, or
  // by a slide to its new place when asked to animate.
  setInsets(insets: Insets, animate = false): void {
    this.tweens.cancel(this.sliding);
    this.slidingTo = null;
    const from = this.insets;
    if (!animate) {
      this.insets = insets;
      this.frame();
      return;
    }
    this.slidingTo = insets;
    const along = (a: number, b: number, e: number) => a + (b - a) * e;
    this.tweens.to({}, {}, INSETS_MS, {
      owner: this.sliding,
      ease: EASE.io,
      onUpdate: (e) => {
        this.insets = {
          left: along(from.left, insets.left, e),
          right: along(from.right, insets.right, e),
          top: along(from.top, insets.top, e),
          bottom: along(from.bottom, insets.bottom, e),
        };
        this.frame();
      },
      onDone: () => {
        this.slidingTo = null;
        this.insets = insets;
        this.frame();
      },
    });
  }

  // Frames the room in the canvas as it is, with the panels as they are: the lens takes the
  // canvas's shape, and the picture its shift.
  private frame(): void {
    const { w, h } = this.size;
    this.fit = fitRoom(this.size, this.insets);
    if (w > 0 && h > 0) {
      this.camera.aspect = w / h;
      // A view offset moves the window on the picture: the picture goes the other way.
      this.camera.setViewOffset(w, h, -this.fit.shift.x, -this.fit.shift.y, w, h);
    }
    this.place();
  }

  private place(): void {
    const { look, az, el, dist } = this.orbit;
    const flat = dist * Math.cos(el);
    this.camera.position.set(
      look[0] + flat * Math.sin(az),
      look[1] + dist * Math.sin(el),
      look[2] + flat * Math.cos(az),
    );
    this.camera.lookAt(look[0], look[1], look[2]);
    this.camera.updateMatrixWorld();
  }
}
