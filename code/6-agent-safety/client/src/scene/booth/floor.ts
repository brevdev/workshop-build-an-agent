// What the booth room stands on (mockup 13, 754–823): the leather mat on the desk, the pedestal
// with its plaque, the room's floor and the robot's rug. And the floor as the pointer finds it:
// the point of it under a ray, for a tool dragged onto it.
import {
  Color,
  ExtrudeGeometry,
  Group,
  Mesh,
  Plane,
  PlaneGeometry,
  type Ray,
  RepeatWrapping,
  type Texture,
  Vector3,
} from 'three';
import { at, blob, ctex, cv, cyl, phys, rbox, rrShape, std } from '../helpers';
import { M } from '../materials';
import { C } from '../palette';
import { CASE, FLOOR, FLOOR_EDGE, GY, PEDESTAL, ROBOT_HOME } from './layout';

const SANS = '"Helvetica Neue", Helvetica, Arial, sans-serif';

// The mat on the desk, in the scene's own frame: its top is GY up, where the world's frame
// begins. `env` is the world's reflections, which it takes at its own strength.
export function buildMat(env: Texture | null): Mesh {
  const shape = new ExtrudeGeometry(rrShape(19.5, 12.2, 0.6), {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.03,
    bevelSegments: 3,
    curveSegments: 12,
  });
  shape.rotateX(-Math.PI / 2);
  const mat = new Mesh(
    shape,
    std({ color: C.n1a, roughness: 0.9, envMap: env, envMapIntensity: 0.25 }),
  );
  mat.position.set(1.1, 0.008, 1.0);
  mat.receiveShadow = true;
  return mat;
}

// The pedestal's plaque: it names the agent, and once there is a sandbox, the sandbox.
export type Plaque = { draw(sandbox: string | null): void };

// The pedestal, in the world's frame: a recessed toe, a matte graphite block, its soft shadow on
// the mat, and a small museum plaque on its front.
export function buildPedestal(): { group: Group; plaque: Plaque } {
  const group = new Group();
  const { w, h, d } = PEDESTAL;
  group.add(at(rbox(w - 0.32, 0.1, d - 0.32, 0.03, M.toe), 0, 0.05, 0));
  group.add(at(rbox(w, h - 0.1, d, 0.07, M.ped, 6), 0, 0.1 + (h - 0.1) / 2, 0));
  group.add(at(blob(w + 1.4, d + 1.4, 0.7), 0, 0.004, 0));

  const [c, g] = cv(512, 128);
  const words = ctex(c);
  const draw = (sandbox: string | null) => {
    g.fillStyle = '#e6e6e6';
    g.fillRect(0, 0, 512, 128);
    g.fillStyle = '#111111';
    g.font = `700 40px ${SANS}`;
    g.fillText(sandbox === null ? 'YOUR AGENT' : 'OPENSHELL SANDBOX', 30, 58);
    g.fillStyle = '#444444';
    g.font = `500 26px ${SANS}`;
    g.fillText(
      sandbox === null ? 'A deep agent, with no OpenShell' : `${sandbox}  ·  one agent, one room`,
      30,
      100,
    );
    words.needsUpdate = true;
  };
  draw(null);
  const plate = rbox(
    1.3,
    0.32,
    0.03,
    0.012,
    phys({ color: C.ncc, metalness: 0.7, roughness: 0.3 }),
  );
  group.add(at(plate, -2.3, 0.52, d / 2 + 0.012));
  const face = new Mesh(
    new PlaneGeometry(1.24, 0.28),
    std({ map: words, roughness: 0.35, metalness: 0.4 }),
  );
  face.userData.noShadow = true;
  group.add(at(face, -2.3, 0.52, d / 2 + 0.0285));
  return { group, plaque: { draw } };
}

// The room's floor and the robot's rug, in the world's frame: the slab first, light grey boards
// drawn on a canvas, a little inside the glass's base; then the rug at the robot's home, green
// rings on a deep green felt.
export function buildFloor(): Group {
  const group = new Group();
  const [c, g] = cv(512, 512);
  g.fillStyle = '#aaaaaa';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9; i++) {
    const y = i * 64;
    g.fillStyle = i % 2 ? 'rgba(0,0,0,0)' : 'rgba(0,0,0,.05)';
    g.fillRect(0, y, 512, 64);
    g.fillStyle = '#888888';
    g.fillRect(0, y, 512, 2);
    const off = (i * 173) % 512;
    g.fillRect(off, y, 2, 64);
    g.fillRect((off + 256) % 512, y, 2, 64);
  }
  const boards = ctex(c);
  boards.wrapS = RepeatWrapping;
  boards.wrapT = RepeatWrapping;
  boards.repeat.set(1.9, 1.3);
  const slab = rbox(
    CASE.w - 0.14,
    0.05,
    CASE.d - 0.14,
    0.02,
    std({ map: boards, roughness: 0.62 }),
  );
  group.add(at(slab, 0, FLOOR - 0.025, 0));

  const [rc, r] = cv(512, 512);
  r.fillStyle = C.g700;
  r.fillRect(0, 0, 512, 512);
  const ring = (radius: number, width: number, colour: string) => {
    r.strokeStyle = colour;
    r.lineWidth = width;
    r.beginPath();
    r.arc(256, 256, radius, 0, Math.PI * 2);
    r.stroke();
  };
  ring(236, 26, C.g600);
  ring(200, 6, C.green);
  ring(120, 4, C.g600);
  ring(60, 4, C.g600);
  const felt = phys({
    map: ctex(rc),
    roughness: 0.95,
    sheen: 1,
    sheenColor: new Color(C.g400),
    sheenRoughness: 0.5,
  });
  const rug = cyl(1.05, 1.05, 0.025, felt, 64);
  rug.scale.z = 0.8;
  group.add(at(rug, ROBOT_HOME.x, FLOOR + 0.0125, ROBOT_HOME.z));
  return group;
}

// The floor's top, in the scene's frame: level, GY + FLOOR up.
const TOP = new Plane(new Vector3(0, 1, 0), -(GY + FLOOR));
const met = new Vector3();

// The point of the room's floor that a ray in the scene's frame meets, in the room's frame (x to
// the door's side, z toward the front), or null: where the ray never comes down to the floor's
// level, or meets it past the floor's edge.
export function floorPoint(ray: Ray): { x: number; z: number } | null {
  if (ray.intersectPlane(TOP, met) === null) return null;
  if (Math.abs(met.x) > FLOOR_EDGE.x || Math.abs(met.z) > FLOOR_EDGE.z) return null;
  return { x: met.x, z: met.z };
}
