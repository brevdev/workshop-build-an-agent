// A museum plinth with a classical vase under a small spotlight: the tool for The Met, whose
// collection the agent searches. A white plinth with a label on its front, a dark vase on it
// with a green band round its belly and two handles, and over it a lamp with a green shade on a
// thin post, with its beam on the vase. The vase is as large as the plinth lets it be, and the
// lamp's shade green, so that both read from the room's own camera, which sees the lamp against
// the desk's white top. The room's Easel is the picture on a stand, so this is the other thing a
// museum shows. The beam and the vase's band light green while the agent searches or looks at
// an object; as the answer comes they go back to rest, in a burst of sparks, and two green lines
// stand on the plinth's label: what was found. It takes no key.
import {
  ConeGeometry,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  type MeshPhysicalMaterial,
  type MeshStandardMaterial,
  TorusGeometry,
  Vector2,
  Vector3,
} from 'three';
import type { ToolResult } from '../../commands';
import { EASE } from '../../engine/tween';
import { at, cyl, phys, rbox, std } from '../../helpers';
import { M } from '../../materials';
import { C, COL } from '../../palette';
import type { ToolKit, ToolObject } from '.';
import { ramp } from './ramp';

// How long the beam takes to light, and to go back to rest.
const LIGHT_MS = 500;
const DARK_MS = 700;
// The band's glow at its full, bright enough for the room's bloom to halo the vase; and the
// beam, a faint white haze at rest, which is as much again, in green, when lit.
const GLOW = 5;
const BEAM = { rest: 0.09, lit: 0.2 };
// The lamp's lens: white at rest, as a museum's lamp is, and green at this strength when lit.
const LENS = { rest: 1.4, lit: 5 };
// The plinth: its foot, its body and its cap, each w square and h tall, one on another.
const FOOT = { w: 0.36, h: 0.05 };
const BODY = { w: 0.29, h: 0.42 };
const CAP = { w: 0.33, h: 0.04 };
const TOP = FOOT.h + BODY.h + CAP.h;
// The vase's outline from its foot to its lip, as (how far from its axis, how high): a foot, a
// stem, a full belly, a shoulder, a neck and a flared lip.
const VASE: [number, number][] = [
  [0, 0],
  [0.058, 0],
  [0.062, 0.012],
  [0.042, 0.03],
  [0.038, 0.052],
  [0.065, 0.098],
  [0.105, 0.162],
  [0.115, 0.22],
  [0.105, 0.272],
  [0.068, 0.32],
  [0.045, 0.345],
  [0.042, 0.37],
  [0.06, 0.392],
  [0.065, 0.4],
];
const BELLY = { r: 0.115, y: 0.22 };
// The lamp: how far over the plinth's top its post stands, and how far behind the vase.
const LAMP = { h: 0.58, z: -0.14 };
// The two lines an answer leaves on the label: how long each is.
const LINES = [0.1, 0.066];

export type TheMet = ToolObject & {
  // The vase on the plinth, and the band round its belly, which glows; the lamp's lens and its
  // beam; and the lines an answer writes on the label, with their ink.
  vase: Group;
  band: MeshPhysicalMaterial;
  lens: MeshStandardMaterial;
  beam: MeshBasicMaterial;
  lines: Group;
  ink: MeshStandardMaterial;
};

export function buildTheMet(kit: ToolKit): TheMet {
  const group = new Group();
  const band = phys({
    color: C.green,
    roughness: 0.3,
    clearcoat: 1,
    clearcoatRoughness: 0.2,
    emissive: C.green,
    emissiveIntensity: 0,
  });
  const lens = std({
    color: C.n11,
    roughness: 0.3,
    emissive: C.white,
    emissiveIntensity: LENS.rest,
  });
  const beam = new MeshBasicMaterial({
    color: C.white,
    transparent: true,
    opacity: BEAM.rest,
    depthWrite: false,
    side: DoubleSide,
  });
  const ink = std({ color: C.green, roughness: 0.5, emissive: C.green, emissiveIntensity: 0.5 });

  // The plinth, and the label on its front.
  group.add(at(rbox(FOOT.w, FOOT.h, FOOT.w, 0.012, M.graphite), 0, FOOT.h / 2, 0));
  group.add(at(rbox(BODY.w, BODY.h, BODY.w, 0.012, M.white), 0, FOOT.h + BODY.h / 2, 0));
  group.add(at(rbox(CAP.w, CAP.h, CAP.w, 0.01, M.white), 0, TOP - CAP.h / 2, 0));
  const label = at(new Group(), 0, FOOT.h + BODY.h * 0.62, BODY.w / 2);
  group.add(label);
  label.add(at(rbox(0.16, 0.08, 0.008, 0.003, M.graphite), 0, 0, 0.003));
  // An answer's lines, on the label: out of sight until one comes.
  const lines = at(new Group(), 0, 0, 0.008);
  lines.visible = false;
  label.add(lines);
  LINES.forEach((long, i) => {
    const line = rbox(long, 0.01, 0.003, 0.001, ink);
    line.userData.noShadow = true;
    lines.add(at(line, -0.06 + long / 2, 0.014 - i * 0.028, 0));
  });

  // The vase: its body, turned from its outline; the dark of its mouth; the band round its
  // belly; and a handle each side, from its shoulder to its neck.
  const vase = at(new Group(), 0, TOP, 0);
  group.add(vase);
  const outline = VASE.map(([r, y]) => new Vector2(r, y));
  vase.add(new Mesh(new LatheGeometry(outline, 40), M.graphite));
  vase.add(at(cyl(0.058, 0.058, 0.004, M.black, 28), 0, 0.39, 0));
  const ring = new Mesh(new TorusGeometry(BELLY.r, 0.009, 8, 48), band);
  ring.rotation.x = Math.PI / 2;
  vase.add(at(ring, 0, BELLY.y, 0));
  for (const side of [-1, 1]) {
    const handle = new Mesh(new TorusGeometry(0.048, 0.01, 8, 20, Math.PI), M.graphite);
    handle.rotation.z = (-side * Math.PI) / 2;
    vase.add(at(handle, side * 0.052, 0.326, 0));
  }

  // The lamp, behind the vase: a thin post from the plinth's cap, an arm over the vase, and the
  // lamp's head on it, tipped to the front: a green shade, its lens, and its beam on the vase.
  group.add(at(cyl(0.011, 0.011, LAMP.h, M.graphite, 10), 0, TOP + LAMP.h / 2, LAMP.z));
  const arm = cyl(0.011, 0.011, 0.12, M.graphite, 10);
  arm.rotation.x = Math.PI / 2;
  group.add(at(arm, 0, TOP + LAMP.h, LAMP.z + 0.055));
  const head = at(new Group(), 0, TOP + LAMP.h - 0.03, -0.03);
  head.rotation.x = -0.25;
  group.add(head);
  head.add(cyl(0.028, 0.056, 0.075, M.green, 24));
  const glass = cyl(0.047, 0.047, 0.006, lens, 24);
  glass.userData.noShadow = true;
  head.add(at(glass, 0, -0.039, 0));
  const cone = new Mesh(new ConeGeometry(0.16, 0.5, 32, 1, true), beam);
  // A glow, as the room's soft shadows are: out of the builder's picture, and no shadow's.
  cone.userData.noShadow = true;
  cone.userData.baseOp = BEAM.rest;
  cone.renderOrder = 3;
  group.add(at(cone, 0, TOP + 0.25, -0.01));

  // How lit the beam and the band are, 0 to 1.
  const glow = () => {
    band.emissiveIntensity = lit.k * GLOW;
    lens.emissive.lerpColors(COL.white, COL.green, lit.k);
    lens.emissiveIntensity = LENS.rest + (LENS.lit - LENS.rest) * lit.k;
    beam.color.lerpColors(COL.white, COL.green, lit.k);
    beam.opacity = BEAM.rest + BEAM.lit * lit.k;
  };
  const lit = ramp(kit, glow);

  return {
    group,
    top: new Vector3(0, 1.17, 0),
    vase,
    band,
    lens,
    beam,
    lines,
    ink,
    // A new look begins on a bare label: what the last answer wrote is not this one's.
    use() {
      lines.visible = false;
      lit.to(1, LIGHT_MS, EASE.outC);
    },
    // The answer bursts from a vase that is lit or lighting, and writes its lines, be it in the
    // same tick as the call, or as the call's end has the beam go back to rest: once it is at
    // rest the call is long over, and an answer that comes then shows nothing.
    result(r: ToolResult) {
      if (r.kind !== 'search') return;
      if (lit.up) {
        lines.visible = true;
        kit.sparkle(vase, new Vector3(0, BELLY.y, 0), 10);
      }
      lit.to(0, DARK_MS, EASE.io);
    },
    idle() {
      lit.to(0, DARK_MS, EASE.io);
    },
    clear() {
      lines.visible = false;
      lit.reset();
    },
  };
}
