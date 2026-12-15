// The weather station on its little table, the Weather tool (mockup 13, 1003–1035, with the live
// page's real reading). Its cups spin fast while the agent asks it, and its screen shows what came
// back: the city, the temperature and the sky. Before a reading the screen says so: it shows no
// weather of its own. Unlike the mockup's, the cups stand still between calls, as everything in
// this room does while nothing happens.
import {
  type CanvasTexture,
  DoubleSide,
  Group,
  Mesh,
  PlaneGeometry,
  SphereGeometry,
  Vector3,
} from 'three';
import type { ToolResult } from '../../commands';
import { EASE } from '../../engine/tween';
import { at, ctex, cv, cyl, led, phys, rbox, sph } from '../../helpers';
import { M } from '../../materials';
import { C } from '../../palette';
import { SANS } from '../../room/decals';
import type { ToolKit, ToolObject } from '.';

// While the agent asks: how fast the cups spin, in radians a second, and for how long. Then they
// run down to a stop, from that speed, in RUN_DOWN_MS.
const FAST = 14;
const FAST_MS = 6000;
const RUN_DOWN_MS = 1200;

export type Weather = ToolObject & { cups: Group };

// What the screen shows of a reading.
type Reading = { city: string; temp: string; sky: string };

// The city's line on the screen: its size, the room it has from the screen's left margin to the
// cloud that is drawn at its right, and the least size a long name is set in to end before the
// cloud. The booth's own ask names "Washington, D.C.", which at the full size ran under it.
const CITY_PX = 22;
const CITY_ROOM = 168;
const CITY_MIN_PX = 14;

// The size the city's name is written in, from its width at the full size: the full size where
// it fits the room, else as much smaller as brings it in, and never under the least.
export function citySize(width: number): number {
  if (width <= CITY_ROOM) return CITY_PX;
  return Math.max(CITY_MIN_PX, Math.floor((CITY_PX * CITY_ROOM) / width));
}

// The weather tool's reading, as the station's little screen shows it: the temperature, the sky in
// a few words, and the city, which the reading names where the call did not.
export function readWeather(reading: string, city: string): Reading {
  const temp = /(-?\d+(?:\.\d+)?)\s*°\s*C/.exec(reading)?.[1];
  const sky =
    /\bis ([A-Za-z][A-Za-z ,]{2,40}?) with a temperature/.exec(reading)?.[1] ??
    /°C,\s*([A-Za-z][A-Za-z ]{2,30})/.exec(reading)?.[1] ??
    '';
  const where =
    city ||
    (/weather in ([A-Z][A-Za-z .,']{1,24}?) is\b/.exec(reading)?.[1] ??
      /^([A-Z][A-Za-z .,']{1,20}):/.exec(reading)?.[1] ??
      '');
  return {
    city: where.toUpperCase().slice(0, 16),
    temp: temp === undefined ? '--.-°C' : `${temp}°C`,
    sky: sky.toLowerCase().slice(0, 20),
  };
}

export function buildWeather(kit: ToolKit): Weather {
  const group = new Group();
  const [c, g] = cv(256, 140);
  const tex = ctex(c);
  group.add(at(cyl(0.17, 0.2, 0.035, M.graphite, 32), 0, 0.0175, 0));
  group.add(at(cyl(0.032, 0.042, 0.56, M.graphite, 16), 0, 0.31, 0));
  group.add(at(cyl(0.3, 0.3, 0.045, M.white, 48), 0, 0.6, 0));
  group.add(at(rbox(0.42, 0.3, 0.18, 0.05, M.white, 5), 0, 0.7725, 0.02));
  const face = new Mesh(
    new PlaneGeometry(0.3, 0.165),
    phys({
      color: C.black,
      roughness: 0.15,
      clearcoat: 1,
      emissive: C.white,
      emissiveMap: tex,
      emissiveIntensity: 1.7,
    }),
  );
  face.userData.noShadow = true;
  group.add(at(face, 0, 0.775, 0.1115));
  group.add(at(cyl(0.03, 0.03, 0.02, led(C.green, 3), 20), 0.13, 0.93, 0.05));
  group.add(at(cyl(0.013, 0.013, 0.46, M.chrome, 10), -0.11, 1.15, -0.02));

  // The anemometer: three green cups on chrome arms.
  const cups = at(new Group(), -0.11, 1.385, -0.02);
  group.add(cups);
  cups.add(sph(0.032, M.white, 16, 12));
  const cupMat = phys({
    color: C.green,
    roughness: 0.34,
    clearcoat: 1,
    clearcoatRoughness: 0.18,
    side: DoubleSide,
  });
  for (let i = 0; i < 3; i++) {
    const arm = new Group();
    arm.rotation.y = (i * Math.PI * 2) / 3;
    cups.add(arm);
    const rod = cyl(0.007, 0.007, 0.15, M.chrome, 8);
    rod.rotation.z = Math.PI / 2;
    arm.add(at(rod, 0.075, 0, 0));
    const cup = new Mesh(new SphereGeometry(0.045, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), cupMat);
    cup.rotation.x = Math.PI / 2;
    arm.add(at(cup, 0.15, 0, 0));
  }

  const top = new Vector3(0, 1.62, 0);
  drawScreen(g, tex, null);

  return {
    group,
    top,
    cups,
    use() {
      if (kit.calm()) return;
      kit.tweens.cancel(cups);
      kit.tweens.to(cups.rotation, { y: cups.rotation.y + (FAST * FAST_MS) / 1000 }, FAST_MS, {
        owner: cups,
        // An ease out that starts at the speed the cups had: it covers half the way that speed
        // would.
        onDone: () =>
          kit.tweens.to(
            cups.rotation,
            { y: cups.rotation.y + (FAST * RUN_DOWN_MS) / 2000 },
            RUN_DOWN_MS,
            { owner: cups, ease: EASE.outQ },
          ),
      });
    },
    result(r: ToolResult) {
      if (r.kind !== 'weather') return;
      drawScreen(g, tex, readWeather(r.reading, r.city));
      kit.sparkle(group, top, 10);
    },
    // The cups run their time: a reading takes none of it.
    idle() {},
    clear() {
      kit.tweens.cancel(cups);
      drawScreen(g, tex, null);
    },
  };
}

// The station's screen (the mockup's drawWx): the city, the temperature, the sky's words, and a
// rain cloud. With no reading, dashes, and "no reading".
function drawScreen(
  g: CanvasRenderingContext2D,
  tex: CanvasTexture,
  reading: Reading | null,
): void {
  const on = reading !== null;
  g.fillStyle = C.n0d;
  g.fillRect(0, 0, 256, 140);
  g.fillStyle = C.n88;
  const city = reading?.city ?? '';
  g.font = `700 ${CITY_PX}px ${SANS}`;
  g.font = `700 ${citySize(g.measureText(city).width)}px ${SANS}`;
  g.fillText(city, 16, 32);
  g.fillStyle = on ? C.white : C.n44;
  g.font = `800 54px ${SANS}`;
  g.fillText(reading?.temp ?? '--.-°C', 14, 90);
  g.fillStyle = on ? C.green : C.n44;
  g.font = `600 22px ${SANS}`;
  g.fillText(reading?.sky ?? 'no reading', 16, 124);
  if (on) {
    g.fillStyle = C.ncc;
    for (const [x, y, r] of [
      [206, 40, 16],
      [224, 34, 20],
      [240, 44, 13],
    ]) {
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fill();
    }
    g.fillRect(190, 40, 54, 16);
    g.strokeStyle = C.green;
    g.lineWidth = 4;
    g.lineCap = 'round';
    for (const x of [200, 216, 232]) {
      g.beginPath();
      g.moveTo(x, 66);
      g.lineTo(x - 4, 76);
      g.stroke();
    }
  }
  tex.needsUpdate = true;
}
