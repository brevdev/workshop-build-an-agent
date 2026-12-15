// How a thing of the room's drops in (mockup 13's dropBlock and land, 2241–2259, and its
// agentDrop and agentLand, which are the same): it falls from above, stretching a little as it
// gathers speed, its shadow darkening under it; it lands in a puff of dust, squashes, bounces
// once and settles. The safe comes so, and the Spark and Switchyard.
import type { Mesh, MeshBasicMaterial, Object3D, Vector3 } from 'three';
import { EASE, type Tweens } from '../engine/tween';
import type { Particles } from '../room/particles';

// How long the fall takes, and the landing after it.
const FALL_MS = 520;
const LAND_MS = 720;

export type Dropped = {
  // What falls: it rests square at its parent's origin, where the thing stands.
  body: Object3D;
  // Its soft shadow on the ground.
  shadow: Mesh;
};

// The thing where it rests, square and still, its shadow at its own strength.
export function standStill({ body, shadow }: Dropped): void {
  body.position.y = 0;
  body.scale.set(1, 1, 1);
  (shadow.material as MeshBasicMaterial).opacity = shadow.userData.baseOp;
}

export type Drop = {
  // How high over where it rests it falls from, in the room's units; and how many of its
  // parent's units one of the room's is, for a thing shown at a scale: 1 unless given.
  from: number;
  unit?: number;
  // Where it lands, in the frame `fx` draws in, and how wide its puff of dust is.
  at: Vector3;
  puff: number;
  // As it touches down; and once it has settled.
  touched?: () => void;
  settled?: () => void;
};

// Drops the thing in. `owner` owns its tweens: cancel them and call standStill to stand it at
// once.
export function dropIn(
  tweens: Tweens,
  fx: Particles,
  owner: unknown,
  thing: Dropped,
  drop: Drop,
): void {
  const { body, shadow } = thing;
  const shade = shadow.material as MeshBasicMaterial;
  const unit = drop.unit ?? 1;
  body.position.y = drop.from * unit;
  body.scale.set(1, 1, 1);
  shade.opacity = 0;
  tweens.to({}, {}, FALL_MS, {
    owner,
    ease: EASE.inQ,
    onUpdate: (e) => {
      body.position.y = drop.from * (1 - e) * unit;
      const stretch = 0.06 * e;
      body.scale.set(1 - stretch * 0.5, 1 + stretch, 1 - stretch * 0.5);
      shade.opacity = shadow.userData.baseOp * e;
    },
    onDone: () => {
      fx.puff(drop.at, drop.puff, 12);
      drop.touched?.();
      tweens.to({}, {}, LAND_MS, {
        owner,
        onUpdate: (_e, k) => {
          const s = 0.16 * Math.exp(-5.5 * k) * Math.cos(3.4 * Math.PI * k);
          body.scale.set(1 + s * 0.6, 1 - s, 1 + s * 0.6);
          const hop = k > 0.1 && k < 0.42 ? 0.09 * Math.sin((Math.PI * (k - 0.1)) / 0.32) : 0;
          body.position.y = hop * unit;
        },
        onDone: () => {
          standStill(thing);
          drop.settled?.();
        },
      });
    },
  });
}
