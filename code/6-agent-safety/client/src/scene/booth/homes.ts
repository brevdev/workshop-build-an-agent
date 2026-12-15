// Where the agent's models run, and what picks between them: the DGX Spark (spark.ts), the NVIDIA
// cloud (cloud.ts) and Switchyard (switchyard.ts). Each comes in, in sight, as a model that runs
// there is picked, or as Switchyard is brought in (mockup 13's agentShow): the Spark and
// Switchyard drop in (drop.ts), and the cloud floats down. A model that thinks lights its home
// until it stops, and Switchyard's pick swings its arm to the model and leaves a little of the
// glow on its home (the live page's lvThink and lvShowPick, mockup 13's updateAgent). Switchyard's
// own lights hold steady while a model thinks: on the live page they flashed five times a second
// for as long as the model took, which a visitor found too bright and distracting.
import { Vector3 } from 'three';
import { EASE, type Tweens } from '../engine/tween';
import type { Particles } from '../room/particles';
import { buildCloud, type Cloud } from './cloud';
import { dropIn, standStill } from './drop';
import { CLOUD_AT, SWITCHYARD_AT } from './layout';
import { buildSpark, type Spark, SPARK_FOCUS } from './spark';
import { buildSwitchyard, type Lane, type Switchyard, SWITCHYARD_TOP } from './switchyard';

// The homes there are: whether a model runs on the Spark, and whether one runs in the cloud.
export type Standing = { spark: boolean; cloud: boolean };

// A model's home while it thinks: how brightly it glows, how fast the glow dies once it stops, a
// second, and how much of it stays on the home Switchyard last picked.
const LANES: Lane[] = ['spark', 'cloud'];
const THINKS = { spark: 0.9, cloud: 1 };
const FADE = { spark: 0.55, cloud: 0.45 };
const HOLD = { spark: 0.3, cloud: 0.45 };
// A model that still thinks after so long is taken to have stopped.
const THINK_MAX_MS = 30_000;
// The Spark's foam shimmers while its model thinks: by so much, so many radians a second.
const SHIMMER = { depth: 0.15, rate: 7 };
// How each comes in. The Spark and Switchyard drop from so high and land in a puff so wide; the
// cloud floats down so far over so long, growing from so small. As it lands its home glows so
// brightly a moment.
const SPARK_IN = { from: 1.7, puff: 0.9, glow: 1, sparks: 8 };
const YARD_IN = { from: 1.5, puff: 0.75, sparks: 8 };
const CLOUD_IN = { from: 1.1, ms: 1000, small: 0.6, glow: 0.8, sparks: 12 };

export type Homes = {
  spark: Spark;
  cloud: Cloud;
  switchyard: Switchyard;
  // Which of them stand.
  standing(): Standing & { switchyard: boolean };
  // The homes there are and whether Switchyard stands, at once and at rest: a snapshot. What
  // stands as it stood is left as it is, a model still thinking and what Switchyard picked
  // with it; `fresh`, for a room that starts over, no model thinks and nothing is picked.
  set(homes: Standing, switchyard: boolean, fresh: boolean): void;
  // One of them comes in, in sight; one that stands already does nothing.
  appear(object: 'spark' | 'cloud' | 'switchyard'): void;
  // A model on the Spark or in the cloud starts to think, at `now`, or stops.
  think(lane: Lane, on: boolean, now: number): void;
  // Switchyard picks where the next call goes, if it stands in the room: with no Switchyard
  // nothing picks, and the model's badge says which answers.
  pick(lane: Lane, now: number): void;
  // Moves the glows and Switchyard to `now`, `dt` ms on. True while any still changes.
  update(now: number, dt: number): boolean;
  // A glow that dies down is down, and Switchyard's arm is where it points, at once.
  settle(now: number): void;
  // Everything of theirs that moves, stopped where it is, for good.
  stop(): void;
};

// `fx` draws in the frame they stand in. `calm` is calm motion: each stands at once as it comes
// in, a glow is steady, and Switchyard's arm is where it points at once.
export function createHomes(tweens: Tweens, fx: Particles, calm: () => boolean): Homes {
  const spark = buildSpark();
  const cloud = buildCloud();
  const switchyard = buildSwitchyard(calm);
  let homes: Standing = { spark: false, cloud: false };
  let yard = false;
  // Each home: whether its model thinks, and since when, how brightly it glows, and how much
  // of the glow it keeps.
  const glows = {
    spark: { on: false, since: 0, k: 0, hold: 0 },
    cloud: { on: false, since: 0, k: 0, hold: 0 },
  };
  // The owners of each one's way in, and of the wake that ends each model's thinking.
  const arriving = { spark: {}, cloud: {}, switchyard: {} };
  const thinking = { spark: {}, cloud: {} };

  // The glows as they are at `now`: the Spark's foam shimmers while its model thinks, less and
  // less as its glow dies down, and not at all with calm motion.
  function show(now: number): void {
    const { on, k, hold } = glows.spark;
    const fading = Math.min(1, Math.max(0, (k - hold) / (THINKS.spark - hold)));
    const lively = calm() ? 0 : on ? 1 : fading;
    const dip = SHIMMER.depth * lively * (1 - Math.sin((now / 1000) * SHIMMER.rate));
    spark.glow(k * (1 - dip));
    cloud.glow(glows.cloud.k);
  }

  // Each where it stands, at rest: what was on its way in is in.
  function rest(): void {
    for (const owner of Object.values(arriving)) tweens.cancel(owner);
    standStill(spark);
    standStill(switchyard);
    cloud.body.position.y = 0;
    cloud.body.scale.set(1, 1, 1);
  }

  function stopThinking(): void {
    for (const lane of LANES) {
      tweens.cancel(thinking[lane]);
      glows[lane].on = false;
    }
  }

  // A point over where a thing stands, in the frame they stand in.
  const over = (at: { x: number; y: number; z: number }, up: number) =>
    new Vector3(at.x, at.y + up, at.z);

  return {
    spark,
    cloud,
    switchyard,
    standing: () => ({ ...homes, switchyard: yard }),
    set(next, standing, fresh) {
      rest();
      const yardChanged = standing !== yard;
      homes = { ...next };
      yard = standing;
      spark.group.visible = next.spark;
      cloud.group.visible = next.cloud;
      if (fresh) {
        stopThinking();
        for (const lane of LANES) glows[lane].k = 0;
      }
      // Nothing is picked once Switchyard goes, comes, or starts over.
      if (fresh || yardChanged) {
        for (const lane of LANES) glows[lane].hold = 0;
        switchyard.set(standing, next);
      }
      show(0);
    },
    appear(object) {
      if (object === 'switchyard') {
        if (yard) return;
        yard = true;
        switchyard.set(true, homes);
        if (calm()) return;
        dropIn(tweens, fx, arriving.switchyard, switchyard, {
          from: YARD_IN.from,
          unit: 1 / SWITCHYARD_AT.s,
          at: switchyard.group.position,
          puff: YARD_IN.puff,
          touched: () => {
            switchyard.swell(1);
            fx.sparkle(over(SWITCHYARD_AT, SWITCHYARD_TOP.y * SWITCHYARD_AT.s), YARD_IN.sparks);
          },
        });
        return;
      }
      if (homes[object]) return;
      homes = { ...homes, [object]: true };
      // Switchyard's ways out follow the homes, and what it picked stays picked.
      switchyard.homes(homes);
      if (object === 'spark') {
        spark.group.visible = true;
        if (calm()) return;
        dropIn(tweens, fx, arriving.spark, spark, {
          from: SPARK_IN.from,
          at: spark.group.position,
          puff: SPARK_IN.puff,
          touched: () => {
            glows.spark.k = Math.max(glows.spark.k, SPARK_IN.glow);
            fx.sparkle(spark.group.position.clone().add(SPARK_FOCUS), SPARK_IN.sparks);
          },
        });
        return;
      }
      cloud.group.visible = true;
      if (calm()) return;
      // It floats down, growing, and sparkles as it comes to rest.
      const { body } = cloud;
      const high = CLOUD_IN.from / CLOUD_AT.s;
      const grow = EASE.back(2);
      body.position.y = high;
      body.scale.setScalar(CLOUD_IN.small);
      tweens.to({}, {}, CLOUD_IN.ms, {
        owner: arriving.cloud,
        ease: EASE.outC,
        onUpdate: (e) => {
          body.position.y = high * (1 - e);
          body.scale.setScalar(CLOUD_IN.small + (1 - CLOUD_IN.small) * grow(e));
        },
        onDone: () => {
          body.position.y = 0;
          body.scale.set(1, 1, 1);
          glows.cloud.k = Math.max(glows.cloud.k, CLOUD_IN.glow);
          fx.sparkle(over(CLOUD_AT, 0), CLOUD_IN.sparks);
        },
      });
    },
    think(lane, on, now) {
      tweens.cancel(thinking[lane]);
      glows[lane].on = on;
      if (on) {
        glows[lane].since = now;
        glows[lane].k = Math.max(glows[lane].k, THINKS[lane]);
        // A thought that never ends is ended by the next frame after THINK_MAX_MS (update): this
        // wakes the frames then, for a glow so steady that none is drawn meanwhile.
        tweens.after(THINK_MAX_MS, () => {}, thinking[lane]);
      }
      show(now);
    },
    pick(lane, now) {
      if (!yard) return;
      switchyard.choose(lane);
      for (const each of LANES) glows[each].hold = each === lane ? HOLD[each] : 0;
      glows[lane].k = 1;
      show(now);
    },
    update(now, dt) {
      let moving = false;
      for (const lane of LANES) {
        const glow = glows[lane];
        // A model that has thought too long is taken to have stopped: its glow dies down.
        if (glow.on && now - glow.since >= THINK_MAX_MS) glow.on = false;
        if (glow.on || glow.k <= glow.hold) continue;
        glow.k = Math.max(glow.hold, glow.k - (dt / 1000) * FADE[lane]);
        moving = true;
      }
      show(now);
      if (switchyard.update(dt)) moving = true;
      return moving || (glows.spark.on && !calm());
    },
    settle(now) {
      switchyard.settle();
      for (const lane of LANES) if (!glows[lane].on) glows[lane].k = glows[lane].hold;
      show(now);
    },
    stop() {
      rest();
      stopThinking();
    },
  };
}
