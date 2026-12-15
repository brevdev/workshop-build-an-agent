// The mockup's small makers, for meshes, rounded shapes and canvas textures (mockup 286–349), and
// the scene's housekeeping: soft shadows (mockup 1249–1258) and letting go of what a world made.
// The mockup's tweens and curves are in engine/tween.ts.
import {
  CanvasTexture,
  type ColorRepresentation,
  CylinderGeometry,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  type MeshPhysicalMaterialParameters,
  MeshStandardMaterial,
  type MeshStandardMaterialParameters,
  type Object3D,
  Path,
  PlaneGeometry,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  type Texture,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { C } from './palette';

export const phys = (o: MeshPhysicalMaterialParameters) => new MeshPhysicalMaterial(o);
export const std = (o: MeshStandardMaterialParameters) => new MeshStandardMaterial(o);

// A small light: dark, until its emissive glows.
export const led = (color: ColorRepresentation, intensity: number) =>
  std({ color: C.n11, emissive: color, emissiveIntensity: intensity, roughness: 0.35 });

type Mat = Material | Material[];

// A box with rounded edges, its radius kept within the box.
export function rgeo(w: number, h: number, d: number, r: number, seg = 4): RoundedBoxGeometry {
  const radius = Math.max(0.001, Math.min(r, Math.min(w, h, d) / 2 - 0.0008));
  return new RoundedBoxGeometry(w, h, d, seg, radius);
}

export function rbox(w: number, h: number, d: number, r: number, mat: Mat, seg = 4): Mesh {
  return new Mesh(rgeo(w, h, d, r, seg), mat);
}

export function cyl(rt: number, rb: number, h: number, mat: Mat, seg = 32): Mesh {
  return new Mesh(new CylinderGeometry(rt, rb, h, seg), mat);
}

export function sph(r: number, mat: Mat, ws = 32, hs = 20): Mesh {
  return new Mesh(new SphereGeometry(r, ws, hs), mat);
}

export function at<T extends Object3D>(o: T, x: number, y: number, z: number): T {
  o.position.set(x, y, z);
  return o;
}

// A rounded rectangle w by h, corners r, centred on (cx, cy): a Shape, or a Path for a hole when
// Path is given as Ctor.
export function rrShape(w: number, h: number, r: number, cx?: number, cy?: number): Shape;
export function rrShape<T extends Path>(
  w: number,
  h: number,
  r: number,
  cx: number,
  cy: number,
  Ctor: new () => T,
): T;
export function rrShape(
  w: number,
  h: number,
  r: number,
  cx = 0,
  cy = 0,
  Ctor: new () => Path = Shape,
): Path {
  const s = new Ctor();
  const x = cx - w / 2;
  const y = cy - h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

// The points round a rounded rectangle w by h, corners r, about `step` apart: for a tube that runs
// round a frame.
export function rrLoop(w: number, h: number, r: number, step = 0.05): [number, number][] {
  const pts: [number, number][] = [];
  const hw = w / 2 - r;
  const hh = h / 2 - r;
  const cs: [number, number, number][] = [
    [hw, hh, 0],
    [-hw, hh, Math.PI / 2],
    [-hw, -hh, Math.PI],
    [hw, -hh, Math.PI * 1.5],
  ];
  const arcN = Math.max(8, Math.ceil((r * Math.PI) / 2 / step));
  for (let c = 0; c < 4; c++) {
    const [cx, cy, a0] = cs[c];
    for (let i = 0; i <= arcN; i++) {
      const a = a0 + ((i / arcN) * Math.PI) / 2;
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
    const [nx, ny, na] = cs[(c + 1) % 4];
    const ex = cx + Math.cos(a0 + Math.PI / 2) * r;
    const ey = cy + Math.sin(a0 + Math.PI / 2) * r;
    const sx = nx + Math.cos(na) * r;
    const sy = ny + Math.sin(na) * r;
    const n = Math.floor(Math.hypot(sx - ex, sy - ey) / step);
    for (let i = 1; i < n; i++) pts.push([ex + ((sx - ex) * i) / n, ey + ((sy - ey) * i) / n]);
  }
  return pts;
}

// A canvas w by h to draw a texture on, and its 2D context.
export function cv(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (g === null) throw new Error('This browser has no 2D canvas.');
  return [c, g];
}

let maxAnisotropy = 1;

// The renderer's sharpest filtering for textures seen at an angle, which every canvas texture made
// after it takes.
export function setMaxAnisotropy(n: number): void {
  maxAnisotropy = n;
}

export function ctex(c: HTMLCanvasElement, srgb = true): CanvasTexture {
  const t = new CanvasTexture(c);
  if (srgb) t.colorSpace = SRGBColorSpace;
  t.anisotropy = maxAnisotropy;
  return t;
}

export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
// An angle brought within -π to π.
export const wrapA = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

// A round soft spot, white at its middle, fading out: for glows and sparks. Made on first use, and
// shared.
let soft: CanvasTexture | null = null;
export function softTex(): CanvasTexture {
  if (soft === null) {
    const [c, g] = cv(64, 64);
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)');
    gr.addColorStop(0.4, 'rgba(255,255,255,.55)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 64, 64);
    soft = ctex(c);
  }
  return soft;
}

// The same, dark: a soft shadow under a thing that stands on the mat.
let blobT: CanvasTexture | null = null;
export function blobTex(): CanvasTexture {
  if (blobT === null) {
    const [c, g] = cv(128, 128);
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(0,0,0,.85)');
    gr.addColorStop(0.45, 'rgba(0,0,0,.45)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    blobT = ctex(c);
  }
  return blobT;
}

// A soft shadow w by d, lying flat, at opacity op (kept as userData.baseOp, for fading it in).
export function blob(w: number, d: number, op = 0.55): Mesh {
  const m = new Mesh(
    new PlaneGeometry(w, d),
    new MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false, opacity: op }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.004;
  m.userData.noShadow = true;
  m.userData.baseOp = op;
  m.renderOrder = 1;
  return m;
}

// Every mesh under root casts and receives soft shadows, unless marked userData.noShadow; only
// those big enough to show cast one (mockup 1249–1258).
export function shadowsFor(root: Object3D): void {
  root.updateMatrixWorld(true);
  const scale = new Vector3();
  root.traverse((o) => {
    const mesh = o as Mesh;
    if (!mesh.isMesh || mesh.userData.noShadow) return;
    if (mesh.geometry.boundingSphere === null) mesh.geometry.computeBoundingSphere();
    mesh.getWorldScale(scale);
    const radius = mesh.geometry.boundingSphere?.radius ?? 0;
    mesh.castShadow = radius * Math.max(scale.x, scale.y, scale.z) > 0.13;
    mesh.receiveShadow = true;
  });
}

// Lets go of the GPU's copies of everything under root: geometries, materials and their
// textures. A shared material or texture can still be used after; it is sent to the GPU again.
export function disposeTree(root: Object3D): void {
  root.traverse((o) => {
    const { geometry, material } = o as Partial<Mesh>;
    geometry?.dispose();
    if (material === undefined) return;
    for (const m of Array.isArray(material) ? material : [material]) {
      for (const value of Object.values(m)) {
        if ((value as Texture | null)?.isTexture) (value as Texture).dispose();
      }
      m.dispose();
    }
  });
}

// `text`, or as much of it as fits `width` px in the font that is set, cut at a word, with "…"
// (the live page's lvFitText): the desk's screen, the to-do page and the calendar's page write by it.
export function fitted(g: CanvasRenderingContext2D, text: string, width: number): string {
  if (g.measureText(text).width <= width) return text;
  let cut = text;
  while (cut.length > 1 && g.measureText(`${cut}…`).width > width) {
    const space = cut.lastIndexOf(' ');
    cut = cut.slice(0, space > 0 ? space : cut.length - 1);
  }
  return `${cut.replace(/[\s,;:]+$/, '')}…`;
}
