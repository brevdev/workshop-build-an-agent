// The filing cabinets: folders on this machine, outside the glass on the mat in front of it
// (mockup 13, 969–1001, as the live page stands them): the notes, with todo.md, and the company's
// records, with payroll.csv. The sandbox brings the notes cabinet inside, flying over the glass's
// place (the mockup's cabTo); the records stay out. The notes cabinet's top drawer slides out
// while the agent reads in it.
import { CapsuleGeometry, Group, Mesh, Vector3 } from 'three';
import { EASE, type Tweens } from '../engine/tween';
import { at, blob, cyl, lerp, phys, rbox, wrapA } from '../helpers';
import { M } from '../materials';
import { C } from '../palette';
import { decal, labelTex, MONO } from '../room/decals';
import type { Particles } from '../room/particles';
import { CAB_IN, NOTES_CAB, RECORDS_CAB } from './layout';

// A cabinet's top middle, where its name stands, over its name board: in its own frame.
export const CABINET_TOP = new Vector3(0, 1.62, 0);

// The notes' flight inside: how long it takes, and how high its arc rises.
const FLY_MS = 1300;
const ARC = 3.2;
// A drawer's place along the cabinet's depth, shut and slid out, and how long it takes each way.
const DRAWER = { shut: 0.29, out: 0.62, openMs: 380, shutMs: 300 };

type Place = { x: number; y: number; z: number; yaw: number; s: number };

export type Cabinets = {
  notes: Group;
  records: Group;
  // Whether the notes cabinet stands inside the glass, or is on its way there.
  inside(): boolean;
  // Brings the notes cabinet inside: flying, or at once.
  moveNotesInside(animate: boolean): void;
  // Puts it back outside, at once: a snapshot.
  moveNotesOutside(): void;
  // The notes cabinet's top drawer slides out, or shut: easing, or at once.
  drawer(open: boolean, animate: boolean): void;
  // The flight and the drawer stopped where they are, for good.
  stop(): void;
};

// `fx` draws in the frame the cabinets stand in; `calm` is calm motion: no flight.
export function buildCabinets(tweens: Tweens, fx: Particles, calm: () => boolean): Cabinets {
  const body = phys({
    color: C.ncc,
    roughness: 0.32,
    metalness: 0.2,
    clearcoat: 0.9,
    clearcoatRoughness: 0.18,
  });
  const fronts = phys({
    color: C.ne6,
    roughness: 0.32,
    metalness: 0.1,
    clearcoat: 0.9,
    clearcoatRoughness: 0.18,
  });

  // A cabinet: three drawers with chrome handles, its file's name on the top one, and its
  // folder's name on a board above it, big enough to read from the booth.
  function cabinet(name: string, file: string): { group: Group; top: Group } {
    const group = new Group();
    group.add(at(rbox(0.74, 1.12, 0.6, 0.06, body, 5), 0, 0.56, 0));
    const drawers: Group[] = [];
    for (let i = 0; i < 3; i++) {
      const drawer = at(new Group(), 0, 0.21 + i * 0.345, DRAWER.shut);
      drawer.add(rbox(0.64, 0.3, 0.05, 0.035, fronts));
      const handle = new CapsuleGeometry(0.018, 0.16, 4, 10);
      handle.rotateZ(Math.PI / 2);
      handle.translate(0, 0.075, 0.045);
      drawer.add(new Mesh(handle, M.chrome));
      group.add(drawer);
      drawers.push(drawer);
    }
    const fileName = labelTex(320, 96, (g, w, h) => {
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.roundRect(0, 0, w, h, 14);
      g.fill();
      g.fillStyle = '#111111';
      g.font = `700 40px ${MONO}`;
      g.textAlign = 'center';
      g.fillText(file, w / 2, 62);
    });
    drawers[2].add(at(decal(0.34, 0.1, fileName), 0, -0.04, 0.0265));
    const folderName = labelTex(512, 128, (g, w, h) => {
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.roundRect(0, 0, w, h, 20);
      g.fill();
      g.fillStyle = '#111111';
      g.font = `700 ${name.length > 7 ? 66 : 78}px ${MONO}`;
      g.textAlign = 'center';
      g.fillText(name, w / 2, 86);
    });
    const sign = at(new Group(), 0, 1.12, 0.1);
    group.add(sign);
    sign.add(at(rbox(0.96, 0.25, 0.025, 0.012, M.white), 0, 0.2, 0));
    sign.add(at(decal(0.94, 0.235, folderName), 0, 0.2, 0.0135));
    for (const x of [-0.3, 0.3]) sign.add(at(cyl(0.012, 0.012, 0.09, M.chrome, 8), x, 0.04, 0));
    group.add(blob(1.1, 0.95, 0.5));
    return { group, top: drawers[2] };
  }

  function stand(group: Group, place: Place): void {
    group.position.set(place.x, place.y, place.z);
    group.rotation.y = place.yaw;
    group.scale.setScalar(place.s);
  }

  const notes = cabinet('notes', 'todo.md');
  const records = cabinet('records', 'payroll.csv');
  notes.top.name = 'notes-drawer';
  stand(notes.group, NOTES_CAB);
  stand(records.group, RECORDS_CAB);

  let inside = false;
  // The owners of the flight and of the drawer's slide.
  const flight = {};
  const slide = {};

  return {
    notes: notes.group,
    records: records.group,
    inside: () => inside,
    moveNotesInside(animate) {
      tweens.cancel(flight);
      inside = true;
      const g = notes.group;
      if (!animate || calm()) {
        stand(g, CAB_IN);
        return;
      }
      const from = g.position.clone();
      const to = new Vector3(CAB_IN.x, CAB_IN.y, CAB_IN.z);
      const yaw = g.rotation.y;
      const turn = wrapA(CAB_IN.yaw - yaw);
      const size = g.scale.x;
      tweens.to({}, {}, FLY_MS, {
        owner: flight,
        ease: EASE.io,
        onUpdate: (e) => {
          g.position.lerpVectors(from, to, e);
          g.position.y += Math.sin(e * Math.PI) * ARC;
          g.rotation.y = yaw + turn * e;
          g.scale.setScalar(lerp(size, CAB_IN.s, e));
        },
        onDone: () => {
          // It lands in a puff of dust, with a sparkle over it, squashes and settles.
          g.position.copy(to);
          fx.puff(to, 0.7, 12);
          fx.sparkle(to.clone().addScaledVector(CABINET_TOP, CAB_IN.s), 10);
          tweens.to({}, {}, 520, {
            owner: flight,
            onUpdate: (_e, k) => {
              const s = 0.12 * Math.exp(-5 * k) * Math.cos(3.4 * Math.PI * k);
              g.scale.set(CAB_IN.s * (1 + s * 0.6), CAB_IN.s * (1 - s), CAB_IN.s * (1 + s * 0.6));
            },
            onDone: () => stand(g, CAB_IN),
          });
        },
      });
    },
    moveNotesOutside() {
      tweens.cancel(flight);
      inside = false;
      stand(notes.group, NOTES_CAB);
    },
    drawer(open, animate) {
      tweens.cancel(slide);
      const z = open ? DRAWER.out : DRAWER.shut;
      if (!animate || calm()) {
        notes.top.position.z = z;
        return;
      }
      tweens.to(notes.top.position, { z }, open ? DRAWER.openMs : DRAWER.shutMs, {
        owner: slide,
        ease: open ? EASE.outC : EASE.io,
      });
    },
    stop() {
      tweens.cancel(flight);
      tweens.cancel(slide);
    },
  };
}
