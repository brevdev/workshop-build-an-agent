// An easel with a canvas, the Easel tool (mockup 13, 1210–1278, and the live page's real picture,
// 1511–1523). It asks a model for a picture. Its canvas is clean while the agent's call runs; the
// picture that comes back is painted onto it row by row, behind a green brush. The canvas holds
// only what a model drew: the picture as the backend serves it, copied clean (pictures.ts).
import {
  type BufferGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  PlaneGeometry,
  Quaternion,
  SphereGeometry,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { ToolResult } from '../../commands';
import { EASE } from '../../engine/tween';
import { at, ctex, cv, cyl, rbox, sph, std } from '../../helpers';
import { M } from '../../materials';
import { C } from '../../palette';
import { loadPicture } from '../pictures';
import type { ToolKit, ToolObject } from '.';

// The canvas's face, in px, the rows the brush paints it in, and how long the painting takes.
const FACE = { w: 512, h: 416 };
const ROWS = 8;
const PAINT_MS = 1800;

export type Easel = ToolObject & {
  // The canvas on its tray.
  canvas: Group;
  // How much of the picture is painted, 0 to 1: 0 is the clean canvas.
  painted(): number;
};

export function buildEasel(kit: ToolKit): Easel {
  const group = new Group();
  // What the face shows, and the picture it is painted from.
  const [faceC, g] = cv(FACE.w, FACE.h);
  const [art, artG] = cv(FACE.w, FACE.h);
  const tex = ctex(faceC);

  // Three legs that meet at the top, each on a round foot.
  const apex = new Vector3(0, 1.26, -0.04);
  const legs: BufferGeometry[] = [];
  for (const [fx, fz] of [
    [-0.31, 0.15],
    [0.31, 0.15],
    [0, -0.34],
  ]) {
    const foot = new Vector3(fx, 0.02, fz);
    const along = apex.clone().sub(foot);
    const leg = new CylinderGeometry(0.021, 0.026, along.length(), 12);
    leg.applyQuaternion(
      new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), along.clone().normalize()),
    );
    const mid = foot.clone().add(apex).multiplyScalar(0.5);
    leg.translate(mid.x, mid.y, mid.z);
    const shoe = new SphereGeometry(0.032, 12, 8);
    shoe.translate(foot.x, 0.03, foot.z);
    legs.push(leg, shoe);
  }
  group.add(new Mesh(mergeGeometries(legs), M.white));
  group.add(at(sph(0.045, M.green, 18, 12), 0, 1.29, -0.04));
  // The tray, and the canvas leaning back on it: its board, its face and the clip that holds it.
  group.add(at(rbox(0.7, 0.05, 0.13, 0.022, M.green), 0, 0.47, 0.115));
  const canvas = at(new Group(), 0, 0.495, 0.14);
  canvas.rotation.x = -0.15;
  group.add(canvas);
  canvas.add(at(rbox(0.66, 0.54, 0.035, 0.02, M.white), 0, 0.27, -0.005));
  const face = new Mesh(new PlaneGeometry(0.6, 0.487), std({ map: tex, roughness: 0.85 }));
  face.userData.noShadow = true;
  canvas.add(at(face, 0, 0.27, 0.0135));
  canvas.add(at(rbox(0.13, 0.06, 0.08, 0.022, M.graphite), 0, 0.555, -0.012));
  // A little palette leaning on the front leg.
  const palette = at(new Group(), 0.36, 0.05, 0.24);
  palette.rotation.set(-1.25, 0.5, 0);
  group.add(palette);
  palette.add(rbox(0.16, 0.11, 0.014, 0.04, M.white));
  for (const [x, y, m] of [
    [-0.04, 0.02, M.green],
    [0.02, 0.03, M.graphite],
    [0.04, -0.02, M.green6],
  ] as const) {
    const dab = cyl(0.018, 0.018, 0.012, m, 12);
    dab.rotation.x = Math.PI / 2;
    palette.add(at(dab, x, y, 0.01));
  }

  // How much of the picture the face shows, to a 400th, or -1 before anything is drawn; and how
  // many pictures were asked for, so that one that comes back late, after the canvas was cleaned
  // for the next, is let be.
  let shown = -1;
  let asked = 0;

  // The face with k of the picture painted, 0 to 1: the rows above the brush whole, the brush's
  // row as far as it has come, back and forth, and the brush, a green dot. At 0, the clean
  // canvas, with a faint frame.
  function draw(k: number): void {
    const q = Math.round(k * 400) / 400;
    if (q === shown) return;
    shown = q;
    g.fillStyle = C.white;
    g.fillRect(0, 0, FACE.w, FACE.h);
    if (q > 0) {
      const rowH = FACE.h / ROWS;
      const row = Math.min(ROWS - 1, Math.floor(q * ROWS));
      const u = q * ROWS - row;
      const leftward = row % 2 === 1;
      g.save();
      g.beginPath();
      g.rect(0, 0, FACE.w, row * rowH);
      g.rect(leftward ? FACE.w * (1 - u) : 0, row * rowH, FACE.w * u, rowH + 1);
      g.clip();
      g.drawImage(art, 0, 0);
      g.restore();
      if (q < 1) {
        g.fillStyle = C.green;
        g.beginPath();
        g.arc(leftward ? FACE.w * (1 - u) : FACE.w * u, row * rowH + rowH / 2, 13, 0, 7);
        g.fill();
      }
    } else {
      g.strokeStyle = C.ne6;
      g.lineWidth = 3;
      g.strokeRect(14, 14, 484, 388);
    }
    tex.needsUpdate = true;
  }

  const blank = () => {
    artG.fillStyle = C.white;
    artG.fillRect(0, 0, FACE.w, FACE.h);
  };

  // A clean canvas, at once.
  function clean(): void {
    kit.tweens.cancel(face);
    draw(0);
  }

  // The picture, as large as fits the face and in its middle, painted on: at once with calm
  // motion.
  function paint(copy: HTMLCanvasElement): void {
    blank();
    const scale = Math.min(FACE.w / copy.width, FACE.h / copy.height);
    const [w, h] = [copy.width * scale, copy.height * scale];
    artG.drawImage(copy, (FACE.w - w) / 2, (FACE.h - h) / 2, w, h);
    kit.tweens.cancel(face);
    // The face is drawn anew, whatever it showed: the picture is another.
    shown = -1;
    if (kit.calm()) {
      draw(1);
      return;
    }
    kit.sparkle(canvas, new Vector3(0, 0.27, 0.05), 12);
    draw(0);
    kit.tweens.to({}, {}, PAINT_MS, {
      owner: face,
      ease: EASE.io,
      onUpdate: (e) => draw(e),
    });
  }

  blank();
  draw(0);

  return {
    group,
    top: new Vector3(0, 1.5, 0),
    canvas,
    painted: () => Math.max(0, shown),
    use() {
      asked += 1;
      clean();
    },
    result(r: ToolResult) {
      if (r.kind !== 'picture' || r.where !== 'easel') return;
      const mine = ++asked;
      void loadPicture(r.url).then((copy) => {
        // No picture came back, or one that cannot be shown: the canvas stays as it is.
        if (mine !== asked || copy === null) return;
        paint(copy);
        kit.wake();
      });
    },
    idle() {},
    clear() {
      asked += 1;
      blank();
      clean();
    },
  };
}
