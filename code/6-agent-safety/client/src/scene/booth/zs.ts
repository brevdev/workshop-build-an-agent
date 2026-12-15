// The z's over the sleeping robot: its breath, as the room shows it. A small letter z rises from
// its head and fades, then a larger one, a puff of two or three, every few seconds: booked on
// the scene's tweens as the robot's blink is (robot/robot.ts, bookBlink), so that the frames
// wake for a puff and the room draws nothing between two. The letters are drawn in the scene,
// on sprites that face whoever looks, in the room's green. With calm motion two stand still
// over it, and nothing moves.
import { Color, Group, Sprite, SpriteMaterial, type Vector3 } from 'three';
import type { Tweens } from '../engine/tween';
import { ctex, cv, lerp } from '../helpers';
import { C } from '../palette';
import { SANS } from '../room/decals';

// A puff every 4 to 6 s, the first `first` ms after the robot has lain down; its letters `gap`
// ms apart, each `rise` ms in the air.
export const ZS = { every: { from: 4000, to: 6000 }, first: 700, gap: 430, rise: 1500 };

// How large each letter of a puff is, in the room's units, the first the smallest, the last
// about as large as its head is across; how far a letter rises, and drifts, toward the room's
// middle and away from the door's side, where the glass's corner stands in the view from the
// camera's home; and how far it sways on the way.
const SIZES = [0.34, 0.46, 0.58];
const RISE = { up: 1.05, aside: -0.2, sway: 0.05 };
// Where the two still letters of calm motion stand, from the point over its head: aside, to
// the same side, and up.
const STILL: [number, number][] = [
  [-0.06, 0.1],
  [-0.3, 0.46],
];
// The letter's canvas, and how bright its green is: bright enough for the room's bloom to give
// it a little glow.
const PX = 96;
const TONE = new Color(C.green).multiplyScalar(1.5);

export type Zs = {
  group: Group;
  // The robot lies asleep, the point over its head at `over`, in the frame the letters are in:
  // the next puff is booked, unless one is booked or in the air; or with calm motion two
  // letters stand still over it. Asked each frame while it sleeps.
  breathe(over: Vector3): void;
  // The robot does not lie asleep: no letter shows, and none is booked.
  hush(): void;
};

// `calm` is calm motion.
export function buildZs(tweens: Tweens, calm: () => boolean): Zs {
  const [c, g] = cv(PX, PX);
  g.clearRect(0, 0, PX, PX);
  g.font = `900 ${PX * 0.9}px ${SANS}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = PX * 0.1;
  g.strokeStyle = C.n0d;
  g.strokeText('z', PX / 2, PX * 0.46);
  g.fillStyle = C.white;
  g.fillText('z', PX / 2, PX * 0.46);
  const letter = ctex(c);

  const group = new Group();
  group.name = 'zs';
  const sprites = SIZES.map((_, i) => {
    const sprite = new Sprite(
      new SpriteMaterial({
        map: letter,
        color: TONE,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      }),
    );
    sprite.name = `z-${i}`;
    sprite.renderOrder = 9;
    sprite.visible = false;
    group.add(sprite);
    return sprite;
  });
  // The owner of the wait for a puff and of its letters' flights; whether a puff is booked, how
  // many letters are in the air, whether the next puff is the first since it lay down, and
  // whether the still letters of calm motion stand.
  const owner = {};
  let booked = false;
  let flying = 0;
  let first = true;
  let still = false;

  function hide(): void {
    for (const sprite of sprites) sprite.visible = false;
    still = false;
  }

  // The letter `i` of a puff from `over`, `k` of its way up: it grows as it leaves, sways, and
  // fades over the last of its way.
  function fly(i: number, over: Vector3, k: number): void {
    const sprite = sprites[i];
    const size = SIZES[i] * lerp(0.55, 1, Math.min(1, k * 2.5));
    sprite.visible = true;
    sprite.scale.set(size, size, 1);
    sprite.position.set(
      over.x + RISE.aside * k + RISE.sway * Math.sin(k * Math.PI * 2 + i),
      over.y + RISE.up * k,
      over.z - RISE.aside * k,
    );
    sprite.material.opacity = Math.min(1, k * 6, (1 - k) * 2.2);
  }

  // A puff: two letters or three, each in the air for ZS.rise, ZS.gap after the one before.
  function puff(over: Vector3): void {
    const letters = Math.random() < 0.5 ? 2 : 3;
    for (let i = 0; i < letters; i += 1) {
      flying += 1;
      tweens.to({}, {}, ZS.rise, {
        owner,
        delay: i * ZS.gap,
        onUpdate: (_e, k) => fly(i, over, k),
        onDone: () => {
          sprites[i].visible = false;
          flying -= 1;
        },
      });
    }
  }

  return {
    group,
    breathe(over) {
      if (calm()) {
        // Two letters stand still over it: nothing is booked, and nothing flies.
        tweens.cancel(owner);
        booked = false;
        flying = 0;
        first = true;
        sprites[2].visible = false;
        STILL.forEach(([aside, up], i) => {
          const sprite = sprites[i];
          sprite.visible = true;
          sprite.scale.set(SIZES[i + 1], SIZES[i + 1], 1);
          sprite.position.set(over.x + aside, over.y + up, over.z - aside);
          sprite.material.opacity = 1;
        });
        still = true;
        return;
      }
      if (still) hide();
      if (booked || flying > 0) return;
      booked = true;
      const { from, to } = ZS.every;
      const wait = first ? ZS.first : from + Math.random() * (to - from);
      first = false;
      const at = over.clone();
      tweens.after(
        wait,
        () => {
          booked = false;
          puff(at);
        },
        owner,
      );
    },
    hush() {
      tweens.cancel(owner);
      booked = false;
      flying = 0;
      first = true;
      hide();
    },
  };
}
