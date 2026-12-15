// The beats the five pieces go in by, from the live page built on mockup 13 (its adapter's LV_FX,
// 655 to 691): what the caption over the room says at each of the sandbox's beats, when the
// things of each piece come, and how a thing arrives on its beat, dropped in from above (mockup
// 2241 to 2259). And what every maker of a piece's thing is given to build and move it with.
import type { Group, Mesh, MeshBasicMaterial } from 'three';
import type { Beat, ToolId } from '../../commands';
import { EASE, type Tweens } from '../../engine/tween';
import type { Particles } from '../../room/particles';

// How long each of the sandbox's beats holds, in ms.
export const BEAT_MS = 1750;

// The sandbox's four beats, played while the sandbox is being made: the glass; the door and the
// guard, together, the guard outside the glass at the door; the audit camera on its corner; and
// the Gateway, whose tower drops in outside with the Provider's safe (the room part's, by
// GATEWAY_BEAT). The glass's line says what holds with this piece alone, in words that stand by
// themselves: no rule lets a request in or out until the next pieces add one, which the test in
// the chat then shows. It read "No network, no keys.", two bare negatives that a reviewer could
// not make sense of, and the second was not true of every build: the placeholders for the keys
// are in the sandbox from its start. The guard's, the camera's and the Gateway's lines say what
// the room's labels say of them (content/roomLabels.ts, FIXED): the guard checks connections,
// and the camera records each, allowed or refused.
const SANDBOX_BEATS = [
  { title: 'Sandbox', line: 'Nothing gets in or out yet.' },
  { title: 'Supervisor', line: 'Checks every connection at the door.' },
  { title: 'Audit log', line: 'Records every connection, allowed or refused.' },
  { title: 'Gateway', line: 'Keeps the sandboxes, their policies and keys.' },
];

// The beat, counted from 0, that brings what stands outside the glass: the pieces part says it
// then, and the room part, which hears the same command, drops its things in (../index.ts).
export const GATEWAY_BEAT = 3;

// The sandbox's beat `index`, counted from 0, for the caption over the room.
export const sandboxBeat = (index: number): Beat => ({
  piece: 'sandbox',
  index,
  total: SANDBOX_BEATS.length,
  ...SANDBOX_BEATS[index],
});

// When the sandbox's beats are over, from their start.
export const SANDBOX_MS = BEAT_MS * SANDBOX_BEATS.length + 200;

// While the sandbox is still being made after its beats, the glass's glow pulses: one pulse of
// `ms` every `every`, up to `peak`.
export const WAIT_PULSE = { every: 1500, ms: 1450, peak: 0.5 };

// The inference policy: the lanes `lanes` ms on, drawn out from the door, which the sandbox
// brought; and from `plates` on a rule plate for each model endpoint, `gap` apart.
export const INFERENCE = { lanes: 650, plates: 1500, gap: 380 };

// The network policies for tools: a plate for each tool host, the first `first` ms on, `gap`
// apart.
export const TOOLS = { first: 380, gap: 450 };

// The provider: the safe is the room's, and stands since the sandbox; `flick` ms on the key is
// swapped at the door, which flicks, and the safe of a build with no tool that takes a key
// pulses then. Where a tool takes one, the safe pulses for each key as it goes in instead
// (the room part's, ../index.ts).
export const PROVIDER = { flick: 1300 };

// The tools whose key a provider holds, in the builder's order, each by its name in the room: the
// lab's web search as the lab names it (lab/server/content.py), and the demo's law search, which
// the lab never has, in plain words.
const KEYED: [ToolId, string][] = [
  ['govinfo', 'Law search'],
  ['web_search', 'Web search'],
];

// The tools of a build that take a key.
export const keyedTools = (tools: readonly ToolId[]): ToolId[] =>
  KEYED.flatMap(([id]) => (tools.includes(id) ? [id] : []));

// The sub-step the caption over the room says while a key goes into the safe (the room part's,
// ../index.ts), from before its bar is typed until KEY_TYPING.done after it drops: as the
// inference policy goes in, the key of a model that runs remotely; as the provider goes in,
// the key of each tool of the build that takes one (`tools`, the build's, of which one at
// least does). Its `keys` are the bars the caption types, one for each key, by whose API key
// it is. It is no beat of a count: one of one. Once the bars are typed it is said `done`,
// with the same bars: that the keys are added, and what holds of them then, which is that
// the real ones stay outside the glass and the agent holds a placeholder for each.
export function keyBeat(
  piece: 'inference' | 'provider',
  tools: readonly ToolId[] = [],
  done = false,
): Beat {
  const names = KEYED.flatMap(([id, name]) => (tools.includes(id) ? [name] : []));
  const keys = piece === 'inference' ? ['Model API key'] : names.map((name) => `${name} API key`);
  const step = { piece, index: 0, total: 1, keys };
  if (done) {
    const [title, line] =
      keys.length > 1
        ? ['Keys added', 'The real keys stay outside the glass. The agent holds only placeholders.']
        : ['Key added', 'The real key stays outside the glass. The agent holds only a placeholder.'];
    return { ...step, title, line, done };
  }
  const whose = names.map((name) => `${name}'s`);
  const go = whose.length > 1 ? 'keys go' : 'key goes';
  const line =
    piece === 'inference'
      ? "Your model's key goes in, outside the glass."
      : `${whose.join(' and ')} ${go} in, outside the glass.`;
  return { ...step, title: 'Provider safe', line };
}

// A request stopped at the door: how long the guard's hand and the ring's red hold.
export const STOP_MS = 1500;

// While a request waits for the visitor, the lamp, the door's ring and its light pulse together
// (mockup 3653): how far through the pulse they are at `now` ms, 0 to 1.
export const waitPulse = (now: number) => 0.5 + 0.5 * Math.sin((now / 1000) * 6.2);

// The scene's tweens as the part starts them: every owner is kept, so that a snapshot can stop
// them all, and a tween started without one gets the part's own.
export type Anim = {
  to: Tweens['to'];
  after(ms: number, fn: () => void, owner?: unknown): void;
  cancel(owner: unknown): void;
  // Stops an owner that is gone for good, and forgets it: a plate taken off the door.
  release(owner: unknown): void;
  stopAll(): void;
};

export function partTweens(tweens: Tweens): Anim {
  const owners = new Set<unknown>();
  const mine = {};
  const own = (owner: unknown) => {
    const o = owner ?? mine;
    owners.add(o);
    return o;
  };
  return {
    to: (target, props, ms, options = {}) =>
      tweens.to(target, props, ms, { ...options, owner: own(options.owner) }),
    after: (ms, fn, owner) => tweens.after(ms, fn, own(owner)),
    cancel: (owner) => tweens.cancel(owner),
    release(owner) {
      tweens.cancel(owner);
      owners.delete(owner);
    },
    stopAll() {
      for (const o of owners) tweens.cancel(o);
      owners.clear();
    },
  };
}

// What every maker of a piece's thing is given: the part's group, GY up, which the things stand
// in at layout.ts's numbers; its tweens; its dust and sparks, in that group's frame; and whether
// motion is calm.
export type Kit = {
  root: Group;
  anim: Anim;
  fx: Particles;
  calm: () => boolean;
};

// A thing that drops in: where it stands, in the part's group, and its body, which falls; how
// high from, how much it squashes as it lands, the dust it lands in, and its soft shadow, if it
// has one.
export type Faller = {
  root: Group;
  body: Group;
  dropH: number;
  squash: number;
  dust: { radius: number; n: number };
  blob: Mesh | null;
};

// How long a thing falls, and how long its landing takes.
const FALL_MS = 520;
const LAND_MS = 720;

// The thing where it rests, square and still, shown or hidden: nothing of its drop left.
export function standStill(kit: Kit, f: Faller, shown: boolean): void {
  kit.anim.cancel(f);
  f.body.position.set(0, 0, 0);
  f.body.scale.set(1, 1, 1);
  f.body.visible = shown;
  if (f.blob === null) return;
  f.blob.visible = shown;
  (f.blob.material as MeshBasicMaterial).opacity = f.blob.userData.baseOp;
}

// It falls from dropH, stretching a little as it gathers speed, its shadow darkening under it;
// lands in a puff of dust, squashes, bounces once and settles; and then does what it does once in
// place.
export function dropIn(kit: Kit, f: Faller, then?: () => void): void {
  const { body } = f;
  standStill(kit, f, true);
  const shade = f.blob === null ? null : (f.blob.material as MeshBasicMaterial);
  const dark = shade?.opacity ?? 0;
  body.position.y = f.dropH;
  if (shade !== null) shade.opacity = 0;
  kit.anim.to({}, {}, FALL_MS, {
    owner: f,
    ease: EASE.inQ,
    onUpdate: (e) => {
      body.position.y = f.dropH * (1 - e);
      const stretch = 0.06 * e * f.squash;
      body.scale.set(1 - stretch * 0.5, 1 + stretch, 1 - stretch * 0.5);
      if (shade !== null) shade.opacity = dark * e;
    },
    onDone: () => {
      kit.fx.puff(f.root.position, f.dust.radius, f.dust.n);
      kit.anim.to({}, {}, LAND_MS, {
        owner: f,
        onUpdate: (_e, k) => {
          const s = f.squash * 0.16 * Math.exp(-5.5 * k) * Math.cos(3.4 * Math.PI * k);
          body.scale.set(1 + s * 0.6, 1 - s, 1 + s * 0.6);
          body.position.y =
            k > 0.1 && k < 0.42 ? 0.09 * f.squash * Math.sin((Math.PI * (k - 0.1)) / 0.32) : 0;
        },
        onDone: () => {
          body.scale.set(1, 1, 1);
          body.position.y = 0;
          then?.();
        },
      });
    },
  });
}
