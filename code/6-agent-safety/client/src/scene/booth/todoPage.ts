// The to-do page: todo.md as the agent reads it, held up beside the robot, large enough to read,
// with the file's own lines (mockup 13, 1345–1377 and showPage; the live page's lvDrawNotes). It
// always faces whoever looks, and stands at the robot's side as they see it, clear of its head.
// Unlike the mockup's it does not bob, so that a room at rest draws nothing.
import { Color, Sprite, SpriteMaterial, type Vector3 } from 'three';
import { EASE, type Tweens } from '../engine/tween';
import { ctex, cv, fitted } from '../helpers';
import { C } from '../palette';
import { SANS } from '../room/decals';

// How long the page is held up, from when it shows.
export const PAGE_MS = 5200;

// The page, w by h in the room, drawn on a canvas W by H.
const SIZE = { w: 0.86, h: 1.12 };
const W = 360;
const H = 468;
// How large it pops up from and to, how long that takes, and how long it takes to shrink away.
const POP = { from: 0.3, to: 1.6, ms: 520, awayMs: 300 };
// Where it is held: so far over the robot's feet, and so far to its side as the camera sees it.
const HELD = { up: 1.75, aside: 1.3 };

export type TodoPage = {
  sprite: Sprite;
  // Shows the page with the file's lines: it pops up, is held PAGE_MS, and shrinks away.
  show(lines: string[]): void;
  // Takes it away: shrinking, or at once.
  hide(animate: boolean): void;
  // Holds it by the robot, whose feet are at `feet`, in the frame the page is in.
  follow(feet: Vector3): void;
};

// The page's words, of the file's lines as the agent's tool gave them: its heading, if it has
// one, and each thing to do, without its bullet or its box. A line's number, the tool's own
// "@@ lines 1-5 of 5 @@" and code fences are not the file's words.
export function todoRows(lines: string[]): { head: string | null; items: string[] } {
  const own = lines
    .map((line) => line.replace(/^\s*\d+\s*[\t|]\s?/, '').trimEnd())
    .filter((line) => {
      const text = line.trim();
      return text !== '' && !/^@@ .* @@$/.test(text) && !/^```/.test(text);
    });
  const head = own.find((line) => /^\s{0,3}#+\s/.test(line));
  return {
    head: head === undefined ? null : head.replace(/^\s*#+\s*/, ''),
    items: own
      .filter((line) => line !== head)
      .map((line) => line.replace(/^\s*[-*]\s*(\[( |x)\]\s*)?/i, '').trim()),
  };
}

// `calm` is calm motion: the page is there at its size at once, and gone at once.
export function buildTodoPage(tweens: Tweens, calm: () => boolean): TodoPage {
  const [c, g] = cv(W, H);
  const paper = ctex(c);
  const sprite = new Sprite(
    new SpriteMaterial({
      map: paper,
      transparent: true,
      color: new Color(0.92, 0.92, 0.92),
      depthTest: false,
    }),
  );
  sprite.name = 'todo-page';
  sprite.renderOrder = 9;
  sprite.visible = false;
  // It is drawn to the side of where it stands: never culled by where it stands.
  sprite.frustumCulled = false;
  // The owner of its pop, its hold and its shrinking away.
  const owner = {};
  let size = POP.to;

  // The page `k` times its own size, its middle HELD.aside to the side of where it stands.
  function sized(k: number): void {
    size = k;
    sprite.scale.set(SIZE.w * k, SIZE.h * k, 1);
    sprite.center.set(0.5 + HELD.aside / (SIZE.w * k), 0.5);
  }

  function draw(lines: string[]): void {
    const { head, items } = todoRows(lines);
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.roundRect(0, 0, W, H, 26);
    g.fill();
    g.fillStyle = C.green;
    g.fillRect(28, 30, 54, 8);
    g.fillStyle = '#111111';
    g.font = `800 34px ${SANS}`;
    g.fillText('todo.md', 28, 84);
    let y = 116;
    if (head !== null) {
      g.fillStyle = '#888888';
      g.font = `500 19px ${SANS}`;
      g.fillText(fitted(g, head, W - 56), 28, y);
      y += 26;
    }
    // Each thing to do, with its box, on two rows at most.
    g.font = `600 22px ${SANS}`;
    for (const item of items) {
      if (y > H - 40) break;
      const rows = wrapped(g, item, W - 92);
      y += 38;
      g.strokeStyle = C.green;
      g.lineWidth = 3;
      g.strokeRect(30, y - 19, 22, 22);
      g.fillStyle = '#111111';
      rows.forEach((row, i) => g.fillText(row, 66, y + i * 27));
      y += (rows.length - 1) * 27;
    }
    paper.needsUpdate = true;
  }

  function hide(animate: boolean): void {
    tweens.cancel(owner);
    if (!sprite.visible) return;
    if (!animate || calm()) {
      sprite.visible = false;
      return;
    }
    const from = size;
    tweens.to({}, {}, POP.awayMs, {
      owner,
      ease: EASE.inQ,
      onUpdate: (e) => sized(Math.max(0.01, from * (1 - e))),
      onDone: () => (sprite.visible = false),
    });
  }

  return {
    sprite,
    show(lines) {
      tweens.cancel(owner);
      draw(lines);
      sprite.visible = true;
      if (calm()) sized(POP.to);
      else {
        sized(POP.from);
        tweens.to({}, {}, POP.ms, {
          owner,
          ease: EASE.back(2),
          onUpdate: (e) => sized(POP.from + (POP.to - POP.from) * e),
        });
      }
      tweens.after(PAGE_MS, () => hide(true), owner);
    },
    hide,
    follow(feet) {
      sprite.position.set(feet.x, feet.y + HELD.up, feet.z);
    },
  };
}

// `text` on rows that fit `width` px in the font that is set, two at most: what runs past the
// second is cut with "…".
function wrapped(g: CanvasRenderingContext2D, text: string, width: number): string[] {
  const rows: string[] = [];
  let row = '';
  for (const word of text.split(/\s+/)) {
    if (row !== '' && g.measureText(`${row} ${word}`).width > width) {
      rows.push(row);
      row = word;
    } else row = row === '' ? word : `${row} ${word}`;
  }
  if (row !== '') rows.push(row);
  return rows.length > 2 ? [rows[0], fitted(g, rows.slice(1).join(' '), width)] : rows;
}
