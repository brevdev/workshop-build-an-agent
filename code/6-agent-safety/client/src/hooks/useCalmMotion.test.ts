import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { setCalmMotion, useCalmMotion } from './useCalmMotion';

const QUERY = '(prefers-reduced-motion: reduce)';

// A browser whose system setting for less motion the test turns on and off, telling whoever
// listens, as a MediaQueryList does.
function systemSetting(on: boolean) {
  const listeners = new Set<() => void>();
  const list = {
    get matches() {
      return on;
    },
    media: QUERY,
    addEventListener: (_: string, listener: () => void) => listeners.add(listener),
    removeEventListener: (_: string, listener: () => void) => listeners.delete(listener),
  };
  vi.stubGlobal('matchMedia', (query: string) =>
    query === QUERY ? list : { matches: false, addEventListener() {}, removeEventListener() {} },
  );
  return {
    set(next: boolean) {
      on = next;
      for (const listener of listeners) listener();
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('useCalmMotion', () => {
  test('follows prefers-reduced-motion', () => {
    const system = systemSetting(false);
    const { result } = renderHook(() => useCalmMotion());
    expect(result.current).toBe(false);
    act(() => system.set(true));
    expect(result.current).toBe(true);
    act(() => system.set(false));
    expect(result.current).toBe(false);
  });

  test("the presenter's switch turns it on and is kept", () => {
    const { result, unmount } = renderHook(() => useCalmMotion());
    expect(result.current).toBe(false);
    act(() => setCalmMotion(true));
    expect(result.current).toBe(true);
    expect(localStorage.getItem('shellblocks.calm')).toBe('1');
    // Kept: a page loaded again, or another screen, finds it on.
    unmount();
    expect(renderHook(() => useCalmMotion()).result.current).toBe(true);
    act(() => setCalmMotion(false));
    expect(localStorage.getItem('shellblocks.calm')).toBeNull();
    expect(renderHook(() => useCalmMotion()).result.current).toBe(false);
  });

  test('a browser that cannot say asks for none', () => {
    // jsdom has no matchMedia.
    expect(renderHook(() => useCalmMotion()).result.current).toBe(false);
  });
});
