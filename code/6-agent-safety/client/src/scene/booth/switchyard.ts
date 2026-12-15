// NVIDIA Switchyard: a little rail-yard switch inside the glass, at the robot's left, as the live
// page stands it (mockup 13, 1787–1845; live-adapter.js 355–385): it runs in the sandbox beside
// the agent, and picks a model for each call. One lit track comes in; the switch point sends each
// call on, straight on to the mast, for the cloud, or round toward the front, for the Spark. A
// little semaphore arm with a lamp flips toward the model it picked, and a name board stands at
// its back. The mockup's cable to the Spark and its dotted link to the cloud are gone, as on the
// live page: the lanes leave by the door. Unlike the mockup's its lit track does not shimmer, so
// that a room at rest draws nothing; and its lights glow calmly and steadily, where the mockup's
// and the live page's flashed, which a visitor found too bright and distracting (GLOW).
import {
  CapsuleGeometry,
  Group,
  Mesh,
  type MeshStandardMaterial,
  TorusGeometry,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { at, blob, cyl, led, lerp, rbox, rgeo, sph } from '../helpers';
import { M } from '../materials';
import { C } from '../palette';
import { decal, labelTex } from '../room/decals';
import { SWITCHYARD_AT } from './layout';

// Where Switchyard's name stands, over it: in its own frame.
export const SWITCHYARD_TOP = new Vector3(0, 0.5, 0);

// The model a call goes to, by where it runs.
export type Lane = 'spark' | 'cloud';

// How high the tracks lie over its foot.
const TY = 0.11;
// The arm's turn toward each model, down to the Spark and up to the cloud, the kick a pick gives
// it, and its spring: how hard it pulls and how much it is damped.
const ARM = { spark: -0.6, cloud: 0.6, kick: 3, pull: 90, damp: 11 };
// The blade's turn toward the Spark's way, and how quickly it gets there, a second.
const BLADE = { spark: -0.785, rate: 12 };
// How brightly its lights glow, as their emissive intensity: the track in, each way out, the way
// to the model it picked, the blade and the lamp. Steady, and every one well under what the
// scene's bloom takes up (engine/renderer.ts: brighter than 2.5, which this green reaches at an
// intensity of about 7), so that none flares over the room or blinks in the corner of the eye.
// What shows which way a call went is the arm, the blade, and the way to the model picked, the
// brighter of the two. A pick swells that way and the lamp a little (`swell`), once, and the
// swell dies down slowly: a gentle change, and the only one.
const GLOW = { in: 2.2, way: 1.2, picked: 3.6, blade: 2.2, lamp: 3, swell: 0.8 };
// How quickly a swell dies, a second.
const SWELL_FADE = 0.7;
// Close enough to where it points: it is there, and stops.
const NEAR = 1e-3;

export type Switchyard = {
  // Where it stands; in it the switch itself, which drops in as it comes, and its soft shadow.
  group: Group;
  body: Group;
  shadow: Mesh;
  // Shows it at rest, or not, with the ways out to the homes there are lit, and nothing picked:
  // a snapshot.
  set(on: boolean, homes: { spark: boolean; cloud: boolean }): void;
  // The homes there are now: the ways out to them light, and its arm swings to where it points.
  // What it picked stays picked.
  homes(homes: { spark: boolean; cloud: boolean }): void;
  // It picks a model: its arm kicks toward it and swings there, and the way to it is the
  // brighter from now on, with a little swell that dies down. The model it already points at:
  // the swell alone.
  choose(lane: Lane): void;
  // The way to the model it picked and its lamp swell at least `k`, 0 to 1, and die down.
  swell(k: number): void;
  // Moves its arm, its blade and its swell on `dt` ms. True while any still moves.
  update(dt: number): boolean;
  // Its arm and its blade where they point, and its swell over, at once.
  settle(): void;
};

// `calm` is calm motion: its arm is where it points at once, and nothing swells.
export function buildSwitchyard(calm: () => boolean): Switchyard {
  const group = at(new Group(), SWITCHYARD_AT.x, SWITCHYARD_AT.y, SWITCHYARD_AT.z);
  group.rotation.y = SWITCHYARD_AT.yaw;
  group.scale.setScalar(SWITCHYARD_AT.s);
  const body = new Group();
  body.name = 'switchyard-body';
  const lights = {
    in: led(C.green, 0),
    spark: led(C.green, 0),
    cloud: led(C.green, 0),
    blade: led(C.green, 0),
    lamp: led(C.green, 0),
  };

  // The plinth, light so that it reads on the floor, and the bed the tracks lie on.
  body.add(at(rbox(0.9, 0.09, 0.5, 0.035, M.soft, 5), 0, 0.045, 0));
  body.add(at(rbox(0.84, 0.022, 0.44, 0.01, M.dark), 0, 0.1, 0));
  // A track: ties, two rails, and a lit strip between them.
  const track = (x0: number, z0: number, x1: number, z1: number, lit: MeshStandardMaterial) => {
    const [dx, dz] = [x1 - x0, z1 - z0];
    const length = Math.hypot(dx, dz);
    const g = at(new Group(), (x0 + x1) / 2, TY, (z0 + z1) / 2);
    g.rotation.y = Math.atan2(-dz, dx);
    const ties = [];
    const n = Math.max(2, Math.round(length / 0.07));
    for (let i = 0; i < n; i++) {
      const tie = rgeo(0.026, 0.012, 0.13, 0.004);
      tie.translate(-length / 2 + ((i + 0.5) * length) / n, 0.006, 0);
      ties.push(tie);
    }
    g.add(new Mesh(mergeGeometries(ties), M.graphite));
    for (const side of [-1, 1]) {
      g.add(at(rbox(length, 0.018, 0.014, 0.005, M.chrome), 0, 0.021, side * 0.042));
    }
    const strip = rbox(Math.max(0.02, length - 0.02), 0.01, 0.044, 0.005, lit);
    strip.userData.noShadow = true;
    g.add(at(strip, 0, 0.017, 0));
    body.add(g);
  };
  track(-0.42, 0, -0.1, 0, lights.in);
  track(0.07, 0, 0.36, 0, lights.cloud);
  track(0.0, 0.1, 0.1, 0.235, lights.spark);

  // The switch point: a lit blade that swings between the two ways out.
  const blade = at(new Group(), -0.1, TY + 0.026, 0);
  body.add(blade);
  blade.add(at(cyl(0.03, 0.03, 0.012, M.chrome, 20), 0, -0.004, 0));
  const tongue = rbox(0.17, 0.016, 0.036, 0.007, lights.blade);
  tongue.userData.noShadow = true;
  blade.add(at(tongue, 0.085, 0.004, 0));

  // The mast at the end of the straight track, for the cloud.
  body.add(at(cyl(0.018, 0.022, 0.28, M.graphite, 12), 0.395, TY + 0.14, 0));
  const ring = new Mesh(new TorusGeometry(0.042, 0.012, 8, 24), lights.cloud);
  ring.rotation.x = Math.PI / 2;
  ring.userData.noShadow = true;
  body.add(at(ring, 0.395, TY + 0.29, 0));
  body.add(at(sph(0.026, M.chrome, 14, 10), 0.395, TY + 0.29, 0));

  // The mouth the calls come in by, and the socket at the end of the Spark's way.
  const mouth = cyl(0.045, 0.045, 0.06, M.chrome, 18);
  mouth.rotation.z = Math.PI / 2;
  body.add(at(mouth, -0.47, 0.075, 0));
  const socket = cyl(0.034, 0.034, 0.05, M.chrome, 16);
  socket.rotation.x = Math.PI / 2;
  body.add(at(socket, 0.1, 0.07, 0.26));

  // The lever: a semaphore whose arm and lamp point at the model it picked.
  body.add(at(cyl(0.016, 0.02, 0.28, M.white, 12), -0.27, 0.09 + 0.14, 0.17));
  const arm = at(new Group(), -0.27, 0.38, 0.19);
  arm.name = 'switchyard-arm';
  body.add(arm);
  const hub = cyl(0.03, 0.03, 0.03, M.chrome, 16);
  hub.rotation.x = Math.PI / 2;
  arm.add(hub);
  const bar = new CapsuleGeometry(0.021, 0.19, 4, 10);
  bar.rotateZ(Math.PI / 2);
  bar.translate(0.125, 0, 0);
  arm.add(new Mesh(bar, M.white));
  const lamp = sph(0.05, lights.lamp, 16, 12);
  lamp.userData.noShadow = true;
  arm.add(at(lamp, 0.25, 0, 0));

  // The board at the back: white, with a green bar along its foot. The demo wrote the switch's
  // name on it; the lab's room never stands the switch in, and the board says nothing.
  const name = labelTex(640, 112, (g, w, h) => {
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.roundRect(0, 0, w, h, 16);
    g.fill();
    g.fillStyle = C.green;
    g.fillRect(0, h - 14, w, 14);
  });
  const board = at(new Group(), -0.06, 0.09, -0.21);
  body.add(board);
  for (const x of [-0.3, 0.3]) board.add(at(cyl(0.012, 0.012, 0.22, M.graphite, 8), x, 0.11, 0));
  board.add(at(rbox(0.82, 0.15, 0.022, 0.01, M.white), 0, 0.28, 0));
  board.add(at(decal(0.8, 0.14, name), 0, 0.28, 0.0115));

  const shadow = at(blob(1.3, 0.85, 0.5), 0, 0.006, 0);
  group.add(body, shadow);

  let on = false;
  let homes = { spark: false, cloud: false };
  // The model it last picked, the arm's turn and its speed, the blade's turn, and the swell.
  let picked: Lane | null = null;
  const state = { arm: 0, speed: 0, blade: 0, swell: 0 };

  // Where the lever points: at the model it picked while that model is in, else at the Spark's,
  // else at the cloud's.
  function lever(): Lane | null {
    if (!on) return null;
    if (picked !== null && homes[picked]) return picked;
    return homes.spark ? 'spark' : homes.cloud ? 'cloud' : null;
  }
  const armTo = () => {
    const to = lever();
    return to === null ? 0 : ARM[to];
  };
  const bladeTo = () => (lever() === 'spark' ? BLADE.spark : 0);

  // Its lights: the track in; each way out while its model is in, brighter for the one picked;
  // the blade and the lamp. Only the way picked and the lamp swell.
  function show(): void {
    const more = GLOW.swell * state.swell;
    const way = (lane: Lane) => {
      if (!on || !homes[lane]) return 0;
      return picked === lane ? GLOW.picked + more : GLOW.way;
    };
    lights.in.emissiveIntensity = on ? GLOW.in : 0;
    lights.spark.emissiveIntensity = way('spark');
    lights.cloud.emissiveIntensity = way('cloud');
    lights.blade.emissiveIntensity = on ? GLOW.blade : 0;
    lights.lamp.emissiveIntensity = on ? GLOW.lamp + more : 0;
    arm.rotation.z = state.arm;
    blade.rotation.y = state.blade;
  }

  function settle(): void {
    state.arm = armTo();
    state.speed = 0;
    state.blade = bladeTo();
    state.swell = 0;
    show();
  }

  return {
    group,
    body,
    shadow,
    set(shown, standing) {
      on = shown;
      homes = { ...standing };
      picked = null;
      group.visible = shown;
      settle();
    },
    homes(standing) {
      homes = { ...standing };
      if (calm()) settle();
      else show();
    },
    choose(lane) {
      if (!on) return;
      const again = lane === picked;
      picked = lane;
      if (calm()) {
        settle();
        return;
      }
      state.swell = 1;
      if (!again) state.speed += lane === 'spark' ? -ARM.kick : ARM.kick;
      show();
    },
    swell(k) {
      if (!on || calm()) return;
      state.swell = Math.max(state.swell, k);
      show();
    },
    update(dt) {
      if (!on) return false;
      const s = dt / 1000;
      const [armAt, bladeAt] = [armTo(), bladeTo()];
      state.swell = Math.max(0, state.swell - s * SWELL_FADE);
      // The arm, on its spring; the blade follows.
      state.speed += ((armAt - state.arm) * ARM.pull - state.speed * ARM.damp) * s;
      state.arm += state.speed * s;
      state.blade = lerp(state.blade, bladeAt, 1 - Math.exp(-s * BLADE.rate));
      const swinging = Math.abs(armAt - state.arm) > NEAR || Math.abs(state.speed) > NEAR;
      const turning = Math.abs(bladeAt - state.blade) > NEAR;
      if (!swinging) {
        state.arm = armAt;
        state.speed = 0;
      }
      if (!turning) state.blade = bladeAt;
      show();
      return swinging || turning || state.swell > 0;
    },
    settle,
  };
}
