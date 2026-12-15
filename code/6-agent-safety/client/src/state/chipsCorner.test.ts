import { renderHook, act } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { setChipsCorner, useChipsCorner } from './chipsCorner';

afterEach(() => {
  act(() => setChipsCorner(null));
});

describe('chipsCorner', () => {
  test('there is none until the builder says where its chips stand', () => {
    const { result } = renderHook(() => useChipsCorner());
    expect(result.current).toBeNull();
  });

  test('it is the box the builder said last, and none once the chips are gone', () => {
    const { result } = renderHook(() => useChipsCorner());
    act(() => setChipsCorner({ l: 485, t: 12, r: 756, b: 142 }));
    expect(result.current).toEqual({ l: 485, t: 12, r: 756, b: 142 });
    act(() => setChipsCorner({ l: 12, t: 12, r: 756, b: 173 }));
    expect(result.current).toEqual({ l: 12, t: 12, r: 756, b: 173 });
    act(() => setChipsCorner(null));
    expect(result.current).toBeNull();
  });

  test('the same box said again draws nothing anew', () => {
    const drawn = vi.fn();
    const { result } = renderHook(() => {
      drawn();
      return useChipsCorner();
    });
    act(() => setChipsCorner({ l: 485, t: 12, r: 756, b: 142 }));
    const first = result.current;
    const times = drawn.mock.calls.length;
    act(() => setChipsCorner({ l: 485, t: 12, r: 756, b: 142 }));
    expect(result.current).toBe(first);
    expect(drawn).toHaveBeenCalledTimes(times);
    act(() => setChipsCorner(null));
    const none = drawn.mock.calls.length;
    act(() => setChipsCorner(null));
    expect(drawn).toHaveBeenCalledTimes(none);
  });
});
