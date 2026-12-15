// The attendee's hands on the room, on its canvas: a drag turns the camera round the room, a drag
// with the right button or with Shift shifts the room across, two fingers zoom and shift, and the
// wheel brings the room closer or farther. What each means for the camera is the world's (world.ts,
// with look.ts): this hears the pointer and the wheel, in CSS px, and says what moved. A press that
// moved is no tap: the click the browser sends after it is swallowed before the host hears it, so
// that a drag that starts on a piece's thing opens nothing.
//
// A press may also be for something in the room that can be moved, a tool on the floor: the
// world's parts are asked first (Hands), and a press that one of them takes drags that thing, and
// turns nothing.
import { fingerReach } from '../../a11y/touch';

export type LookInput = {
  turn(dx: number, dy: number): void; // the pointer's way, in CSS px
  pan(dx: number, dy: number): void;
  zoom(factor: number): void; // under 1 is closer
};

// What in the room may take a press, each point in CSS px from the canvas's top-left. `grab` is
// asked as a press comes with the main button, no Shift and no other finger down: true takes it.
// `drag` then hears each move of the pointer once it is past a tap's wobble, and `release` where
// the press ends, a tap's too, or where it was last when its pointer was lost. `lost` says which:
// false where the pointer was let go, true where it was taken away (cancelled, its capture lost,
// let go off the canvas, or the controls switched off), so that what was held can be put back
// rather than left where it happened to be.
export type Hands = {
  grab?(x: number, y: number): boolean;
  drag?(x: number, y: number): void;
  release?(x: number, y: number, lost: boolean): void;
};

export type LookControls = {
  // Off, the canvas hears no press and no wheel, and a press under way ends: one that was taken
  // is let go where it last was.
  setEnabled(on: boolean): void;
  dispose(): void;
};

// How far a pointer moves before a press is a drag, in CSS px: a tap's wobble is less, and no tap
// turns the room by a hair. A finger wobbles more than a mouse, and the browser still counts its
// press a tap at twelve px or so: a finger's wobble under that is no drag here either.
export const DRAG_PX = 4;
export const TOUCH_DRAG_PX = 12;
// The most of a wheel event that counts, in px: a flick of the wheel is a step, not a leap.
const WHEEL_MAX = 200;
// How much of the way closer or farther each px of the wheel is, as an exponent: a notch of a
// mouse's wheel, 100 px, is about 14%; a trackpad's small steps add up smoothly.
const WHEEL_RATE = 0.0015;
// A wheel event in lines, or in pages, as Firefox sends them, in px.
const LINE_PX = 16;
const PAGE_PX = 400;

// The class the canvas wears while a drag is under way: its cursor says so.
export const DRAGGING = 'dragging';

type Press = {
  x0: number; // where it began
  y0: number;
  x: number; // where it was last taken up to
  y: number;
  slop: number; // how far it may wobble and still be a tap
  pan: boolean; // the right button, or Shift
  menu: boolean; // the right button: the browser would open its menu
  held: boolean; // something in the room took it
};

export function attachLookControls(
  canvas: HTMLCanvasElement,
  input: LookInput,
  hands: Hands = {},
): LookControls {
  const presses = new Map<number, Press>();
  // Whether the press under way has moved past its slop, and whether the click to come is its.
  let dragging = false;
  let swallow = false;
  let enabled = true;

  // A point of the page, in CSS px from the canvas's top-left.
  const onCanvas = (x: number, y: number): [number, number] => {
    const box = canvas.getBoundingClientRect();
    return [x - box.left, y - box.top];
  };

  // A right button's press shifts the room: no menu, wherever the button comes up. The browser
  // opens its menu as the button goes down (macOS) or comes up (Windows), on whatever is under the
  // pointer then, which may be outside the canvas: the page hears the press out, and lets go a
  // moment after it ends, once any menu it would have opened has been asked for.
  const onMenu = (e: MouseEvent) => e.preventDefault();
  let menuRelease: ReturnType<typeof setTimeout> | null = null;
  const holdMenu = () => {
    // A second press before the first's release: the hold stays.
    if (menuRelease !== null) clearTimeout(menuRelease);
    menuRelease = null;
    document.addEventListener('contextmenu', onMenu, true);
  };
  const releaseMenu = () => {
    if (menuRelease !== null) clearTimeout(menuRelease);
    menuRelease = setTimeout(() => {
      menuRelease = null;
      document.removeEventListener('contextmenu', onMenu, true);
    }, 0);
  };

  // Whether something in the room is held: the room stays still until it is let go.
  const holding = () => [...presses.values()].some((press) => press.held);

  const onDown = (e: PointerEvent) => {
    if (!enabled || (e.button !== 0 && e.button !== 2)) return;
    // Another finger is no part of what the first one holds.
    if (holding()) return;
    if (presses.size === 0) {
      dragging = false;
      // A press whose drag sent no click, the right button's, left its swallow waiting: the click
      // to come is this press's own.
      swallow = false;
    }
    const menu = e.button === 2;
    if (menu) holdMenu();
    const pan = menu || e.shiftKey;
    // The first press of a gesture, when it would turn the room, is offered to what is under it:
    // under its point, or, a finger's, within the finger's reach.
    const at = onCanvas(e.clientX, e.clientY);
    const reach = e.pointerType === 'touch' ? fingerReach(...at) : [at];
    const held =
      !pan && presses.size === 0 && reach.some(([x, y]) => hands.grab?.(x, y) === true);
    presses.set(e.pointerId, {
      x0: e.clientX,
      y0: e.clientY,
      x: e.clientX,
      y: e.clientY,
      slop: e.pointerType === 'mouse' ? DRAG_PX : TOUCH_DRAG_PX,
      pan,
      menu,
      held,
    });
    canvas.setPointerCapture?.(e.pointerId);
  };

  // A press ends: its pointer let go, or lost. `clicks` says whether the browser may send a click
  // for it, which a drag's is swallowed. What it held is let go where the press was last, and
  // told whether the pointer was lost.
  const endPress = (id: number, clicks: boolean, lost: boolean) => {
    const press = presses.get(id);
    if (press === undefined) return;
    presses.delete(id);
    if (press.menu) releaseMenu();
    if (canvas.hasPointerCapture?.(id)) canvas.releasePointerCapture?.(id);
    if (press.held) hands.release?.(...onCanvas(press.x, press.y), lost);
    if (presses.size > 0) return;
    swallow = clicks && dragging;
    dragging = false;
    canvas.classList.remove(DRAGGING);
  };

  const onMove = (e: PointerEvent) => {
    const press = presses.get(e.pointerId);
    if (press === undefined) return;
    // A press that ended out of hearing, its button up where no pointerup came from: over.
    if (e.buttons === 0) {
      endPress(e.pointerId, false, true);
      return;
    }
    if (!dragging) {
      if (Math.hypot(e.clientX - press.x0, e.clientY - press.y0) < press.slop) return;
      dragging = true;
      canvas.classList.add(DRAGGING);
    }
    const dx = e.clientX - press.x;
    const dy = e.clientY - press.y;
    if (press.held) {
      hands.drag?.(...onCanvas(e.clientX, e.clientY));
    } else if (presses.size >= 2) {
      // Two fingers: the distance between them zooms, and their middle's way shifts.
      const other = [...presses.entries()].find(([id]) => id !== e.pointerId)![1];
      const before = Math.hypot(press.x - other.x, press.y - other.y);
      const after = Math.hypot(e.clientX - other.x, e.clientY - other.y);
      if (before > 0 && after > 0) input.zoom(before / after);
      input.pan(dx / 2, dy / 2);
    } else if (press.pan) {
      input.pan(dx, dy);
    } else {
      input.turn(dx, dy);
    }
    press.x = e.clientX;
    press.y = e.clientY;
  };

  // A press let go where it is; one cancelled, or whose pointer was lost, where it was last.
  const onUp = (e: PointerEvent) => {
    const press = presses.get(e.pointerId);
    if (press !== undefined && e.type === 'pointerup') {
      press.x = e.clientX;
      press.y = e.clientY;
    }
    endPress(e.pointerId, true, e.type !== 'pointerup');
  };

  // The click after a drag, before the host's own handler hears it: React hears clicks at the
  // app's root, which this stops them short of.
  const onClick = (e: MouseEvent) => {
    if (!swallow) return;
    swallow = false;
    e.stopPropagation();
    e.preventDefault();
  };

  const onWheel = (e: WheelEvent) => {
    // Switched off, the wheel is the page's again.
    if (!enabled) return;
    e.preventDefault();
    if (holding()) return;
    const unit = e.deltaMode === 1 ? LINE_PX : e.deltaMode === 2 ? PAGE_PX : 1;
    const dy = Math.max(-WHEEL_MAX, Math.min(WHEEL_MAX, e.deltaY * unit));
    if (dy === 0) return;
    // Scrolled down (deltaY above 0) the room goes farther, as a map does; scrolled up, closer.
    input.zoom(Math.exp(dy * WHEEL_RATE));
  };

  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  canvas.addEventListener('lostpointercapture', onUp);
  canvas.addEventListener('click', onClick, true);
  canvas.addEventListener('contextmenu', onMenu);
  canvas.addEventListener('wheel', onWheel, { passive: false });

  return {
    setEnabled(on) {
      if (on === enabled) return;
      enabled = on;
      // No click is on its way for a press ended so: nothing to swallow.
      if (!on) for (const id of [...presses.keys()]) endPress(id, false, true);
    },
    dispose() {
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      canvas.removeEventListener('lostpointercapture', onUp);
      canvas.removeEventListener('click', onClick, true);
      canvas.removeEventListener('contextmenu', onMenu);
      canvas.removeEventListener('wheel', onWheel);
      if (menuRelease !== null) clearTimeout(menuRelease);
      menuRelease = null;
      document.removeEventListener('contextmenu', onMenu, true);
      canvas.classList.remove(DRAGGING);
      presses.clear();
    },
  };
}
