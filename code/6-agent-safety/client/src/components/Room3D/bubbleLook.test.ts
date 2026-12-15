/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

// jsdom applies no stylesheet, so the stylesheets themselves are read, as written (as
// styles/typeFloor.test.ts reads them): the look of the robot's speech bubble, in the 3D room
// and in the flat one.
function read(path: string): string {
  return readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
}

// What a rule declares, by its selector, as written.
function rule(sheet: string, selector: string): Record<string, string> {
  const at = sheet.indexOf(`\n${selector} {`);
  expect(at, selector).toBeGreaterThanOrEqual(0);
  const body = sheet.slice(sheet.indexOf('{', at) + 1, sheet.indexOf('}', at));
  return Object.fromEntries(
    body
      .split(';')
      .map((each) => each.trim())
      .filter((each) => each !== '')
      .map((each) => {
        const colon = each.indexOf(':');
        return [each.slice(0, colon).trim(), each.slice(colon + 1).trim().replace(/\s+/g, ' ')];
      }),
  );
}

// A color written as rgba(r, g, b, a), in its parts.
function rgba(value: string): { r: number; g: number; b: number; a: number } {
  const found = /^rgba\((\d+), (\d+), (\d+), ([\d.]+)\)$/.exec(value);
  expect(found, value).not.toBeNull();
  const [r, g, b, a] = found!.slice(1).map(Number);
  return { r, g, b, a };
}

const ROOMS = [
  { room: 'the 3D room', sheet: read('./BoothWords.css'), bubble: '.booth-bubble' },
  {
    room: 'the flat room',
    sheet: read('../BoothRoom2D/BoothRoom2D.css'),
    bubble: '.booth2d-bubble',
  },
];

describe("the robot's speech bubble", () => {
  test.each(ROOMS)('is see-through in $room: the robot shows through it', ({ sheet, bubble }) => {
    const ground = rgba(rule(sheet, bubble).background);
    // A dark glass that lets more than half of what is behind it through.
    expect(ground.a).toBeGreaterThan(0.2);
    expect(ground.a).toBeLessThan(0.5);
    expect(Math.max(ground.r, ground.g, ground.b)).toBeLessThan(40);
    // Nothing blurs what is behind it: a visitor watches the robot work through the bubble.
    expect(rule(sheet, bubble)).not.toHaveProperty('backdrop-filter');
    // Its tail is the same glass, and no part of it lies on the bubble, where two layers of the
    // glass would let less through: it is a triangle that hangs under the bubble's foot.
    const tail = rule(sheet, `${bubble}::after`);
    expect(tail.background).toBe(rule(sheet, bubble).background);
    expect(tail.top).toBe('calc(100% + 1px)');
    expect(tail['clip-path']).toBe('polygon(0 0, 100% 0, 50% 100%)');
    expect(tail.transform ?? '').not.toContain('rotate');
  });

  test.each(ROOMS)('reads over dark and bright alike in $room', ({ sheet, bubble }) => {
    const look = rule(sheet, bubble);
    // White words with a dark halo round every letter: over the room's bright floor the halo
    // and the glass carry them, and over its dark surround they are white on dark.
    expect(look.color).toBe('#ffffff');
    const halo = look['text-shadow'].split('),').map((layer) => layer.trim());
    expect(halo.length).toBeGreaterThanOrEqual(3);
    for (const layer of halo) expect(layer).toMatch(/rgba\(0, 0, 0, 0\.\d+/);
    // And a thin light edge, so that the bubble keeps its shape on a dark ground.
    expect(look.border).toMatch(/^1px solid rgba\(255, 255, 255, 0\.\d+\)$/);
  });

  test('looks the same in both rooms', () => {
    const [room3d, flat] = ROOMS.map(({ sheet, bubble }) => rule(sheet, bubble));
    for (const each of ['background', 'border', 'color', 'text-shadow', 'box-shadow']) {
      expect(flat[each], each).toBe(room3d[each]);
    }
  });
});
