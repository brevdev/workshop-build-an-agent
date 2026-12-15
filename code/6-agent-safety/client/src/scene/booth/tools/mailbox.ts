// A rounded post box with a flag, the Mailbox tool (mockup 13, 1281–1305, and the live page's
// 1314 and 1524–1528). Its door drops open and shuts as the agent posts a letter, and its flag
// goes up only when the mail service took the mail.
import { ExtrudeGeometry, Group, Mesh, Shape, Vector3 } from 'three';
import type { ToolResult } from '../../commands';
import { EASE } from '../../engine/tween';
import { at, cyl, phys, rbox, sph } from '../../helpers';
import { M } from '../../materials';
import { C } from '../../palette';
import type { ToolKit, ToolObject } from '.';

// The door: how far it drops open, how long that takes, when it starts to shut, counted from the
// call, and how long the shutting takes.
const DOOR_OPEN = 1.0;
const OPEN_MS = 240;
const SHUT_AT_MS = 620;
const SHUT_MS = 300;
// The flag: a quarter turn up from along the box's side, in FLAG_MS, a little past and back.
const FLAG_UP = -Math.PI / 2;
const FLAG_MS = 520;

export type Mailbox = ToolObject & { door: Group; flag: Group };

// A flat-bottomed arch, w each way from its middle and h up to where its round top starts.
function arch(w: number, h: number): Shape {
  const shape = new Shape();
  shape.moveTo(-w, 0);
  shape.lineTo(w, 0);
  shape.lineTo(w, h);
  shape.absarc(0, h, w, 0, Math.PI, false);
  shape.lineTo(-w, 0);
  return shape;
}

export function buildMailbox(kit: ToolKit): Mailbox {
  const group = new Group();
  group.add(at(cyl(0.15, 0.17, 0.04, M.graphite, 28), 0, 0.02, 0));
  group.add(at(rbox(0.09, 0.5, 0.09, 0.03, M.graphite), 0, 0.29, -0.02));
  // The box: an arch, front to back. Its clearcoat is soft: a glossy top would bloom into a blob.
  const W = 0.14;
  const box = new ExtrudeGeometry(arch(W, 0.1), {
    depth: 0.42,
    bevelEnabled: true,
    bevelThickness: 0.03,
    bevelSize: 0.03,
    bevelSegments: 4,
    curveSegments: 24,
  });
  box.translate(0, 0, -0.21);
  const white = phys({ color: C.white, roughness: 0.4, clearcoat: 0.35, clearcoatRoughness: 0.55 });
  group.add(at(new Mesh(box, white), 0, 0.54, -0.02));
  group.add(at(rbox(0.36, 0.035, 0.3, 0.014, M.graphite), 0, 0.525, -0.02));
  // The front door, hinged at the bottom.
  const door = at(new Group(), 0, 0.54, 0.225);
  group.add(door);
  const leaf = new ExtrudeGeometry(arch(0.12, 0.09), {
    depth: 0.025,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.012,
    bevelSegments: 3,
    curveSegments: 20,
  });
  door.add(at(new Mesh(leaf, M.green), 0, 0.012, 0));
  door.add(at(sph(0.022, M.chrome, 14, 10), 0, 0.16, 0.05));
  // The flag, on the right side: down, it lies along the side.
  const flag = at(new Group(), W + 0.045, 0.66, -0.12);
  group.add(flag);
  const hub = cyl(0.022, 0.022, 0.03, M.graphite, 14);
  hub.rotation.z = Math.PI / 2;
  flag.add(hub);
  flag.add(at(rbox(0.016, 0.022, 0.26, 0.008, M.graphite), 0, 0, 0.13));
  flag.add(at(rbox(0.018, 0.1, 0.12, 0.03, M.green), 0, 0.055, 0.2));

  const top = new Vector3(0, 1.08, 0);

  return {
    group,
    top,
    door,
    flag,
    use() {
      if (kit.calm()) return;
      kit.tweens.cancel(door);
      kit.tweens.to(door.rotation, { x: DOOR_OPEN }, OPEN_MS, { owner: door, ease: EASE.outC });
      kit.tweens.to(door.rotation, { x: 0 }, SHUT_MS, {
        owner: door,
        ease: EASE.io,
        delay: SHUT_AT_MS,
      });
    },
    result(r: ToolResult) {
      if (r.kind !== 'sent') return;
      kit.tweens.cancel(flag);
      kit.sparkle(group, top, 10);
      if (kit.calm()) flag.rotation.x = FLAG_UP;
      else {
        kit.tweens.to(flag.rotation, { x: FLAG_UP }, FLAG_MS, {
          owner: flag,
          ease: EASE.back(2.6),
        });
      }
    },
    // The door shuts by itself.
    idle() {},
    clear() {
      kit.tweens.cancel(door);
      kit.tweens.cancel(flag);
      door.rotation.x = 0;
      flag.rotation.x = 0;
    },
  };
}
