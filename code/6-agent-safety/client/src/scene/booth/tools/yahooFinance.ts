// A ticker board on a stand: the Yahoo Finance tool, which the agent asks for a stock's price.
// A dark screen with a rising green line over a strip of ticks, as a market's board has them.
// The line is the board's own picture, the same for every stock: it is no stock's price, and
// the board shows no number, no name and no mark, since a price is the chat's to say. While the
// agent asks, a bright point runs along the line and the strip runs under it; as the answer
// comes the board comes to rest, in a burst of sparks, with its line lit bright to its end: a
// price came back. It takes no key.
import {
  type CanvasTexture,
  Group,
  Mesh,
  type MeshPhysicalMaterial,
  PlaneGeometry,
  Vector3,
} from 'three';
import type { ToolResult } from '../../commands';
import { EASE } from '../../engine/tween';
import { at, ctex, cv, cyl, led, phys, rbox, sph } from '../../helpers';
import { M } from '../../materials';
import { C } from '../../palette';
import type { ToolKit, ToolObject } from '.';
import { ramp } from './ramp';

// How long the board takes to come alive, and to come to rest.
const LIGHT_MS = 400;
const DARK_MS = 700;
// The screen's light: at rest, and when the board is alive.
const SCREEN = { rest: 1.5, live: 2.6 };
// How long the bright point takes from one end of the line to the other, and how fast the strip
// of ticks runs, in px of the screen a second.
const RUN_MS = 1300;
const STRIP_PX_S = 70;
// The board: how high its middle is, and how far it leans back, a turn about x.
const BOARD_Y = 0.98;
const LEAN = -0.1;
// The screen's canvas, in px, and how much of its height the line's chart takes, over the strip.
const FACE = { w: 400, h: 256 };
const CHART_H = FACE.h - 44;
// The screen itself, on the board: how wide and how tall.
const GLASS = { w: 0.5, h: 0.32 };
// The line, from the left: each point as a share of the screen's width and of its height from
// the top. It rises, with a dip after each climb, as a price that goes up does.
export const TICKER_LINE: [number, number][] = [
  [0.05, 0.74],
  [0.16, 0.62],
  [0.25, 0.68],
  [0.37, 0.5],
  [0.47, 0.57],
  [0.6, 0.38],
  [0.7, 0.45],
  [0.83, 0.26],
  [0.95, 0.14],
];
// The strip's ticks: each so many px wide, with GAP px to the next; every third is green.
const TICKS = [26, 14, 20, 30, 16, 22, 12, 28, 18, 24];
const GAP = 12;

export type YahooFinance = ToolObject & {
  // The board on its post, leaning back, and the material of its screen.
  board: Group;
  screen: MeshPhysicalMaterial;
  // How alive the board is, 0 at rest to 1 while the agent asks; and whether its line is lit
  // bright to its end, as an answer leaves it.
  live(): number;
  answered(): boolean;
};

export function buildYahooFinance(kit: ToolKit): YahooFinance {
  const group = new Group();
  const [canvas, g] = cv(FACE.w, FACE.h);
  const tex = ctex(canvas);
  const screen = phys({
    color: C.black,
    roughness: 0.15,
    clearcoat: 1,
    emissive: C.white,
    emissiveMap: tex,
    emissiveIntensity: SCREEN.rest,
  });

  // The tools' foot and post, and the joint the board sits on.
  group.add(at(cyl(0.2, 0.23, 0.045, M.graphite, 36), 0, 0.0225, 0));
  group.add(at(cyl(0.03, 0.038, 0.72, M.white, 16), 0, 0.405, 0));
  group.add(at(sph(0.042, M.chrome, 16, 12), 0, 0.775, 0));

  // The board, leaning back a little: its case on its mount, its screen, and a green light at
  // its corner.
  const board = at(new Group(), 0, BOARD_Y, 0);
  board.rotation.x = LEAN;
  group.add(board);
  board.add(rbox(0.56, 0.38, 0.05, 0.02, M.graphite));
  board.add(at(rbox(0.1, 0.06, 0.07, 0.02, M.graphite), 0, -0.2, -0.01));
  const face = new Mesh(new PlaneGeometry(GLASS.w, GLASS.h), screen);
  face.userData.noShadow = true;
  board.add(at(face, 0, 0, 0.0256));
  const light = cyl(0.01, 0.01, 0.006, led(C.green, 3), 12);
  light.rotation.x = Math.PI / 2;
  light.userData.noShadow = true;
  board.add(at(light, 0.262, -0.172, 0.026));

  // Whether the line is lit to its end; the clock's time at the last frame, for the point and
  // the strip; and how alive the board is, 0 to 1.
  let answered = false;
  let now = 0;
  const show = () => {
    screen.emissiveIntensity = SCREEN.rest + (SCREEN.live - SCREEN.rest) * lit.k;
    const running = lit.k > 0 && !kit.calm();
    draw(g, tex, {
      bright: answered,
      point: running ? (now % RUN_MS) / RUN_MS : null,
      strip: running ? (now / 1000) * STRIP_PX_S : 0,
      live: lit.k,
    });
  };
  const lit = ramp(kit, show);
  show();

  return {
    group,
    top: new Vector3(0, 1.24, 0),
    board,
    screen,
    live: () => lit.k,
    answered: () => answered,
    // A new ask begins with the line as the board has it at rest: the last answer's light is
    // not this one's.
    use() {
      answered = false;
      lit.to(1, LIGHT_MS, EASE.outC);
      show();
    },
    // The answer bursts from a board that is alive or coming alive, and lights its line to the
    // end, be it in the same tick as the call, or as the call's end has the board come to rest:
    // once it is at rest the call is long over, and an answer that comes then shows nothing.
    result(r: ToolResult) {
      if (r.kind !== 'search') return;
      if (lit.up) {
        answered = true;
        const [x, y] = TICKER_LINE[TICKER_LINE.length - 1];
        const up = 0.5 - (y * CHART_H) / FACE.h;
        kit.sparkle(board, new Vector3((x - 0.5) * GLASS.w, up * GLASS.h, 0.03), 10);
      }
      lit.to(0, DARK_MS, EASE.io);
      show();
    },
    idle() {
      lit.to(0, DARK_MS, EASE.io);
    },
    clear() {
      answered = false;
      lit.reset();
    },
    update(time) {
      now = time;
      const moving = lit.k > 0 && !kit.calm();
      if (moving) show();
      return moving;
    },
  };
}

// What the screen shows: whether the line is lit bright to its end; where the bright point is
// along it, 0 to 1, or nowhere; how far the strip has run, in px; and how alive the board is.
type Shown = { bright: boolean; point: number | null; strip: number; live: number };

// The screen: its dark ground, the faint lines of its grid, the rising line over its own soft
// shade, the bright point on it while the agent asks, and the strip of ticks under it. No
// letter and no number: the board says nothing a price would.
function draw(g: CanvasRenderingContext2D, tex: CanvasTexture, shown: Shown): void {
  const { w, h } = FACE;
  const chart = CHART_H;
  g.fillStyle = C.n0d;
  g.fillRect(0, 0, w, h);
  g.strokeStyle = C.n24;
  g.lineWidth = 2;
  for (let row = 1; row <= 3; row++) {
    g.beginPath();
    g.moveTo(12, (chart * row) / 4);
    g.lineTo(w - 12, (chart * row) / 4);
    g.stroke();
  }
  const points = TICKER_LINE.map(([x, y]): [number, number] => [x * w, y * chart]);
  const trace = () => {
    g.beginPath();
    points.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
  };
  // The shade under the line, down to the strip.
  trace();
  g.lineTo(points[points.length - 1][0], chart);
  g.lineTo(points[0][0], chart);
  g.closePath();
  g.globalAlpha = shown.bright ? 0.22 : 0.1 + 0.08 * shown.live;
  g.fillStyle = C.green;
  g.fill();
  g.globalAlpha = 1;
  // The line itself: dim at rest, bright once an answer has lit it.
  trace();
  g.strokeStyle = shown.bright ? C.green : C.g600;
  g.lineWidth = shown.bright ? 9 : 7;
  g.lineJoin = 'round';
  g.lineCap = 'round';
  g.stroke();
  const dot = (x: number, y: number, r: number) => {
    g.fillStyle = C.g100;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  };
  if (shown.bright) dot(points[points.length - 1][0], points[points.length - 1][1], 11);
  if (shown.point !== null) dot(...along(points, shown.point), 10);
  // The strip of ticks, which runs to the left while the agent asks.
  g.fillStyle = C.n1a;
  g.fillRect(0, chart + 8, w, h - chart - 8);
  const period = TICKS.reduce((sum, tick) => sum + tick + GAP, 0);
  let x = -(shown.strip % period);
  for (let i = 0; x < w; i++) {
    const tick = TICKS[i % TICKS.length];
    g.fillStyle = i % 3 === 0 ? C.green : C.n66;
    g.fillRect(x, chart + 18, tick, 10);
    x += tick + GAP;
  }
  tex.needsUpdate = true;
}

// The point that is `k` of the way along a line of points, by its length.
function along(points: [number, number][], k: number): [number, number] {
  const legs = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]));
  let left = k * legs.reduce((sum, leg) => sum + leg, 0);
  for (let i = 0; i < legs.length; i++) {
    if (left <= legs[i]) {
      const e = legs[i] === 0 ? 0 : left / legs[i];
      return [
        points[i][0] + (points[i + 1][0] - points[i][0]) * e,
        points[i][1] + (points[i + 1][1] - points[i][1]) * e,
      ];
    }
    left -= legs[i];
  }
  return points[points.length - 1];
}
