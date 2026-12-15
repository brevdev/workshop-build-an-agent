import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { alone, type Drawn, drawNothing } from '../../../test/boothTools';
import { buildWeather, citySize, readWeather } from './weather';

let drawn: Drawn;

beforeEach(() => {
  drawn = drawNothing();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('the weather station', () => {
  test('its cups spin fast for six seconds while the agent asks, then run down to a stop', () => {
    const { tool, run } = alone(buildWeather);
    expect(run(100)).toBe(false);
    tool.use();
    run(3000);
    expect(tool.cups.rotation.y).toBeCloseTo(14 * 3);
    run(3000);
    expect(tool.cups.rotation.y).toBeCloseTo(14 * 6);
    // They slow from that speed: in the first tenth of a second they turn nearly as far as before.
    run(100);
    expect(tool.cups.rotation.y - 14 * 6).toBeGreaterThan(1.2);
    expect(tool.cups.rotation.y - 14 * 6).toBeLessThan(1.4);
    expect(run(1090)).toBe(true);
    expect(run(20)).toBe(false);
    const stopped = tool.cups.rotation.y;
    run(500);
    expect(tool.cups.rotation.y).toBe(stopped);
  });

  test('its screen shows the reading that came back, and none before', () => {
    const { tool, sparks } = alone(buildWeather);
    expect(drawn.written).toEqual(['', '--.-°C', 'no reading']);
    drawn.written = [];
    tool.result({
      kind: 'weather',
      city: 'Berlin',
      reading: 'The weather in Berlin is Light drizzle with a temperature of 8.6°C.',
    });
    expect(drawn.written).toEqual(['BERLIN', '8.6°C', 'light drizzle']);
    expect(sparks.map((s) => s.n)).toEqual([10]);
    // The sparks rise from where its name stands.
    expect(sparks[0].at.toArray()).toEqual([0, 1.62, 0]);

    // Another tool's result is not its own.
    drawn.written = [];
    tool.result({ kind: 'search' });
    expect(drawn.written).toEqual([]);
    // As new, it shows no reading.
    tool.clear();
    expect(drawn.written).toEqual(['', '--.-°C', 'no reading']);
  });

  test('a reading is read as the screen shows it', () => {
    expect(readWeather('8.6°C, light drizzle', 'Berlin')).toEqual({
      city: 'BERLIN',
      temp: '8.6°C',
      sky: 'light drizzle',
    });
    // The city the reading names, where the call named none; a temperature below zero.
    expect(readWeather('The weather in Oslo is Snow with a temperature of -3 °C.', '')).toEqual({
      city: 'OSLO',
      temp: '-3°C',
      sky: 'snow',
    });
    // A reading with no temperature in it shows dashes, as the screen does before any.
    expect(readWeather('The weather service did not answer.', 'Santa Clara, California')).toEqual({
      city: 'SANTA CLARA, CAL',
      temp: '--.-°C',
      sky: '',
    });
  });

  test("the booth's own ask names Washington, D.C.: the screen shows the whole name, from the call or from the reading", () => {
    const reading = 'The weather in Washington, D.C. is Clear sky with a temperature of 5.3°C.';
    expect(readWeather(reading, 'Washington, D.C.')).toEqual({
      city: 'WASHINGTON, D.C.',
      temp: '5.3°C',
      sky: 'clear sky',
    });
    // The reading names it, comma and all, where the call named none.
    expect(readWeather(reading, '').city).toBe('WASHINGTON, D.C.');
    expect(readWeather('Washington, D.C.: 14°C, light rain', '').city).toBe('WASHINGTON, D.C.');
    const { tool } = alone(buildWeather);
    drawn.written = [];
    tool.result({ kind: 'weather', city: 'Washington, D.C.', reading });
    expect(drawn.written).toEqual(['WASHINGTON, D.C.', '5.3°C', 'clear sky']);
  });

  test("a long city's name is set smaller, to end before the cloud at the screen's right, and never too small to read", () => {
    // A short name, as Berlin's, at the full size; so is one that just fits the room.
    expect(citySize(85)).toBe(22);
    expect(citySize(168)).toBe(22);
    // "WASHINGTON, D.C." is about 209 px wide at the full size: at 17 px it is 162 px, in the room.
    expect(citySize(209)).toBe(17);
    expect((209 * citySize(209)) / 22).toBeLessThanOrEqual(168);
    // Each size that is not the least brings the name inside the room.
    for (let width = 169; width <= 264; width += 5) {
      expect((width * citySize(width)) / 22).toBeLessThanOrEqual(168);
    }
    // The longest name the screen takes is cut at sixteen letters: no name goes under the least.
    expect(citySize(1000)).toBe(14);
  });

  test('with calm motion the cups stay still, and the reading still shows', () => {
    const { tool, run, sparks } = alone(buildWeather, true);
    tool.use();
    expect(run(100)).toBe(false);
    expect(tool.cups.rotation.y).toBe(0);
    drawn.written = [];
    tool.result({ kind: 'weather', city: 'Berlin', reading: '8.6°C, light drizzle' });
    expect(drawn.written).toEqual(['BERLIN', '8.6°C', 'light drizzle']);
    // The kit holds the sparks back with calm motion; the station still asks for them.
    expect(sparks).toHaveLength(1);
  });
});
