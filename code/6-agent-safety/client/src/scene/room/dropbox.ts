// The drop box: a small lidded box on the desk mat outside the room (OUTSIDE.dropBox), a server on
// this network that takes uploads. It stands there once the agent's notes were sent to it, as the
// room's state says. Its lid opens as the notes land in it, and it stays full until a snapshot
// says otherwise.
import { Group, Vector3 } from 'three';
import { EASE, type Tweens } from '../engine/tween';
import { at, blob, led, rbox, sph } from '../helpers';
import { OUTSIDE } from '../layout';
import { M } from '../materials';
import { C } from '../palette';

export type DropBoxLook = 'absent' | 'empty' | 'full';

// The box's top middle, where its name stands, in its own frame: over the lid, open or shut.
const TOP = new Vector3(0, 0.75, 0);
// Where the notes lie once in it, on the dark of its open top, in its own frame, and their turn.
export const NOTES_REST = { p: new Vector3(0, 0.47, 0.03), turn: 0.2 };

// The lid, hinged along the box's back edge: shut, or swung up and back.
const SHUT = 0;
const OPEN = -1.95;
const OPEN_MS = 380;

export type DropBox = {
  group: Group;
  look(): DropBoxLook;
  // Shows it as `look` at once: a snapshot.
  set(look: DropBoxLook, tweens: Tweens): void;
  // Its lid opens for the notes, and it is full.
  open(tweens: Tweens): void;
  top(out: Vector3): Vector3;
};

export function buildDropBox(): DropBox {
  const group = at(new Group(), OUTSIDE.dropBox.x, OUTSIDE.dropBox.y, OUTSIDE.dropBox.z);
  group.add(at(blob(1.2, 0.95, 0.5), 0, 0.004, 0));
  group.add(at(rbox(0.8, 0.44, 0.56, 0.06, M.white, 5), 0, 0.22, 0));
  // The dark of its opening, seen once the lid is up.
  group.add(at(rbox(0.68, 0.012, 0.44, 0.005, M.black), 0, 0.442, 0));
  const light = sph(0.02, led(C.green, 4), 12, 8);
  light.userData.noShadow = true;
  group.add(at(light, 0.31, 0.35, 0.281));
  // The graphite lid, with a slot to post through.
  const hinge = at(new Group(), 0, 0.44, -0.28);
  group.add(hinge);
  hinge.add(at(rbox(0.84, 0.05, 0.6, 0.025, M.graphite), 0, 0.025, 0.28));
  hinge.add(at(rbox(0.34, 0.01, 0.05, 0.004, M.black), 0, 0.052, 0.3));

  let current: DropBoxLook = 'absent';
  // The owner of the lid's swing.
  const swing = {};
  const show = (look: DropBoxLook) => {
    current = look;
    group.visible = look !== 'absent';
    hinge.rotation.x = look === 'full' ? OPEN : SHUT;
  };
  show('absent');
  return {
    group,
    look: () => current,
    set(look, tweens) {
      tweens.cancel(swing);
      show(look);
    },
    open(tweens) {
      tweens.cancel(swing);
      current = 'full';
      group.visible = true;
      tweens.to(hinge.rotation, { x: OPEN }, OPEN_MS, { owner: swing, ease: EASE.back(1.4) });
    },
    top: (out) => group.localToWorld(out.copy(TOP)),
  };
}
