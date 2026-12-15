import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { isKept, keepOnly, setKept, useKeptSwitch } from './useKeptSwitch';

const SESSION = '4d7cd626b796458198e7938ec8be5adb';
const NEXT = '9b1f0c3e5a7d4e2f8c6b4a2d0e8f6c4a';

afterEach(() => {
  vi.restoreAllMocks();
  sessionStorage.clear();
  localStorage.clear();
});

// Everything the tab keeps, by its key.
const keys = () => Object.keys(sessionStorage).sort();

describe('what the tab keeps of a session', () => {
  test('each thing is kept under its own name and the session, and let go of alone', () => {
    setKept('technical', SESSION, true);
    setKept('switchyard', SESSION, true);
    setKept('arrived', NEXT, true);
    expect(keys()).toEqual([
      `shellblocks.arrived.${NEXT}`,
      `shellblocks.switchyard.${SESSION}`,
      `shellblocks.technical.${SESSION}`,
    ]);
    expect(isKept('technical', SESSION)).toBe(true);
    expect(isKept('technical', NEXT)).toBe(false);
    expect(isKept('arrived', SESSION)).toBe(false);
    setKept('technical', SESSION, false);
    expect(isKept('technical', SESSION)).toBe(false);
    expect(isKept('switchyard', SESSION)).toBe(true);
  });

  test("only the live session's is kept: what an ended session left goes", () => {
    // Three visitors' passes in this tab, the third under way.
    for (const session of [SESSION, 'a-session-before-it', NEXT]) {
      setKept('technical', session, true);
      setKept('arrived', session, true);
      setKept('switchyard', session, true);
    }
    // What else the tab and the browser keep is none of a session's.
    sessionStorage.setItem('shellblocks.room', '3d');
    sessionStorage.setItem('shellblocks.technical', 'no session');
    sessionStorage.setItem('another-app.arrived.x', '1');
    localStorage.setItem('shellblocks.calm', '1');
    keepOnly(NEXT);
    expect(keys()).toEqual([
      'another-app.arrived.x',
      `shellblocks.arrived.${NEXT}`,
      'shellblocks.room',
      `shellblocks.switchyard.${NEXT}`,
      'shellblocks.technical',
      `shellblocks.technical.${NEXT}`,
    ]);
    expect(localStorage.getItem('shellblocks.calm')).toBe('1');
    // With no pass under way, none is kept.
    keepOnly(null);
    expect(keys()).toEqual(['another-app.arrived.x', 'shellblocks.room', 'shellblocks.technical']);
  });

  test('a session whose id begins as another ends is not that session', () => {
    setKept('technical', `${SESSION}-and-more`, true);
    setKept('technical', SESSION, true);
    keepOnly(SESSION);
    expect(keys()).toEqual([`shellblocks.technical.${SESSION}`]);
  });

  test('a browser that keeps nothing has nothing to let go of', () => {
    const refuse = () => {
      throw new DOMException('The operation is insecure.', 'SecurityError');
    };
    vi.spyOn(Storage.prototype, 'key').mockImplementation(refuse);
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(refuse);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(refuse);
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(refuse);
    expect(() => keepOnly(SESSION)).not.toThrow();
    expect(() => setKept('switchyard', SESSION, true)).not.toThrow();
    expect(isKept('switchyard', SESSION)).toBe(false);
  });
});

describe('useKeptSwitch', () => {
  test('is off until it is turned on, and the tab keeps it for the session: a stage mounted again finds it on', () => {
    const { result, unmount } = renderHook(() => useKeptSwitch('switchyard', SESSION));
    expect(result.current[0]).toBe(false);
    act(() => result.current[1](true));
    expect(result.current[0]).toBe(true);
    expect(sessionStorage.getItem(`shellblocks.switchyard.${SESSION}`)).toBe('1');
    unmount();
    // The page loaded again in the same session.
    const again = renderHook(() => useKeptSwitch('switchyard', SESSION));
    expect(again.result.current[0]).toBe(true);
    act(() => again.result.current[1](false));
    expect(again.result.current[0]).toBe(false);
    expect(sessionStorage.getItem(`shellblocks.switchyard.${SESSION}`)).toBeNull();
  });

  test('is the session\'s: the next one starts with it off, and another switch is another', () => {
    const last = renderHook(() => useKeptSwitch('switchyard', SESSION));
    act(() => last.result.current[1](true));
    last.unmount();
    expect(renderHook(() => useKeptSwitch('switchyard', NEXT)).result.current[0]).toBe(false);
    expect(renderHook(() => useKeptSwitch('technical', SESSION)).result.current[0]).toBe(false);
  });

  test('a session that takes the place of another on a stage that stays has its own', () => {
    const { result, rerender } = renderHook(({ id }) => useKeptSwitch('switchyard', id), {
      initialProps: { id: SESSION },
    });
    act(() => result.current[1](true));
    rerender({ id: NEXT });
    expect(result.current[0]).toBe(false);
    rerender({ id: SESSION });
    expect(result.current[0]).toBe(true);
  });
});
