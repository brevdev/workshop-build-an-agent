// The lanes, the ways out of the door to the agent's models (mockup 13, 1862–1890, and the live
// page's own choice of them, adapter 387–392): a green fiber leaves the door's frame, drops off
// the pedestal and runs along the mat to the Spark's back port, while a model on this machine is
// in; and to a little mast whose dotted link climbs to the cloud, while one there is. They come
// with the inference policy, drawn out from the door. While a model thinks its lane glows, its
// pulses running, until it stops.
//
// Both lanes leave the door by one stretch, the trunk, which glows with either; past it each has
// its own, so that the lane that glows is the one in use. Unlike the mockup's the pulses rest
// while no model thinks, so that an idle room draws nothing.
//
// A fiber is about five pixels wide from the camera's home, too thin to point at: each stretch
// has a wider margin round it, unseen, which answers for the lane wherever nothing of the pieces
// but the glass is behind it (index.ts).
import {
  CatmullRomCurve3,
  Color,
  Curve,
  Group,
  InstancedMesh,
  type Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  QuadraticBezierCurve3,
  Quaternion,
  RepeatWrapping,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from 'three';
import type { BoothRoomState } from '../../commands';
import { EASE } from '../../engine/tween';
import { at, ctex, cv, cyl, led, phys, rbox } from '../../helpers';
import { M } from '../../materials';
import { C } from '../../palette';
import { CLOUD_AT, SPARK_AT } from '../layout';
import type { Kit } from './beats';

type Homes = BoothRoomState['homes'];
type Lane = 'spark' | 'cloud';
const LANES: Lane[] = ['spark', 'cloud'];

// A fiber's own light, and how much a thinking model adds to it.
const FIBER = 11;
const BOOST = 9;
// How long a lane takes to dim once its model stops, and the longest one glows by itself: a stop
// that never comes leaves no lane lit.
const DIM_MS = 900;
const THINK_MAX_MS = 30_000;
// A fiber's radius, and about how long each ring of it is along the lane; and the radius of the
// margin round it that a pointer finds, three times as wide.
const RADIUS = 0.032;
const STEP = 0.012;
const MARGIN = 0.1;
// How many dots the link to the cloud is drawn in.
const DOTS = 18;

// The way out of the door, shared: from the frame's lower front corner, across the pedestal's
// rim and down its side to the mat. The lanes part past the fifth point.
const HATCH = [
  [3.12, 1.12, 0.92],
  [3.3, 1.12, 0.95],
  [3.46, 0.98, 0.98],
  [3.53, 0.7, 1.0],
  [3.57, 0.3, 1.0],
  [3.62, 0.05, 0.9],
].map(([x, y, z]) => new Vector3(x, y, z));
const PART_AT = 4;
// The mast the cloud's lane ends at, on the mat.
const MAST = new Vector3(4.02, 0, 0.12);

// The last stretch into the Spark's QSFP cage, on its back, which faces the room. The Spark is
// the room's; these are its measures as mockup 13 builds it (1712–1757), by which the lane finds
// the cage.
function sparkTail(): Vector3[] {
  const w = 1.02;
  const wall = 0.017;
  const lift = 0.012;
  const faceW = w - wall * 2;
  const faceH = (w * 50.5) / 150 - wall * 2;
  const portsW = faceW * 0.9;
  const portsY = lift + wall + (faceH * 0.34) / 2 + faceH * 0.06;
  const cageX = (0.5 - 406 / 512) * portsW * 0.96;
  const [sin, cos] = [Math.sin(SPARK_AT.yaw), Math.cos(SPARK_AT.yaw)];
  const out = (x: number, y: number, z: number) =>
    new Vector3(SPARK_AT.x + x * cos + z * sin, SPARK_AT.y + y, SPARK_AT.z - x * sin + z * cos);
  return [
    out(cageX, 0.03, -w / 2 - 0.3),
    out(cageX, portsY * 0.8, -w / 2 - 0.15),
    out(cageX, portsY, -w / 2 - 0.06),
  ];
}

// A stretch of a curve, from `from` to `to` of its way, as a curve of its own.
class Stretch extends Curve<Vector3> {
  private readonly whole: Curve<Vector3>;
  private readonly from: number;
  private readonly to: number;

  constructor(whole: Curve<Vector3>, from: number, to: number) {
    super();
    this.whole = whole;
    this.from = from;
    this.to = to;
  }

  getPoint(t: number, target = new Vector3()): Vector3 {
    return this.whole.getPoint(this.from + (this.to - this.from) * t, target);
  }
}

// The things outside are never seen through the glass, so their materials go on the transparent
// list, at full opacity and writing depth: they look the same, and the glass's transmission pass
// does not draw them a second time each frame (mockup 1925–1933).
function outside<T extends Material>(material: T): T {
  material.transparent = true;
  material.depthWrite = true;
  material.forceSinglePass = true;
  return material;
}

export type Lanes = {
  // What a pointer finds of the lanes: the fibers, the plug and the mast, and the margins round
  // them (userData.margin).
  body: Group;
  // The point the lanes are known by, in the part's frame: the middle of the Spark's fiber, from
  // the door to its port, while that lane shows; else of the cloud's, from the door to its mast;
  // null while neither shows.
  nameAt(): Vector3 | null;
  // At rest, as a snapshot draws them: the lanes to the homes given, whole, when `shown`; else
  // none. No model thinks.
  rest(homes: Homes, shown: boolean): void;
  // The lanes to the homes given draw themselves out from the door; with calm motion they are
  // there.
  draw(homes: Homes): void;
  // A model on that lane starts to think, or stops.
  think(lane: Lane, on: boolean): void;
  // Moves the pulses on by `dt` ms: true while a lane in sight glows for a thinking model.
  update(dt: number): boolean;
  // Shows the fibers' glow and the link's dots as they are now.
  paint(): void;
};

export function buildLanes(kit: Kit): Lanes {
  const { anim } = kit;

  // The pulses, dashes of light that run along a fiber while a call rides it.
  const [pc, pg] = cv(256, 4);
  pg.fillStyle = '#444444';
  pg.fillRect(0, 0, 256, 4);
  for (const x0 of [10, 96, 180]) {
    const gr = pg.createLinearGradient(x0, 0, x0 + 48, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0)');
    gr.addColorStop(0.75, 'rgba(255,255,255,1)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    pg.fillStyle = gr;
    pg.fillRect(x0, 0, 48, 4);
  }
  const pulses = ctex(pc, false);
  pulses.wrapS = RepeatWrapping;
  pulses.repeat.set(7, 1);
  const fiberMat = () =>
    outside(
      phys({
        color: C.g800,
        emissive: C.green,
        emissiveIntensity: FIBER,
        emissiveMap: pulses,
        roughness: 0.25,
        clearcoat: 1,
        clearcoatRoughness: 0.1,
      }),
    );
  const mats = { trunk: fiberMat(), spark: fiberMat(), cloud: fiberMat() };

  const sparkWay = new CatmullRomCurve3(
    [...HATCH, new Vector3(3.98, 0.035, 0.66), ...sparkTail()],
    false,
    'centripetal',
  );
  const cloudWay = new CatmullRomCurve3(
    [...HATCH, new Vector3(3.84, 0.035, 0.5), MAST.clone().setY(0.045)],
    false,
    'centripetal',
  );
  // Where each way parts from the other, as a share of its points' run.
  const parts = (way: CatmullRomCurve3) => PART_AT / (way.points.length - 1);
  const ways = {
    trunk: new Stretch(sparkWay, 0, parts(sparkWay)),
    spark: new Stretch(sparkWay, parts(sparkWay), 1),
    cloud: new Stretch(cloudWay, parts(cloudWay), 1),
  };
  const lengths = {
    trunk: ways.trunk.getLength(),
    spark: ways.spark.getLength(),
    cloud: ways.cloud.getLength(),
  };
  // The Spark's whole lane takes the pulses' texture once, as the mockup's does; the others run
  // on at the same spacing.
  const sparkLane = lengths.trunk + lengths.spark;

  // A fiber along a stretch that starts `before` along its lane.
  function fiber(name: keyof typeof ways, before: number): Mesh {
    const length = lengths[name];
    const tube = new TubeGeometry(ways[name], Math.round(length / STEP), RADIUS, 10, false);
    const uv = tube.attributes.uv;
    for (let i = 0; i < uv.count; i += 1) uv.setX(i, (before + uv.getX(i) * length) / sparkLane);
    const mesh = new Mesh(tube, mats[name]);
    mesh.name = `fiber:${name}`;
    mesh.userData.noShadow = true;
    return mesh;
  }

  // The margin round a stretch, for the pointer: never drawn.
  const unseen = new MeshBasicMaterial({ visible: false });
  function margin(way: Curve<Vector3>): Mesh {
    const tube = new TubeGeometry(way, Math.round(way.getLength() / 0.05), MARGIN, 10, false);
    const mesh = new Mesh(tube, unseen);
    mesh.userData.margin = true;
    mesh.userData.noShadow = true;
    return mesh;
  }

  const body = new Group();
  body.userData.pick = 'lane';
  kit.root.add(body);
  const trunk = new Group();
  const plug = rbox(0.1, 0.09, 0.09, 0.02, outside(M.chrome.clone()));
  plug.position.copy(HATCH[0]);
  trunk.add(fiber('trunk', 0), plug, margin(ways.trunk));
  const toSpark = new Group();
  toSpark.name = 'lane:spark';
  toSpark.add(fiber('spark', lengths.trunk), margin(ways.spark));
  const toCloud = new Group();
  toCloud.name = 'lane:cloud';
  toCloud.add(fiber('cloud', lengths.trunk), margin(ways.cloud));
  // The mast, its ring of light, and the dotted link up to the cloud's belly.
  toCloud.add(at(cyl(0.022, 0.03, 0.5, outside(M.graphite.clone()), 12), MAST.x, 0.25, MAST.z));
  const collar = new Mesh(new TorusGeometry(0.05, 0.014, 8, 24), outside(led(C.green, 6)));
  collar.rotation.x = Math.PI / 2;
  collar.userData.noShadow = true;
  toCloud.add(at(collar, MAST.x, 0.5, MAST.z));
  const mastTop = MAST.clone().setY(0.52);
  const belly = new Vector3(CLOUD_AT.x, CLOUD_AT.y - 0.36 * CLOUD_AT.s, CLOUD_AT.z + 0.05);
  const link = new QuadraticBezierCurve3(
    mastTop,
    mastTop
      .clone()
      .lerp(belly, 0.45)
      .add(new Vector3(-0.25, 0.55, 0.2)),
    belly,
  );
  const dotAt = Array.from({ length: DOTS }, (_, i) =>
    link.getPointAt(0.03 + (0.94 * i) / (DOTS - 1)),
  );
  const dots = new InstancedMesh(
    new SphereGeometry(RADIUS, 10, 8),
    new MeshBasicMaterial({
      color: new Color(C.green).multiplyScalar(1.3),
      transparent: true,
      depthWrite: false,
    }),
    DOTS,
  );
  dots.userData.noShadow = true;
  dots.renderOrder = 8;
  dots.frustumCulled = false;
  toCloud.add(dots, margin(link));
  body.add(trunk, toSpark, toCloud);
  const groups = { spark: toSpark, cloud: toCloud };
  const tubes = [trunk, toSpark, toCloud].map((g) => (g.children[0] as Mesh).geometry);
  for (const g of [trunk, toSpark, toCloud]) g.visible = false;

  // How much each lane glows for its model, 0 to 1; whether its model thinks, and for how long.
  const glow = { spark: { k: 0 }, cloud: { k: 0 } };
  const on = { spark: false, cloud: false };
  const held = { spark: 0, cloud: 0 };
  // How far the link's dots have come out, 0 to 1, and how far their march has run, in radians.
  const march = { k: 1, phase: 0 };
  // The owners of the lanes' drawing, and of each lane's dimming.
  const DRAW = {};
  const DIM = { spark: {}, cloud: {} };
  const m4 = new Matrix4();
  const still = new Quaternion();
  const size = new Vector3();
  // The middle of each lane's fiber.
  const middle = { spark: sparkWay.getPointAt(0.5), cloud: cloudWay.getPointAt(0.5) };

  function show(homes: Homes, shown: boolean): void {
    toSpark.visible = shown && homes.spark;
    toCloud.visible = shown && homes.cloud;
    trunk.visible = toSpark.visible || toCloud.visible;
  }

  // The fibers drawn `e` of the way out, 0 to 1: the trunk first, then each lane's own stretch.
  function reveal(e: number): void {
    const drawn = (i: number, k: number) => {
      const count = tubes[i].index?.count ?? 0;
      tubes[i].setDrawRange(0, Math.floor((count * Math.min(1, Math.max(0, k))) / 6) * 6);
    };
    const share = (own: number) => lengths.trunk / (lengths.trunk + own);
    drawn(0, e / share(toSpark.visible ? lengths.spark : lengths.cloud));
    drawn(1, (e - share(lengths.spark)) / (1 - share(lengths.spark)));
    drawn(2, (e - share(lengths.cloud)) / (1 - share(lengths.cloud)));
  }

  function drawWhole(): void {
    for (const tube of tubes) tube.setDrawRange(0, Infinity);
  }

  function think(lane: Lane, yes: boolean): void {
    if (on[lane] === yes) return;
    on[lane] = yes;
    held[lane] = 0;
    anim.cancel(DIM[lane]);
    if (yes) glow[lane].k = 1;
    else anim.to(glow[lane], { k: 0 }, DIM_MS, { owner: DIM[lane], ease: EASE.io });
  }

  return {
    body,
    nameAt: () => (toSpark.visible ? middle.spark : toCloud.visible ? middle.cloud : null),
    rest(homes, shown) {
      anim.cancel(DRAW);
      for (const lane of LANES) {
        anim.cancel(DIM[lane]);
        on[lane] = false;
        held[lane] = 0;
        glow[lane].k = 0;
      }
      show(homes, shown);
      drawWhole();
      march.k = 1;
    },
    draw(homes) {
      anim.cancel(DRAW);
      show(homes, true);
      drawWhole();
      march.k = 1;
      if (kit.calm() || !trunk.visible) return;
      reveal(0);
      march.k = 0;
      anim.to({}, {}, 900, {
        owner: DRAW,
        ease: EASE.io,
        onUpdate: reveal,
        onDone: () => {
          drawWhole();
          anim.to(march, { k: 1 }, 500, { owner: DRAW, ease: EASE.outC });
        },
      });
    },
    think,
    update(dt) {
      let thinking = false;
      for (const lane of LANES) {
        if (!on[lane]) continue;
        held[lane] += dt;
        if (held[lane] > THINK_MAX_MS) think(lane, false);
        else if (groups[lane].visible) thinking = true;
      }
      const lit = Math.max(glow.spark.k, glow.cloud.k);
      if (lit <= 0 || !trunk.visible || kit.calm()) return false;
      pulses.offset.x -= (dt / 1000) * (lit > 0.5 ? 0.9 : 0.35);
      march.phase += (dt / 1000) * (glow.cloud.k > 0.3 ? 10 : 4.5);
      return thinking;
    },
    paint() {
      mats.spark.emissiveIntensity = FIBER + BOOST * glow.spark.k;
      mats.cloud.emissiveIntensity = FIBER + BOOST * glow.cloud.k;
      mats.trunk.emissiveIntensity = FIBER + BOOST * Math.max(glow.spark.k, glow.cloud.k);
      for (let i = 0; i < DOTS; i += 1) {
        const w = march.k * (0.72 + 0.28 * Math.sin(march.phase - i * 0.7));
        m4.compose(dotAt[i], still, size.setScalar(Math.max(0.0001, w)));
        dots.setMatrixAt(i, m4);
      }
      dots.instanceMatrix.needsUpdate = true;
    },
  };
}
