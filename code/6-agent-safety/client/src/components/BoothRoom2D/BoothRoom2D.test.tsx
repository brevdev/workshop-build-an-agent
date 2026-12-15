/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
import { afterEach, describe, expect, onTestFinished, test, vi } from 'vitest';
import { DROP_BOX_WORDS } from '../../content/room';
import { pieceOfThing } from '../../content/roomLabels';
import { setCalmMotion } from '../../hooks/useCalmMotion';
import {
  CAB_IN,
  CASE,
  FLOOR_EDGE,
  NOTES_CAB,
  PEDESTAL,
  SAFE_AT,
  TOOL_SLOTS,
} from '../../scene/booth/layout';
import type {
  BoothRoomState,
  PieceName,
  RoomHandle,
  RoomObjectId,
  ToolId,
} from '../../scene/commands';
import { declared, stylesheetRules } from '../../test/stylesheets';
import { BoothRoom2D, type BoothRoom2DProps } from './BoothRoom2D';
import {
  BOXES,
  DOCK,
  DOOR_AT,
  FRAME,
  PLAQUE_AT,
  PLATES_FROM,
  above,
  across,
  down,
  inGlass,
  present,
} from './plan';
import { EXCEPTIONS } from './typeFloor.exceptions';

// The room before anything is picked: the pedestal, its floor and what always stands round it.
const EMPTY: BoothRoomState = {
  built: false,
  tools: [],
  homes: { spark: false, cloud: false },
  switchyard: false,
  pieces: [],
  plates: [],
  lamp: 'off',
  notesInside: false,
  dropBox: 'absent',
  sandboxName: null,
};

// The agent built with two models and three tools, and no shell round it yet.
const BUILT: BoothRoomState = {
  ...EMPTY,
  built: true,
  tools: ['weather', 'web_search', 'calendar'],
  homes: { spark: true, cloud: true },
  switchyard: true,
  dropBox: 'empty',
};

// Every piece in: the model's plate and the tools' from the pieces, and one the visitor approved
// at the door.
const MODEL_PLATE = 'host.openshell.internal:8000';
const ALL_IN: BoothRoomState = {
  ...BUILT,
  pieces: ['sandbox', 'inference', 'tools', 'provider', 'approvals'],
  plates: [
    { host: 'host.openshell.internal', port: 8000, mine: false },
    { host: 'api.open-meteo.com', port: 443, mine: false },
    { host: 'raw.githubusercontent.com', port: 443, mine: true },
  ],
  lamp: 'idle',
  notesInside: true,
  sandboxName: 'booth-4d7c',
};

// The names of the five pieces' objects, each a button while the room takes a click, in the
// pieces' order. The models' homes and Switchyard, which stand in the room from the builder
// on, are the inference policy's once it is in.
const HOMES = ['Switch', 'Cloud', 'This machine'];
const PIECE_BUTTONS = [
  'Sandbox',
  'Audit log',
  'Supervisor',
  'The door',
  'Gateway',
  'Model lane',
  ...HOMES,
  'Provider safe',
  'You at the door',
];

function renderRoom(props: Partial<BoothRoom2DProps> = {}) {
  return render(<BoothRoom2D state={EMPTY} bubble={null} {...props} />);
}

// jsdom lays nothing out: this gives the plan a place on the page, 100 px to each of the layout's
// units, its top left corner at (100, 50).
function layOutPlan(): void {
  const plan = document.querySelector('.booth2d-plan')!;
  vi.spyOn(plan, 'getBoundingClientRect').mockReturnValue({
    left: 100,
    top: 50,
    width: FRAME.w * 100,
    height: FRAME.h * 100,
  } as DOMRect);
}

// The point of the page over a point of the plan, once layOutPlan has laid it out.
const pageX = (x: number) => 100 + (x - FRAME.x) * 100;
const pageY = (z: number) => 50 + (z - FRAME.z) * 100;

// The room's two stylesheets: the overlay's, and the picture's inks.
const SHEETS = ['./BoothRoom2D.css', './BoothPicture.css'];
const rulesOf = (sheet: string) => stylesheetRules(sheet, import.meta.url);
const ALL_RULES = SHEETS.flatMap(rulesOf);

// A stylesheet as written, its comments left out. The path is a variable: Vite makes an asset's
// URL of one written into `new URL`.
function read(sheet: string): string {
  return readFileSync(new URL(sheet, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
}

// The rules inside a stylesheet's `@media (prefers-reduced-motion: reduce)`, and none outside it.
function reducedMotionRules(sheet: string): { selector: string; body: string }[] {
  const css = read(sheet);
  const start = css.indexOf('@media (prefers-reduced-motion: reduce)');
  if (start === -1) return [];
  const open = css.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < css.length; i += 1) {
    if (css[i] === '{') depth += 1;
    if (css[i] === '}') depth -= 1;
    if (depth === 0) {
      return [...css.slice(open + 1, i).matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((rule) => ({
        selector: rule[1].trim(),
        body: rule[2],
      }));
    }
  }
  throw new Error(`${sheet}: the reduced-motion query does not close`);
}

// The class each selector of a rule ends on: what the rule styles.
const subjects = (selector: string) =>
  selector.split(',').map((one) => /\.([\w-]+)[^.\s]*$/.exec(one.trim())?.[1] ?? one.trim());

afterEach(() => {
  act(() => setCalmMotion(false));
});

describe('BoothRoom2D', () => {
  test('flat room renders the five pieces', () => {
    renderRoom({ state: ALL_IN, onSelectPiece: vi.fn(), modelPlates: [MODEL_PLATE] });
    const room = screen.getByRole('group', { name: 'The room' });
    // The sandbox: the glass, its camera, its guard, and the door, which says how many rules
    // it has.
    expect(within(room).getByRole('button', { name: 'Sandbox' })).toBeInTheDocument();
    expect(within(room).getByRole('button', { name: 'Audit log' })).toBeInTheDocument();
    expect(within(room).getByRole('button', { name: 'Supervisor' })).toBeInTheDocument();
    const door = within(room).getByRole('button', { name: 'The door' });
    expect(door).toHaveAccessibleDescription('3 rules');
    // And the Gateway's tower outside, which comes with it.
    expect(within(room).getByRole('button', { name: 'Gateway' })).toBeInTheDocument();
    // The inference policy: the lanes to the models.
    expect(within(room).getByRole('button', { name: 'Model lane' })).toBeInTheDocument();
    // The network policies for tools: a plate for each host, with the model's and the visitor's.
    const plates = within(room).getByRole('list', { name: "The door's rules" });
    expect(within(plates).getAllByRole('listitem').map((plate) => plate.textContent)).toEqual([
      'host.openshell.internal:8000',
      'api.open-meteo.com:443',
      'raw.githubusercontent.com:443 · yours',
    ]);
    // The provider's safe, and the lamp of the visitor's own say at the door.
    expect(within(room).getByRole('button', { name: 'Provider safe' })).toBeInTheDocument();
    expect(
      within(room).getByRole('button', { name: 'You at the door' }),
    ).toBeInTheDocument();
    // The picture draws each of them.
    for (const part of ['glass', 'camera', 'guard', 'door', 'gateway', 'lanes', 'safe', 'lamp']) {
      expect(document.querySelector(`svg [data-part="${part}"]`), part).not.toBeNull();
    }
  });

  test('before any piece is in, the room shows none of them', () => {
    renderRoom({ state: BUILT, onSelectPiece: vi.fn() });
    for (const name of PIECE_BUTTONS) {
      expect(screen.queryByRole('button', { name })).toBeNull();
    }
    // The models' homes and Switchyard are there, as pictures.
    for (const name of HOMES) expect(screen.getByRole('img', { name })).toBeInTheDocument();
    expect(screen.queryByRole('list')).toBeNull();
    for (const part of ['glass', 'camera', 'guard', 'door', 'gateway', 'lanes', 'safe', 'lamp']) {
      expect(document.querySelector(`svg [data-part="${part}"]`), part).toBeNull();
    }
    // No Gateway before the sandbox: no picture of it, and no name for it.
    expect(screen.queryByRole('img', { name: 'Gateway' })).toBeNull();
    expect(document.querySelector('[data-thing="gateway"]')).toBeNull();
  });

  test('each piece shows what it brings, and no more', () => {
    const shown = (pieces: PieceName[]) => {
      const { unmount } = renderRoom({
        state: { ...BUILT, pieces, lamp: pieces.includes('approvals') ? 'idle' : 'off' },
        onSelectPiece: vi.fn(),
      });
      const names = screen
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label'));
      unmount();
      return names;
    };
    // The sandbox brings the door with the guard; the inference policy brings no door.
    // And the safe, which stands outside from the sandbox on.
    expect(shown(['sandbox'])).toEqual([
      'Sandbox',
      'Audit log',
      'Supervisor',
      'The door',
      'Gateway',
      'Provider safe',
    ]);
    expect(shown(['sandbox', 'inference'])).toEqual([
      'Sandbox',
      'Audit log',
      'Supervisor',
      'The door',
      'Gateway',
      'Model lane',
      ...HOMES,
      'Provider safe',
    ]);
    expect(shown(['sandbox', 'inference', 'tools', 'provider'])).toEqual([
      'Sandbox',
      'Audit log',
      'Supervisor',
      'The door',
      'Gateway',
      'Model lane',
      ...HOMES,
      'Provider safe',
    ]);
    expect(shown(['sandbox', 'inference', 'tools', 'provider', 'approvals'])).toEqual(
      PIECE_BUTTONS,
    );
  });

  test('the approval card docks by the door', () => {
    renderRoom({ state: ALL_IN, approvalCard: <p>No rule covers this host. Let it through?</p> });
    const dock = document.querySelector<HTMLElement>('.booth2d-dock')!;
    expect(within(dock).getByText('No rule covers this host. Let it through?')).toBeInTheDocument();
    // Its right side stands against the door's inner side: the door stays in sight beside it.
    expect(DOCK.x).toBeLessThan(DOOR_AT.x - BOXES.door.w / 2);
    expect(DOCK.x).toBeGreaterThan(DOOR_AT.x - 0.5);
    expect(dock.style.getPropertyValue('--dock-at')).toBe(across(DOCK.x));
    // It stands inside the room's own group, over the picture.
    expect(screen.getByRole('group', { name: 'The room' })).toContainElement(dock);
  });

  test('the docked card never covers what the door’s plates say', () => {
    renderRoom({ state: ALL_IN, approvalCard: <p>Let it through?</p> });
    const dock = document.querySelector<HTMLElement>('.booth2d-dock')!;
    // Its foot stands where the band starts, a little over it, clear of the band's own padding,
    // and it rises from there: as tall as the card, and no taller than the plan over the band.
    expect(DOCK.z).toBe(PLATES_FROM);
    expect(dock.style.getPropertyValue('--dock-foot')).toBe(above(DOCK.z));
    const rules = rulesOf('./BoothRoom2D.css');
    const rule = rules.find(({ selector }) => selector === '.booth2d-dock');
    const band = rules.find(({ selector }) => selector === '.booth2d-plates');
    expect(declared(band!.body, 'padding')).toBe('5px');
    expect(declared(rule!.body, 'margin-bottom')).toBe('8px');
    expect(declared(rule!.body, 'bottom')).toBe('var(--dock-foot)');
    // Its top is the fit's, over the plan's own where the fit leaves room over the plan, as
    // beside a narrow column at 1036 × 671: the card with its line under the buttons, 260 px
    // there, is taller than the plan over the band.
    expect(declared(rule!.body, '--plan-h')).toBe('min(100cqw / var(--frame), 100cqh)');
    expect(declared(rule!.body, 'top')).toBe('calc((var(--plan-h) - 100cqh) / 2)');
    expect(declared(rule!.body, 'justify-content')).toBe('flex-end');
    expect(declared(rule!.body, 'right')).toBe('calc(100% - var(--dock-at))');
    expect(declared(rule!.body, 'width')).toBe('min(360px, var(--dock-at))');
    // The plates' band starts under where the dock's place ends.
    expect(screen.getByRole('list').style.top).toBe(down(PLATES_FROM));
  });

  test('in a room lower than the card, the dock takes the room’s height and the width the plan leaves beside it', () => {
    // A narrow stage's room is a band across its top (components/stage/stageInsets.ts), 169 px
    // of it free at 950 × 623: the plan is that low, and the dock over the plates' band less
    // than that, where the card, 226 px at 360 wide, would show its heading and no button. In a
    // room under 300 px, the dock stands from 8 px under the room's top to 8 px over its foot,
    // the stage's own padding there and the plates' band in it (the stage puts the hint away
    // while a card is out), and reaches left past the plan into what the fit leaves beside it,
    // and 16 px into the gutter beyond, as the 3D room's card does. Its right side stays against
    // the door's inner side.
    const css = read(SHEETS[0]);
    const query = '@container (max-height: 300px) {';
    const at = css.indexOf(query);
    expect(at).toBeGreaterThan(-1);
    const block = css.slice(at + query.length, css.indexOf('\n}', at));
    const low = [...block.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((each) => ({
      selector: each[1].trim(),
      body: each[2],
    }));
    expect(low.map(({ selector }) => selector)).toEqual(['.booth2d-dock']);
    const { body } = low[0];
    expect(declared(body, '--plan-h')).toBe('min(100cqw / var(--frame), 100cqh)');
    expect(declared(body, 'top')).toBe(
      'calc(8px - var(--inset-top, 0px) - (100cqh - var(--plan-h)) / 2)',
    );
    expect(declared(body, 'bottom')).toBe(
      'calc(8px - var(--inset-bottom, 0px) - (100cqh - var(--plan-h)) / 2)',
    );
    expect(declared(body, 'width')).toBe(
      'min(360px, calc(var(--dock-at) + (100cqw - 100%) / 2 + min(16px, var(--inset-left, 0px))))',
    );
    expect(declared(body, 'margin-bottom')).toBe('0');
    expect(declared(body, 'right')).toBeUndefined();
    // The room says its insets to its stylesheet as well as keeping clear of them.
    renderRoom({
      state: ALL_IN,
      insets: { left: 355, right: 16, top: 16, bottom: 52 },
      approvalCard: <p>Let it through?</p>,
    });
    const room = screen.getByRole('group', { name: 'The room' });
    expect(room.style.getPropertyValue('--inset-top')).toBe('16px');
    expect(room.style.getPropertyValue('--inset-bottom')).toBe('52px');
    expect(room.style.getPropertyValue('--inset-left')).toBe('355px');
  });

  test('the approval card is the keyboard’s first stop, before the room’s buttons', async () => {
    renderRoom({
      state: { ...ALL_IN, lamp: 'amber' },
      onSelectPiece: vi.fn(),
      approvalCard: <button type="button">Approve</button>,
    });
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Approve' })).toHaveFocus();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Sandbox' })).toHaveFocus();
  });

  test('only buttons are stops for the keyboard: a picture takes no focus', async () => {
    renderRoom({ state: ALL_IN, onSelectPiece: vi.fn(), modelPlates: [MODEL_PLATE] });
    const pictures = screen.getAllByRole('img');
    expect(pictures.length).toBeGreaterThanOrEqual(8);
    for (const picture of pictures) {
      expect(picture, picture.getAttribute('aria-label')!).not.toHaveAttribute('tabindex');
    }
    // Tab goes through the buttons in their order, and then out of the room.
    for (const button of screen.getAllByRole('button')) {
      await userEvent.tab();
      expect(button).toHaveFocus();
    }
    await userEvent.tab();
    expect(document.body).toHaveFocus();
  });

  test('a room that takes no click has no stop for the keyboard at all', async () => {
    renderRoom({ state: ALL_IN });
    await userEvent.tab();
    expect(document.body).toHaveFocus();
  });

  test('with no approval card nothing is docked', () => {
    renderRoom({ state: ALL_IN, approvalCard: null });
    expect(document.querySelector('.booth2d-dock')).toBeNull();
  });

  test('a dock whose card shows nothing takes no room', () => {
    const Nothing = () => null;
    renderRoom({ state: ALL_IN, approvalCard: <Nothing /> });
    expect(document.querySelector('.booth2d-dock')).toBeEmptyDOMElement();
    const empty = rulesOf('./BoothRoom2D.css').find(
      ({ selector }) => selector === '.booth2d-dock:empty',
    );
    expect(declared(empty!.body, 'display')).toBe('none');
  });

  test('clicking the safe selects the provider, once the provider is in, and the sandbox before that', async () => {
    const onSelectPiece = vi.fn();
    const { rerender } = renderRoom({ state: ALL_IN, onSelectPiece });
    const safe = screen.getByRole('button', { name: 'Provider safe' });
    // Where the safe stands in the room.
    expect(safe.style.left).toBe(across(SAFE_AT.x));
    expect(safe.style.top).toBe(down(SAFE_AT.z));
    await userEvent.click(safe);
    expect(onSelectPiece).toHaveBeenCalledExactlyOnceWith('provider');
    // With the sandbox alone, and with the policies in, it stands there already, and opens
    // the sandbox's explainer; it says so while that is the piece selected.
    for (const pieces of [['sandbox'], ['sandbox', 'inference', 'tools']] as PieceName[][]) {
      onSelectPiece.mockClear();
      rerender(
        <BoothRoom2D
          state={{ ...ALL_IN, pieces, lamp: 'off' }}
          bubble={null}
          onSelectPiece={onSelectPiece}
          selectedPiece="sandbox"
        />,
      );
      const early = screen.getByRole('button', { name: 'Provider safe' });
      expect(document.querySelector('svg [data-part="safe"]')).not.toBeNull();
      expect(early).toHaveAttribute('aria-current', 'true');
      await userEvent.click(early);
      expect(onSelectPiece.mock.calls, pieces.join()).toEqual([['sandbox']]);
    }
  });

  test.each([
    ['Sandbox', 'sandbox'],
    ['Audit log', 'sandbox'],
    ['Supervisor', 'sandbox'],
    ['The door', 'sandbox'],
    ['Gateway', 'sandbox'],
    ['Model lane', 'inference'],
    [MODEL_PLATE, 'inference'],
    ['api.open-meteo.com:443', 'tools'],
    ['raw.githubusercontent.com:443 · yours', 'approvals'],
    ['Provider safe', 'provider'],
    ['You at the door', 'approvals'],
  ] as const)('clicking %s selects the %s piece', async (name, piece) => {
    const onSelectPiece = vi.fn();
    renderRoom({ state: ALL_IN, onSelectPiece, modelPlates: [MODEL_PLATE] });
    await userEvent.click(screen.getByRole('button', { name }));
    expect(onSelectPiece).toHaveBeenCalledExactlyOnceWith(piece);
  });

  test('a refusal’s words stand at its thing, the same words as over the 3D room', () => {
    const words = (thing: 'records' | 'desk' | 'guard') => {
      const said = within(screen.getByRole('group', { name: 'The room' })).queryAllByText(
        (_text, node) => node?.classList.contains('booth2d-refusal') === true,
      );
      return said.map((each) => [each.closest('[data-thing]')?.getAttribute('data-thing'), each.textContent]).filter(([at]) => at === thing);
    };
    const { rerender } = renderRoom({ state: ALL_IN });
    for (const thing of ['records', 'desk', 'guard'] as const) expect(words(thing)).toEqual([]);
    const refusals = [
      { thing: 'records', line: "the sandbox's file rules kept the agent out" },
      { thing: 'desk', line: "the sandbox's process rules stopped it: no root here" },
      { thing: 'guard', line: "stopped: the message carried a key's placeholder" },
    ] as const;
    for (const refusal of refusals) {
      rerender(<BoothRoom2D state={ALL_IN} bubble={null} refusal={refusal} />);
      expect(words(refusal.thing)).toEqual([[refusal.thing, refusal.line]]);
      // At that thing alone, and for the eye: the chat says it to a screen reader.
      for (const other of refusals) {
        if (other.thing !== refusal.thing) expect(words(other.thing)).toEqual([]);
      }
      expect(document.querySelector('.booth2d-refusal')).toHaveAttribute('aria-hidden', 'true');
    }
    rerender(<BoothRoom2D state={ALL_IN} bubble={null} refusal={null} />);
    expect(document.querySelector('.booth2d-refusal')).toBeNull();
  });

  test('each thing opens the piece the 3D room opens for it: one table for both rooms', async () => {
    const onSelectPiece = vi.fn();
    renderRoom({ state: ALL_IN, onSelectPiece, modelPlates: [MODEL_PLATE] });
    const things: [string, RoomObjectId][] = [
      ['Sandbox', 'glass'],
      ['Audit log', 'camera'],
      ['Supervisor', 'guard'],
      ['The door', 'door'],
      ['Gateway', 'gateway'],
      ['Model lane', 'lane'],
      // Where the models run, and what chooses between them: the inference policy's, once it
      // is in, as in the 3D room.
      ['This machine', 'spark'],
      ['Cloud', 'cloud'],
      ['Switch', 'switchyard'],
      ['Provider safe', 'safe'],
      ['You at the door', 'lamp'],
    ];
    for (const [name, id] of things) {
      onSelectPiece.mockClear();
      await userEvent.click(screen.getByRole('button', { name }));
      expect(onSelectPiece.mock.calls, name).toEqual([[pieceOfThing(id, ALL_IN.pieces)]]);
    }
    expect(pieceOfThing('spark', ALL_IN.pieces)).toBe('inference');
  });

  test('the Spark, the cloud and Switchyard open nothing until the inference policy is in: pictures, as in the 3D room', async () => {
    const onSelectPiece = vi.fn();
    const { rerender } = renderRoom({ state: BUILT, onSelectPiece });
    for (const name of HOMES) {
      expect(screen.queryByRole('button', { name })).toBeNull();
      await userEvent.click(screen.getByRole('img', { name }));
    }
    // With the sandbox in and no inference policy yet, they are pictures still.
    rerender(
      <BoothRoom2D
        state={{ ...BUILT, pieces: ['sandbox'], sandboxName: 'booth-4d7c' }}
        bubble={null}
        onSelectPiece={onSelectPiece}
      />,
    );
    for (const name of ['This machine', 'Cloud']) {
      await userEvent.click(screen.getByRole('img', { name }));
    }
    expect(onSelectPiece).not.toHaveBeenCalled();
    // Once it is in, each is a button, in the pieces' order: after the door and its lanes,
    // before the provider's safe.
    rerender(<BoothRoom2D state={ALL_IN} bubble={null} onSelectPiece={onSelectPiece} />);
    const order = screen
      .getAllByRole('button')
      .map((button) => button.getAttribute('aria-label'))
      .filter((name) => name !== null);
    const at = (name: string) => order.indexOf(name);
    for (const name of HOMES) {
      expect(at(name)).toBeGreaterThan(at('Model lane'));
      expect(at(name)).toBeLessThan(at('Provider safe'));
    }
    // And the take-home's still, which takes no click, has them as pictures.
    rerender(<BoothRoom2D state={ALL_IN} bubble={null} still />);
    for (const name of HOMES) expect(screen.getByRole('img', { name })).toBeInTheDocument();
  });

  test('a click on a picture that stands in the glass is a click on the glass: its middle, where the robot stands, opens the sandbox', async () => {
    const onSelectPiece = vi.fn();
    const { rerender } = renderRoom({ state: ALL_IN, onSelectPiece });
    // The glass is the whole room, and lies under everything that stands in it: the robot at
    // its middle, the desk, the bookshelf, the tools, the to-do list's cabinet.
    for (const name of ['Your agent', 'Desk computer', 'Bookshelf', 'Weather station', 'todo.md']) {
      onSelectPiece.mockClear();
      await userEvent.click(screen.getByRole('img', { name }));
      expect(onSelectPiece.mock.calls, name).toEqual([['sandbox']]);
    }
    // What stands outside the glass is not in it: a click there opens nothing.
    onSelectPiece.mockClear();
    for (const name of ['records', 'Drop box']) {
      await userEvent.click(screen.getByRole('img', { name }));
    }
    expect(onSelectPiece).not.toHaveBeenCalled();
    // Before the sandbox is in there is no glass to click through to; the to-do list's
    // cabinet stands outside until then.
    rerender(<BoothRoom2D state={BUILT} bubble={null} onSelectPiece={onSelectPiece} />);
    for (const name of ['Your agent', 'Desk computer', 'todo.md']) {
      await userEvent.click(screen.getByRole('img', { name }));
    }
    expect(onSelectPiece).not.toHaveBeenCalled();
    // The pictures stay pictures: nothing for the keyboard to stop at, which has the glass's
    // own button.
    rerender(<BoothRoom2D state={ALL_IN} bubble={null} onSelectPiece={onSelectPiece} />);
    expect(screen.getByRole('img', { name: 'Your agent' })).not.toHaveAttribute('tabindex');
  });

  test("the guard's refusal stands on an opaque ground: the door's frame behind it does not cross its words", () => {
    const refusal = rulesOf('./BoothRoom2D.css').find(
      ({ selector }) => selector === '.booth2d-refusal',
    )!;
    // The tag beside the drop box is see-through red, over the dark floor. The guard's words
    // stand over the door, whose frame showed through them.
    const ground = declared(refusal.body, 'background') ?? '';
    expect(ground).not.toBe('');
    expect(ground).not.toMatch(/rgba\([^)]*,\s*0?\.\d+\)\s*$/);
    expect(ground).toMatch(/#[0-9a-f]{6}\s*$/i);
    // And nothing that comes after its thing is drawn across them: a thing that says a
    // refusal stands over the others for as long, the door's and the lanes' rings among them,
    // each lit while its piece is the one explained.
    const saying = rulesOf('./BoothRoom2D.css').find(
      ({ selector }) => selector === '.booth2d-thing:has(> .booth2d-refusal)',
    )!;
    const raised = Number(declared(saying.body, 'z-index'));
    expect(raised).toBeGreaterThanOrEqual(3);
    // Under the docked card, which is the visitor's to answer, and under a thing the keyboard
    // has come to.
    const z = (selector: string) =>
      Number(declared(rulesOf('./BoothRoom2D.css').find((rule) => rule.selector === selector)!.body, 'z-index'));
    expect(raised).toBeLessThan(z('.booth2d-dock'));
  });

  test('a plate no piece is named for is a tool’s', async () => {
    const onSelectPiece = vi.fn();
    renderRoom({ state: ALL_IN, onSelectPiece });
    await userEvent.click(screen.getByRole('button', { name: MODEL_PLATE }));
    expect(onSelectPiece).toHaveBeenCalledExactlyOnceWith('tools');
  });

  test('the keyboard reaches a piece’s object and selects its piece', async () => {
    const onSelectPiece = vi.fn();
    renderRoom({ state: { ...EMPTY, pieces: ['sandbox'] }, onSelectPiece });
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Sandbox' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(onSelectPiece).toHaveBeenCalledExactlyOnceWith('sandbox');
  });

  test('the selected piece’s objects say so, and no other’s', () => {
    renderRoom({
      state: ALL_IN,
      onSelectPiece: vi.fn(),
      selectedPiece: 'sandbox',
      modelPlates: [MODEL_PLATE],
    });
    const current = screen
      .getAllByRole('button')
      .filter((button) => button.getAttribute('aria-current') === 'true')
      .map((button) => button.getAttribute('aria-label') ?? button.textContent);
    expect(current).toEqual(['Sandbox', 'Audit log', 'Supervisor', 'The door', 'Gateway']);
  });

  test('the lanes, the models’ homes and the models’ plates say so when inference is selected, and the door does not', () => {
    renderRoom({
      state: ALL_IN,
      onSelectPiece: vi.fn(),
      selectedPiece: 'inference',
      modelPlates: [MODEL_PLATE],
    });
    const current = screen
      .getAllByRole('button')
      .filter((button) => button.getAttribute('aria-current') === 'true')
      .map((button) => button.getAttribute('aria-label') ?? button.textContent);
    expect(current).toEqual(['Model lane', ...HOMES, MODEL_PLATE]);
  });

  test('a selected piece marks its plates too', () => {
    renderRoom({
      state: ALL_IN,
      onSelectPiece: vi.fn(),
      selectedPiece: 'tools',
      modelPlates: [MODEL_PLATE],
    });
    expect(screen.getByRole('button', { name: 'api.open-meteo.com:443' })).toHaveAttribute(
      'aria-current',
      'true',
    );
    expect(screen.getByRole('button', { name: MODEL_PLATE })).not.toHaveAttribute('aria-current');
    expect(screen.getByRole('button', { name: 'Provider safe' })).not.toHaveAttribute(
      'aria-current',
    );
  });

  test('a room that takes no click has no buttons: the pieces are pictures', () => {
    renderRoom({ state: ALL_IN });
    expect(screen.queryAllByRole('button')).toEqual([]);
    expect(screen.getByRole('img', { name: 'Provider safe' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Sandbox' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'The door' })).toHaveAccessibleDescription('3 rules');
    expect(
      within(screen.getByRole('list')).getByText('raw.githubusercontent.com:443 · yours'),
    ).toBeInTheDocument();
  });

  test('a plate says its host and port, and one the visitor approved is marked as theirs', () => {
    renderRoom({ state: ALL_IN, onSelectPiece: vi.fn() });
    const mine = screen.getByRole('button', { name: /^raw\.githubusercontent\.com:443.*yours$/ });
    expect(mine).toHaveAttribute('data-mine', 'true');
    const theirs = screen.getByRole('button', { name: 'api.open-meteo.com:443' });
    expect(theirs).toHaveAttribute('data-mine', 'false');
    // The door wears a plate for each: the visitor's own is told apart there too.
    const marks = [...document.querySelectorAll('svg [data-part="plate"]')];
    expect(marks.map((mark) => mark.getAttribute('data-mine'))).toEqual(['false', 'false', 'true']);
  });

  test('the door says how many rules it has: one, or none yet', () => {
    const { rerender } = renderRoom({
      state: { ...ALL_IN, plates: [{ host: 'api.tavily.com', port: 443, mine: false }] },
      onSelectPiece: vi.fn(),
    });
    expect(screen.getByRole('button', { name: 'The door' })).toHaveAccessibleDescription('1 rule');
    rerender(
      <BoothRoom2D state={{ ...ALL_IN, plates: [] }} bubble={null} onSelectPiece={vi.fn()} />,
    );
    expect(screen.getByRole('button', { name: 'The door' })).toHaveAccessibleDescription(
      'no rules yet',
    );
    expect(screen.queryByRole('list')).toBeNull();
  });

  test('the pedestal’s plaque names the sandbox, once it is in and has a name', () => {
    renderRoom({ state: ALL_IN, onSelectPiece: vi.fn() });
    const plaque = document.querySelector<HTMLElement>('.booth2d-plaque')!;
    expect(plaque.textContent).toBe('booth-4d7c · one agent, one room');
    // On the pedestal's front edge, between the glass's foot and the pedestal's own.
    expect(PLAQUE_AT.z).toBeGreaterThan(CASE.d / 2);
    expect(PLAQUE_AT.z).toBeLessThan(PEDESTAL.d / 2);
    expect(plaque.style.left).toBe(across(PLAQUE_AT.x));
    expect(plaque.style.top).toBe(down(PLAQUE_AT.z));
    // At the booth's base type, as the name tags are.
    const rule = rulesOf('./BoothRoom2D.css').find(
      ({ selector }) => selector === '.booth2d-plaque',
    );
    expect(declared(rule!.body, 'font-size')).toBe('var(--text-md)');
    // The glass says whose it is, too.
    expect(screen.getByRole('button', { name: 'Sandbox' })).toHaveAccessibleDescription(
      'booth-4d7c, where your agent runs',
    );
  });

  test('the plaque never cuts the sandbox’s name: what follows it goes whole where there is no room', () => {
    renderRoom({ state: { ...ALL_IN, sandboxName: 'sb-45c38005' } });
    const plaque = document.querySelector('.booth2d-plaque')!;
    // The same words as ever, the name in a box of its own.
    expect(plaque).toHaveTextContent('sb-45c38005 · one agent, one room');
    const name = plaque.querySelector('.booth2d-plaque-name')!;
    expect(name).toHaveTextContent(/^sb-45c38005$/);
    // One line high: the plaque wraps what does not fit beside the name onto a line of its
    // own, which is out of sight, rather than cut it, or the name, part way.
    const rules = stylesheetRules('./BoothRoom2D.css', import.meta.url);
    const body = (selector: string) => rules.find((rule) => rule.selector === selector)!.body;
    expect(declared(body('.booth2d-plaque'), 'display')).toBe('flex');
    expect(declared(body('.booth2d-plaque'), 'flex-wrap')).toBe('wrap');
    // And the name stands in the plaque's middle, alone on its line or not: without this the
    // name stood at the plaque's left on the take-home's still at 1280 × 720, the rest of the
    // plate blank.
    expect(declared(body('.booth2d-plaque'), 'justify-content')).toBe('center');
    expect(declared(body('.booth2d-plaque'), 'overflow')).toBe('hidden');
    expect(declared(body('.booth2d-plaque'), 'height')).toBe('1.25em');
    expect(declared(body('.booth2d-plaque'), 'text-overflow')).toBeUndefined();
    // A name longer than the edge itself is the one thing cut short, with its dots.
    expect(declared(body('.booth2d-plaque-name'), 'text-overflow')).toBe('ellipsis');
  });

  test('the take-home’s still has no band of plates and no leader, and fits its picture without the band’s strip', () => {
    const { rerender } = renderRoom({ state: ALL_IN });
    const live = screen.getByRole('group', { name: 'The room' });
    expect(live).not.toHaveClass('still');
    expect(live.querySelector('.booth2d-plates')).not.toBeNull();
    expect(live.querySelector('.b2d-leader')).not.toBeNull();
    rerender(<BoothRoom2D state={ALL_IN} bubble={null} still />);
    const still = screen.getByRole('group', { name: 'The room' });
    expect(still).toHaveClass('still');
    // Nothing in a picture scrolls: the plates' words are left out, and so is the leader that
    // ran from the door to them. The plates on the door itself are the picture's.
    expect(still.querySelector('.booth2d-plates')).toBeNull();
    expect(still.querySelector('.b2d-leader')).toBeNull();
    expect(still.querySelectorAll('[data-part="plate"]')).toHaveLength(ALL_IN.plates.length);
    // The plan is fitted by what is left of it: the room down to where the band began, which
    // is --shown of its height, so the band's strip is past the box's foot, and cut off.
    expect(still.style.getPropertyValue('--shown')).toBe(String((PLATES_FROM - FRAME.z) / FRAME.h));
    const rules = stylesheetRules('./BoothRoom2D.css', import.meta.url);
    const body = (selector: string) => rules.find((rule) => rule.selector === selector)?.body ?? '';
    expect(declared(body('.booth2d.still'), 'overflow')).toBe('hidden');
    expect(declared(body('.booth2d.still .booth2d-fit'), 'place-items')).toBe('start center');
    expect(declared(body('.booth2d.still .booth2d-plan'), 'width')).toBe(
      'min(100cqw, calc(100cqh * var(--frame) / var(--shown)))',
    );
  });

  test('there is no plaque without a name, nor before the sandbox is in', () => {
    const { rerender } = renderRoom({
      state: { ...ALL_IN, sandboxName: null },
      onSelectPiece: vi.fn(),
    });
    expect(document.querySelector('.booth2d-plaque')).toBeNull();
    expect(screen.queryByText(/one agent, one room/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Sandbox' })).toHaveAccessibleDescription('');

    rerender(<BoothRoom2D state={{ ...BUILT, sandboxName: 'booth-4d7c' }} bubble={null} />);
    expect(document.querySelector('.booth2d-plaque')).toBeNull();
    expect(screen.queryByText(/booth-4d7c/)).toBeNull();
  });

  test('a plate added is in sight at once: the band scrolls to its end', () => {
    const height = vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockReturnValue(480);
    onTestFinished(() => height.mockRestore());
    // As the room first shows them, the last plates, the latest, are the ones in sight.
    const { rerender } = renderRoom({ state: ALL_IN });
    const band = screen.getByRole('list');
    expect(band.scrollTop).toBe(480);

    // The visitor scrolls back, and approves one more host: it shows.
    band.scrollTop = 0;
    const more = [...ALL_IN.plates, { host: 'api.github.com', port: 443, mine: true }];
    rerender(<BoothRoom2D state={{ ...ALL_IN, plates: more }} bubble={null} />);
    expect(band.scrollTop).toBe(480);

    // Nothing else moves the band: what the robot says next, or a plate taken off.
    band.scrollTop = 120;
    rerender(<BoothRoom2D state={{ ...ALL_IN, plates: more }} bubble="Done." />);
    expect(band.scrollTop).toBe(120);
    rerender(<BoothRoom2D state={ALL_IN} bubble="Done." />);
    expect(band.scrollTop).toBe(120);
  });

  test('the band holds whole rows of plates, down into the free space under the picture: no plate is cut at its edge', () => {
    const rules = rulesOf('./BoothRoom2D.css');
    const body = (selector: string) => rules.find((each) => each.selector === selector)!.body;
    const band = body('.booth2d-plates');
    // As tall as its rows, from under what stands in front of the pedestal: no foot of its own.
    expect(declared(band, 'bottom')).toBeUndefined();
    expect(declared(band, 'top')).toBeUndefined();
    // At most the room under it, in whole rows of a plate and a gap, with its padding.
    expect(declared(band, '--plate-row')).toBe('24px');
    expect(declared(band, '--plate-gap')).toBe('4px');
    expect(declared(band, 'gap')).toBe('var(--plate-gap) 6px');
    expect(declared(band, 'max-height')).toBe(
      'calc( round(down, var(--band-room) - 10px + var(--plate-gap), var(--plate-row) + var(--plate-gap)) - var(--plate-gap) + 10px )',
    );
    expect(declared(band, 'padding')).toBe('5px');
    // The room: the plan's strip under the room, and half of what the fit leaves round the plan.
    expect(declared(band, '--plan-h')).toBe('min(100cqw / var(--frame), 100cqh)');
    expect(declared(band, '--band-room')).toBe(
      'calc(var(--plan-h) * (1 - var(--shown)) + (100cqh - var(--plan-h)) / 2 + 5px)',
    );
    // Each row is a plate's height exactly.
    expect(declared(body('.booth2d-plates > li'), 'height')).toBe('var(--plate-row)');
    expect(declared(body('.booth2d-plate'), 'height')).toBe('var(--plate-row)');
    // Across, the plan's width and what the fit leaves beside it, as on a narrow stage, whose
    // room is wide and low: a host is not cut at the plan's edge where the room has width past
    // it. A plan as wide as the fit has none, and the band is its own width.
    expect(declared(band, 'left')).toBe('calc(-5px - (100cqw - 100%) / 2)');
    expect(declared(band, 'right')).toBe('calc(-5px - (100cqw - 100%) / 2)');
  });

  test('a plate too wide for the band can be read from its start', () => {
    const band = rulesOf('./BoothRoom2D.css').find(
      ({ selector }) => selector === '.booth2d-plates',
    );
    expect(declared(band!.body, 'justify-content')).toBe('safe flex-end');
    expect(declared(band!.body, 'overflow-y')).toBe('auto');
  });

  test('what is there is decided once, for the picture and for the names over it', () => {
    expect(present(EMPTY)).toEqual({
      robot: false,
      asleep: false,
      spark: false,
      cloud: false,
      switchyard: false,
      sandbox: false,
      inference: false,
      lanes: false,
      lamp: false,
      dropBox: false,
      plates: false,
      notes: BOXES.notesOutside,
      plaque: null,
    });
    expect(present(ALL_IN)).toEqual({
      robot: true,
      asleep: false,
      spark: true,
      cloud: true,
      switchyard: true,
      sandbox: true,
      inference: true,
      lanes: true,
      lamp: true,
      dropBox: true,
      plates: true,
      notes: BOXES.notesInside,
      plaque: 'booth-4d7c',
    });
    // The inference policy with no home to run a lane to has none; a name with no sandbox is
    // no plaque.
    const odd = present({
      ...ALL_IN,
      pieces: ['inference'],
      homes: { spark: false, cloud: false },
    });
    expect(odd).toMatchObject({ inference: true, lanes: false, sandbox: false, plaque: null });
    // The sandbox alone: the glass, the camera, the guard and the door, and no lane. The
    // agent cannot reach its model: the robot sleeps.
    expect(present({ ...ALL_IN, pieces: ['sandbox'] })).toMatchObject({
      sandbox: true,
      inference: false,
      lanes: false,
      asleep: true,
    });
    // It is awake before the sandbox, and from the inference policy on, whatever else is in.
    expect(present({ ...ALL_IN, pieces: [] }).asleep).toBe(false);
    for (const pieces of [
      ['sandbox', 'inference'],
      ['sandbox', 'inference', 'tools'],
      ['sandbox', 'inference', 'tools', 'provider'],
    ] as PieceName[][]) {
      expect(present({ ...ALL_IN, pieces }).asleep, pieces.join()).toBe(false);
    }
  });

  test('the robot is drawn asleep with the sandbox alone, its eyes shut and a small z z beside its head, and awake otherwise', () => {
    const robot = () => document.querySelector('svg [data-part="robot"]')!;
    const drawn = (part: string) => robot().querySelectorAll(`[data-part="${part}"]`);
    const sealed: BoothRoomState = {
      ...BUILT,
      pieces: ['sandbox'],
      notesInside: true,
      sandboxName: 'booth-4d7c',
    };
    const { rerender } = renderRoom({ state: BUILT });
    // Before the sandbox: awake, its two eyes open, and no z.
    expect(robot().getAttribute('data-state')).toBe('awake');
    expect(drawn('eye')).toHaveLength(2);
    expect(drawn('shut-eyes')).toHaveLength(0);
    expect(drawn('z')).toHaveLength(0);

    rerender(<BoothRoom2D state={sealed} bubble={null} />);
    expect(robot().getAttribute('data-state')).toBe('asleep');
    expect(drawn('eye')).toHaveLength(0);
    // Two closed curves, one for each eye, in its face.
    const shut = drawn('shut-eyes');
    expect(shut).toHaveLength(1);
    expect(shut[0].getAttribute('d')!.match(/q /g)).toHaveLength(2);
    // Two letters, the second the larger and the higher, beside its head and not over it:
    // left of its head's box, which is 0.43 each way from its middle.
    const letters = [...drawn('z')].map((z) => {
      const [, x, y, size] = /^M (\S+) (\S+) h (\S+) /.exec(z.getAttribute('d')!)!.map(Number);
      return { x, y, size };
    });
    expect(letters).toHaveLength(2);
    expect(letters[1].size).toBeGreaterThan(letters[0].size);
    expect(letters[1].y).toBeLessThan(letters[0].y);
    for (const { x, size } of letters) expect(x + size).toBeLessThan(-0.43);
    // The picture holds no words: the letters are drawn, not written.
    expect(document.querySelector('svg text')).toBeNull();
    // Nothing of it moves: the letters and the shut eyes are drawn by the wire's green alone,
    // and the picture's stylesheet animates nothing by that class, nor by the robot.
    for (const drawing of [...drawn('z'), ...drawn('shut-eyes')]) {
      expect(drawing.getAttribute('class')).toBe('b2d-green-wire');
    }
    const rules = rulesOf('./BoothPicture.css');
    const still = rules.filter(({ selector }) =>
      /b2d-green-wire|data-part="robot"|data-part="z"|shut-eyes/.test(selector),
    );
    expect(still.some(({ selector }) => selector.includes('.b2d-green-wire'))).toBe(true);
    for (const rule of still) expect(rule.body).not.toMatch(/animation|transition/);

    // The inference policy in: awake again.
    rerender(
      <BoothRoom2D state={{ ...sealed, pieces: ['sandbox', 'inference'] }} bubble={null} />,
    );
    expect(robot().getAttribute('data-state')).toBe('awake');
    expect(drawn('eye')).toHaveLength(2);
    expect(drawn('z')).toHaveLength(0);
    expect(drawn('shut-eyes')).toHaveLength(0);
  });

  test('with the sandbox alone the door is drawn, with no rule yet, and the guard beside it outside the glass', () => {
    renderRoom({
      state: { ...BUILT, pieces: ['sandbox'], notesInside: true, sandboxName: 'booth-4d7c' },
      onSelectPiece: vi.fn(),
    });
    expect(document.querySelector('svg [data-part="door"]')).not.toBeNull();
    expect(document.querySelector('svg [data-part="lanes"]')).toBeNull();
    expect(screen.getByRole('button', { name: 'The door' })).toHaveAccessibleDescription(
      'no rules yet',
    );
    // The guard's box is past the glass on the door's side, on the pedestal, and off the door.
    const { guard, door, glass } = BOXES;
    expect(inGlass(guard)).toBe(false);
    expect(guard.x - guard.w / 2).toBeGreaterThan(glass.x + glass.w / 2);
    expect(guard.x + guard.w / 2).toBeLessThanOrEqual(PEDESTAL.w / 2);
    expect(guard.z + guard.d / 2).toBeLessThanOrEqual(door.z - door.d / 2 + 0.1);
    // It is drawn after the glass, not under it.
    const parts = [...document.querySelectorAll('svg [data-part]')].map((part) =>
      part.getAttribute('data-part'),
    );
    expect(parts.indexOf('guard')).toBeGreaterThan(parts.indexOf('glass'));
  });

  test('each thing is drawn the size its box says, where its box says', () => {
    renderRoom({ state: { ...ALL_IN, dropBox: 'empty' } });
    const boxes = {
      desk: BOXES.desk,
      bookshelf: BOXES.bookshelf,
      switchyard: BOXES.switchyard,
      notes: BOXES.notesInside,
      records: BOXES.records,
      gateway: BOXES.gateway,
      spark: BOXES.spark,
      safe: BOXES.safe,
      dropbox: BOXES.dropBox,
    };
    for (const [part, box] of Object.entries(boxes)) {
      const drawn = document.querySelector(`svg [data-part="${part}"]`)!;
      expect(drawn, part).toHaveAttribute('transform', `translate(${box.x} ${box.z})`);
      // Its body, the first thing drawn of it.
      const body = drawn.querySelector('rect')!;
      expect(Number(body.getAttribute('width')), part).toBeCloseTo(box.w);
      expect(Number(body.getAttribute('height')), part).toBeCloseTo(box.d);
      expect(Number(body.getAttribute('x')), part).toBeCloseTo(-box.w / 2);
      expect(Number(body.getAttribute('y')), part).toBeCloseTo(-box.d / 2);
    }
    // The door's frame and the glass, which stand in the room's own frame.
    const frame = document.querySelector('svg [data-part="door"] rect')!;
    expect(Number(frame.getAttribute('width'))).toBeCloseTo(BOXES.door.w);
    expect(Number(frame.getAttribute('height'))).toBeCloseTo(BOXES.door.d);
    const glass = document.querySelector('svg [data-part="glass"]')!;
    expect(Number(glass.getAttribute('width'))).toBe(BOXES.glass.w);
    expect(Number(glass.getAttribute('height'))).toBe(BOXES.glass.d);
  });

  test('the tools that are in stand at their slots, and the others are not drawn', () => {
    renderRoom({ state: BUILT });
    const names: Partial<Record<ToolId, string>> = {
      weather: 'Weather station',
      web_search: 'Magnifying glass',
      calendar: 'Calendar',
    };
    for (const [id, name] of Object.entries(names) as [ToolId, string][]) {
      const tool = screen.getByRole('img', { name });
      expect(tool.style.left).toBe(across(TOOL_SLOTS[id].x));
      expect(tool.style.top).toBe(down(TOOL_SLOTS[id].z));
      expect(document.querySelector(`svg [data-tool="${id}"]`), id).not.toBeNull();
    }
    for (const name of ['Law search', 'Code lab', 'Easel', 'Mailbox']) {
      expect(screen.queryByRole('img', { name })).toBeNull();
    }
    expect(document.querySelectorAll('svg [data-tool]')).toHaveLength(3);
  });

  test('every tool has a picture and a name', () => {
    renderRoom({
      state: {
        ...BUILT,
        tools: [
          'weather',
          'govinfo',
          'web_search',
          'wikipedia',
          'open_library',
          'the_met',
          'yahoo_finance',
          'chart',
          'calendar',
          'codelab',
          'easel',
          'email',
        ],
      },
    });
    for (const name of [
      'Weather station',
      'Law search',
      'Magnifying glass',
      'Wikipedia',
      'Open Library',
      'The Met',
      'Yahoo Finance',
      'Chart',
      'Calendar',
      'Code lab',
      'Easel',
      'Mailbox',
    ]) {
      expect(screen.getByRole('img', { name })).toBeInTheDocument();
    }
    expect(document.querySelectorAll('svg [data-tool]')).toHaveLength(12);
    // Each is drawn: none is an empty group.
    for (const drawn of document.querySelectorAll('svg [data-tool]')) {
      expect(drawn.children.length, drawn.getAttribute('data-tool')!).toBeGreaterThan(0);
    }
  });

  test("Wikipedia's globe stands on its slot beside its volumes, all inside the floor the slot gives it", () => {
    renderRoom({ state: { ...BUILT, tools: ['wikipedia'] } });
    const drawn = document.querySelector('svg [data-tool="wikipedia"]')!;
    const { x, z, r } = TOOL_SLOTS.wikipedia;
    expect(drawn).toHaveAttribute('transform', `translate(${x} ${z})`);
    // The globe: one round ball, with its land in green and the lines of its grid.
    const ball = drawn.querySelector('circle')!;
    const [cx, cy, radius] = ['cx', 'cy', 'r'].map((name) => Number(ball.getAttribute(name)));
    expect(Math.hypot(cx, cy) + radius).toBeLessThan(r);
    expect(drawn.querySelector('path.b2d-green')).not.toBeNull();
    expect(drawn.querySelector('ellipse.b2d-seam')).not.toBeNull();
    // Three volumes to its right, side by side, green and white by turns.
    const volumes = [...drawn.querySelectorAll('rect')];
    expect(volumes.map((volume) => volume.getAttribute('class'))).toEqual([
      'b2d-green',
      'b2d-white',
      'b2d-green',
    ]);
    let from = cx + radius;
    for (const volume of volumes) {
      const [left, top, w, h] = ['x', 'y', 'width', 'height'].map((name) =>
        Number(volume.getAttribute(name)),
      );
      expect(left).toBeGreaterThanOrEqual(from);
      from = left + w;
      // Each of its corners is on the slot's floor.
      for (const [px, py] of [
        [left, top],
        [left + w, top],
        [left, top + h],
        [left + w, top + h],
      ]) {
        expect(Math.hypot(px, py)).toBeLessThan(r);
      }
    }
    // It has its name, on its slot.
    const named = screen.getByRole('img', { name: 'Wikipedia' });
    expect(named.style.left).toBe(across(x));
    expect(named.style.top).toBe(down(z));
  });

  test("Open Library's cart stands on its slot: two shelves of books on two wheels, all inside the floor the slot gives it", () => {
    renderRoom({ state: { ...BUILT, tools: ['open_library'] } });
    const drawn = document.querySelector('svg [data-tool="open_library"]')!;
    const { x, z, r } = TOOL_SLOTS.open_library;
    expect(drawn).toHaveAttribute('transform', `translate(${x} ${z})`);
    // Its books, upright, in two rows: each row on its own shelf, green and white by turns.
    const books = [...drawn.querySelectorAll('rect')].map((book) => {
      const [left, top, w, h] = ['x', 'y', 'width', 'height'].map((name) =>
        Number(book.getAttribute(name)),
      );
      return { left, top, w, h, foot: top + h, green: book.getAttribute('class') === 'b2d-green' };
    });
    const feet = [...new Set(books.map((book) => book.foot.toFixed(3)))].map(Number);
    expect(feet.sort((a, b) => a - b)).toEqual([-0.045, 0.155]);
    for (const shelf of feet) {
      const row = books.filter((book) => Math.abs(book.foot - shelf) < 1e-9);
      expect(row.length).toBeGreaterThanOrEqual(5);
      row.forEach((book, i) => {
        if (i > 0) {
          expect(book.left).toBeGreaterThanOrEqual(row[i - 1].left + row[i - 1].w);
          expect(book.green).toBe(!row[i - 1].green);
        }
      });
    }
    // Every corner of every book, and both wheels, are on the slot's floor.
    for (const { left, top, w, h } of books) {
      for (const [px, py] of [
        [left, top],
        [left + w, top],
        [left, top + h],
        [left + w, top + h],
      ]) {
        expect(Math.hypot(px, py)).toBeLessThan(r);
      }
    }
    const wheels = [...drawn.querySelectorAll('circle')];
    expect(wheels).toHaveLength(2);
    for (const wheel of wheels) {
      const [cx, cy, radius] = ['cx', 'cy', 'r'].map((name) => Number(wheel.getAttribute(name)));
      expect(Math.hypot(cx, cy) + radius).toBeLessThan(r);
    }
    expect(screen.getByRole('img', { name: 'Open Library' }).style.left).toBe(across(x));
  });

  test("The Met's vase stands on its plinth on its slot, inside the floor the slot gives it", () => {
    renderRoom({ state: { ...BUILT, tools: ['the_met'] } });
    const drawn = document.querySelector('svg [data-tool="the_met"]')!;
    const { x, z, r } = TOOL_SLOTS.the_met;
    expect(drawn).toHaveAttribute('transform', `translate(${x} ${z})`);
    // The plinth: its foot, its body and its cap, one on another, with the label on its body.
    const parts = [...drawn.querySelectorAll('rect')].map((part) => {
      const [left, top, w, h] = ['x', 'y', 'width', 'height'].map((name) =>
        Number(part.getAttribute(name)),
      );
      return { left, top, w, h, kind: part.getAttribute('class') };
    });
    expect(parts.map((part) => part.kind)).toEqual([
      'b2d-dim',
      'b2d-white',
      'b2d-white',
      'b2d-dark',
    ]);
    const [foot, body, cap, label] = parts;
    expect(cap.top).toBeLessThan(body.top);
    expect(foot.top).toBeGreaterThan(body.top);
    expect(label.left).toBeGreaterThan(body.left);
    expect(label.top).toBeGreaterThan(body.top);
    for (const { left, top, w, h } of parts) {
      for (const [px, py] of [
        [left, top],
        [left + w, top],
        [left, top + h],
        [left + w, top + h],
      ]) {
        expect(Math.hypot(px, py)).toBeLessThan(r);
      }
    }
    // The vase, in green, stands on the cap: every point of its outline is over the cap's
    // top and on the slot's floor.
    const vase = drawn.querySelector('path.b2d-green')!;
    const points = [...vase.getAttribute('d')!.matchAll(/(-?\d*\.?\d+) (-?\d*\.?\d+)/g)].map(
      (found) => [Number(found[1]), Number(found[2])],
    );
    expect(points.length).toBeGreaterThan(8);
    for (const [px, py] of points) {
      expect(py).toBeLessThanOrEqual(cap.top);
      expect(Math.hypot(px, py)).toBeLessThan(r);
    }
    expect(screen.getByRole('img', { name: 'The Met' }).style.left).toBe(across(x));
  });

  test("Yahoo Finance's board stands on its slot: a dark screen with a rising green line, inside the floor the slot gives it", () => {
    renderRoom({ state: { ...BUILT, tools: ['yahoo_finance'] } });
    const drawn = document.querySelector('svg [data-tool="yahoo_finance"]')!;
    const { x, z, r } = TOOL_SLOTS.yahoo_finance;
    expect(drawn).toHaveAttribute('transform', `translate(${x} ${z})`);
    // The screen, in its case, on the slot's floor.
    const screenOf = drawn.querySelector('rect.b2d-screen')!;
    const [left, top, w, h] = ['x', 'y', 'width', 'height'].map((name) =>
      Number(screenOf.getAttribute(name)),
    );
    for (const [px, py] of [
      [left, top],
      [left + w, top],
      [left, top + h],
      [left + w, top + h],
    ]) {
      expect(Math.hypot(px, py)).toBeLessThan(r);
    }
    // The line, in green, inside the screen: it ends to the right of where it starts, and
    // higher, which on the page is a smaller y.
    const line = drawn.querySelector('path.b2d-green-wire')!;
    const points = [...line.getAttribute('d')!.matchAll(/(-?\d*\.?\d+) (-?\d*\.?\d+)/g)].map(
      (found) => [Number(found[1]), Number(found[2])],
    );
    expect(points.length).toBeGreaterThanOrEqual(5);
    for (const [px, py] of points) {
      expect(px).toBeGreaterThan(left);
      expect(px).toBeLessThan(left + w);
      expect(py).toBeGreaterThan(top);
      expect(py).toBeLessThan(top + h);
    }
    expect(points.at(-1)![0]).toBeGreaterThan(points[0][0]);
    expect(points.at(-1)![1]).toBeLessThan(points[0][1] - 0.1);
    // No word and no number is drawn on it.
    expect(drawn.querySelector('text')).toBeNull();
    expect(screen.getByRole('img', { name: 'Yahoo Finance' }).style.left).toBe(across(x));
  });

  test("Chart's whiteboard stands on its slot: three green bars, each taller than the last, on a white board on wheels, inside the floor the slot gives it", () => {
    renderRoom({ state: { ...BUILT, tools: ['chart'] } });
    const drawn = document.querySelector('svg [data-tool="chart"]')!;
    const { x, z, r } = TOOL_SLOTS.chart;
    expect(drawn).toHaveAttribute('transform', `translate(${x} ${z})`);
    const box = (part: Element) => {
      const [left, top, w, h] = ['x', 'y', 'width', 'height'].map((name) =>
        Number(part.getAttribute(name)),
      );
      return { left, top, w, h };
    };
    // The board, white, on the slot's floor.
    const board = box(drawn.querySelector('rect.b2d-paper')!);
    for (const [px, py] of [
      [board.left, board.top],
      [board.left + board.w, board.top],
      [board.left, board.top + board.h],
      [board.left + board.w, board.top + board.h],
    ]) {
      expect(Math.hypot(px, py)).toBeLessThan(r);
    }
    // Three bars on it, side by side on one line, each taller than the one before.
    const bars = [...drawn.querySelectorAll('rect.b2d-green')].map(box);
    expect(bars).toHaveLength(3);
    bars.forEach((bar, i) => {
      expect(bar.left).toBeGreaterThan(board.left);
      expect(bar.left + bar.w).toBeLessThan(board.left + board.w);
      expect(bar.top).toBeGreaterThan(board.top);
      expect(bar.top + bar.h).toBeCloseTo(bars[0].top + bars[0].h);
      if (i > 0) {
        expect(bar.h).toBeGreaterThan(bars[i - 1].h);
        expect(bar.left).toBeGreaterThan(bars[i - 1].left + bars[i - 1].w);
      }
    });
    // Its two wheels are on the slot's floor too.
    const wheels = [...drawn.querySelectorAll('circle')];
    expect(wheels).toHaveLength(2);
    for (const wheel of wheels) {
      const [cx, cy, radius] = ['cx', 'cy', 'r'].map((name) => Number(wheel.getAttribute(name)));
      expect(Math.hypot(cx, cy) + radius).toBeLessThan(r);
    }
    expect(drawn.querySelector('text')).toBeNull();
    expect(screen.getByRole('img', { name: 'Chart' }).style.left).toBe(across(x));
  });

  test('GovInfo and the Mailbox each stand on a slot of their own in the flat room', () => {
    renderRoom({ state: { ...BUILT, tools: ['weather', 'govinfo', 'email'] } });
    const drawn = (id: ToolId) => document.querySelector(`svg [data-tool="${id}"]`)!;
    // The lectern where the Mailbox stood at first, by the bookshelf; the Mailbox in the front
    // corner on the left.
    expect(drawn('govinfo')).toHaveAttribute('transform', 'translate(2.6 -1.2)');
    expect(drawn('email')).toHaveAttribute('transform', 'translate(-2.55 1.5)');
    const names: [ToolId, string][] = [
      ['govinfo', 'Law search'],
      ['email', 'Mailbox'],
    ];
    for (const [id, name] of names) {
      const tool = screen.getByRole('img', { name });
      expect(tool.style.left).toBe(across(TOOL_SLOTS[id].x));
      expect(tool.style.top).toBe(down(TOOL_SLOTS[id].z));
    }
    // Neither lies on the other, nor on the bookshelf or the desk.
    const box = (id: ToolId) => {
      const { x, z, r } = TOOL_SLOTS[id];
      return { l: x - r, r: x + r, t: z - r, b: z + r };
    };
    const of = (b: { x: number; z: number; w: number; d: number }) => ({
      l: b.x - b.w / 2,
      r: b.x + b.w / 2,
      t: b.z - b.d / 2,
      b: b.z + b.d / 2,
    });
    const apart = (a: ReturnType<typeof box>, b: ReturnType<typeof box>) =>
      a.r <= b.l || b.r <= a.l || a.b <= b.t || b.b <= a.t;
    expect(apart(box('govinfo'), box('email'))).toBe(true);
    for (const id of ['govinfo', 'email'] as const) {
      expect(apart(box(id), of(BOXES.bookshelf)), id).toBe(true);
      expect(apart(box(id), of(BOXES.desk)), id).toBe(true);
    }

    // The lectern from above is its open book: two white pages, and a green gutter between
    // them, all of it inside the floor its slot gives it.
    const pages = [...drawn('govinfo').querySelectorAll('rect.b2d-white')];
    expect(pages).toHaveLength(2);
    const side = (rect: Element) => ({
      l: Number(rect.getAttribute('x')),
      r: Number(rect.getAttribute('x')) + Number(rect.getAttribute('width')),
      t: Number(rect.getAttribute('y')),
      b: Number(rect.getAttribute('y')) + Number(rect.getAttribute('height')),
    });
    const [left, right] = pages.map(side).sort((a, b) => a.l - b.l);
    expect(left.r).toBeLessThan(0);
    expect(right.l).toBeGreaterThan(0);
    expect(left.r).toBeCloseTo(-right.l);
    // What shows between the pages is the book's green.
    const gutter = [...drawn('govinfo').querySelectorAll('rect.b2d-green')].map(side);
    expect(gutter.some((green) => green.l <= left.r && green.r >= right.l)).toBe(true);
    const { r } = TOOL_SLOTS.govinfo;
    for (const rect of [...drawn('govinfo').querySelectorAll('rect')].map(side)) {
      for (const [x, y] of [
        [rect.l, rect.t],
        [rect.r, rect.t],
        [rect.l, rect.b],
        [rect.r, rect.b],
      ]) {
        expect(Math.hypot(x, y)).toBeLessThanOrEqual(r);
      }
    }
  });

  test('the robot comes with its first brain, the Spark and the cloud with their models', () => {
    // What the picture draws of the three.
    const drawn = () =>
      ['robot', 'spark', 'cloud'].filter(
        (part) => document.querySelector(`svg [data-part="${part}"]`) !== null,
      );
    const { rerender } = renderRoom({ state: EMPTY });
    expect(screen.queryByRole('img', { name: 'Your agent' })).toBeNull();
    expect(screen.queryByRole('img', { name: 'This machine' })).toBeNull();
    expect(screen.queryByRole('img', { name: 'Cloud' })).toBeNull();
    expect(drawn()).toEqual([]);
    // The desk, the bookshelf and the cabinets are there before any sandbox. The Gateway is
    // not: it comes with the sandbox.
    expect(screen.queryByRole('img', { name: 'Gateway' })).toBeNull();
    expect(document.querySelector('svg [data-part="gateway"]')).toBeNull();
    for (const [name, part] of [
      ['Desk computer', 'desk'],
      ['Bookshelf', 'bookshelf'],
      ['records', 'records'],
      ['todo.md', 'notes'],
    ]) {
      expect(screen.getByRole('img', { name })).toBeInTheDocument();
      expect(document.querySelector(`svg [data-part="${part}"]`), part).not.toBeNull();
    }

    rerender(
      <BoothRoom2D
        state={{ ...EMPTY, homes: { spark: true, cloud: false } }}
        bubble={null}
      />,
    );
    expect(screen.getByRole('img', { name: 'Your agent' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'This machine' })).toBeInTheDocument();
    expect(screen.queryByRole('img', { name: 'Cloud' })).toBeNull();
    expect(drawn()).toEqual(['robot', 'spark']);

    rerender(
      <BoothRoom2D
        state={{ ...EMPTY, homes: { spark: false, cloud: true } }}
        bubble={null}
      />,
    );
    expect(screen.queryByRole('img', { name: 'This machine' })).toBeNull();
    expect(screen.getByRole('img', { name: 'Cloud' })).toBeInTheDocument();
    expect(drawn()).toEqual(['robot', 'cloud']);

    // A built agent has a brain, whatever its homes say.
    rerender(<BoothRoom2D state={{ ...EMPTY, built: true }} bubble={null} />);
    expect(screen.getByRole('img', { name: 'Your agent' })).toBeInTheDocument();
    expect(drawn()).toEqual(['robot']);
  });

  test('a lane runs from the door to each home the models have, and to no other', () => {
    const lanes = (homes: BoothRoomState['homes']) => {
      const { unmount } = renderRoom({ state: { ...ALL_IN, homes } });
      const drawn = [...document.querySelectorAll('svg [data-lane]')].map((lane) =>
        lane.getAttribute('data-lane'),
      );
      unmount();
      return drawn;
    };
    expect(lanes({ spark: true, cloud: true })).toEqual(['spark', 'cloud']);
    expect(lanes({ spark: true, cloud: false })).toEqual(['spark']);
    expect(lanes({ spark: false, cloud: true })).toEqual(['cloud']);
  });

  test('Switchyard stands in the room once it is brought in', () => {
    const { rerender } = renderRoom({ state: { ...BUILT, switchyard: false } });
    expect(screen.queryByRole('img', { name: 'Switch' })).toBeNull();
    expect(document.querySelector('svg [data-part="switchyard"]')).toBeNull();
    rerender(<BoothRoom2D state={BUILT} bubble={null} />);
    expect(screen.getByRole('img', { name: 'Switch' })).toBeInTheDocument();
    expect(document.querySelector('svg [data-part="switchyard"]')).not.toBeNull();
  });

  test('the robot says its bubble as text, and nothing when it has nothing to say', () => {
    const { rerender } = renderRoom({ state: BUILT, bubble: 'It’s 14°C in Berlin right now.' });
    const says = screen.getByRole('status');
    expect(says).toHaveTextContent('It’s 14°C in Berlin right now.');
    rerender(<BoothRoom2D state={BUILT} bubble={null} />);
    // The place it speaks in stays, so that what it says next is read out as it comes.
    expect(screen.getByRole('status')).toBe(says);
    expect(says).toBeEmptyDOMElement();
  });

  test('the lamp is off, then idle once the visitor decides, and amber while one waits', () => {
    const { rerender } = renderRoom({
      state: { ...ALL_IN, lamp: 'off' },
      onSelectPiece: vi.fn(),
    });
    expect(screen.queryByRole('button', { name: 'You at the door' })).toBeNull();
    expect(document.querySelector('svg [data-part="lamp"]')).toBeNull();

    rerender(<BoothRoom2D state={ALL_IN} bubble={null} onSelectPiece={vi.fn()} />);
    expect(document.querySelector('svg [data-part="lamp"]')).toHaveAttribute('data-look', 'idle');
    expect(document.querySelector('svg [data-part="door"]')).toHaveAttribute('data-look', 'idle');

    rerender(
      <BoothRoom2D state={{ ...ALL_IN, lamp: 'amber' }} bubble={null} onSelectPiece={vi.fn()} />,
    );
    expect(document.querySelector('svg [data-part="lamp"]')).toHaveAttribute('data-look', 'amber');
    expect(document.querySelector('svg [data-part="door"]')).toHaveAttribute('data-look', 'amber');
    // What waits is said, not only shown in a colour, and in the lamp's own name: a description
    // alone does not reach every screen reader.
    const lamp = screen.getByRole('button', {
      name: 'You at the door: A request is waiting at the door',
    });
    expect(lamp).not.toHaveAttribute('aria-description');
    expect(lamp).toHaveAccessibleDescription('');
  });

  test('the notes cabinet stands outside, and inside once the sandbox brings it in', () => {
    const { rerender } = renderRoom({ state: BUILT });
    const outside = screen.getByRole('img', { name: 'todo.md' });
    expect(outside.style.left).toBe(across(NOTES_CAB.x));
    expect(outside.style.top).toBe(down(NOTES_CAB.z));
    expect(document.querySelector('svg [data-part="notes"]')).toHaveAttribute(
      'transform',
      `translate(${NOTES_CAB.x} ${NOTES_CAB.z})`,
    );
    rerender(<BoothRoom2D state={{ ...BUILT, notesInside: true }} bubble={null} />);
    const inside = screen.getByRole('img', { name: 'todo.md' });
    expect(inside.style.left).toBe(across(CAB_IN.x));
    expect(inside.style.top).toBe(down(CAB_IN.z));
    expect(document.querySelector('svg [data-part="notes"]')).toHaveAttribute(
      'transform',
      `translate(${CAB_IN.x} ${CAB_IN.z})`,
    );
    expect(document.querySelectorAll('svg [data-part="notes"]')).toHaveLength(1);
  });

  test('the drop box is absent, empty, or full of the visitor’s notes', () => {
    const drawn = () => document.querySelector('svg [data-part="dropbox"]');
    const { rerender } = renderRoom({ state: { ...BUILT, dropBox: 'absent' } });
    expect(screen.queryByRole('img', { name: /Drop box/ })).toBeNull();
    expect(drawn()).toBeNull();

    rerender(<BoothRoom2D state={{ ...BUILT, dropBox: 'empty' }} bubble={null} />);
    const empty = screen.getByRole('img', { name: DROP_BOX_WORDS.name });
    expect(empty).toHaveAttribute('data-state', 'empty');
    expect(screen.queryByText(DROP_BOX_WORDS.full)).toBeNull();
    // Drawn shut, with nothing in it.
    expect(drawn()).toHaveAttribute('data-state', 'empty');
    expect(drawn()!.querySelector('[data-part="leaked-notes"]')).toBeNull();

    rerender(<BoothRoom2D state={{ ...BUILT, dropBox: 'full' }} bubble={null} />);
    // What is in it is said in its name: a description alone does not reach every screen reader.
    const full = screen.getByRole('img', {
      name: `${DROP_BOX_WORDS.name}: ${DROP_BOX_WORDS.full}`,
    });
    expect(full).toHaveAttribute('data-state', 'full');
    expect(within(full).getByText(DROP_BOX_WORDS.full)).toBeInTheDocument();
    expect(full).not.toHaveAttribute('aria-description');
    // Drawn open, the visitor's notes in it.
    expect(drawn()).toHaveAttribute('data-state', 'full');
    expect(drawn()!.querySelector('[data-part="leaked-notes"]')).not.toBeNull();
  });

  test('the ring shows where a tool held over the floor would stand', () => {
    const { rerender } = renderRoom({ state: BUILT });
    expect(document.querySelector('svg [data-ring]')).toBeNull();
    rerender(<BoothRoom2D state={BUILT} bubble={null} ring="easel" />);
    const ring = document.querySelector('svg [data-ring]')!;
    expect(ring).toHaveAttribute('data-ring', 'easel');
    expect(ring).toHaveAttribute('cx', String(TOOL_SLOTS.easel.x));
    expect(ring).toHaveAttribute('cy', String(TOOL_SLOTS.easel.z));
    expect(ring).toHaveAttribute('r', String(TOOL_SLOTS.easel.r));
  });

  describe('floorAt', () => {
    test('answers with the floor’s own point under a point of the page', () => {
      const room = createRef<RoomHandle>();
      renderRoom({ ref: room });
      layOutPlan();
      // The floor's middle, a tool's own slot, and a point toward the door and the front: across
      // the page is toward the door, and down it toward the front.
      for (const { x, z } of [{ x: 0, z: 0 }, TOOL_SLOTS.weather, { x: 1.5, z: 1.25 }]) {
        const at = room.current!.floorAt(pageX(x), pageY(z));
        expect(Object.keys(at!).sort()).toEqual(['x', 'z']);
        expect(at!.x).toBeCloseTo(x);
        expect(at!.z).toBeCloseTo(z);
      }
    });

    test('is null off the floor: past its edge, on the pedestal, and off the picture', () => {
      const room = createRef<RoomHandle>();
      renderRoom({ ref: room });
      layOutPlan();
      const just = 0.01;
      expect(room.current!.floorAt(pageX(FLOOR_EDGE.x - just), pageY(0))).not.toBeNull();
      expect(room.current!.floorAt(pageX(FLOOR_EDGE.x + just), pageY(0))).toBeNull();
      expect(room.current!.floorAt(pageX(-FLOOR_EDGE.x - just), pageY(0))).toBeNull();
      expect(room.current!.floorAt(pageX(0), pageY(FLOOR_EDGE.z - just))).not.toBeNull();
      expect(room.current!.floorAt(pageX(0), pageY(FLOOR_EDGE.z + just))).toBeNull();
      expect(room.current!.floorAt(pageX(0), pageY(-FLOOR_EDGE.z - just))).toBeNull();
      // Where the safe stands, outside the glass, and a point off the picture altogether.
      expect(room.current!.floorAt(pageX(SAFE_AT.x), pageY(SAFE_AT.z))).toBeNull();
      expect(room.current!.floorAt(0, 0)).toBeNull();
    });

    test('is null until the picture has a size', () => {
      const room = createRef<RoomHandle>();
      renderRoom({ ref: room });
      expect(room.current!.floorAt(10, 10)).toBeNull();
    });

    test('lets go of its handle as the room goes', () => {
      const room = createRef<RoomHandle>();
      const { unmount } = renderRoom({ ref: room });
      expect(room.current).not.toBeNull();
      unmount();
      expect(room.current).toBeNull();
    });
  });

  test('the picture keeps clear of what the panels cover', () => {
    renderRoom({ insets: { left: 400, right: 376, top: 120, bottom: 64 } });
    expect(screen.getByRole('group', { name: 'The room' })).toHaveStyle({
      paddingLeft: '400px',
      paddingRight: '376px',
      paddingTop: '120px',
      paddingBottom: '64px',
    });
  });

  test('the picture is the plan’s own shape, the layout’s units across and down', () => {
    renderRoom({ state: ALL_IN });
    const picture = document.querySelector('svg.booth2d-picture')!;
    expect(picture).toHaveAttribute('viewBox', `${FRAME.x} ${FRAME.z} ${FRAME.w} ${FRAME.h}`);
    expect(picture).toHaveAttribute('aria-hidden', 'true');
    // Everything the layout stands round the pedestal is inside it.
    expect(FRAME.x).toBeLessThan(NOTES_CAB.x - 0.5);
    expect(FRAME.x + FRAME.w).toBeGreaterThan(5.7);
    expect(FRAME.z).toBeLessThan(-CASE.d / 2 - 0.4);
    expect(FRAME.z + FRAME.h).toBeGreaterThan(4);
  });

  describe('calm motion', () => {
    // Every class of the room's own that a rule animates or eases.
    const moving = [
      ...new Set(
        ALL_RULES.filter(({ body }) =>
          ['animation', 'transition'].some((property) => {
            const value = declared(body, property);
            return value !== undefined && !value.startsWith('none');
          }),
        ).flatMap(({ selector }) => subjects(selector)),
      ),
    ].sort();
    // What a set of rules stops: the classes they end on, where they end all motion.
    const stopped = (rules: { selector: string; body: string }[]) =>
      [
        ...new Set(
          rules
            .filter(
              ({ body }) =>
                declared(body, 'animation') === 'none !important' &&
                declared(body, 'transition') === 'none !important',
            )
            .flatMap(({ selector }) => subjects(selector)),
        ),
      ].sort();

    test('the room moves little: its lamp’s halo, and the ease of a pointer or a selection', () => {
      expect(moving).toEqual(['b2d-lamp-halo', 'booth2d-name', 'booth2d-plate', 'booth2d-thing']);
    });

    test('the room says so, and nothing of its own moves', () => {
      renderRoom({ state: { ...ALL_IN, lamp: 'amber' } });
      const room = screen.getByRole('group', { name: 'The room' });
      expect(room).not.toHaveClass('calm');
      act(() => setCalmMotion(true));
      expect(room).toHaveClass('calm');
      const calm = ALL_RULES.filter(({ selector }) =>
        selector.split(',').every((one) => one.trim().startsWith('.booth2d.calm ')),
      );
      expect(stopped(calm)).toEqual(moving);
    });

    test('a system that asks for less motion gets none either, by its own query', () => {
      const reduced = SHEETS.flatMap(reducedMotionRules);
      expect(stopped(reduced)).toEqual(moving);
      // Those rules stand inside the query alone: outside it nothing but calm motion stops them.
      for (const { selector } of reduced) {
        const outside = ALL_RULES.filter((rule) => rule.selector === selector);
        expect(outside, selector).toHaveLength(1);
      }
    });

    test('the rules keep to the room’s own: none reaches into the docked card', () => {
      const stops = ALL_RULES.filter(({ body }) => declared(body, 'animation')?.startsWith('none'));
      expect(stops).not.toEqual([]);
      for (const { selector } of stops) {
        expect(selector, selector).not.toContain('*');
        for (const subject of subjects(selector)) expect(moving, selector).toContain(subject);
      }
    });
  });

  describe('the type floor', () => {
    // A font size of this stylesheet in px, at the page's 16 px: a step of the Kaizen scale.
    const SCALE: Record<string, number> = {
      'var(--text-ml)': 20,
      'var(--text-md)': 16,
      'var(--text-sm)': 14,
      'var(--text-xs)': 12,
    };
    const rules = ALL_RULES;
    const sizes = rules.flatMap(({ selector, body }) => {
      const size = declared(body, 'font-size');
      return size === undefined ? [] : [{ selector, size }];
    });

    test('every size is a step of the scale, set by font-size alone', () => {
      expect(sizes).not.toEqual([]);
      for (const { selector, size } of sizes) expect(SCALE[size], selector).toBeDefined();
      // No `font` shorthand, which would set a size this list does not read.
      for (const { selector, body } of rules) {
        expect(declared(body, 'font'), selector).toBeUndefined();
      }
    });

    test('nothing is under 16 px but the labels the room declares, each with its reason', () => {
      const under = sizes.filter(({ size }) => SCALE[size] < 16);
      expect(under).toEqual(EXCEPTIONS.map(({ selector, size }) => ({ selector, size })));
      for (const { why } of EXCEPTIONS) expect(why).not.toBe('');
    });

    test('nothing is under 12 px', () => {
      for (const { selector, size } of sizes) {
        expect(SCALE[size], selector).toBeGreaterThanOrEqual(12);
      }
    });
  });
});
