import { renderHook } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import { GUTTER, panelWidths, stageInsets, useStageInsets } from './stageInsets';

describe('panelWidths', () => {
  test('panelWidths at 1366 leaves at least 520 px free', () => {
    const { left, chat } = panelWidths(1366);
    expect(1366 - left - chat - 4 * GUTTER).toBeGreaterThanOrEqual(520);
  });

  test.each([
    // Under the least the layout is made for, each panel keeps its least width.
    [1024, 320, 300],
    [1280, 320, 300],
    [1366, 328, 301],
    [1440, 346, 317],
    [1600, 384, 352],
    [1920, 400, 400],
    [2560, 400, 400],
  ])('at %i px wide the left panel is %i px and the chat %i px', (vw, left, chat) => {
    expect(panelWidths(vw)).toEqual({ left, chat });
  });

  test.each([
    [1280, 480],
    [1366, 480],
    [1600, 544],
    [1920, 560],
  ])("with technical on at %i px wide, the dock in the left panel's place is %i px", (vw, left) => {
    expect(panelWidths(vw, true)).toEqual({ left, chat: panelWidths(vw).chat });
  });

  test('at 1280 with the technical dock, 404 px stay free between the panels', () => {
    const { left, chat } = panelWidths(1280, true);
    expect(1280 - left - chat - 4 * GUTTER).toBe(404);
  });
});

describe('stageInsets', () => {
  test("each panel with a gutter on both its sides, the header's band and the hint's", () => {
    expect(stageInsets(1366)).toEqual({ left: 376, right: 349, top: 132, bottom: 72 });
    expect(stageInsets(1600)).toEqual({ left: 432, right: 400, top: 132, bottom: 72 });
  });

  test('with technical on, the dock covers more of the room from the left, and nothing else moves', () => {
    expect(stageInsets(1366, true)).toEqual({ left: 528, right: 349, top: 132, bottom: 72 });
    expect(stageInsets(1920, true)).toEqual({ left: 608, right: 448, top: 132, bottom: 72 });
  });

  test('a room that stands on no stage is covered by nothing', () => {
    const { result } = renderHook(() => useStageInsets());
    expect(result.current).toEqual({ left: 0, right: 0, top: 0, bottom: 0 });
  });
});
