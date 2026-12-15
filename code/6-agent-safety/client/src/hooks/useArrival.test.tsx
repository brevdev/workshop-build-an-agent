import { render, renderHook } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { useArrival } from './useArrival';
import { keepOnly } from './useKeptSwitch';

const SESSION = '4d7cd626b796458198e7938ec8be5adb';
const NEXT = '9b1f0c3e5a7d4e2f8c6b4a2d0e8f6c4a';

afterEach(() => {
  vi.restoreAllMocks();
  sessionStorage.clear();
});

describe('useArrival', () => {
  test("is true for a session's first mount in this tab, for as long as that mount lasts", () => {
    const { result, rerender } = renderHook(() => useArrival(SESSION, false));
    expect(result.current).toBe(true);
    expect(sessionStorage.getItem(`shellblocks.arrived.${SESSION}`)).toBe('1');
    // The same mount, drawn again: those who read it after their first render still find it.
    rerender();
    expect(result.current).toBe(true);
  });

  test('is false ever after: the stage mounted again, as when the page is loaded again', () => {
    renderHook(() => useArrival(SESSION, false)).unmount();
    expect(renderHook(() => useArrival(SESSION, false)).result.current).toBe(false);
  });

  test('let go of with every session but the live one, as when it is seen at idle again, its next stage is its first once more', () => {
    renderHook(() => useArrival(SESSION, false)).unmount();
    renderHook(() => useArrival(NEXT, false)).unmount();
    keepOnly(NEXT);
    expect(sessionStorage.getItem(`shellblocks.arrived.${SESSION}`)).toBeNull();
    const again = renderHook(() => useArrival(SESSION, false));
    expect(again.result.current).toBe(true);
    // And then has arrived, as any session has.
    again.unmount();
    expect(renderHook(() => useArrival(SESSION, false)).result.current).toBe(false);
    // Another session's arrival is its own.
    expect(renderHook(() => useArrival(NEXT, false)).result.current).toBe(false);
  });

  test('the next session arrives in its turn', () => {
    renderHook(() => useArrival(SESSION, false)).unmount();
    expect(renderHook(() => useArrival(NEXT, false)).result.current).toBe(true);
    expect(sessionStorage.getItem(`shellblocks.arrived.${NEXT}`)).toBe('1');
  });

  test('a session that takes the place of another on a stage that stays arrives too, once', () => {
    const { result, rerender } = renderHook(({ id }) => useArrival(id, false), {
      initialProps: { id: SESSION },
    });
    expect(result.current).toBe(true);
    rerender({ id: NEXT });
    expect(result.current).toBe(true);
    // Back to the one that has arrived already.
    rerender({ id: SESSION });
    expect(result.current).toBe(false);
  });

  test('is always false with calm motion, and the session has arrived all the same', () => {
    const { result, rerender } = renderHook(({ calm }) => useArrival(SESSION, calm), {
      initialProps: { calm: true },
    });
    expect(result.current).toBe(false);
    expect(sessionStorage.getItem(`shellblocks.arrived.${SESSION}`)).toBe('1');
    rerender({ calm: true });
    expect(result.current).toBe(false);
    expect(renderHook(() => useArrival(SESSION, false)).result.current).toBe(false);
  });

  test("React's strict mode, which mounts everything twice, takes nothing from the first mount", () => {
    function Probe() {
      return <output>{String(useArrival(SESSION, false))}</output>;
    }
    const { container } = render(
      <StrictMode>
        <Probe />
      </StrictMode>,
    );
    expect(container).toHaveTextContent('true');
  });

  test('a browser that keeps nothing arrives on every mount', () => {
    const refuse = () => {
      throw new DOMException('The operation is insecure.', 'SecurityError');
    };
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(refuse);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(refuse);
    expect(renderHook(() => useArrival(SESSION, false)).result.current).toBe(true);
  });
});
