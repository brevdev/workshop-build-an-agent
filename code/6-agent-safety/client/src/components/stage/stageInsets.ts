// The stage's measures, in CSS px: how wide its two panels are at each width of the window, and how
// much of the room behind them they, the header and the hint cover from each edge. StageLayout
// sets the panels' widths from here and hands the insets to the room, whose camera frames the room
// in what is left (scene/engine/camera.ts).
//
// The room keeps at least ROOM_SHARE of the window's width between the panels: where the panels'
// own widths would leave it less, the left panel gives up width, down to its least. Under
// REFLOW_BELOW it cannot, and the stage re-flows (stageShape): the room is a band across its top,
// the header a column at the band's left, and the panels stand side by side under the band
// (StageLayout.css, data-narrow).
import { createContext, useContext } from 'react';
import type { Insets } from '../../scene/commands';

// The space between a panel and the stage's edge, and between a panel and what the room may draw.
// StageLayout.css says the same (--stage-gutter).
export const GUTTER = 24;

// The gutter of a narrow stage, where every px of the window counts (StageLayout.css says the
// same, under data-narrow).
export const NARROW_GUTTER = 16;

// The least share of the window's width the room keeps between the panels while the three stand
// side by side.
const ROOM_SHARE = 0.38;

// The least width of the left panel, on any stage: the pieces' rows and the builder's are whole at
// it. And the chat's least, at which its title is whole beside Expand.
const LEFT_LEAST = 280;
const CHAT_LEAST = 300;

// The window's width under which the stage re-flows: the least at which the room keeps its share
// between the left panel and the chat at their least widths, each a gutter from the window's edge.
// 1013 px.
export const REFLOW_BELOW = Math.ceil((LEFT_LEAST + CHAT_LEAST + 2 * GUTTER) / (1 - ROOM_SHARE));

// The header's band at the top of the stage: its last line, the one under the title, ends about
// 118 px down, and the room keeps clear of it. The panels start 10 px lower than the band ends
// (StageLayout.css, --stage-panels-top).
const TOP = 132;

// The hint's band at the foot of the stage: the hint's pill ends 24 px from the foot and is 44 px
// tall. It is kept free while the hint is away too, so that the room does not move as it goes.
const BOTTOM = 72;

// On a narrow stage the hint's pill stands 8 px over the room band's foot.
const NARROW_BOTTOM = 52;

// The hint stands in the room's width, and takes a line more where it is longer than that
// (StageLayout.css, .stage-hint), 22 px. The step's longest hint, the door's ("A request is
// waiting at the door: approve or reject it."), is 448 px on one line; in a room narrower than
// HINT_ONE_LINE, which leaves it room for a wider font, the room keeps its second line free too.
// A verdict's line, said for a moment, may be longer still.
const HINT_LINE = 22;
const HINT_ONE_LINE = 480;

// The hint's band, `bottom` for its one line, with its second where `room`, the width the hint
// stands in, is too narrow for the door's hint on one line.
function hintBand(bottom: number, room: number): number {
  return room < HINT_ONE_LINE ? bottom + HINT_LINE : bottom;
}

// The technical dock's least width: on a narrow stage with less room than it and the chat at its
// least need side by side, the dock takes the whole width under the room and the chat stands aside.
const DOCK_LEAST = 480;

function clamp(least: number, value: number, most: number): number {
  return Math.min(most, Math.max(least, value));
}

// The stage's shape in a window `vw` wide: whether it re-flows (`narrow`), how wide the left panel
// and the chat are, in whole px, and on a narrow stage how wide the header's column is (`head`;
// 0 on a wide one). A chat 0 px wide stands aside.
export type StageShape = { narrow: boolean; left: number; chat: number; head: number };

// Side by side, the left panel is about a quarter of the window and the chat a fifth, each between
// a least and a most; with technical on, the dock stands in the left panel's place, about a third
// of the window wide, and the room gets what the two leave. Without it, where the two at their
// widths would leave the room less than its share, the left panel gives up what the room lacks:
// from 1077 px wide down to 1013 px, where it is at its least.
//
// Narrow, the header's column and the left panel under it are a third of the window, at their
// least width at most, and the chat has the rest, with a gutter at each edge and between them.
// With technical on, the dock has the left panel's place and the chat its least beside it, where
// the dock then keeps its own least; else the dock takes the whole width, and the chat stands
// aside.
export function stageShape(vw: number, technical = false): StageShape {
  if (vw < REFLOW_BELOW) {
    const head = Math.round(clamp(LEFT_LEAST, 0.34 * vw, 340));
    const across = vw - 3 * NARROW_GUTTER;
    if (!technical) return { narrow: true, left: head, chat: across - head, head };
    const dock = across - CHAT_LEAST;
    if (dock >= DOCK_LEAST) return { narrow: true, left: dock, chat: CHAT_LEAST, head };
    return { narrow: true, left: vw - 2 * NARROW_GUTTER, chat: 0, head };
  }
  const left = Math.round(technical ? clamp(480, 0.34 * vw, 560) : clamp(320, 0.24 * vw, 400));
  const chat = Math.round(clamp(CHAT_LEAST, 0.22 * vw, 400));
  const most = vw - 2 * GUTTER - Math.ceil(ROOM_SHARE * vw);
  if (technical) return { narrow: false, left, chat, head: 0 };
  return { narrow: false, left: Math.min(left, most - chat), chat, head: 0 };
}

// How wide the left panel and the chat are in a window `vw` wide (stageShape).
export function panelWidths(vw: number, technical = false): { left: number; chat: number } {
  const { left, chat } = stageShape(vw, technical);
  return { left, chat };
}

// How much of the room the stage covers in a window `vw` wide. Side by side: each panel with a
// gutter on both its sides, the header's band and the hint's. Narrow, the room is its band across
// the top, which the panels are under: the header's column at its left with a gutter on both its
// sides, a gutter at its top and right, and the hint's band at its foot. The hint's band is one
// line of it, or two where the room is narrow (hintBand): by the width alone, so that technical
// mode, which puts the hint away, moves the room no more than its dock does.
export function stageInsets(vw: number, technical = false): Insets {
  const { narrow, left, chat, head } = stageShape(vw, technical);
  if (narrow) {
    const sides = { left: head + 2 * NARROW_GUTTER, right: NARROW_GUTTER };
    const bottom = hintBand(NARROW_BOTTOM, vw - sides.left - sides.right);
    return { ...sides, top: NARROW_GUTTER, bottom };
  }
  const sides = { left: left + 2 * GUTTER, right: chat + 2 * GUTTER };
  return { ...sides, top: TOP, bottom: hintBand(BOTTOM, vw - sides.left - sides.right) };
}

// A room that stands on no stage, such as the take-home's still, has nothing over it.
const NO_INSETS: Insets = { left: 0, right: 0, top: 0, bottom: 0 };

// The insets of the stage a room stands on, which StageLayout provides.
export const StageInsetsContext = createContext<Insets>(NO_INSETS);

export function useStageInsets(): Insets {
  return useContext(StageInsetsContext);
}
