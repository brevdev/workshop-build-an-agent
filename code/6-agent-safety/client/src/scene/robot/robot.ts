// The robot, the agent as the room shows it (mockup 815–888), and how it moves from frame to frame
// (mockup 2124–2176). Unlike the mockup's it stands calm and still while nothing happens, but for a
// blink every few seconds, so that an idle room draws nothing. It walks on little steps to what the
// agent uses, types at the desk, reaches for the rest, cheers once when a run goes well, beams when
// it is given a brain, and steps back, red-eyed, when one stops. With calm motion it glides instead
// of walking, and neither blinks nor hops. On the idle screen (scene/greeter) it peeks over the
// title with its hands on it, its head following the pointer (glance), and waves hello. And it
// sleeps: it lies down on its side on the floor, its eyes two closed curves and its antenna's
// light low, stirs without getting up, and wakes, gets up and stretches (lieDown, stir, getUp).
import {
  CapsuleGeometry,
  type CanvasTexture,
  CylinderGeometry,
  type Euler,
  ExtrudeGeometry,
  Group,
  Mesh,
  type MeshPhysicalMaterial,
  type MeshStandardMaterial,
  PlaneGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import { EASE, type Tweens } from '../engine/tween';
import {
  at,
  blob,
  clamp,
  ctex,
  cv,
  cyl,
  led,
  lerp,
  phys,
  rbox,
  rrShape,
  sph,
  wrapA,
} from '../helpers';
import { CAMERA, GY, ROOM } from '../layout';
import { M } from '../materials';
import { C, COL } from '../palette';

export type Mood = 'idle' | 'thinking' | 'happy' | 'stopped';

// How its eyes and antenna glow: brightly, for the room, whose bloom spreads them into a green
// haze, and red brighter still when it stops; or plainly, their own green and no brighter, for a
// view without bloom, where so bright a glow would show as cream (the idle screen's greeter).
export type Glow = 'bloom' | 'plain';

// How it holds its arms at an object: typing at the desk, reaching out with one hand for most
// things, and with both for the cabinet's drawers; and on the idle screen, both forward, its
// hands resting on the wall it peeks over.
export type Pose = 'type' | 'reach' | 'reach2' | 'rest';

// Whether it sleeps: awake; asleep, from the moment it starts down; or waking, from the moment it
// starts to get up until it stands and has stretched.
export type Slumber = 'awake' | 'asleep' | 'waking';

const FLOOR = ROOM.floor;
// Where the audience is, which the robot looks at when nothing else holds its eye: the camera's
// place in its view of the whole room, in the room's frame (CAMERA is in the scene's, GY lower).
const AUDIENCE = new Vector3(CAMERA.room.pos[0], CAMERA.room.pos[1] - GY, CAMERA.room.pos[2]);

// Its walk: the steps' cycle, in radians a second, and how long a walk takes by its length, never
// less than WALK_MIN_MS; with calm motion, a glide of GLIDE_MS.
const STEP_RATE = 11;
// The robot's size: three quarters of the mockup's 1.1, the owner's call of 2026-11-03 after seeing
// the room side by side at both sizes: the room around it reads uncrowded, and its bubble keeps
// off the objects' words. The heights the mockup gave for it, the top of its antenna and its eyes,
// scale with it.
const SIZE = 0.825;
const FROM_MOCKUP = SIZE / 1.1;

const WALK_MS_PER_UNIT = 560;
const WALK_MIN_MS = 650;
const GLIDE_MS = 300;
// How far it steps back when it stops.
const STEP_BACK = 0.15;
// How high a hop lifts it, at the top of its arc.
const HOP_HEIGHT = 0.24;
// A blink every 4 to 6 s, unless it is given a pace of its own, quick while idle and slow while
// thinking.
const BLINK_EVERY = { from: 4000, to: 6000 };
// How quickly its head turns to where it looks, as a share of the way a second: gently, unless it
// is given a pace of its own.
const LOOK_RATE = 5;
const BLINK_MS = { idle: 200, thinking: 450 };
// While it thinks it looks up and aside, its head tipped.
const THINK = { yaw: 0.45, pitch: -0.5, roll: 0.1 };
// Close enough to where a limb or the head eases to: it is there, and stops.
const NEAR = 1e-3;
// How far a glance turns its head, all the way to one side or down: about a third of its neck's
// turn, and a gentle nod.
const GLANCE = { yaw: 0.6, pitch: 0.3 };
// Its hands on a wall: both arms raised forward and a little apart, the middle of each hand, its
// rounded end, `hand` down its arm from its shoulder.
const REST = { x: -1.9, z: 0.2, hand: 0.24 };
// A wave: its left arm up by its head and a little forward, swinging `arc` each way `swings` times
// over WAVE_MS, the first and last `ease` of which raise it and put it back. It stands `lift`
// taller meanwhile, as on tiptoe, so that its short arm clears a wall it peeks over, rising over
// the first `rise` of the wave and back over the last: slowly enough that a hand on the wall,
// whose arm pivots to keep it at its height, keeps up.
export const WAVE_MS = 1800;
const WAVE = { x: 0.25, z: -2.8, arc: 0.3, swings: 3, ease: 0.18, lift: 0.1, rise: 0.35 };
// How long its eyes beam as it is given a brain (brainIn), happy whatever its mood.
export const BRAIN_IN_MS = 1200;
// Asleep, it lies on its side on the floor, its head toward its own +x and its face still turned
// the way it faced: tipped over by `roll`, a little short of flat, so that it rests on its body
// and on the side of its head; turned by `spin` about its own length, a little onto its back,
// so that its face looks up to whoever looks down at the room; and slid `x` along the floor
// the other way, so that it lies across the place it stood on. Its arms lie slack, the one
// under it forward on the floor and the one over it forward along its body; its antenna's light
// and its eyes' are down to `antenna` and `eyes` of their glow.
const LIE = {
  roll: -(Math.PI / 2 - 0.12),
  spin: -0.35,
  x: -0.45,
  arms: { lx: -1.4, lz: 0.5, rx: -1.35, rz: 0.3 },
  antenna: 0.12,
  eyes: 0.6,
};
// What of it can rest on the floor, each a circle in its own upright frame, [across, up, radius]:
// its feet, its body, the rounded corners of its head on the side it lies on, as far across as
// they are once it has turned onto them, and the rim of its ear there.
const RESTS: [number, number, number][] = [
  [-0.17, 0.085, 0.085],
  [0.17, 0.085, 0.085],
  [0, 0.56, 0.42],
  [0.305, 1.22, 0.2],
  [0.305, 1.5, 0.2],
  [0.503, 1.25, 0.015],
  [0.503, 1.47, 0.015],
];
// Going to sleep takes about a second: its eyes droop for `droop` ms, `sink.delay` ms on it sinks
// onto its side over `sink.ms`, and it settles over `land` ms with a small bounce, `bounce` high,
// squashed by `squash` as it lands and rocking by `rock`.
const SLEEP = {
  droop: 340,
  sink: { delay: 160, ms: 560 },
  land: 330,
  bounce: 0.05,
  squash: 0.07,
  rock: 0.07,
};
export const SLEEP_MS = SLEEP.sink.delay + SLEEP.sink.ms + SLEEP.land;
// Stirring, it opens the eye that is uppermost half way, over `ms`, and its head comes up by
// `roll`.
const STIR = { ms: 260, roll: 0.3 };
// Waking: its eyes open over `eyes` ms, `rise.delay` ms on it gets up over `rise.ms`, and then it
// stretches both arms up once over `stretch` ms, `tall` taller on tiptoe, while its eyes beam. It
// stands, awake, WAKE_MS on; its eyes beam for BRAIN_IN_MS from the stretch's start.
const WAKE = {
  eyes: 240,
  rise: { delay: 120, ms: 620 },
  stretch: 760,
  arms: 2.75,
  back: 0.3,
  tall: 0.06,
};
export const WAKE_MS = WAKE.rise.delay + WAKE.rise.ms + WAKE.stretch;
const GLOW: Record<Glow, { eyes: number; antenna: number; stopped: number }> = {
  bloom: { eyes: 8, antenna: 7, stopped: 10 },
  plain: { eyes: 1, antenna: 1, stopped: 1 },
};

export class Robot {
  readonly root = new Group();
  mood: Mood = 'idle';
  pose: Pose | null = null;
  // What its head turns to, in the room's frame; null for the audience.
  look: Vector3 | null = null;
  // Where its head turns instead, on the idle screen, where it follows the pointer across the page:
  // a share of its turn each way, -1 to 1, to the right and down as the audience sees it, facing
  // them. Null: by `look`.
  glance: { x: number; y: number } | null = null;
  // On its way somewhere, on its steps (not with calm motion, where it glides).
  walking = false;
  // Whether it sleeps (lieDown, getUp).
  slumber: Slumber = 'awake';

  private readonly tweens: Tweens;
  private readonly calm: () => boolean;
  private readonly blinkEvery: { from: number; to: number };
  private readonly lookRate: number;
  private readonly glow: { eyes: number; antenna: number; stopped: number };
  private readonly bob = new Group();
  private readonly head = new Group();
  private readonly armL = new Group();
  private readonly armR = new Group();
  private readonly footL: Mesh;
  private readonly footR: Mesh;
  private readonly shade: Mesh;
  private readonly eyes: MeshPhysicalMaterial;
  private readonly antenna: MeshStandardMaterial;
  private readonly eyeCanvas: CanvasRenderingContext2D;
  private readonly eyeTex: CanvasTexture;
  private eyeKey = '';
  // A hop's lift and squash, and the cheer's arms up (0 to 1).
  private readonly hop = { y: 0, squash: 0 };
  private readonly cheer = { k: 0 };
  // A wave's left arm up (0 to 1), how far it has swung, and how much taller it stands for it.
  private readonly waving = { k: 0, swing: 0, lift: 0 };
  // Its sleep, each from 0 to 1: how far down it lies (k), how far its eyes have shut (lids),
  // how far the eye that stirs has opened (peek), and how far it stretches as it gets up; and
  // its landing's bounce, squash and rock.
  private readonly down = { k: 0, lids: 0, peek: 0, stretch: 0, bounce: 0, squash: 0, rock: 0 };
  // Down on the floor and settled, its landing over; and stirred in its sleep, its head up a
  // little.
  private landed = false;
  private stirred = false;
  // Where the head has turned to, easing toward where it looks.
  private readonly gaze = { yaw: 0, pitch: 0, roll: 0 };
  private blinkAt: number | null = null;
  private blinkBooked = false;
  // The happy eyes of a beam, while it lasts.
  private beaming = false;
  // The owners of its tweens: its moves, its turns, its hops, its cheers, its waves, its blinks,
  // its beams, its lying down and getting up, and its stirring.
  private readonly moves = {};
  private readonly turns = {};
  private readonly hops = {};
  private readonly cheers = {};
  private readonly waves = {};
  private readonly blinks = {};
  private readonly beams = {};
  private readonly sleeps = {};
  private readonly stirs = {};

  // `own` gives it ways of its own, for a view other than the room's: how often it blinks, how
  // quickly its head turns, and how its eyes and antenna glow.
  constructor(
    tweens: Tweens,
    calm: () => boolean,
    own: { blinkEvery?: { from: number; to: number }; lookRate?: number; glow?: Glow } = {},
  ) {
    this.tweens = tweens;
    this.calm = calm;
    this.blinkEvery = own.blinkEvery ?? BLINK_EVERY;
    this.lookRate = own.lookRate ?? LOOK_RATE;
    this.glow = GLOW[own.glow ?? 'bloom'];
    const [c, g] = cv(256, 160);
    this.eyeCanvas = g;
    this.eyeTex = ctex(c);
    this.antenna = led(C.green, this.glow.antenna);
    this.eyes = phys({
      color: C.black,
      roughness: 0.2,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      emissive: C.green,
      emissiveIntensity: this.glow.eyes,
      emissiveMap: this.eyeTex,
    });
    // A plain glow is its green as it is: past the tone mapping, which would pale it; and its eyes
    // are drawn alone, with no gloss of their own, so that the face behind them keeps its own.
    if (own.glow === 'plain') {
      this.antenna.toneMapped = false;
      this.eyes.toneMapped = false;
      this.eyes.transparent = true;
      this.eyes.alphaMap = this.eyeTex;
      this.eyes.clearcoat = 0;
      this.eyes.specularIntensity = 0;
    }

    const { root, bob, head, armL, armR } = this;
    root.add(bob);
    // Its body turns about its own length first, and then tips over (frame).
    bob.rotation.order = 'ZYX';
    const footGeo = new CapsuleGeometry(0.085, 0.13, 6, 14);
    footGeo.rotateX(Math.PI / 2);
    this.footL = at(new Mesh(footGeo, M.graphite), -0.17, 0.085, 0.04);
    this.footR = at(new Mesh(footGeo, M.graphite), 0.17, 0.085, 0.04);
    bob.add(this.footL, this.footR);
    const body = sph(0.42, M.white, 48, 32);
    body.scale.set(1, 1, 0.88);
    bob.add(at(body, 0, 0.56, 0));
    const badge = cyl(0.075, 0.075, 0.03, M.green, 32);
    badge.rotation.x = Math.PI / 2;
    bob.add(at(badge, 0, 0.6, 0.36));
    const armGeo = new CapsuleGeometry(0.068, 0.2, 6, 12);
    armGeo.translate(0, -0.14, 0);
    at(armL, -0.41, 0.7, 0);
    at(armR, 0.41, 0.7, 0);
    armL.rotation.z = -0.28;
    armR.rotation.z = 0.28;
    // Each arm is marked as one, for a view that draws its hands apart from the rest of it.
    for (const arm of [armL, armR]) {
      const mesh = new Mesh(armGeo, M.white);
      mesh.userData.arm = true;
      arm.add(mesh);
    }
    bob.add(armL, armR);
    bob.add(at(cyl(0.13, 0.15, 0.1, M.graphite, 24), 0, 0.99, 0));

    // The head: a rounded white box with a black screen face, its eyes drawn on the screen.
    bob.add(at(head, 0, 1.02, 0));
    head.add(at(rbox(0.94, 0.68, 0.7, 0.2, M.white, 6), 0, 0.34, 0));
    const face = new ExtrudeGeometry(rrShape(0.74, 0.48, 0.14), {
      depth: 0.03,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 3,
      curveSegments: 10,
    });
    head.add(at(new Mesh(face, M.screen), 0, 0.35, 0.318));
    const eyes = at(new Mesh(new PlaneGeometry(0.64, 0.4), this.eyes), 0, 0.35, 0.3625);
    eyes.userData.noShadow = true;
    head.add(eyes);
    const earGeo = new CylinderGeometry(0.11, 0.11, 0.08, 32);
    earGeo.rotateZ(Math.PI / 2);
    head.add(at(new Mesh(earGeo, M.graphite), -0.49, 0.34, 0));
    head.add(at(new Mesh(earGeo, M.graphite), 0.49, 0.34, 0));
    const ringGeo = new TorusGeometry(0.1, 0.014, 10, 32);
    ringGeo.rotateY(Math.PI / 2);
    head.add(at(new Mesh(ringGeo, M.green), -0.535, 0.34, 0));
    head.add(at(new Mesh(ringGeo, M.green), 0.535, 0.34, 0));
    head.add(at(cyl(0.016, 0.016, 0.24, M.graphite, 10), 0.16, 0.8, 0));
    const bulb = sph(0.058, this.antenna, 20, 14);
    bulb.userData.noShadow = true;
    head.add(at(bulb, 0.16, 0.95, 0));

    root.scale.setScalar(SIZE);
    // Its soft shadow, which lies under it as it lies.
    this.shade = at(blob(1.3, 1.1, 0.5), 0, 0.006, 0);
    root.add(this.shade);
    root.traverse((o) => {
      o.userData.robot = true;
    });
    this.drawEyes('idle', 1, 0, 0, 0, 0);
  }

  // Where a bubble over it points: just over its head and antenna, in the scene's frame; and as
  // it lies, just over the middle of its head, which is then on its side.
  headTop(out: Vector3): Vector3 {
    this.head.getWorldPosition(out);
    out.y += 1.08 * FROM_MOCKUP;
    const lying = this.down.k;
    if (lying === 0) return out;
    const middle = this.head.localToWorld(new Vector3(0, 0.34, 0));
    middle.y += 0.68 * FROM_MOCKUP;
    return out.lerp(middle, lying);
  }

  setMood(mood: Mood): void {
    this.mood = mood;
    if (mood === 'happy') {
      this.cheerOnce();
      this.hopOnce();
    }
  }

  // Given a brain, as Build your agent gives it one: it cheers and hops, as when it turns happy,
  // and its eyes beam for BRAIN_IN_MS, over its mood, which they show again after: the mood itself
  // stays as it was. With calm motion only its eyes beam.
  brainIn(): void {
    if (!this.calm()) {
      this.cheerOnce();
      this.hopOnce();
    }
    this.beam();
  }

  // Goes to sleep on the floor where it stands, whatever it was doing: its eyes droop, it sinks
  // onto its side, and settles with a small bounce, SLEEP_MS in all; at once with `atOnce`, as a
  // snapshot has it, and with calm motion. Asleep it is idle, holds nothing and looks at nothing.
  lieDown(atOnce = false): void {
    this.stopMoving();
    for (const owner of [this.sleeps, this.stirs, this.hops, this.cheers]) {
      this.tweens.cancel(owner);
    }
    this.endWave();
    this.endBeam();
    this.hop.y = 0;
    this.hop.squash = 0;
    this.cheer.k = 0;
    this.slumber = 'asleep';
    this.mood = 'idle';
    this.pose = null;
    this.look = null;
    this.blinkAt = null;
    this.stirred = false;
    this.landed = false;
    const { down } = this;
    Object.assign(down, { peek: 0, stretch: 0, bounce: 0, squash: 0, rock: 0 });
    if (atOnce || this.calm()) {
      down.k = 1;
      down.lids = 1;
      this.landed = true;
      this.settle();
      return;
    }
    const owner = this.sleeps;
    this.tweens.to(down, { lids: 1 }, SLEEP.droop, { owner, ease: EASE.io });
    this.tweens.to(down, { k: 1 }, SLEEP.sink.ms, {
      owner,
      delay: SLEEP.sink.delay,
      ease: EASE.inQ,
      onDone: () =>
        // It lands: squashed against the floor, up once, and rocking to rest.
        this.tweens.to({}, {}, SLEEP.land, {
          owner,
          onUpdate: (_e, k) => {
            down.squash = k < 0.4 ? SLEEP.squash * Math.sin((k / 0.4) * Math.PI) : 0;
            down.bounce = k > 0.15 ? SLEEP.bounce * Math.sin(((k - 0.15) / 0.85) * Math.PI) : 0;
            down.rock = SLEEP.rock * Math.sin(k * 2 * Math.PI) * (1 - k);
          },
          onDone: () => {
            Object.assign(down, { bounce: 0, squash: 0, rock: 0 });
            this.landed = true;
          },
        }),
    });
  }

  // Whether it lies asleep, down and still: not on its way down, nor stirred.
  lying(): boolean {
    return this.slumber === 'asleep' && this.landed && !this.stirred;
  }

  // Stirs in its sleep, or sinks back: the eye that is uppermost opens half way and its head
  // comes up a little, and both go back. It does not get up. With calm motion its eye opens and
  // shuts at once, and its head stays down.
  stir(on: boolean): void {
    if (this.slumber !== 'asleep' || on === this.stirred) return;
    this.stirred = on;
    this.tweens.cancel(this.stirs);
    if (this.calm()) this.down.peek = on ? 1 : 0;
    else this.tweens.to(this.down, { peek: on ? 1 : 0 }, STIR.ms, { owner: this.stirs });
  }

  // Wakes: its eyes open, it gets up, and it stretches both arms up once, its eyes beaming as
  // when it is given a brain; `stood` is called once it stands, WAKE_MS on, while its eyes still
  // beam. At once with `atOnce`, as a snapshot has it, with no stretch and no beam; and at once
  // with calm motion, where only its eyes beam. Awake already, it stands as it is.
  getUp(stood: () => void, atOnce = false): void {
    if (this.slumber === 'awake') {
      stood();
      return;
    }
    this.tweens.cancel(this.sleeps);
    this.tweens.cancel(this.stirs);
    this.stirred = false;
    this.landed = false;
    const { down } = this;
    Object.assign(down, { peek: 0, bounce: 0, squash: 0, rock: 0 });
    if (atOnce || this.calm()) {
      Object.assign(down, { k: 0, lids: 0, stretch: 0 });
      this.slumber = 'awake';
      if (!atOnce) this.beam();
      this.settle();
      stood();
      return;
    }
    this.slumber = 'waking';
    const owner = this.sleeps;
    this.tweens.to(down, { lids: 0 }, WAKE.eyes, { owner, ease: EASE.io });
    this.tweens.to(down, { k: 0 }, WAKE.rise.ms, {
      owner,
      delay: WAKE.rise.delay,
      ease: EASE.io,
      onDone: () => {
        this.beam();
        // Its arms go up, hold, and come down.
        this.tweens.to({}, {}, WAKE.stretch, {
          owner,
          onUpdate: (_e, k) => {
            down.stretch = EASE.io(clamp(Math.min(k / 0.38, (1 - k) / 0.42), 0, 1));
          },
          onDone: () => {
            down.stretch = 0;
            this.slumber = 'awake';
            stood();
          },
        });
      },
    });
  }

  // Stands at (x, z), facing `face`, awake, at once: a snapshot.
  placeAt(x: number, z: number, face: number): void {
    this.stopMoving();
    for (const owner of [this.hops, this.cheers, this.sleeps, this.stirs]) {
      this.tweens.cancel(owner);
    }
    this.endBeam();
    this.root.position.set(x, FLOOR, z);
    this.root.rotation.y = face;
    this.hop.y = 0;
    this.hop.squash = 0;
    this.cheer.k = 0;
    this.endWave();
    this.slumber = 'awake';
    this.stirred = false;
    this.landed = false;
    Object.assign(this.down, { k: 0, lids: 0, peek: 0, stretch: 0, bounce: 0, squash: 0, rock: 0 });
    this.pose = null;
    this.look = null;
    this.settle();
  }

  // Walks to (x, z) and turns to `face` there, then calls `arrived`: it turns toward the spot and
  // steps there, or with calm motion glides there in GLIDE_MS.
  walkTo(x: number, z: number, face: number, arrived: () => void): void {
    this.stopMoving();
    this.pose = null;
    this.look = null;
    const from = this.root.position.clone();
    const to = new Vector3(x, FLOOR, z);
    const d = from.distanceTo(to);
    if (d < 0.02) {
      this.turnTo(face, 320);
      arrived();
      return;
    }
    if (this.calm()) {
      const yaw0 = this.root.rotation.y;
      const turn = wrapA(face - yaw0);
      this.tweens.to({}, {}, GLIDE_MS, {
        owner: this.moves,
        ease: EASE.io,
        onUpdate: (e) => {
          this.root.position.lerpVectors(from, to, e);
          this.root.rotation.y = yaw0 + turn * e;
        },
        onDone: arrived,
      });
      return;
    }
    this.turnTo(Math.atan2(to.x - from.x, to.z - from.z), 240);
    this.walking = true;
    this.tweens.to({}, {}, Math.max(WALK_MIN_MS, d * WALK_MS_PER_UNIT), {
      owner: this.moves,
      ease: EASE.io,
      delay: 140,
      onUpdate: (e) => this.root.position.lerpVectors(from, to, e),
      onDone: () => {
        this.walking = false;
        this.turnTo(face, 320);
        arrived();
      },
    });
  }

  turnTo(yaw: number, ms: number): void {
    this.tweens.cancel(this.turns);
    const yaw0 = this.root.rotation.y;
    const turn = wrapA(yaw - yaw0);
    this.tweens.to({}, {}, ms, {
      owner: this.turns,
      ease: EASE.io,
      onUpdate: (e) => {
        this.root.rotation.y = yaw0 + turn * e;
      },
    });
  }

  // A small step back, as it stops.
  stepBack(done: () => void): void {
    this.tweens.cancel(this.moves);
    this.walking = false;
    const p = this.root.position.clone();
    const yaw = this.root.rotation.y;
    const back = new Vector3(-Math.sin(yaw), 0, -Math.cos(yaw)).multiplyScalar(STEP_BACK);
    this.tweens.to({}, {}, 380, {
      owner: this.moves,
      ease: EASE.outC,
      onUpdate: (e) => this.root.position.copy(p).addScaledVector(back, e),
      onDone: done,
    });
  }

  // Moves it to `now`, the clock's time in ms, `dt` ms after the last frame. True while some of it
  // still moves: its steps, its typing, a blink, or a limb or its head on their way.
  update(now: number, dt: number): boolean {
    const ease = (rate: number) => 1 - Math.exp(-(dt / 1000) * rate);
    const moving = this.frame(now, ease(16), ease(this.lookRate));
    this.bookBlink();
    return moving;
  }

  // Everything that eases at its end now, and no blink: the robot at rest.
  settle(): void {
    this.blinkAt = null;
    this.walking = false;
    this.frame(performance.now(), 1, 1);
  }

  // Stops its moves where they are, and its steps.
  stopMoving(): void {
    this.tweens.cancel(this.moves);
    this.tweens.cancel(this.turns);
    this.walking = false;
  }

  // Every tween of its own gone, for good.
  stop(): void {
    this.stopMoving();
    for (const owner of [this.hops, this.cheers, this.waves, this.blinks, this.sleeps, this.stirs])
      this.tweens.cancel(owner);
    this.endBeam();
    this.blinkBooked = false;
  }

  // One hop, which calm motion leaves out (mockup 1378). It never drops first. In the air, as a
  // hop that comes in the middle of one finds it, it rises on from there to the top of its arc,
  // halfway, and comes down to the floor. On tiptoe, as a wave that stops for it had it standing,
  // it starts from as tall, and its own rise takes over from there while its arm comes down:
  // never higher than a hop alone.
  hopOnce(): void {
    if (this.calm()) return;
    this.tweens.cancel(this.hops);
    const airborne = this.hop.y;
    const tiptoe = this.waving.lift;
    this.endWave();
    this.tweens.to({}, {}, 400, {
      owner: this.hops,
      onUpdate: (k) => {
        const below = HOP_HEIGHT - (k < 0.5 ? airborne : 0);
        const arc = HOP_HEIGHT - below * (1 - 2 * k) ** 2;
        this.hop.y = Math.max(arc, tiptoe * Math.max(0, 1 - k / 0.2));
        // It crouches to spring, flies a little stretched, and squashes as it lands.
        if (k < 0.15) this.hop.squash = -0.08 * (k / 0.15);
        else if (k > 0.85) this.hop.squash = 0.1 * Math.sin(((k - 0.85) / 0.15) * Math.PI);
        else this.hop.squash = 0.04;
      },
      onDone: () => {
        this.hop.y = 0;
        this.hop.squash = 0;
      },
    });
  }

  // Waves hello, once: its left arm up by its head, swinging to and fro, and back where it was.
  // Calm motion leaves it out.
  wave(): void {
    if (this.calm()) return;
    this.tweens.cancel(this.waves);
    this.tweens.to({}, {}, WAVE_MS, {
      owner: this.waves,
      onUpdate: (_e, k) => {
        this.waving.k = EASE.io(clamp(Math.min(k, 1 - k) / WAVE.ease, 0, 1));
        this.waving.swing = Math.sin(k * WAVE.swings * 2 * Math.PI) * WAVE.arc;
        const tiptoe = clamp(Math.min(k, 1 - k) / WAVE.rise, 0, 1);
        this.waving.lift = (WAVE.lift * (1 - Math.cos(tiptoe * Math.PI))) / 2;
      },
      onDone: () => this.endWave(),
    });
  }

  // A wave over, or stopped where it was: its arm goes back as its pose holds it.
  private endWave(): void {
    this.tweens.cancel(this.waves);
    this.waving.k = 0;
    this.waving.swing = 0;
    this.waving.lift = 0;
  }

  // A beam over, or stopped: its eyes show its mood again.
  private endBeam(): void {
    this.tweens.cancel(this.beams);
    this.beaming = false;
  }

  // Its eyes beam for BRAIN_IN_MS, over its mood.
  private beam(): void {
    this.tweens.cancel(this.beams);
    this.beaming = true;
    this.tweens.after(BRAIN_IN_MS, () => this.endBeam(), this.beams);
  }

  // One frame: its body by its steps, or on the floor as far as it lies, its limbs and head eased
  // toward where they go by `limbs` and `look` (1: there at once), its eyes and its antenna.
  private frame(now: number, limbs: number, look: number): boolean {
    const ts = now / 1000;
    const step = this.walking ? Math.sin(ts * STEP_RATE) : 0;
    let moving = this.walking || this.pose === 'type';
    const { bob, hop, down } = this;
    // As it lies down it tips over onto its side, resting on whatever of it is lowest, turns a
    // little onto its back, and slides along the floor; landing, it is squashed against the
    // floor. Getting up, it stretches tall.
    const roll = LIE.roll * down.k + down.rock;
    const tall = WAKE.tall * down.stretch;
    bob.position.x = LIE.x * down.k;
    bob.position.y =
      Math.abs(step) * 0.05 + hop.y + this.waving.lift + tall + restingAt(roll) + down.bounce;
    bob.rotation.set(0, LIE.spin * down.k, step * 0.07 + roll);
    bob.scale.set(
      1 + hop.squash * 0.6 - down.squash - tall * 0.5,
      1 - hop.squash + down.squash * 0.5 + tall,
      1 + hop.squash * 0.6 + down.squash * 0.5 - tall * 0.5,
    );
    this.footL.position.y = 0.085 + Math.max(0, step) * 0.07;
    this.footR.position.y = 0.085 + Math.max(0, -step) * 0.07;
    // Its shadow lies under its middle, as long as it is.
    this.shade.position.x = (LIE.x + 0.86) * down.k;
    this.shade.scale.x = 1 + 0.55 * down.k;

    const arms = this.armsAt(ts, step);
    for (const [rotation, key, to] of [
      [this.armL.rotation, 'x', arms.lx],
      [this.armR.rotation, 'x', arms.rx],
      [this.armL.rotation, 'z', arms.lz],
      [this.armR.rotation, 'z', arms.rz],
    ] as const) {
      if (approach(rotation, key, to, limbs)) moving = true;
    }
    const aim = this.aim();
    for (const key of ['yaw', 'pitch', 'roll'] as const) {
      if (approach(this.gaze, key, aim[key], look)) moving = true;
    }
    this.head.rotation.set(this.gaze.pitch, this.gaze.yaw, this.gaze.roll);

    let blink = 1;
    if (this.blinkAt !== null) {
      const length = this.mood === 'thinking' ? BLINK_MS.thinking : BLINK_MS.idle;
      const k = (now - this.blinkAt) / length;
      if (k >= 1) this.blinkAt = null;
      else {
        blink = Math.abs(Math.cos(Math.max(0, k) * Math.PI));
        moving = true;
      }
    }
    const shown: Mood = this.beaming ? 'happy' : this.mood;
    const tenth = (v: number) => Math.round(v * 10) / 10;
    // Its eyes look where its head has turned, and straight ahead as they shut.
    const open = 1 - down.lids;
    this.drawEyes(
      shown,
      tenth(blink),
      tenth(clamp(this.gaze.yaw * 0.8, -1, 1) * open),
      tenth(clamp(this.gaze.pitch * 1.5, -1, 1) * open),
      tenth(down.lids),
      tenth(down.peek),
    );
    // Its eyes and antenna glow green, and red when it stops; low as it sleeps.
    const red = shown === 'stopped';
    const awake = red ? this.glow.stopped : this.glow.antenna;
    this.eyes.emissive.copy(red ? COL.red : COL.green);
    this.eyes.emissiveIntensity = this.glow.eyes * lerp(1, LIE.eyes, down.lids);
    this.antenna.emissive.copy(red ? COL.red : COL.green);
    this.antenna.emissiveIntensity = awake * lerp(1, LIE.antenna, down.lids);
    return moving;
  }

  // Where its arms go: swinging as it steps, up while it cheers, else as its pose holds them; its
  // left one up while it waves; slack on the floor as far as it lies; and both up over its head,
  // a little back, as it stretches.
  private armsAt(ts: number, step: number): { lx: number; rx: number; lz: number; rz: number } {
    const c = this.cheer.k;
    const arms = {
      lx: step * 0.55,
      rx: -step * 0.55,
      lz: lerp(-0.28, -1.9, c),
      rz: lerp(0.28, 1.9, c),
    };
    switch (this.pose) {
      case 'type':
        arms.lx = -1.2 + Math.max(0, Math.sin(ts * 21)) * 0.22;
        arms.rx = -1.2 + Math.max(0, Math.sin(ts * 21 + 1.7)) * 0.22;
        arms.lz = -0.1;
        arms.rz = 0.1;
        break;
      case 'reach':
        arms.rx = -1.5;
        arms.rz = 0.1;
        break;
      case 'reach2':
        arms.lx = -1.45;
        arms.rx = -1.45;
        arms.lz = -0.08;
        arms.rz = 0.08;
        break;
      case 'rest': {
        // Standing taller, it pivots its arms down, so that its hands stay at their height.
        const x = restOn(this.waving.lift);
        arms.lx = x;
        arms.rx = x;
        arms.lz = -REST.z;
        arms.rz = REST.z;
        break;
      }
    }
    const w = this.waving;
    if (w.k > 0) {
      arms.lx = lerp(arms.lx, WAVE.x, w.k);
      arms.lz = lerp(arms.lz, WAVE.z + w.swing, w.k);
    }
    const { k, stretch } = this.down;
    if (k > 0) {
      // They are slack before it is down: the one under it is clear of the floor as it lands.
      const slack = Math.min(1, k * 1.8);
      arms.lx = lerp(arms.lx, LIE.arms.lx, slack);
      arms.lz = lerp(arms.lz, LIE.arms.lz, slack);
      arms.rx = lerp(arms.rx, LIE.arms.rx, slack);
      arms.rz = lerp(arms.rz, LIE.arms.rz, slack);
    }
    if (stretch > 0) {
      arms.lx = lerp(arms.lx, WAKE.back, stretch);
      arms.rx = lerp(arms.rx, WAKE.back, stretch);
      arms.lz = lerp(arms.lz, -WAKE.arms, stretch);
      arms.rz = lerp(arms.rz, WAKE.arms, stretch);
    }
    return arms;
  }

  // Where its head turns, relative to its body: as its glance says, or to what it looks at, or the
  // audience, within a turn of its neck (mockup 2150–2161); up and aside while it thinks.
  // Asleep, and until it is half way up again, it lies straight on its body, and comes up a
  // little while it is stirred, though not with calm motion.
  private aim(): { yaw: number; pitch: number; roll: number } {
    if (this.slumber === 'asleep' || this.down.k > 0.5) {
      return { yaw: 0, pitch: 0, roll: this.stirred && !this.calm() ? STIR.roll : 0 };
    }
    const { yaw, pitch } =
      this.glance === null ? this.toward(this.look ?? AUDIENCE) : glanced(this.glance);
    if (this.mood !== 'thinking') return { yaw, pitch, roll: 0 };
    return { yaw: clamp(yaw + THINK.yaw, -1.05, 1.05), pitch: THINK.pitch, roll: THINK.roll };
  }

  // The turn of its head toward `target`, in the room's frame.
  private toward(target: Vector3): { yaw: number; pitch: number } {
    const p = this.root.position;
    const toward = Math.atan2(target.x - p.x, target.z - p.z);
    const yaw = clamp(wrapA(toward - this.root.rotation.y), -1.05, 1.05);
    const dy = target.y - (p.y + 1.3 * FROM_MOCKUP);
    const dh = Math.hypot(target.x - p.x, target.z - p.z);
    return { yaw, pitch: clamp(-Math.atan2(dy, dh), -0.45, 0.32) * 0.8 };
  }

  // A blink booked on the scene's tweens while it may blink: awake, idle or thinking, without calm
  // motion. The tween wakes the frames for it when it comes, and the blink then lasts its BLINK_MS.
  private bookBlink(): void {
    const may = () =>
      !this.calm() &&
      this.slumber === 'awake' &&
      (this.mood === 'idle' || this.mood === 'thinking');
    if (!may()) {
      if (this.blinkBooked) this.tweens.cancel(this.blinks);
      this.blinkBooked = false;
      return;
    }
    if (this.blinkBooked || this.blinkAt !== null) return;
    this.blinkBooked = true;
    const { from, to } = this.blinkEvery;
    const wait = from + Math.random() * (to - from);
    this.tweens.after(
      wait,
      () => {
        this.blinkBooked = false;
        if (may()) this.blinkAt = performance.now();
      },
      this.blinks,
    );
  }

  // Its arms up and down again, once.
  private cheerOnce(): void {
    this.tweens.cancel(this.cheers);
    this.tweens.to(this.cheer, { k: 1 }, 300, {
      owner: this.cheers,
      ease: EASE.outC,
      onDone: () =>
        this.tweens.to(this.cheer, { k: 0 }, 500, {
          owner: this.cheers,
          ease: EASE.io,
          delay: 450,
        }),
    });
  }

  // Its eyes on their screen (mockup 820–844): arcs when happy, chevrons when stopped, else two
  // rounded bars, shut `blink` of the way, glancing by gx and gy. As it falls asleep the bars
  // droop from the top, `shut` of the way, and shut they are two closed curves, hanging like
  // lashes; the eye that stirs opens again from its foot, half way at a `peek` of 1. Drawn only
  // when they change, as the texture goes to the GPU each time.
  private drawEyes(
    mood: Mood,
    blink: number,
    gx: number,
    gy: number,
    shut: number,
    peek: number,
  ): void {
    const key = `${mood}|${blink}|${gx}|${gy}|${shut}|${peek}`;
    if (key === this.eyeKey) return;
    this.eyeKey = key;
    const g = this.eyeCanvas;
    g.fillStyle = C.black;
    g.fillRect(0, 0, 256, 160);
    g.fillStyle = C.white;
    g.strokeStyle = C.white;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    const cx = 128 + gx * 20;
    const cy = 80 + gy * 14;
    const dx = 52;
    if (shut >= 1) {
      for (const s of [-1, 1]) {
        const h = s === -1 ? 27 * peek : 0;
        if (h >= 7) {
          g.beginPath();
          g.roundRect(cx + s * dx - 17, cy + 27 - h, 34, h, Math.min(34, h) / 2);
          g.fill();
          continue;
        }
        g.lineWidth = 13;
        g.beginPath();
        g.moveTo(cx + s * dx - 23, cy + 2);
        g.quadraticCurveTo(cx + s * dx, cy + 30, cx + s * dx + 23, cy + 2);
        g.stroke();
      }
    } else if (mood === 'happy') {
      g.lineWidth = 15;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.arc(cx + s * dx, cy + 16, 25, Math.PI * 1.15, Math.PI * 1.85);
        g.stroke();
      }
    } else if (mood === 'stopped') {
      g.lineWidth = 13;
      for (const s of [-1, 1]) {
        const x = cx + s * dx;
        g.beginPath();
        g.moveTo(x + s * 15, cy - 19);
        g.lineTo(x - s * 13, cy);
        g.lineTo(x + s * 15, cy + 19);
        g.stroke();
      }
    } else {
      for (const s of [-1, 1]) {
        const h = Math.max(7, 54 * blink * (1 - shut));
        // A blink shuts them about their middle; drooping, their lids come down from the top.
        const top = lerp(cy - h / 2, cy + 27 - h, Math.min(1, shut * 2));
        g.beginPath();
        g.roundRect(cx + s * dx - 17, top, 34, h, Math.min(34, h) / 2);
        g.fill();
      }
    }
    this.eyeTex.needsUpdate = true;
  }
}

// How high over the floor its feet's place is, tipped over by `roll` onto its side: as high as
// the lowest of what it can rest on needs to lie on the floor, and none through it.
function restingAt(roll: number): number {
  if (roll === 0) return 0;
  const [sin, cos] = [Math.sin(roll), Math.cos(roll)];
  return Math.max(...RESTS.map(([x, y, r]) => r - (x * sin + y * cos)));
}

// How far forward its arms go to keep its hands on a wall at their height while it stands `lift`
// taller: the hand's height over the shoulder is -hand·cos(x)·cos(z), which drops by `lift`.
function restOn(lift: number): number {
  if (lift === 0) return REST.x;
  const cos = Math.cos(REST.x) + lift / (REST.hand * Math.cos(REST.z));
  return -Math.acos(clamp(cos, -1, 1));
}

// The turn of the head for a glance, its whole reach at a share of 1.
function glanced({ x, y }: { x: number; y: number }): { yaw: number; pitch: number } {
  return { yaw: clamp(x, -1, 1) * GLANCE.yaw, pitch: clamp(y, -1, 1) * GLANCE.pitch };
}

// Eases a value toward `to` by `k` of the way; there once within NEAR. True while still on its way.
function approach<K extends string>(
  o: Record<K, number> | Euler,
  key: K,
  to: number,
  k: number,
): boolean {
  const target = o as Record<K, number>;
  const v = lerp(target[key], to, k);
  if (Math.abs(to - v) < NEAR) {
    target[key] = to;
    return false;
  }
  target[key] = v;
  return true;
}
