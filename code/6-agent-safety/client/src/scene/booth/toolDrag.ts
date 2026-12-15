// A tool on its way into the room and out of it, and in a visitor's hand (mockup 13, 2665–2679,
// and the live page's drag, 2151–2217): the ring on the floor that shows where a tool held over
// it will stand, the drop that brings a tool in, the lift of one that a visitor holds, and the
// shrink of one that is taken out.
import { Color, Mesh, MeshBasicMaterial, type Object3D, RingGeometry } from 'three';
import { EASE, type Tweens } from '../engine/tween';
import { C } from '../palette';
import { standY } from './slots';

// How high over its place a tool starts its fall, how long the fall takes, about 536 ms, and how
// long it then takes to bounce once and settle.
const DROP_H = 1.4;
const DROP_MS = Math.max(240, 430 * Math.sqrt(DROP_H / 0.9));
const LAND_MS = 780;

// How high a visitor's hold lifts a tool, how long the lift takes, and how long the tool takes to
// settle back once it is let go over the floor.
const HOLD_H = 0.24;
const LIFT_MS = 160;
const DOWN_MS = 320;

// How long a tool that is taken out takes to shrink away.
const LEAVE_MS = 240;

// The ring: flat on the floor, its outer edge one unit from its middle, to be scaled to the floor
// a tool takes. It is hidden until a tool is held over the floor.
export function buildRing(): Mesh {
  const ring = new Mesh(
    new RingGeometry(0.9, 1.0, 72),
    new MeshBasicMaterial({
      color: new Color(C.green).multiplyScalar(1.6),
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  ring.visible = false;
  ring.renderOrder = 6;
  ring.userData.noShadow = true;
  return ring;
}

// Shows the ring round a point of the floor, for a tool that takes r of it: just over the floor,
// or over the rug's felt.
export function ringAt(ring: Mesh, at: { x: number; z: number }, r: number): void {
  ring.visible = true;
  ring.position.set(at.x, standY(at.x, at.z) + 0.012, at.z);
  ring.scale.setScalar(r);
}

// How a tool stands over its place on the floor. Its body is in the frame of that place: it rises
// over it by its fall, as it comes in, and by a visitor's hold, and shrinks away on it as it is
// taken out.
export class Stand {
  private readonly body: Object3D;
  private readonly tweens: Tweens;
  private readonly up = { fall: 0, hold: 0 };
  // The owners of the tweens of its fall, or of its shrinking away, and of the hold's, which
  // runs beside the fall.
  private readonly falling = {};
  private readonly holding = {};

  constructor(body: Object3D, tweens: Tweens) {
    this.body = body;
    this.tweens = tweens;
  }

  // The tool drops onto its place from DROP_H, stretched a little by its fall. As it touches the
  // floor `landed` is told, for the dust; then it squashes, bounces once and settles.
  drop(landed: () => void): void {
    const { body, tweens, up } = this;
    tweens.cancel(this.falling);
    up.fall = DROP_H;
    body.scale.set(1, 1, 1);
    this.place();
    tweens.to({}, {}, DROP_MS, {
      owner: this.falling,
      ease: EASE.inQ,
      onUpdate: (e) => {
        up.fall = DROP_H * (1 - e);
        body.scale.set(1 - 0.04 * e, 1 + 0.08 * e, 1 - 0.04 * e);
        this.place();
      },
      onDone: () => {
        landed();
        tweens.to({}, {}, LAND_MS, {
          owner: this.falling,
          onUpdate: (k) => {
            const s = 0.18 * Math.exp(-5.5 * k) * Math.cos(3.4 * Math.PI * k);
            body.scale.set(1 + s * 0.6, 1 - s, 1 + s * 0.6);
            up.fall = k > 0.1 && k < 0.42 ? 0.1 * Math.sin((Math.PI * (k - 0.1)) / 0.32) : 0;
            this.place();
          },
          onDone: () => {
            body.scale.set(1, 1, 1);
            up.fall = 0;
            this.place();
          },
        });
      },
    });
  }

  // A visitor's hold lifts the tool: in a moment, or at once.
  lift(atOnce: boolean): void {
    this.hold(HOLD_H, atOnce ? 0 : LIFT_MS, EASE.outC);
  }

  // Let go, the tool settles back onto the floor, or is there at once.
  setDown(atOnce: boolean): void {
    this.hold(0, atOnce ? 0 : DOWN_MS, EASE.io);
  }

  // The tool shrinks away where it stands, on the floor, and `gone` is told once nothing of it
  // is left to see. Its body stays as small until rest() makes it whole again.
  leave(gone: () => void): void {
    const { body, tweens } = this;
    this.rest();
    tweens.to({}, {}, LEAVE_MS, {
      owner: this.falling,
      ease: EASE.inQ,
      onUpdate: (e) => body.scale.setScalar(Math.max(0.001, 1 - e)),
      onDone: gone,
    });
  }

  // On the floor at once, whole: no fall, no hold, and no shrinking away.
  rest(): void {
    this.tweens.cancel(this.falling);
    this.tweens.cancel(this.holding);
    this.up.fall = 0;
    this.up.hold = 0;
    this.body.scale.set(1, 1, 1);
    this.place();
  }

  private hold(to: number, ms: number, ease: (k: number) => number): void {
    this.tweens.cancel(this.holding);
    if (ms === 0) {
      this.up.hold = to;
      this.place();
      return;
    }
    this.tweens.to(this.up, { hold: to }, ms, {
      owner: this.holding,
      ease,
      onUpdate: () => this.place(),
    });
  }

  private place(): void {
    this.body.position.y = this.up.fall + this.up.hold;
  }
}
