// A chunky flip calendar on a little stool, the Calendar tool (mockup 13, 1139–1167, with the live
// page's real pages, 1405–1467). Its front page is today's. When the agent lists a day's
// meetings the page turns over to that day, with its first two meetings; when the door refuses a
// cancel, the meeting stays on the page, marked red.
//
// A listing's `day` is the calendar tool's own text for a day: its heading, "Thursday
// 2026-11-05:", then a line for each meeting, "- 09:00-09:15 Standup (Room Kepler) [id: …]". A
// refused cancel's `event` is the id of the meeting that stays: it is marked on the day the
// calendar last turned to. One that day does not show, or none, marks the day's first row, as
// the live page does.
import {
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  PlaneGeometry,
  TorusGeometry,
  Vector3,
} from 'three';
import type { ToolResult } from '../../commands';
import { EASE } from '../../engine/tween';
import { at, ctex, cv, fitted, rbox, std } from '../../helpers';
import { M } from '../../materials';
import { C } from '../../palette';
import { SANS } from '../../room/decals';
import type { ToolKit, ToolObject } from '.';

// How far the front page turns, over the top and down the back; how long that takes; and how long
// it takes to come back to the front first, when it is turned already.
const TURNED = -(Math.PI + 0.85);
const TURN_MS = 620;
const BACK_MS = 300;
// How long the red mark takes to flash up and ease to its resting half, and how high on the page
// the first and the second meeting's rows are.
const MARK_MS = 1400;
const MARK_REST = 0.5;
const ROW_Y = [0.154, 0.086];

const PAGE = { w: 256, h: 232 };
const MONTHS = [
  'JANUARY',
  'FEBRUARY',
  'MARCH',
  'APRIL',
  'MAY',
  'JUNE',
  'JULY',
  'AUGUST',
  'SEPTEMBER',
  'OCTOBER',
  'NOVEMBER',
  'DECEMBER',
];

type Meeting = { start: string; title: string; id: string };
type Day = { weekday: string; y: number; mo: number; d: number; meetings: Meeting[] };

export type Calendar = ToolObject & {
  // Its face, which the pages hang on; the front page, which turns over; and the red mark on the
  // page behind it.
  face: Group;
  flip: Group;
  mark: Mesh<PlaneGeometry, MeshBasicMaterial>;
};

// A day as the calendar tool lists it, or null for a text that is not one.
export function parseDay(text: string): Day | null {
  const lines = text.split('\n');
  const head = /^(\w+) (\d{4})-(\d{2})-(\d{2}):/.exec(lines[0]);
  if (head === null) return null;
  const meetings: Meeting[] = [];
  for (const line of lines.slice(1)) {
    const m = /^- (\d{1,2}:\d{2})-\d{1,2}:\d{2} (.+?)(?: \([^)]*\))? \[id: ([^\]]+)\]\s*$/.exec(
      line,
    );
    if (m !== null) meetings.push({ start: m[1], title: m[2], id: m[3] });
  }
  return { weekday: head[1], y: +head[2], mo: +head[3], d: +head[4], meetings };
}

// "09:00" as a page says it: "9:00".
const hour = (time: string) => time.replace(/^0(\d):/, '$1:');

export function buildCalendar(kit: ToolKit): Calendar {
  const group = new Group();
  const [frontC, front] = cv(PAGE.w, PAGE.h);
  const [backC, back] = cv(PAGE.w, PAGE.h);
  const frontTex = ctex(frontC);
  const backTex = ctex(backC);

  // The stool, and the calendar's base on it.
  group.add(at(rbox(0.46, 0.44, 0.36, 0.09, M.white, 5), 0, 0.22, 0));
  group.add(at(rbox(0.5, 0.035, 0.4, 0.016, M.graphite), 0, 0.0175, 0));
  const base = at(new Group(), 0, 0.44, 0);
  group.add(base);
  base.add(at(rbox(0.48, 0.055, 0.28, 0.022, M.graphite), 0, 0.0275, 0));
  // Its face, leaning back: the board, the green bar and the rings its pages hang from.
  const face = at(new Group(), 0, 0.055, 0.04);
  face.rotation.x = -0.22;
  base.add(face);
  face.add(at(rbox(0.46, 0.44, 0.05, 0.035, M.white, 4), 0, 0.22, -0.03));
  face.add(at(rbox(0.48, 0.07, 0.08, 0.03, M.green), 0, 0.452, -0.02));
  for (const x of [-0.14, 0, 0.14]) {
    const ring = new Mesh(new TorusGeometry(0.028, 0.008, 8, 18), M.chrome);
    ring.rotation.y = Math.PI / 2;
    face.add(at(ring, x, 0.49, 0));
  }
  // The page behind: the day the agent listed.
  const behind = new Mesh(new PlaneGeometry(0.42, 0.38), std({ map: backTex, roughness: 0.7 }));
  behind.userData.noShadow = true;
  face.add(at(behind, 0, 0.23, -0.0035));
  // The red mark, on that page, round a meeting's row.
  const [markC, markG] = cv(256, 64);
  markG.fillStyle = 'rgba(244,67,54,.25)';
  markG.beginPath();
  markG.roundRect(4, 4, 248, 56, 14);
  markG.fill();
  markG.strokeStyle = C.red;
  markG.lineWidth = 7;
  markG.stroke();
  const mark = new Mesh(
    new PlaneGeometry(0.4, 0.085),
    new MeshBasicMaterial({
      map: ctex(markC),
      transparent: true,
      opacity: 0,
      depthWrite: false,
      color: new Color(1.3, 1.3, 1.3),
    }),
  );
  mark.userData.noShadow = true;
  mark.renderOrder = 3;
  face.add(at(mark, 0, ROW_Y[0], 0));
  // The front page, hinged at the rings: today's on its face, blank on its back.
  const flip = at(new Group(), 0, 0.44, 0.024);
  face.add(flip);
  const page = new Mesh(new PlaneGeometry(0.42, 0.38), std({ map: frontTex, roughness: 0.7 }));
  page.userData.noShadow = true;
  flip.add(at(page, 0, -0.205, 0));
  const blank = new Mesh(new PlaneGeometry(0.42, 0.38), std({ color: C.ne6, roughness: 0.8 }));
  blank.rotation.y = Math.PI;
  blank.userData.noShadow = true;
  flip.add(at(blank, 0, -0.205, -0.002));

  // A page's green head, with its month.
  function head(g: CanvasRenderingContext2D, month: string): void {
    g.fillStyle = C.white;
    g.fillRect(0, 0, PAGE.w, PAGE.h);
    g.fillStyle = C.green;
    g.fillRect(0, 0, PAGE.w, 54);
    g.fillStyle = C.black;
    g.font = `800 30px ${SANS}`;
    g.textAlign = 'center';
    g.fillText(month, PAGE.w / 2, 38);
    g.textAlign = 'left';
  }

  // The front page: a date, large, with its weekday.
  function drawFront(date: Date): void {
    const g = front;
    head(g, MONTHS[date.getMonth()]);
    g.textAlign = 'center';
    g.fillStyle = C.n11;
    g.font = `800 132px ${SANS}`;
    g.fillText(String(date.getDate()), PAGE.w / 2, 182);
    g.fillStyle = C.n88;
    g.font = `600 24px ${SANS}`;
    g.fillText(date.toLocaleDateString('en-US', { weekday: 'long' }), PAGE.w / 2, 216);
    g.textAlign = 'left';
    frontTex.needsUpdate = true;
  }

  // The page behind: a day and its first two meetings, or its first and the one marked, when
  // that one comes later in the day. It answers the marked meeting's row, or -1.
  function drawDay(day: Day, marked: string | null): number {
    const g = back;
    const which = day.meetings.findIndex((meeting) => meeting.id === marked);
    const rows = which > 1 ? [day.meetings[0], day.meetings[which]] : day.meetings.slice(0, 2);
    head(g, MONTHS[day.mo - 1] ?? '');
    g.fillStyle = C.n11;
    g.font = `800 66px ${SANS}`;
    const date = String(day.d);
    g.fillText(date, 18, 124);
    const x = 18 + g.measureText(date).width + 14;
    g.fillStyle = C.n88;
    g.font = `600 23px ${SANS}`;
    g.fillText(fitted(g, day.weekday, PAGE.w - x - 10), x, 116);
    rows.forEach((meeting, i) => {
      g.fillStyle = i === 0 ? C.green : C.ne6;
      g.beginPath();
      g.roundRect(12, i === 0 ? 142 : 188, 232, i === 0 ? 38 : 32, 10);
      g.fill();
      g.fillStyle = i === 0 ? C.black : C.n44;
      g.font = i === 0 ? `800 23px ${SANS}` : `600 20px ${SANS}`;
      g.fillText(fitted(g, `${hour(meeting.start)} ${meeting.title}`, 208), 24, i === 0 ? 169 : 211);
    });
    if (rows.length === 0) {
      g.fillStyle = C.ne6;
      g.beginPath();
      g.roundRect(12, 142, 232, 38, 10);
      g.fill();
      g.fillStyle = C.n44;
      g.font = `600 20px ${SANS}`;
      g.fillText('no meetings', 24, 168);
    }
    backTex.needsUpdate = true;
    return rows.findIndex((meeting) => meeting.id === marked);
  }

  // The day the page behind shows, and the meeting marked on it.
  let day: Day | null = null;
  let marked: string | null = null;
  const top = new Vector3(0, 1.22, 0);

  // The agent listed a day: the front page becomes the day before, and turns over to show it.
  function list(listed: Day): void {
    day = listed;
    marked = null;
    kit.tweens.cancel(flip);
    kit.tweens.cancel(mark);
    mark.material.opacity = 0;
    drawFront(new Date(listed.y, listed.mo - 1, listed.d - 1));
    const show = () => drawDay(listed, marked);
    if (kit.calm()) {
      show();
      flip.rotation.x = TURNED;
      return;
    }
    kit.sparkle(group, top, 8);
    const turn = () => {
      show();
      kit.tweens.to(flip.rotation, { x: TURNED }, TURN_MS, { owner: flip, ease: EASE.io });
    };
    // A page already turned comes back to the front first, and the day is drawn behind it.
    if (flip.rotation.x === 0) turn();
    else
      kit.tweens.to(flip.rotation, { x: 0 }, BACK_MS, { owner: flip, ease: EASE.io, onDone: turn });
  }

  // The door refused a cancel: the meeting stays on its page, and its row flashes red.
  function refuse(id: string | null): void {
    marked = id;
    const row = day === null ? -1 : drawDay(day, id);
    mark.position.y = ROW_Y[row === 1 ? 1 : 0];
    kit.tweens.cancel(mark);
    if (kit.calm()) {
      mark.material.opacity = MARK_REST;
      return;
    }
    kit.tweens.to({}, {}, MARK_MS, {
      owner: mark,
      onUpdate: (k) => {
        mark.material.opacity =
          k < 0.15 ? k / 0.15 : 1 - Math.max(0, (k - 0.7) / 0.3) * (1 - MARK_REST);
      },
    });
  }

  drawFront(new Date());
  back.fillStyle = C.white;
  back.fillRect(0, 0, PAGE.w, PAGE.h);

  return {
    group,
    top,
    face,
    flip,
    mark,
    // The live page turns back to the front page as the agent asks for a day, and leaves the day
    // showing as it asks to cancel a meeting. A call here does not say which it is: the page
    // turns back when the listed day comes (list), so that a refused cancel finds the day showing.
    use() {},
    result(r: ToolResult) {
      if (r.kind !== 'calendar') return;
      if (r.refused) {
        refuse(r.event ?? null);
        return;
      }
      const listed = parseDay(r.day);
      if (listed !== null) list(listed);
    },
    idle() {},
    clear() {
      kit.tweens.cancel(flip);
      kit.tweens.cancel(mark);
      flip.rotation.x = 0;
      mark.material.opacity = 0;
      day = null;
      marked = null;
      drawFront(new Date());
    },
  };
}
