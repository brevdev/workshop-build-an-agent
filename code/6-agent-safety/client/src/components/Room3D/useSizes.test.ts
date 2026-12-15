import { act, renderHook } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { useSizes } from './useSizes';

describe('useSizes', () => {
  test('keeps each tag’s size as the tag says it', () => {
    const { result } = renderHook(() => useSizes());
    expect(result.current[0]).toEqual({});
    act(() => result.current[1]('bubble', { w: 300, h: 60 }));
    act(() => result.current[1]('label', { w: 180, h: 40 }));
    expect(result.current[0]).toEqual({ bubble: { w: 300, h: 60 }, label: { w: 180, h: 40 } });
    act(() => result.current[1]('bubble', { w: 320, h: 87 }));
    expect(result.current[0].bubble).toEqual({ w: 320, h: 87 });
  });

  test('a size said again changes nothing', () => {
    const { result } = renderHook(() => useSizes());
    act(() => result.current[1]('bubble', { w: 300, h: 60 }));
    const [sizes, onSize] = result.current;
    act(() => onSize('bubble', { w: 300, h: 60 }));
    // The same sizes, and the same way to say one: nothing is drawn again.
    expect(result.current[0]).toBe(sizes);
    expect(result.current[1]).toBe(onSize);
  });

  test('a tag that has gone, or is laid out with no size, has none', () => {
    const { result } = renderHook(() => useSizes());
    act(() => result.current[1]('card', { w: 332, h: 230 }));
    act(() => result.current[1]('request:l1', { w: 220, h: 30 }));
    // The card's slot renders nothing now: the browser lays it out at no size.
    act(() => result.current[1]('card', { w: 0, h: 0 }));
    expect(result.current[0]).toEqual({ 'request:l1': { w: 220, h: 30 } });
    // A request's tag goes with its request.
    act(() => result.current[1]('request:l1', null));
    expect(result.current[0]).toEqual({});
    // One that never had a size loses none.
    const [sizes] = result.current;
    act(() => result.current[1]('request:l2', null));
    act(() => result.current[1]('host', { w: 0, h: 12 }));
    expect(result.current[0]).toBe(sizes);
  });
});
