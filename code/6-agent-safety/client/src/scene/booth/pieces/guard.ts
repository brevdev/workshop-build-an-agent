// The Supervisor: a small guard (mockup 13, 1539 to 1562) at its post outside the glass, on the
// pedestal's ledge beside the door, where the mockup's stood inside. It comes with the door, on
// the sandbox's second beat. It puts a hand up to stop a request, its badge red, and waves one
// through as the door flicks open; its badge glows amber while a request waits for the visitor
// (mockup 3686 to 3690). Unlike the mockup's it does not sway while nothing happens, so that an
// idle room draws nothing.
import { CapsuleGeometry, Group, Mesh, SphereGeometry, Vector3 } from 'three';
import { EASE } from '../../engine/tween';
import { at, blob, cyl, led, sph } from '../../helpers';
import { M } from '../../materials';
import { C, COL } from '../../palette';
import { GUARD_HOME } from '../layout';
import { dropIn, type Faller, type Kit, standStill, STOP_MS } from './beats';

// How long it waves a request through.
const WAVE_MS = 900;
// The point it is known by, just over its cap, where its sparks rise from as it lands.
const FOCUS = new Vector3(GUARD_HOME.x, GUARD_HOME.y + 0.95, GUARD_HOME.z);

export type Guard = {
  faller: Faller;
  // It drops in at its post; with calm motion it is there.
  arrive(): void;
  // At rest, at its post or not, as a snapshot draws it.
  rest(shown: boolean): void;
  // A request is stopped: its hand goes up, and comes down again STOP_MS on.
  stop(): void;
  // A request goes out through the door: it waves it on.
  wave(): void;
  // Shows its arms and its badge as they are now; `waiting`, while a request waits for the
  // visitor.
  paint(waiting: boolean): void;
};

export function buildGuard(kit: Kit): Guard {
  const { anim } = kit;
  const root = at(new Group(), GUARD_HOME.x, GUARD_HOME.y, GUARD_HOME.z);
  const body = new Group();
  body.name = 'guard';
  body.userData.pick = 'guard';
  body.rotation.y = GUARD_HOME.yaw;
  body.visible = false;
  const bob = new Group();
  body.add(bob);
  const badgeMat = led(C.green, 4);
  const footGeo = new CapsuleGeometry(0.05, 0.06, 4, 10);
  footGeo.rotateX(Math.PI / 2);
  bob.add(
    at(new Mesh(footGeo, M.black), -0.08, 0.05, 0.02),
    at(new Mesh(footGeo, M.black), 0.08, 0.05, 0.02),
  );
  bob.add(at(new Mesh(new CapsuleGeometry(0.16, 0.2, 8, 20), M.graphite), 0, 0.33, 0));
  const badge = cyl(0.035, 0.035, 0.012, badgeMat, 20);
  badge.name = 'guard:badge';
  badge.rotation.x = Math.PI / 2;
  badge.userData.noShadow = true;
  bob.add(at(badge, 0.06, 0.4, 0.158));
  bob.add(at(sph(0.165, M.white, 32, 20), 0, 0.66, 0));
  const eye = new SphereGeometry(0.022, 12, 8);
  bob.add(
    at(new Mesh(eye, M.black), -0.058, 0.67, 0.148),
    at(new Mesh(eye, M.black), 0.058, 0.67, 0.148),
  );
  // Its cap, with a green band and a brim. The cap's black is its own, its clearcoat soft: on
  // the shared one its flat top, as the guard leans to stop a request, mirrors a light into the
  // camera and blooms into a blob as wide as the head, which hides head and cap for as long as
  // the stop holds (the mockup's own remedy for a glossy top, 1288).
  const capMat = M.black.clone();
  capMat.clearcoat = 0.35;
  capMat.clearcoatRoughness = 0.55;
  bob.add(at(cyl(0.135, 0.15, 0.09, capMat, 28), 0, 0.81, -0.01));
  bob.add(at(cyl(0.152, 0.152, 0.03, M.green, 28), 0, 0.778, -0.01));
  const brim = cyl(0.13, 0.13, 0.016, capMat, 24);
  brim.scale.z = 0.75;
  bob.add(at(brim, 0, 0.77, 0.09));
  const armGeo = new CapsuleGeometry(0.045, 0.12, 4, 10);
  armGeo.translate(0, -0.09, 0);
  const armL = at(new Group(), -0.17, 0.42, 0);
  const armR = at(new Group(), 0.17, 0.42, 0);
  armL.name = 'guard:wave';
  armR.name = 'guard:hand';
  armL.add(new Mesh(armGeo, M.graphite));
  armR.add(new Mesh(armGeo, M.graphite));
  bob.add(armL, armR);
  const shadow = blob(0.6, 0.6, 0.45);
  shadow.visible = false;
  root.add(body, shadow);
  kit.root.add(root);

  const faller: Faller = {
    root,
    body,
    dropH: 2.2,
    squash: 1,
    dust: { radius: 0.8, n: 12 },
    blob: shadow,
  };
  // How far its hand is up, and how far through a wave it is, both 0 to 1.
  const g = { stop: 0, wave: 0 };
  // The owners of its stop and of its wave.
  const STOP = {};
  const WAVE = {};

  // Its hand goes up, or down: at once with calm motion.
  function hand(up: boolean): void {
    const stop = up ? 1 : 0;
    if (kit.calm()) g.stop = stop;
    else anim.to(g, { stop }, 320, { owner: STOP, ease: EASE.back(2) });
  }

  function rest(shown: boolean): void {
    standStill(kit, faller, shown);
    anim.cancel(STOP);
    anim.cancel(WAVE);
    g.stop = 0;
    g.wave = 0;
  }

  return {
    faller,
    arrive() {
      rest(true);
      if (!kit.calm()) dropIn(kit, faller, () => kit.fx.sparkle(FOCUS, 8));
    },
    rest,
    stop() {
      anim.cancel(STOP);
      hand(true);
      anim.after(STOP_MS, () => hand(false), STOP);
    },
    wave() {
      anim.cancel(WAVE);
      g.wave = 0;
      if (kit.calm()) return;
      anim.to(g, { wave: 1 }, WAVE_MS, { owner: WAVE, onDone: () => (g.wave = 0) });
    },
    paint(waiting) {
      armR.rotation.z = 0.2 + g.stop * 2.55;
      armR.rotation.x = -g.stop * 0.4;
      armL.rotation.z = -0.2 - 1.2 * Math.sin(g.wave * Math.PI);
      // It draws itself up as it stops one, and leans to it.
      bob.scale.setScalar(1 + 0.14 * g.stop);
      bob.rotation.x = -0.08 * g.stop;
      const stopping = g.stop > 0.5;
      badgeMat.emissive.copy(stopping ? COL.red : waiting ? COL.amber : COL.green);
      badgeMat.emissiveIntensity = stopping || waiting || g.wave > 0 ? 9 : 4;
    },
  };
}
