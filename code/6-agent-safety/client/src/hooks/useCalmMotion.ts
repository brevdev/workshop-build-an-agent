// Calm motion for the 3D room: no camera moves, no bobbing and no walking, every change still
// shown. The visitor's system asks for it (prefers-reduced-motion), or the presenter turns it on
// with the menu's switch, which the browser keeps (localStorage "m6lab.calm" = "1") through
// reloads and resets until it is turned off. Every key of the page's begins m6lab.: the storage is
// JupyterLab's too, whose launcher opens the page on its own origin (test/storageKeys.test.ts).
import { useSyncExternalStore } from 'react';

const QUERY = '(prefers-reduced-motion: reduce)';
const KEY = 'm6lab.calm';

// Those who listen to the presenter's switch: it changes in this page only.
const listeners = new Set<() => void>();

// The switch as this page last set it, for a browser that keeps nothing, as a private window may:
// there it holds until the page goes.
let switched = false;

// A browser that cannot say asks for no less motion.
function systemAsks(): boolean {
  return window.matchMedia?.(QUERY).matches ?? false;
}

function switchedOn(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return switched;
  }
}

function calm(): boolean {
  return systemAsks() || switchedOn();
}

function subscribe(onChange: () => void): () => void {
  const system = window.matchMedia?.(QUERY);
  system?.addEventListener('change', onChange);
  listeners.add(onChange);
  return () => {
    system?.removeEventListener('change', onChange);
    listeners.delete(onChange);
  };
}

export function useCalmMotion(): boolean {
  return useSyncExternalStore(subscribe, calm);
}

// The presenter's switch. Where the system asks for less motion, the room stays calm whatever it
// says.
export function setCalmMotion(on: boolean): void {
  switched = on;
  try {
    if (on) localStorage.setItem(KEY, '1');
    else localStorage.removeItem(KEY);
  } catch {
    // Kept by this page alone (`switched`).
  }
  for (const listener of listeners) listener();
}
