// The desk with the tiny computer, its keyboard, notes.md, the lamp and the mug (mockup 13,
// 826–922). The computer's screen is a terminal: it types what the agent runs, keeps what came
// back under it, and shows the Code lab's picture (the live page's drawChart). Unlike the mockup's
// its cursor does not blink, so that a room at rest draws nothing.
import {
  type BufferGeometry,
  type CanvasTexture,
  CylinderGeometry,
  Group,
  Mesh,
  PlaneGeometry,
  type Quaternion,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EASE, type Tweens } from '../engine/tween';
import { at, ctex, cv, cyl, fitted, led, phys, rbox, rgeo, sph } from '../helpers';
import { M } from '../materials';
import { C } from '../palette';
import { decal, labelTex, MONO } from '../room/decals';
import { buildLamp, buildMug } from '../room/decor';
import { DESK } from './layout';

// The desk's top middle, where its name stands, just over the screen: in the desk's frame.
export const DESK_TOP = new Vector3(-0.05, 1.32, -0.1);

// How long a command takes to type (the live page's), and a picture to wipe in.
export const TYPE_MS = 800;
const CHART_MS = 1100;

export type DeskScreen = {
  // Types `cmd` at the prompt, as the agent runs it.
  run(cmd: string): void;
  // What came back, under the command: in white, or in red when `bad`.
  out(lines: string[], bad: boolean): void;
  // A picture the agent made, wiped in over the terminal, with its file's name in the bar. It
  // stays until the next command or result.
  chart(img: HTMLCanvasElement, name?: string): void;
  // The bar's "sandbox@name", or nothing before there is a sandbox.
  title(sandbox: string | null): void;
  // An empty terminal at its prompt, at once: a snapshot.
  clear(): void;
};

export type Desk = {
  group: Group;
  // notes.md: a green folder on the desk, at `home` in the desk's frame until it flies.
  folder: Group;
  home: { p: Vector3; q: Quaternion };
  screen: DeskScreen;
};

// `calm` is calm motion: a command is typed at once, and a picture is there at once.
export function buildDesk(tweens: Tweens, calm: () => boolean): Desk {
  const group = at(new Group(), DESK.x, DESK.y, DESK.z);
  group.add(at(rbox(1.6, 0.07, 0.7, 0.03, M.white, 4), 0, 0.64, 0));
  const legs: CylinderGeometry[] = [];
  for (const [x, z] of [
    [-0.72, -0.28],
    [0.72, -0.28],
    [-0.72, 0.28],
    [0.72, 0.28],
  ]) {
    const leg = new CylinderGeometry(0.026, 0.022, 0.61, 14);
    leg.translate(x, 0.305, z);
    legs.push(leg);
  }
  group.add(new Mesh(mergeGeometries(legs), M.graphite));

  // The computer: a stand, a deep white body and a black screen that glows with what it shows.
  const terminal = new Terminal(tweens, calm);
  const monitor = at(new Group(), -0.05, 0.675, -0.12);
  monitor.rotation.y = 0.1;
  group.add(monitor);
  monitor.add(at(rbox(0.3, 0.03, 0.2, 0.012, M.graphite), 0, 0.015, 0));
  monitor.add(at(cyl(0.028, 0.034, 0.24, M.graphite, 16), 0, 0.14, -0.03));
  monitor.add(at(rbox(0.5, 0.34, 0.12, 0.08, M.white, 5), 0, 0.42, -0.07));
  monitor.add(at(rbox(0.78, 0.52, 0.07, 0.07, M.white, 5), 0, 0.42, 0));
  const face = new Mesh(
    new PlaneGeometry(0.68, 0.425),
    phys({
      color: C.black,
      roughness: 0.16,
      clearcoat: 1,
      clearcoatRoughness: 0.04,
      emissive: C.white,
      emissiveMap: terminal.texture,
      emissiveIntensity: 1.55,
    }),
  );
  face.userData.noShadow = true;
  monitor.add(at(face, 0, 0.425, 0.0362));
  const dot = sph(0.012, led(C.green, 6), 10, 8);
  dot.userData.noShadow = true;
  monitor.add(at(dot, 0.31, 0.19, 0.035));

  // The keyboard: white keys, and one green.
  const keyboard = at(new Group(), -0.04, 0.675, 0.17);
  keyboard.rotation.y = 0.06;
  group.add(keyboard);
  keyboard.add(at(rbox(0.56, 0.035, 0.19, 0.016, M.soft), 0, 0.0175, 0));
  const keys: BufferGeometry[] = [];
  const green: BufferGeometry[] = [];
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 11; i++) {
      const key = rgeo(0.038, 0.016, 0.036, 0.007, 2);
      key.translate(-0.23 + i * 0.046, 0.042, -0.062 + row * 0.044);
      (row === 1 && i === 10 ? green : keys).push(key);
    }
  }
  const space = rgeo(0.22, 0.016, 0.034, 0.007, 2);
  space.translate(0, 0.042, 0.068);
  keys.push(space);
  keyboard.add(
    new Mesh(mergeGeometries(keys), M.white),
    new Mesh(mergeGeometries(green), M.green),
  );

  // notes.md: a green folder with its name on a white label.
  const folder = at(new Group(), -0.6, 0.675, 0.06);
  folder.rotation.y = 0.25;
  group.add(folder);
  folder.add(at(rbox(0.5, 0.032, 0.36, 0.012, M.green), 0, 0.016, 0));
  folder.add(at(rbox(0.16, 0.032, 0.06, 0.012, M.green), -0.15, 0.016, -0.19));
  const name = labelTex(256, 80, (g) => {
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.roundRect(0, 0, 256, 80, 12);
    g.fill();
    g.fillStyle = '#111111';
    g.font = `700 40px ${MONO}`;
    g.textAlign = 'center';
    g.fillText('notes.md', 128, 54);
  });
  const label = decal(0.32, 0.1, name);
  label.rotation.x = -Math.PI / 2;
  folder.add(at(label, 0.02, 0.0335, 0.04));
  const home = { p: folder.position.clone(), q: folder.quaternion.clone() };

  group.add(at(buildLamp(), 0.64, 0.675, -0.18));
  group.add(at(buildMug(), 0.5, 0.675, 0.2));
  return { group, folder, home, screen: terminal };
}

// A line broken into rows `n` characters wide, as a terminal breaks it: at the last space within
// the row when that space is past two fifths of it, else at the row's edge (the mockup's wrapMono).
export function wrapMono(text: string, n: number): string[] {
  const rows: string[] = [];
  let rest = text;
  while (rest.length > n) {
    let cut = rest.lastIndexOf(' ', n);
    if (cut < n * 0.4) cut = n;
    rows.push(rest.slice(0, cut));
    rest = rest.slice(cut).replace(/^ /, '');
  }
  rows.push(rest);
  return rows;
}

// The screen's colours: the agent's command in green, what came back in white, a refusal in red,
// and the bar's words in grey.
const SG = C.green;
const SW = C.ne6;
const SR = C.red;
const SD = C.n88;
const W = 512;
const H = 320;
// The terminal: its rows' width in characters, how many rows show, and how many lines it keeps.
const COLS = 32;
const ROWS = 7;
const KEPT = 14;
// The picture's place under the bar, and how wide its name may run in the bar.
const PICTURE = { x: 10, y: 45, w: 492, h: 270 };
const NAME_W = 392;

class Terminal implements DeskScreen {
  readonly texture: CanvasTexture;
  private readonly g: CanvasRenderingContext2D;
  private readonly tweens: Tweens;
  private readonly calm: () => boolean;
  private sandbox: string | null = null;
  // What came before the prompt, each line with its colour.
  private lines: [string, string][] = [];
  // The command at the prompt, and how much of it is typed, 0 to 1.
  private typing: { text: string; k: number } | null = null;
  // The picture over the terminal, and how much of it is wiped in.
  private picture: { img: HTMLCanvasElement; name: string; k: number } | null = null;
  private drawn = '';

  constructor(tweens: Tweens, calm: () => boolean) {
    this.tweens = tweens;
    this.calm = calm;
    const [c, g] = cv(W, H);
    this.g = g;
    this.texture = ctex(c);
    this.draw();
  }

  run(cmd: string): void {
    this.entered();
    const typing = { text: cmd, k: this.calm() ? 1 : 0 };
    this.typing = typing;
    if (typing.k < 1) {
      this.tweens.to(typing, { k: 1 }, TYPE_MS, { owner: this, onUpdate: () => this.draw() });
    }
    this.draw();
  }

  out(lines: string[], bad: boolean): void {
    this.entered();
    for (const line of lines) this.lines.push([line, bad ? SR : SW]);
    this.lines.splice(0, Math.max(0, this.lines.length - KEPT));
    this.draw();
  }

  chart(img: HTMLCanvasElement, name = ''): void {
    this.entered();
    const picture = { img, name, k: this.calm() ? 1 : 0 };
    this.picture = picture;
    if (picture.k < 1) {
      this.tweens.to(picture, { k: 1 }, CHART_MS, {
        owner: this,
        ease: EASE.outC,
        onUpdate: () => this.draw(),
      });
    }
    this.draw();
  }

  title(sandbox: string | null): void {
    this.sandbox = sandbox;
    this.draw();
  }

  clear(): void {
    this.tweens.cancel(this);
    this.lines = [];
    this.typing = null;
    this.picture = null;
    this.draw();
  }

  // What was at the prompt is entered, typed whole, and joins the lines over the prompt; a
  // picture goes, and the terminal shows again.
  private entered(): void {
    this.tweens.cancel(this);
    if (this.typing !== null) this.lines.push([`$ ${this.typing.text}`, SG]);
    this.typing = null;
    this.picture = null;
  }

  // Redraws only when what it shows has changed, as the texture goes to the GPU each time.
  private draw(): void {
    const { g, picture } = this;
    let rows: [string, string][] = [];
    if (picture === null) {
      for (const [text, colour] of this.lines) {
        for (const row of wrapMono(text, COLS)) rows.push([row, colour]);
      }
      const typed =
        this.typing === null
          ? ''
          : this.typing.text.slice(0, Math.ceil(this.typing.text.length * this.typing.k));
      for (const row of wrapMono(`$ ${typed}`, COLS)) rows.push([row, SG]);
      rows = rows.slice(-ROWS);
    }
    const key = JSON.stringify([
      this.sandbox,
      rows,
      picture === null ? null : [picture.name, Math.round(picture.k * 80)],
    ]);
    if (key === this.drawn) return;
    this.drawn = key;

    g.fillStyle = C.n0d;
    g.fillRect(0, 0, W, H);
    g.fillStyle = C.n1a;
    g.fillRect(0, 0, W, 40);
    [C.green, C.n44, C.n44].forEach((colour, i) => {
      g.fillStyle = colour;
      g.beginPath();
      g.arc(24 + i * 22, 20, 6.5, 0, 7);
      g.fill();
    });
    g.fillStyle = SD;
    g.font = `600 19px ${MONO}`;
    if (picture !== null) {
      g.fillText(fitted(g, picture.name, NAME_W), 100, 27);
      // The picture, as large as fits its place, in the middle of it, wiped in from its left.
      const { img, k } = picture;
      const scale = Math.min(PICTURE.w / img.width, PICTURE.h / img.height);
      const [w, h] = [img.width * scale, img.height * scale];
      const [x, y] = [PICTURE.x + (PICTURE.w - w) / 2, PICTURE.y + (PICTURE.h - h) / 2];
      g.save();
      g.beginPath();
      g.rect(x, y, w * k, h);
      g.clip();
      g.fillStyle = C.white;
      g.fillRect(x, y, w, h);
      g.drawImage(img, x, y, w, h);
      g.restore();
    } else {
      g.fillText(this.sandbox === null ? '' : `sandbox@${this.sandbox}`, 100, 27);
      g.font = `600 24px ${MONO}`;
      rows.forEach(([text, colour], i) => {
        g.fillStyle = colour;
        g.fillText(text, 20, 80 + i * 34);
      });
      // The cursor, after the prompt's last row.
      const last = rows[rows.length - 1][0];
      g.fillStyle = SG;
      g.fillRect(20 + g.measureText(last).width + 4, 80 + (rows.length - 1) * 34 - 21, 13, 25);
    }
    this.texture.needsUpdate = true;
  }
}
