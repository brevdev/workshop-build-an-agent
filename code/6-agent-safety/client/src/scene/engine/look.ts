// The attendee's look round the room, over the camera's framing (camera.ts): turned round the point
// the camera looks at and up or down from the view's angle, closer or farther than the view, and
// shifted across the floor. The director keeps choosing what the camera looks at, by the views; this
// is from where. It holds through the director's moves until the attendee lets go of it (world.ts:
// Reset view, or the room left alone for a while). The owner asked for it on 2026-11-03: "zoom in to
// the room with the scroll wheel and move around in space by clicking and dragging".
import { wrapA } from '../helpers';

export type Look = {
  az: number; // round from the view's angle, in radians
  el: number; // up from the view's angle, in radians
  zoom: number; // of the view's distance: under 1 is closer
  dx: number; // across the floor, in the scene's units
  dz: number;
};

export const HOME: Look = { az: 0, el: 0, zoom: 1, dx: 0, dz: 0 };

// How close and how far, of the view's distance.
export const ZOOM_MIN = 0.55;
export const ZOOM_MAX = 1.8;
// How low and how high the camera may look from, in radians up from the level of the point it
// looks at: never down to that level or under it, never straight down.
export const EL_MIN = 0.12;
export const EL_MAX = 1.35;
// How far across the floor the look may shift, each way, in the scene's units.
export const PAN_MAX = 3;

// Nearer than this to the view's own, a look is home.
const NEAR = 1e-3;

export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));

// The look turned `dAz` round and `dEl` up, over a view that looks from `viewEl` up: the camera's
// height stays between the floor and straight down.
export function turned(look: Look, dAz: number, dEl: number, viewEl: number): Look {
  const el = clamp(viewEl + look.el + dEl, EL_MIN, EL_MAX) - viewEl;
  return { ...look, az: wrapA(look.az + dAz), el };
}

// The look `factor` times as far: under 1 brings it closer.
export function zoomed(look: Look, factor: number): Look {
  return { ...look, zoom: clamp(look.zoom * factor, ZOOM_MIN, ZOOM_MAX) };
}

// The look shifted across the floor.
export function panned(look: Look, dx: number, dz: number): Look {
  return {
    ...look,
    dx: clamp(look.dx + dx, -PAN_MAX, PAN_MAX),
    dz: clamp(look.dz + dz, -PAN_MAX, PAN_MAX),
  };
}

// Whether the look is the view's own, or as near as makes no difference.
export function isHome(look: Look): boolean {
  return (
    Math.abs(look.az) < NEAR &&
    Math.abs(look.el) < NEAR &&
    Math.abs(look.zoom - 1) < NEAR &&
    Math.abs(look.dx) < NEAR &&
    Math.abs(look.dz) < NEAR
  );
}

// The way from one look to another, `e` of the way along: the shorter way round.
export function mixLook(a: Look, b: Look, e: number): Look {
  const along = (x: number, y: number) => x + (y - x) * e;
  return {
    az: a.az + wrapA(b.az - a.az) * e,
    el: along(a.el, b.el),
    zoom: along(a.zoom, b.zoom),
    dx: along(a.dx, b.dx),
    dz: along(a.dz, b.dz),
  };
}
