import {
  Color,
  ColorManagement,
  type Material,
  type Mesh,
  type Object3D,
  type Scene,
  type SpriteMaterial,
  Vector3,
} from 'three';
import { describe, expect, test } from 'vitest';
import { fakeCanvas, room, sparks } from '../../test/boothRoom';
import { BRAIN_SPARK_LUMINANCE, brainSpark } from '../room/particles';
import { BRAIN_SPARKS } from './conduct';

fakeCanvas();

// The sparks that `apply` bursts round the robot's head: the glints it added to the room.
function burst(scene: Scene, apply: () => void): SpriteMaterial[] {
  const before = new Set(sparks(scene));
  apply();
  return sparks(scene)
    .filter((sprite) => !before.has(sprite))
    .map((sprite) => sprite.material);
}

// A color's luminance in the scene's working space, as the bloom weighs it (engine/renderer.ts).
function luminance(color: Color): number {
  return ColorManagement.getLuminanceCoefficients(new Vector3()).dot(
    new Vector3(color.r, color.g, color.b),
  );
}

// Each menu color's spark, by the color: Local's and Super VL's green, Frontier A's orange,
// and Example Frontier B's white.
const MENU_COLORS = ['#76B900', '#D97757', '#FFFFFF'];

function sameColor(actual: Color, expected: Color, what: string): void {
  expect(actual.r, `${what}: red`).toBeCloseTo(expected.r, 6);
  expect(actual.g, `${what}: green`).toBeCloseTo(expected.g, 6);
  expect(actual.b, `${what}: blue`).toBeCloseTo(expected.b, 6);
}

describe("a brain's sparks", () => {
  // The owner, after the second preview: "the sparkle animation from dragging a brain, can we
  // color code that to the model being selected?"
  test('burst round the robot in the color of the brain that came', () => {
    for (const color of MENU_COLORS) {
      const { scene, part } = room();
      const sparks = burst(scene, () => part.apply({ kind: 'brainIn', colors: [color] }));
      expect(sparks, color).toHaveLength(BRAIN_SPARKS);
      for (const spark of sparks) sameColor(spark.color, brainSpark(color), color);
    }
  });

  test("two brains that came at once share the burst, half in each one's color", () => {
    const { scene, part } = room();
    const sparks = burst(scene, () =>
      part.apply({ kind: 'brainIn', colors: ['#76B900', '#D97757'] }),
    );
    expect(sparks).toHaveLength(BRAIN_SPARKS);
    // Compared channel by channel: a spark is brighter than any color a hex can say.
    const green = brainSpark('#76B900');
    const orange = brainSpark('#D97757');
    expect(sparks.filter((spark) => spark.color.equals(green))).toHaveLength(BRAIN_SPARKS / 2);
    expect(sparks.filter((spark) => spark.color.equals(orange))).toHaveLength(BRAIN_SPARKS / 2);
  });

  test('with calm motion none burst: only the eyes beam', () => {
    const { scene, part } = room(true);
    expect(burst(scene, () => part.apply({ kind: 'brainIn', colors: ['#D97757'] }))).toEqual([]);
  });

  // The robot itself, its body, its eyes and its rug, and the room round it, never take a model's
  // color: only the sparks do.
  test('the robot and the room keep their own colors', () => {
    const { scene, part } = room();
    const colorsOf = (object: Object3D) =>
      ([] as Material[])
        .concat((object as Mesh).material ?? [])
        .map((material) => {
          const { color, emissive } = material as Material & { color?: Color; emissive?: Color };
          return `${color?.getHexString() ?? '-'}/${emissive?.getHexString() ?? '-'}`;
        })
        .join(',');
    const before = new Map<Object3D, string>();
    scene.traverse((object) => before.set(object, colorsOf(object)));
    part.apply({ kind: 'brainIn', colors: ['#D97757'] });
    for (const [object, colors] of before) expect(colorsOf(object), object.name).toBe(colors);
  });

  // The bloom (engine/renderer.ts) spreads what is brighter than its threshold, by luminance, into
  // a glint, which is how a spark shows over the robot's white head and the room's light floor. A
  // brain's spark has the luminance of the white one a brain's sparks were, twelve times the page's
  // white: each glints as the white did, in its own hue.
  test("each glints as the white did: at the white's luminance, in its model's hue", () => {
    expect(BRAIN_SPARK_LUMINANCE).toBe(12);
    sameColor(brainSpark('#FFFFFF'), new Color('#FFFFFF').multiplyScalar(12), 'white');
    for (const color of MENU_COLORS) {
      const spark = brainSpark(color);
      expect(luminance(spark), color).toBeCloseTo(BRAIN_SPARK_LUMINANCE, 6);
      // Its hue the menu's: the menu's color, brighter, by one factor in every channel.
      const menu = new Color(color);
      const factor = luminance(spark) / luminance(menu);
      sameColor(spark, menu.clone().multiplyScalar(factor), color);
    }
  });
});
