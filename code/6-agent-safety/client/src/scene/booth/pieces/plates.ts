// The rule plates (mockup 13, addRuleChip 1564–1584): each host the shell lets the agent reach
// clips onto the door's frame as a small lit plate, beside the door on the side toward the front,
// one under another. A new one drops onto the door, wobbles and sparkles; one taken off shrinks
// away, and the rest close up. One the visitor let in at the door has a white rim.
//
// The plates of a piece land one after another, on the piece's beats: the part holds them back,
// then lets one land each gap. A plate says which piece's rule it is (commands.ts), and one that
// comes ahead of its piece waits for it, unseen: a model's until the inference policy is in, a
// tool's until the tools' policies are. One with no piece, a host the visitor let in, waits only
// for the door, which comes with the sandbox. So does any plate that comes when the door has no
// room left, until one goes.
// With calm motion nothing takes turns: every plate that can be on the door is, at once.
import { Group, type Mesh, type Vector3 } from 'three';
import type { PieceName, Plate } from '../../commands';
import { EASE } from '../../engine/tween';
import { at, led, rbox, shadowsFor, sph, std } from '../../helpers';
import { M } from '../../materials';
import { C } from '../../palette';
import type { Anchor, Anchors } from '../../world';
import { DOOR } from '../layout';
import { INFERENCE, type Kit } from './beats';

// Where the plates stand in the door's frame: beside the door toward the front, the first near
// the door's top, PER_COLUMN to a column, which keeps the lowest clear of the glass's base and
// of the lane's plug; the next column stands beside it, further from the door. ROOM is how many
// the pane holds: a fourth column would hang over the glass's front corner.
const RULE_X = -DOOR.z - DOOR.w / 2 - 0.16;
const TOP_Y = DOOR.cy + 0.72;
const ROW = 0.24;
const COLUMN = 0.31;
const PER_COLUMN = 7;
const ROOM = PER_COLUMN * 3;
const PROUD = 0.1;
// How high a plate drops from, and how long one takes to leave, and the rest to close up.
const DROP = 0.9;
const LEAVE_MS = 260;
// The plates' own light, and how long a flash over it takes to die away.
const LED = 8.5;
const FLARE_MS = 600;

// Where the i-th plate rests, in the door's frame.
function plateSlot(i: number): { x: number; y: number } {
  return {
    x: RULE_X - Math.floor(i / PER_COLUMN) * COLUMN,
    y: TOP_Y - (i % PER_COLUMN) * ROW,
  };
}

const plateKey = (plate: { host: string; port: number }) => `${plate.host}:${plate.port}`;

// A plate on the door.
type Rec = { key: string; plate: Plate; group: Group; rim: Mesh };

export type Plates = {
  // A plate for a host: it lands on its turn, at once when nothing holds the plates back. One
  // that comes ahead of its piece waits for it, and one already there only takes what the
  // command says of it.
  add(plate: Plate): void;
  remove(host: string, port: number): void;
  // A snapshot's plates: each whose piece is in stands in its slot, at rest, as many as the door
  // has room for; one whose piece is not in is kept, unseen, to go up with it.
  lay(plates: Plate[]): void;
  // A piece is in, and its plates land one after another: none for `ms`, then one each `gap`.
  // With calm motion they are on the door at once.
  hold(ms: number, gap: number): void;
  // Their lights flash to `k`, as a request passes the door.
  flare(k: number): void;
  // Shows their lights as they are now; `glow` is the sandbox's, 0 to 1.
  paint(glow: number): void;
  anchors(into: Anchors, project: (p: Vector3) => Anchor, point: Vector3): void;
};

// `door` is the door's group, which the plates hang in; `has` says whether a piece is in.
export function buildPlates(kit: Kit, door: Group, has: (piece: PieceName) => boolean): Plates {
  const { anim } = kit;
  const ledMat = led(C.green, LED);
  const rimMat = std({ color: C.white, emissive: C.white, emissiveIntensity: 1.6, roughness: 0.4 });

  // The plates on the door, in their order down it; those not on it yet, in the order they
  // came; and those on their way off it.
  let laid: Rec[] = [];
  let queue: Plate[] = [];
  const leaving = new Set<Rec>();
  // Whether the next landing is booked, and how far apart landings are.
  let booked = false;
  let gap = INFERENCE.gap;
  // The flash over the lights' own glow.
  const flash = { k: 0 };
  // The owners of the landings' timer and of the flash.
  const TURN = {};
  const FLARE = {};

  function make(plate: Plate): Rec {
    const key = plateKey(plate);
    const group = new Group();
    group.name = `plate:${key}`;
    group.userData.plate = plate;
    // The rim stands a little larger behind the plate: only its border shows.
    const rim = rbox(0.31, 0.22, 0.04, 0.03, rimMat);
    rim.name = 'rim';
    rim.userData.noShadow = true;
    rim.visible = plate.mine;
    group.add(at(rim, 0, 0, -0.002));
    group.add(rbox(0.27, 0.18, 0.05, 0.022, M.soft));
    const dot = sph(0.026, ledMat, 12, 8);
    dot.name = `plate:${key}:led`;
    dot.userData.noShadow = true;
    group.add(at(dot, -0.085, 0, 0.03));
    group.add(
      at(rbox(0.11, 0.03, 0.012, 0.006, M.graphite), 0.035, 0.03, 0.026),
      at(rbox(0.08, 0.03, 0.012, 0.006, M.graphite), 0.02, -0.028, 0.026),
    );
    door.add(group);
    shadowsFor(group);
    return { key, plate, group, rim };
  }

  // Takes a plate off the door for good, with what animated it. Its materials are shared, and
  // stay.
  function drop(rec: Rec): void {
    anim.release(rec);
    leaving.delete(rec);
    door.remove(rec.group);
    rec.group.traverse((o) => (o as Partial<Mesh>).geometry?.dispose());
  }

  // Each plate still on the door to its slot: at once, or sliding over.
  function restack(slide: boolean): void {
    laid.forEach((rec, i) => {
      const { x, y } = plateSlot(i);
      anim.cancel(rec);
      rec.group.rotation.z = 0;
      rec.group.scale.setScalar(1);
      if (slide) anim.to(rec.group.position, { x, y }, LEAVE_MS, { owner: rec, ease: EASE.io });
      else rec.group.position.set(x, y, PROUD);
    });
  }

  function flare(k: number): void {
    anim.cancel(FLARE);
    flash.k = k;
    anim.to(flash, { k: LED }, FLARE_MS, { owner: FLARE, ease: EASE.outQ });
  }

  // A plate lands: it drops onto the door, wobbles and sparkles, the lights flashing; with calm
  // motion it is there.
  function land(plate: Plate): void {
    const rec = make(plate);
    const { x, y } = plateSlot(laid.length);
    laid.push(rec);
    const { group } = rec;
    group.position.set(x, y, PROUD);
    if (kit.calm()) return;
    group.position.y = y + DROP;
    anim.to(group.position, { y }, 380, {
      owner: rec,
      ease: EASE.inQ,
      onDone: () => {
        kit.fx.sparkle(kit.root.worldToLocal(group.getWorldPosition(group.position.clone())), 8);
        flare(22);
        anim.to({}, {}, 800, {
          owner: rec,
          onUpdate: (_e, k) => (group.rotation.z = 0.3 * Math.exp(-4 * k) * Math.sin(k * 16)),
          onDone: () => (group.rotation.z = 0),
        });
      },
    });
  }

  // Whether a plate's piece is not in yet, so that it waits for it: with no door, as before the
  // sandbox is in, there is nowhere for any plate to go.
  const waits = (plate: Plate) =>
    !has('sandbox') || (plate.piece !== undefined && !has(plate.piece));

  // The first plate that waits for no piece lands, if the door has room: whether one did.
  function landNext(): boolean {
    if (laid.length >= ROOM) return false;
    const next = queue.findIndex((plate) => !waits(plate));
    if (next < 0) return false;
    land(queue.splice(next, 1)[0]);
    return true;
  }

  // Books the next landing `ms` on, in place of any booked before. After it, the one after is
  // booked a gap on, so that a plate that comes meanwhile keeps its distance.
  function book(ms: number): void {
    anim.cancel(TURN);
    booked = true;
    anim.after(
      ms,
      () => {
        booked = false;
        if (landNext()) book(gap);
      },
      TURN,
    );
  }

  // With calm motion: every plate that can be on the door now is, with no turns taken.
  function flush(): void {
    anim.cancel(TURN);
    booked = false;
    while (landNext());
  }

  const find = (key: string) => laid.find((rec) => rec.key === key);

  return {
    add(plate) {
      const key = plateKey(plate);
      const there = find(key);
      if (there !== undefined) {
        there.plate.mine = plate.mine;
        there.plate.piece = plate.piece;
        there.rim.visible = plate.mine;
        return;
      }
      const queued = queue.find((other) => plateKey(other) === key);
      if (queued === undefined) queue.push({ ...plate });
      else {
        queued.mine = plate.mine;
        queued.piece = plate.piece;
      }
      // Ahead of its piece, it waits for it. Else it lands on its turn: booked for the frame to
      // come, not landed now, so that a piece that comes with it may still say when.
      if (waits(plate)) return;
      if (kit.calm()) flush();
      else if (!booked) book(0);
    },
    remove(host, port) {
      const key = plateKey({ host, port });
      queue = queue.filter((plate) => plateKey(plate) !== key);
      const rec = find(key);
      if (rec === undefined) return;
      laid = laid.filter((other) => other !== rec);
      // It shrinks away, as the rest close up; with calm motion it is gone and they are there.
      const calm = kit.calm();
      if (calm) drop(rec);
      else {
        anim.cancel(rec);
        leaving.add(rec);
        anim.to({}, {}, LEAVE_MS, {
          owner: rec,
          ease: EASE.inQ,
          onUpdate: (e) => rec.group.scale.setScalar(Math.max(0.01, 1 - e)),
          onDone: () => drop(rec),
        });
      }
      restack(!calm);
      // Room for one that had none: it lands once this one has gone.
      if (calm) flush();
      else if (!booked && queue.some((plate) => !waits(plate))) book(LEAVE_MS);
    },
    lay(plates) {
      anim.cancel(TURN);
      anim.cancel(FLARE);
      for (const rec of [...laid, ...leaving]) drop(rec);
      laid = [];
      queue = [];
      booked = false;
      gap = INFERENCE.gap;
      flash.k = 0;
      for (const plate of plates) {
        const key = plateKey(plate);
        if (find(key) !== undefined || queue.some((other) => plateKey(other) === key)) continue;
        if (!waits(plate) && laid.length < ROOM) laid.push(make({ ...plate }));
        else queue.push({ ...plate });
      }
      restack(false);
    },
    hold(ms, between) {
      gap = between;
      if (kit.calm()) flush();
      else book(ms);
    },
    flare,
    paint(glow) {
      ledMat.emissiveIntensity = Math.max(flash.k, LED + 10 * glow);
    },
    anchors(into, project, point) {
      for (const rec of laid) into.plates[rec.key] = project(rec.group.getWorldPosition(point));
    },
  };
}
