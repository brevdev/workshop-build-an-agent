import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { type ReactNode, createRef, useEffect } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { ChatMessage, SessionView } from '../../api/types';
import { boothInput, directBooth } from '../../director/booth';
import type { RoomHandle } from '../../scene/commands';
import { hasWebGL2 } from '../../scene/webgl';
import { FAKE_ANCHORS, type FakeWorld, fakeWorldFactory } from '../../test/fakeWorld';
import { config, content, idleView, newHostCard, shellMessage } from '../../test/fixtures';
import { RoomLine } from '../../test/roomLine';
import { stylesheetRules } from '../../test/stylesheets';
import { WorldFactoryContext } from '../Room3D';
import { StageInsetsContext } from './stageInsets';
import { StageRoom, type StageRoomProps } from './StageRoom';

vi.mock('../../scene/webgl', () => ({
  hasWebGL2: vi.fn(() => false),
  softwareOnly: vi.fn(() => false),
}));

// The room's words, which a test can have throw as they are drawn.
const words = vi.hoisted(() => ({ broken: null as Error | null }));
vi.mock('../Room3D/BoothWords', async (original) => {
  const real = await original<typeof import('../Room3D/BoothWords')>();
  return {
    ...real,
    BoothWords: (props: Parameters<typeof real.BoothWords>[0]) => {
      if (words.broken !== null) throw words.broken;
      return real.BoothWords(props);
    },
  };
});

// The flat room, and the director's reading of the session, which StageRoom does for both
// rooms: each can be made to throw as it is drawn. The flat room can also be made to throw
// after it is drawn, in an effect of its own, passive or layout, each time one runs; `mounts`
// counts the times it was put on the page.
const flat = vi.hoisted(() => ({
  broken: null as Error | null,
  effect: null as Error | null,
  layout: null as Error | null,
  mounts: 0,
}));
vi.mock('../BoothRoom2D', async (original) => {
  const real = await original<typeof import('../BoothRoom2D')>();
  const react = await import('react');
  function BoothRoom2D(props: Parameters<typeof real.BoothRoom2D>[0]) {
    react.useEffect(() => {
      flat.mounts += 1;
    }, []);
    react.useEffect(() => {
      if (flat.effect !== null) throw flat.effect;
    });
    react.useLayoutEffect(() => {
      if (flat.layout !== null) throw flat.layout;
    });
    if (flat.broken !== null) throw flat.broken;
    return real.BoothRoom2D(props);
  }
  return { ...real, BoothRoom2D };
});
const reading = vi.hoisted(() => ({ broken: null as Error | null }));
vi.mock('../../director/booth', async (original) => {
  const real = await original<typeof import('../../director/booth')>();
  return {
    ...real,
    boothInput: (args: Parameters<typeof real.boothInput>[0]) => {
      if (reading.broken !== null) throw reading.broken;
      return real.boothInput(args);
    },
  };
});

beforeEach(() => {
  vi.mocked(hasWebGL2).mockReturnValue(false);
});

afterEach(() => {
  words.broken = null;
  flat.broken = null;
  flat.effect = null;
  flat.layout = null;
  flat.mounts = 0;
  reading.broken = null;
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
});

// The stage's insets at 1366 × 768, as StageLayout provides them.
const INSETS = { left: 376, right: 349, top: 132, bottom: 72 };

// Lightning with Weather and GovInfo, on the builder.
const BUILDER: SessionView = {
  ...idleView,
  flow: 'asyougo',
  phase: 'act1.tools',
  selection: { seats: { efficient: 'lightning', capable: null }, tools: ['weather', 'govinfo'] },
};

const MODEL_PLATE = 'host.openshell.internal:8000';
const WEATHER_PLATE = 'api.open-meteo.com:443';

// The agent in its sandbox, every piece in.
const RUN: SessionView = {
  ...BUILDER,
  phase: 'act2.run',
  sandbox: {
    ...BUILDER.sandbox,
    name: 'sb-e35a31a1',
    status: 'ready',
    pieces: ['sandbox', 'inference', 'tools', 'provider', 'approvals'],
    piece_endpoints: { inference: [MODEL_PLATE], tools: [WEATHER_PLATE] },
  },
};

const BASE: StageRoomProps = { view: BUILDER, config, content, mode: 'build' };

type Shown = {
  world(): FakeWorld | undefined;
  update(next: Partial<StageRoomProps>): Promise<void>;
  unmount(): void;
};

// The stage's room, on a stage that provides its insets, with a factory of fake worlds for the
// 3D room; `beside` stands next to it on the page, as the chat does.
async function show(props: Partial<StageRoomProps> = {}, beside: ReactNode = null): Promise<Shown> {
  const made = fakeWorldFactory();
  let current: StageRoomProps = { ...BASE, ...props };
  const tree = () => (
    <StageInsetsContext value={INSETS}>
      <WorldFactoryContext value={made.factory}>
        <StageRoom {...current} />
        {beside}
      </WorldFactoryContext>
    </StageInsetsContext>
  );
  const shown = render(tree());
  await act(async () => {});
  return {
    world: () => made.worlds.at(-1),
    async update(next) {
      current = { ...current, ...next };
      shown.rerender(tree());
      await act(async () => {});
    },
    unmount: shown.unmount,
  };
}

const room = () => screen.getByRole('group', { name: 'The room' });

describe('StageRoom', () => {
  test('StageRoom falls back to the flat room without WebGL', async () => {
    const onSelectPiece = vi.fn();
    const shown = await show({
      view: RUN,
      mode: 'pieces',
      selectedPiece: 'provider',
      onSelectPiece,
      approvalCard: <p>A request is waiting at the door</p>,
    });
    // No world is asked for; the flat room stands in the stage's room, with the same state.
    expect(shown.world()).toBeUndefined();
    expect(room()).toHaveClass('booth2d');
    expect(room().querySelector('canvas')).toBeNull();
    for (const name of ['Your agent', 'Weather station', 'GovInfo', 'records']) {
      expect(within(room()).getByRole('img', { name })).toBeInTheDocument();
    }
    // The Spark is the inference policy's, which is in: a button, as the pieces' own things,
    // the Gateway, which comes with the sandbox, among them.
    const buttons = [
      'Sandbox',
      'The door',
      'Gateway',
      'DGX Spark',
      'Provider safe',
      'You decide at the door',
    ];
    for (const name of buttons) {
      expect(within(room()).getByRole('button', { name })).toBeInTheDocument();
    }
    // It keeps clear of the stage's panels, as the 3D room's camera does.
    expect(room()).toHaveStyle({
      paddingLeft: '376px',
      paddingRight: '349px',
      paddingTop: '132px',
    });
    // The same clicks: a model's plate is the inference policy's, a tool's the tools' own, and
    // the piece whose explainer is open says so.
    fireEvent.click(within(room()).getByRole('button', { name: MODEL_PLATE }));
    expect(onSelectPiece).toHaveBeenLastCalledWith('inference');
    fireEvent.click(within(room()).getByRole('button', { name: WEATHER_PLATE }));
    expect(onSelectPiece).toHaveBeenLastCalledWith('tools');
    expect(within(room()).getByRole('button', { name: 'Provider safe' })).toHaveAttribute(
      'aria-current',
      'true',
    );
    // And the card at its door.
    expect(room().querySelector('.booth2d-dock')).toHaveTextContent(
      'A request is waiting at the door',
    );
  });

  test('StageRoom forwards floorAt', async () => {
    // The 3D room's handle is the stage's: the floor under a point of the page, as the world
    // answers it.
    vi.mocked(hasWebGL2).mockReturnValue(true);
    const handle = createRef<RoomHandle>();
    const shown = await show({ ref: handle });
    const world = shown.world()!;
    const canvas = room().querySelector('canvas')!;
    canvas.getBoundingClientRect = () =>
      ({ left: 0, top: 0, width: 1366, height: 768, right: 1366, bottom: 768 }) as DOMRect;
    world.floor = { x: 1.2, z: -0.5 };
    expect(handle.current!.floorAt(700, 400)).toEqual({ x: 1.2, z: -0.5 });
    expect(world.floorAsks).toEqual([{ x: 700, y: 400 }]);
    shown.unmount();

    // The flat room, in its place, answers the same handle from its own plan.
    vi.mocked(hasWebGL2).mockReturnValue(false);
    const flat = createRef<RoomHandle>();
    await show({ ref: flat });
    const plan = room().querySelector('.booth2d-plan')!;
    const box = { left: 0, top: 0, width: 970, height: 855 };
    plan.getBoundingClientRect = () => box as DOMRect;
    // The middle of the plan is over the floor; its corner is not.
    expect(flat.current!.floorAt(485, 400)).toMatchObject({ x: expect.any(Number) });
    expect(flat.current!.floorAt(2, 2)).toBeNull();
  });

  test('the 3D room is directed from the session, in the free part of the stage', async () => {
    vi.mocked(hasWebGL2).mockReturnValue(true);
    const onDragTool = vi.fn();
    const shown = await show({ arriving: true, ring: 'easel', onDragTool });
    const world = shown.world()!;
    expect(room()).toHaveClass('room3d', 'booth-words');
    const first = boothInput({
      view: BUILDER,
      config,
      mode: 'build',
      arriving: true,
      ring: 'easel',
    });
    expect(world.applied).toEqual([directBooth(null, first)]);
    expect(world.applied[0].map((command) => command.kind)).toEqual([
      'boothSync',
      'arrive',
      'ring',
    ]);
    expect(world.insets).toEqual(INSETS);
    expect(world.lookEnabled).toBe(true);
    expect(world.options.still).toBe(false);

    // A tool dragged in the room reaches the stage; the ring follows the tool held over the floor.
    world.options.onDragTool?.('weather', 'end', false);
    expect(onDragTool).toHaveBeenCalledExactlyOnceWith('weather', 'end', false);
    await shown.update({ ring: null });
    expect(world.applied.at(-1)).toEqual([{ kind: 'ring', tool: null }]);

    // Switchyard brought in comes in, in sight; and the look is off while the chat is wide.
    const two = {
      ...BUILDER,
      selection: {
        ...BUILDER.selection,
        seats: { efficient: 'lightning', capable: 'claude_opus' },
      },
    };
    await shown.update({ view: two });
    await shown.update({ switchyard: true, lookEnabled: false });
    expect(world.applied.at(-1)).toEqual([{ kind: 'appear', object: 'switchyard' }]);
    expect(world.lookEnabled).toBe(false);

    // A render with nothing new of the session tells the world nothing.
    const told = world.applied.length;
    await shown.update({ selectedPiece: null });
    expect(world.applied).toHaveLength(told);
  });

  test("a tap on a piece's thing in the scene opens its explainer", async () => {
    vi.mocked(hasWebGL2).mockReturnValue(true);
    const onSelectPiece = vi.fn();
    const shown = await show({ view: RUN, mode: 'pieces', onSelectPiece });
    shown.world()!.picked = { kind: 'object', id: 'lamp' };
    fireEvent.click(room().querySelector('canvas')!, { detail: 1 });
    expect(onSelectPiece).toHaveBeenCalledExactlyOnceWith('approvals');
  });

  test('the robot says its line in both rooms: the agent with no shell, then the one in the sandbox', async () => {
    const asked = (target: 'twin' | 'shell'): ChatMessage => ({
      ...shellMessage(`ask-${target}`, 'user', null, 'Hi! What can you do?'),
      target,
      status: 'streaming',
    });
    // With no shell, the twin's run is the agent's.
    const met = { ...BUILDER, phase: 'act1.unshielded' as const };
    const shown = await show({ view: met, mode: 'meet' });
    expect(within(room()).getByRole('status')).toBeEmptyDOMElement();
    await shown.update({ view: { ...met, transcripts: { twin: [asked('twin')], shell: [] } } });
    expect(within(room()).getByRole('status')).toHaveTextContent('Thinking…');
    shown.unmount();

    // In the sandbox the twin's old run says nothing more: the shell's is the agent's.
    const boxed = { ...RUN, transcripts: { twin: [asked('twin')], shell: [] } };
    const later = await show({ view: boxed, mode: 'pieces' });
    expect(within(room()).getByRole('status')).toBeEmptyDOMElement();
    await later.update({ view: { ...boxed, transcripts: { twin: [], shell: [asked('shell')] } } });
    expect(within(room()).getByRole('status')).toHaveTextContent('Thinking…');
    later.unmount();

    vi.mocked(hasWebGL2).mockReturnValue(true);
    const three = await show({ view: met, mode: 'meet' });
    await three.update({ view: { ...met, transcripts: { twin: [asked('twin')], shell: [] } } });
    expect(room().querySelector('.booth-bubble')).toHaveTextContent('Thinking…');
  });

  test("the take-home's still is settled and takes no hands, in either room", async () => {
    const onSelectPiece = vi.fn();
    const still = { view: { ...RUN, phase: 'act3.export' as const }, mode: 'frozen' as const };
    const flat = await show({ ...still, onSelectPiece, arriving: true });
    // Every piece's thing is a picture: nothing is a button.
    expect(within(room()).queryAllByRole('button')).toEqual([]);
    expect(within(room()).getByRole('img', { name: 'Provider safe' })).toBeInTheDocument();
    flat.unmount();

    vi.mocked(hasWebGL2).mockReturnValue(true);
    const shown = await show({ ...still, onSelectPiece, arriving: true });
    const world = shown.world()!;
    expect(world.options.still).toBe(true);
    expect(world.applied).toEqual([
      [{ kind: 'boothSync', state: boothInput({ ...still, config }).state }],
    ]);
    world.picked = { kind: 'object', id: 'safe' };
    fireEvent.click(room().querySelector('canvas')!, { detail: 1 });
    expect(onSelectPiece).not.toHaveBeenCalled();
    expect(within(room()).queryAllByRole('button')).toEqual([]);
  });

  test("the take-home's still decides Switchyard from the session: an agent built on two models has it", async () => {
    const still = { ...RUN, phase: 'act3.export' as const };
    const two = {
      ...still,
      selection: { ...still.selection, seats: { efficient: 'lightning', capable: 'claude_opus' } },
    };
    // The flat still: nobody tells it, as the stage tells its room.
    const flat = await show({ view: two, mode: 'frozen' });
    expect(within(room()).getByRole('img', { name: 'NVIDIA Switchyard' })).toBeInTheDocument();
    await flat.update({ view: still });
    expect(within(room()).queryByRole('img', { name: 'NVIDIA Switchyard' })).toBeNull();
    // The capable model alone is one model: nothing for Switchyard to choose between.
    const capable = { ...still.selection, seats: { efficient: null, capable: 'claude_opus' } };
    await flat.update({ view: { ...still, selection: capable } });
    expect(within(room()).queryByRole('img', { name: 'NVIDIA Switchyard' })).toBeNull();
    flat.unmount();
    // On the stage the stage says: the builder's Switchyard is brought in by hand.
    const live = await show({ view: { ...two, phase: 'act2.run' }, mode: 'pieces' });
    expect(within(room()).queryByRole('img', { name: 'NVIDIA Switchyard' })).toBeNull();
    live.unmount();
    // The 3D still is told the same state.
    vi.mocked(hasWebGL2).mockReturnValue(true);
    const scene = await show({ view: two, mode: 'frozen' });
    expect(scene.world()!.applied[0]).toEqual([
      { kind: 'boothSync', state: expect.objectContaining({ switchyard: true }) },
    ]);
  });

  test("the flat room is told it is the take-home's still, and is no still on the stage", async () => {
    const flat = await show({ view: { ...RUN, phase: 'act3.export' }, mode: 'frozen' });
    expect(room()).toHaveClass('booth2d', 'still');
    flat.unmount();
    await show({ view: RUN, mode: 'pieces' });
    expect(room()).not.toHaveClass('still');
  });

  test.each([
    ['the flat room', false],
    ['the 3D room', true],
  ])(
    "in %s the take-home's still says nothing, shows no door card, and lights no amber lamp",
    async (_, webgl) => {
      vi.mocked(hasWebGL2).mockReturnValue(webgl);
      const asked: ChatMessage = {
        ...shellMessage('ask', 'user', null, 'Hi! What can you do?'),
        status: 'streaming',
      };
      // A turn under way and a request at the door, as the session may be left.
      const busy = {
        ...RUN,
        pending: [newHostCard],
        transcripts: { twin: [], shell: [asked] },
      };
      const card = <p>Let it reach GitHub?</p>;
      // Live, the room says the agent's line and shows the card at its door.
      const live = await show({ view: busy, mode: 'pieces', approvalCard: card });
      expect(room()).toHaveTextContent('Thinking…');
      expect(room()).toHaveTextContent('Let it reach GitHub?');
      live.unmount();

      const still = await show({
        view: { ...busy, phase: 'act3.export' },
        mode: 'frozen',
        approvalCard: card,
      });
      expect(room()).not.toHaveTextContent('Thinking…');
      expect(room()).not.toHaveTextContent('Let it reach GitHub?');
      expect(room().querySelector('.room3d-card, .booth2d-dock')).toBeNull();
      // Its lamp is lit and idle: an amber one would frame the still on the door.
      expect(room()).not.toHaveTextContent('A request is waiting at the door');
      if (webgl) {
        expect(still.world()!.applied).toHaveLength(1);
        expect(still.world()!.applied[0]).toEqual([
          { kind: 'boothSync', state: expect.objectContaining({ lamp: 'idle' }) },
        ]);
      }
    },
  );

  test.each([
    ['the flat room', false],
    ['the 3D room', true],
  ])(
    'in %s a card that comes takes no focus from the chat, and one that goes moves none',
    async (_, webgl) => {
      vi.mocked(hasWebGL2).mockReturnValue(webgl);
      const card = (
        <section>
          <button type="button">Approve</button>
        </section>
      );
      const shown = await show({ view: RUN, mode: 'pieces', approvalCard: null }, <textarea />);
      const chat = screen.getByRole('textbox');
      chat.focus();
      await shown.update({ view: { ...RUN, pending: [newHostCard] }, approvalCard: card });
      expect(within(room()).getByRole('button', { name: 'Approve' })).toBeInTheDocument();
      expect(chat).toHaveFocus();
      await shown.update({ view: RUN, approvalCard: null });
      expect(within(room()).queryByRole('button', { name: 'Approve' })).toBeNull();
      expect(chat).toHaveFocus();
    },
  );
});

describe('a refusal in the stage’s room', () => {
  const payroll = {
    id: 'f1',
    layer: 'filesystem' as const,
    sentence: 'Filesystem policy: the agent tried to use the payroll file.',
    replay_card: null,
    run: 1,
    model: null,
    event: {
      ts: 1793311800,
      kind: 'denied' as const,
      layer: 'filesystem' as const,
      binary: null,
      pid: null,
      host: null,
      port: null,
      method: null,
      url: null,
      path: '/srv/company-records/payroll.csv',
      policy: null,
      engine: null,
      version: null,
      rule: null,
      detail: null,
      message: '',
      raw: '',
    },
  };

  test('both rooms pin the same words at the same thing', async () => {
    const line = "the sandbox's file rules kept the agent out";
    // The flat room.
    const flat = await show({ view: RUN, mode: 'pieces' });
    expect(room()).toHaveClass('booth2d');
    await flat.update({ view: { ...RUN, feed: [payroll] } });
    const said = room().querySelector('.booth2d-refusal');
    expect(said).toHaveTextContent(line);
    expect(said?.closest('[data-thing]')).toHaveAttribute('data-thing', 'records');
    flat.unmount();
    // The 3D room.
    vi.mocked(hasWebGL2).mockReturnValue(true);
    const scene = await show({ view: RUN, mode: 'pieces' });
    expect(room()).toHaveClass('room3d');
    // The scene says where the records stand.
    const records = { x: 620, y: 470, visible: true };
    act(() => scene.world()!.options.onAnchors({ ...FAKE_ANCHORS, objects: { records } }));
    await scene.update({ view: { ...RUN, feed: [payroll] } });
    const pinned = room().querySelector('.booth-refusal');
    expect(pinned).toHaveTextContent(line);
    expect(pinned).toHaveAttribute('data-thing', 'records');
  });

  test('the take-home’s still pins none', async () => {
    const shown = await show({ view: RUN, mode: 'frozen' });
    await shown.update({ view: { ...RUN, feed: [payroll] } });
    expect(room().querySelector('.booth2d-refusal')).toBeNull();
  });
});

// Nothing above the stage catches what the room throws as it is drawn: without a net of the
// room's own, a throw in its words would unmount the whole page.
describe('a net under the stage’s room', () => {
  test('words that throw as they are drawn give way to the flat room, with the session’s state and the card', async () => {
    vi.mocked(hasWebGL2).mockReturnValue(true);
    const said = vi.spyOn(console, 'error').mockImplementation(() => {});
    const onSelectPiece = vi.fn();
    const shown = await show(
      {
        view: RUN,
        mode: 'pieces',
        onSelectPiece,
        approvalCard: <button type="button">Approve</button>,
      },
      <RoomLine />,
    );
    expect(room()).toHaveClass('room3d');
    words.broken = new Error('no word for it');
    await shown.update({ view: { ...RUN, seq: RUN.seq + 1 } });
    // The page stays, and the flat room stands in the stage's room, with the same state.
    expect(room()).toHaveClass('booth2d');
    expect(within(room()).getByRole('button', { name: 'You decide at the door' })).toBeVisible();
    // The card is there to use, and the room's things take their clicks.
    expect(within(room()).getByRole('button', { name: 'Approve' })).toBeInTheDocument();
    fireEvent.click(within(room()).getByRole('button', { name: 'Provider safe' }));
    expect(onSelectPiece).toHaveBeenCalledWith('provider');
    // The room's line says why (the demo's presenter's Health panel showed it; RoomLine), and
    // the console says it with the error itself.
    expect(
      screen.getByText(
        '3D room: off, drawing the flat room (the room stopped on an error: no word for it)',
      ),
    ).toBeInTheDocument();
    expect(said.mock.calls.some((call) => call.includes(words.broken))).toBe(true);
    // The flat room stays, whatever the session does next.
    words.broken = null;
    await shown.update({ view: { ...RUN, seq: RUN.seq + 2 } });
    expect(room()).toHaveClass('booth2d');
  });
});

describe('the tests’ own console', () => {
  test('is the page’s own again after the tests that silenced it, whether they passed or not', () => {
    expect(vi.isMockFunction(console.error)).toBe(false);
  });
});

// The net has a floor. The flat room is the 3D room's fallback, and what StageRoom works out of
// the session is for both: a throw in either would still empty the page. Under both there is a
// net whose fallback is nothing that can throw: an empty room, and a line for the presenter.
describe('the floor under the net', () => {
  const beside = (
    <>
      <RoomLine />
      <button type="button">Send</button>
    </>
  );
  const off = () => document.querySelector<HTMLElement>('.stage-room-off');
  const health = (why: string) =>
    screen.getByText(`3D room: off, no room drawn (it stopped on an error: ${why})`);

  test('the flat room throws where it is what is drawn: an empty room stands, and the page stays', async () => {
    const said = vi.spyOn(console, 'error').mockImplementation(() => {});
    const shown = await show({ view: RUN, mode: 'pieces' }, beside);
    expect(room()).toHaveClass('booth2d');
    flat.broken = new Error('the plan has no door');
    await shown.update({ view: { ...RUN, seq: RUN.seq + 1 } });
    // The page stays: what stands beside the room is there, and the room is an empty box.
    expect(screen.getByRole('button', { name: 'Send' })).toBeInTheDocument();
    expect(off()).toBeInTheDocument();
    expect(off()).toBeEmptyDOMElement();
    expect(room()).toBe(off());
    expect(health('the plan has no door')).toBeInTheDocument();
    expect(said.mock.calls.some((call) => call.includes(flat.broken))).toBe(true);
    // It is inert, and stays: nothing of the session is drawn in it again, sound or not.
    flat.broken = null;
    await shown.update({ view: { ...RUN, seq: RUN.seq + 2 } });
    expect(off()).toBeEmptyDOMElement();
    expect(screen.getByRole('button', { name: 'Send' })).toBeInTheDocument();
  });

  test('what StageRoom reads of the session for both rooms throws: the same, with the 3D room up or the flat one', async () => {
    for (const webgl of [true, false]) {
      vi.mocked(hasWebGL2).mockReturnValue(webgl);
      vi.spyOn(console, 'error').mockImplementation(() => {});
      const shown = await show({ view: RUN, mode: 'pieces' }, beside);
      expect(room()).toHaveClass(webgl ? 'room3d' : 'booth2d');
      reading.broken = new Error('no state for this view');
      await shown.update({ view: { ...RUN, seq: RUN.seq + 1 } });
      expect(screen.getByRole('button', { name: 'Send' })).toBeInTheDocument();
      expect(off()).toBeEmptyDOMElement();
      expect(health('no state for this view')).toBeInTheDocument();
      reading.broken = null;
      shown.unmount();
    }
  });

  test('both rooms throw, the 3D room’s words and then the flat room: the empty room, once, with no loop', async () => {
    vi.mocked(hasWebGL2).mockReturnValue(true);
    const said = vi.spyOn(console, 'error').mockImplementation(() => {});
    const shown = await show({ view: RUN, mode: 'pieces' }, beside);
    expect(room()).toHaveClass('room3d');
    words.broken = new Error('no word for it');
    flat.broken = new Error('the plan has no door');
    await shown.update({ view: { ...RUN, seq: RUN.seq + 1 } });
    expect(screen.getByRole('button', { name: 'Send' })).toBeInTheDocument();
    expect(off()).toBeEmptyDOMElement();
    expect(health('the plan has no door')).toBeInTheDocument();
    // Each error is said, and the room is not tried again and again: a handful of lines, and
    // none more as the session goes on.
    const lines = said.mock.calls.length;
    expect(lines).toBeGreaterThan(0);
    expect(lines).toBeLessThan(12);
    await shown.update({ view: { ...RUN, seq: RUN.seq + 2 } });
    await shown.update({ view: { ...RUN, seq: RUN.seq + 3 } });
    expect(said.mock.calls.length).toBe(lines);
    expect(off()).toBeEmptyDOMElement();
  });

  // An effect's throw is caught after the room is on the page: the net puts the flat room in
  // the broken room's place, and where that is the flat room itself, its effect throws again.
  // A net that drew it anew on every catch would go round until React gave up, and the page
  // would stand frozen.
  test.each(['effect', 'layout'] as const)(
    'the flat room throws in an %s of its own, each time it is drawn: it is drawn once more and no more, and the empty room stands',
    async (when) => {
      const said = vi.spyOn(console, 'error').mockImplementation(() => {});
      const shown = await show({ view: RUN, mode: 'pieces' }, beside);
      expect(room()).toHaveClass('booth2d');
      expect(flat.mounts).toBe(1);
      flat[when] = new Error('the plan was not measured');
      await shown.update({ view: { ...RUN, seq: RUN.seq + 1 } });
      // The page stays, with an empty room, and says why.
      expect(screen.getByRole('button', { name: 'Send' })).toBeInTheDocument();
      expect(off()).toBeEmptyDOMElement();
      expect(health('the plan was not measured')).toBeInTheDocument();
      // The net tried the flat room once in the broken one's place, and the floor took it.
      expect(flat.mounts).toBeLessThanOrEqual(2);
      // And the page is not frozen: it goes on drawing what the session brings.
      const lines = said.mock.calls.length;
      await shown.update({ view: { ...RUN, seq: RUN.seq + 2 } });
      await shown.update({ view: { ...RUN, seq: RUN.seq + 3 } });
      expect(said.mock.calls.length).toBe(lines);
      expect(off()).toBeEmptyDOMElement();
      expect(flat.mounts).toBeLessThanOrEqual(2);
    },
  );

  test('the 3D room’s words throw, and the flat room that takes their place throws in an effect: the empty room, with no loop', async () => {
    vi.mocked(hasWebGL2).mockReturnValue(true);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const shown = await show({ view: RUN, mode: 'pieces' }, beside);
    expect(room()).toHaveClass('room3d');
    words.broken = new Error('no word for it');
    flat.effect = new Error('the plan was not measured');
    await shown.update({ view: { ...RUN, seq: RUN.seq + 1 } });
    expect(screen.getByRole('button', { name: 'Send' })).toBeInTheDocument();
    expect(off()).toBeEmptyDOMElement();
    expect(health('the plan was not measured')).toBeInTheDocument();
    expect(flat.mounts).toBeLessThanOrEqual(2);
  });

  // The door's card, which either room draws, with an effect that a test can have throw.
  const card = { effect: null as Error | null, mounts: 0 };
  function Card({ onApprove }: { onApprove?: () => void }) {
    useEffect(() => {
      card.mounts += 1;
    }, []);
    useEffect(() => {
      if (card.effect !== null) throw card.effect;
    });
    return (
      <div>
        <button type="button" onClick={onApprove}>
          Approve
        </button>
        <button type="button">Reject</button>
      </div>
    );
  }
  afterEach(() => {
    card.effect = null;
    card.mounts = 0;
  });

  test('the door’s card throws in an effect of its own, in whichever room draws it: the page stays, with no room and no card, and no loop', async () => {
    for (const webgl of [true, false]) {
      vi.mocked(hasWebGL2).mockReturnValue(webgl);
      vi.spyOn(console, 'error').mockImplementation(() => {});
      card.mounts = 0;
      const shown = await show({ view: RUN, mode: 'pieces', approvalCard: <Card /> }, beside);
      expect(room()).toHaveClass(webgl ? 'room3d' : 'booth2d');
      expect(within(room()).getByRole('button', { name: 'Approve' })).toBeInTheDocument();
      card.effect = new Error('the card lost its timer');
      // The stage hands the card anew with each view, and the card is drawn again.
      await shown.update({ view: { ...RUN, seq: RUN.seq + 1 }, approvalCard: <Card /> });
      // The 3D room gave way to the flat one, the flat one to the floor, and the floor's own
      // card to nothing: each drew the card once, and none again.
      expect(screen.getByRole('button', { name: 'Send' })).toBeInTheDocument();
      expect(off()).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();
      expect(health('the card lost its timer')).toBeInTheDocument();
      expect(card.mounts).toBeLessThanOrEqual(4);
      const mounts = card.mounts;
      await shown.update({ view: { ...RUN, seq: RUN.seq + 2 }, approvalCard: <Card /> });
      expect(card.mounts).toBe(mounts);
      expect(screen.getByRole('button', { name: 'Send' })).toBeInTheDocument();
      card.effect = null;
      shown.unmount();
    }
  });

  test('with the floor down the door can still be answered: its card stands in the empty room, under a net of its own', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const onApprove = vi.fn();
    const shown = await show(
      {
        view: { ...RUN, pending: [newHostCard] },
        mode: 'pieces',
        approvalCard: <Card onApprove={onApprove} />,
      },
      beside,
    );
    flat.broken = new Error('the plan has no door');
    await shown.update({ view: { ...RUN, pending: [newHostCard], seq: RUN.seq + 1 } });
    // No room, and the request that waits is still the visitor's to decide.
    expect(off()).toBeInTheDocument();
    expect(off()?.querySelector('.booth2d, .room3d')).toBeNull();
    expect(within(off()!).getByRole('button', { name: 'Reject' })).toBeInTheDocument();
    fireEvent.click(within(off()!).getByRole('button', { name: 'Approve' }));
    expect(onApprove).toHaveBeenCalledTimes(1);
    // The card is drawn as the session has it: a card that goes leaves an empty room.
    await shown.update({ approvalCard: null });
    expect(off()).toBeEmptyDOMElement();
  });

  test('the floor’s card is on the door’s layer, takes the pointer, and leaves no box when it shows nothing', () => {
    const rules = stylesheetRules('./StageRoom.css', import.meta.url);
    const body = (selector: string) => rules.find((each) => each.selector === selector)?.body ?? '';
    // The empty room takes no press from what lies behind or beside it; its card does.
    expect(body('.stage-room-off')).toMatch(/pointer-events:\s*none/);
    expect(body('.stage-room-off-card')).toMatch(/z-index:\s*var\(--stage-layer-door/);
    expect(body('.stage-room-off-card > *')).toMatch(/pointer-events:\s*auto/);
    expect(body('.stage-room-off-card:empty')).toMatch(/display:\s*none/);
  });

  test('the take-home’s still has no door to answer: its floor is empty', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    flat.broken = new Error('the plan has no door');
    await show({ view: RUN, mode: 'frozen', approvalCard: <Card /> }, beside);
    expect(off()).toBeEmptyDOMElement();
  });

  test('a new stage has its room again', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const shown = await show({ view: RUN, mode: 'pieces' }, beside);
    flat.broken = new Error('the plan has no door');
    await shown.update({ view: { ...RUN, seq: RUN.seq + 1 } });
    expect(off()).toBeInTheDocument();
    shown.unmount();
    flat.broken = null;
    // The stage is the session's (screens/Screen.tsx keys it by the session's id): the next
    // visitor's is another, with a room of its own.
    await show({ view: RUN, mode: 'pieces' }, beside);
    expect(room()).toHaveClass('booth2d');
    expect(off()).toBeNull();
  });
});

describe('the flat room on the stage', () => {
  // The flat room's stylesheet, beside the room.
  const rules = stylesheetRules('../BoothRoom2D/BoothRoom2D.css', import.meta.url);
  const z = (selector: string) => {
    const found = rules.find((each) => each.selector === selector);
    return Number(/\bz-index:\s*(\d+)/.exec(found?.body ?? '')?.[1] ?? Number.NaN);
  };

  test('a thing with the keyboard’s focus stands over the docked card, so that its ring is seen', () => {
    const focused = ".booth2d-thing:not([data-thing='glass']):focus-visible";
    expect(z(focused)).toBeGreaterThan(z('.booth2d-dock'));
    // Not the glass, which is the whole room: over the card it would take the pointer from it.
    const raised = rules.filter(
      ({ selector, body }) => selector.includes(':focus-visible') && /z-index/.test(body),
    );
    expect(raised.map(({ selector }) => selector)).toEqual([focused]);
  });
});
