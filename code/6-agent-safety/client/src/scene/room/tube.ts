// Requests on their way, as glowing capsules (mockup 574–591, 1795–1818): they ride the path
// they are given to the door, and go on from there by a route, or hold there, or come back by
// the way they went. The booth room gives them a way of its own, from a tool or the robot, and
// says which of them stands for which request (booth/requests.ts).
import {
  AdditiveBlending,
  CapsuleGeometry,
  Color,
  type Curve,
  type CurvePath,
  Group,
  LineCurve3,
  Mesh,
  type MeshStandardMaterial,
  QuadraticBezierCurve3,
  Sprite,
  SpriteMaterial,
  Vector3,
} from 'three';
import { EASE, type Ease, type Tweens } from '../engine/tween';
import { clamp, cyl, softTex, std } from '../helpers';
import { DOOR } from '../layout';
import { M } from '../materials';
import { C, COL } from '../palette';
import type { Particles } from './particles';

// The path a capsule takes beyond the tube, in the room's frame: where it waits in the hatch,
// against the closed door; just outside the door; and far off, where it goes (the mockup's
// CAP_WAIT, OUTSIDE and FAR).
export type CapsuleRoute = { wait: Vector3; out: Vector3; far: Vector3 };

// The route the capsules take unless given another: the booth room, whose door is lower, gives
// points of its own over it.
export const TUBE_ROUTE: CapsuleRoute = {
  wait: new Vector3(2.83, 2.62, DOOR.z),
  out: new Vector3(3.8, 2.7, DOOR.z + 0.1),
  far: new Vector3(7.6, 5.3, -3.0),
};

// What the capsules ride: the path to the door, and the place they set off from.
export type Tube = {
  // The path from the mouth to the hatch.
  curve: CurvePath<Vector3>;
  // Something went in or came out, by the path `way`, for a tube whose path is not always the
  // same.
  pop(fx: Particles, way?: Curve<Vector3>): void;
};

// A capsule's look: a request (green), one stopped (red), or one that carries the key (amber);
// its band's glow and its halo's.
type Kind = 'req' | 'bad' | 'wait';
type CapsuleTone = 'ok' | 'bad' | 'key';
const KIND_OF: Record<CapsuleTone, Kind> = { ok: 'req', bad: 'bad', key: 'wait' };
const LOOKS: Record<Kind, { colour: Color; band: number; halo: number }> = {
  req: { colour: COL.green, band: 9, halo: 2 },
  bad: { colour: COL.red, band: 6, halo: 2.6 },
  wait: { colour: COL.amber, band: 7, halo: 2 },
};

type Cap = {
  g: Group;
  band: MeshStandardMaterial;
  glow: Sprite;
  // When it was last sent, to reuse the oldest when all are out.
  since: number;
  // The tube's path as it was when this one was sent: it keeps to it, whatever the tube's is
  // by the time it comes back.
  way: Curve<Vector3> | null;
};

// How many capsules can be out at once, on their way, at the door or coming back. With all of
// them out, the next request takes the place of the oldest; the booth room first frees one that
// it can spare (booth/requests.ts, makesRoom).
const POOL = 3;
const UP = new Vector3(0, 1, 0);
const tangent = new Vector3();

// The capsules on the tube, in the room's frame (`into`). Of the tube they take its path, and pop
// its mouth as one goes in or comes out; from the path's end they go on by `route`. Each of
// leaves, stopped and returns answers the capsule it sent, by its group, for one who sends
// several to tell them apart and to read where each is.
export class Capsules {
  private readonly caps: Cap[] = [];
  private readonly tube: Pick<Tube, 'curve' | 'pop'>;
  private readonly tweens: Tweens;
  private readonly fx: Particles;
  private readonly route: CapsuleRoute;
  // The one stopped at the door, which holds there red until the next capsule.
  private held: Cap | null = null;

  constructor(
    into: Group,
    tube: Pick<Tube, 'curve' | 'pop'>,
    tweens: Tweens,
    fx: Particles,
    route: CapsuleRoute = TUBE_ROUTE,
  ) {
    this.tube = tube;
    this.tweens = tweens;
    this.fx = fx;
    this.route = route;
    const body = new CapsuleGeometry(0.05, 0.12, 6, 14);
    for (let i = 0; i < POOL; i++) {
      const g = new Group();
      const band = std({ color: C.n11, emissive: C.green, emissiveIntensity: 9, roughness: 0.3 });
      const shell = new Mesh(body, M.white);
      const ring = cyl(0.054, 0.054, 0.05, band, 24);
      const glow = new Sprite(
        new SpriteMaterial({
          map: softTex(),
          color: new Color(C.green).multiplyScalar(2),
          transparent: true,
          opacity: 0.85,
          blending: AdditiveBlending,
          depthWrite: false,
        }),
      );
      glow.scale.setScalar(0.44);
      glow.renderOrder = 8;
      g.add(shell, ring, glow);
      g.traverse((o) => {
        o.userData.noShadow = true;
      });
      g.visible = false;
      into.add(g);
      this.caps.push({ g, band, glow, since: 0, way: null });
    }
  }

  // A request goes out: up the tube from the inlet, through the door and away.
  leaves(tone: CapsuleTone): Group {
    const { wait, out, far } = this.route;
    const cap = this.take();
    const way = this.sets(cap);
    this.look(cap, KIND_OF[tone]);
    this.tube.pop(this.fx, way);
    this.ride(cap, way, 1700, EASE.io, false, () =>
      this.ride(cap, line(way.getPointAt(1), wait), 300, EASE.outQ, false, () =>
        this.ride(cap, line(wait, out), 360, EASE.inQ, false, () =>
          this.ride(
            cap,
            fly(out, far),
            900,
            EASE.lin,
            false,
            () => this.hide(cap),
            (e) => cap.g.scale.setScalar(1 - 0.85 * e),
          ),
        ),
      ),
    );
    return cap.g;
  }

  // A request is stopped: it rides to the door and holds there, red, until the next capsule.
  // `still`: it does not ride, and stands held at the door at once; or, `beside`, stands there
  // beside the one that is held, which stays as it is. `at` is where at the door it holds: the
  // door's middle unless said. Its way ends there, where whoever sends it made the way so.
  stopped(tone: CapsuleTone, still = false, beside = false, at?: Vector3): Group {
    const wait = at ?? this.route.wait;
    const cap = this.take(still && beside);
    const way = this.sets(cap);
    if (still) {
      cap.g.position.copy(wait);
      way.getTangentAt(1, tangent);
      if (tangent.lengthSq() > 1e-8) cap.g.quaternion.setFromUnitVectors(UP, tangent.normalize());
      this.look(cap, KIND_OF[tone]);
      if (!beside || this.held === null) this.held = cap;
      return cap.g;
    }
    this.look(cap, 'req');
    this.tube.pop(this.fx, way);
    this.ride(cap, way, 1700, EASE.io, false, () =>
      this.ride(cap, line(way.getPointAt(1), wait), 300, EASE.outQ, false, () => {
        this.look(cap, KIND_OF[tone]);
        this.held = cap;
      }),
    );
    return cap.g;
  }

  // A request comes back: from the door down the tube to the inlet. It is the one held at the door,
  // if one is; otherwise one comes back from there. With `which`, it is that capsule, from
  // wherever it is, by the way it went; if that one is not out, none comes back, and the answer
  // is null.
  returns(tone: CapsuleTone, which?: Group): Group | null {
    const out = which === undefined ? this.held : this.outOf(which);
    if (which !== undefined && out === null) return null;
    if (out !== null && out === this.held) this.held = null;
    const cap = out ?? this.take();
    this.tweens.cancel(cap);
    cap.g.scale.setScalar(1);
    if (out === null) {
      cap.g.position.copy(this.route.wait);
      this.sets(cap);
    }
    this.look(cap, KIND_OF[tone]);
    this.back(cap);
    return cap.g;
  }

  // A request that stood at the door is let out: `which` goes out through the door from where
  // it is, and away, with no ride to the door first. If it is not out, none goes, and the
  // answer is null.
  passes(tone: CapsuleTone, which: Group): Group | null {
    const { out, far } = this.route;
    const cap = this.outOf(which);
    if (cap === null) return null;
    if (cap === this.held) this.held = null;
    this.tweens.cancel(cap);
    cap.g.scale.setScalar(1);
    this.look(cap, KIND_OF[tone]);
    this.ride(cap, line(cap.g.position, out), 360, EASE.inQ, false, () =>
      this.ride(
        cap,
        fly(out, far),
        900,
        EASE.lin,
        false,
        () => this.hide(cap),
        (e) => cap.g.scale.setScalar(1 - 0.85 * e),
      ),
    );
    return cap.g;
  }

  // Takes a capsule away at once: the one given, if it is out, or with none given the one held
  // at the door.
  drop(which?: Group): void {
    const cap = which === undefined ? this.held : this.outOf(which);
    if (cap === null) return;
    if (cap === this.held) this.held = null;
    this.tweens.cancel(cap);
    this.hide(cap);
  }

  // The glows of those on their way shimmer; one held at the door glows steady.
  update(now: number): void {
    this.caps.forEach((cap, i) => {
      if (!cap.g.visible) return;
      const material = cap.glow.material;
      material.opacity = cap === this.held ? 0.85 : 0.7 + 0.25 * Math.sin(now * 0.009 + i);
    });
  }

  // None out: a snapshot.
  clear(): void {
    this.held = null;
    for (const cap of this.caps) {
      this.tweens.cancel(cap);
      cap.g.visible = false;
      cap.g.scale.setScalar(1);
    }
  }

  // The capsule of that group, if it is out.
  private outOf(which: Group): Cap | null {
    return this.caps.find((cap) => cap.g === which && cap.g.visible) ?? null;
  }

  // A capsule sets out, or back, by the tube's path as it is now.
  private sets(cap: Cap): Curve<Vector3> {
    cap.way = this.tube.curve;
    return cap.way;
  }

  // From where it is, at the door, to the tube's end, down the tube to the inlet, and out of its
  // mouth.
  private back(cap: Cap): void {
    const way = cap.way ?? this.sets(cap);
    this.ride(cap, line(cap.g.position, way.getPointAt(1)), 260, EASE.inQ, false, () =>
      this.ride(cap, way, 1450, EASE.io, true, () => {
        this.hide(cap);
        this.tube.pop(this.fx, way);
      }),
    );
  }

  // A capsule to send: a free one, else the oldest out. The one held at the door goes, as the next
  // capsule comes, unless it is to `keep` its place there.
  private take(keep = false): Cap {
    if (this.held !== null && !keep) {
      const held = this.held;
      this.held = null;
      this.tweens.cancel(held);
      this.tweens.to({}, {}, 200, {
        owner: held,
        ease: EASE.inQ,
        onUpdate: (e) => held.g.scale.setScalar(Math.max(0.01, 1 - e)),
        onDone: () => this.hide(held),
      });
    }
    const free = this.caps.find((cap) => !cap.g.visible);
    const cap = free ?? [...this.caps].sort((a, b) => a.since - b.since)[0];
    this.tweens.cancel(cap);
    cap.since = performance.now();
    cap.g.visible = true;
    cap.g.scale.setScalar(1);
    return cap;
  }

  private hide(cap: Cap): void {
    cap.g.visible = false;
    cap.g.scale.setScalar(1);
  }

  private look(cap: Cap, kind: Kind): void {
    const { colour, band, halo } = LOOKS[kind];
    cap.band.emissive.copy(colour);
    cap.band.emissiveIntensity = band;
    cap.glow.material.color.copy(colour).multiplyScalar(halo);
  }

  // Moves a capsule along a curve over `ms`, pointing along it; backwards when `rev`.
  private ride(
    cap: Cap,
    curve: Curve<Vector3>,
    ms: number,
    ease: Ease,
    rev: boolean,
    then?: () => void,
    onStep?: (e: number) => void,
  ): void {
    this.tweens.to({}, {}, ms, {
      owner: cap,
      ease,
      onUpdate: (e) => {
        const u = clamp(rev ? 1 - e : e, 0, 1);
        curve.getPointAt(u, cap.g.position);
        curve.getTangentAt(u, tangent);
        if (rev) tangent.negate();
        if (tangent.lengthSq() > 1e-8) cap.g.quaternion.setFromUnitVectors(UP, tangent.normalize());
        onStep?.(e);
      },
      onDone: then,
    });
  }
}

const line = (a: Vector3, b: Vector3) => new LineCurve3(a.clone(), b.clone());

// An arc from a to b, lifted at its middle (the mockup's flyCurve).
function fly(a: Vector3, b: Vector3, lift = 0.6): QuadraticBezierCurve3 {
  const mid = a.clone().lerp(b, 0.5);
  mid.y += lift;
  return new QuadraticBezierCurve3(a.clone(), mid, b.clone());
}
