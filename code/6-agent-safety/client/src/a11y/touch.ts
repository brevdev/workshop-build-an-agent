// The hand on the kiosk's screen, as its last press says: a finger, or a mouse. A screen may have
// both, and the browser's own word for it, @media (hover: hover), is the mouse's whenever one is
// plugged in: so the page keeps its own, the mark below on <html>, set by a finger's press and
// taken off by a mouse that moves or presses.
//
// While the page is marked, no hover look holds (styles/hoverByMouse.ts: a finger leaves the
// browser's hover on whatever it last tapped), nothing on the page is selected by a long press
// (index.css), and a long press opens no menu. A mouse finds all three as they were.
export const TOUCHED = 'data-touch';

// Whether the last press on the page was a finger's.
export function byTouch(): boolean {
  return document.documentElement.hasAttribute(TOUCHED);
}

// Keeps the mark for as long as the page is up. What it returns stops it, and takes the mark off.
export function watchTouch(): () => void {
  const root = document.documentElement;
  const onPointer = (event: PointerEvent) => {
    if (event.pointerType === 'touch') {
      if (!root.hasAttribute(TOUCHED)) root.setAttribute(TOUCHED, '');
    } else if (event.pointerType === 'mouse') {
      if (root.hasAttribute(TOUCHED)) root.removeAttribute(TOUCHED);
    }
  };
  const onMenu = (event: Event) => {
    if (root.hasAttribute(TOUCHED)) event.preventDefault();
  };
  window.addEventListener('pointerdown', onPointer, true);
  window.addEventListener('pointermove', onPointer, true);
  window.addEventListener('contextmenu', onMenu, true);
  return () => {
    window.removeEventListener('pointerdown', onPointer, true);
    window.removeEventListener('pointermove', onPointer, true);
    window.removeEventListener('contextmenu', onMenu, true);
    root.removeAttribute(TOUCHED);
  };
}

// A finger covers more of the screen than the one point it reports, and a thing in the room may
// be as thin as a lectern's pole. So what a finger's press or tap is on is asked at its own point
// first and then round it, this far away, about a finger's half-width: the first answer counts.
// A mouse is on what its point is on.
export const FINGER_PX = 14;
// The points a finger at (x, y) reaches: its own, then the eight round it.
export function fingerReach(x: number, y: number): [number, number][] {
  const far = FINGER_PX;
  const across = Math.round(FINGER_PX * Math.SQRT1_2);
  const round = [
    [0, 0],
    [far, 0],
    [-far, 0],
    [0, far],
    [0, -far],
    [across, across],
    [-across, across],
    [across, -across],
    [-across, -across],
  ];
  return round.map(([dx, dy]) => [x + dx, y + dy]);
}
