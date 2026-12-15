// What the address says of the room, for the presenter and the browser pass: ?room=2d draws the
// flat room everywhere, ?room=3d the 3D room and never the flat one for speed, and ?quality=0 to 4
// the quality step the 3D room starts at. Each is kept for the tab in sessionStorage, so that the
// page loaded again at its plain address keeps it. Any other ?room= gives the choice back to the
// browser.
//
// The tab remembers too how this machine drew the 3D room for the session on screen: the quality
// step its rooms stepped down to, where the next room starts (rememberStep), and a room that gave
// up for being too slow, after which every room is flat at once (rememberFallback). A new session,
// as after "Reset demo", forgets both, and so does any other ?room=, once as the page loads.
import type { QualityStep } from '../../scene/engine/quality';

// Under the lab's own prefix, as every key of the page's is: the storage is JupyterLab's too,
// whose launcher opens the page on its own origin (test/storageKeys.test.ts).
const ROOM_KEY = 'm6lab.room';
const QUALITY_KEY = 'm6lab.quality';
const MEMORY_KEY = 'm6lab.room-memory';

// The value of `name` in the address, which the tab then keeps, or the one it kept; null for none,
// or for one that is not `valid`, which the tab then forgets.
function kept(name: string, key: string, valid: (value: string) => boolean): string | null {
  const said = new URLSearchParams(location.search).get(name);
  try {
    if (said === null) {
      const stored = sessionStorage.getItem(key);
      return stored !== null && valid(stored) ? stored : null;
    }
    if (valid(said)) sessionStorage.setItem(key, said);
    else sessionStorage.removeItem(key);
  } catch {
    // A browser that keeps nothing, as a private window may: the address alone says.
  }
  return said !== null && valid(said) ? said : null;
}

// Whether this page load has read its ?room= yet. What an address that gives the choice back to
// the browser forgets, it forgets once, as the page loads: each room asks the address again, and a
// tab left at ?room=auto keeps what its rooms remember after that.
let loadRead = false;

export function roomOverride(): '2d' | '3d' | null {
  const valid = (value: string) => value === '2d' || value === '3d';
  const said = new URLSearchParams(location.search).get('room');
  if (!loadRead) {
    loadRead = true;
    if (said !== null && !valid(said)) forget(MEMORY_KEY);
  }
  return kept('room', ROOM_KEY, valid) as '2d' | '3d' | null;
}

export function qualityOverride(): QualityStep | null {
  const step = kept('quality', QUALITY_KEY, (value) => /^[0-4]$/.test(value));
  return step === null ? null : (Number(step) as QualityStep);
}

// What the tab remembers of the 3D room, for one session: the step its rooms stepped down to, and
// why one gave up, if one did.
type Memory = { session: string; step: QualityStep | null; fallback: string | null };

const isStep = (value: unknown): value is QualityStep =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 4;

// What the tab remembers for `session`. What it kept for another session, or cannot read, it
// forgets.
function recall(session: string): Memory {
  const nothing: Memory = { session, step: null, fallback: null };
  let found: unknown = null;
  try {
    const text = sessionStorage.getItem(MEMORY_KEY);
    if (text === null) return nothing;
    found = JSON.parse(text);
  } catch {
    // Not what this module writes, or a browser that keeps nothing.
  }
  const memory = found as Partial<Memory> | null;
  const readable =
    typeof memory === 'object' &&
    memory !== null &&
    typeof memory.session === 'string' &&
    (memory.step === null || isStep(memory.step)) &&
    (memory.fallback === null || typeof memory.fallback === 'string');
  if (!readable || memory.session !== session) {
    forget(MEMORY_KEY);
    return nothing;
  }
  return memory as Memory;
}

function keep(memory: Memory): void {
  try {
    sessionStorage.setItem(MEMORY_KEY, JSON.stringify(memory));
  } catch {
    // A browser that keeps nothing: the next room starts afresh.
  }
}

// A 3D room gave up in this tab for being too slow, and why: every room after it in the session
// draws the flat room at once, rather than step down for seconds and give up again on each
// screen (Room3D). ?room=3d draws the 3D room still. A lost context is not remembered: the next
// room tries again.
export function rememberFallback(session: string, reason: string): void {
  keep({ ...recall(session), fallback: reason });
}

// Why a 3D room gave up in this tab for the session, or null when none has.
export function rememberedFallback(session: string): string | null {
  return recall(session).fallback;
}

// A 3D room stepped down to `step`: the rooms after it in the session start there, rather than
// spend seconds below the bar on each screen to step down again, as a governor that never steps
// back up would. The lowest quality reached is kept.
export function rememberStep(session: string, step: QualityStep): void {
  const memory = recall(session);
  const lowest = memory.step === null ? step : (Math.max(memory.step, step) as QualityStep);
  keep({ ...memory, step: lowest });
}

// The step the 3D rooms stepped down to in this tab for the session, or null where none did.
export function rememberedStep(session: string): QualityStep | null {
  return recall(session).step;
}

function forget(key: string): void {
  try {
    sessionStorage.removeItem(key);
  } catch {
    // Nothing was kept.
  }
}
