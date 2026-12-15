// The lamp over the door, the fifth piece, which the mockup has not: a small amber lens lying
// across a bracket on the top of the door's frame, with a soft glow round it. It is not there
// before the visitor decides at the door. In, it glows a steady low amber; while a request waits
// for the visitor it pulses, and the mockup's amber light at the door with it (3666). The door's
// ring and its rattle take the same look from the part (door.ts).
import {
  AdditiveBlending,
  CapsuleGeometry,
  Color,
  Group,
  Mesh,
  PointLight,
  Sprite,
  SpriteMaterial,
  Vector3,
} from 'three';
import type { BoothRoomState } from '../../commands';
import { EASE } from '../../engine/tween';
import { at, led, rbox, softTex } from '../../helpers';
import { M } from '../../materials';
import { C } from '../../palette';
import { DOOR } from '../layout';
import { type Kit, waitPulse } from './beats';
import { DOOR_FRAME_TOP } from './door';
import type { Glass } from './glass';

export type LampLook = BoothRoomState['lamp'];

// Its steady glow once it is in, and how far it rises out of the frame as it comes.
const IDLE = 2.2;
const RISE = 0.12;

export type Lamp = {
  // Whether the lamp is over the door.
  shown(): boolean;
  look(): LampLook;
  // It rises over the frame and lights; with calm motion it is there, lit.
  arrive(): void;
  // At rest, as a snapshot draws it: there or not, at its look.
  rest(look: LampLook, shown: boolean): void;
  set(look: LampLook): void;
  // The point it is known by, in the scene's frame.
  nameAt(out: Vector3): Vector3;
  // True while it pulses, as a request waits.
  pulsing(): boolean;
  // Shows the lens, its glow and the light at the door as they are at `now`.
  paint(now: number): void;
};

export function buildLamp(kit: Kit, glass: Glass): Lamp {
  const { anim } = kit;
  const group = at(new Group(), -DOOR.z, DOOR_FRAME_TOP, 0.02);
  group.name = 'lamp';
  group.userData.pick = 'lamp';
  group.visible = false;
  glass.face.add(group);
  group.add(at(rbox(0.36, 0.036, 0.13, 0.014, M.graphite), 0, 0.018, 0));
  const lensMat = led(C.amber, 0);
  const lens = new Mesh(new CapsuleGeometry(0.042, 0.2, 6, 16), lensMat);
  lens.name = 'lamp:lens';
  lens.rotation.z = Math.PI / 2;
  lens.userData.noShadow = true;
  group.add(at(lens, 0, 0.078, 0));
  for (const x of [-0.156, 0.156]) {
    group.add(at(rbox(0.032, 0.1, 0.1, 0.012, M.graphite), x, 0.068, 0));
  }
  const halo = new Sprite(
    new SpriteMaterial({
      map: softTex(),
      color: new Color(C.amber).multiplyScalar(1.4),
      transparent: true,
      opacity: 0,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  );
  halo.scale.setScalar(0.8);
  halo.renderOrder = 9;
  halo.visible = false;
  // A glow is no thing to point at.
  halo.raycast = () => {};
  group.add(at(halo, 0, 0.078, 0.03));
  const spark = new Color(C.amber).multiplyScalar(6);

  // The light at the door while a request waits. It is never added or taken away, only dimmed,
  // as three compiles the number of lights into every material.
  const light = at(new PointLight(C.amber, 0, 5, 1.5), 3.45, 2.0, 0.45);
  light.name = 'light:amber';
  kit.root.add(light);

  let look: LampLook = 'off';
  // The flare as it lights.
  const lit = { k: 0 };
  // The owner of its rise.
  const RISING = {};

  function stand(shown: boolean): void {
    group.visible = shown;
    group.position.y = DOOR_FRAME_TOP;
    group.scale.setScalar(1);
    lit.k = 0;
  }

  return {
    shown: () => group.visible,
    look: () => look,
    arrive() {
      anim.cancel(RISING);
      stand(true);
      if (look === 'off') look = 'idle';
      if (kit.calm()) return;
      group.scale.setScalar(0.01);
      group.position.y = DOOR_FRAME_TOP - RISE;
      anim.to({}, {}, 520, {
        owner: RISING,
        ease: EASE.back(2.2),
        onUpdate: (e) => {
          group.scale.setScalar(Math.max(0.01, e));
          group.position.y = DOOR_FRAME_TOP - RISE * (1 - e);
        },
        onDone: () => {
          stand(true);
          kit.fx.sparkle(kit.root.worldToLocal(lens.getWorldPosition(new Vector3())), 8, spark);
          lit.k = 1;
          anim.to(lit, { k: 0 }, 700, { owner: RISING, ease: EASE.outQ });
        },
      });
    },
    rest(next, shown) {
      anim.cancel(RISING);
      stand(shown);
      look = next;
    },
    set(next) {
      look = next;
      // A lamp told to light is there to light, whether or not its piece was seen going in.
      if (next !== 'off' && !group.visible) stand(true);
    },
    nameAt(out) {
      lens.getWorldPosition(out);
      out.y += 0.12;
      return out;
    },
    pulsing: () => look === 'amber' && !kit.calm(),
    paint(now) {
      const pulse = kit.calm() ? 0.5 : waitPulse(now);
      const amber = look === 'amber';
      lensMat.emissiveIntensity = look === 'off' ? 0 : amber ? 5 + 7 * pulse : IDLE + 7 * lit.k;
      halo.material.opacity = look === 'off' ? 0 : amber ? 0.3 + 0.35 * pulse : 0.14 + 0.4 * lit.k;
      halo.visible = halo.material.opacity > 0.01;
      light.intensity = amber && group.visible ? 1.5 + 3 * pulse : 0;
    },
  };
}
