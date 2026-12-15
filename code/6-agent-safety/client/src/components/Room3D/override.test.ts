import { afterEach, describe, expect, test, vi } from 'vitest';
import { qualityOverride, rememberFallback, rememberedFallback, roomOverride } from './override';

// The page at `address`, as the browser has it.
function at(address: string) {
  history.replaceState(null, '', address);
}

// The page loaded again at `address`, in the same tab: its sessionStorage stays, and the override
// module starts afresh, as it does on each load of the page.
async function loadedAt(address: string): Promise<typeof import('./override')> {
  at(address);
  vi.resetModules();
  return import('./override');
}

// The session on screen, and the next one, as after "Reset demo".
const SESSION = '4f0c9e2a7b1d4c3e8a6f5b2d1c0e9a8b';
const NEXT = '9b1f0c3e5a7d4e2f8c6b4a2d0e8f6c4a';
const SLOW = 'too slow, under 24 fps';

afterEach(() => {
  sessionStorage.clear();
  at('/');
});

describe('the room overrides', () => {
  test('with nothing said, the browser decides', () => {
    expect(roomOverride()).toBeNull();
    expect(qualityOverride()).toBeNull();
  });

  test('?room= is kept for the tab, as the app moves on without it', () => {
    at('/?room=2d');
    expect(roomOverride()).toBe('2d');
    at('/');
    expect(roomOverride()).toBe('2d');
    at('/?room=3d');
    expect(roomOverride()).toBe('3d');
    at('/?preview=room3d');
    expect(roomOverride()).toBe('3d');
  });

  test('any other ?room= gives the choice back to the browser', () => {
    at('/?room=2d');
    expect(roomOverride()).toBe('2d');
    at('/?room=auto');
    expect(roomOverride()).toBeNull();
    at('/');
    expect(roomOverride()).toBeNull();
  });

  test('?quality= sets the step the room starts at, 0 to 4, and is kept for the tab', () => {
    at('/?quality=3');
    expect(qualityOverride()).toBe(3);
    at('/');
    expect(qualityOverride()).toBe(3);
    at('/?quality=0');
    expect(qualityOverride()).toBe(0);
    at('/?quality=5');
    expect(qualityOverride()).toBeNull();
    at('/?quality=one');
    expect(qualityOverride()).toBeNull();
  });
});

describe('what the tab remembers of the 3D room', () => {
  test('a room too slow to draw is remembered for the session on screen, and a new one forgets it', () => {
    expect(rememberedFallback(SESSION)).toBeNull();
    rememberFallback(SESSION, SLOW);
    expect(rememberedFallback(SESSION)).toBe(SLOW);
    // ?room=3d draws the 3D room whatever the tab remembers, and forgets nothing.
    at('/?room=3d');
    expect(roomOverride()).toBe('3d');
    expect(rememberedFallback(SESSION)).toBe(SLOW);
    // The next attendee's session, after "Reset demo", tries the 3D room again: the tab forgets.
    expect(rememberedFallback(NEXT)).toBeNull();
    expect(rememberedFallback(SESSION)).toBeNull();
  });

  test('the step the rooms stepped down to is kept for the session, the lowest quality reached', async () => {
    const { rememberStep, rememberedStep } = await import('./override');
    expect(rememberedStep(SESSION)).toBeNull();
    rememberStep(SESSION, 2);
    expect(rememberedStep(SESSION)).toBe(2);
    // A room that started higher, as ?quality= can make one, does not raise it again.
    rememberStep(SESSION, 1);
    expect(rememberedStep(SESSION)).toBe(2);
    rememberStep(SESSION, 3);
    expect(rememberedStep(SESSION)).toBe(3);
    // A fallback is kept beside it, and a new session forgets both.
    rememberFallback(SESSION, SLOW);
    expect(rememberedStep(SESSION)).toBe(3);
    expect(rememberedStep(NEXT)).toBeNull();
    expect(rememberedFallback(SESSION)).toBeNull();
    expect(rememberedStep(SESSION)).toBeNull();
  });

  test('any other ?room= forgets what the tab remembered, once as the page loads', async () => {
    // What an earlier page load in this tab remembered.
    let page = await loadedAt('/');
    page.rememberFallback(SESSION, SLOW);
    page.rememberStep(SESSION, 2);
    page = await loadedAt('/?room=auto');
    expect(page.roomOverride()).toBeNull();
    expect(page.rememberedFallback(SESSION)).toBeNull();
    expect(page.rememberedStep(SESSION)).toBeNull();
    // The tab left at ?room=auto keeps what its rooms remember from then on: every room asks the
    // address again, and forgets nothing.
    page.rememberFallback(SESSION, SLOW);
    page.rememberStep(SESSION, 4);
    expect(page.roomOverride()).toBeNull();
    expect(page.roomOverride()).toBeNull();
    expect(page.rememberedFallback(SESSION)).toBe(SLOW);
    expect(page.rememberedStep(SESSION)).toBe(4);
    // Until the page is loaded there again.
    page = await loadedAt('/?room=auto');
    expect(page.roomOverride()).toBeNull();
    expect(page.rememberedFallback(SESSION)).toBeNull();
    expect(page.rememberedStep(SESSION)).toBeNull();
  });

  test('?room=2d and ?room=3d forget nothing as the page loads', async () => {
    let page = await loadedAt('/');
    page.rememberStep(SESSION, 2);
    for (const address of ['/?room=2d', '/?room=3d']) {
      page = await loadedAt(address);
      page.roomOverride();
      expect(page.rememberedStep(SESSION), address).toBe(2);
    }
  });

  test('what the tab kept that it cannot read is forgotten', async () => {
    const { rememberedStep } = await import('./override');
    for (const kept of ['too slow', '{"session":1}', `{"session":"${SESSION}","step":9}`]) {
      sessionStorage.setItem('shellblocks.room-memory', kept);
      expect(rememberedStep(SESSION), kept).toBeNull();
      expect(rememberedFallback(SESSION), kept).toBeNull();
      expect(sessionStorage.getItem('shellblocks.room-memory'), kept).toBeNull();
    }
  });
});
