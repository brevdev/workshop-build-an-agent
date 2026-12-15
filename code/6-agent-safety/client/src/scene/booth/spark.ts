// The DGX Spark the booth runs on, where a model on this machine runs: outside, on the door's
// side (mockup 13, 1635–1760). To scale, 150 x 150 x 50.5 mm: champagne-gold anodized aluminium,
// metal foam front and back, two handle plates on the front with the NVIDIA logo on the left one,
// and the ports on the back, which faces the room. Its gold is the scene's one colour outside the
// NVIDIA palette, kept because it is the real finish. The foam glows green from inside while a
// model on it thinks.
import {
  BoxGeometry,
  type CanvasTexture,
  Color,
  ExtrudeGeometry,
  Group,
  type Material,
  Mesh,
  type MeshStandardMaterial,
  Path,
  PlaneGeometry,
  ShapeGeometry,
  Vector3,
} from 'three';
import { at, blob, clamp, ctex, cv, phys, rbox, rrShape, std } from '../helpers';
import { M } from '../materials';
import { C } from '../palette';
import { SPARK_AT } from './layout';
import { glowSprite } from './outside';

const GOLD = '#bba982';
const GOLD_DIM = '#85764f';

// The box: w wide and as deep, h tall, with walls `wall` thick, on feet that lift it `lift`.
const W = 1.02;
const H = (W * 50.5) / 150;
const WALL = 0.017;
const LIFT = 0.012;
// The foam's face, inside the walls.
const FW = W - WALL * 2;
const FH = H - WALL * 2;

// Where the Spark's name stands, over it, and the middle of its glow: in its own frame.
export const SPARK_TOP = new Vector3(0, 0.85, 0);
export const SPARK_FOCUS = new Vector3(0, 0.7, 0);
const GLOW_AT = SPARK_FOCUS;
// How brightly the foam's pores and the haze round the box glow at the glow's full.
const FOAM = 5.5;
const HAZE = 0.6;

export type Spark = {
  // Where it stands; in it the box itself, which drops in as it comes, and its soft shadow.
  group: Group;
  body: Group;
  shadow: Mesh;
  // Its own materials, which the transparent list moves as they are (outside.ts).
  own: Material[];
  // How brightly its foam glows, 0 to 1: a model on it thinks.
  glow(k: number): void;
};

export function buildSpark(): Spark {
  const group = at(new Group(), SPARK_AT.x, SPARK_AT.y, SPARK_AT.z);
  // Turned to face the camera, so that the foam and the logo read; its back faces the room.
  group.rotation.y = SPARK_AT.yaw;
  const body = new Group();
  body.name = 'spark-body';
  const cy = LIFT + H / 2;
  const gold = phys({ color: GOLD, metalness: 0.8, roughness: 0.5 });
  const goldDim = phys({ color: GOLD_DIM, metalness: 0.75, roughness: 0.6 });

  // The anodized sleeve, open at the front and the back, where the foam sits a little inside it.
  const outer = rrShape(W, H, 0.016);
  outer.holes.push(rrShape(FW, FH, 0.004, 0, 0, Path));
  const sleeve = new ExtrudeGeometry(outer, {
    depth: W - 0.008,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 2,
    curveSegments: 6,
  });
  sleeve.translate(0, 0, -(W - 0.008) / 2);
  body.add(at(new Mesh(sleeve, gold), 0, cy, 0));
  body.add(at(new Mesh(new BoxGeometry(FW - 0.004, FH - 0.004, W - 0.04), M.black), 0, cy, 0));
  body.add(at(rbox(W * 0.92, LIFT, W * 0.92, 0.004, M.rubber), 0, LIFT / 2, 0));

  // The foam, front and back, each its own pattern.
  const foams: MeshStandardMaterial[] = [];
  const foam = (seed: number) => {
    const t = foamTextures(1024, Math.round((1024 * FH) / FW), seed);
    const m = std({
      map: t.map,
      bumpMap: t.bump,
      bumpScale: 1.2,
      roughness: 0.6,
      metalness: 0.5,
      emissive: C.green,
      emissiveMap: t.pores,
      emissiveIntensity: 0,
    });
    foams.push(m);
    return m;
  };
  body.add(at(new Mesh(new PlaneGeometry(FW, FH), foam(7)), 0, cy, W / 2 - 0.007));
  const back = new Mesh(new PlaneGeometry(FW, FH), foam(23));
  back.rotation.y = Math.PI;
  body.add(at(back, 0, cy, -W / 2 + 0.007));

  // The two handle plates, each a rounded plate with a pill-shaped grip recess near its outer
  // edge; the left one wears the logo.
  const PW = W * 0.17;
  const PH = FH * 0.84;
  const pillW = PW * 0.36;
  const pillH = PH * 0.84;
  const inset = W * 0.043;
  for (const side of [-1, 1]) {
    const px = side * (W / 2 - inset - PW / 2);
    const pillX = side * (PW / 2 - PW * 0.1 - pillW / 2);
    const shape = rrShape(PW, PH, PW * 0.13);
    shape.holes.push(rrShape(pillW, pillH, pillW / 2 - 0.0006, pillX, 0, Path));
    const plate = new ExtrudeGeometry(shape, {
      depth: 0.01,
      bevelEnabled: true,
      bevelThickness: 0.003,
      bevelSize: 0.003,
      bevelSegments: 2,
      curveSegments: 12,
    });
    body.add(at(new Mesh(plate, gold), px, cy, W / 2 - 0.011));
    // The recess's floor, in front of the foam, so that it reads as a scooped grip.
    const recess = new Mesh(
      new ShapeGeometry(rrShape(pillW, pillH, pillW / 2 - 0.0006), 12),
      goldDim,
    );
    body.add(at(recess, px + pillX, cy, W / 2 - 0.004));
    if (side < 0) {
      const lw = PW * 0.44;
      const logo = new Mesh(
        new PlaneGeometry(lw, lw * 3),
        std({ map: logoTexture(), transparent: true, roughness: 0.4, metalness: 0.3 }),
      );
      logo.userData.noShadow = true;
      body.add(at(logo, px - pillX * 0.95, cy - PH * 0.02, W / 2 + 0.0026));
    }
  }

  // The back's port strip, with its QSFP cage at its right end, seen from behind.
  const BW = FW * 0.9;
  const BH = FH * 0.34;
  const by = LIFT + WALL + BH / 2 + FH * 0.06;
  body.add(at(rbox(BW, BH, 0.012, 0.006, gold), 0, by, -W / 2 + 0.003));
  const ports = new Mesh(
    new PlaneGeometry(BW * 0.96, BH * 0.9),
    std({ map: portsTexture(), transparent: true, roughness: 0.6 }),
  );
  ports.rotation.y = Math.PI;
  ports.userData.noShadow = true;
  body.add(at(ports, 0, by, -W / 2 - 0.0035));
  const qx = (0.5 - 406 / 512) * BW * 0.96;
  body.add(at(rbox(0.07, 0.05, 0.06, 0.012, M.chrome), qx, by, -W / 2 - 0.03));

  const shadow = blob(1.6, 1.5, 0.6);
  const haze = glowSprite(new Color(C.green).multiplyScalar(1.5), 2.2);
  haze.position.copy(GLOW_AT);
  group.add(body, shadow, haze);

  return {
    group,
    body,
    shadow,
    own: [gold, goldDim, ...foams],
    glow(k) {
      for (const m of foams) m.emissiveIntensity = FOAM * k;
      haze.material.opacity = HAZE * k;
      haze.visible = k > 0.01;
    },
  };
}

// Open-cell metal foam: thin gold struts, lit from above, round dark pores. The glow's mask is
// drawn alongside it, each pore's middle lit and its strut dark, and the bump map is the foam's
// own brightness.
function foamTextures(
  w: number,
  h: number,
  seed: number,
): { map: CanvasTexture; bump: CanvasTexture; pores: CanvasTexture } {
  let s = seed;
  const random = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const [c, g] = cv(w, h);
  const [pc, pg] = cv(w, h);
  g.fillStyle = '#14110d';
  g.fillRect(0, 0, w, h);
  pg.fillStyle = '#000000';
  pg.fillRect(0, 0, w, h);
  const n = Math.round((w * h) / 40);
  for (let i = 0; i < n; i++) {
    const x = random() * w;
    const y = random() * h;
    const r = 2.8 + random() * 4.6;
    const sx = 0.78 + random() * 0.44;
    const lw = 0.8 + random() * 0.8;
    g.save();
    g.translate(x, y);
    g.scale(sx, 1);
    g.fillStyle = '#0c0a08';
    g.beginPath();
    g.arc(0, 0, r, 0, 7);
    g.fill();
    g.lineWidth = lw;
    g.strokeStyle = 'rgba(214,198,156,0.95)';
    g.beginPath();
    g.arc(0, 0, r, Math.PI * 1.02, Math.PI * 1.98);
    g.stroke();
    g.strokeStyle = 'rgba(112,98,70,0.95)';
    g.beginPath();
    g.arc(0, 0, r, -0.02 * Math.PI, 1.02 * Math.PI);
    g.stroke();
    g.restore();
    pg.save();
    pg.translate(x, y);
    pg.scale(sx, 1);
    pg.fillStyle = '#ffffff';
    pg.beginPath();
    pg.arc(0, 0, r * 0.62, 0, 7);
    pg.fill();
    pg.lineWidth = lw + 1.4;
    pg.strokeStyle = '#000000';
    pg.beginPath();
    pg.arc(0, 0, r, 0, 7);
    pg.stroke();
    pg.restore();
  }
  const [bc, bg] = cv(w, h);
  const src = g.getImageData(0, 0, w, h);
  const bump = bg.createImageData(w, h);
  for (let i = 0; i < src.data.length; i += 4) {
    const light = (src.data[i] * 0.3 + src.data[i + 1] * 0.59 + src.data[i + 2] * 0.11) / 255;
    const v = Math.round(clamp(light * 1.6, 0, 1) * 255);
    bump.data[i] = v;
    bump.data[i + 1] = v;
    bump.data[i + 2] = v;
    bump.data[i + 3] = 255;
  }
  bg.putImageData(bump, 0, 0);
  return { map: ctex(c), bump: ctex(bc, false), pores: ctex(pc, false) };
}

// The left handle plate's mark: the green eye, and NVIDIA reading downwards, as on the real one.
function logoTexture(): CanvasTexture {
  const [c, g] = cv(128, 384);
  g.clearRect(0, 0, 128, 384);
  g.fillStyle = C.green;
  g.beginPath();
  g.roundRect(30, 18, 68, 52, 5);
  g.fill();
  g.strokeStyle = GOLD;
  g.lineWidth = 6;
  g.beginPath();
  g.ellipse(66, 44, 24, 13, 0, Math.PI * 0.92, Math.PI * 2.18);
  g.stroke();
  g.fillStyle = GOLD;
  g.beginPath();
  g.arc(68, 44, 6, 0, 7);
  g.fill();
  g.save();
  g.translate(64, 92);
  g.rotate(Math.PI / 2);
  g.fillStyle = '#5f5848';
  g.font = '800 58px "NVIDIA Sans", "Helvetica Neue", Helvetica, Arial, sans-serif';
  g.textBaseline = 'middle';
  g.fillText('NVIDIA', 0, 2);
  g.restore();
  return ctex(c);
}

// The back's port strip, left to right as one faces the back: power, four USB-C, HDMI, RJ-45, and
// the QSFP cage.
function portsTexture(): CanvasTexture {
  const [c, g] = cv(512, 96);
  g.clearRect(0, 0, 512, 96);
  const hole = '#0d0d0d';
  g.fillStyle = '#5f5848';
  g.beginPath();
  g.roundRect(16, 34, 12, 30, 6);
  g.fill();
  g.fillStyle = hole;
  for (let i = 0; i < 4; i++) {
    g.beginPath();
    g.roundRect(46 + i * 26, 28, 12, 40, 6);
    g.fill();
  }
  g.beginPath();
  g.moveTo(166, 34);
  g.lineTo(226, 34);
  g.lineTo(226, 54);
  g.lineTo(218, 62);
  g.lineTo(174, 62);
  g.lineTo(166, 54);
  g.closePath();
  g.fill();
  g.beginPath();
  g.roundRect(246, 24, 46, 46, 4);
  g.fill();
  g.fillStyle = '#242424';
  g.fillRect(256, 60, 26, 10);
  g.fillStyle = hole;
  g.beginPath();
  g.roundRect(316, 22, 180, 52, 4);
  g.fill();
  g.fillStyle = '#363636';
  g.fillRect(404, 22, 4, 52);
  return ctex(c);
}
