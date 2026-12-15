import { renderHook } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import {
  GUTTER,
  NARROW_GUTTER,
  panelWidths,
  REFLOW_BELOW,
  stageInsets,
  stageShape,
  useStageInsets,
} from './stageInsets';

describe('panelWidths', () => {
  test('panelWidths at 1366 leaves at least 520 px free', () => {
    const { left, chat } = panelWidths(1366);
    expect(1366 - left - chat - 4 * GUTTER).toBeGreaterThanOrEqual(520);
  });

  test.each([
    // From 1077 px down to where the stage re-flows, the left panel gives up what the room lacks
    // of its share between the two (stageShape), down to its least, 280 px; the chat keeps its
    // own.
    [1013, 280, 300],
    [1024, 286, 300],
    [1036, 294, 300],
    [1077, 319, 300],
    // Above that, each keeps its least width until its share of the window is more.
    [1078, 320, 300],
    [1110, 320, 300],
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
    // The chat beside the dock keeps its own width, the least at 1013 px too: the room gets what
    // is left.
    [1013, 480, 300],
    [1110, 480, 300],
    [1280, 480, 300],
    [1366, 480, 301],
    [1600, 544, 352],
    [1920, 560, 400],
  ])("with technical on at %i px wide, the dock in the left panel's place is %i px", (vw, left, chat) => {
    expect(panelWidths(vw, true)).toEqual({ left, chat });
  });

  test('at 1280 with the technical dock, 404 px stay free between the panels', () => {
    const { left, chat } = panelWidths(1280, true);
    expect(1280 - left - chat - 4 * GUTTER).toBe(404);
  });
});

describe('stageShape', () => {
  test('wherever the three stand side by side, the room keeps at least 38% of the window between the panels', () => {
    expect(REFLOW_BELOW).toBe(1013);
    for (let vw = REFLOW_BELOW; vw <= 2560; vw += 1) {
      const { narrow, left, chat } = stageShape(vw);
      expect(narrow, `${vw}`).toBe(false);
      // Between the panels' inner edges, each panel a gutter from the window's edge.
      expect(vw - 2 * GUTTER - left - chat, `${vw}`).toBeGreaterThanOrEqual(0.38 * vw);
      // And neither panel under its least: the left panel's rows and the chat's title are whole.
      expect(left, `${vw}`).toBeGreaterThanOrEqual(280);
      expect(chat, `${vw}`).toBeGreaterThanOrEqual(300);
    }
  });

  test('under 1013 px wide, where the left panel would go under its least, the stage re-flows: the room across the top, the panels side by side under it', () => {
    // The header's column at the room's left is as wide as the left panel under it, a third of
    // the window, 280 px at least and 340 at most; the chat takes the rest, a gutter from each.
    expect(stageShape(1012)).toEqual({ narrow: true, left: 340, chat: 624, head: 340 });
    expect(stageShape(950)).toEqual({ narrow: true, left: 323, chat: 579, head: 323 });
    expect(stageShape(770)).toEqual({ narrow: true, left: 280, chat: 442, head: 280 });
    for (const vw of [1012, 950, 770, 640]) {
      const { left, chat } = stageShape(vw);
      expect(left + chat + 3 * NARROW_GUTTER, `${vw}`).toBe(vw);
    }
  });

  test('with technical on, a narrow stage has the dock beside the chat where both have their least, and else the whole width, the chat aside', () => {
    // 950 px: the dock 602 px, wider than its 480 px least, and the chat 300 px.
    expect(stageShape(950, true)).toEqual({ narrow: true, left: 602, chat: 300, head: 323 });
    // 770 px: no room for both. The dock takes the width under the room; the chat stands aside
    // (0) until technical mode is off.
    expect(stageShape(770, true)).toEqual({ narrow: true, left: 738, chat: 0, head: 280 });
  });

  test('a wide stage has no header column', () => {
    expect(stageShape(1110)).toEqual({ narrow: false, left: 320, chat: 300, head: 0 });
    expect(stageShape(1590, true)).toEqual({ narrow: false, left: 541, chat: 350, head: 0 });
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

  test("on a narrow stage the room is framed in its band beside the header's column, over the hint", () => {
    // The column with a gutter on both its sides; a gutter at the band's top and right; and the
    // hint's pill, 44 px tall, 8 px over the band's foot, or 66 px on two lines where the door's
    // hint takes two (the next test). The panels are under the band, not over the room:
    // technical mode moves nothing.
    expect(stageInsets(950)).toEqual({ left: 355, right: 16, top: 16, bottom: 52 });
    expect(stageInsets(770)).toEqual({ left: 312, right: 16, top: 16, bottom: 74 });
    expect(stageInsets(770, true)).toEqual(stageInsets(770));
  });

  test("where the room is too narrow for the door's hint on one line, it keeps the hint's second line free too", () => {
    // The hint stands in the room's width, and takes a second line where it is longer than that
    // (StageLayout.css, .stage-hint): the door's, the step's longest, is 448 px on one line. The
    // room keeps a line of 22 px more free under it there, at the five sizes of the lab's frame
    // and every width between, so that no hint stands over what the room draws at its foot, the
    // flat room's plates among them.
    const sizes = [1590, 1110, 1036, 950, 770].map((vw) => stageInsets(vw).bottom);
    expect(sizes).toEqual([72, 94, 94, 52, 74]);
    for (let vw = 640; vw <= 2560; vw += 1) {
      for (const technical of [false, true]) {
        const { left, right, bottom } = stageInsets(vw, technical);
        const lines = vw - left - right < 480 ? 2 : 1;
        const { narrow } = stageShape(vw, technical);
        expect(bottom, `${vw}${technical ? ' technical' : ''}`).toBe(
          (narrow ? 8 : 24) + 44 + 22 * (lines - 1) + (narrow ? 0 : 4),
        );
      }
    }
  });

  test('a room that stands on no stage is covered by nothing', () => {
    const { result } = renderHook(() => useStageInsets());
    expect(result.current).toEqual({ left: 0, right: 0, top: 0, bottom: 0 });
  });
});
