// A library cart with two shelves of books: the Open Library tool, which the agent finds books
// in. It is the cart a library wheels its books round on: two end boards, two shelves, four
// small wheels and a handle, with a row of books on each shelf, their spines to the front. A
// green strip along each shelf's edge lights while the agent searches or looks a book up; as
// the answer comes the strips go dark, in a burst of sparks, and one book of the upper row
// stands tipped out by its top, as a book is drawn from a shelf: the one that was found. It
// takes no key.
import { Group, type Material, type Mesh, type MeshStandardMaterial, Vector3 } from 'three';
import type { ToolResult } from '../../commands';
import { EASE } from '../../engine/tween';
import { at, cyl, rbox, std } from '../../helpers';
import { M } from '../../materials';
import { C } from '../../palette';
import type { ToolKit, ToolObject } from '.';
import { ramp } from './ramp';

// How long the strips take to light, and to go dark.
const LIGHT_MS = 500;
const DARK_MS = 700;
// The strips' glow at its full: bright enough for the room's bloom to halo them. Lit, they
// shimmer round `mid` of that, by `swing` either way; with calm motion they hold `mid`.
const GLOW = 6;
const SHIMMER = { mid: 0.8, swing: 0.2, rate: 8 };
// The cart: how wide it is between its end boards' outer faces, how deep, how high each shelf's
// top is over the floor, and how tall its end boards are, from just over its wheels.
const CART = { w: 0.56, d: 0.26, shelves: [0.2, 0.52], from: 0.09, to: 0.8 };
const BOARD = 0.03;
// Each row's books, from the left: how thick each is, how tall, and what it wears. A book is
// DEEP from its spine to its fore edge, and GAP from the next.
type Book = [number, number, Material];
const DEEP = 0.17;
const GAP = 0.004;
const UPPER: Book[] = [
  [0.05, 0.2, M.green],
  [0.04, 0.17, M.white],
  [0.06, 0.22, M.graphite],
  [0.05, 0.21, M.green],
  [0.045, 0.18, M.soft],
  [0.05, 0.2, M.green6],
  [0.04, 0.16, M.white],
  [0.055, 0.21, M.graphite],
  [0.05, 0.19, M.green],
];
const LOWER: Book[] = [
  [0.055, 0.2, M.white],
  [0.05, 0.18, M.green6],
  [0.04, 0.21, M.green],
  [0.06, 0.19, M.graphite],
  [0.045, 0.17, M.white],
  [0.05, 0.2, M.green],
  [0.05, 0.16, M.soft],
  [0.06, 0.21, M.green6],
];
// The book of the upper row an answer tips out, counted from the left, how far it tips, a turn
// about its foot's front edge, and how long that takes.
const FOUND = 3;
const TIP = 0.42;
const TIP_MS = 420;

export type OpenLibrary = ToolObject & {
  // The strips' material, which glows; the books of the upper row and of the lower, from the
  // left; and the book an answer tips out, hung by its foot's front edge.
  strips: MeshStandardMaterial;
  upper: Mesh[];
  lower: Mesh[];
  found: Group;
};

export function buildOpenLibrary(kit: ToolKit): OpenLibrary {
  const group = new Group();
  const strips = std({ color: C.n11, roughness: 0.35, emissive: C.green, emissiveIntensity: 0 });
  const inner = CART.w - 2 * BOARD;

  // Four small wheels, each under a fork, and the end boards that stand on them.
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      const wheel = cyl(0.036, 0.036, 0.026, M.rubber, 20);
      wheel.rotation.z = Math.PI / 2;
      group.add(at(wheel, x * 0.21, 0.036, z * 0.085));
      group.add(at(rbox(0.036, 0.05, 0.03, 0.008, M.graphite), x * 0.21, 0.085, z * 0.085));
    }
    const board = rbox(BOARD, CART.to - CART.from, CART.d, 0.012, M.white);
    group.add(at(board, (x * (CART.w - BOARD)) / 2, (CART.from + CART.to) / 2, 0));
  }
  // The handle, on the left end: a chrome bar on two stubs.
  const bar = cyl(0.011, 0.011, CART.d - 0.08, M.chrome, 12);
  bar.rotation.x = Math.PI / 2;
  group.add(at(bar, -CART.w / 2 - 0.028, 0.72, 0));
  for (const z of [-1, 1]) {
    const stub = cyl(0.008, 0.008, 0.03, M.chrome, 8);
    stub.rotation.z = Math.PI / 2;
    group.add(at(stub, -CART.w / 2 - 0.014, 0.72, z * (CART.d / 2 - 0.055)));
  }

  // The two shelves, each with its strip along its front edge, and its row of books.
  const rows = [LOWER, UPPER].map((books, level) => {
    const top = CART.shelves[level];
    group.add(at(rbox(inner, 0.024, CART.d - 0.02, 0.008, M.graphite), 0, top - 0.012, 0));
    const strip = rbox(inner - 0.02, 0.012, 0.012, 0.004, strips);
    strip.userData.noShadow = true;
    group.add(at(strip, 0, top - 0.012, CART.d / 2 - 0.008));
    let x = -inner / 2 + 0.012;
    return books.map(([thick, tall, wears], i) => {
      const book = rbox(thick, tall, DEEP, 0.006, wears);
      const middle = x + thick / 2;
      x += thick + GAP;
      // The book an answer tips out hangs from its foot's front edge, which it turns about.
      if (level === 1 && i === FOUND) return { book, hinge: { x: middle, top } };
      group.add(at(book, middle, top + tall / 2, 0));
      return { book, hinge: null };
    });
  });
  const [lower, upper] = rows.map((row) => row.map(({ book }) => book));
  const { book, hinge } = rows[1][FOUND];
  const found = at(new Group(), hinge!.x, hinge!.top, DEEP / 2);
  group.add(found);
  found.add(at(book, 0, UPPER[FOUND][1] / 2, -DEEP / 2));

  // The clock's time at the last frame, for the shimmer; and how lit the strips are, 0 to 1.
  let now = 0;
  const glow = () => {
    const shimmer = kit.calm()
      ? SHIMMER.mid
      : SHIMMER.mid + SHIMMER.swing * Math.sin((now / 1000) * SHIMMER.rate);
    strips.emissiveIntensity = lit.k * GLOW * shimmer;
  };
  const lit = ramp(kit, glow);

  // The found book, tipped out or stood back: at once with calm motion.
  function tip(out: boolean): void {
    kit.tweens.cancel(found);
    const x = out ? TIP : 0;
    if (kit.calm()) found.rotation.x = x;
    else kit.tweens.to(found.rotation, { x }, TIP_MS, { owner: found, ease: EASE.outC });
  }

  return {
    group,
    top: new Vector3(0, 0.95, 0),
    strips,
    upper,
    lower,
    found,
    // A new look begins with the rows whole: what the last answer tipped out is not this one's.
    use() {
      tip(false);
      lit.to(1, LIGHT_MS, EASE.outC);
    },
    // The answer bursts from strips that are lit or lighting, and tips its book out, be it in
    // the same tick as the call, or as the call's end has them go dark: once they are dark the
    // call is long over, and an answer that comes then shows nothing.
    result(r: ToolResult) {
      if (r.kind !== 'search') return;
      if (lit.up) {
        tip(true);
        kit.sparkle(found, new Vector3(0, UPPER[FOUND][1], 0), 10);
      }
      lit.to(0, DARK_MS, EASE.io);
    },
    idle() {
      lit.to(0, DARK_MS, EASE.io);
    },
    clear() {
      kit.tweens.cancel(found);
      found.rotation.x = 0;
      lit.reset();
    },
    update(time) {
      now = time;
      glow();
      return lit.k > 0 && !kit.calm();
    },
  };
}
