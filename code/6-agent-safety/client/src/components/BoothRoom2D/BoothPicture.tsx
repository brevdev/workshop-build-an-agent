// The flat room's picture: the booth room drawn as a plan, in the layout's own units, x across and
// z down, so that each thing is drawn where it stands in the 3D room. Where each thing stands, how
// large it is drawn and whether it is there at all are the plan's (plan.ts: BOXES, present), which
// the room's names and buttons go by too; here is how each looks. What lies flat is drawn from
// above; what stands, the robot, the guard, the tools and the cabinets, is drawn upright where it
// stands, as an icon. The picture holds no words and takes no pointer: the room (BoothRoom2D)
// lays the names, the plates' words and the bubble over it.
import type { ReactNode } from 'react';
import { DOOR, FLOOR_EDGE, PEDESTAL, ROBOT_HOME, TOOL_SLOTS } from '../../scene/booth/layout';
import type { BoothRoomState, Plate, ToolId } from '../../scene/commands';
import {
  BOXES,
  type Box,
  CLOUD_MAST,
  DOOR_AT,
  FRAME,
  HATCH,
  PLATES_FROM,
  SPARK_PORT,
  present,
} from './plan';
import './BoothPicture.css';

// A thing's own frame: its middle, where its box stands it.
const at = (p: { x: number; z: number }) => `translate(${p.x} ${p.z})`;

// A thing's body in its own frame: as wide and as deep as its box, round its middle.
const body = ({ w, d }: Box) => ({ x: -w / 2, y: -d / 2, width: w, height: d });

// The floor's boards: nine across its depth.
const BOARDS = Array.from(
  { length: 8 },
  (_, i) => -FLOOR_EDGE.z + ((i + 1) * 2 * FLOOR_EDGE.z) / 9,
);

// What the room stands on: the pedestal, the floor a little inside the glass's base, and the
// robot's rug, green rings on a deep green felt (scene/booth/floor.ts).
function Ground() {
  return (
    <g>
      <rect
        className="b2d-pedestal"
        x={-PEDESTAL.w / 2}
        y={-PEDESTAL.d / 2}
        width={PEDESTAL.w}
        height={PEDESTAL.d}
        rx={0.14}
      />
      <rect
        className="b2d-floor"
        x={-FLOOR_EDGE.x}
        y={-FLOOR_EDGE.z}
        width={2 * FLOOR_EDGE.x}
        height={2 * FLOOR_EDGE.z}
        rx={0.04}
      />
      {BOARDS.map((z) => (
        <line key={z} className="b2d-board" x1={-FLOOR_EDGE.x} x2={FLOOR_EDGE.x} y1={z} y2={z} />
      ))}
      <g transform={at(ROBOT_HOME)}>
        <ellipse className="b2d-rug" rx={1.05} ry={0.84} />
        <ellipse className="b2d-rug-band" rx={0.92} ry={0.74} />
        <ellipse className="b2d-rug-line" rx={0.78} ry={0.62} />
        <ellipse className="b2d-rug-thin" rx={0.47} ry={0.38} />
        <ellipse className="b2d-rug-thin" rx={0.23} ry={0.19} />
      </g>
    </g>
  );
}

// The desk from above: its monitor at the back, the keyboard, and the notes' folder.
function Desk() {
  return (
    <g data-part="desk" transform={at(BOXES.desk)}>
      <rect className="b2d-white" {...body(BOXES.desk)} rx={0.05} />
      <rect className="b2d-dark" x={-0.34} y={-0.29} width={0.68} height={0.13} rx={0.03} />
      <rect className="b2d-green" x={-0.29} y={-0.18} width={0.58} height={0.03} />
      <rect className="b2d-grey" x={-0.24} y={0.02} width={0.48} height={0.16} rx={0.03} />
      <rect className="b2d-green" x={0.42} y={-0.06} width={0.26} height={0.2} rx={0.02} />
    </g>
  );
}

// The bookshelf from above, its books' spines in a row.
function Bookshelf() {
  return (
    <g data-part="bookshelf" transform={at(BOXES.bookshelf)}>
      <rect className="b2d-dim" {...body(BOXES.bookshelf)} rx={0.03} />
      {[-0.35, -0.2, -0.05, 0.1, 0.25].map((x, i) => (
        <rect
          key={x}
          className={i % 2 === 0 ? 'b2d-green' : 'b2d-white'}
          x={x}
          y={-0.14}
          width={0.1}
          height={0.28}
        />
      ))}
    </g>
  );
}

// The calendar's page, its green head rounded at the top as the page is.
const CALENDAR_HEAD =
  'M -0.21 -0.11 V -0.19 A 0.05 0.05 0 0 1 -0.16 -0.24 H 0.16 A 0.05 0.05 0 0 1 0.21 -0.19 ' +
  'V -0.11 Z';

// The books on Open Library's cart, as its icon draws them, upright on its two shelves: each
// from x, w wide and h tall, standing on the shelf at `shelf`, green or white.
const OPEN_LIBRARY_BOOKS: [number, number, number, number, boolean][] = [
  [-0.21, 0.06, 0.15, -0.045, true],
  [-0.14, 0.05, 0.12, -0.045, false],
  [-0.08, 0.06, 0.16, -0.045, true],
  [-0.01, 0.05, 0.13, -0.045, false],
  [0.05, 0.06, 0.15, -0.045, true],
  [0.12, 0.05, 0.11, -0.045, false],
  [-0.21, 0.06, 0.14, 0.155, false],
  [-0.14, 0.06, 0.16, 0.155, true],
  [-0.07, 0.05, 0.12, 0.155, false],
  [-0.01, 0.06, 0.15, 0.155, true],
  [0.06, 0.05, 0.13, 0.155, false],
];

// The Met's vase, as its icon draws it, upright on its plinth: from its foot up one side, over
// its lip, and down the other, full at its belly and narrow at its neck.
const THE_MET_VASE =
  'M -0.035 -0.01 L -0.028 -0.03 C -0.1 -0.07 -0.1 -0.15 -0.036 -0.18 L -0.044 -0.215 ' +
  'H 0.044 L 0.036 -0.18 C 0.1 -0.15 0.1 -0.07 0.028 -0.03 L 0.035 -0.01 Z';

// The tools, each an icon round its slot's middle, inside the floor its slot gives it: the
// weather station's cups, GovInfo's lectern, which from above is its open book, two white pages
// on a green cover that shows between them as the gutter, the magnifying glass, Wikipedia's
// globe on its stand beside three of its volumes, Open Library's cart with its two shelves of
// books, The Met's vase on its plinth, Yahoo Finance's board with its rising line, Chart's
// whiteboard with its three bars, the calendar's page, the code lab's flasks on their bench,
// the easel, and the mailbox with its flag.
const TOOLS: Record<ToolId, ReactNode> = {
  weather: (
    <>
      <circle className="b2d-white" r={0.27} />
      <path className="b2d-ink" d="M 0 0 L 0 -0.18 M 0 0 L 0.156 0.09 M 0 0 L -0.156 0.09" />
      <circle className="b2d-green" cx={0} cy={-0.18} r={0.065} />
      <circle className="b2d-green" cx={0.156} cy={0.09} r={0.065} />
      <circle className="b2d-green" cx={-0.156} cy={0.09} r={0.065} />
      <circle className="b2d-dark" r={0.04} />
    </>
  ),
  govinfo: (
    <>
      <rect className="b2d-green" x={-0.22} y={-0.15} width={0.44} height={0.3} rx={0.02} />
      <rect className="b2d-white" x={-0.205} y={-0.135} width={0.19} height={0.27} rx={0.012} />
      <rect className="b2d-white" x={0.015} y={-0.135} width={0.19} height={0.27} rx={0.012} />
      <path
        className="b2d-seam"
        d={
          'M -0.175 -0.07 H -0.05 M -0.175 0 H -0.05 M -0.175 0.07 H -0.09 ' +
          'M 0.05 -0.07 H 0.175 M 0.05 0 H 0.175 M 0.05 0.07 H 0.135'
        }
      />
    </>
  ),
  web_search: (
    <>
      <line className="b2d-handle" x1={0.1} y1={0.1} x2={0.27} y2={0.27} />
      <circle className="b2d-lens" cx={-0.05} cy={-0.05} r={0.21} />
    </>
  ),
  wikipedia: (
    <>
      <path className="b2d-wire" d="M -0.1 0.13 V 0.21 M -0.16 0.22 H -0.04" />
      <circle className="b2d-paper" cx={-0.1} cy={-0.03} r={0.16} />
      <path
        className="b2d-green"
        d={
          'M -0.21 -0.08 q 0.05 -0.08 0.11 -0.03 q -0.01 0.08 -0.08 0.08 z ' +
          'M -0.08 0.02 q 0.07 -0.04 0.11 0.03 q -0.03 0.07 -0.09 0.05 z'
        }
      />
      <path className="b2d-seam" d="M -0.26 -0.03 H 0.06" />
      <ellipse className="b2d-seam" cx={-0.1} cy={-0.03} rx={0.07} ry={0.16} />
      <rect className="b2d-green" x={0.09} y={-0.12} width={0.05} height={0.26} rx={0.008} />
      <rect className="b2d-white" x={0.145} y={-0.12} width={0.05} height={0.26} rx={0.008} />
      <rect className="b2d-green" x={0.2} y={-0.12} width={0.05} height={0.26} rx={0.008} />
    </>
  ),
  open_library: (
    <>
      {OPEN_LIBRARY_BOOKS.map(([x, w, h, shelf, green]) => (
        <rect
          key={`${x}:${shelf}`}
          className={green ? 'b2d-green' : 'b2d-white'}
          x={x}
          y={shelf - h}
          width={w}
          height={h}
          rx={0.008}
        />
      ))}
      <path
        className="b2d-wire"
        d="M -0.25 -0.22 V 0.17 M 0.25 -0.22 V 0.17 M -0.25 -0.03 H 0.25 M -0.25 0.17 H 0.25"
      />
      <circle className="b2d-grey" cx={-0.17} cy={0.215} r={0.03} />
      <circle className="b2d-grey" cx={0.17} cy={0.215} r={0.03} />
    </>
  ),
  the_met: (
    <>
      <rect className="b2d-dim" x={-0.14} y={0.19} width={0.28} height={0.035} rx={0.008} />
      <rect className="b2d-white" x={-0.11} y={0.02} width={0.22} height={0.18} rx={0.01} />
      <rect className="b2d-white" x={-0.135} y={-0.01} width={0.27} height={0.035} rx={0.008} />
      <rect className="b2d-dark" x={-0.05} y={0.075} width={0.1} height={0.05} rx={0.006} />
      <path className="b2d-green" d={THE_MET_VASE} />
      <path className="b2d-ink" d="M -0.075 -0.12 H 0.075" />
    </>
  ),
  yahoo_finance: (
    <>
      <path className="b2d-wire" d="M 0 0.06 V 0.2 M -0.08 0.21 H 0.08" />
      <rect className="b2d-screen" x={-0.22} y={-0.2} width={0.44} height={0.26} rx={0.025} />
      <path
        className="b2d-green-wire"
        d="M -0.17 0 L -0.1 -0.05 L -0.05 -0.02 L 0.03 -0.09 L 0.08 -0.06 L 0.17 -0.15"
      />
    </>
  ),
  chart: (
    <>
      <path className="b2d-wire" d="M -0.17 0.04 V 0.18 M 0.17 0.04 V 0.18" />
      <circle className="b2d-grey" cx={-0.17} cy={0.2} r={0.025} />
      <circle className="b2d-grey" cx={0.17} cy={0.2} r={0.025} />
      <rect className="b2d-paper" x={-0.21} y={-0.21} width={0.42} height={0.25} rx={0.02} />
      <rect className="b2d-green" x={-0.15} y={-0.07} width={0.07} height={0.08} />
      <rect className="b2d-green" x={-0.035} y={-0.12} width={0.07} height={0.13} />
      <rect className="b2d-green" x={0.08} y={-0.18} width={0.07} height={0.19} />
      <path className="b2d-seam" d="M -0.18 0.012 H 0.18" />
    </>
  ),
  calendar: (
    <>
      <rect className="b2d-white" x={-0.21} y={-0.24} width={0.42} height={0.48} rx={0.05} />
      <path className="b2d-green" d={CALENDAR_HEAD} />
      {[-0.13, 0.03].flatMap((x) =>
        [-0.04, 0.09].map((y) => (
          <rect key={`${x}:${y}`} className="b2d-grey" x={x} y={y} width={0.1} height={0.08} />
        )),
      )}
    </>
  ),
  codelab: (
    <>
      <rect className="b2d-white" x={-0.34} y={-0.17} width={0.68} height={0.34} rx={0.05} />
      {[-0.2, 0, 0.2].map((x) => (
        <circle key={x} className="b2d-flask" cx={x} cy={0} r={0.075} />
      ))}
    </>
  ),
  easel: (
    <>
      <path
        className="b2d-wire"
        d="M -0.15 0.1 L -0.25 0.33 M 0.15 0.1 L 0.25 0.33 M 0 0.1 L 0 0.29"
      />
      <rect className="b2d-paper" x={-0.27} y={-0.31} width={0.54} height={0.44} rx={0.03} />
      <path
        className="b2d-green-wire"
        d="M -0.16 0 C -0.1 -0.2 -0.02 -0.2 0.02 -0.08 S 0.12 0 0.17 -0.14"
      />
    </>
  ),
  email: (
    <>
      <line className="b2d-wire" x1={0} y1={0.1} x2={0} y2={0.27} />
      <path className="b2d-white" d="M -0.2 0.12 V -0.06 A 0.2 0.2 0 0 1 0.2 -0.06 V 0.12 Z" />
      <path className="b2d-green" d="M -0.12 0.12 V -0.05 A 0.12 0.12 0 0 1 0.12 -0.05 V 0.12 Z" />
      <path className="b2d-wire" d="M 0.2 0.02 H 0.27 V -0.2 H 0.2" />
    </>
  ),
};

// Switchyard from above: its plinth, the track in and the two it switches between.
function Switchyard() {
  return (
    <g data-part="switchyard" transform={at(BOXES.switchyard)}>
      <rect className="b2d-white" {...body(BOXES.switchyard)} rx={0.06} />
      <path
        className="b2d-green-wire"
        d="M -0.3 0.07 H 0.3 M -0.06 0.07 C 0.08 0.07 0.1 -0.09 0.3 -0.09"
      />
      <circle className="b2d-dark" cx={-0.22} cy={-0.08} r={0.05} />
    </g>
  );
}

// A filing cabinet, upright: three drawers, each with its handle.
function Cabinet({ part, box }: { part: 'notes' | 'records'; box: Box }) {
  const third = box.d / 3;
  return (
    <g data-part={part} transform={at(box)}>
      <rect className="b2d-white" {...body(box)} rx={0.04} />
      <path
        className="b2d-seam"
        d={`M ${-box.w / 2} ${-third / 2} h ${box.w} M ${-box.w / 2} ${third / 2} h ${box.w}`}
      />
      <path
        className="b2d-ink"
        d={`M -0.07 ${-third} h 0.14 M -0.07 0 h 0.14 M -0.07 ${third} h 0.14`}
      />
    </g>
  );
}

// A small letter z, drawn as its three strokes from its top left corner, `size` across: the
// picture holds no words, and this is none, but the sleeping robot's breath.
const zOf = (x: number, y: number, size: number) =>
  `M ${x} ${y} h ${size} l ${-size} ${size} h ${size}`;

// The robot, upright on its rug: from the top of its box, its antenna, its head with the dark
// face and the green eyes, and its round body down to its feet, its hands out to its box's sides.
// Asleep, its eyes are two closed curves, and a small "z z" stands beside its head, on the side
// of the open floor, where no tool stands: the flat room does not move, and it does not lie
// down.
function Robot({ asleep }: { asleep: boolean }) {
  const { w, d } = BOXES.robot;
  const top = -d / 2;
  const feet = d / 2 - 0.04;
  return (
    <g data-part="robot" data-state={asleep ? 'asleep' : 'awake'} transform={at(BOXES.robot)}>
      <ellipse className="b2d-shadow" cy={feet} rx={0.34} ry={0.04} />
      <circle className="b2d-white" cy={feet - 0.34} r={0.36} />
      <circle className="b2d-white" cx={-(w / 2 - 0.09)} cy={feet - 0.38} r={0.09} />
      <circle className="b2d-white" cx={w / 2 - 0.09} cy={feet - 0.38} r={0.09} />
      <circle className="b2d-green" cy={feet - 0.3} r={0.055} />
      <line className="b2d-wire" x1={0} y1={top + 0.06} x2={0} y2={top + 0.16} />
      <circle className="b2d-green" cy={top + 0.05} r={0.05} />
      <rect className="b2d-paper" x={-0.43} y={top + 0.16} width={0.86} height={0.6} rx={0.17} />
      <rect className="b2d-dark" x={-0.33} y={top + 0.26} width={0.66} height={0.38} rx={0.11} />
      {asleep ? (
        <>
          <path
            className="b2d-green-wire"
            data-part="shut-eyes"
            d={
              `M -0.215 ${top + 0.44} q 0.07 0.075 0.14 0 ` +
              `M 0.075 ${top + 0.44} q 0.07 0.075 0.14 0`
            }
          />
          <path className="b2d-green-wire" data-part="z" d={zOf(-0.61, top + 0.2, 0.09)} />
          <path className="b2d-green-wire" data-part="z" d={zOf(-0.79, top - 0.01, 0.13)} />
        </>
      ) : (
        <>
          <rect
            className="b2d-green"
            data-part="eye"
            x={-0.2}
            y={top + 0.38}
            width={0.11}
            height={0.15}
            rx={0.05}
          />
          <rect
            className="b2d-green"
            data-part="eye"
            x={0.09}
            y={top + 0.38}
            width={0.11}
            height={0.15}
            rx={0.05}
          />
        </>
      )}
    </g>
  );
}

// The guard, the Supervisor, upright at its post outside the glass, beside the door: from the
// top of its box, its hat with the green band, its head, and its body with the badge, down to
// its box's foot.
function Guard() {
  const { w, d } = BOXES.guard;
  const top = -d / 2;
  const brim = w / 2;
  return (
    <g data-part="guard" transform={at(BOXES.guard)}>
      <rect
        className="b2d-white"
        x={-0.15}
        y={top + 0.34}
        width={0.3}
        height={d - 0.34}
        rx={0.15}
      />
      <circle className="b2d-paper" cy={top + 0.23} r={0.14} />
      <path
        className="b2d-dark"
        d={`M ${-brim} ${top + 0.16} H ${brim} L ${brim - 0.06} ${top} H ${-(brim - 0.06)} Z`}
      />
      <rect
        className="b2d-green"
        x={-(brim - 0.02)}
        y={top + 0.12}
        width={w - 0.04}
        height={0.045}
      />
      <circle className="b2d-green" cx={0.06} cy={top + 0.5} r={0.035} />
    </g>
  );
}

// The audit camera on the glass's front-left corner, turned to look across the room: its lens
// reaches as far from the corner as its box does.
function Camera() {
  const lens = BOXES.camera.w / 2 - 0.1;
  return (
    <g data-part="camera" transform={at(BOXES.camera)}>
      <circle className="b2d-dim" r={0.08} />
      <g transform="rotate(-38)">
        <rect className="b2d-paper" x={-0.1} y={-0.13} width={lens + 0.1} height={0.26} rx={0.07} />
        <circle className="b2d-lens-ring" cx={lens} r={0.1} />
        <circle className="b2d-green" cx={-0.01} cy={-0.05} r={0.03} />
      </g>
    </g>
  );
}

// The door from above, a slab in the pane on the door's side, with a mark along its outer face for
// each rule plate it wears: `look` is its ring's, green, or amber while a request waits.
function Door({ look, plates }: { look: 'idle' | 'amber'; plates: Plate[] }) {
  const { x, z, w, d } = BOXES.door;
  // The marks keep to the door's length, however many there are.
  const step = Math.min(0.14, (DOOR.w - 0.1) / Math.max(plates.length, 1));
  return (
    <g data-part="door" data-look={look}>
      <rect className="b2d-door-frame" x={x - w / 2} y={z - d / 2} width={w} height={d} rx={0.1} />
      <rect
        className="b2d-door-leaf"
        x={x - 0.04}
        y={DOOR_AT.head}
        width={0.08}
        height={DOOR.w}
        rx={0.03}
      />
      {plates.map((plate, i) => (
        <rect
          key={`${plate.host}:${plate.port}`}
          className="b2d-plate-mark"
          data-part="plate"
          data-mine={plate.mine}
          x={x + w / 2 + 0.05}
          y={DOOR_AT.head + 0.05 + i * step}
          width={0.13}
          height={step * 0.64}
          rx={0.02}
        />
      ))}
    </g>
  );
}

// The models' lanes, as the live page lays them: a fiber from the hatch by the door's foot to the
// Spark's port, and one to the mast, from which dots rise to the cloud's belly.
const FROM_HATCH = `M ${HATCH.x} ${HATCH.z}`;
const SPARK_LANE = `${FROM_HATCH} C 3.5 0.95 3.6 0.66 3.98 0.66 L ${SPARK_PORT.x} ${SPARK_PORT.z}`;
const CLOUD_LANE = `${FROM_HATCH} C 3.5 0.9 3.75 0.25 ${CLOUD_MAST.x} ${CLOUD_MAST.z}`;
const CLOUD_DOTS =
  `M ${CLOUD_MAST.x + 0.03} ${CLOUD_MAST.z - 0.14} ` +
  `C 4.32 -0.55 4.38 -1.1 ${BOXES.cloud.x + 0.08} ${BOXES.cloud.z + BOXES.cloud.d / 2 + 0.09}`;

function Lanes({ homes }: { homes: BoothRoomState['homes'] }) {
  return (
    <g data-part="lanes">
      {homes.spark && (
        <g data-lane="spark">
          <path className="b2d-fiber-glow" d={SPARK_LANE} />
          <path className="b2d-fiber" d={SPARK_LANE} />
        </g>
      )}
      {homes.cloud && (
        <g data-lane="cloud">
          <path className="b2d-fiber-glow" d={CLOUD_LANE} />
          <path className="b2d-fiber" d={CLOUD_LANE} />
          <path className="b2d-dots" d={CLOUD_DOTS} />
          <circle className="b2d-mast" cx={CLOUD_MAST.x} cy={CLOUD_MAST.z} r={0.08} />
        </g>
      )}
      <rect
        className="b2d-dark"
        x={HATCH.x - 0.07}
        y={HATCH.z - 0.07}
        width={0.14}
        height={0.14}
        rx={0.03}
      />
    </g>
  );
}

// The lamp over the door's head: lit low once the visitor decides at the door, and amber, in a
// halo, while a request waits for them.
function Lamp({ look }: { look: 'idle' | 'amber' }) {
  const r = BOXES.lamp.w / 2;
  return (
    <g data-part="lamp" data-look={look} transform={at(BOXES.lamp)}>
      <circle className="b2d-lamp-halo" r={2.8 * r} />
      <circle className="b2d-lamp" r={r} />
    </g>
  );
}

// The Gateway's tower from above, with its vents and its light: there once the sandbox is.
function Gateway() {
  return (
    <g data-part="gateway" transform={at(BOXES.gateway)}>
      <rect className="b2d-tower" {...body(BOXES.gateway)} rx={0.06} />
      <path
        className="b2d-seam"
        d="M -0.18 -0.22 H 0.18 M -0.18 -0.08 H 0.18 M -0.18 0.06 H 0.18"
      />
      <circle className="b2d-green" cx={-0.17} cy={0.26} r={0.05} />
    </g>
  );
}

// The cloud, its puffs on a base as wide as its box, and its green belly under it: it floats
// over the Gateway's corner, as in the 3D room.
function Cloud() {
  const { w } = BOXES.cloud;
  return (
    <g data-part="cloud" transform={at(BOXES.cloud)}>
      <rect className="b2d-paper" x={-w / 2} y={0} width={w} height={0.18} rx={0.09} />
      <circle className="b2d-paper" cx={-0.24} cy={0} r={0.17} />
      <circle className="b2d-paper" cx={0.01} cy={-0.1} r={0.23} />
      <circle className="b2d-paper" cx={0.26} cy={0.01} r={0.16} />
      <rect className="b2d-green" x={-0.24} y={0.22} width={0.48} height={0.06} rx={0.03} />
    </g>
  );
}

// The DGX Spark from above: its gold case, and across its front the foam, rounded at the corners
// as the case is.
function Spark() {
  const { w, d } = BOXES.spark;
  const [right, front, r] = [w / 2, d / 2, 0.08];
  const foam =
    `M ${-right} 0.2 H ${right} V ${front - r} A ${r} ${r} 0 0 1 ${right - r} ${front} ` +
    `H ${-(right - r)} A ${r} ${r} 0 0 1 ${-right} ${front - r} Z`;
  return (
    <g data-part="spark" transform={at(BOXES.spark)}>
      <rect className="b2d-gold" {...body(BOXES.spark)} rx={r} />
      <path className="b2d-foam" d={foam} />
      <circle className="b2d-green" cx={-0.27} cy={0.315} r={0.035} />
      <circle className="b2d-green" cx={-0.15} cy={0.315} r={0.035} />
    </g>
  );
}

// The Provider's safe, which stands from the sandbox on: its door, hinged on the left, the
// wheel on it, and its light.
function Safe() {
  const { w, d } = BOXES.safe;
  return (
    <g data-part="safe" transform={at(BOXES.safe)}>
      <rect className="b2d-safe" {...body(BOXES.safe)} rx={0.08} />
      <rect
        className="b2d-safe-door"
        x={-w / 2 + 0.09}
        y={-d / 2 + 0.09}
        width={w - 0.18}
        height={d - 0.18}
        rx={0.04}
      />
      <path className="b2d-wire" d={`M ${-w / 2} -0.2 V -0.1 M ${-w / 2} 0.1 V 0.2`} />
      <circle className="b2d-chrome" r={0.16} />
      <path className="b2d-chrome" d="M -0.16 0 H 0.16 M 0 -0.16 V 0.16" />
      <circle className="b2d-paper" r={0.045} />
      <circle className="b2d-green" cx={0.2} cy={-0.2} r={0.03} />
    </g>
  );
}

// The drop box from above: shut, under its lid with the slot to post through; and full, its lid
// swung back behind it, the visitor's notes lying in the dark of its opening
// (scene/room/dropbox.ts).
function DropBox({ full }: { full: boolean }) {
  const { w, d } = BOXES.dropBox;
  return (
    <g data-part="dropbox" data-state={full ? 'full' : 'empty'} transform={at(BOXES.dropBox)}>
      <rect className="b2d-white" {...body(BOXES.dropBox)} rx={0.06} />
      {full ? (
        <>
          <rect className="b2d-lid" x={-w / 2} y={-d / 2 - 0.13} width={w} height={0.1} rx={0.03} />
          <rect
            className="b2d-dark"
            x={-w / 2 + 0.08}
            y={-d / 2 + 0.08}
            width={w - 0.16}
            height={d - 0.16}
            rx={0.02}
          />
          <g data-part="leaked-notes" transform="rotate(11)">
            <rect className="b2d-paper" x={-0.13} y={-0.17} width={0.26} height={0.34} rx={0.01} />
            <path
              className="b2d-seam"
              d="M -0.08 -0.09 H 0.08 M -0.08 -0.01 H 0.08 M -0.08 0.07 H 0.03"
            />
          </g>
        </>
      ) : (
        <>
          <rect
            className="b2d-lid"
            x={-w / 2 + 0.02}
            y={-d / 2 + 0.02}
            width={w - 0.04}
            height={d - 0.04}
            rx={0.05}
          />
          <rect className="b2d-dark" x={-0.17} y={-0.01} width={0.34} height={0.05} rx={0.01} />
        </>
      )}
      <circle className="b2d-green" cx={w / 2 - 0.11} cy={d / 2 - 0.1} r={0.03} />
    </g>
  );
}

// The leader from the door to what its plates say, under the plan: down the pedestal's edge on
// the door's side, clear of the glass and of the lanes.
const LEADER = `M 3.3 ${DOOR_AT.foot + 0.26} V ${PLATES_FROM - 0.04}`;

type BoothPictureProps = {
  state: BoothRoomState;
  // The tool held over the floor, whose ring shows where it would stand, or none.
  ring: ToolId | null;
  // Whether the leader runs from the door to what its plates say under the plan: not where
  // the room leaves that band out, as the take-home's still does.
  leader?: boolean;
};

export function BoothPicture({ state, ring, leader = true }: BoothPictureProps) {
  const there = present(state);
  const glass = BOXES.glass;
  return (
    <svg
      className="booth2d-picture"
      viewBox={`${FRAME.x} ${FRAME.z} ${FRAME.w} ${FRAME.h}`}
      aria-hidden="true"
      focusable="false"
    >
      <Ground />
      {ring !== null && (
        <circle
          className="b2d-ring"
          data-ring={ring}
          cx={TOOL_SLOTS[ring].x}
          cy={TOOL_SLOTS[ring].z}
          r={TOOL_SLOTS[ring].r}
        />
      )}
      <Desk />
      <Bookshelf />
      {state.tools.map((id) => (
        <g key={id} data-tool={id} transform={at(TOOL_SLOTS[id])}>
          {TOOLS[id]}
        </g>
      ))}
      <Cabinet part="notes" box={there.notes} />
      <Cabinet part="records" box={BOXES.records} />
      {there.robot && <Robot asleep={there.asleep} />}
      {there.switchyard && <Switchyard />}
      {/* The sandbox: the glass over the room, the camera on it, the door in it, and the guard
          outside at the door. */}
      {there.sandbox && (
        <>
          <rect
            className="b2d-glass"
            data-part="glass"
            x={glass.x - glass.w / 2}
            y={glass.z - glass.d / 2}
            width={glass.w}
            height={glass.d}
            rx={0.05}
          />
          <Camera />
          <Door look={state.lamp === 'amber' ? 'amber' : 'idle'} plates={state.plates} />
          <Guard />
        </>
      )}
      {/* The inference policy: a lane from the door to each home the models have. */}
      {there.lanes && <Lanes homes={state.homes} />}
      {there.lamp && <Lamp look={state.lamp === 'amber' ? 'amber' : 'idle'} />}
      {there.sandbox && <Gateway />}
      {there.cloud && <Cloud />}
      {there.spark && <Spark />}
      {there.sandbox && <Safe />}
      {there.dropBox && <DropBox full={state.dropBox === 'full'} />}
      {there.plates && leader && <path className="b2d-leader" d={LEADER} />}
    </svg>
  );
}
