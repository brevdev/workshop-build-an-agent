import { afterEach, describe, expect, test } from 'vitest';
import { TOUCHED, byTouch, watchTouch } from './touch';

const root = document.documentElement;
let stop: (() => void) | null = null;

// A pointer's event on the page, by what made it: a finger, a mouse, a pen.
function pointer(type: 'pointerdown' | 'pointermove', pointerType: string): void {
  document.body.dispatchEvent(new PointerEvent(type, { pointerType, bubbles: true }));
}

// The browser's menu asked for on the page: whether the page let it open.
function menuOpens(): boolean {
  return document.body.dispatchEvent(
    new MouseEvent('contextmenu', { bubbles: true, cancelable: true }),
  );
}

afterEach(() => {
  stop?.();
  stop = null;
});

describe('watchTouch', () => {
  test("a finger's press marks the page touched, and a mouse that moves or presses unmarks it", () => {
    stop = watchTouch();
    expect(byTouch()).toBe(false);
    pointer('pointerdown', 'touch');
    expect(root.hasAttribute(TOUCHED)).toBe(true);
    expect(byTouch()).toBe(true);
    pointer('pointermove', 'touch');
    expect(byTouch()).toBe(true);
    pointer('pointermove', 'mouse');
    expect(byTouch()).toBe(false);
    pointer('pointerdown', 'touch');
    pointer('pointerdown', 'mouse');
    expect(byTouch()).toBe(false);
  });

  test("a long press opens no menu, and a mouse's right button still opens its own", () => {
    stop = watchTouch();
    expect(menuOpens()).toBe(true);
    pointer('pointerdown', 'touch');
    expect(menuOpens()).toBe(false);
    pointer('pointerdown', 'mouse');
    expect(menuOpens()).toBe(true);
  });

  test('stopped, it hears nothing more and leaves no mark', () => {
    stop = watchTouch();
    pointer('pointerdown', 'touch');
    stop();
    stop = null;
    expect(byTouch()).toBe(false);
    pointer('pointerdown', 'touch');
    expect(byTouch()).toBe(false);
    expect(menuOpens()).toBe(true);
  });
});
