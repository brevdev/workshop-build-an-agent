import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { createRef, type ReactNode, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { SnapshotsContext } from '../../api/stream';
import type { ChatMessage, SessionView } from '../../api/types';
import { type BoothInput, boothInput, directBooth } from '../../director/booth';
import { setCalmMotion } from '../../hooks/useCalmMotion';
import { FINGER_PX, TOUCHED } from '../../a11y/touch';
import { QUALITY_START } from '../../scene/engine/quality';
import { hasWebGL2, softwareOnly } from '../../scene/webgl';
import type { RoomHandle } from '../../scene';
import { FAKE_ANCHORS, type FakeWorld, fakeWorldFactory } from '../../test/fakeWorld';
import { config, idleView, newHostCard } from '../../test/fixtures';
import { RoomLine } from '../../test/roomLine';
import type { BoothRoom3DProps } from './Room3D';
import { RoomView } from './RoomView';
import { type WorldFactory, WorldFactoryContext } from './worldFactory';

vi.mock('../../scene/webgl', () => ({
  hasWebGL2: vi.fn(() => true),
  softwareOnly: vi.fn(() => false),
}));

// The room's own director, which a test can have throw.
vi.mock('../../director/booth', async (original) => {
  const real = await original<typeof import('../../director/booth')>();
  return { ...real, directBooth: vi.fn(real.directBooth) };
});

// jsdom applies no stylesheet, and vitest hands a test every CSS import as an empty string, so the
// room's stylesheet is read from disk, beside this test.
const fs = await vi.importActual<{ readFileSync(path: string, encoding: 'utf8'): string }>(
  'node:fs',
);

// The declarations of Room3D.css's rule for `selector`, at the start of a line.
function rule(selector: string): string {
  const here = expect.getState().testPath ?? '';
  const css = fs.readFileSync(here.replace(/Room3D\.test\.tsx$/, 'Room3D.css'), 'utf8');
  const at = css.indexOf(`\n${selector} {`);
  if (at === -1) throw new Error(`Room3D.css has no rule for ${selector}`);
  return css.slice(at, css.indexOf('}', at));
}

// jsdom lays nothing out. As a browser's ResizeObserver would once they are laid out, the room's
// box is `room` (800 × 600 unless a test says), and the approval card is CARD, the size the door's
// card is in a browser, with a request's facts, Approve and Reject.
const CARD = { w: 360, h: 400 };
const ROOM = { w: 800, h: 600 };
let room = ROOM;
const observers = new Set<FakeResizeObserver>();

class FakeResizeObserver {
  callback: ResizeObserverCallback;
  targets: Element[] = [];

  constructor(callback: ResizeObserverCallback) {
    this.callback = callback;
    observers.add(this);
  }

  observe(target: Element) {
    this.targets.push(target);
    this.report(target);
  }

  unobserve() {}

  disconnect() {
    observers.delete(this);
  }

  report(target: Element) {
    const size = target.classList.contains('room3d-card') ? CARD : room;
    const entry = { target, contentRect: { width: size.w, height: size.h } };
    this.callback([entry as unknown as ResizeObserverEntry], this as unknown as ResizeObserver);
  }
}

// The room's box takes a new size, and every observer hears of it.
function resizeRoom(size: { w: number; h: number }) {
  room = size;
  for (const observer of observers) for (const target of observer.targets) observer.report(target);
}

beforeEach(() => {
  vi.mocked(hasWebGL2).mockReturnValue(true);
  vi.mocked(softwareOnly).mockReturnValue(false);
  room = ROOM;
  observers.clear();
  vi.stubGlobal('ResizeObserver', FakeResizeObserver);
});

afterEach(() => {
  vi.unstubAllGlobals();
  // The console a test silenced is the page's own again, whether the test passed or not.
  vi.restoreAllMocks();
  localStorage.clear();
  sessionStorage.clear();
  history.replaceState(null, '', '/');
});

// The next attendee's session, as after "Start over".
const NEXT_SESSION = '9b1f0c3e5a7d4e2f8c6b4a2d0e8f6c4a';

// The room, as the stage draws it: the five-piece flow's session, told by its director.
const BOOTH_VIEW: SessionView = {
  ...idleView,
  flow: 'asyougo',
  phase: 'act1.tools',
  selection: { seats: { efficient: 'nemotron_local', capable: null }, tools: ['weather', 'govinfo'] },
};

// The agent in its sandbox, with these pieces in.
function boxed(pieces: SessionView['sandbox']['pieces'], change: Partial<SessionView> = {}) {
  return {
    ...BOOTH_VIEW,
    phase: 'act2.run' as const,
    sandbox: {
      ...BOOTH_VIEW.sandbox,
      name: 'sb-e35a31a1',
      status: 'ready' as const,
      pieces,
      piece_endpoints: pieces.includes('inference')
        ? { inference: ['host.openshell.internal:8000'] }
        : {},
    },
    ...change,
  };
}

function booth(
  view: SessionView,
  mode: BoothInput['mode'] = view.phase === 'act1.tools' ? 'build' : 'pieces',
  arriving = false,
): BoothInput {
  return boothInput({ view, config, mode, arriving });
}

// The builder's room, Local with Weather and GovInfo in it.
const BUILDER = booth(BOOTH_VIEW);

// The room as a screen hands it over, with nothing said in it.
const BASE: BoothRoom3DProps = { label: 'The room', input: BUILDER, bubble: null };

type Shown = {
  worlds: FakeWorld[];
  world(): FakeWorld;
  update(next: Partial<BoothRoom3DProps>, snapshots?: number): Promise<void>;
  unmount(): void;
};

// The room, drawn through RoomView as every screen draws it, with the flat room as its fallback and
// a factory of fake worlds, once the world is made. `beside` stands next to it, as the line in
// which the room says how it draws does (test/roomLine.tsx: the demo's presenter's Health panel
// showed that line, and is not in this client).
async function showBooth(
  props: Partial<BoothRoom3DProps> = {},
  {
    snapshots = 1,
    factory,
    beside = null,
  }: { snapshots?: number; factory?: WorldFactory; beside?: ReactNode } = {},
): Promise<Shown> {
  const made = fakeWorldFactory();
  let current: BoothRoom3DProps = { ...BASE, ...props };
  let count = snapshots;
  const tree = () => (
    <SnapshotsContext value={count}>
      <WorldFactoryContext value={factory ?? made.factory}>
        <RoomView {...current} fallback={<p>The flat room</p>} />
        {beside}
      </WorldFactoryContext>
    </SnapshotsContext>
  );
  const shown = render(tree());
  await act(async () => {});
  return {
    worlds: made.worlds,
    world: () => made.worlds[made.worlds.length - 1],
    async update(next, snapshotsNow = count) {
      current = { ...current, ...next };
      count = snapshotsNow;
      shown.rerender(tree());
      await act(async () => {});
    },
    unmount: shown.unmount,
  };
}

const boothGroup = () => screen.getByRole('group', { name: 'The room' });

describe('Room3D', () => {
  test('the canvas is drawn for the eye alone', async () => {
    await showBooth();
    // The words over it are the room for everyone else.
    expect(boothGroup().querySelector('canvas')).toHaveAttribute('aria-hidden', 'true');
  });

  test("the world draws at the room's size, and at the next", async () => {
    const shown = await showBooth();
    expect(shown.world().size).toEqual({ width: 800, height: 600 });
    act(() => resizeRoom({ w: 640, h: 480 }));
    expect(shown.world().size).toEqual({ width: 640, height: 480 });
  });

  test('the approval card comes out at the door, placed in the room as it is measured', async () => {
    const shown = await showBooth({
      input: booth(boxed(['sandbox', 'inference'], { pending: [newHostCard] })),
      approvalCard: <section aria-label="A request at the door">Approve or reject</section>,
    });
    act(() => shown.world().options.onAnchors(FAKE_ANCHORS));
    const card = within(boothGroup()).getByRole('region', { name: 'A request at the door' });
    const place = card.closest<HTMLElement>('.room3d-card')!;
    // Where it stands, in the room's box: by its left, and by its foot over the room's.
    const stands = (room = ROOM) => {
      const [x, b] = [parseFloat(place.style.left), room.h - parseFloat(place.style.bottom)];
      return { x, y: b - CARD.h, r: x + CARD.w, b };
    };
    const on = (p: { x: number; y: number }, box: ReturnType<typeof stands>) =>
      p.x > box.x && p.x < box.r && p.y > box.y && p.y < box.b;
    const spot = stands();
    expect(place).toHaveAttribute('data-side');
    // Inside the room, and clear of the robot's head, which the bubble's tail points at. So
    // large a card in so small a room has no place off the door's point too.
    expect(spot.x).toBeGreaterThanOrEqual(0);
    expect(spot.r).toBeLessThanOrEqual(ROOM.w);
    expect(spot.b).toBeLessThanOrEqual(ROOM.h);
    expect(on(FAKE_ANCHORS.robotHead, spot)).toBe(false);
    // The room's box shrinks: the card is placed again, in the room as it is now.
    const small = { w: 640, h: 480 };
    act(() => resizeRoom(small));
    const next = stands(small);
    expect(next).not.toEqual(spot);
    expect(next.x).toBeGreaterThanOrEqual(0);
    expect(next.r).toBeLessThanOrEqual(small.w);
    expect(next.b).toBeLessThanOrEqual(small.h);
  });

  test('the loading line covers the canvas alone: the approval card stands over it', () => {
    // So a card already waiting at the door as the room comes up, as after a reload, takes a click
    // while the scene still loads.
    const z = (selector: string) => Number(/\bz-index:\s*(-?\d+);/.exec(rule(selector))?.[1] ?? 0);
    expect(z('.room3d-card')).toBeGreaterThan(z('.room3d-loading'));
  });

  test('a new session applies one snapshot', async () => {
    const shown = await showBooth({ input: booth(boxed(['sandbox', 'inference'])) });
    const next = booth({ ...boxed(['sandbox']), id: NEXT_SESSION });
    await shown.update({ input: next });
    expect(shown.worlds).toHaveLength(1);
    expect(shown.world().applied.at(-1)).toEqual([{ kind: 'boothSync', state: next.state }]);
  });

  test("a reconnect's snapshot draws the room as it stands, and what comes after it is told as it happens", async () => {
    const first = booth(boxed(['sandbox']));
    const shown = await showBooth({ input: first });
    // The stream rebuilt the view from nothing: the director cannot tell, the host can.
    const next = booth({ ...boxed(['sandbox', 'inference']), seq: 4 });
    await shown.update({ input: next }, 2);
    expect(shown.world().applied.at(-1)).toEqual([{ kind: 'boothSync', state: next.state }]);
    // What comes after it is told as it happens again.
    const done = booth({ ...boxed(['sandbox', 'inference', 'tools']), seq: 5 });
    await shown.update({ input: done }, 2);
    expect(shown.world().applied.at(-1)).toEqual(directBooth(next, done));
    expect(shown.world().applied.at(-1)).toContainEqual({
      kind: 'piece',
      piece: 'tools',
      state: 'in',
    });
  });

  test('a lost context falls back to the 2D room for its screen alone', async () => {
    const shown = await showBooth({}, { beside: <RoomLine /> });
    act(() => shown.world().options.onFallback('context-lost'));
    expect(screen.getByText('The flat room')).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'The room' })).toBeNull();
    expect(shown.world().disposed).toBe(true);
    expect(
      screen.getByText('3D room: off, drawing the flat room (the WebGL context was lost)'),
    ).toBeInTheDocument();
    // The flat room stays for as long as the screen does.
    await shown.update({ input: booth(boxed(['sandbox'])) });
    expect(screen.getByText('The flat room')).toBeInTheDocument();
    expect(shown.worlds).toHaveLength(1);
    shown.unmount();
    // A GPU reset, as a laptop waking from sleep gives one, says nothing of the machine's speed:
    // the tab does not remember it, and the next screen's room tries the 3D room again.
    const next = await showBooth(
      { input: booth(boxed(['sandbox'])) },
      { beside: <RoomLine /> },
    );
    expect(next.worlds).toHaveLength(1);
    expect(screen.queryByText('The flat room')).toBeNull();
    expect(screen.getByText('3D room: no frame rate yet')).toBeInTheDocument();
  });

  test('a world that stops on an error falls back to the 2D room for its screen alone', async () => {
    const shown = await showBooth({}, { beside: <RoomLine /> });
    act(() => shown.world().options.onFallback('error'));
    expect(screen.getByText('The flat room')).toBeInTheDocument();
    expect(shown.world().disposed).toBe(true);
    expect(
      screen.getByText('3D room: off, drawing the flat room (the scene stopped on an error)'),
    ).toBeInTheDocument();
    shown.unmount();
    // It is not the machine's speed: the next screen's room tries the 3D room again.
    const next = await showBooth();
    expect(next.worlds).toHaveLength(1);
    expect(screen.queryByText('The flat room')).toBeNull();
  });

  test('a world that caught a throw of its own says what was thrown, and Health says it', async () => {
    const shown = await showBooth({}, { beside: <RoomLine /> });
    act(() => shown.world().options.onFallback('error', 'the door fell off'));
    expect(screen.getByText('The flat room')).toBeInTheDocument();
    expect(
      screen.getByText(
        '3D room: off, drawing the flat room (the scene stopped on an error: the door fell off)',
      ),
    ).toBeInTheDocument();
  });

  test('a world that throws as it is told of the session falls back to the 2D room, and the page stays', async () => {
    const said = vi.spyOn(console, 'error').mockImplementation(() => {});
    const shown = await showBooth({}, { beside: <RoomLine /> });
    const broken = new Error('no such part');
    shown.world().apply = () => {
      throw broken;
    };
    await shown.update({ input: booth(boxed(['sandbox'])) });
    expect(screen.getByText('The flat room')).toBeInTheDocument();
    expect(shown.world().disposed).toBe(true);
    expect(
      screen.getByText(
        '3D room: off, drawing the flat room (the scene stopped on an error: no such part)',
      ),
    ).toBeInTheDocument();
    expect(said).toHaveBeenCalledTimes(1);
    expect(said.mock.calls[0]).toContain(broken);
  });

  test('a director that throws on the session falls back to the 2D room, and the page stays', async () => {
    const said = vi.spyOn(console, 'error').mockImplementation(() => {});
    const shown = await showBooth({}, { beside: <RoomLine /> });
    const broken = new Error('a session it cannot read');
    vi.mocked(directBooth).mockImplementationOnce(() => {
      throw broken;
    });
    await shown.update({ input: booth(boxed(['sandbox'])) });
    expect(screen.getByText('The flat room')).toBeInTheDocument();
    expect(shown.world().disposed).toBe(true);
    expect(
      screen.getByText(
        '3D room: off, drawing the flat room (the scene stopped on an error: a session it cannot read)',
      ),
    ).toBeInTheDocument();
    expect(said).toHaveBeenCalledTimes(1);
    expect(said.mock.calls[0]).toContain(broken);
  });

  test('the console is the page’s own again after the tests that silenced it, whether they passed or not', () => {
    expect(vi.isMockFunction(console.error)).toBe(false);
  });

  test('a room too slow to draw falls back to the 2D room, and the rooms after it at once', async () => {
    const shown = await showBooth({}, { beside: <RoomLine /> });
    act(() => shown.world().options.onFallback('too-slow'));
    expect(screen.getByText('The flat room')).toBeInTheDocument();
    expect(
      screen.getByText('3D room: off, drawing the flat room (too slow, under 24 fps)'),
    ).toBeInTheDocument();
    // A machine too slow for one screen's room is for the next's: it does not step down again.
    shown.unmount();
    const next = await showBooth(
      { input: booth(boxed(['sandbox'])) },
      { beside: <RoomLine /> },
    );
    expect(next.worlds).toHaveLength(0);
    expect(screen.getByText('The flat room')).toBeInTheDocument();
    expect(
      screen.getByText('3D room: off, drawing the flat room (too slow, under 24 fps)'),
    ).toBeInTheDocument();
    next.unmount();
    // Until the next attendee's session, after "Start over": its room tries the 3D room again.
    const fresh = await showBooth({ input: booth({ ...BOOTH_VIEW, id: NEXT_SESSION }) });
    expect(fresh.worlds).toHaveLength(1);
    expect(screen.queryByText('The flat room')).toBeNull();
  });

  test('the step a room stepped down to is where the next room starts, in the session', async () => {
    // Each screen makes a world of its own: none spends seconds below the bar again to step down
    // to where the last one was.
    const first = await showBooth();
    expect(first.world().options.quality).toBe(QUALITY_START);
    act(() => first.world().options.onStep(2));
    first.unmount();
    const second = await showBooth({ input: booth(boxed(['sandbox'])) });
    expect(second.world().options.quality).toBe(2);
    act(() => second.world().options.onStep(3));
    second.unmount();
    // A step a world reports once it is gone is no one's.
    const third = await showBooth();
    expect(third.world().options.quality).toBe(3);
    third.unmount();
    act(() => third.world().options.onStep(4));
    // The address's step wins.
    history.replaceState(null, '', '/?quality=1');
    const asked = await showBooth();
    expect(asked.world().options.quality).toBe(1);
    asked.unmount();
    history.replaceState(null, '', '/?quality=auto');
    const unasked = await showBooth();
    expect(unasked.world().options.quality).toBe(3);
    unasked.unmount();
    // The next attendee's session starts afresh.
    const fresh = await showBooth({ input: booth({ ...BOOTH_VIEW, id: NEXT_SESSION }) });
    expect(fresh.world().options.quality).toBe(QUALITY_START);
  });

  test('?room=3d draws the 3D room though the tab remembers a fallback', async () => {
    const slow = await showBooth();
    act(() => slow.world().options.onFallback('too-slow'));
    slow.unmount();
    history.replaceState(null, '', '/?room=3d&quality=3');
    const forced = await showBooth();
    expect(forced.worlds).toHaveLength(1);
    expect(screen.queryByText('The flat room')).toBeNull();
  });

  test('a scene that does not start falls back to the 2D room', async () => {
    const failing: WorldFactory = () => Promise.reject(new Error('no-webgl2'));
    await showBooth({}, { factory: failing, beside: <RoomLine /> });
    expect(screen.getByText('The flat room')).toBeInTheDocument();
    expect(
      screen.getByText('3D room: off, drawing the flat room (the scene did not start: no-webgl2)'),
    ).toBeInTheDocument();
  });

  test('no WebGL2 draws the 2D room', async () => {
    vi.mocked(hasWebGL2).mockReturnValue(false);
    const shown = await showBooth({}, { beside: <RoomLine /> });
    expect(shown.worlds).toHaveLength(0);
    expect(screen.getByText('The flat room')).toBeInTheDocument();
    expect(document.querySelector('canvas')).toBeNull();
    expect(
      screen.getByText('3D room: off, drawing the flat room (no WebGL2 in this browser)'),
    ).toBeInTheDocument();
  });

  test('a browser that draws WebGL in software alone draws the 2D room at once, unless the address asks for the 3D room', async () => {
    // A software renderer is not a room: it would take most of a minute of a frame or two a
    // second to give up on, in every session.
    vi.mocked(softwareOnly).mockReturnValue(true);
    const shown = await showBooth({}, { beside: <RoomLine /> });
    expect(shown.worlds).toHaveLength(0);
    expect(screen.getByText('The flat room')).toBeInTheDocument();
    expect(document.querySelector('canvas')).toBeNull();
    expect(
      screen.getByText(
        '3D room: off, drawing the flat room (no GPU: this browser draws WebGL in software)',
      ),
    ).toBeInTheDocument();
    shown.unmount();
    // ?room=3d draws it whatever draws it.
    history.replaceState(null, '', '/?room=3d');
    const forced = await showBooth();
    expect(forced.worlds).toHaveLength(1);
    expect(screen.queryByText('The flat room')).toBeNull();
  });

  test('?room=2d forces the 2D room', async () => {
    history.replaceState(null, '', '/?room=2d');
    const shown = await showBooth({}, { beside: <RoomLine /> });
    expect(shown.worlds).toHaveLength(0);
    expect(screen.getByText('The flat room')).toBeInTheDocument();
    expect(screen.getByText('3D room: off, drawing the flat room (?room=2d)')).toBeInTheDocument();
  });

  test('the address sets the step it starts at, and ?room=3d never falls back for speed', async () => {
    const plain = await showBooth();
    expect(plain.world().options).toMatchObject({
      quality: QUALITY_START,
      governed: true,
      still: false,
      reducedMotion: false,
    });
    plain.unmount();
    history.replaceState(null, '', '/?room=3d&quality=3');
    const forced = await showBooth({ input: booth(boxed(['sandbox']), 'frozen') });
    expect(forced.world().options).toMatchObject({ quality: 3, governed: false, still: true });
  });

  test('shows a loading state until the world is ready', async () => {
    const { world } = await showBooth();
    const loading = screen.getByText('Setting up the room…');
    expect(loading).toHaveAttribute('role', 'status');
    expect(boothGroup()).toContainElement(loading);
    act(() => world().options.onReady({ gpu: 'Fake GPU' }));
    expect(screen.queryByText('Setting up the room…')).toBeNull();
  });

  test('calm motion reaches the world', async () => {
    setCalmMotion(true);
    const { world } = await showBooth();
    expect(world().options.reducedMotion).toBe(true);
    act(() => setCalmMotion(false));
    expect(world().reducedMotion).toBe(false);
    act(() => setCalmMotion(true));
    expect(world().reducedMotion).toBe(true);
    act(() => setCalmMotion(false));
  });

  test('the frame rate reaches the Health panel', async () => {
    const { world } = await showBooth({}, { beside: <RoomLine /> });
    act(() => {
      world().options.onReady({ gpu: 'Fake GPU' });
      world().options.onFps(57, 0);
    });
    expect(screen.getByText('3D room: 57 fps, full quality (Fake GPU)')).toBeInTheDocument();
    act(() => world().options.onFps(41, 2));
    expect(screen.getByText('3D room: 41 fps, no bloom (Fake GPU)')).toBeInTheDocument();
  });

  test('StrictMode, as on the dev server, makes one world, not two on the same canvas', async () => {
    // A world made and let go at once would take the scene's shared environment, and its test hook,
    // from the one that stays. Rendered as the browser runs it, outside act(): React runs a new
    // tree's effects after it paints, and StrictMode's second mount of them with those, in the same
    // turn, while the layout effects ran a turn before.
    const actEnvironment = globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean };
    const was = actEnvironment.IS_REACT_ACT_ENVIRONMENT;
    actEnvironment.IS_REACT_ACT_ENVIRONMENT = false;
    const box = document.createElement('div');
    document.body.append(box);
    const root = createRoot(box);
    try {
      const { factory, worlds } = fakeWorldFactory();
      root.render(
        <StrictMode>
          <WorldFactoryContext value={factory}>
            <RoomView {...BASE} fallback={<p>The flat room</p>} />
          </WorldFactoryContext>
        </StrictMode>,
      );
      await vi.waitFor(() => expect(worlds.length).toBeGreaterThan(0));
      // Long enough for a second world to come, were one on its way.
      await new Promise((done) => setTimeout(done, 50));
      expect(worlds).toHaveLength(1);
      expect(worlds[0].disposed).toBe(false);
      await vi.waitFor(() =>
        expect(worlds[0].applied).toEqual([[{ kind: 'boothSync', state: BUILDER.state }]]),
      );
    } finally {
      root.unmount();
      box.remove();
      actEnvironment.IS_REACT_ACT_ENVIRONMENT = was;
    }
  });

  test("calm motion is handed to the room's words, as it is and as it changes", async () => {
    setCalmMotion(true);
    await showBooth();
    // The words over the room move calmly too: every change of theirs shows at once
    // (BoothWords.css, by this class).
    expect(boothGroup()).toHaveClass('calm');
    act(() => setCalmMotion(false));
    expect(boothGroup()).not.toHaveClass('calm');
    act(() => setCalmMotion(true));
    expect(boothGroup()).toHaveClass('calm');
    act(() => setCalmMotion(false));
  });

  test('a world whose scene comes after its room has gone is let go at once, and the room hears nothing of it', async () => {
    // The scene's chunk loads slowly: the room is gone before its world is made.
    const made = fakeWorldFactory();
    let arrive: () => void = () => {};
    const slow: WorldFactory = (canvas, options) =>
      new Promise((resolve) => {
        arrive = () => void made.factory(canvas, options).then(resolve);
      });
    const shown = await showBooth({}, { factory: slow, beside: <RoomLine /> });
    expect(made.worlds).toHaveLength(0);
    expect(screen.getByText('Setting up the room…')).toBeInTheDocument();
    shown.unmount();
    await act(async () => arrive());
    expect(made.worlds).toHaveLength(1);
    expect(made.worlds[0].disposed).toBe(true);
    // It told the page nothing: no command was given it, and what it said was not heard.
    expect(made.worlds[0].applied).toEqual([]);
    act(() => made.worlds[0].options.onFallback('too-slow'));
    expect(screen.queryByText(/drawing the flat room/)).toBeNull();
    // The next room, in the same session, is the 3D room: the late world remembered nothing.
    const next = await showBooth();
    expect(next.worlds).toHaveLength(1);
    expect(next.world().disposed).toBe(false);
  });

  test('unmounting disposes the world', async () => {
    const shown = await showBooth();
    expect(shown.world().disposed).toBe(false);
    shown.unmount();
    expect(shown.world().disposed).toBe(true);
  });

  test('Reset view comes out once the attendee has looked round, brings the look home, and leaves the focus in the room', async () => {
    const shown = await showBooth();
    const reset = () => within(boothGroup()).queryByRole('button', { name: 'Reset view' });
    expect(reset()).toBeNull();
    // The world says the look has left the view's own: a drag, the wheel or a pinch on the canvas.
    act(() => shown.world().options.onLook?.(false));
    const button = reset();
    expect(button).not.toBeNull();
    // A keyboard reaches it and presses it: the world is asked to bring the look home.
    button!.focus();
    fireEvent.click(button!);
    expect(shown.world().resets).toBe(1);
    expect(document.activeElement).toBe(button);
    // The button goes as the look comes home, by the ease or by itself after half a minute: the
    // focus moves on to the room, not to nowhere. The room is a resting place, which the app's
    // hand-offs count as lost (a11y/layers.ts), so a press on it never keeps a focus from them.
    act(() => shown.world().options.onLook?.(true));
    expect(reset()).toBeNull();
    expect(document.activeElement).toBe(boothGroup());
    expect(boothGroup()).toHaveAttribute('data-focus-rest');
  });

  test('the take-home’s still room offers no Reset view', async () => {
    const shown = await showBooth({ input: booth(boxed(['sandbox']), 'frozen') });
    act(() => shown.world().options.onLook?.(false));
    expect(within(boothGroup()).queryByRole('button', { name: 'Reset view' })).toBeNull();
  });
});

describe('Room3D: the stage’s room', () => {
  const INSETS = { left: 376, right: 349, top: 132, bottom: 72 };

  test('Room3D passes its insets to the world and forwards floorAt', async () => {
    const handle = createRef<RoomHandle>();
    const shown = await showBooth({ insets: INSETS, ref: handle });
    const world = shown.world();
    expect(world.insets).toEqual(INSETS);
    expect(world.insetsSet).toBe(1);

    // The same insets again, as a render hands them over anew, are not told again; new ones are.
    await shown.update({ insets: { ...INSETS } });
    expect(world.insetsSet).toBe(1);
    await shown.update({ insets: { ...INSETS, left: 596 } });
    expect(world.insets).toEqual({ ...INSETS, left: 596 });
    expect(world.insetsSet).toBe(2);

    // The screen asks in the page's px, as a pointer gives them; the world is asked in the
    // canvas's own, and its answer goes back as it is.
    const canvas = boothGroup().querySelector('canvas')!;
    canvas.getBoundingClientRect = () =>
      ({ left: 40, top: 30, width: 800, height: 600, right: 840, bottom: 630 }) as DOMRect;
    world.floor = { x: 1.2, z: -0.5 };
    expect(handle.current!.floorAt(240, 130)).toEqual({ x: 1.2, z: -0.5 });
    expect(world.floorAsks).toEqual([{ x: 200, y: 100 }]);
    world.floor = null;
    expect(handle.current!.floorAt(10, 10)).toBeNull();
  });

  test('a room with no insets tells the world none, and one with no handle works as before', async () => {
    const shown = await showBooth();
    expect(shown.world().insets).toBeNull();
    expect(shown.world().insetsSet).toBe(0);
  });

  test('the handle answers null until the world is made, and after the room has gone', async () => {
    const handle = createRef<RoomHandle>();
    // A world that never comes.
    const shown = await showBooth({ ref: handle }, { factory: () => new Promise(() => {}) });
    expect(handle.current!.floorAt(100, 100)).toBeNull();
    shown.unmount();
    expect(handle.current).toBeNull();
  });

  test('the flat room, drawn in the 3D room’s place, holds no handle of the 3D room’s', async () => {
    vi.mocked(hasWebGL2).mockReturnValue(false);
    const handle = createRef<RoomHandle>();
    await showBooth({ ref: handle });
    expect(screen.getByText('The flat room')).toBeInTheDocument();
    expect(handle.current).toBeNull();
  });

  test('lookEnabled reaches the world: off while the chat is wide, and on again', async () => {
    const shown = await showBooth();
    expect(shown.world().lookEnabled).toBe(true);
    await shown.update({ lookEnabled: false });
    expect(shown.world().lookEnabled).toBe(false);
    await shown.update({ lookEnabled: true });
    expect(shown.world().lookEnabled).toBe(true);
    shown.unmount();
    // A room that starts with the look off tells its world so as it is made.
    const off = await showBooth({ lookEnabled: false });
    expect(off.world().lookEnabled).toBe(false);
  });

  test('a tool dragged in the room and a piece’s beat reach the screen as it is now', async () => {
    const first = { onDragTool: vi.fn(), onBeat: vi.fn() };
    const shown = await showBooth(first);
    const { options } = shown.world();
    const beat = {
      piece: 'sandbox' as const,
      index: 2,
      total: 4,
      title: 'Audit log',
      line: 'Records every connection, allowed or refused.',
    };
    options.onDragTool?.('weather', 'start', true);
    act(() => options.onBeat?.(beat));
    expect(first.onDragTool).toHaveBeenCalledExactlyOnceWith('weather', 'start', true);
    expect(first.onBeat).toHaveBeenCalledExactlyOnceWith(beat);

    // The world keeps the options it was made with; the screen's newest handlers hear it.
    const next = { onDragTool: vi.fn(), onBeat: vi.fn() };
    await shown.update(next);
    options.onDragTool?.('weather', 'end', false);
    act(() => options.onBeat?.(null));
    expect(next.onDragTool).toHaveBeenCalledExactlyOnceWith('weather', 'end', false);
    expect(next.onBeat).toHaveBeenCalledExactlyOnceWith(null);
    expect(first.onDragTool).toHaveBeenCalledTimes(1);

    // Gone, the room tells the screen nothing more.
    shown.unmount();
    options.onDragTool?.('weather', 'move', true);
    options.onBeat?.(beat);
    expect(next.onDragTool).toHaveBeenCalledTimes(1);
    expect(next.onBeat).toHaveBeenCalledTimes(1);
  });
});

describe('Room3D: the booth room', () => {
  test("a booth input is told to the world by the booth's director, under the booth's words", async () => {
    const first = booth(boxed(['sandbox']));
    const shown = await showBooth({ input: first });
    expect(boothGroup()).toHaveClass('room3d', 'booth-words');
    expect(shown.world().applied).toEqual([directBooth(null, first)]);
    expect(shown.world().applied[0]).toEqual([{ kind: 'boothSync', state: first.state }]);

    // A piece that goes in is told as it happens, with no snapshot to cut its arrival.
    const next = booth(boxed(['sandbox', 'inference']));
    await shown.update({ input: next });
    expect(shown.world().applied).toHaveLength(2);
    expect(shown.world().applied[1]).toEqual(directBooth(first, next));
    expect(shown.world().applied[1]).toContainEqual({
      kind: 'piece',
      piece: 'inference',
      state: 'in',
    });
    expect(shown.world().applied[1].map((command) => command.kind)).not.toContain('boothSync');

    // The same session drawn again with nothing new tells the world nothing.
    await shown.update({ input: booth(boxed(['sandbox', 'inference'])) });
    expect(shown.world().applied).toHaveLength(2);
  });

  test("the default agent's tools arrive as the room first comes up, and never again", async () => {
    const arriving = booth(BOOTH_VIEW, 'build', true);
    const shown = await showBooth({ input: arriving });
    expect(shown.world().applied).toEqual([
      [
        { kind: 'boothSync', state: { ...arriving.state, tools: [] } },
        { kind: 'arrive', tools: ['weather', 'govinfo'] },
      ],
    ]);
    // The stream rebuilt the view from nothing, the stage still on its first mount: the room is
    // drawn as it stands, its tools where they landed.
    const later = booth({ ...BOOTH_VIEW, seq: 4 }, 'build', true);
    await shown.update({ input: later }, 2);
    expect(shown.world().applied.at(-1)).toEqual([{ kind: 'boothSync', state: later.state }]);
  });

  test("a finger's tap that misses a thing by less than a finger opens it all the same, and a thing in its reach is its before the glass", async () => {
    const onSelectPiece = vi.fn();
    const input = booth(boxed(['sandbox', 'inference', 'tools', 'provider']));
    const shown = await showBooth({ input, onSelectPiece });
    const canvas = boothGroup().querySelector('canvas')!;
    canvas.getBoundingClientRect = () =>
      ({ left: 40, top: 30, width: 800, height: 600, right: 840, bottom: 630 }) as DOMRect;
    // The safe is a finger's half-width right of the tap, behind the room's glass, which is all
    // the tap's own point finds.
    shown.world().pick = (x, y) =>
      x === 200 + FINGER_PX && y === 100
        ? { kind: 'object', id: 'safe' }
        : { kind: 'object', id: 'glass' };

    // A mouse's click is on what it is on: the glass, which opens the sandbox.
    fireEvent.click(canvas, { clientX: 240, clientY: 130, detail: 1 });
    expect(onSelectPiece).toHaveBeenLastCalledWith('sandbox');

    document.documentElement.setAttribute(TOUCHED, '');
    try {
      fireEvent.click(canvas, { clientX: 240, clientY: 130, detail: 1 });
      expect(onSelectPiece).toHaveBeenLastCalledWith('provider');
      // With nothing else in its reach, the glass is the finger's too.
      shown.world().pick = () => ({ kind: 'object', id: 'glass' });
      fireEvent.click(canvas, { clientX: 240, clientY: 130, detail: 1 });
      expect(onSelectPiece).toHaveBeenLastCalledWith('sandbox');
    } finally {
      document.documentElement.removeAttribute(TOUCHED);
    }
  });

  test("a tap on a piece's thing opens its piece's explainer, by the scene's pick", async () => {
    const onSelectPiece = vi.fn();
    const input = booth(boxed(['sandbox', 'inference', 'tools', 'provider']));
    const shown = await showBooth({ input, onSelectPiece });
    const canvas = boothGroup().querySelector('canvas')!;
    canvas.getBoundingClientRect = () =>
      ({ left: 40, top: 30, width: 800, height: 600, right: 840, bottom: 630 }) as DOMRect;

    shown.world().picked = { kind: 'object', id: 'safe' };
    fireEvent.click(canvas, { clientX: 240, clientY: 130, detail: 1 });
    expect(shown.world().picks.at(-1)).toEqual({ x: 200, y: 100 });
    expect(onSelectPiece).toHaveBeenCalledExactlyOnceWith('provider');

    // A plate opens the piece that put it on the door; the second click of a double click, and a
    // tap on nothing, open none.
    shown.world().picked = { kind: 'plate', host: 'host.openshell.internal', port: 8000 };
    fireEvent.click(canvas, { detail: 1 });
    expect(onSelectPiece).toHaveBeenLastCalledWith('inference');
    fireEvent.click(canvas, { detail: 2 });
    shown.world().picked = null;
    fireEvent.click(canvas, { detail: 1 });
    expect(onSelectPiece).toHaveBeenCalledTimes(2);
    // The door itself opens the sandbox, which brings it, as the flat room's does; and the
    // lamp's piece, which is not in, opens nothing.
    shown.world().picked = { kind: 'object', id: 'door' };
    fireEvent.click(canvas, { detail: 1 });
    expect(onSelectPiece).toHaveBeenLastCalledWith('sandbox');
    shown.world().picked = { kind: 'object', id: 'lamp' };
    fireEvent.click(canvas, { detail: 1 });
    expect(onSelectPiece).toHaveBeenCalledTimes(3);
  });

  test('a tap on a thing that is no piece’s gives its place the focus, which shows its label', async () => {
    const onSelectPiece = vi.fn();
    const shown = await showBooth({ input: booth(boxed(['sandbox'])), onSelectPiece });
    const at = { x: 400, y: 300, visible: true };
    act(() =>
      shown.world().options.onAnchors({
        ...FAKE_ANCHORS,
        objects: { desk: at, robot: { ...at, y: 200 } },
        tools: { weather: { ...at, x: 300 } },
      }),
    );
    const canvas = boothGroup().querySelector('canvas')!;
    shown.world().picked = { kind: 'tool', id: 'weather' };
    fireEvent.click(canvas, { detail: 1 });
    expect(boothGroup().querySelector('[data-tool="weather"]')).toHaveFocus();
    expect(boothGroup().querySelector('.booth-label')).toHaveTextContent('Weather station');
    shown.world().picked = { kind: 'object', id: 'desk' };
    fireEvent.click(canvas, { detail: 1 });
    expect(boothGroup().querySelector('[data-object="desk"]')).toHaveFocus();
    expect(onSelectPiece).not.toHaveBeenCalled();
  });

  test("the pointer over a thing's body in the scene shows its label, as the focus on its place does", async () => {
    // The scene is picked at most once a frame, at the pointer's latest place.
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      frames.push(callback);
      return frames.length;
    });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => {
      frames[id - 1] = () => {};
    });
    const nextFrame = () => act(() => frames.splice(0).forEach((callback) => callback(0)));
    const shown = await showBooth({ input: booth(boxed(['sandbox'])) });
    const at = { x: 400, y: 300, visible: true };
    act(() =>
      shown.world().options.onAnchors({
        ...FAKE_ANCHORS,
        objects: { desk: at, robot: { ...at, y: 200 } },
        tools: { weather: { ...at, x: 300 } },
      }),
    );
    const canvas = boothGroup().querySelector('canvas')!;
    const label = () => boothGroup().querySelector('.booth-label');
    expect(label()).toBeNull();
    shown.world().picked = { kind: 'tool', id: 'weather' };
    fireEvent.pointerMove(canvas, { clientX: 250, clientY: 230 });
    fireEvent.pointerMove(canvas, { clientX: 262, clientY: 236 });
    expect(shown.world().picks).toEqual([]);
    nextFrame();
    expect(shown.world().picks).toEqual([{ x: 262, y: 236 }]);
    expect(label()).toHaveTextContent('Weather station');
    // On to another thing, and the same thing found again: its label, and no other.
    shown.world().picked = { kind: 'object', id: 'desk' };
    fireEvent.pointerMove(canvas, { clientX: 400, clientY: 300 });
    nextFrame();
    const desk = label()?.textContent;
    expect(desk).not.toBe('');
    expect(label()).not.toHaveTextContent('Weather station');
    shown.world().picked = { kind: 'object', id: 'desk' };
    fireEvent.pointerMove(canvas, { clientX: 402, clientY: 301 });
    nextFrame();
    expect(label()?.textContent).toBe(desk);
    // Off it, onto nothing: its label goes.
    shown.world().picked = null;
    fireEvent.pointerMove(canvas, { clientX: 20, clientY: 20 });
    nextFrame();
    expect(label()).toBeNull();
    // A button held is a drag that turns the room: nothing is pointed at while it goes, and a
    // pick still to come is let go.
    shown.world().picked = { kind: 'tool', id: 'weather' };
    fireEvent.pointerMove(canvas, { clientX: 262, clientY: 236 });
    nextFrame();
    expect(label()).toHaveTextContent('Weather station');
    const asked = shown.world().picks.length;
    fireEvent.pointerMove(canvas, { clientX: 270, clientY: 236 });
    fireEvent.pointerMove(canvas, { clientX: 300, clientY: 236, buttons: 1 });
    nextFrame();
    expect(shown.world().picks).toHaveLength(asked);
    expect(label()).toBeNull();
    // Out of the scene, with a pick still to come: nothing is picked, and nothing stays shown.
    fireEvent.pointerMove(canvas, { clientX: 262, clientY: 236 });
    nextFrame();
    expect(label()).toHaveTextContent('Weather station');
    fireEvent.pointerMove(canvas, { clientX: 300, clientY: 236 });
    fireEvent.pointerLeave(canvas);
    nextFrame();
    expect(shown.world().picks).toHaveLength(asked + 1);
    expect(label()).toBeNull();
  });

  test('the beat a piece plays is the caption under the room, and goes with its session', async () => {
    const onBeat = vi.fn();
    const shown = await showBooth({ input: booth(boxed([])), onBeat });
    const beat = {
      piece: 'sandbox' as const,
      index: 2,
      total: 4,
      title: 'Audit log',
      line: 'Records every connection, allowed or refused.',
    };
    act(() => shown.world().options.onBeat?.(beat));
    expect(boothGroup()).toHaveTextContent('Add Sandbox · 3 of 4');
    expect(boothGroup()).toHaveTextContent('Records every connection, allowed or refused.');
    // The screen hears it too, as before.
    expect(onBeat).toHaveBeenCalledExactlyOnceWith(beat);
    act(() => shown.world().options.onBeat?.(null));
    expect(boothGroup()).not.toHaveTextContent('Add Sandbox');

    // A caption left up when the next session comes is not the next session's.
    act(() => shown.world().options.onBeat?.(beat));
    await shown.update({ input: booth({ ...boxed([]), id: NEXT_SESSION }) });
    expect(boothGroup()).not.toHaveTextContent('Add Sandbox');
  });

  test('the room says when the sandbox’s beats are over: the robot notices the sandbox then', async () => {
    const shown = await showBooth({ input: booth(boxed([])) });
    const beat = {
      piece: 'sandbox' as const,
      index: 3,
      total: 4,
      title: 'Gateway',
      line: 'Keeps the sandboxes, their policies and keys.',
    };
    // The sandbox is in while its beats still play, as a quick seal has it.
    act(() => shown.world().options.onBeat?.(beat));
    await shown.update({ input: booth(boxed(['sandbox'])) });
    expect(shown.world().applied.at(-1)).toEqual([
      { kind: 'piece', piece: 'sandbox', state: 'in' },
    ]);
    const told = shown.world().applied.length;
    // The beats over, the director is told, and the robot notices: once.
    act(() => shown.world().options.onBeat?.(null));
    expect(shown.world().applied.slice(told)).toEqual([[{ kind: 'mood', mood: 'happy' }]]);
    await shown.update({ input: booth(boxed(['sandbox'])) });
    expect(shown.world().applied).toHaveLength(told + 1);
  });

  test('a key going into the safe has a caption, and is no beat of the sandbox: the robot notices nothing as it ends', async () => {
    const shown = await showBooth({ input: booth(boxed(['sandbox', 'inference'])) });
    const key = {
      piece: 'inference' as const,
      index: 0,
      total: 1,
      title: 'Provider safe',
      line: "Your model's key goes in, outside the glass.",
      keys: ['Model API key'],
    };
    const told = shown.world().applied.length;
    act(() => shown.world().options.onBeat?.(key));
    expect(boothGroup()).toHaveTextContent('Piece 2 of 5');
    expect(boothGroup()).toHaveTextContent('Provider safe');
    expect(boothGroup()).toHaveTextContent("Your model's key goes in, outside the glass.");
    // With the bar of the key that goes in, by its name.
    expect(boothGroup()).toHaveTextContent('Model API key');
    await shown.update({ input: booth(boxed(['sandbox', 'inference'])) });
    // Typed, the scene says it done: the caption says the key added, over the same bar.
    const added = {
      ...key,
      title: 'Key added',
      line: 'The real key stays outside the glass. The agent holds only a placeholder.',
      done: true,
    };
    act(() => shown.world().options.onBeat?.(added));
    expect(boothGroup()).toHaveTextContent('Piece 2 of 5');
    expect(boothGroup()).toHaveTextContent('Key added');
    expect(boothGroup()).toHaveTextContent(
      'The real key stays outside the glass. The agent holds only a placeholder.',
    );
    expect(boothGroup()).toHaveTextContent('Model API key');
    expect(boothGroup()).not.toHaveTextContent('Provider safe');
    act(() => shown.world().options.onBeat?.(null));
    await shown.update({ input: booth(boxed(['sandbox', 'inference'])) });
    expect(boothGroup()).not.toHaveTextContent('Key added');
    expect(boothGroup()).not.toHaveTextContent('Model API key');
    // The sandbox was noticed when its own beats ended: the caption's coming and going tells
    // the director nothing new, and no mood is set for it.
    const since = shown.world().applied.slice(told).flat();
    expect(since.filter((command) => command.kind === 'mood')).toEqual([]);
  });

  test('with calm motion a piece goes in unnoticed', async () => {
    setCalmMotion(true);
    try {
      const shown = await showBooth({ input: booth(boxed(['sandbox'])) });
      await shown.update({ input: booth(boxed(['sandbox', 'inference'])) });
      const kinds = shown
        .world()
        .applied.at(-1)!
        .map((command) => command.kind);
      expect(kinds).toContain('piece');
      expect(kinds).not.toContain('mood');
    } finally {
      act(() => setCalmMotion(false));
    }
  });

  test('a room that comes back from a reconnect brings to rest what it last saw under way', async () => {
    const message = (fields: Partial<ChatMessage>): ChatMessage => ({
      id: 'm1',
      target: 'shell',
      thread_id: 'thread-1',
      role: 'user',
      text: 'Search for OpenShell',
      tool_name: null,
      tool_input: null,
      status: 'streaming',
      ts: 1793311800,
      card: null,
      masked: false,
      replay: false,
      note: null,
      model: null,
      ...fields,
    });
    const user = message({});
    const search = message({
      id: 'm2',
      role: 'tool',
      tool_name: 'tavily_search',
      tool_input: '{}',
    });
    const tools = { ...BOOTH_VIEW.selection, tools: ['web_search'] };
    const during = boxed(['sandbox', 'inference'], {
      selection: tools,
      transcripts: { twin: [], shell: [user, search] },
    });
    const shown = await showBooth({ input: booth(during) });
    // The stream comes back with the run over: the room is drawn as it stands, and the tool the
    // room saw in use comes to rest, with the robot home.
    const over = {
      ...during,
      seq: 9,
      transcripts: {
        twin: [],
        shell: [
          { ...user, status: 'done' as const },
          { ...search, status: 'done' as const, text: 'Results' },
        ],
      },
    };
    await shown.update({ input: booth(over) }, 2);
    expect(shown.world().applied.at(-1)).toEqual([
      { kind: 'boothSync', state: booth(over).state },
      { kind: 'done', item: 'web_search', result: null },
      { kind: 'walk', to: 'home' },
      { kind: 'mood', mood: 'idle' },
    ]);
  });

  test('the approval card stands by the door, in the room, and the bubble over the robot', async () => {
    const input = booth(boxed(['sandbox', 'inference'], { pending: [newHostCard] }));
    await showBooth({
      input,
      bubble: 'Waiting at the door…',
      approvalCard: <p>A request is waiting at the door</p>,
    });
    const card = screen.getByText('A request is waiting at the door');
    expect(card.closest('.room3d-card')).not.toBeNull();
    expect(boothGroup()).toContainElement(card);
    expect(boothGroup().querySelector('.booth-bubble')).toHaveTextContent('Waiting at the door…');
  });

  test("the take-home's still is a world that draws one frame and takes no hands", async () => {
    const still = booth(boxed(['sandbox', 'inference']), 'frozen');
    const shown = await showBooth({ input: still });
    expect(shown.world().options.still).toBe(true);
    expect(boothGroup()).toHaveClass('still');
    expect(shown.world().applied).toEqual([[{ kind: 'boothSync', state: still.state }]]);
    shown.unmount();
    const live = await showBooth({ input: booth(boxed(['sandbox'])) });
    expect(live.world().options.still).toBe(false);
  });

  test("on the stage the room makes no layer of its own: the door's card takes the stage's door layer", () => {
    // The stage's layers are the stage's (StageLayout.css): a room that isolated its own would
    // keep its card under the panels and the technical dock, whatever layer the card asked for.
    expect(rule('.room3d')).toMatch(/isolation:\s*isolate;/);
    expect(rule('.room3d.booth-words')).toMatch(/isolation:\s*auto;/);
    // Outside a stage, as the take-home's still, the card keeps its place over the room's words.
    expect(rule('.booth-words .room3d-card')).toMatch(/z-index:\s*var\(--stage-layer-door, 6\);/);
    const here = expect.getState().testPath ?? '';
    const stage = fs.readFileSync(
      here.replace(/Room3D\/Room3D\.test\.tsx$/, 'stage/StageLayout.css'),
      'utf8',
    );
    const layer = (name: string) =>
      Number(new RegExp(`--stage-layer-${name}:\\s*(\\d+);`).exec(stage)?.[1]);
    expect(layer('door')).toBeGreaterThan(layer('panel'));
    expect(layer('door')).toBeLessThan(layer('wide'));
    // Nothing else of the room's words reaches the panels' layer.
    const words = fs.readFileSync(here.replace(/Room3D\.test\.tsx$/, 'BoothWords.css'), 'utf8');
    const layers = [...words.matchAll(/\bz-index:\s*(\d+);/g)].map((found) => Number(found[1]));
    expect(Math.max(...layers)).toBeLessThan(layer('panel'));
  });
});
