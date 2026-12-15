import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { FINGER_PX, fingerReach } from '../../a11y/touch';
import {
  attachLookControls,
  DRAG_PX,
  DRAGGING,
  type Hands,
  type LookControls,
  type LookInput,
  TOUCH_DRAG_PX,
} from './controls';

type Options = {
  id?: number;
  button?: number;
  // Which buttons are down as the event comes: the one pressed, unless told otherwise.
  buttons?: number;
  shift?: boolean;
  type?: 'mouse' | 'touch' | 'pen';
};

// A pointer event as the browser sends one, in jsdom, which has no PointerEvent of its own in
// every version: a MouseEvent with the pointer's id and kind on it.
function pointer(kind: string, at: { x: number; y: number }, options: Options = {}): Event {
  const init = {
    bubbles: true,
    cancelable: true,
    clientX: at.x,
    clientY: at.y,
    button: options.button ?? 0,
    buttons: options.buttons ?? (kind === 'pointerup' || kind === 'pointercancel' ? 0 : 1),
    shiftKey: options.shift ?? false,
    pointerType: options.type ?? 'mouse',
  };
  const Ctor = typeof PointerEvent === 'undefined' ? MouseEvent : PointerEvent;
  const event = new Ctor(kind, init);
  Object.defineProperty(event, 'pointerId', { value: options.id ?? 1 });
  if (!('pointerType' in event)) {
    Object.defineProperty(event, 'pointerType', { value: init.pointerType });
  }
  return event;
}

function wheel(deltaY: number, deltaMode = 0): WheelEvent {
  return new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaY, deltaMode });
}

type Input = {
  turn: ReturnType<typeof vi.fn>;
  pan: ReturnType<typeof vi.fn>;
  zoom: ReturnType<typeof vi.fn>;
};

// What in the room may take a press: nothing does, unless a test says so.
type Held = {
  grab: ReturnType<typeof vi.fn<(x: number, y: number) => boolean>>;
  drag: ReturnType<typeof vi.fn>;
  release: ReturnType<typeof vi.fn>;
};

let canvas: HTMLCanvasElement;
let parent: HTMLDivElement;
let input: Input;
let hands: Held;
let controls: LookControls;
let dispose: () => void;
// What the host would hear: a click that reaches the canvas's parent, as React's root does.
let clicks: number;

beforeEach(() => {
  vi.useFakeTimers();
  parent = document.createElement('div');
  canvas = document.createElement('canvas');
  parent.append(canvas);
  document.body.append(parent);
  clicks = 0;
  parent.addEventListener('click', () => (clicks += 1));
  input = { turn: vi.fn(), pan: vi.fn(), zoom: vi.fn() };
  hands = { grab: vi.fn(() => false), drag: vi.fn(), release: vi.fn() };
  controls = attachLookControls(canvas, input as LookInput, hands as Hands);
  ({ dispose } = controls);
});

afterEach(() => {
  dispose();
  parent.remove();
  vi.runOnlyPendingTimers();
  vi.useRealTimers();
});

function click(): number {
  canvas.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
  return clicks;
}

type Point = { x: number; y: number };

// A press at `from`, dragged through `by`, and let go.
function drag(from: Point, by: Point[], options: Options = {}) {
  canvas.dispatchEvent(pointer('pointerdown', from, options));
  for (const at of by) canvas.dispatchEvent(pointer('pointermove', at, options));
  canvas.dispatchEvent(pointer('pointerup', by.at(-1) ?? from, options));
}

describe('the attendee’s hands on the room', () => {
  test('a drag turns the room by the pointer’s way, past the tap’s wobble', () => {
    drag({ x: 100, y: 100 }, [
      { x: 101, y: 101 }, // a wobble: not yet a drag
      { x: 110, y: 104 },
      { x: 130, y: 94 },
    ]);
    // The first step past DRAG_PX is taken from where the press began.
    expect(input.turn.mock.calls).toEqual([
      [10, 4],
      [20, -10],
    ]);
    expect(input.pan).not.toHaveBeenCalled();
    expect(canvas.classList.contains(DRAGGING)).toBe(false);
  });

  test('a wobble short of a drag turns nothing, and its click reaches the host', () => {
    drag({ x: 100, y: 100 }, [{ x: 100 + DRAG_PX - 1, y: 100 }]);
    expect(input.turn).not.toHaveBeenCalled();
    expect(click()).toBe(1);
  });

  test('a finger may wobble more than a mouse and still tap', () => {
    drag({ x: 100, y: 100 }, [{ x: 100 + TOUCH_DRAG_PX - 2, y: 100 }], { type: 'touch' });
    expect(input.turn).not.toHaveBeenCalled();
    expect(click()).toBe(1);
    // Past a finger's wobble, a drag.
    drag({ x: 100, y: 100 }, [{ x: 100 + TOUCH_DRAG_PX + 8, y: 100 }], { type: 'touch' });
    expect(input.turn).toHaveBeenCalledWith(TOUCH_DRAG_PX + 8, 0);
    expect(click()).toBe(1);
  });

  test('the click after a drag is swallowed, and the next tap’s is not', () => {
    drag({ x: 100, y: 100 }, [{ x: 140, y: 100 }]);
    expect(click()).toBe(0);
    // A tap, with no drag: its click goes through.
    drag({ x: 200, y: 200 }, []);
    expect(click()).toBe(1);
  });

  test('a drag that sends no click, the right button’s, swallows no later click either', () => {
    drag({ x: 100, y: 100 }, [{ x: 140, y: 100 }], { button: 2, buttons: 2 });
    // The next press clears the swallow before any click comes.
    drag({ x: 200, y: 200 }, []);
    expect(click()).toBe(1);
  });

  test('the right button, or Shift, shifts the room instead', () => {
    drag({ x: 100, y: 100 }, [{ x: 130, y: 110 }], { button: 2, buttons: 2 });
    drag({ x: 100, y: 100 }, [{ x: 90, y: 120 }], { shift: true });
    expect(input.pan.mock.calls).toEqual([
      [30, 10],
      [-10, 20],
    ]);
    expect(input.turn).not.toHaveBeenCalled();
  });

  test('a press with another button, the middle, does nothing', () => {
    drag({ x: 100, y: 100 }, [{ x: 150, y: 100 }], { button: 1, buttons: 4 });
    expect(input.turn).not.toHaveBeenCalled();
    expect(input.pan).not.toHaveBeenCalled();
  });

  test('the wheel brings the room closer or farther, so much a notch', () => {
    canvas.dispatchEvent(wheel(100));
    canvas.dispatchEvent(wheel(-100));
    const [farther, closer] = input.zoom.mock.calls.map(([factor]) => factor as number);
    expect(farther).toBeGreaterThan(1);
    expect(closer).toBeLessThan(1);
    expect(farther * closer).toBeCloseTo(1);
    // A flick of the wheel is a step, not a leap; a line of Firefox's is a line.
    canvas.dispatchEvent(wheel(5000));
    canvas.dispatchEvent(wheel(200));
    const [flick, most] = input.zoom.mock.calls.slice(2).map(([factor]) => factor as number);
    expect(flick).toBeCloseTo(most);
    canvas.dispatchEvent(wheel(3, 1));
    expect(input.zoom.mock.calls.at(-1)![0]).toBeCloseTo(Math.exp(48 * 0.0015));
  });

  test('the wheel and the right button leave the page alone: no scroll, no menu', () => {
    const rolled = wheel(100);
    canvas.dispatchEvent(rolled);
    expect(rolled.defaultPrevented).toBe(true);
    const menu = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    canvas.dispatchEvent(menu);
    expect(menu.defaultPrevented).toBe(true);
  });

  test('a right button that comes up outside the canvas opens no menu there either', () => {
    canvas.dispatchEvent(pointer('pointerdown', { x: 100, y: 100 }, { button: 2, buttons: 2 }));
    canvas.dispatchEvent(pointer('pointermove', { x: 140, y: 100 }, { button: 2, buttons: 2 }));
    canvas.dispatchEvent(pointer('pointerup', { x: 900, y: 900 }, { button: 2 }));
    // Windows asks for the menu after the button is up, on whatever is under the pointer.
    const menu = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    document.body.dispatchEvent(menu);
    expect(menu.defaultPrevented).toBe(true);
    // A moment later the page has its menus back.
    vi.runOnlyPendingTimers();
    const later = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    document.body.dispatchEvent(later);
    expect(later.defaultPrevented).toBe(false);
  });

  test('a second right press before the first’s release keeps the hold', () => {
    const right = { button: 2, buttons: 2 };
    canvas.dispatchEvent(pointer('pointerdown', { x: 100, y: 100 }, right));
    canvas.dispatchEvent(pointer('pointerup', { x: 100, y: 100 }, { button: 2 }));
    // The next press comes before the first's release would have run.
    canvas.dispatchEvent(pointer('pointerdown', { x: 100, y: 100 }, right));
    vi.runOnlyPendingTimers();
    const menu = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    document.body.dispatchEvent(menu);
    expect(menu.defaultPrevented).toBe(true);
    canvas.dispatchEvent(pointer('pointerup', { x: 100, y: 100 }, { button: 2 }));
    vi.runOnlyPendingTimers();
    const later = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    document.body.dispatchEvent(later);
    expect(later.defaultPrevented).toBe(false);
  });

  test('two fingers zoom by the distance between them, and shift by their middle’s way', () => {
    const touch = { type: 'touch' as const };
    canvas.dispatchEvent(pointer('pointerdown', { x: 100, y: 100 }, { id: 1, ...touch }));
    canvas.dispatchEvent(pointer('pointerdown', { x: 200, y: 100 }, { id: 2, ...touch }));
    // The second finger moves away from the first: closer.
    canvas.dispatchEvent(pointer('pointermove', { x: 220, y: 100 }, { id: 2, ...touch }));
    expect(input.zoom).toHaveBeenCalledWith(100 / 120);
    expect(input.pan).toHaveBeenCalledWith(10, 0);
    expect(input.turn).not.toHaveBeenCalled();
    canvas.dispatchEvent(pointer('pointerup', { x: 220, y: 100 }, { id: 2, ...touch }));
    canvas.dispatchEvent(pointer('pointerup', { x: 100, y: 100 }, { id: 1, ...touch }));
    expect(canvas.classList.contains(DRAGGING)).toBe(false);
  });

  test('the canvas says a drag is under way, for its cursor', () => {
    canvas.dispatchEvent(pointer('pointerdown', { x: 100, y: 100 }));
    canvas.dispatchEvent(pointer('pointermove', { x: 140, y: 100 }));
    expect(canvas.classList.contains(DRAGGING)).toBe(true);
    canvas.dispatchEvent(pointer('pointercancel', { x: 140, y: 100 }));
    expect(canvas.classList.contains(DRAGGING)).toBe(false);
  });

  test('a press that ends out of hearing is over at the next move, and swallows no click', () => {
    canvas.dispatchEvent(pointer('pointerdown', { x: 100, y: 100 }));
    canvas.dispatchEvent(pointer('pointermove', { x: 140, y: 100 }));
    expect(input.turn).toHaveBeenCalledTimes(1);
    // The button came up where no pointerup reached the canvas: a move with no button down.
    canvas.dispatchEvent(pointer('pointermove', { x: 180, y: 100 }, { buttons: 0 }));
    canvas.dispatchEvent(pointer('pointermove', { x: 220, y: 100 }, { buttons: 0 }));
    expect(input.turn).toHaveBeenCalledTimes(1);
    expect(canvas.classList.contains(DRAGGING)).toBe(false);
    expect(click()).toBe(1);
  });

  test('a pointer whose capture is lost ends its press as a pointerup would', () => {
    canvas.dispatchEvent(pointer('pointerdown', { x: 100, y: 100 }));
    canvas.dispatchEvent(pointer('pointermove', { x: 140, y: 100 }));
    canvas.dispatchEvent(pointer('lostpointercapture', { x: 140, y: 100 }));
    expect(canvas.classList.contains(DRAGGING)).toBe(false);
    canvas.dispatchEvent(pointer('pointermove', { x: 180, y: 100 }));
    expect(input.turn).toHaveBeenCalledTimes(1);
  });

  test('disposed, it hears nothing more', () => {
    dispose();
    drag({ x: 100, y: 100 }, [{ x: 150, y: 100 }]);
    canvas.dispatchEvent(wheel(100));
    expect(input.turn).not.toHaveBeenCalled();
    expect(input.zoom).not.toHaveBeenCalled();
    expect(hands.grab).not.toHaveBeenCalled();
    // Twice is fine.
    dispose();
  });
});

describe('a press on something in the room that can be moved', () => {
  // The canvas stands 40 px in and 30 px down the page: what takes a press hears where it is on
  // the canvas, not on the page.
  beforeEach(() => {
    canvas.getBoundingClientRect = () =>
      ({ left: 40, top: 30, width: 800, height: 600, right: 840, bottom: 630 }) as DOMRect;
  });

  test('a press that is taken drags what took it, and turns nothing', () => {
    hands.grab.mockReturnValue(true);
    drag({ x: 100, y: 100 }, [
      { x: 102, y: 101 }, // a wobble: not yet a drag
      { x: 130, y: 110 },
      { x: 160, y: 140 },
    ]);
    expect(hands.grab).toHaveBeenCalledExactlyOnceWith(60, 70);
    expect(hands.drag.mock.calls).toEqual([
      [90, 80],
      [120, 110],
    ]);
    expect(hands.release).toHaveBeenCalledExactlyOnceWith(120, 110, false);
    expect(input.turn).not.toHaveBeenCalled();
    expect(input.pan).not.toHaveBeenCalled();
    // A drag all the same: its click places and picks nothing.
    expect(click()).toBe(0);
  });

  test("a finger's press that misses a thing by less than a finger takes it: the room is asked round the point too", () => {
    // The thing is as thin as a lamp's pole, a finger's half-width right of the press.
    hands.grab.mockImplementation((x, y) => x === 60 + FINGER_PX && y === 70);
    drag({ x: 100, y: 100 }, [{ x: 140, y: 100 }], { type: 'touch' });
    expect(hands.grab.mock.calls[0]).toEqual([60, 70]);
    expect(hands.drag).toHaveBeenCalledExactlyOnceWith(100, 70);
    expect(input.turn).not.toHaveBeenCalled();
  });

  test("a finger's press with nothing in its reach turns the room", () => {
    drag({ x: 100, y: 100 }, [{ x: 140, y: 100 }], { type: 'touch' });
    expect(hands.grab.mock.calls).toEqual(fingerReach(60, 70));
    expect(input.turn).toHaveBeenCalledExactlyOnceWith(40, 0);
  });

  test('a press nothing takes turns the room, as before', () => {
    drag({ x: 100, y: 100 }, [{ x: 140, y: 100 }]);
    expect(hands.grab).toHaveBeenCalledExactlyOnceWith(60, 70);
    expect(input.turn).toHaveBeenCalledExactlyOnceWith(40, 0);
    expect(hands.drag).not.toHaveBeenCalled();
    expect(hands.release).not.toHaveBeenCalled();
  });

  test('a taken press that never moves is a tap: it is let go, and its click reaches the host', () => {
    hands.grab.mockReturnValue(true);
    drag({ x: 100, y: 100 }, [{ x: 101, y: 100 }]);
    expect(hands.drag).not.toHaveBeenCalled();
    expect(hands.release).toHaveBeenCalledExactlyOnceWith(61, 70, false);
    expect(canvas.classList.contains(DRAGGING)).toBe(false);
    expect(click()).toBe(1);
  });

  test('the canvas says a taken drag is under way too, until it is let go', () => {
    hands.grab.mockReturnValue(true);
    canvas.dispatchEvent(pointer('pointerdown', { x: 100, y: 100 }));
    canvas.dispatchEvent(pointer('pointermove', { x: 140, y: 100 }));
    expect(canvas.classList.contains(DRAGGING)).toBe(true);
    canvas.dispatchEvent(pointer('pointerup', { x: 140, y: 100 }));
    expect(canvas.classList.contains(DRAGGING)).toBe(false);
  });

  test('the wheel moves nothing while something is held, and the page still does not scroll', () => {
    hands.grab.mockReturnValue(true);
    canvas.dispatchEvent(pointer('pointerdown', { x: 100, y: 100 }));
    const rolled = wheel(100);
    canvas.dispatchEvent(rolled);
    expect(input.zoom).not.toHaveBeenCalled();
    expect(rolled.defaultPrevented).toBe(true);
    // Let go, the wheel is the room's again.
    canvas.dispatchEvent(pointer('pointerup', { x: 100, y: 100 }));
    canvas.dispatchEvent(wheel(100));
    expect(input.zoom).toHaveBeenCalledTimes(1);
  });

  test('the right button and Shift shift the room: nothing is asked to take them', () => {
    hands.grab.mockReturnValue(true);
    drag({ x: 100, y: 100 }, [{ x: 130, y: 110 }], { button: 2, buttons: 2 });
    drag({ x: 100, y: 100 }, [{ x: 90, y: 120 }], { shift: true });
    expect(hands.grab).not.toHaveBeenCalled();
    expect(input.pan).toHaveBeenCalledTimes(2);
  });

  test('a second finger down during a taken drag neither zooms nor takes anything', () => {
    const touch = { type: 'touch' as const };
    hands.grab.mockReturnValue(true);
    canvas.dispatchEvent(pointer('pointerdown', { x: 100, y: 100 }, { id: 1, ...touch }));
    canvas.dispatchEvent(pointer('pointerdown', { x: 300, y: 100 }, { id: 2, ...touch }));
    canvas.dispatchEvent(pointer('pointermove', { x: 340, y: 100 }, { id: 2, ...touch }));
    canvas.dispatchEvent(pointer('pointermove', { x: 150, y: 100 }, { id: 1, ...touch }));
    canvas.dispatchEvent(pointer('pointerup', { x: 340, y: 100 }, { id: 2, ...touch }));
    expect(hands.grab).toHaveBeenCalledTimes(1);
    expect(input.zoom).not.toHaveBeenCalled();
    expect(input.pan).not.toHaveBeenCalled();
    expect(hands.drag).toHaveBeenCalledExactlyOnceWith(110, 70);
    // The first finger still holds it.
    expect(hands.release).not.toHaveBeenCalled();
    canvas.dispatchEvent(pointer('pointerup', { x: 150, y: 100 }, { id: 1, ...touch }));
    expect(hands.release).toHaveBeenCalledExactlyOnceWith(110, 70, false);
  });

  test('a taken press whose pointer is lost is let go where it last was', () => {
    hands.grab.mockReturnValue(true);
    canvas.dispatchEvent(pointer('pointerdown', { x: 100, y: 100 }));
    canvas.dispatchEvent(pointer('pointermove', { x: 140, y: 120 }));
    canvas.dispatchEvent(pointer('pointercancel', { x: 0, y: 0 }));
    // Lost, not let go: what was held is told so, and can go back where it stood.
    expect(hands.release).toHaveBeenCalledExactlyOnceWith(100, 90, true);
    expect(canvas.classList.contains(DRAGGING)).toBe(false);
  });

  test('a taken press whose capture is lost is let go as lost, and a pointerup after it says nothing more', () => {
    hands.grab.mockReturnValue(true);
    canvas.dispatchEvent(pointer('pointerdown', { x: 100, y: 100 }));
    canvas.dispatchEvent(pointer('pointermove', { x: 140, y: 120 }));
    canvas.dispatchEvent(pointer('lostpointercapture', { x: 0, y: 0 }));
    canvas.dispatchEvent(pointer('pointerup', { x: 140, y: 120 }));
    expect(hands.release).toHaveBeenCalledExactlyOnceWith(100, 90, true);
  });

  test('a press on the room while two fingers are down is no one’s to take', () => {
    const touch = { type: 'touch' as const };
    canvas.dispatchEvent(pointer('pointerdown', { x: 100, y: 100 }, { id: 1, ...touch }));
    hands.grab.mockReturnValue(true);
    canvas.dispatchEvent(pointer('pointerdown', { x: 200, y: 100 }, { id: 2, ...touch }));
    // Only the first press of a gesture is offered: a finger's, at each point of its reach.
    expect(hands.grab.mock.calls).toEqual(fingerReach(60, 70));
    canvas.dispatchEvent(pointer('pointermove', { x: 220, y: 100 }, { id: 2, ...touch }));
    expect(input.zoom).toHaveBeenCalled();
  });
});

describe('the look switched off', () => {
  test('hears no press and no wheel, and leaves the page its scroll', () => {
    controls.setEnabled(false);
    hands.grab.mockReturnValue(true);
    drag({ x: 100, y: 100 }, [{ x: 160, y: 100 }]);
    drag({ x: 100, y: 100 }, [{ x: 160, y: 100 }], { button: 2, buttons: 2 });
    const rolled = wheel(100);
    canvas.dispatchEvent(rolled);
    expect(input.turn).not.toHaveBeenCalled();
    expect(input.pan).not.toHaveBeenCalled();
    expect(input.zoom).not.toHaveBeenCalled();
    expect(hands.grab).not.toHaveBeenCalled();
    expect(rolled.defaultPrevented).toBe(false);
    // No drag came of it: a tap on the room still reaches the host.
    expect(click()).toBe(1);
  });

  test('ends a drag under way, and lets go of what it held', () => {
    canvas.dispatchEvent(pointer('pointerdown', { x: 100, y: 100 }));
    canvas.dispatchEvent(pointer('pointermove', { x: 140, y: 100 }));
    expect(input.turn).toHaveBeenCalledTimes(1);
    controls.setEnabled(false);
    expect(canvas.classList.contains(DRAGGING)).toBe(false);
    canvas.dispatchEvent(pointer('pointermove', { x: 180, y: 100 }));
    expect(input.turn).toHaveBeenCalledTimes(1);

    controls.setEnabled(true);
    hands.grab.mockReturnValue(true);
    canvas.dispatchEvent(pointer('pointerdown', { x: 100, y: 100 }));
    canvas.dispatchEvent(pointer('pointermove', { x: 140, y: 120 }));
    controls.setEnabled(false);
    expect(hands.release).toHaveBeenCalledExactlyOnceWith(140, 120, true);
  });

  test('switched on again, it hears as before', () => {
    controls.setEnabled(false);
    controls.setEnabled(true);
    drag({ x: 100, y: 100 }, [{ x: 140, y: 100 }]);
    canvas.dispatchEvent(wheel(100));
    expect(input.turn).toHaveBeenCalledExactlyOnceWith(40, 0);
    expect(input.zoom).toHaveBeenCalledTimes(1);
  });
});
