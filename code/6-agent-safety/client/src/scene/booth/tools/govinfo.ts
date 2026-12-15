// A lectern with an open law book, the GovInfo tool: the record of U.S. bills, public laws and
// the Federal Register, which the agent looks things up in. The room has a bookshelf already,
// which furnishes and says nothing (bookshelf.ts); this is a stand, as the magnifier's, with one
// book open on its slanted desk, turned to whoever stands before it. Its pages glow green while
// the agent looks something up, and go dark, in a burst of sparks, as the answer comes, which
// leaves three short green lines on the left page. Its key is the Provider's, in the safe
// outside.
import {
  Color,
  Group,
  type MeshPhysicalMaterial,
  type MeshStandardMaterial,
  Vector3,
} from 'three';
import type { ToolResult } from '../../commands';
import { EASE } from '../../engine/tween';
import { at, cyl, phys, rbox, sph, std } from '../../helpers';
import { M } from '../../materials';
import { C } from '../../palette';
import type { ToolKit, ToolObject } from '.';
import { ramp } from './ramp';

// How long the pages take to light, and to go dark.
const LIGHT_MS = 500;
const DARK_MS = 700;
// The pages' glow at its full: bright enough for the room's bloom to put a green halo round the
// book, as round the magnifier's lens, since the book is small where it stands and its moment
// is to be seen from the room's own view. Lit, it shimmers round `mid` of that, by `swing`
// either way; with calm motion it holds `mid`. White paper would wash a green glow out, so the
// paper itself turns the green of TINT as it lights, and is white again as it goes dark.
const GLOW = 6;
const SHIMMER = { mid: 0.8, swing: 0.2, rate: 8 };
const PAPER = new Color(C.white);
const TINT = new Color(C.g200);

// The desk: how far it is tipped to the front, a turn about x, and how high its middle is, over
// the post; its board, w wide, h thick and d from its top edge to its foot edge.
const TILT = 0.6;
const DESK_Y = 0.845;
const BOARD = { w: 0.44, h: 0.03, d: 0.32 };
// The open book: its cover, lying on the board against the ledge at the desk's foot edge; each
// of its two blocks of pages; and how far each block dips to the gutter, a turn about the
// book's spine.
const COVER = { w: 0.4, h: 0.014, d: 0.28 };
const PAGE = { w: 0.18, h: 0.03, d: 0.24 };
const DIP = 0.14;
// The three lines an answer leaves on the left page: how long each is, and how far down the
// page, from its middle. They begin at one margin, as lines of print do.
const LINES: [number, number][] = [
  [0.12, -0.06],
  [0.085, -0.015],
  [0.105, 0.03],
];
const MARGIN = 0.025;

export type GovInfo = ToolObject & {
  // The pages' material, which glows; the book on the desk, over whose middle a request leaves;
  // the three lines an answer writes on the left page, and their ink.
  pages: MeshPhysicalMaterial;
  book: Group;
  lines: Group;
  ink: MeshStandardMaterial;
};

export function buildGovInfo(kit: ToolKit): GovInfo {
  const group = new Group();
  const pages = phys({
    color: C.white,
    roughness: 0.6,
    clearcoat: 0.2,
    clearcoatRoughness: 0.6,
    emissive: C.green,
    emissiveIntensity: 0,
  });
  const ink = std({ color: C.green, roughness: 0.5, emissive: C.green, emissiveIntensity: 0.5 });

  // The tools' foot and post, and the joint the desk sits on.
  group.add(at(cyl(0.2, 0.23, 0.045, M.graphite, 36), 0, 0.0225, 0));
  group.add(at(cyl(0.03, 0.038, 0.76, M.white, 16), 0, 0.425, 0));
  group.add(at(sph(0.042, M.chrome, 16, 12), 0, 0.8, 0));

  // The desk, tipped to the front, with a ledge along its foot edge that the book rests against.
  const desk = at(new Group(), 0, DESK_Y, 0);
  desk.rotation.x = TILT;
  group.add(desk);
  desk.add(rbox(BOARD.w, BOARD.h, BOARD.d, 0.012, M.graphite));
  desk.add(at(rbox(0.1, 0.05, 0.1, 0.02, M.graphite), 0, -0.035, 0));
  const ledge = { h: 0.03, d: 0.024 };
  desk.add(
    at(
      rbox(COVER.w, ledge.h, ledge.d, 0.008, M.graphite),
      0,
      (BOARD.h + ledge.h) / 2,
      (BOARD.d - ledge.d) / 2,
    ),
  );

  // The book, open on the board: its green cover, and on it two blocks of white pages that dip
  // to the gutter between them, where a green ribbon marks the place.
  const book = at(new Group(), 0, BOARD.h / 2, (BOARD.d - COVER.d) / 2 - ledge.d);
  desk.add(book);
  book.add(at(rbox(COVER.w, COVER.h, COVER.d, 0.006, M.green), 0, COVER.h / 2, 0));
  // Each block hangs from its outer edge, which lies on the cover, and dips toward the gutter.
  const block = (side: -1 | 1): Group => {
    const half = at(new Group(), side * PAGE.w, COVER.h, 0);
    half.rotation.z = side * DIP;
    half.add(at(rbox(PAGE.w, PAGE.h, PAGE.d, 0.005, pages), (-side * PAGE.w) / 2, PAGE.h / 2, 0));
    book.add(half);
    return half;
  };
  const left = block(-1);
  block(1);
  const ribbon = rbox(0.024, 0.008, PAGE.d + 0.016, 0.003, M.green);
  book.add(at(ribbon, 0, COVER.h + 0.006, 0.008));

  // An answer's lines, on the left page: out of sight until one comes.
  const lines = at(new Group(), 0, PAGE.h + 0.002, 0);
  lines.visible = false;
  left.add(lines);
  for (const [long, down] of LINES) {
    const line = rbox(long, 0.004, 0.016, 0.0018, ink);
    line.userData.noShadow = true;
    lines.add(at(line, MARGIN + long / 2, 0, down));
  }

  // The clock's time at the last frame, for the shimmer; and how lit the pages are, 0 to 1.
  let now = 0;
  const glow = () => {
    const shimmer = kit.calm()
      ? SHIMMER.mid
      : SHIMMER.mid + SHIMMER.swing * Math.sin((now / 1000) * SHIMMER.rate);
    pages.emissiveIntensity = lit.k * GLOW * shimmer;
    pages.color.lerpColors(PAPER, TINT, lit.k);
  };
  const lit = ramp(kit, glow);

  return {
    group,
    top: new Vector3(0, 1.05, 0),
    pages,
    book,
    lines,
    ink,
    // A new look begins on a bare page: what the last answer wrote is not this one's.
    use() {
      lines.visible = false;
      lit.to(1, LIGHT_MS, EASE.outC);
    },
    // The answer bursts from pages that are lit or lighting, and writes its lines, be it in the
    // same tick as the call, or as the call's end has them go dark: once the pages are dark the
    // call is long over, and an answer that comes then shows nothing.
    result(r: ToolResult) {
      if (r.kind !== 'search') return;
      if (lit.up) {
        lines.visible = true;
        kit.sparkle(book, new Vector3(0, 0.06, 0), 10);
      }
      lit.to(0, DARK_MS, EASE.io);
    },
    idle() {
      lit.to(0, DARK_MS, EASE.io);
    },
    clear() {
      lines.visible = false;
      lit.reset();
    },
    update(time) {
      now = time;
      glow();
      return lit.k > 0 && !kit.calm();
    },
  };
}
