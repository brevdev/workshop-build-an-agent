// The audit log: a camera on the glass's front-left top corner (mockup 13, 1893–1913), looking
// across the room toward the robot and the door, big enough to read as a camera from the booth.
// It turns toward each request it records, and its light blinks (mockup 3727–3734). Unlike the
// mockup's it does not pan while nothing happens, so that an idle room draws nothing.
import { CircleGeometry, Group, Mesh, TorusGeometry, Vector3 } from 'three';
import { EASE } from '../../engine/tween';
import { at, cyl, led, phys, rbox, sph } from '../../helpers';
import { M } from '../../materials';
import { C } from '../../palette';
import { AUDIT_CAM, CASE } from '../layout';
import { dropIn, type Faller, type Kit, standStill } from './beats';

// The way its head faces at rest, round from the front: across the room, so that it is seen side
// on.
const BASE_YAW = 1.95;
// How long it looks at a request, and how long its light takes to dim after one.
const LOOK_MS = 1700;
const FLASH_MS = 625;
// The point it is known by, where its sparks rise from as it comes on.
const FOCUS = new Vector3(-CASE.w / 2, CASE.y + CASE.h + 0.5, CASE.d / 2);

export type AuditCam = {
  faller: Faller;
  // It clicks onto the glass's corner and its light comes on; with calm motion it is there.
  arrive(): void;
  // At rest, on the corner or not, as a snapshot draws it.
  rest(shown: boolean): void;
  // It records a request at `to`, a point in the part's frame: it turns to it, and its light
  // blinks.
  record(to: Vector3): void;
  // Shows its lights as they are now.
  paint(): void;
};

export function buildAuditCam(kit: Kit): AuditCam {
  const { anim } = kit;
  const ledMat = led(C.green, 0);
  const lensMat = phys({
    color: C.n0d,
    roughness: 0.06,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    emissive: C.green,
    emissiveIntensity: 0,
  });
  const root = at(new Group(), AUDIT_CAM.x, AUDIT_CAM.y, AUDIT_CAM.z);
  const body = new Group();
  body.name = 'auditCam';
  body.userData.pick = 'camera';
  body.visible = false;
  root.add(body);
  kit.root.add(root);
  const cam = new Group();
  cam.scale.setScalar(AUDIT_CAM.s);
  body.add(cam);
  // The clamp on the corner, and the post.
  cam.add(at(rbox(0.24, 0.045, 0.24, 0.016, M.graphite), 0, 0.022, 0));
  cam.add(at(cyl(0.025, 0.028, 0.26, M.graphite, 12), 0, 0.17, 0));
  const head = at(new Group(), 0, 0.32, 0);
  head.name = 'auditCam:head';
  head.rotation.y = BASE_YAW;
  cam.add(head);
  // It looks down into the room: the housing, its little hood, the lens in its ring, the light.
  const tilt = new Group();
  tilt.rotation.x = 0.46;
  head.add(tilt);
  tilt.add(at(rbox(0.22, 0.19, 0.42, 0.075, M.white, 4), 0, 0, 0.09));
  tilt.add(at(rbox(0.26, 0.03, 0.47, 0.013, M.soft), 0, 0.11, 0.11));
  const barrel = cyl(0.075, 0.075, 0.05, M.graphite, 28);
  barrel.rotation.x = Math.PI / 2;
  tilt.add(at(barrel, 0, -0.005, 0.31));
  const lens = new Mesh(new CircleGeometry(0.058, 28), lensMat);
  lens.userData.noShadow = true;
  tilt.add(at(lens, 0, -0.005, 0.3355));
  tilt.add(at(new Mesh(new TorusGeometry(0.062, 0.01, 8, 28), M.green), 0, -0.005, 0.336));
  const lamp = sph(0.018, ledMat, 10, 8);
  lamp.name = 'auditCam:led';
  lamp.userData.noShadow = true;
  tilt.add(at(lamp, 0.08, 0.05, 0.305));

  const faller: Faller = {
    root,
    body,
    dropH: 0.6,
    squash: 0.5,
    dust: { radius: 0.8, n: 12 },
    blob: null,
  };
  // Whether it records, and how bright the blink over its own light is, 1 to 0.
  let on = false;
  const flash = { k: 0 };
  // The owners of its blink and of its look.
  const FLASH = {};
  const LOOK = {};
  const at0 = new Vector3();

  function blink(): void {
    anim.cancel(FLASH);
    flash.k = 1;
    anim.to(flash, { k: 0 }, FLASH_MS, { owner: FLASH });
  }

  function rest(shown: boolean): void {
    standStill(kit, faller, shown);
    anim.cancel(FLASH);
    anim.cancel(LOOK);
    on = shown;
    flash.k = 0;
    head.rotation.y = BASE_YAW;
  }

  return {
    faller,
    arrive() {
      rest(true);
      if (kit.calm()) return;
      on = false;
      dropIn(kit, faller, () => {
        on = true;
        blink();
        kit.fx.sparkle(FOCUS, 8);
      });
    },
    rest,
    record(to) {
      if (!on) return;
      blink();
      // Its light says it; with calm motion its head stays as it is.
      if (kit.calm()) return;
      anim.cancel(LOOK);
      at0.copy(root.position);
      at0.y += head.position.y * AUDIT_CAM.s;
      const yaw = Math.atan2(to.x - at0.x, to.z - at0.z);
      anim.to(head.rotation, { y: yaw }, 600, { owner: LOOK, ease: EASE.outC });
      anim.after(
        LOOK_MS,
        () => anim.to(head.rotation, { y: BASE_YAW }, 900, { owner: LOOK, ease: EASE.io }),
        LOOK,
      );
    },
    paint() {
      ledMat.emissiveIntensity = on ? 4 + 8 * flash.k : 0;
      lensMat.emissiveIntensity = on ? 0.25 + 1.6 * flash.k : 0;
    },
  };
}
