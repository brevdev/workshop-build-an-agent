// The stage's measures, in CSS px: how wide its two panels are at each width of the window, and how
// much of the room behind them they, the header and the hint cover from each edge. StageLayout
// sets the panels' widths from here and hands the insets to the room, whose camera frames the room
// in what is left (scene/engine/camera.ts).
import { createContext, useContext } from 'react';
import type { Insets } from '../../scene/commands';

// The space between a panel and the stage's edge, and between a panel and what the room may draw.
// StageLayout.css says the same (--stage-gutter).
export const GUTTER = 24;

// The header's band at the top of the stage: its last line, the one under the title, ends about
// 118 px down, and the room keeps clear of it. The panels start 10 px lower than the band ends
// (StageLayout.css, --stage-panels-top).
const TOP = 132;

// The hint's band at the foot of the stage: the hint's pill ends 24 px from the foot and is 44 px
// tall. It is kept free while the hint is away too, so that the room does not move as it goes.
const BOTTOM = 72;

function clamp(least: number, value: number, most: number): number {
  return Math.min(most, Math.max(least, value));
}

// How wide the left panel and the chat are in a window `vw` wide, in whole px: about a quarter and
// a fifth of it, each between a least and a most. With technical on, the dock stands in the left
// panel's place, about a third of the window wide.
export function panelWidths(vw: number, technical = false): { left: number; chat: number } {
  const left = technical ? clamp(480, 0.34 * vw, 560) : clamp(320, 0.24 * vw, 400);
  return { left: Math.round(left), chat: Math.round(clamp(300, 0.22 * vw, 400)) };
}

// How much of the room the stage covers in a window `vw` wide: each panel with a gutter on both
// its sides, the header's band and the hint's.
export function stageInsets(vw: number, technical = false): Insets {
  const { left, chat } = panelWidths(vw, technical);
  return { left: left + 2 * GUTTER, right: chat + 2 * GUTTER, top: TOP, bottom: BOTTOM };
}

// A room that stands on no stage, such as the take-home's still, has nothing over it.
const NO_INSETS: Insets = { left: 0, right: 0, top: 0, bottom: 0 };

// The insets of the stage a room stands on, which StageLayout provides.
export const StageInsetsContext = createContext<Insets>(NO_INSETS);

export function useStageInsets(): Insets {
  return useContext(StageInsetsContext);
}
