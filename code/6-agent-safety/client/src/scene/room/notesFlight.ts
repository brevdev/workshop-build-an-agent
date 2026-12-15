// The notes' flights: notes.md leaves the desk on a high arc, over the room's open edge, and drops
// into the drop box as its lid opens (`notes to: 'dropbox'`); and it flies back to its place on
// the desk (`to: 'desk'`). Nothing stands in its way: this is the room with no shell round it.
import { CubicBezierCurve3, type Group, Quaternion, Vector3 } from 'three';
import { EASE, type Tweens } from '../engine/tween';
import { type DropBox, NOTES_REST } from './dropbox';
import type { Particles } from './particles';

const FLY_MS = 1400;
// How far into the flight the box's lid opens, so that it stands open as the notes arrive.
const LID_AT = 0.65;
// How high the arc rises over each end, and how far it leans out along the way: enough to clear
// the room's edge and the pedestal on the way to the box.
const RISE = 2.3;
const LEAN = 0.7;
const UP = new Vector3(0, 1, 0);

export type NotesAt = 'desk' | 'box';

// What the flight takes of a desk: notes.md, the desk's group it lies in, and its place there.
export type NotesDesk = { group: Group; folder: Group; home: { p: Vector3; q: Quaternion } };

export class NotesFlight {
  private readonly desk: NotesDesk;
  private readonly box: DropBox;
  private readonly root: Group;
  private readonly tweens: Tweens;
  private readonly fx: Particles;
  // Where the notes are, or are on their way to.
  private bound: NotesAt = 'desk';

  // `root` is the room's group: the frame the notes fly in, as the particles' is.
  constructor(desk: NotesDesk, box: DropBox, root: Group, tweens: Tweens, fx: Particles) {
    this.desk = desk;
    this.box = box;
    this.root = root;
    this.tweens = tweens;
    this.fx = fx;
  }

  where(): NotesAt {
    return this.bound;
  }

  // The notes fly into the drop box, whose lid opens as they come.
  toBox(): void {
    if (this.bound === 'box') return;
    this.bound = 'box';
    this.fly(this.restInBox(), () => {
      this.place('box');
      this.fx.sparkle(this.inRoot(this.box.group, NOTES_REST.p.clone()), 10);
    });
    this.tweens.after(FLY_MS * LID_AT, () => this.box.open(this.tweens), this);
  }

  // The notes fly home to the desk; already there, they sparkle where they lie.
  toDesk(): void {
    if (this.bound === 'desk' && this.desk.folder.parent === this.desk.group) {
      this.fx.sparkle(this.inRoot(this.desk.group, this.desk.home.p.clone()), 6);
      return;
    }
    this.bound = 'desk';
    this.fly(this.restOnDesk(), () => {
      this.place('desk');
      this.fx.sparkle(this.inRoot(this.desk.group, this.desk.home.p.clone()), 6);
    });
  }

  // Puts the notes where they are at once: a snapshot.
  place(at: NotesAt): void {
    this.tweens.cancel(this);
    this.bound = at;
    const folder = this.desk.folder;
    folder.scale.setScalar(1);
    if (at === 'box') {
      this.box.group.add(folder);
      folder.position.copy(NOTES_REST.p);
      folder.quaternion.setFromAxisAngle(UP, NOTES_REST.turn);
    } else {
      this.desk.group.add(folder);
      folder.position.copy(this.desk.home.p);
      folder.quaternion.copy(this.desk.home.q);
    }
  }

  // From wherever the notes are, along an arc to `end`, then `done`.
  private fly(end: { p: Vector3; q: Quaternion }, done: () => void): void {
    this.tweens.cancel(this);
    const folder = this.desk.folder;
    this.root.attach(folder);
    const p0 = folder.position.clone();
    const q0 = folder.quaternion.clone();
    const out = end.p.clone().sub(p0).setY(0).normalize();
    const curve = new CubicBezierCurve3(
      p0,
      p0.clone().addScaledVector(out, LEAN).setY(p0.y + RISE),
      end.p.clone().addScaledVector(out, -LEAN).setY(end.p.y + RISE),
      end.p.clone(),
    );
    this.tweens.to({}, {}, FLY_MS, {
      owner: this,
      ease: EASE.io,
      onUpdate: (e) => {
        curve.getPoint(e, folder.position);
        folder.quaternion.slerpQuaternions(q0, end.q, e);
      },
      onDone: done,
    });
  }

  // Where the notes lie in the box, and on the desk, in the room's frame.
  private restInBox(): { p: Vector3; q: Quaternion } {
    return {
      p: this.inRoot(this.box.group, NOTES_REST.p.clone()),
      q: new Quaternion().setFromAxisAngle(UP, NOTES_REST.turn),
    };
  }

  private restOnDesk(): { p: Vector3; q: Quaternion } {
    return { p: this.inRoot(this.desk.group, this.desk.home.p.clone()), q: this.desk.home.q };
  }

  // A point in `from`'s frame, in the room's.
  private inRoot(from: Group, p: Vector3): Vector3 {
    from.updateWorldMatrix(true, false);
    return this.root.worldToLocal(from.localToWorld(p));
  }
}
