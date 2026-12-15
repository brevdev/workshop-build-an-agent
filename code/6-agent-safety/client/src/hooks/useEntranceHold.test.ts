import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { ENTRANCE_HOLD_MAX_MS, useEntranceHold } from './useEntranceHold';

afterEach(() => {
  vi.useRealTimers();
});

// A heading to give the focus to, as the card's.
function heading(): { current: HTMLHeadingElement } {
  const element = document.createElement('h2');
  element.tabIndex = -1;
  document.body.append(element);
  return { current: element };
}

describe('useEntranceHold', () => {
  test('a card not turned to on its own is never held', () => {
    const { result } = renderHook(() => useEntranceHold(false, heading()));
    expect(result.current.held).toBe(false);
  });

  test('a card turned to on its own is held until its entrance says it ended', () => {
    const { result } = renderHook(() => useEntranceHold(true, heading()));
    expect(result.current.held).toBe(true);
    act(() => result.current.entered());
    expect(result.current.held).toBe(false);
  });

  test('a hold that hears nothing of its entrance ends on its own', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useEntranceHold(true, heading()));
    act(() => vi.advanceTimersByTime(ENTRANCE_HOLD_MAX_MS - 1));
    expect(result.current.held).toBe(true);
    act(() => vi.advanceTimersByTime(1));
    expect(result.current.held).toBe(false);
  });
});
