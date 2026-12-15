// The door, the one way out of the glass (mockup 13, 1507 to 1524): a graphite frame in the pane
// on the door's side, a ring of light round it, and a glass leaf hinged at its back edge that
// swings outward. It is the sandbox's: it is cut on the sandbox's second beat, as the guard comes
// to stand at it, and falls into its place (doorShow, 2883). Its ring says what is at the door
// (3657 to 3667): idle green; bright green as a request goes through and the leaf flicks open
// (doorFlick, 3123); red a moment for one stopped; amber while one waits for the visitor, the
// door rattling in its frame. Whether one waits is the lamp's to say (lamp.ts): the part tells
// the door.
import {
  CapsuleGeometry,
  CatmullRomCurve3,
  ExtrudeGeometry,
  Group,
  Mesh,
  Path,
  PointLight,
  TubeGeometry,
  Vector3,
} from 'three';
import { type Ease, EASE } from '../../engine/tween';
import { at, cyl, rrLoop, rrShape, std } from '../../helpers';
import { M } from '../../materials';
import { C, COL } from '../../palette';
import { CASE, DOOR } from '../layout';
import { type Kit, STOP_MS, waitPulse } from './beats';
import type { Glass } from './glass';

// The ring round the door: dark where there is no door, as before the sandbox, else idle; green
// as a request goes through, red when one is stopped, amber while one waits for the visitor.
type RingLook = 'off' | 'idle' | 'green' | 'red' | 'amber';

// What the ring shows: the moment's look while it lasts, over the waiting's.
function ringOf(present: boolean, moment: 'green' | 'red' | null, waiting: boolean): RingLook {
  if (!present) return 'off';
  if (moment !== null) return moment;
  return waiting ? 'amber' : 'idle';
}

// The door's middle, in the part's frame (the mockup's DOOR_PT); where its name stands, over it;
// and where the approval card meets it, beside it toward the back (the mockup's DOOR_ANCHOR).
export const DOOR_PT = new Vector3(CASE.w / 2, CASE.y + DOOR.cy, DOOR.z);
export const DOOR_NAME_AT = DOOR_PT.clone().setY(DOOR_PT.y + 0.55);
export const DOOR_CARD_AT = new Vector3(
  CASE.w / 2 + 0.12,
  CASE.y + DOOR.cy + 0.12,
  DOOR.z - DOOR.w / 2 - 0.14,
);

// How high the door falls from as it is cut, and how far its leaf flicks open, in radians.
const FALL = 1.5;
const OPEN = 0.85;
// A request going out: the leaf stands open this long before it shuts.
const OPEN_MS = 780;
// A request stopped: how red the ring and its light start, and how fast they fade, a second.
const RED = 1.3;
const RED_FADE = 0.6;
// A request waiting: the door rattles for `rattle` ms in every `every`.
const KNOCK = { every: 1600, rattle: 500 };
// The top of the door's frame, in the pane's frame: where the lamp stands.
export const DOOR_FRAME_TOP = DOOR.cy + (DOOR.h + 0.22) / 2 + 0.02;

export type Door = {
  // What falls in as the door is cut: its frame, ring and leaf. The plates hang in it.
  group: Group;
  present(): boolean;
  // The door is cut in the glass and falls into its place; with calm motion it is there.
  arrive(): void;
  // At rest, there or not, as a snapshot draws it.
  rest(present: boolean): void;
  // A request goes through: the leaf flicks open and shut, the ring green meanwhile.
  flick(): void;
  // A request is stopped: the ring turns red for STOP_MS.
  deny(): void;
  // Moves the leaf's rattle to `now` in ms: true while the door rattles, as a request waits for
  // the visitor (`waiting`).
  update(now: number, waiting: boolean): boolean;
  // Shows the leaf, the ring and its red light as they are at `now`; `glow` is the sandbox's, 0
  // to 1, which the ring takes too.
  paint(now: number, glow: number, waiting: boolean): void;
};

export function buildDoor(kit: Kit, glass: Glass): Door {
  const { anim } = kit;
  const group = new Group();
  group.name = 'door';
  group.userData.pick = 'door';
  group.visible = false;
  glass.face.add(group);

  const fs = rrShape(DOOR.w + 0.22, DOOR.h + 0.22, 0.29, -DOOR.z, DOOR.cy);
  fs.holes.push(rrShape(DOOR.w, DOOR.h, 0.2, -DOOR.z, DOOR.cy, Path));
  const fg = new ExtrudeGeometry(fs, {
    depth: 0.12,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 3,
    curveSegments: 14,
  });
  fg.translate(0, 0, -0.06);
  group.add(new Mesh(fg, M.graphite));
  const ringMat = std({ color: C.n11, emissive: C.green, emissiveIntensity: 0, roughness: 0.3 });
  const loop = rrLoop(DOOR.w + 0.11, DOOR.h + 0.11, 0.245, 0.04).map(
    ([u, v]) => new Vector3(u - DOOR.z, v + DOOR.cy, 0.083),
  );
  const ring = new Mesh(
    new TubeGeometry(new CatmullRomCurve3(loop, true, 'centripetal'), 260, 0.017, 8, true),
    ringMat,
  );
  ring.name = 'door:ring';
  ring.userData.noShadow = true;
  group.add(ring);

  // The leaf, hinged at its back edge, with its glass and its handle.
  const pivot = at(new Group(), -DOOR.z + DOOR.w / 2 - 0.01, DOOR.cy, 0);
  pivot.name = 'door:leaf';
  group.add(pivot);
  const leaf = at(new Group(), -(DOOR.w / 2 - 0.01), 0, 0);
  pivot.add(leaf);
  const ls = rrShape(DOOR.w - 0.04, DOOR.h - 0.04, 0.18);
  ls.holes.push(rrShape(DOOR.w - 0.24, DOOR.h - 0.24, 0.1, 0, 0, Path));
  const lg = new ExtrudeGeometry(ls, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.012,
    bevelSize: 0.012,
    bevelSegments: 2,
    curveSegments: 12,
  });
  lg.translate(0, 0, -0.03);
  leaf.add(new Mesh(lg, M.graphite));
  const inset = (DOOR.w - 0.22) / 2;
  glass.pane(leaf, -inset, inset, -(DOOR.h - 0.22) / 2, (DOOR.h - 0.22) / 2, 4);
  const handle = new Mesh(new CapsuleGeometry(0.024, 0.2, 4, 10), M.chrome);
  leaf.add(at(handle, -(DOOR.w / 2) + 0.17, 0, 0.075));
  for (const y of [-0.1, 0.1]) {
    const post = cyl(0.014, 0.014, 0.05, M.chrome, 8);
    post.rotation.x = Math.PI / 2;
    leaf.add(at(post, -(DOOR.w / 2) + 0.17, y, 0.05));
  }

  // The mockup's red light at the door, as a request is stopped. It is never added or taken
  // away, only dimmed, as three compiles the number of lights into every material.
  const redLight = at(new PointLight(C.red, 0, 3.5, 1.5), 3.35, 2.05, 1.2);
  redLight.name = 'light:red';
  kit.root.add(redLight);

  let present = false;
  // The leaf's swing, outward in radians, with its rattle on top; and where its last swing goes.
  const swing = { angle: 0, rattle: 0 };
  let opening = 0;
  // The look of the moment, over the waiting's: each request's own, so that it ends only its own.
  let moment: { look: 'green' | 'red' } | null = null;
  // The red glow after a stop.
  const red = { k: 0 };
  // When the door began to rattle, on the scene's clock.
  let knockFrom: number | null = null;
  // The owners of the door's fall, the leaf's swings, the moment's timers and the red's fade.
  const FALLING = {};
  const LEAF = {};
  const MOMENT = {};
  const REDDEN = {};

  function turn(angle: number, ms: number, ease: Ease): void {
    anim.cancel(LEAF);
    opening = angle;
    anim.to(swing, { angle }, ms, { owner: LEAF, ease });
  }

  const shut = (ms: number, ease: Ease) => {
    if (opening !== 0 || swing.angle !== 0) turn(0, ms, ease);
  };

  function stand(on: boolean): void {
    present = on;
    group.visible = on;
    group.position.y = 0;
    glass.doorway(on);
  }

  return {
    group,
    present: () => present,
    arrive() {
      anim.cancel(FALLING);
      stand(true);
      if (kit.calm()) return;
      group.position.y = FALL;
      anim.to(group.position, { y: 0 }, 520, {
        owner: FALLING,
        ease: EASE.inQ,
        onDone: () => {
          kit.fx.puff(DOOR_PT.clone().add(new Vector3(0.2, -0.9, 0)), 0.8, 10);
          kit.fx.sparkle(DOOR_PT, 12);
          glass.glint(900);
          // It wobbles as it settles, its ring bright.
          const mine = (moment = { look: 'green' });
          anim.to({}, {}, 600, {
            owner: FALLING,
            onUpdate: (_e, k) => (group.position.y = 0.06 * Math.exp(-5 * k) * Math.sin(k * 18)),
            onDone: () => {
              group.position.y = 0;
              if (moment === mine) moment = null;
            },
          });
        },
      });
    },
    rest(here) {
      for (const owner of [FALLING, LEAF, MOMENT, REDDEN]) anim.cancel(owner);
      stand(here);
      swing.angle = 0;
      swing.rattle = 0;
      opening = 0;
      moment = null;
      red.k = 0;
      knockFrom = null;
    },
    flick() {
      if (!present) return;
      anim.cancel(MOMENT);
      const mine = (moment = { look: 'green' });
      if (!kit.calm()) turn(OPEN, 240, EASE.outC);
      anim.after(
        OPEN_MS,
        () => {
          shut(520, EASE.back(1.6));
          if (moment === mine) moment = null;
        },
        MOMENT,
      );
    },
    deny() {
      // With no door, as in a room with no sandbox, there is no ring to say so.
      if (!present) return;
      anim.cancel(MOMENT);
      anim.cancel(REDDEN);
      shut(300, EASE.inQ);
      red.k = RED;
      anim.to(red, { k: 0 }, (RED / RED_FADE) * 1000, { owner: REDDEN });
      const mine = (moment = { look: 'red' });
      anim.after(
        STOP_MS,
        () => {
          if (moment === mine) moment = null;
        },
        MOMENT,
      );
    },
    update(now, waiting) {
      const rattling = waiting && present && !kit.calm();
      if (rattling) {
        knockFrom ??= now;
        const kt = (now - knockFrom) % KNOCK.every;
        swing.rattle =
          kt < KNOCK.rattle ? 0.045 * Math.abs(Math.sin((kt / KNOCK.rattle) * Math.PI * 2)) : 0;
      } else {
        knockFrom = null;
        swing.rattle = 0;
      }
      return rattling;
    },
    paint(now, glow, waiting) {
      const pulse = kit.calm() ? 0.5 : waitPulse(now);
      pivot.rotation.y = swing.angle + swing.rattle;
      const shows = ringOf(present, moment?.look ?? null, waiting);
      let color = COL.off;
      let intensity = 0;
      switch (shows) {
        case 'amber':
          color = COL.amber;
          intensity = 2.4 + 3 * pulse;
          break;
        case 'green':
          color = COL.green;
          intensity = 9;
          break;
        case 'red':
          color = COL.red;
          intensity = 3.2 + 2 * Math.min(RED, red.k);
          break;
        case 'idle':
          color = COL.green;
          intensity = 3;
          break;
        case 'off':
          break;
      }
      if (glow > 0) {
        color = COL.green;
        intensity = Math.max(intensity, 14 * glow);
      }
      ringMat.emissive.copy(color);
      ringMat.emissiveIntensity = intensity;
      redLight.intensity = shows === 'red' ? red.k * 2.5 : 0;
    },
  };
}
