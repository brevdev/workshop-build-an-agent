// The bookshelf against the back wall (mockup 13, 1097–1120): a dark case with three rows of
// books and a little globe on the middle one. Nothing the agent uses: it furnishes the room.
import { type BufferGeometry, Group, Mesh, SphereGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { at, phys, rgeo } from '../helpers';
import { M } from '../materials';
import { C } from '../palette';
import { BOOKSHELF } from './layout';

// The case: w wide, h tall and d deep.
const CASE = { w: 0.86, h: 1.72, d: 0.42 };

// The shelf's top middle, where its name stands, in its own frame.
export const BOOKSHELF_TOP = new Vector3(0, CASE.h + 0.1, 0);

export function buildBookshelf(): Group {
  const group = at(new Group(), BOOKSHELF.x, BOOKSHELF.y, BOOKSHELF.z);
  const { w, h, d } = CASE;
  const wood = phys({ color: C.n44, roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.3 });
  const parts: BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    const upright = rgeo(0.05, h, d, 0.018);
    upright.translate(side * (w / 2 - 0.025), h / 2, 0);
    parts.push(upright);
  }
  for (const y of [0.05, 0.6, 1.15, h - 0.025]) {
    const board = rgeo(w, 0.05, d, 0.018);
    board.translate(0, y, 0);
    parts.push(board);
  }
  const back = rgeo(w - 0.06, h - 0.06, 0.02, 0.008);
  back.translate(0, h / 2, -d / 2 + 0.02);
  parts.push(back);
  group.add(new Mesh(mergeGeometries(parts), wood));

  // The books, in four colours, their widths and heights from the mockup's own seeded draw, so
  // that the shelf is the same shelf every time.
  const books: BufferGeometry[][] = [[], [], [], []];
  const covers = [
    M.green,
    M.white,
    M.dark,
    phys({ color: C.g400, roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.2 }),
  ];
  let seed = 11;
  const random = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const rows: [number, number][] = [
    [0.075, 0.33],
    [0.625, 0.05],
    [1.175, 0.33],
  ];
  rows.forEach(([y0, xEnd], row) => {
    let x = -0.38;
    while (x < xEnd) {
      const bw = 0.05 + random() * 0.035;
      const bh = 0.27 + random() * 0.17;
      const book = rgeo(bw, bh, 0.28, 0.01, 2);
      book.translate(x + bw / 2, y0 + bh / 2, 0.03);
      books[Math.floor(random() * 4)].push(book);
      x += bw + 0.008;
    }
    // A little globe on the middle shelf.
    if (row === 1) {
      const globe = new SphereGeometry(0.12, 24, 16);
      globe.translate(0.2, y0 + 0.17, 0.03);
      books[1].push(globe);
    }
  });
  books.forEach((each, i) => {
    if (each.length === 0) return;
    // A rounded box has no index and a sphere has one: merged, none has.
    const plain = each.map((g) => (g.index === null ? g : g.toNonIndexed()));
    group.add(new Mesh(mergeGeometries(plain), covers[i]));
  });
  return group;
}
