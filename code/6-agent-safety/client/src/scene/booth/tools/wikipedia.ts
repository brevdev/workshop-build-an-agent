// A globe on its stand beside a short row of encyclopedia volumes, on a low round table: the
// Wikipedia tool, which the agent looks things up in. The globe is any desk globe, its land in
// green on a pale sea, held at a tilt in a chrome half ring: it is no encyclopedia's own mark.
// It turns, its land glowing green, while the agent searches or reads; as the answer comes it
// runs down and goes dark, in a burst of sparks, and one volume of the row stands pulled out
// with a green ribbon in it: the article that was found. It takes no key.
import {
  type CanvasTexture,
  Group,
  Mesh,
  type MeshPhysicalMaterial,
  type MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import type { ToolResult } from '../../commands';
import { EASE } from '../../engine/tween';
import { at, ctex, cv, cyl, phys, rbox, sph, std } from '../../helpers';
import { M } from '../../materials';
import { C } from '../../palette';
import type { ToolKit, ToolObject } from '.';
import { ramp } from './ramp';

// How long the globe takes to light and come up to speed, and to go dark and run down.
const LIGHT_MS = 500;
const DARK_MS = 900;
// The land's glow at its full, and how fast the globe turns then, in radians a second.
const GLOW = 5;
const SPIN = 5;
// The table's top: how high it is, and how far it reaches from its middle.
const TABLE = { y: 0.42, r: 0.285, h: 0.04 };
// The globe: how far from the table's middle it stands, toward the left; its ball's radius; how
// high its middle is; and how far its axis is tipped, a turn about z.
const GLOBE = { x: -0.12, z: 0.02, r: 0.15, y: 0.67, tilt: 0.41 };
// The row of volumes, to the right of the globe: each w thick, h tall and d deep, standing on
// the table from `from` on, with `gap` between two.
const VOLUME = { w: 0.05, h: 0.24, d: 0.15, gap: 0.006, from: 0.045 };
const VOLUMES = 4;
// The volume an answer pulls out, counted from the globe, how far, and how long it takes.
const FOUND = 1;
const PULL = 0.045;
const PULL_MS = 420;
// The globe's map, in px: twice as wide as tall, as a map of the whole round is.
const MAP = { w: 256, h: 128 };
// Its land: each a patch at (x, y) of the map, rx by ry, turned by a. No real coast: a globe's
// land as anyone would draw it from memory.
const LAND: [number, number, number, number, number][] = [
  [42, 44, 26, 15, -0.3],
  [60, 86, 12, 22, 0.25],
  [126, 40, 16, 11, 0.1],
  [136, 78, 13, 20, -0.15],
  [176, 44, 30, 16, 0.12],
  [214, 92, 14, 9, -0.2],
  [100, 112, 46, 5, 0],
  [20, 14, 34, 5, 0],
];

export type Wikipedia = ToolObject & {
  // The globe's ball, which turns about its tipped axis, and the material of its land, which
  // glows; the row's volumes, from the globe on; and the ribbon in the one an answer pulls out,
  // with its ink.
  ball: Mesh;
  land: MeshPhysicalMaterial;
  volumes: Mesh[];
  ribbon: Mesh;
  ink: MeshStandardMaterial;
};

export function buildWikipedia(kit: ToolKit): Wikipedia {
  const group = new Group();
  const [mapC, mapG] = cv(MAP.w, MAP.h);
  const [glowC, glowG] = cv(MAP.w, MAP.h);
  const land = phys({
    map: drawMap(mapC, mapG, false),
    roughness: 0.42,
    clearcoat: 0.5,
    clearcoatRoughness: 0.3,
    emissive: C.green,
    emissiveMap: drawMap(glowC, glowG, true),
    emissiveIntensity: 0,
  });
  const ink = std({ color: C.green, roughness: 0.5, emissive: C.green, emissiveIntensity: 0.5 });

  // The tools' foot, a short post, and the round table on it.
  group.add(at(cyl(0.2, 0.23, 0.045, M.graphite, 36), 0, 0.0225, 0));
  group.add(at(cyl(0.032, 0.042, 0.36, M.graphite, 16), 0, 0.22, 0));
  group.add(at(cyl(TABLE.r, TABLE.r, TABLE.h, M.white, 48), 0, TABLE.y, 0));
  const top = TABLE.y + TABLE.h / 2;

  // The globe's stand: a foot on the table, a stem, and the ring that holds the ball by its
  // poles, tipped as the ball's axis is: from the upper pole round the side away from the
  // volumes to the lower one, and on to the stem under the ball's middle.
  group.add(at(cyl(0.062, 0.07, 0.018, M.graphite, 28), GLOBE.x, top + 0.009, GLOBE.z));
  group.add(at(cyl(0.01, 0.012, 0.05, M.chrome, 12), GLOBE.x, top + 0.04, GLOBE.z));
  const axis = at(new Group(), GLOBE.x, GLOBE.y, GLOBE.z);
  axis.rotation.z = -GLOBE.tilt;
  group.add(axis);
  const ring = new Mesh(
    new TorusGeometry(GLOBE.r + 0.016, 0.007, 8, 40, Math.PI + GLOBE.tilt),
    M.chrome,
  );
  ring.rotation.z = Math.PI / 2;
  axis.add(ring);
  for (const pole of [-1, 1]) {
    axis.add(at(sph(0.014, M.chrome, 12, 8), 0, pole * (GLOBE.r + 0.016), 0));
  }
  const ball = new Mesh(new SphereGeometry(GLOBE.r, 40, 24), land);
  axis.add(ball);

  // The volumes, spine to the front, each with a band across its spine in the other colour; and
  // a bookend after the last.
  const volumes: Mesh[] = [];
  for (let i = 0; i < VOLUMES; i++) {
    const green = i % 2 === 0;
    const volume = rbox(VOLUME.w, VOLUME.h, VOLUME.d, 0.008, green ? M.green : M.white);
    const x = VOLUME.from + VOLUME.w / 2 + i * (VOLUME.w + VOLUME.gap);
    group.add(at(volume, x, top + VOLUME.h / 2, 0));
    const band = rbox(VOLUME.w - 0.012, 0.03, 0.006, 0.002, green ? M.white : M.green);
    band.userData.noShadow = true;
    volume.add(at(band, 0, 0.06, VOLUME.d / 2));
    volumes.push(volume);
  }
  const end = VOLUME.from + VOLUMES * (VOLUME.w + VOLUME.gap);
  group.add(at(rbox(0.012, 0.13, 0.1, 0.004, M.graphite), end + 0.004, top + 0.065, 0));

  // The ribbon an answer leaves in the volume it pulls out, standing out of its top: out of
  // sight until one comes.
  const found = volumes[FOUND];
  const ribbon = rbox(0.014, 0.05, 0.03, 0.004, ink);
  ribbon.userData.noShadow = true;
  ribbon.visible = false;
  found.add(at(ribbon, 0, VOLUME.h / 2 + 0.012, 0.02));

  // How lit the land is, 0 to 1.
  const glow = () => {
    land.emissiveIntensity = lit.k * GLOW;
  };
  const lit = ramp(kit, glow);

  // The found volume, pulled out or pushed back: at once with calm motion.
  function pull(out: boolean): void {
    kit.tweens.cancel(found);
    const z = out ? PULL : 0;
    if (kit.calm()) found.position.z = z;
    else kit.tweens.to(found.position, { z }, PULL_MS, { owner: found, ease: EASE.outC });
  }

  return {
    group,
    top: new Vector3(0, 0.92, 0),
    ball,
    land,
    volumes,
    ribbon,
    ink,
    // A new look begins with the row whole: what the last answer pulled out is not this one's.
    use() {
      ribbon.visible = false;
      pull(false);
      lit.to(1, LIGHT_MS, EASE.outC);
    },
    // The answer bursts from a globe that is lit or lighting, and pulls its volume out, be it
    // in the same tick as the call, or as the call's end has the globe go dark: once it is dark
    // the call is long over, and an answer that comes then shows nothing.
    result(r: ToolResult) {
      if (r.kind !== 'search') return;
      if (lit.up) {
        ribbon.visible = true;
        pull(true);
        kit.sparkle(axis, new Vector3(0, 0, 0), 10);
      }
      lit.to(0, DARK_MS, EASE.io);
    },
    idle() {
      lit.to(0, DARK_MS, EASE.io);
    },
    clear() {
      ribbon.visible = false;
      kit.tweens.cancel(found);
      found.position.z = 0;
      lit.reset();
      ball.rotation.y = 0;
    },
    // The ball turns as fast as it is lit: up to speed as it lights, and down as it goes dark.
    update(_now, dt) {
      glow();
      const moving = lit.k > 0 && !kit.calm();
      if (moving) ball.rotation.y += (lit.k * SPIN * dt) / 1000;
      return moving;
    },
  };
}

// The globe's map on its canvas: the sea, the lines of its grid, and the land; or, for the glow,
// the land alone in white on black, so that only the land lights.
function drawMap(
  canvas: HTMLCanvasElement,
  g: CanvasRenderingContext2D,
  glow: boolean,
): CanvasTexture {
  g.fillStyle = glow ? C.black : C.ne6;
  g.fillRect(0, 0, MAP.w, MAP.h);
  if (!glow) {
    g.strokeStyle = C.ncc;
    g.lineWidth = 1;
    for (let x = 0; x <= MAP.w; x += MAP.w / 8) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, MAP.h);
      g.stroke();
    }
    for (let y = MAP.h / 4; y < MAP.h; y += MAP.h / 4) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(MAP.w, y);
      g.stroke();
    }
  }
  g.fillStyle = glow ? C.white : C.green;
  for (const [x, y, rx, ry, a] of LAND) {
    g.beginPath();
    g.ellipse(x, y, rx, ry, a, 0, Math.PI * 2);
    g.fill();
  }
  return ctex(canvas);
}
