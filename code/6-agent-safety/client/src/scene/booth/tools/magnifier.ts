// A magnifying glass on a stand, the Web Search tool (mockup 13, 1038–1060, without its key slot:
// the key is the Provider's, in the safe outside). It is the search icon of every search box, so
// it reads at a glance. Its lens glows green while the agent searches, and goes dark, in a burst
// of sparks, as the results come.
import {
  CircleGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  type MeshPhysicalMaterial,
  RingGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import type { ToolResult } from '../../commands';
import { EASE } from '../../engine/tween';
import { at, cyl, phys, sph } from '../../helpers';
import { M } from '../../materials';
import { C } from '../../palette';
import type { ToolKit, ToolObject } from '.';
import { ramp } from './ramp';

// How long the lens takes to light, and to go dark.
const LIGHT_MS = 500;
const DARK_MS = 700;
// The lens's glow at its full. Lit, it shimmers round `mid` of that, by `swing` either way; with
// calm motion it holds `mid`.
const GLOW = 5;
const SHIMMER = { mid: 0.8, swing: 0.2, rate: 8 };

export type Magnifier = ToolObject & {
  // The lens's material, and the glass on its post, which a search's request leaves from.
  lens: MeshPhysicalMaterial;
  aim: Group;
};

export function buildMagnifier(kit: ToolKit): Magnifier {
  const group = new Group();
  const lens = phys({
    color: C.white,
    roughness: 0.04,
    transparent: true,
    opacity: 0.3,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    emissive: C.green,
    emissiveIntensity: 0,
    depthWrite: false,
    side: DoubleSide,
    envMapIntensity: 1.6,
  });
  group.add(at(cyl(0.2, 0.23, 0.045, M.graphite, 36), 0, 0.0225, 0));
  // The post.
  group.add(at(cyl(0.024, 0.03, 0.6, M.white, 16), 0, 0.33, -0.05));
  group.add(at(sph(0.04, M.chrome, 16, 12), 0, 0.64, -0.05));
  // The glass, tipped a little toward you.
  const aim = at(new Group(), 0, 0.9, -0.03);
  aim.rotation.x = -0.2;
  group.add(aim);
  aim.add(new Mesh(new TorusGeometry(0.25, 0.042, 16, 60), M.white));
  aim.add(at(new Mesh(new TorusGeometry(0.212, 0.012, 8, 60), M.green), 0, 0, 0.014));
  const glass = new Mesh(new CircleGeometry(0.212, 56), lens);
  glass.renderOrder = 3;
  glass.userData.noShadow = true;
  aim.add(glass);
  const shine = new Mesh(
    new RingGeometry(0.12, 0.15, 32, 1, 1.9, 0.9),
    new MeshBasicMaterial({ color: C.white, transparent: true, opacity: 0.55, depthWrite: false }),
  );
  shine.userData.noShadow = true;
  shine.renderOrder = 4;
  aim.add(at(shine, 0, 0, 0.004));
  // The handle, toward the lower right.
  const handle = new Group();
  handle.rotation.z = 0.8;
  aim.add(handle);
  handle.add(at(cyl(0.032, 0.032, 0.1, M.white, 16), 0, -0.33, 0));
  handle.add(at(cyl(0.046, 0.04, 0.26, M.green, 20), 0, -0.5, 0));
  handle.add(at(sph(0.046, M.green, 16, 12), 0, -0.63, 0));

  // The clock's time at the last frame, for the shimmer; and how lit the lens is, 0 to 1.
  let now = 0;
  const glow = () => {
    const shimmer = kit.calm()
      ? SHIMMER.mid
      : SHIMMER.mid + SHIMMER.swing * Math.sin((now / 1000) * SHIMMER.rate);
    lens.emissiveIntensity = lit.k * GLOW * shimmer;
  };
  const lit = ramp(kit, glow);

  return {
    group,
    top: new Vector3(0, 1.3, 0),
    lens,
    aim,
    use() {
      lit.to(1, LIGHT_MS, EASE.outC);
    },
    // The results burst from a lens that is lit or lighting, be it in the same tick as the call,
    // or as the call's end has it go dark: once the lens is dark the call is long over, and
    // results that come then show nothing.
    result(r: ToolResult) {
      if (r.kind !== 'search') return;
      if (lit.up) kit.sparkle(aim, new Vector3(0, 0, 0.1), 10);
      lit.to(0, DARK_MS, EASE.io);
    },
    idle() {
      lit.to(0, DARK_MS, EASE.io);
    },
    clear() {
      lit.reset();
    },
    update(time) {
      now = time;
      glow();
      return lit.k > 0 && !kit.calm();
    },
  };
}
