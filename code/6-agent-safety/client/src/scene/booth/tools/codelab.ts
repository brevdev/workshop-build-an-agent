// A small bench of flasks, the Code lab tool (mockup 13, 1170–1207, and the live page's chart,
// 1493–1510). It runs Python inside the room: nothing goes out through the door. While the agent's
// code runs the green in its flasks glows and bubbles; when the run wrote a picture, a green orb
// carries it from the bench to the desk's screen, which is the room part's and shows it. Unlike
// the mockup's, the flasks are still between runs, as everything in this room is while nothing
// happens.
import {
  AdditiveBlending,
  CircleGeometry,
  Color,
  CylinderGeometry,
  Group,
  Mesh,
  type MeshStandardMaterial,
  QuadraticBezierCurve3,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  TorusGeometry,
  Vector3,
} from 'three';
import type { ToolResult } from '../../commands';
import { EASE } from '../../engine/tween';
import { at, cyl, phys, rbox, softTex, sph, std } from '../../helpers';
import { M } from '../../materials';
import { C } from '../../palette';
import { DESK } from '../layout';
import { loadPicture } from '../pictures';
import type { ToolKit, ToolObject } from '.';
import { ramp } from './ramp';

// How long the flasks take to come to the boil, and to calm; and how long the orb takes to the
// desk, on an arc that rises ORB_LIFT over the straight way. The desk's screen shows the chart
// as the orb lands (../index.ts), so the room part reads the orb's time from here.
const BOIL_MS = 400;
const CALM_MS = 700;
export const ORB_MS = 1100;
const ORB_LIFT = 0.9;
// How high the bench's top is.
const T = 0.5;

// The middle of the desk's screen, in the room's frame, where a chart lands: mockup 13 stands the
// monitor 0.675 up the desk, a little left and back of its middle and turned 0.1, with its screen
// 0.42 up it and 0.06 before its middle.
const MONITOR = { x: -0.05, y: 0.675, z: -0.12, yaw: 0.1, up: 0.42, out: 0.06 };
export const DESK_SCREEN = new Vector3(
  DESK.x + MONITOR.x + MONITOR.out * Math.sin(MONITOR.yaw),
  DESK.y + MONITOR.y + MONITOR.up,
  DESK.z + MONITOR.z + MONITOR.out * Math.cos(MONITOR.yaw),
);

export type CodeLab = ToolObject & {
  // The green in the flasks, its bubbles, and the orb that carries a chart to the desk.
  liquid: MeshStandardMaterial;
  bubbles: Mesh[];
  orb: Sprite;
};

// A bubble: the flask it rises in, how far up it is, 0 to 1, how fast it rises, how big it is, and
// how far off the flask's middle it starts.
type Bubble = {
  mesh: Mesh;
  flask: number;
  t: number;
  speed: number;
  size: number;
  ox: number;
  oz: number;
};

export function buildCodeLab(kit: ToolKit): CodeLab {
  const group = new Group();
  const liquid = std({ color: C.g800, emissive: C.green, emissiveIntensity: 1.6, roughness: 0.25 });
  const glass = phys({
    color: C.white,
    roughness: 0.05,
    transparent: true,
    opacity: 0.32,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    depthWrite: false,
    envMapIntensity: 1.4,
  });
  const bubbleMat = std({
    color: C.white,
    emissive: C.g200,
    emissiveIntensity: 1.2,
    roughness: 0.2,
    transparent: true,
    opacity: 0.9,
  });

  // The bench: its top, its legs, a shelf, and two boxes on the shelf.
  group.add(at(rbox(0.68, 0.06, 0.4, 0.025, M.white, 4), 0, T - 0.03, 0));
  for (const x of [-0.29, 0.29]) {
    group.add(at(rbox(0.06, T - 0.06, 0.34, 0.025, M.graphite), x, (T - 0.06) / 2, 0));
  }
  group.add(at(rbox(0.56, 0.035, 0.3, 0.015, M.graphite), 0, 0.14, 0));
  group.add(at(rbox(0.22, 0.1, 0.17, 0.035, M.green), -0.1, 0.208, 0.01));
  group.add(at(rbox(0.12, 0.07, 0.14, 0.03, M.white), 0.14, 0.193, 0));

  // The glassware, drawn after the bench it stands on. Each flask's mouth, and its liquid's level.
  const mouths: Vector3[] = [];
  const levels: Vector3[] = [];
  const add = <O extends Mesh>(o: O, x: number, y: number, z: number): O => {
    o.renderOrder = 3;
    group.add(at(o, x, y, z));
    return o;
  };
  {
    // A round-bottom flask.
    const [x, z, r] = [-0.19, 0.03, 0.1];
    add(sph(r, glass, 28, 18), x, T + r, z);
    const fill = new SphereGeometry(
      r * 0.88,
      24,
      14,
      0,
      Math.PI * 2,
      Math.PI * 0.45,
      Math.PI * 0.55,
    );
    add(new Mesh(fill, liquid), x, T + r, z);
    const surface = new Mesh(new CircleGeometry(r * 0.88 * Math.sin(Math.PI * 0.45), 24), liquid);
    surface.rotation.x = -Math.PI / 2;
    add(surface, x, T + r + r * 0.88 * Math.cos(Math.PI * 0.45), z);
    add(cyl(0.03, 0.032, 0.13, glass, 16), x, T + 2 * r + 0.05, z);
    const lip = new Mesh(new TorusGeometry(0.032, 0.009, 8, 18), M.white);
    add(lip, x, T + 2 * r + 0.115, z).rotation.x = Math.PI / 2;
    mouths.push(new Vector3(x, T + 2 * r + 0.12, z));
    levels.push(new Vector3(x, T + r + 0.01, z));
  }
  {
    // A conical flask.
    const [x, z] = [0.02, -0.04];
    add(cyl(0.035, 0.1, 0.19, glass, 28), x, T + 0.095, z);
    add(cyl(0.06, 0.092, 0.085, liquid, 24), x, T + 0.045, z);
    add(cyl(0.03, 0.033, 0.09, glass, 16), x, T + 0.23, z);
    const lip = new Mesh(new TorusGeometry(0.031, 0.009, 8, 18), M.green);
    add(lip, x, T + 0.275, z).rotation.x = Math.PI / 2;
    mouths.push(new Vector3(x, T + 0.28, z));
    levels.push(new Vector3(x, T + 0.09, z));
  }
  {
    // A tall beaker.
    const [x, z] = [0.2, 0.05];
    add(new Mesh(new CylinderGeometry(0.058, 0.058, 0.22, 28, 1, true), glass), x, T + 0.11, z);
    add(cyl(0.052, 0.052, 0.12, liquid, 24), x, T + 0.065, z);
    const lip = new Mesh(new TorusGeometry(0.058, 0.008, 8, 24), M.white);
    add(lip, x, T + 0.22, z).rotation.x = Math.PI / 2;
    mouths.push(new Vector3(x, T + 0.23, z));
    levels.push(new Vector3(x, T + 0.125, z));
  }

  const round = new SphereGeometry(1, 10, 8);
  const bubbles: Bubble[] = [];
  for (let i = 0; i < 18; i++) {
    const mesh = new Mesh(round, bubbleMat);
    mesh.visible = false;
    mesh.scale.setScalar(0.01);
    mesh.userData.noShadow = true;
    group.add(mesh);
    bubbles.push({
      mesh,
      flask: i % 3,
      t: Math.random(),
      speed: 0.5 + Math.random() * 0.5,
      size: 0.011 + Math.random() * 0.009,
      ox: (Math.random() - 0.5) * 0.04,
      oz: (Math.random() - 0.5) * 0.04,
    });
  }

  // The orb, in the room's frame: it leaves the bench.
  const orb = new Sprite(
    new SpriteMaterial({
      map: softTex(),
      color: new Color(C.green).multiplyScalar(2),
      transparent: true,
      opacity: 0.85,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  );
  orb.scale.setScalar(0.5);
  orb.renderOrder = 8;
  orb.visible = false;
  orb.userData.noShadow = true;
  kit.room.add(orb);

  // The clock's time at the last frame, for the flicker; how hard the flasks boil, 0 to 1;
  // whether a call is running, from its start to its end; whether a chart is on its way to the
  // desk, its picture asked for or its orb in the air; and how many charts were asked for, so
  // that a picture that comes back late, after the bench was cleared or the next chart was asked
  // for, is let be.
  let now = 0;
  const show = () => {
    const calm = kit.calm();
    const flicker = calm ? 0.85 : 0.85 + 0.15 * Math.sin((now / 1000) * 9);
    liquid.emissiveIntensity = 1.6 + 8 * boil.k * flicker;
    if (calm || boil.k <= 0.05) for (const bubble of bubbles) bubble.mesh.visible = false;
  };
  const boil = ramp(kit, show);
  let running = false;
  let charting = false;
  let asked = 0;
  const rest = () => boil.to(0, CALM_MS, EASE.io);

  // The orb rides from the middle flask's mouth to the desk's screen, in place of one that is in
  // the air already. The flasks boil for its flight, though the call that wrote the chart may be
  // over, and calm as it lands, unless a call is running then: that call's end calms them.
  function fly(): void {
    kit.tweens.cancel(orb);
    boil.to(1, BOIL_MS, EASE.outC);
    const from = kit.toRoom(group, mouths[1]);
    const over = from.clone().lerp(DESK_SCREEN, 0.5);
    over.y += ORB_LIFT;
    const way = new QuadraticBezierCurve3(from, over, DESK_SCREEN.clone());
    orb.position.copy(from);
    orb.visible = true;
    kit.tweens.to({}, {}, ORB_MS, {
      owner: orb,
      ease: EASE.io,
      onUpdate: (e) => void way.getPointAt(e, orb.position),
      onDone: () => {
        orb.visible = false;
        charting = false;
        kit.sparkle(kit.room, DESK_SCREEN, 10);
        if (!running) rest();
      },
    });
  }

  // The run wrote a picture for the desk: once it has come back, whole, the orb takes it there.
  // With calm motion, or with no picture to show, no orb flies, and the flasks calm unless a call
  // is running; an earlier chart's orb that is still in the air lands as it would.
  function chart(url: string): void {
    const mine = ++asked;
    charting = true;
    void loadPicture(url).then((copy) => {
      if (mine !== asked) return;
      if (copy !== null && !kit.calm()) fly();
      else if (!orb.visible) {
        charting = false;
        if (!running) rest();
      }
      kit.wake();
    });
  }

  return {
    group,
    top: new Vector3(0, 1.05, 0),
    liquid,
    bubbles: bubbles.map((bubble) => bubble.mesh),
    orb,
    use() {
      running = true;
      boil.to(1, BOIL_MS, EASE.outC);
    },
    result(r: ToolResult) {
      if (r.kind === 'picture' && r.where === 'desk') chart(r.url);
    },
    // The call is over. A chart on its way keeps the flasks going until it has landed.
    idle() {
      running = false;
      if (!charting) rest();
    },
    clear() {
      asked += 1;
      running = false;
      charting = false;
      kit.tweens.cancel(orb);
      orb.visible = false;
      boil.reset();
    },
    update(time, dt) {
      now = time;
      show();
      const calm = kit.calm();
      if (!calm && boil.k > 0.05) {
        for (const b of bubbles) {
          b.t += (dt / 1000) * b.speed * (0.35 + 2.4 * boil.k);
          if (b.t >= 1) {
            b.t -= 1;
            b.ox = (Math.random() - 0.5) * 0.04;
            b.oz = (Math.random() - 0.5) * 0.04;
          }
          const level = levels[b.flask];
          const mouth = mouths[b.flask];
          const u = b.t;
          b.mesh.visible = u < 0.98;
          b.mesh.position.set(
            level.x + b.ox * (1 - u),
            level.y + (mouth.y - level.y + 0.05) * u,
            level.z + b.oz * (1 - u),
          );
          b.mesh.scale.setScalar(b.size * (0.6 + 0.6 * u) * (u > 0.9 ? (1 - u) * 10 : 1));
        }
      }
      if (orb.visible) orb.material.opacity = 0.7 + 0.25 * Math.sin((now / 1000) * 9 + 1);
      return !calm && (boil.k > 0 || orb.visible);
    },
  };
}
