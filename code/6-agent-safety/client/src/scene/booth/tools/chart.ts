// A whiteboard on wheels with three bars drawn on it: the Chart tool, which draws a bar or a
// line chart of the numbers it is given. It draws inside, with its own code: it calls no service
// and no model, so no request leaves from it. At rest its board shows three green bars, each
// taller than the last: the board's own picture, which is no chart of anything. For a call the
// board is wiped clean; the chart that comes back, the one the tool drew and saved, is drawn
// onto it from left to right, behind a green marker; and a call that draws nothing leaves the
// three bars again. The board holds only what the tool drew: the picture as the backend serves
// it, copied clean (pictures.ts), as the Easel's canvas does.
import { type CanvasTexture, Group, Mesh, PlaneGeometry, Vector3 } from 'three';
import type { ToolResult } from '../../commands';
import { EASE } from '../../engine/tween';
import { at, ctex, cv, cyl, rbox, std } from '../../helpers';
import { M } from '../../materials';
import { C } from '../../palette';
import { loadPicture } from '../pictures';
import type { ToolKit, ToolObject } from '.';

// The board's face, in px, and how long a chart takes to be drawn onto it.
const FACE = { w: 500, h: 360 };
const DRAW_MS = 1500;
// The three bars of the board at rest: how tall each is, as a share of the room over the line
// they stand on, and what green it is drawn in. Each is taller than the one before.
export const CHART_BARS: [number, string][] = [
  [0.4, C.g400],
  [0.64, C.green],
  [0.9, C.g600],
];
// The board: how high its middle is, how wide and how tall; and the two feet it rolls on, each
// so far from the middle and so long, front to back.
const BOARD = { y: 0.98, w: 0.56, h: 0.42 };
const FEET = { x: 0.24, d: 0.3 };

export type Chart = ToolObject & {
  // The board on its two posts.
  board: Group;
  // What the board shows: its own three bars, nothing while a call runs, or the chart a call
  // drew; and how much of that chart is drawn on, 0 to 1.
  showing(): 'bars' | 'clean' | 'chart';
  drawn(): number;
};

export function buildChart(kit: ToolKit): Chart {
  const group = new Group();
  // What the face shows, and the chart it is drawn from.
  const [faceC, g] = cv(FACE.w, FACE.h);
  const [art, artG] = cv(FACE.w, FACE.h);
  const tex = ctex(faceC);

  // Two feet, each on two small wheels, and a post on each.
  for (const side of [-1, 1]) {
    const x = side * FEET.x;
    group.add(at(rbox(0.04, 0.03, FEET.d, 0.012, M.graphite), x, 0.075, 0));
    for (const end of [-1, 1]) {
      const wheel = cyl(0.03, 0.03, 0.024, M.rubber, 18);
      wheel.rotation.z = Math.PI / 2;
      group.add(at(wheel, x, 0.03, end * (FEET.d / 2 - 0.035)));
    }
    group.add(at(cyl(0.013, 0.013, 1.13, M.chrome, 12), x, 0.655, -0.012));
  }
  // The board, before the posts: its frame, its white sheet and its face; and under it a tray
  // with two markers, a green one and a dark one.
  const board = at(new Group(), 0, BOARD.y, 0.012);
  group.add(board);
  board.add(rbox(BOARD.w, BOARD.h, 0.022, 0.012, M.graphite));
  board.add(at(rbox(BOARD.w - 0.03, BOARD.h - 0.03, 0.02, 0.008, M.white), 0, 0, 0.006));
  const face = new Mesh(
    new PlaneGeometry(BOARD.w - 0.06, BOARD.h - 0.06),
    std({ map: tex, roughness: 0.7 }),
  );
  face.userData.noShadow = true;
  board.add(at(face, 0, 0, 0.0165));
  board.add(at(rbox(0.36, 0.016, 0.05, 0.006, M.graphite), 0, -BOARD.h / 2 - 0.004, 0.03));
  for (const [x, wears] of [
    [0.07, M.green],
    [-0.05, M.dark],
  ] as const) {
    const marker = cyl(0.009, 0.009, 0.085, wears, 12);
    marker.rotation.z = Math.PI / 2;
    marker.userData.noShadow = true;
    board.add(at(marker, x, -BOARD.h / 2 + 0.013, 0.036));
  }

  // What the face shows, and how much of a chart is drawn on it, to a 400th; how many charts
  // were asked for, so that one that comes back late, after the board was wiped for the next,
  // is let be; and whether one is on its way.
  let showing: 'bars' | 'clean' | 'chart' = 'bars';
  let shown = 0;
  let asked = 0;
  let coming = false;

  // The board's own three bars: the picture of the tool, which is no chart of anything.
  function bars(): void {
    kit.tweens.cancel(face);
    showing = 'bars';
    shown = 0;
    drawBars(g, tex);
  }

  // The board wiped clean, at once.
  function wipe(): void {
    kit.tweens.cancel(face);
    showing = 'clean';
    shown = 0;
    drawSheet(g);
    tex.needsUpdate = true;
  }

  // The face with k of the chart drawn on, 0 to 1: the chart from its left edge as far as the
  // marker has come, and the marker, a green line, until it has reached the right.
  function draw(k: number): void {
    const q = Math.round(k * 400) / 400;
    shown = q;
    drawSheet(g);
    const edge = FACE.w * q;
    if (q > 0) g.drawImage(art, 0, 0, edge, FACE.h, 0, 0, edge, FACE.h);
    if (q < 1) {
      g.fillStyle = C.green;
      g.fillRect(Math.max(0, edge - 4), 12, 8, FACE.h - 24);
    }
    tex.needsUpdate = true;
  }

  // The chart, as large as fits the face and in its middle, drawn on: at once with calm motion.
  function paint(copy: HTMLCanvasElement): void {
    artG.fillStyle = C.white;
    artG.fillRect(0, 0, FACE.w, FACE.h);
    const scale = Math.min(FACE.w / copy.width, FACE.h / copy.height);
    const [w, h] = [copy.width * scale, copy.height * scale];
    artG.drawImage(copy, (FACE.w - w) / 2, (FACE.h - h) / 2, w, h);
    kit.tweens.cancel(face);
    showing = 'chart';
    if (kit.calm()) {
      draw(1);
      return;
    }
    kit.sparkle(board, new Vector3(0, 0, 0.05), 12);
    draw(0);
    kit.tweens.to({}, {}, DRAW_MS, { owner: face, ease: EASE.io, onUpdate: (e) => draw(e) });
  }

  bars();

  return {
    group,
    top: new Vector3(0, 1.3, 0),
    board,
    showing: () => showing,
    drawn: () => shown,
    use() {
      asked += 1;
      coming = false;
      wipe();
    },
    result(r: ToolResult) {
      if (r.kind !== 'picture' || r.where !== 'chart') return;
      const mine = ++asked;
      coming = true;
      void loadPicture(r.url).then((copy) => {
        if (mine !== asked) return;
        coming = false;
        // No chart came back, or one that cannot be shown: the board has its own bars again.
        if (copy === null) {
          if (showing === 'clean') {
            bars();
            kit.wake();
          }
          return;
        }
        paint(copy);
        kit.wake();
      });
    },
    // A call that is over with no chart on its way drew nothing: the board has its bars again.
    idle() {
      if (showing === 'clean' && !coming) bars();
    },
    clear() {
      asked += 1;
      coming = false;
      bars();
    },
  };
}

// The board's sheet: white, with a faint frame.
function drawSheet(g: CanvasRenderingContext2D): void {
  g.fillStyle = C.white;
  g.fillRect(0, 0, FACE.w, FACE.h);
  g.strokeStyle = C.ne6;
  g.lineWidth = 3;
  g.strokeRect(10, 10, FACE.w - 20, FACE.h - 20);
}

// The three bars on the sheet, as a marker draws them: on a grey line, each taller than the one
// before, with no word and no number by them.
function drawBars(g: CanvasRenderingContext2D, tex: CanvasTexture): void {
  drawSheet(g);
  const [left, right, top, foot] = [70, FACE.w - 70, 50, FACE.h - 62];
  const [wide, room] = [(right - left) / (CHART_BARS.length * 2 - 1), foot - top];
  CHART_BARS.forEach(([tall, green], i) => {
    g.fillStyle = green;
    g.fillRect(left + i * 2 * wide, foot - tall * room, wide, tall * room);
  });
  g.strokeStyle = C.n66;
  g.lineWidth = 8;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(left - 26, foot + 4);
  g.lineTo(right + 26, foot + 4);
  g.stroke();
  tex.needsUpdate = true;
}
