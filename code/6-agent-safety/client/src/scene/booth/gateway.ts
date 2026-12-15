// The Gateway: a small server tower outside, at the back on the door's side, with its name on a
// board over it, turned to face the camera (mockup 13, 1586 to 1608). OpenShell's control plane:
// it comes with OpenShell, dropped in on the sandbox's fourth beat, and is not in the room before
// the sandbox is. Its lights stay steady: nothing here moves while nothing happens.
import { CylinderGeometry, Group, type Material, Mesh, TorusGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Tweens } from '../engine/tween';
import { at, blob, cyl, led, phys, rbox, rgeo } from '../helpers';
import { M } from '../materials';
import { C } from '../palette';
import { decal, labelTex, SANS } from '../room/decals';
import type { Particles } from '../room/particles';
import { dropIn, standStill } from './drop';
import { GATEWAY } from './layout';

// Where the Gateway's name stands, over its board: in its own frame.
export const GATEWAY_TOP = new Vector3(0, 2.0, 0);

// How high it drops from, and how wide its puff of dust is as it lands.
const DROP = { from: 2.8, puff: 1.0 };

export type Gateway = {
  group: Group;
  // Its own materials, which the transparent list moves as they are (outside.ts).
  own: Material[];
  placed(): boolean;
  // Shows it standing there, or not, at once and at rest: a snapshot. One that stood already
  // is left as it stands, but for a drop that still ran, which ends.
  set(placed: boolean): void;
  // Its drop stopped where it is, for good.
  stop(): void;
  // It drops in from above and lands in a puff of dust; with calm motion it is there.
  drop(): void;
};

// `fx` draws in the frame the Gateway stands in; `calm` is calm motion.
export function buildGateway(tweens: Tweens, fx: Particles, calm: () => boolean): Gateway {
  const root = at(new Group(), GATEWAY.x, GATEWAY.y, GATEWAY.z);
  root.rotation.y = GATEWAY.yaw;
  // What falls as it drops in: the tower with its name board.
  const group = new Group();
  group.name = 'gateway-body';
  root.add(group);
  const shell = phys({
    color: C.n24,
    roughness: 0.5,
    metalness: 0.2,
    clearcoat: 0.35,
    clearcoatRoughness: 0.55,
  });
  group.add(at(rbox(0.78, 1.5, 1.0, 0.07, shell, 5), 0, 0.78, 0));
  group.add(at(rbox(0.64, 1.3, 0.04, 0.02, M.dark), 0, 0.8, 0.5));
  const vents = [];
  for (let i = 0; i < 9; i++) {
    const vent = rgeo(0.46, 0.034, 0.02, 0.009);
    vent.translate(0, 0.34 + i * 0.075, 0.52);
    vents.push(vent);
  }
  group.add(new Mesh(mergeGeometries(vents), M.black));
  const lampMat = led(C.green, 12);
  const lamp = rbox(0.14, 0.036, 0.02, 0.01, lampMat);
  lamp.userData.noShadow = true;
  group.add(at(lamp, -0.12, 1.32, 0.525));
  group.add(at(rbox(0.06, 0.036, 0.02, 0.01, led(C.green, 4)), 0.04, 1.32, 0.525));
  group.add(at(new Mesh(new TorusGeometry(0.045, 0.01, 8, 24), M.chrome), 0.17, 1.32, 0.525));
  const feet = [];
  for (const [x, z] of [
    [-0.3, -0.4],
    [0.3, -0.4],
    [-0.3, 0.4],
    [0.3, 0.4],
  ]) {
    const foot = new CylinderGeometry(0.045, 0.045, 0.03, 12);
    foot.translate(x, 0.015, z);
    feet.push(foot);
  }
  group.add(new Mesh(mergeGeometries(feet), M.rubber));

  // Its name board on top, on two posts.
  const name = labelTex(512, 128, (g, w, h) => {
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.roundRect(0, 0, w, h, 18);
    g.fill();
    g.fillStyle = C.green;
    g.fillRect(0, h - 16, w, 16);
    g.fillStyle = '#111111';
    g.font = `800 78px ${SANS}`;
    g.textAlign = 'center';
    g.fillText('GATEWAY', w / 2, 82);
  });
  const board = at(new Group(), 0, 1.53, 0);
  board.rotation.y = 1.1;
  group.add(board);
  for (const x of [-0.3, 0.3]) board.add(at(cyl(0.015, 0.015, 0.16, M.graphite, 8), x, 0.08, 0));
  board.add(at(rbox(1.1, 0.29, 0.03, 0.012, M.white), 0, 0.3, 0));
  board.add(at(decal(1.08, 0.27, name), 0, 0.3, 0.0155));

  const shadow = blob(1.5, 1.7, 0.6);
  root.add(shadow);

  let placed = false;
  // The owner of its drop.
  const falling = {};

  // Where it rests, square and still, shown or not.
  function rest(shown: boolean): void {
    tweens.cancel(falling);
    placed = shown;
    root.visible = shown;
    standStill({ body: group, shadow });
  }
  rest(false);

  return {
    group: root,
    own: [shell, lampMat],
    placed: () => placed,
    set: rest,
    stop() {
      tweens.cancel(falling);
    },
    drop() {
      rest(true);
      if (calm()) return;
      dropIn(tweens, fx, falling, { body: group, shadow }, {
        from: DROP.from,
        at: root.position,
        puff: DROP.puff,
      });
    },
  };
}
