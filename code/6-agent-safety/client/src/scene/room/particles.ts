// Dust puffs and sparkles (mockup 1304–1333): small soft sprites that drift out and fade, as an
// object lands or a thing arrives. Each lives about a second, and the part draws frames while any
// does. Positions are in the frame of the group they are put in.
import {
  AdditiveBlending,
  Color,
  ColorManagement,
  type Object3D,
  Sprite,
  SpriteMaterial,
  Vector3,
} from 'three';
import { EASE } from '../engine/tween';
import { lerp, softTex } from '../helpers';
import { C } from '../palette';

type Fx = {
  s: Sprite;
  t0: number;
  dur: number;
  p0: Vector3;
  v: Vector3;
  op: number;
  s0: number;
  s1: number;
  spark: boolean;
};

// The sparks' tones, each bright enough for the bloom (engine/renderer.ts), which spreads what is
// brighter than its threshold into a glint: the green of a thing that arrives, and a brain's own
// color for a brain given to the robot (brainSpark).
const SPARK = new Color(C.green).multiplyScalar(6);

// How bright a brain's spark is, as luminance: the white's, twelve times the page's white, which a
// brain's sparks were before they took its color. On the robot's white head and the room's light
// floor a spark shows mostly by the glint round it, which the bloom gives only what is brighter
// than its threshold, by luminance: at the same luminance every brain's sparks glint alike, and
// fade out of the bloom at the same point of their fade, the white as it did, the green and the
// orange in their own hue.
export const BRAIN_SPARK_LUMINANCE = 12;

// The luminance of a color in the scene's working space, as the bloom weighs it.
function luminance(color: Color): number {
  return ColorManagement.getLuminanceCoefficients(new Vector3()).dot(
    new Vector3(color.r, color.g, color.b),
  );
}

// A brain's spark: its model's color, the menu's ("#76B900"), brought to BRAIN_SPARK_LUMINANCE,
// its hue as it is. A color with no light in it gives a spark with none: it adds nothing.
export function brainSpark(color: string): Color {
  const tone = new Color(color);
  const light = luminance(tone);
  return light > 0 ? tone.multiplyScalar(BRAIN_SPARK_LUMINANCE / light) : tone;
}

export class Particles {
  private readonly into: Object3D;
  private fx: Fx[] = [];

  constructor(into: Object3D) {
    this.into = into;
  }

  // A ring of dust round pos, as wide as radius, as a thing lands there.
  puff(pos: Vector3, radius: number, n = 12): void {
    const now = performance.now();
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.5;
      const dust = new SpriteMaterial({ map: softTex(), color: C.ncc, depthWrite: false });
      const s = this.sprite(dust);
      s.position.set(
        pos.x + Math.cos(a) * radius * 0.55,
        pos.y + 0.05,
        pos.z + Math.sin(a) * radius * 0.55,
      );
      this.fx.push({
        s,
        t0: now,
        dur: 750 + Math.random() * 300,
        p0: s.position.clone(),
        v: new Vector3(
          Math.cos(a) * radius * 0.7,
          0.1 + Math.random() * 0.15,
          Math.sin(a) * radius * 0.7,
        ),
        op: 0.34,
        s0: 0.14,
        s1: 0.45 + radius * 0.25,
        spark: false,
      });
    }
  }

  // Sparks that jump up from pos and fade, as a thing arrives: green, unless given a color.
  sparkle(pos: Vector3, n = 10, color: Color = SPARK): void {
    const now = performance.now();
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 0.2 + Math.random() * 0.5;
      const s = this.sprite(
        new SpriteMaterial({
          map: softTex(),
          color,
          blending: AdditiveBlending,
          depthWrite: false,
        }),
      );
      s.position.copy(pos);
      this.fx.push({
        s,
        t0: now + Math.random() * 150,
        dur: 700 + Math.random() * 400,
        p0: pos.clone(),
        v: new Vector3(Math.cos(a) * r, 0.4 + Math.random() * 0.6, Math.sin(a) * r),
        op: 1,
        s0: 0.06,
        s1: 0.02,
        spark: true,
      });
    }
  }

  // Moves every particle to `now`, the clock's time in ms, and lets go of those that are done.
  // True while any lives.
  update(now: number): boolean {
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const f = this.fx[i];
      const k = (now - f.t0) / f.dur;
      if (k < 0) continue;
      if (k >= 1) {
        this.drop(f);
        this.fx.splice(i, 1);
        continue;
      }
      const e = EASE.outC(k);
      f.s.position.set(f.p0.x + f.v.x * e, f.p0.y + f.v.y * e, f.p0.z + f.v.z * e);
      f.s.scale.setScalar(lerp(f.s0, f.s1, e));
      const twinkle = f.spark ? 0.6 + 0.4 * Math.sin(now * 0.03 + i) : 1;
      f.s.material.opacity = f.op * Math.min(1, k * 6) * Math.pow(1 - k, 1.4) * twinkle;
    }
    return this.fx.length > 0;
  }

  // Every particle gone at once: the room at rest, or a new one.
  clear(): void {
    for (const f of this.fx) this.drop(f);
    this.fx = [];
  }

  private sprite(material: SpriteMaterial): Sprite {
    material.transparent = true;
    material.opacity = 0;
    const s = new Sprite(material);
    s.renderOrder = 9;
    s.userData.noShadow = true;
    this.into.add(s);
    return s;
  }

  // The shared soft texture stays: other sprites use it.
  private drop(f: Fx): void {
    this.into.remove(f.s);
    f.s.material.dispose();
  }
}
