// The Provider's safe: a small safe outside, with a dial, where the real keys stay (mockup 13,
// 1610 to 1633). It comes with the sandbox: it drops in on the sandbox's fourth beat, as the
// Gateway does, and its dial spins once it has landed. It pulses, glowing green as its dial
// turns once round, as the provider goes in and each time the guard takes a key from it at the
// door (the mockup's safePulse). And keys go into it, in sight: as the inference policy of a
// model that runs remotely goes in, and as the provider of a tool that takes a key does, a
// small chrome key drops from above into its top, and is gone as the safe pulses.
import {
  CapsuleGeometry,
  CircleGeometry,
  Color,
  Group,
  type Material,
  Mesh,
  TorusGeometry,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { EASE, type Tweens } from '../engine/tween';
import { at, blob, ctex, cv, cyl, led, lerp, phys, rbox, rgeo, sph } from '../helpers';
import { M } from '../materials';
import { C } from '../palette';
import type { Particles } from '../room/particles';
import { dropIn, standStill } from './drop';
import { SAFE_AT } from './layout';
import { glowSprite } from './outside';

// The middle of the safe's glow, and where its name stands, over it: in its own frame.
const FOCUS = new Vector3(0, 1.1, 0);
export const SAFE_TOP = new Vector3(0, 1.35, 0);

// How high it drops from, how wide its puff of dust is as it lands, and how long its dial's spin
// after that, and a pulse, take.
const DROP = { from: 2.6, puff: 0.8, spinMs: 1100 };
const PULSE_MS = 1300;
// The safe's top, in its own frame, which a key drops into.
const TOP = 0.88;
// A key: how long it is, from its teeth to the top of its bow; how high over the safe's top its
// teeth start, how long its drop takes, how far apart two that drop for one piece hang, and
// its turn in the safe's frame, which shows its flat side to the camera.
const KEY = { long: 0.31, from: 1.7, ms: 700, apart: 0.26, yaw: 1.38 };
// How many keys the safe has to drop at once: one for each tool that takes a key.
const KEYS = 2;

export type Safe = {
  group: Group;
  // Its own materials, which the transparent list moves as they are (outside.ts).
  own: Material[];
  placed(): boolean;
  // Shows it standing there, or not, at once and at rest: a snapshot. One that stood already
  // is left as it stands, but for a drop or a pulse that still ran, which ends.
  set(placed: boolean): void;
  // Its drop, its dial's spin and its pulse stopped where they are, for good.
  stop(): void;
  // It drops in from above, lands in a puff of dust, and its dial spins.
  drop(): void;
  // Its dial turns once and it glows a moment, if it is there. One asked for while it still
  // drops waits for its landing: it never lights in the air.
  pulse(): void;
  // Keys go in, if it is there: `count` of them, as many as it has, drop from above into its
  // top, `gap` ms apart, and each is gone as the safe pulses for it. With calm motion no key is
  // drawn, and the safe glows once; so too while it still drops, as it lands.
  keys(count: number, gap: number): void;
};

// `fx` draws in the frame the safe stands in; `calm` is calm motion: it is there at once, and a
// pulse glows without the dial's turn or the sparks.
export function buildSafe(tweens: Tweens, fx: Particles, calm: () => boolean): Safe {
  const group = at(new Group(), SAFE_AT.x, SAFE_AT.y, SAFE_AT.z);
  group.rotation.y = SAFE_AT.yaw;
  const body = new Group();
  body.name = 'safe-body';
  group.add(body);
  // The safe's own body, which glows.
  const bodyMat = M.safe.clone();
  bodyMat.emissive.set(C.green);
  bodyMat.emissiveIntensity = 0;
  body.add(at(rbox(0.86, 0.84, 0.8, 0.07, bodyMat, 5), 0, 0.46, 0));
  body.add(at(rbox(0.7, 0.68, 0.04, 0.03, M.graphite), 0, 0.46, 0.39));
  // The dial's face: ticks round a grey rim, a longer one every fifth.
  const [c, g] = cv(256, 256);
  g.fillStyle = '#cccccc';
  g.beginPath();
  g.arc(128, 128, 128, 0, 7);
  g.fill();
  g.strokeStyle = '#111111';
  g.lineCap = 'round';
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const r1 = i % 5 ? 104 : 92;
    g.lineWidth = i % 5 ? 4 : 7;
    g.beginPath();
    g.moveTo(128 + Math.cos(a) * r1, 128 + Math.sin(a) * r1);
    g.lineTo(128 + Math.cos(a) * 120, 128 + Math.sin(a) * 120);
    g.stroke();
  }
  g.fillStyle = '#888888';
  g.beginPath();
  g.arc(128, 128, 50, 0, 7);
  g.fill();
  const dial = at(new Group(), -0.1, 0.5, 0.425);
  body.add(dial);
  const rim = cyl(0.14, 0.15, 0.05, M.chrome, 48);
  rim.rotation.x = Math.PI / 2;
  dial.add(rim);
  const faceMat = phys({ map: ctex(c), metalness: 0.8, roughness: 0.3 });
  dial.add(at(new Mesh(new CircleGeometry(0.128, 48), faceMat), 0, 0, 0.026));
  const knob = cyl(0.05, 0.055, 0.05, M.chrome, 24);
  knob.rotation.x = Math.PI / 2;
  dial.add(at(knob, 0, 0, 0.05));
  const hub = cyl(0.035, 0.035, 0.05, M.chrome, 16);
  hub.rotation.x = Math.PI / 2;
  body.add(at(hub, 0.22, 0.5, 0.43));
  body.add(at(new Mesh(new CapsuleGeometry(0.022, 0.2, 4, 10), M.chrome), 0.22, 0.42, 0.46));
  for (const y of [0.3, 0.64]) body.add(at(cyl(0.03, 0.03, 0.12, M.chrome, 12), -0.37, y, 0.4));
  const light = led(C.green, 12);
  const status = sph(0.022, light, 12, 8);
  status.userData.noShadow = true;
  body.add(at(status, 0.28, 0.72, 0.415));
  const feet = [];
  for (const [x, z] of [
    [-0.32, -0.3],
    [0.32, -0.3],
    [-0.32, 0.3],
    [0.32, 0.3],
  ]) {
    const foot = rgeo(0.1, 0.05, 0.1, 0.02);
    foot.translate(x, 0.025, z);
    feet.push(foot);
  }
  body.add(new Mesh(mergeGeometries(feet), M.rubber));

  const shadow = blob(1.5, 1.4, 0.6);
  group.add(shadow);

  // The keys, unseen until one drops: a ring for a bow with a green light in it, a shaft, and
  // two teeth at its foot, which is at the key's origin. Each hangs by its bow, in the safe's
  // own chrome and with its status light's green.
  const keys = Array.from({ length: KEYS }, () => {
    const key = new Group();
    key.name = 'safe-key';
    key.rotation.y = KEY.yaw;
    key.add(at(new Mesh(new TorusGeometry(0.05, 0.016, 8, 24), M.chrome), 0, KEY.long - 0.066, 0));
    key.add(at(cyl(0.014, 0.014, 0.2, M.chrome, 10), 0, 0.1, 0));
    for (const y of [0.024, 0.078]) {
      key.add(at(rbox(0.052, 0.026, 0.022, 0.006, M.chrome), 0.034, y, 0));
    }
    const lamp = sph(0.024, light, 12, 8);
    lamp.userData.noShadow = true;
    key.add(at(lamp, 0, KEY.long - 0.066, 0));
    key.visible = false;
    group.add(key);
    return key;
  });
  const glow = glowSprite(new Color(C.green).multiplyScalar(1.4), 2.4);
  glow.name = 'safe-glow';
  glow.position.copy(FOCUS);
  group.add(glow);

  let placed = false;
  // Whether it is still on its way down, and whether a pulse waits for its landing.
  let falling = false;
  let owed = false;
  // The owners of its drop, of its dial's spin once landed, and of its pulse; and of each
  // key's drop.
  const drop = {};
  const spin = {};
  const pulse = {};
  const keyDrops = keys.map(() => ({}));

  // How strongly it glows, 0 to 1.
  function lit(k: number): void {
    bodyMat.emissiveIntensity = k * 0.55;
    glow.material.opacity = k * 0.9;
    glow.visible = k > 0.01;
  }

  // Where it rests, square and still, shown or not, and dark. One that stood already keeps its
  // dial where it has turned to.
  function rest(shown: boolean): void {
    for (const owner of [drop, spin, pulse, ...keyDrops]) tweens.cancel(owner);
    for (const key of keys) key.visible = false;
    falling = false;
    owed = false;
    if (shown !== placed) dial.rotation.z = 0;
    placed = shown;
    group.visible = shown;
    standStill({ body, shadow });
    lit(0);
  }
  rest(false);

  // Its dial turns once and it glows a moment.
  function shine(): void {
    // A pulse takes the dial over from a spin still running, from where it has turned to.
    tweens.cancel(spin);
    tweens.cancel(pulse);
    const still = calm();
    const from = dial.rotation.z;
    tweens.to({}, {}, PULSE_MS, {
      owner: pulse,
      onUpdate: (_e, k) => {
        lit(Math.sin(k * Math.PI));
        if (!still) dial.rotation.z = from + EASE.outC(k) * Math.PI * 2;
      },
      onDone: () => lit(0),
    });
    if (!still) fx.sparkle(group.position.clone().add(FOCUS), 8);
  }

  return {
    group,
    own: [bodyMat, faceMat],
    placed: () => placed,
    set: rest,
    stop() {
      for (const owner of [drop, spin, pulse, ...keyDrops]) tweens.cancel(owner);
    },
    drop() {
      rest(true);
      if (calm()) return;
      falling = true;
      dropIn(tweens, fx, drop, { body, shadow }, {
        from: DROP.from,
        at: group.position,
        puff: DROP.puff,
        // Once it has settled, the pulse that waited for it plays; with none, its dial spins,
        // a turn and a quarter.
        settled: () => {
          falling = false;
          if (owed) {
            owed = false;
            shine();
            return;
          }
          tweens.to(dial.rotation, { z: dial.rotation.z + Math.PI * 2.5 }, DROP.spinMs, {
            owner: spin,
            ease: EASE.outC,
          });
        },
      });
    },
    pulse() {
      if (!placed) return;
      if (falling) owed = true;
      else shine();
    },
    keys(count, gap) {
      if (!placed || count <= 0) return;
      if (falling) {
        owed = true;
        return;
      }
      if (calm()) {
        shine();
        return;
      }
      const n = Math.min(count, keys.length);
      keys.slice(0, n).forEach((key, i) => {
        const [high, low] = [TOP + KEY.from, TOP - KEY.long];
        tweens.cancel(keyDrops[i]);
        key.visible = false;
        key.position.set((i - (n - 1) / 2) * KEY.apart, high, 0);
        // It gathers speed as it falls, goes into the top, and is gone: the safe has it.
        tweens.to({}, {}, KEY.ms, {
          owner: keyDrops[i],
          delay: i * gap,
          ease: EASE.inQ,
          onUpdate: (e) => {
            key.visible = true;
            key.position.y = lerp(high, low, e);
          },
          onDone: () => {
            key.visible = false;
            shine();
          },
        });
      });
    },
  };
}
