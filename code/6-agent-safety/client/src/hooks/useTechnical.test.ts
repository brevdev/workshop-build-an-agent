import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { keepOnly } from './useKeptSwitch';
import { useTechnical } from './useTechnical';

const SESSION = '4d7cd626b796458198e7938ec8be5adb';
const NEXT = '9b1f0c3e5a7d4e2f8c6b4a2d0e8f6c4a';

afterEach(() => {
  vi.restoreAllMocks();
  sessionStorage.clear();
});

describe('useTechnical', () => {
  test('is off until it is turned on, and the tab keeps it for the session', () => {
    const { result, unmount } = renderHook(() => useTechnical(SESSION));
    expect(result.current[0]).toBe(false);
    act(() => result.current[1](true));
    expect(result.current[0]).toBe(true);
    expect(sessionStorage.getItem(`shellblocks.technical.${SESSION}`)).toBe('1');
    // Kept: the page loaded again in the same session finds it on.
    unmount();
    const again = renderHook(() => useTechnical(SESSION));
    expect(again.result.current[0]).toBe(true);
    act(() => again.result.current[1](false));
    expect(again.result.current[0]).toBe(false);
    expect(sessionStorage.getItem(`shellblocks.technical.${SESSION}`)).toBeNull();
    again.unmount();
    expect(renderHook(() => useTechnical(SESSION)).result.current[0]).toBe(false);
  });

  test('ends with the session: the next one starts with it off, whatever the last one left', () => {
    const last = renderHook(() => useTechnical(SESSION));
    act(() => last.result.current[1](true));
    last.unmount();
    expect(renderHook(() => useTechnical(NEXT)).result.current[0]).toBe(false);
    expect(sessionStorage.getItem(`shellblocks.technical.${NEXT}`)).toBeNull();
  });

  test('let go of for every session but the live one, an ended session starts with it off should it ever come back', () => {
    const last = renderHook(() => useTechnical(SESSION));
    act(() => last.result.current[1](true));
    last.unmount();
    // Another session's is its own.
    const other = renderHook(() => useTechnical(NEXT));
    act(() => other.result.current[1](true));
    other.unmount();
    keepOnly(NEXT);
    expect(sessionStorage.getItem(`shellblocks.technical.${SESSION}`)).toBeNull();
    expect(renderHook(() => useTechnical(SESSION)).result.current[0]).toBe(false);
    expect(renderHook(() => useTechnical(NEXT)).result.current[0]).toBe(true);
    // With no pass under way, as at idle, none is kept.
    keepOnly(null);
    expect(renderHook(() => useTechnical(NEXT)).result.current[0]).toBe(false);
  });

  test('a session that takes the place of another on a stage that stays has its own', () => {
    const { result, rerender } = renderHook(({ id }) => useTechnical(id), {
      initialProps: { id: SESSION },
    });
    act(() => result.current[1](true));
    rerender({ id: NEXT });
    expect(result.current[0]).toBe(false);
    // Turned on now, it is the new session's that is kept.
    act(() => result.current[1](true));
    expect(result.current[0]).toBe(true);
    expect(sessionStorage.getItem(`shellblocks.technical.${NEXT}`)).toBe('1');
    act(() => result.current[1](false));
    // Back to the one that left it on.
    rerender({ id: SESSION });
    expect(result.current[0]).toBe(true);
  });

  test('a browser that keeps nothing still turns it on and off, for as long as the stage is up', () => {
    const refuse = () => {
      throw new DOMException('The operation is insecure.', 'SecurityError');
    };
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(refuse);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(refuse);
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(refuse);
    const { result } = renderHook(() => useTechnical(SESSION));
    expect(result.current[0]).toBe(false);
    act(() => result.current[1](true));
    expect(result.current[0]).toBe(true);
    act(() => result.current[1](false));
    expect(result.current[0]).toBe(false);
  });
});
