import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { buildCloud } from './cloud';

// jsdom has no 2D canvas (test/setup.ts answers null), and the cloud's name is drawn on one as it
// is made: here every canvas takes any call, draws nothing, and keeps the words written on it.
let written: string[];

function nothingDrawn(): unknown {
  const anything: unknown = new Proxy(() => anything, {
    get: (_target, key) => {
      if (key === Symbol.toPrimitive) return () => 0;
      if (key === 'then') return undefined;
      if (key === 'fillText') return (text: string) => written.push(text);
      return anything;
    },
    apply: () => anything,
    set: () => true,
  });
  return anything;
}

beforeEach(() => {
  written = [];
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(
    () => nothingDrawn() as RenderingContext,
  );
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('the cloud', () => {
  test('its pill says Cloud, and names no company', () => {
    buildCloud();
    expect(written).toEqual(['Cloud']);
  });
});
