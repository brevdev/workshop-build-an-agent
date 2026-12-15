import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { useWhiles } from './useWhiles';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

const whiles = (session = 's1') =>
  renderHook(({ id }: { id: string }) => useWhiles(id), { initialProps: { id: session } });

describe('useWhiles', () => {
  test('a thing shows for its time, then goes', () => {
    const { result } = whiles();
    expect(result.current.on('pill:a')).toBe(false);
    act(() => result.current.show('pill:a', 0, 1800));
    expect(result.current.on('pill:a')).toBe(true);
    act(() => vi.advanceTimersByTime(1799));
    expect(result.current.on('pill:a')).toBe(true);
    act(() => vi.advanceTimersByTime(1));
    expect(result.current.on('pill:a')).toBe(false);
    // Nothing waits once nothing shows.
    expect(vi.getTimerCount()).toBe(0);
  });

  test('one is due from when its time is set until it is over: to come, or now', () => {
    const { result } = whiles();
    expect(result.current.due('refusal')).toBe(false);
    act(() => result.current.show('refusal', 2000, 4000));
    // To come: not on yet, and due.
    expect(result.current.on('refusal')).toBe(false);
    expect(result.current.due('refusal')).toBe(true);
    act(() => vi.advanceTimersByTime(2000));
    expect(result.current.on('refusal')).toBe(true);
    expect(result.current.due('refusal')).toBe(true);
    act(() => vi.advanceTimersByTime(3999));
    expect(result.current.due('refusal')).toBe(true);
    act(() => vi.advanceTimersByTime(1));
    expect(result.current.due('refusal')).toBe(false);
    // Another's time is not this one's, nor another session's.
    act(() => result.current.show('pill:a', 0, 1000));
    expect(result.current.due('refusal')).toBe(false);
  });

  test('one that starts after a delay shows from then', () => {
    const { result } = whiles();
    act(() => result.current.show('pill:a', 250, 3400));
    expect(result.current.on('pill:a')).toBe(false);
    act(() => vi.advanceTimersByTime(249));
    expect(result.current.on('pill:a')).toBe(false);
    act(() => vi.advanceTimersByTime(1));
    expect(result.current.on('pill:a')).toBe(true);
    act(() => vi.advanceTimersByTime(3400));
    expect(result.current.on('pill:a')).toBe(false);
  });

  test('each has its own time, and one shown again starts over', () => {
    const { result } = whiles();
    act(() => result.current.show('pill:a', 0, 1000));
    act(() => vi.advanceTimersByTime(600));
    act(() => result.current.show('live:nemotron_local', 0, 2600));
    act(() => result.current.show('pill:a', 0, 1000));
    act(() => vi.advanceTimersByTime(999));
    expect([result.current.on('pill:a'), result.current.on('live:nemotron_local')]).toEqual([
      true,
      true,
    ]);
    act(() => vi.advanceTimersByTime(1));
    expect([result.current.on('pill:a'), result.current.on('live:nemotron_local')]).toEqual([
      false,
      true,
    ]);
    act(() => vi.advanceTimersByTime(1600));
    expect(result.current.on('live:nemotron_local')).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  test('a new session has none of the last one’s', () => {
    const { result, rerender } = whiles('s1');
    act(() => result.current.show('pill:a', 0, 5000));
    rerender({ id: 's2' });
    expect(result.current.on('pill:a')).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
    // The way to show one stays the same through it.
    const { show } = result.current;
    rerender({ id: 's3' });
    expect(result.current.show).toBe(show);
  });
});
