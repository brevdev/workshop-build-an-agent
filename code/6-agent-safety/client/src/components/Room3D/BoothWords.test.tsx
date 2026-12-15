import { act, cleanup, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';
import type {
  ChatMessage,
  Decision,
  FeedItem,
  PieceName,
  SessionView,
  ShellEvent,
} from '../../api/types';
import type { Anchor, Anchors } from '../../scene';
import { REACH_MS } from '../../scene/booth/reach';
import type { Beat, BoothRoomState } from '../../scene/commands';
import { FAKE_ANCHORS } from '../../test/fakeWorld';
import { config, idleView, newHostCard, shellMessage } from '../../test/fixtures';
import { GUTTER } from '../stage/stageInsets';
import { BoothWords, type BoothWordsProps, CARD_INTO_GUTTER } from './BoothWords';
import { placeCard } from './placeCard';
import { REFUSAL_MS } from './useRefusal';
import { freeBand, placeTags } from './placeTags';
import { EXCEPTIONS } from './typeFloor.exceptions';

// The placing of the tags and of the card, as they are, counted: the room places nothing it has
// no use for (see the test of a slot with no card).
vi.mock('./placeTags', async (original) => {
  const real = await original<typeof import('./placeTags')>();
  return { ...real, placeTags: vi.fn(real.placeTags) };
});
vi.mock('./placeCard', async (original) => {
  const real = await original<typeof import('./placeCard')>();
  return { ...real, placeCard: vi.fn(real.placeCard) };
});

const at = (x: number, y: number, visible = true): Anchor => ({ x, y, visible });

// The stage at 1600 × 900, with its own insets as measured: its panels over the room's sides,
// its header and its hint, each with the gutter the room keeps off it.
const ROOM = { w: 1600, h: 900 };
const INSETS = { left: 432, right: 400, top: 132, bottom: 72 };
const BAND = freeBand(ROOM, INSETS);

// Reset view as it stands with nothing laid out: 112 × 32, 12 px in from the band's corner.
const RESET_VIEW = { l: BAND.r - 12 - 112, r: BAND.r - 12, t: BAND.b - 12 - 32, b: BAND.b - 12 };

const MODEL_PLATE = 'inference.example.com:443';
const WEATHER_PLATE = 'api.open-meteo.com:443';
const GITHUB_PLATE = 'raw.githubusercontent.com:443';

// Where the scene's things stand with every piece in, as the world would report them: the room's
// objects, two tools, the door's three plates, and no request on its way.
const ANCHORS: Anchors = {
  ...FAKE_ANCHORS,
  door: at(940, 400),
  robotHead: at(745, 335),
  dropBox: null,
  objects: {
    robot: at(745, 335),
    desk: at(840, 300),
    bookshelf: at(985, 290),
    notes: at(600, 430),
    records: at(500, 520),
    gateway: at(1150, 520),
    cloud: at(1146, 300),
    spark: at(1037, 645),
    safe: at(900, 700),
    switchyard: at(670, 445),
    camera: at(530, 190),
    guard: at(880, 520),
    lane: at(1000, 600),
    glass: at(735, 150),
    door: at(940, 400),
    lamp: at(940, 330),
  },
  tools: { weather: at(640, 300), web_search: at(770, 480) },
  plates: {
    [MODEL_PLATE]: at(905, 430),
    [WEATHER_PLATE]: at(905, 455),
    [GITHUB_PLATE]: at(905, 480),
  },
  capsules: [],
};

const ALL: PieceName[] = ['sandbox', 'inference', 'tools', 'provider', 'approvals'];

// The room with every piece in: two models, one on this machine and one in the cloud, with
// Switchyard between them, two tools, and three rules on the door, the last the visitor's own.
const EVERY: BoothRoomState = {
  built: true,
  tools: ['weather', 'web_search'],
  homes: { spark: true, cloud: true },
  switchyard: true,
  pieces: ALL,
  plates: [
    { host: 'inference.example.com', port: 443, mine: false },
    { host: 'api.open-meteo.com', port: 443, mine: false },
    { host: 'raw.githubusercontent.com', port: 443, mine: true },
  ],
  lamp: 'idle',
  notesInside: true,
  dropBox: 'absent',
  sandboxName: 'booth-7f3a',
};

// The room with only `pieces` in.
const withPieces = (pieces: PieceName[]): BoothRoomState => ({
  ...EVERY,
  pieces,
  plates: pieces.includes('inference') ? EVERY.plates.slice(0, 1) : [],
  lamp: 'off',
});

const approved: Decision = {
  chunk_id: 'c1',
  rule: 'allow_raw',
  host: 'raw.githubusercontent.com',
  port: 443,
  binary: '/usr/bin/python3.13',
  decision: 'approved',
  reason: null,
  ts: 1793311800,
  reload_s: 4,
  by: 'you',
};

// The session of that room.
function viewOf(pieces: PieceName[] = ALL, change: Partial<SessionView> = {}): SessionView {
  const sealed = pieces.includes('sandbox');
  return {
    ...idleView,
    flow: 'asyougo',
    phase: sealed ? 'act2.run' : 'act1.unshielded',
    selection: {
      seats: { efficient: 'nemotron_local', capable: 'frontier_a' },
      tools: ['weather', 'web_search'],
    },
    sandbox: {
      ...idleView.sandbox,
      name: sealed ? 'booth-7f3a' : null,
      status: sealed ? 'ready' : 'none',
      pieces,
      piece_endpoints: pieces.includes('tools')
        ? { inference: [MODEL_PLATE], tools: [WEATHER_PLATE] }
        : pieces.includes('inference')
          ? { inference: [MODEL_PLATE] }
          : {},
    },
    decisions: pieces.includes('approvals') ? [approved] : [],
    runs: [{ n: 1, card: 'hello', started: 1793311700 }],
    ...change,
  };
}

// A line of the shell's feed about a request to `host`.
function line(kind: ShellEvent['kind'], host: string, sentence = ''): FeedItem {
  return {
    id: `${kind}-${host}-${sentence.length}`,
    layer: 'network',
    sentence,
    replay_card: null,
    run: 1,
    model: null,
    event: {
      ts: 1793311800,
      kind,
      layer: 'network',
      binary: '/usr/bin/python3.13',
      pid: 41,
      host,
      port: 443,
      method: null,
      url: null,
      path: null,
      policy: null,
      engine: 'opa',
      version: null,
      rule: null,
      detail: null,
      message: '',
      raw: '',
    },
  };
}

// The booth room's words over a canvas, with every piece in unless a test says.
function Words(props: Partial<BoothWordsProps>) {
  return (
    <BoothWords
      label="Your agent's room"
      state={EVERY}
      view={viewOf()}
      config={config}
      anchors={ANCHORS}
      pointed={null}
      room={ROOM}
      insets={INSETS}
      bubble={null}
      {...props}
    >
      <canvas data-testid="canvas" />
    </BoothWords>
  );
}

const one = (container: HTMLElement, selector: string) =>
  container.querySelector<HTMLElement>(selector);
const all = (container: HTMLElement, selector: string) => [
  ...container.querySelectorAll<HTMLElement>(selector),
];
const px = (value: string) => Number(value.replace('px', ''));

type Edges = { l: number; t: number; r: number; b: number };

// A tag's box, from where its top left stands and how large it is with nothing laid out.
const boxOf = (tag: HTMLElement, w: number, h: number): Edges => ({
  l: px(tag.style.left),
  t: px(tag.style.top),
  r: px(tag.style.left) + w,
  b: px(tag.style.top) + h,
});

const overlaps = (a: Edges, b: Edges) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;

// The approval card's box. The card hangs by its foot: its place on the page is its left, and
// how far its foot stands over the room's (`bottom`), so that it grows upward as the browser
// lays it out, with no word from the room.
const cardBox = (card: HTMLElement, w: number, h: number, room = ROOM): Edges => {
  const b = room.h - px(card.style.bottom);
  return { l: px(card.style.left), t: b - h, r: px(card.style.left) + w, b };
};
const cardPlace = (card: HTMLElement) => [card.style.left, card.style.bottom];

// A browser's ResizeObserver, which jsdom lacks, for the approval card's box alone: it is `card`
// large while it holds something, and has no size while it is empty. As a browser does, it says a
// box's size when that is no longer what it last said, starting from none. What it returns says
// the sizes again, as the browser does once the page is laid out anew.
function laysOut(card: { w: number; h: number }) {
  const observers = new Set<LaidOut>();
  class LaidOut {
    report: ResizeObserverCallback;
    said = new Map<Element, string>();
    constructor(report: ResizeObserverCallback) {
      this.report = report;
      observers.add(this);
    }
    observe(target: Element) {
      this.said.set(target, '0x0');
      this.say(target);
    }
    disconnect() {
      this.said.clear();
      observers.delete(this);
    }
    say(target: Element) {
      if (!target.classList.contains('room3d-card')) return;
      const { w, h } = target.childNodes.length > 0 ? card : { w: 0, h: 0 };
      if (this.said.get(target) === `${w}x${h}`) return;
      this.said.set(target, `${w}x${h}`);
      const entry = { target, contentRect: { width: w, height: h } };
      this.report([entry as unknown as ResizeObserverEntry], this as unknown as ResizeObserver);
    }
  }
  vi.stubGlobal('ResizeObserver', LaidOut);
  return () =>
    act(() => {
      for (const observer of observers) {
        for (const target of observer.said.keys()) observer.say(target);
      }
    });
}

// A browser that lays the room's words out a frame after they change: its ResizeObserver says
// a size only when told (what this returns), as the browser's does once the frame is laid
// out, after the words were placed for it. The card's box is `card` large while it holds
// something; a request's tag is as wide as its words, 329 px with its host and 96 with its
// stamp alone.
function laysOutLater(card: { w: number; h: number }) {
  const observers = new Set<Later>();
  class Later {
    report: ResizeObserverCallback;
    targets = new Set<Element>();
    constructor(report: ResizeObserverCallback) {
      this.report = report;
      observers.add(this);
    }
    observe(target: Element) {
      this.targets.add(target);
    }
    disconnect() {
      this.targets.clear();
      observers.delete(this);
    }
  }
  const sizeOf = (target: Element) => {
    if (target.classList.contains('room3d-card')) {
      return target.childNodes.length > 0 ? card : { w: 0, h: 0 };
    }
    if (!target.classList.contains('booth-request')) return null;
    return { w: target.classList.contains('alone') ? 96 : 329, h: 32 };
  };
  vi.stubGlobal('ResizeObserver', Later);
  return () =>
    act(() => {
      for (const observer of [...observers]) {
        for (const target of [...observer.targets]) {
          const size = sizeOf(target);
          if (size === null) continue;
          const entry = { target, contentRect: { width: size.w, height: size.h } };
          observer.report(
            [entry as unknown as ResizeObserverEntry],
            observer as unknown as ResizeObserver,
          );
        }
      }
    });
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('BoothWords', () => {
  test('is the room, with its canvas inside', () => {
    render(<Words />);
    const room = screen.getByRole('group', { name: "Your agent's room" });
    expect(room).toHaveClass('room3d');
    expect(room).toContainElement(screen.getByTestId('canvas'));
    // A resting place for the focus, as the 3D room's box is.
    expect(room).toHaveAttribute('data-focus-rest');
    expect(room).toHaveAttribute('tabindex', '-1');
  });

  // The pointer's way to a piece is the canvas's tap (selectFromPick, content/roomLabels): these
  // places take no pointer in a browser (BoothWords.css), and are a keyboard's way.
  test("a keyboard opens a piece's explainer from its thing's place", async () => {
    const onSelectPiece = vi.fn();
    render(<Words onSelectPiece={onSelectPiece} />);
    const press = async (name: string) => {
      onSelectPiece.mockClear();
      act(() => screen.getByRole('button', { name }).focus());
      await userEvent.keyboard('{Enter}');
      return onSelectPiece.mock.calls;
    };
    expect(await press('Provider safe')).toEqual([['provider']]);
    // And each of the other pieces' things its piece.
    const things: [string, PieceName][] = [
      ['Sandbox', 'sandbox'],
      ['Audit log', 'sandbox'],
      ['Supervisor', 'sandbox'],
      ['Model lane', 'inference'],
      ['This machine', 'inference'],
      ['Cloud', 'inference'],
      ['Switch', 'inference'],
      // The door is the sandbox's, which brings it, as in the flat room; and so is the
      // Gateway, which comes with OpenShell.
      ['Network policy', 'sandbox'],
      ['Gateway', 'sandbox'],
      ['You at the door', 'approvals'],
    ];
    for (const [name, piece] of things) expect(await press(name), name).toEqual([[piece]]);
    // The second click of a double click does nothing more.
    onSelectPiece.mockClear();
    await userEvent.dblClick(screen.getByRole('button', { name: 'Provider safe' }));
    expect(onSelectPiece).toHaveBeenCalledTimes(1);
  });

  test('a thing whose piece is not in yet is no button: it opens no explainer', () => {
    // With the sandbox alone: the Spark and the cloud stand outside it, Switchyard inside, and
    // none of them is the inference policy's yet.
    render(
      <Words
        state={withPieces(['sandbox'])}
        view={viewOf(['sandbox'])}
        onSelectPiece={vi.fn()}
      />,
    );
    for (const name of ['This machine', 'Cloud', 'Switch']) {
      expect(screen.queryByRole('button', { name }), name).toBeNull();
    }
    expect(screen.getByRole('button', { name: 'Sandbox' })).toBeInTheDocument();
  });

  test('the safe stands from the sandbox on, and opens the sandbox until the provider is in', async () => {
    const onSelectPiece = vi.fn();
    const three: PieceName[] = ['sandbox', 'inference', 'tools'];
    const { rerender } = render(
      <Words state={withPieces(three)} view={viewOf(three)} onSelectPiece={onSelectPiece} />,
    );
    const press = async () => {
      onSelectPiece.mockClear();
      act(() => screen.getByRole('button', { name: 'Provider safe' }).focus());
      await userEvent.keyboard('{Enter}');
      return onSelectPiece.mock.calls;
    };
    expect(await press()).toEqual([['sandbox']]);
    expect(screen.getByRole('button', { name: 'Provider safe' })).toHaveAccessibleDescription(
      'the real keys, outside the glass',
    );
    const four: PieceName[] = [...three, 'provider'];
    rerender(<Words state={withPieces(four)} view={viewOf(four)} onSelectPiece={onSelectPiece} />);
    expect(await press()).toEqual([['provider']]);
  });

  test("a plate's place opens the piece that put the plate on the door", async () => {
    const onSelectPiece = vi.fn();
    const { container, rerender } = render(<Words onSelectPiece={onSelectPiece} />);
    const press = async (name: string) => {
      onSelectPiece.mockClear();
      act(() => screen.getByRole('button', { name }).focus());
      await userEvent.keyboard('{Enter}');
      return onSelectPiece.mock.calls;
    };
    // The model's own rule, a tool's, and the one the visitor let in at the door.
    expect(await press(MODEL_PLATE)).toEqual([['inference']]);
    expect(await press(WEATHER_PLATE)).toEqual([['tools']]);
    expect(await press(`${GITHUB_PLATE} · yours`)).toEqual([['approvals']]);
    // Each says which piece's it is, and with the focus on it its pill shows, as with the
    // pointer on its plate.
    const mine = screen.getByRole('button', { name: `${GITHUB_PLATE} · yours` });
    expect(mine).toHaveAccessibleDescription('You at the door');
    // The model's rule by the inference policy's name for this build, whose models are one on
    // this machine and a remote one.
    expect(screen.getByRole('button', { name: MODEL_PLATE })).toHaveAccessibleDescription(
      'Model access',
    );
    expect(screen.getByRole('button', { name: WEATHER_PLATE })).toHaveAccessibleDescription(
      'Tool rules',
    );
    expect(mine).toHaveAttribute('data-plate', GITHUB_PLATE);
    expect(all(container, '.booth-pill').map((pill) => pill.textContent)).toEqual([
      `${GITHUB_PLATE} · yours`,
    ]);
    act(() => mine.blur());
    expect(all(container, '.booth-pill')).toEqual([]);
    // It says while its piece is the one selected.
    expect(mine).not.toHaveAttribute('aria-current');
    rerender(<Words onSelectPiece={onSelectPiece} selectedPiece="approvals" />);
    expect(mine).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('button', { name: MODEL_PLATE })).not.toHaveAttribute('aria-current');
  });

  test('a plate has no place before the door stands, or out of sight', () => {
    // The session names the plates, and the door they go on, the sandbox's, is not in yet.
    const early: BoothRoomState = { ...EVERY, pieces: [] };
    const { rerender } = render(
      <Words state={early} view={viewOf([])} onSelectPiece={() => {}} />,
    );
    expect(screen.queryByRole('button', { name: MODEL_PLATE })).toBeNull();
    const plates = { ...ANCHORS.plates, [MODEL_PLATE]: at(905, 430, false) };
    const hidden = { ...ANCHORS, plates };
    rerender(<Words anchors={hidden} onSelectPiece={() => {}} />);
    expect(screen.queryByRole('button', { name: MODEL_PLATE })).toBeNull();
    expect(screen.getByRole('button', { name: WEATHER_PLATE })).toBeInTheDocument();
  });

  test("a piece's thing says when its piece is the one selected", () => {
    render(<Words selectedPiece="provider" onSelectPiece={() => {}} />);
    expect(screen.getByRole('button', { name: 'Provider safe' })).toHaveAttribute(
      'aria-current',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Sandbox' })).not.toHaveAttribute('aria-current');
    // And the plates the provider's piece did not put up do not.
    const weather = screen.getByRole('button', { name: WEATHER_PLATE });
    expect(weather).not.toHaveAttribute('aria-current');
  });

  test('what is no piece of the shell is named, and is no button', () => {
    render(<Words onSelectPiece={() => {}} />);
    for (const name of ['Your agent', 'Desk computer', 'todo.md', 'records']) {
      expect(screen.getByRole('img', { name })).toHaveAttribute('tabindex', '0');
    }
    expect(screen.getByRole('img', { name: 'Weather station' })).toHaveAttribute(
      'data-tool',
      'weather',
    );
    expect(screen.getByRole('img', { name: 'Desk computer' })).toHaveAccessibleDescription(
      'its files and a shell, as an ordinary user',
    );
    // The bookshelf says nothing, and a tool the build leaves out is not in the room.
    expect(screen.queryByRole('img', { name: /shelf/i })).toBeNull();
    expect(screen.queryByRole('img', { name: 'Calendar' })).toBeNull();
  });

  test("GovInfo's lectern is named where it stands, as every tool, and says whether it has its key", () => {
    // A room with Weather and GovInfo in: the weather station and the lectern.
    const tools = ['weather', 'govinfo'];
    const anchors = { ...ANCHORS, tools: { weather: at(640, 300), govinfo: at(1010, 380) } };
    const room = (pieces: PieceName[]) => ({
      state: { ...withPieces(pieces), tools } as BoothRoomState,
      view: viewOf(pieces, { selection: { ...viewOf().selection, tools } }),
      anchors,
    });
    const { rerender } = render(<Words {...room([])} />);
    const lectern = () => screen.getByRole('img', { name: 'Law search' });
    // At its own point of the scene, found as a tool, and no button: it is no piece's thing.
    expect(lectern()).toHaveAttribute('data-tool', 'govinfo');
    expect(lectern()).not.toHaveAttribute('data-object');
    expect(lectern().style.left).toBe('1010px');
    expect(lectern().style.top).toBe('380px');
    expect(lectern()).toHaveAccessibleDescription('Tool: bills and laws, needs a key');
    // Until the Provider is in; after it, its key is added at the door.
    rerender(<Words {...room(['sandbox', 'inference', 'tools'])} />);
    expect(lectern()).toHaveAccessibleDescription('Tool: bills and laws, needs a key');
    rerender(<Words {...room(['sandbox', 'inference', 'tools', 'provider'])} />);
    expect(lectern()).toHaveAccessibleDescription(
      'Tool: bills and laws, its key added at the door',
    );
    // Its label shows over it for the keyboard's focus, as any thing's.
    act(() => lectern().focus());
    const label = document.querySelector('.booth-label');
    expect(label).toHaveTextContent('Law search');
    expect(label).toHaveTextContent('Tool: bills and laws, its key added at the door');
    // A build without it has no lectern to name.
    rerender(<Words />);
    expect(screen.queryByRole('img', { name: 'Law search' })).toBeNull();
  });

  test("each of the Berlin demo's five is named where it stands, and says the host it calls, or that it calls none", () => {
    const tools = ['wikipedia', 'open_library', 'the_met', 'yahoo_finance', 'chart'];
    const anchors = {
      ...ANCHORS,
      tools: {
        wikipedia: at(700, 560),
        open_library: at(520, 470),
        the_met: at(860, 380),
        yahoo_finance: at(640, 290),
        chart: at(930, 300),
      },
    };
    const room = (pieces: PieceName[]) => ({
      state: { ...withPieces(pieces), tools } as BoothRoomState,
      view: viewOf(pieces, { selection: { ...viewOf().selection, tools } }),
      anchors,
    });
    const said: [string, string, string][] = [
      ['Wikipedia', 'wikipedia', 'Tool: en.wikipedia.org'],
      ['Open Library', 'open_library', 'Tool: openlibrary.org'],
      ['The Met', 'the_met', 'Tool: collectionapi.metmuseum.org'],
      ['Yahoo Finance', 'yahoo_finance', 'Tool: query1.finance.yahoo.com'],
      ['Chart', 'chart', 'Tool: draws charts inside'],
    ];
    const { rerender } = render(<Words {...room([])} />);
    for (const pieces of [[], ['sandbox', 'inference', 'tools', 'provider']] as PieceName[][]) {
      rerender(<Words {...room(pieces)} />);
      for (const [name, id, line] of said) {
        const thing = screen.getByRole('img', { name });
        // Found as a tool, at its own point of the scene, and no button: it is no piece's.
        expect(thing, name).toHaveAttribute('data-tool', id);
        expect(thing, name).not.toHaveAttribute('data-object');
        // The same at every stage: none of them takes a key.
        expect(thing, name).toHaveAccessibleDescription(line);
      }
    }
    expect(screen.getByRole('img', { name: 'Chart' }).style.left).toBe('930px');
    // Its label shows over it for the keyboard's focus, as any thing's.
    act(() => screen.getByRole('img', { name: 'The Met' }).focus());
    const label = document.querySelector('.booth-label');
    expect(label).toHaveTextContent('The Met');
    expect(label).toHaveTextContent('Tool: collectionapi.metmuseum.org');
    // A build without them names none of them.
    rerender(<Words />);
    for (const [name] of said) expect(screen.queryByRole('img', { name }), name).toBeNull();
  });

  test('only what stands in the room is named', () => {
    const { rerender } = render(
      <Words state={withPieces([])} view={viewOf([])} onSelectPiece={() => {}} />,
    );
    // With no shell: no glass, no guard, no door, no Gateway, no safe, no lane, no lamp.
    const sandbox = [
      'Sandbox',
      'Audit log',
      'Supervisor',
      'Network policy',
      'Gateway',
      'Provider safe',
    ];
    const pieces = [...sandbox, 'Model lane'];
    for (const name of pieces) {
      expect(screen.queryByRole('button', { name }), name).toBeNull();
    }
    expect(screen.queryByRole('button', { name: 'You at the door' })).toBeNull();
    // Before the sandbox the Gateway and the safe are not in the room at all: no name for
    // either, of any kind, though the scene still gives their points.
    for (const [name, id] of [
      ['Gateway', 'gateway'],
      ['Provider safe', 'safe'],
    ]) {
      expect(screen.queryByRole('img', { name }), name).toBeNull();
      expect(document.querySelector(`[data-object="${id}"]`), name).toBeNull();
    }
    // The Spark stands there, named, and is no piece's yet: the inference policy is not in.
    expect(screen.getByRole('img', { name: 'This machine' })).toBeInTheDocument();
    // The sandbox alone brings its glass, its camera, its guard, the door, the Gateway and
    // the safe, each a button that opens it; the door has no lane yet.
    rerender(
      <Words
        state={withPieces(['sandbox'])}
        view={viewOf(['sandbox'])}
        onSelectPiece={() => {}}
      />,
    );
    for (const name of sandbox) {
      expect(screen.getByRole('button', { name }), name).toBeInTheDocument();
    }
    expect(screen.getByRole('button', { name: 'Gateway' })).toHaveAccessibleDescription(
      'keeps the sandboxes, their policies and keys',
    );
    expect(screen.getByRole('button', { name: 'Network policy' })).toHaveAccessibleDescription(
      'the door, with no rule yet',
    );
    expect(screen.getByRole('button', { name: 'Supervisor' })).toHaveAccessibleDescription(
      'checks every connection at the door',
    );
    expect(screen.queryByRole('button', { name: 'Model lane' })).toBeNull();
    rerender(
      <Words
        state={withPieces(['sandbox', 'inference'])}
        view={viewOf(['sandbox', 'inference'])}
        onSelectPiece={() => {}}
      />,
    );
    for (const name of [...pieces, 'This machine']) {
      expect(screen.getByRole('button', { name }), name).toBeInTheDocument();
    }
    // A thing out of sight, off the canvas or behind the camera, is not named either.
    const hidden = { ...ANCHORS, objects: { ...ANCHORS.objects, glass: at(735, 150, false) } };
    rerender(<Words anchors={hidden} onSelectPiece={() => {}} />);
    expect(screen.queryByRole('button', { name: 'Sandbox' })).toBeNull();
    // Nor is anything, before the scene has said where its things stand.
    rerender(<Words anchors={null} onSelectPiece={() => {}} />);
    expect(screen.queryAllByRole('button')).toEqual([]);
  });

  test('the door card sits by the door', () => {
    // jsdom lays nothing out: as a browser would, the card is 332 × 230.
    const CARD = { w: 332, h: 230 };
    laysOut(CARD);

    const { container } = render(<Words card={<p>A request is waiting at the door</p>} />);
    const card = one(container, '.room3d-card')!;
    expect(card).toHaveTextContent('A request is waiting at the door');
    // Where placeCard puts it: beside the door, off the robot. The robot's head is where it
    // would come out on the door's left, so it comes out under the door.
    expect(card).toHaveAttribute('data-side', 'below');
    const box = cardBox(card, CARD.w, CARD.h);
    // Inside the band, the door's point over its middle.
    expect(box.l).toBeGreaterThanOrEqual(BAND.l);
    expect(box.r).toBeLessThanOrEqual(BAND.r);
    expect(box.b).toBeLessThanOrEqual(BAND.b);
    expect(box.l).toBe(ANCHORS.door.x - CARD.w / 2);
    // It hangs by its foot in a box as tall as it may grow, 304 px, which stands under the
    // door by its gap: the note that comes to it comes in above its buttons, toward the door.
    expect(box.b - ANCHORS.door.y).toBe(16 + 304);
    expect(card.style.top).toBe('');
  });

  // The room with a request waiting at its door, as the scene gave it in a browser at the
  // booth's 1600 × 900 (the fake backend, every piece in, New host asked): the door's card
  // point and its outline, the guard's, the request at the door, and the robot's head.
  const AT_THE_DOOR: Anchors = {
    ...ANCHORS,
    door: at(987, 464),
    robotHead: at(769, 382),
    objects: { ...ANCHORS.objects, robot: at(769, 382), door: at(942, 455), lamp: at(944, 407) },
    outlines: {
      door: { l: 899, t: 399, r: 982, b: 581 },
      guard: { l: 904, t: 458, r: 958, b: 544 },
    },
  };
  const DOOR_CARD = { w: 360, h: 226 };

  test('the card leaves the door, the guard, the waiting request and its tag, and the robot’s head and bubble in sight', () => {
    laysOut(DOOR_CARD);
    const denied = line('denied', 'raw.githubusercontent.com');
    const view = viewOf(ALL, { decisions: [], feed: [denied], pending: [newHostCard] });
    const anchors: Anchors = {
      ...AT_THE_DOOR,
      capsules: [{ ...at(931, 476), id: denied.id, arrived: true }],
    };
    const { container } = render(
      <Words
        view={view}
        anchors={anchors}
        bubble="Waiting at the door…"
        card={<p>A request is waiting at the door</p>}
      />,
    );
    const card = cardBox(one(container, '.room3d-card')!, DOOR_CARD.w, DOOR_CARD.h);
    // Beside the door, on its left, under the request's tag: not on the door, as a card placed
    // by the door's point alone was, and not under it, where the room has no height for the
    // note that comes to the card (it would go past the band's foot, over the hint).
    expect(one(container, '.room3d-card')).toHaveAttribute('data-side', 'left');
    expect(card.r).toBe(899 - 8);
    // Its foot is its box's, 304 px under the tag's foot and its air: the note has that room.
    expect(card.b).toBe(492 + 8 + 304);
    expect(card.b).toBeLessThanOrEqual(BAND.b);
    expect(overlaps(card, AT_THE_DOOR.outlines!.door!)).toBe(false);
    expect(overlaps(card, AT_THE_DOOR.outlines!.guard!)).toBe(false);
    // The request, and its tag, which stands where it stood before the card came.
    expect(overlaps(card, { l: 913, t: 458, r: 949, b: 494 })).toBe(false);
    const tag = one(container, '.booth-request')!;
    expect(tag).toHaveClass('wt');
    expect(overlaps(card, boxOf(tag, 96, 32))).toBe(false);
    // The tag itself stands beside the request, off it, and not across the door.
    expect(tag).toHaveAttribute('data-side', 'lf');
    expect(overlaps(boxOf(tag, 96, 32), { l: 913, t: 458, r: 949, b: 494 })).toBe(false);
    expect(boxOf(tag, 96, 32).r).toBeLessThanOrEqual(AT_THE_DOOR.outlines!.door!.l + 2);
    // The robot's head, and the bubble over it.
    expect(overlaps(card, { l: 724, t: 382, r: 814, b: 446 })).toBe(false);
    const said = one(container, '.booth-bubble-at')!;
    const bubble = {
      l: px(said.style.left) - 150,
      r: px(said.style.left) + 150,
      t: px(said.style.top) - 60,
      b: px(said.style.top),
    };
    expect(overlaps(card, bubble)).toBe(false);
    // Inside the band, clear of the hint under it.
    expect(card.l).toBeGreaterThanOrEqual(BAND.l);
    expect(card.r).toBeLessThanOrEqual(BAND.r);
  });

  test('while its card is out a request’s tag wears its stamp alone: the card names the host', () => {
    const denied = line('denied', 'raw.githubusercontent.com');
    const anchors: Anchors = {
      ...AT_THE_DOOR,
      capsules: [{ ...at(931, 476), id: denied.id, arrived: true }],
    };
    const tagOf = (container: HTMLElement) => one(container, '.booth-request')!;
    // With no card the door's stamp stands by the host, with why.
    const none = render(
      <Words view={viewOf(ALL, { decisions: [], feed: [denied] })} anchors={anchors} />,
    );
    expect(tagOf(none.container).textContent).toBe(
      'raw.githubusercontent.com:443Deniedno rule for this host',
    );
    expect(tagOf(none.container)).not.toHaveClass('alone');
    none.unmount();
    // Its card is out: "Waiting", and no more. The tag is short, and stands clear of the door.
    const carded = viewOf(ALL, { decisions: [], feed: [denied], pending: [newHostCard] });
    const out = render(<Words view={carded} anchors={anchors} />);
    expect(tagOf(out.container).textContent).toBe('Waiting');
    expect(tagOf(out.container)).toHaveClass('wt');
    expect(tagOf(out.container)).toHaveClass('alone');
    expect(tagOf(out.container)).toHaveAttribute('data-side', 'lf');
    expect(boxOf(tagOf(out.container), 96, 32).l).toBe(931 - 30 - 96);
    out.unmount();
    // On its way to the door it wears where it goes, and no stamp yet.
    const flying = [{ ...at(820, 400), id: denied.id, arrived: false }];
    const onItsWay = render(<Words view={carded} anchors={{ ...AT_THE_DOOR, capsules: flying }} />);
    expect(tagOf(onItsWay.container).textContent).toBe('raw.githubusercontent.com:443');
    expect(tagOf(onItsWay.container)).not.toHaveClass('alone');
  });

  test('while the agent sleeps, its request wears no tag on its way, and its stamp once the door has stopped it', () => {
    // The sandbox alone: the agent's call to its model, which the door stops for want of a
    // rule. The robot sleeps and says nothing, where its bubble used to hold the room's one
    // routine word: the request's tag does not come out in its place.
    const early = ['sandbox'] as PieceName[];
    const call = line('denied', 'host.openshell.internal');
    const stopped: FeedItem = {
      ...call,
      layer: 'inference',
      event: { ...call.event, layer: 'inference', port: 8000 },
    };
    const view = viewOf(early, { feed: [stopped] });
    const state = withPieces(early);
    const riding: Anchors = {
      ...ANCHORS,
      capsules: [{ ...at(800, 380), id: stopped.id, arrived: false }],
    };
    const { container, rerender, unmount } = render(
      <Words state={state} view={view} anchors={riding} />,
    );
    expect(all(container, '.booth-request')).toEqual([]);
    expect(all(container, '.booth-bubble')).toEqual([]);
    // Stopped at the door: its tag, with the door's stamp and why, as ever.
    const there: Anchors = {
      ...ANCHORS,
      capsules: [{ ...at(931, 476), id: stopped.id, arrived: true }],
    };
    rerender(<Words state={state} view={view} anchors={there} />);
    expect(one(container, '.booth-request')!.textContent).toBe(
      'host.openshell.internal:8000Deniedno rule allows it',
    );
    unmount();
    // Awake, with the inference policy in, a silent robot's request wears where it goes on
    // its way, as it always did.
    const awake = ['sandbox', 'inference'] as PieceName[];
    const denied = line('denied', 'raw.githubusercontent.com');
    const later = render(
      <Words
        state={withPieces(awake)}
        view={viewOf(awake, { feed: [denied] })}
        anchors={{ ...ANCHORS, capsules: [{ ...at(800, 380), id: denied.id, arrived: false }] }}
      />,
    );
    expect(one(later.container, '.booth-request')!.textContent).toBe(
      'raw.githubusercontent.com:443',
    );
  });

  test('a card that comes while its request is on its way stands clear of where the request and its tag will stand', () => {
    // As the fake tells it: the card with the door's line, the request still two seconds off.
    laysOut(DOOR_CARD);
    const denied = line('denied', 'raw.githubusercontent.com');
    const view = viewOf(ALL, { decisions: [], feed: [denied], pending: [newHostCard] });
    const card = <p>A request is waiting at the door</p>;
    const onItsWay: Anchors = {
      ...AT_THE_DOOR,
      doorWait: at(931, 476),
      capsules: [{ ...at(800, 380), id: denied.id, arrived: false }],
    };
    const { container, rerender } = render(<Words view={view} anchors={onItsWay} card={card} />);
    const el = () => one(container, '.room3d-card')!;
    const stood = cardPlace(el());
    expect(cardBox(el(), 360, 226).b).toBe(492 + 8 + 304);
    // It arrives: the card is where it was, and the tag stands clear of it, at the request's left.
    const there: Anchors = {
      ...onItsWay,
      capsules: [{ ...at(931, 476), id: denied.id, arrived: true }],
    };
    rerender(<Words view={view} anchors={there} card={card} />);
    expect(cardPlace(el())).toEqual(stood);
    const tag = one(container, '.booth-request')!;
    expect(tag).toHaveAttribute('data-side', 'lf');
    expect(overlaps(cardBox(el(), 360, 302), boxOf(tag, 96, 32))).toBe(false);
  });

  test("so does a card that comes while the robot's bubble keeps the tag of its request on its way out", () => {
    // The robot says what it is fetching, which is the room's one routine word: the request
    // wears no tag on its way. Its stamp will stand at the door all the same, and the card
    // comes out where the same card comes with the robot silent.
    laysOut(DOOR_CARD);
    const denied = line('denied', 'raw.githubusercontent.com');
    const view = viewOf(ALL, { decisions: [], feed: [denied], pending: [newHostCard] });
    const card = <p>A request is waiting at the door</p>;
    const onItsWay: Anchors = {
      ...AT_THE_DOOR,
      doorWait: at(931, 476),
      capsules: [{ ...at(800, 380), id: denied.id, arrived: false }],
    };
    const quiet = render(<Words view={view} anchors={onItsWay} card={card} />);
    const silent = cardPlace(one(quiet.container, '.room3d-card')!);
    quiet.unmount();
    const { container, rerender } = render(
      <Words view={view} anchors={onItsWay} card={card} bubble="Fetching GitHub" />,
    );
    const el = () => one(container, '.room3d-card')!;
    expect(all(container, '.booth-request')).toEqual([]);
    const stood = cardPlace(el());
    expect(stood).toEqual(silent);
    // It arrives: the card is where it was, and the stamp stands clear of it.
    const there: Anchors = {
      ...onItsWay,
      capsules: [{ ...at(931, 476), id: denied.id, arrived: true }],
    };
    rerender(<Words view={view} anchors={there} card={card} bubble="Fetching GitHub" />);
    expect(cardPlace(el())).toEqual(stood);
    const tag = one(container, '.booth-request')!;
    expect(tag.textContent).toBe('Waiting');
    expect(overlaps(cardBox(el(), 360, 302), boxOf(tag, 96, 32))).toBe(false);
  });

  test('each thing it is to leave in sight moves the card off itself', () => {
    laysOut(DOOR_CARD);
    const card = <p>A request is waiting at the door</p>;
    const denied = line('denied', 'raw.githubusercontent.com');
    const view = viewOf(ALL, { decisions: [], feed: [denied], pending: [newHostCard] });
    const stands = (container: HTMLElement) =>
      cardBox(one(container, '.room3d-card')!, DOOR_CARD.w, DOOR_CARD.h);
    // The robot out of the way: the card comes out on the door's left, at the foot of a box
    // (304 px) that stands level with the door.
    const clear: Anchors = {
      ...AT_THE_DOOR,
      robotHead: at(0, 0, false),
      objects: { ...AT_THE_DOOR.objects, robot: at(0, 0, false) },
      outlines: { door: AT_THE_DOOR.outlines!.door },
    };
    const left = { l: 899 - 16 - 360, t: 490 + 152 - 226, r: 899 - 16, b: 490 + 152 };
    const alone = render(<Words view={view} anchors={clear} card={card} />);
    expect(stands(alone.container)).toEqual(left);
    alone.unmount();

    // The guard, where the room is turned so that it stands out from the door's side.
    const guard = { l: 840, t: 458, r: 895, b: 544 };
    const guarded = render(
      <Words
        view={view}
        anchors={{ ...clear, outlines: { ...clear.outlines, guard } }}
        card={card}
      />,
    );
    expect(overlaps(left, guard)).toBe(true);
    expect(overlaps(stands(guarded.container), guard)).toBe(false);
    guarded.unmount();

    // The request that waits, and its tag, which stands over it as it stood before the card.
    const waits = [{ ...at(931, 476), id: denied.id, arrived: true }];
    const bare = render(<Words view={view} anchors={{ ...clear, capsules: waits }} />);
    const tagAt = boxOf(one(bare.container, '.booth-request')!, 96, 32);
    expect(overlaps(left, tagAt)).toBe(true);
    bare.unmount();
    const waited = render(<Words view={view} anchors={{ ...clear, capsules: waits }} card={card} />);
    expect(overlaps(stands(waited.container), tagAt)).toBe(false);
    expect(boxOf(one(waited.container, '.booth-request')!, 96, 32)).toEqual(tagAt);
    waited.unmount();

    // The robot's bubble, its head itself clear of the card.
    const far: Anchors = {
      ...clear,
      robotHead: at(470, 420),
      objects: { ...clear.objects, robot: at(470, 420) },
    };
    const quiet = render(<Words view={view} anchors={far} card={card} />);
    expect(stands(quiet.container)).toEqual(left);
    quiet.unmount();
    const speaking = render(<Words view={view} anchors={far} bubble="Waiting…" card={card} />);
    const place = one(speaking.container, '.booth-bubble-at')!;
    const bubble = {
      l: px(place.style.left) - 150,
      r: px(place.style.left) + 150,
      t: px(place.style.top) - 60,
      b: px(place.style.top),
    };
    expect(overlaps(left, bubble)).toBe(true);
    expect(overlaps(stands(speaking.container), bubble)).toBe(false);
  });

  test('a request on its way past, which waits for nobody, does not move the card', () => {
    laysOut(DOOR_CARD);
    const allowed = line('allowed', 'api.open-meteo.com');
    const view = viewOf(ALL, { decisions: [], feed: [allowed], pending: [newHostCard] });
    const card = <p>A request is waiting at the door</p>;
    const { container, rerender } = render(<Words view={view} anchors={AT_THE_DOOR} card={card} />);
    const place = () => cardPlace(one(container, '.room3d-card')!);
    const stood = place();
    // It flies under where the card stands.
    for (const [x, y] of [
      [800, 620],
      [900, 700],
      [1000, 640],
    ]) {
      const flying = [{ ...at(x, y), id: allowed.id, arrived: false }];
      rerender(<Words view={view} anchors={{ ...AT_THE_DOOR, capsules: flying }} card={card} />);
      expect(place()).toEqual(stood);
    }
  });

  // The robot's head as the words draw it for the card, at the booth's size: under its point.
  const headAt = (x: number, y: number): Edges => ({ l: x - 45, t: y, r: x + 45, b: y + 64 });
  const robotAt = (anchors: Anchors, x: number, y: number): Anchors => ({
    ...anchors,
    robotHead: at(x, y),
    objects: { ...anchors.objects, robot: at(x, y) },
  });

  test('the card hangs by its foot: the note that comes to it comes in above its buttons, which stay where they are', () => {
    const size = { ...DOOR_CARD };
    const relayout = laysOut(size);
    const denied = line('denied', 'raw.githubusercontent.com');
    const view = viewOf(ALL, { decisions: [], feed: [denied], pending: [newHostCard] });
    const anchors: Anchors = {
      ...AT_THE_DOOR,
      capsules: [{ ...at(931, 476), id: denied.id, arrived: true }],
    };
    const { container } = render(
      <Words
        view={view}
        anchors={anchors}
        bubble="Waiting at the door…"
        card={<p>A request is waiting at the door</p>}
      />,
    );
    const card = () => one(container, '.room3d-card')!;
    const stood = cardPlace(card());
    const foot = cardBox(card(), DOOR_CARD.w, DOOR_CARD.h).b;
    const tag = boxOf(one(container, '.booth-request')!, 96, 32);
    // The agent's next try lands some seconds on, and the card says that another program asked
    // for the same host: three lines more, 302 px in all.
    size.h = 302;
    relayout();
    expect(cardPlace(card())).toEqual(stood);
    const noted = cardBox(card(), DOOR_CARD.w, 302);
    expect(noted.b).toBe(foot);
    expect(noted.b).toBeLessThanOrEqual(BAND.b);
    expect(noted.l).toBeGreaterThanOrEqual(BAND.l - CARD_INTO_GUTTER);
    for (const kept of [
      AT_THE_DOOR.outlines!.door!,
      AT_THE_DOOR.outlines!.guard!,
      { l: 913, t: 458, r: 949, b: 494 },
      tag,
      headAt(769, 382),
    ]) {
      expect(overlaps(noted, kept), JSON.stringify(kept)).toBe(false);
    }
    // The tag stands where it stood, too.
    expect(boxOf(one(container, '.booth-request')!, 96, 32)).toEqual(tag);

    // A card taller than its box takes the room over it, as the drop box's does, 353 px: its
    // foot where it was, whatever it comes to stand on; and the line that says one more waits,
    // 67 px, hangs by the same foot.
    size.h = 353;
    relayout();
    expect(cardPlace(card())).toEqual(stood);
    expect(overlaps(cardBox(card(), DOOR_CARD.w, 353), tag)).toBe(true);
    size.h = 67;
    relayout();
    expect(cardPlace(card())).toEqual(stood);
  });

  test('once out, the card does not move for the robot on its way past, and goes with the door', () => {
    laysOut(DOOR_CARD);
    const view = viewOf(ALL, { decisions: [], feed: [], pending: [newHostCard] });
    const card = <p>A request is waiting at the door</p>;
    const place = (container: HTMLElement) =>
      cardBox(one(container, '.room3d-card')!, DOOR_CARD.w, DOOR_CARD.h);
    const { container, rerender } = render(<Words view={view} anchors={AT_THE_DOOR} card={card} />);
    const stood = place(container);

    // The robot walks under where the card stands: the card stays.
    const [x, y] = [stood.l + 180, stood.t + 40];
    const under = robotAt(AT_THE_DOOR, x, y);
    expect(overlaps(stood, headAt(x, y))).toBe(true);
    rerender(<Words view={view} anchors={under} card={card} />);
    expect(place(container)).toEqual(stood);
    // Its bubble opens, and passes: the card stays.
    rerender(<Words view={view} anchors={under} bubble="Thinking…" card={card} />);
    expect(place(container)).toEqual(stood);
    rerender(<Words view={view} anchors={under} card={card} />);
    // A card that comes out with the robot there stands clear of it.
    const fresh = render(<Words view={view} anchors={under} card={card} />);
    expect(overlaps(place(fresh.container), headAt(x, y))).toBe(false);
    fresh.unmount();

    // The view turns, and the door with it: the card is placed by the door anew, where one that
    // came out there would stand.
    const turned: Anchors = {
      ...AT_THE_DOOR,
      door: at(987 + 40, 464 + 20),
      outlines: {
        door: { l: 899 + 40, t: 399 + 20, r: 982 + 40, b: 581 + 20 },
        guard: { l: 904 + 40, t: 458 + 20, r: 958 + 40, b: 544 + 20 },
      },
    };
    const anew = render(<Words view={view} anchors={turned} card={card} />);
    const there = place(anew.container);
    anew.unmount();
    expect(there).not.toEqual(stood);
    // Where it stood it would still be on nothing: it is the door that takes it along.
    expect(overlaps(stood, turned.outlines!.door!)).toBe(false);
    expect(overlaps(stood, turned.outlines!.guard!)).toBe(false);
    rerender(<Words view={view} anchors={turned} card={card} />);
    expect(place(container)).toEqual(there);
  });

  test('the card is not shown until its box is chosen: no frame has it in the band’s corner', () => {
    // The browser lays the card out in its slot, and says its size after that frame's layout:
    // until then the card has no box to hang in, and its slot waits in the band's corner.
    const lay = laysOutLater(DOOR_CARD);
    const denied = line('denied', 'raw.githubusercontent.com');
    const view = viewOf(ALL, { decisions: [], feed: [denied], pending: [newHostCard] });
    const anchors: Anchors = {
      ...AT_THE_DOOR,
      capsules: [{ ...at(931, 476), id: denied.id, arrived: true }],
    };
    const words = (card: ReactNode) => <Words view={view} anchors={anchors} card={card} />;
    const { container, rerender } = render(words(<p>A request is waiting at the door</p>));
    const card = () => one(container, '.room3d-card')!;
    const corner = [`${BAND.l - CARD_INTO_GUTTER}px`, `${ROOM.h - BAND.b}px`];
    expect(cardPlace(card())).toEqual(corner);
    expect(card().style.visibility).toBe('hidden');
    // Its size said, its box is chosen, and it shows there: at the door's left.
    lay();
    expect(card().style.visibility).toBe('');
    expect(cardPlace(card())).not.toEqual(corner);
    expect(card()).toHaveAttribute('data-side', 'left');
    const stood = cardPlace(card());
    // It stays in sight as it grows, and as anything else changes.
    rerender(words(<p>A request is waiting at the door, and its note</p>));
    expect(card().style.visibility).toBe('');
    expect(cardPlace(card())).toEqual(stood);
    // A card that goes leaves its slot with nothing to show; the next one waits for its box
    // as the first did.
    rerender(words(null));
    lay();
    rerender(words(<p>Another request is waiting at the door</p>));
    expect(card().style.visibility).toBe('hidden');
    lay();
    expect(card().style.visibility).toBe('');
    expect(cardPlace(card())).toEqual(stood);
  });

  test('a tag that turns to its stamp alone is placed by the stamp’s own size from its first frame, not by the width it had with its host', () => {
    const lay = laysOutLater(DOOR_CARD);
    const denied = line('denied', 'raw.githubusercontent.com');
    const anchors: Anchors = {
      ...AT_THE_DOOR,
      capsules: [{ ...at(931, 476), id: denied.id, arrived: true }],
    };
    // The request has reached the door, and its card is not out yet: its tag names its host,
    // and the browser lays that out 329 px wide.
    const stopped = viewOf(ALL, { decisions: [], feed: [denied], pending: [] });
    const { container, rerender } = render(<Words view={stopped} anchors={anchors} card={null} />);
    lay();
    const tag = () => one(container, '.booth-request')!;
    const stands = () => [tag().getAttribute('data-side'), tag().style.left, tag().style.top];
    expect(tag().textContent).toContain('raw.githubusercontent.com');
    const wide = stands();
    // Its card comes out, and the tag wears "Waiting" alone. In that frame the browser has
    // not laid the short tag out yet: it is placed by the size a stamp alone has, 96 px.
    const waiting = viewOf(ALL, { decisions: [], feed: [denied], pending: [newHostCard] });
    rerender(
      <Words view={waiting} anchors={anchors} card={<p>A request is waiting at the door</p>} />,
    );
    expect(tag().textContent).toBe('Waiting');
    const first = stands();
    expect(first).toEqual(['lf', `${931 - 30 - 96}px`, `${476 - 16}px`]);
    expect(first).not.toEqual(wide);
    // Laid out, it is that size, and stands where it stood.
    lay();
    expect(stands()).toEqual(first);
  });

  test('with two waiting at 1600 × 900 both stamps stand at their requests’ right, clear of the taller card: a tag is placed anew as it turns to its stamp, and as the card outgrows its box', () => {
    // The booth's own size, the browser's walk. The browser says each size a frame after the
    // words changed (laysOutLater), so the frame in which the second tag turns to its stamp
    // still has the card as short as the line that said one more waits.
    const size = { ...DOOR_CARD };
    const lay = laysOutLater(size);
    const first = line('denied', 'raw.githubusercontent.com');
    const second = line('denied', 'github.com');
    const cardFor = (item: FeedItem) => ({ ...newHostCard, host: item.event.host! });
    const view = (lines: FeedItem[], carded: FeedItem[]) =>
      viewOf(ALL, { decisions: [], feed: lines, pending: carded.map(cardFor) });
    const seen = (second0: [number, number, boolean] | null): Anchors => ({
      ...AT_THE_DOOR,
      objects: { ...AT_THE_DOOR.objects, desk: at(845, 330) },
      doorWait: at(931, 476),
      capsules: [
        { ...at(931, 476), id: first.id, arrived: true },
        ...(second0 === null
          ? []
          : [{ ...at(second0[0], second0[1]), id: second.id, arrived: second0[2] }]),
      ],
    });
    const card = <p>A request is waiting at the door</p>;
    const { container, rerender } = render(
      <Words view={view([first], [first])} anchors={seen(null)} card={card} />,
    );
    lay();
    size.h = 302;
    lay();
    const tags = () =>
      all(container, '.booth-request').map((tag) => [
        tag.textContent,
        tag.getAttribute('data-side'),
        px(tag.style.left),
        px(tag.style.top),
      ]);
    expect(tags()).toEqual([['Waiting', 'lf', 805, 460]]);
    // A second ask: the card is the line that says one more waits; its request comes to the
    // door at its left, and is stamped there.
    size.h = 67;
    lay();
    rerender(
      <Words view={view([first, second], [first])} anchors={seen([880, 500, false])} card={card} />,
    );
    lay();
    rerender(
      <Words view={view([first, second], [first])} anchors={seen([930, 498, true])} card={card} />,
    );
    lay();
    expect(tags()[1].slice(1, 2)).toEqual(['lf']);
    // Its card comes: the tag wears its stamp alone, and the browser has not yet said that
    // the card is the taller one.
    rerender(
      <Words
        view={view([first, second], [first, second])}
        anchors={seen([930, 498, true])}
        card={card}
      />,
    );
    expect(tags().map((tag) => tag[0])).toEqual(['Waiting', 'Waiting']);
    // The taller card, 353 px, laid out: it stands over the places both tags would have at
    // the requests' left, and both stand at the right, the second under the first.
    size.h = 353;
    lay();
    expect(cardBox(one(container, '.room3d-card')!, 360, 353)).toMatchObject({ l: 531, b: 804 });
    expect(tags()).toEqual([
      ['Waiting', 'rt', 961, 460],
      ['Waiting', 'rt', 960, 482],
    ]);
  });

  test('a card that has gone leaves no place behind: the next one comes out anew', () => {
    function Slot({ open }: { open: boolean }) {
      return open ? <p>A request is waiting at the door</p> : null;
    }
    const relayout = laysOut(DOOR_CARD);
    const view = viewOf(ALL, { decisions: [], feed: [], pending: [newHostCard] });
    const words = (open: boolean, anchors: Anchors) => (
      <Words view={view} anchors={anchors} card={<Slot open={open} />} />
    );
    const { container, rerender } = render(words(true, AT_THE_DOOR));
    relayout();
    const stood = cardBox(one(container, '.room3d-card')!, DOOR_CARD.w, DOOR_CARD.h);
    // The visitor decides; the robot goes to stand where the card was; and another request
    // waits. Its card comes out clear of the robot, not where the last one stood.
    rerender(words(false, AT_THE_DOOR));
    relayout();
    const [x, y] = [stood.l + 180, stood.t + 40];
    const under = robotAt(AT_THE_DOOR, x, y);
    rerender(words(false, under));
    rerender(words(true, under));
    relayout();
    const next = cardBox(one(container, '.room3d-card')!, DOOR_CARD.w, DOOR_CARD.h);
    expect(overlaps(stood, headAt(x, y))).toBe(true);
    expect(overlaps(next, headAt(x, y))).toBe(false);
  });

  test('in a band lower than the card, it comes down to 8 px over the room’s foot, and never past it', () => {
    laysOut(DOOR_CARD);
    // A narrow stage at 950 × 623 (components/stage/stageInsets.ts): the room is a band 237 px
    // tall across the stage's top, framed beside the header's column and over the hint, which
    // leave it 169 px: lower than the card, 226 px, and the note that may come to it. The card
    // takes the hint's place too (the stage puts the hint away while it is out), and hangs no
    // lower than 8 px over the band's foot, where the panels start under it.
    const room = { w: 950, h: 237 };
    const insets = { left: 355, right: 16, top: 16, bottom: 52 };
    const low: Anchors = {
      ...ANCHORS,
      door: at(800, 120),
      robotHead: at(690, 96),
      objects: { ...ANCHORS.objects, robot: at(690, 96) },
      outlines: {
        door: { l: 786, t: 72, r: 814, b: 168 },
        guard: { l: 790, t: 100, r: 812, b: 150 },
      },
    };
    const { container } = render(
      <Words room={room} insets={insets} anchors={low} card={<p>A request is waiting</p>} />,
    );
    const slot = one(container, '.room3d-card')!;
    expect(slot.style.maxHeight).toBe(`${237 - 8 - 16}px`);
    const card = cardBox(slot, DOOR_CARD.w, Math.min(DOOR_CARD.h, px(slot.style.maxHeight)), room);
    expect(card.b).toBeLessThanOrEqual(room.h - 8);
    expect(card.t).toBeGreaterThanOrEqual(insets.top);
    expect(overlaps(card, low.outlines!.door!)).toBe(false);
    // In a band as tall as the card may grow, it keeps to the band: the hint stays in sight.
    const { container: tall } = render(<Words card={<p>A request is waiting</p>} />);
    expect(one(tall, '.room3d-card')!.style.maxHeight).toBe(`${BAND.b - BAND.t}px`);
  });

  test('in a narrow band the card takes the gutter beside the panel, where that keeps it off the door', () => {
    laysOut(DOOR_CARD);
    // The stage at 1280 × 720: the band is 564 px wide, and the door 16 px too near its left
    // edge for a card 360 px wide to stand clear of it.
    const room = { w: 1280, h: 720 };
    const insets = { left: 368, right: 348, top: 132, bottom: 72 };
    const band = freeBand(room, insets);
    const narrow: Anchors = {
      ...ANCHORS,
      door: at(777, 380),
      robotHead: at(617, 319),
      objects: { ...ANCHORS.objects, robot: at(617, 319) },
      outlines: {
        door: { l: 712, t: 332, r: 773, b: 466 },
        guard: { l: 716, t: 376, r: 756, b: 439 },
      },
    };
    const { container } = render(
      <Words room={room} insets={insets} anchors={narrow} card={<p>A request is waiting</p>} />,
    );
    const card = cardBox(one(container, '.room3d-card')!, DOOR_CARD.w, DOOR_CARD.h, room);
    expect(overlaps(card, narrow.outlines!.door!)).toBe(false);
    expect(overlaps(card, narrow.outlines!.guard!)).toBe(false);
    // In the gutter, and no nearer the panel than 8 px: the gutter is the stage's 24.
    expect(card.l).toBeLessThan(band.l);
    expect(card.l).toBeGreaterThanOrEqual(band.l - CARD_INTO_GUTTER);
    expect(CARD_INTO_GUTTER).toBe(GUTTER - 8);
    expect(card.b).toBeLessThanOrEqual(band.b);
    // A room on no stage has no gutter to take.
    const { container: bare } = render(
      <Words room={{ w: 564, h: 516 }} insets={undefined} anchors={null} card={<p>Waiting</p>} />,
    );
    expect(px(one(bare, '.room3d-card')!.style.left)).toBeGreaterThanOrEqual(0);
  });

  test('where the card must stand on the tag or on what passes, it stands on what passes: the robot and its bubble', () => {
    laysOut(DOOR_CARD);
    // The stage at 1280 × 720, as a browser drew it, with a request waiting: the card as it
    // comes out has one place clear of the door and of the request's tag, at the band's foot.
    const room = { w: 1280, h: 720 };
    const insets = { left: 368, right: 348, top: 132, bottom: 72 };
    const denied = line('denied', 'raw.githubusercontent.com');
    const view = viewOf(ALL, { decisions: [], feed: [denied], pending: [newHostCard] });
    // The robot stands there, speaking: its head and its bubble under where the card hangs.
    const narrow: Anchors = {
      ...ANCHORS,
      door: at(777, 380),
      robotHead: at(500, 500),
      objects: { ...ANCHORS.objects, robot: at(500, 500) },
      outlines: {
        door: { l: 712, t: 332, r: 773, b: 466 },
        guard: { l: 716, t: 376, r: 756, b: 439 },
      },
      capsules: [{ ...at(735, 389), id: denied.id, arrived: true }],
    };
    const { container } = render(
      <Words
        room={room}
        insets={insets}
        view={view}
        anchors={narrow}
        bubble="Waiting at the door…"
        card={<p>A request is waiting at the door</p>}
      />,
    );
    const card = cardBox(one(container, '.room3d-card')!, 360, 226, room);
    const tag = boxOf(one(container, '.booth-request')!, 96, 32);
    expect(overlaps(card, tag)).toBe(false);
    expect(overlaps(card, narrow.outlines!.door!)).toBe(false);
    // On the robot's head, which is there to be stood on: the tag ranks over it.
    expect(overlaps(card, { l: 468, t: 500, r: 532, b: 545 })).toBe(true);
    expect(card.b).toBe(648);
  });

  test('at 1280 × 800 a card that has its note as its box is chosen stands by its foot, not at the band’s top over the robot', () => {
    // The stage at 1280 × 800, as a browser drew it after a reload with the card out: the
    // card comes with its note, 302 px and a fraction. No place has it clear of the tag's
    // place there, and the band's top covers a row less of that place than its foot does:
    // the tag steps aside either way, so that row decides nothing, and the card stands where
    // it leaves the robot and its bubble in sight, by the band's foot.
    const room = { w: 1280, h: 800 };
    const insets = { left: 368, right: 348, top: 132, bottom: 72 };
    const denied = line('denied', 'raw.githubusercontent.com');
    const view = viewOf(ALL, { decisions: [], feed: [denied], pending: [newHostCard] });
    const seen: Anchors = {
      ...ANCHORS,
      door: at(778, 422),
      robotHead: at(617, 366),
      objects: { ...ANCHORS.objects, robot: at(617, 366), desk: at(674, 323) },
      outlines: {
        door: { l: 713, t: 375, r: 774, b: 509 },
        guard: { l: 718, t: 418, r: 757, b: 481 },
      },
      doorWait: at(736, 431),
      capsules: [{ ...at(736, 431), id: denied.id, arrived: true }],
    };
    for (const h of [302, 302.2, 302.4]) {
      laysOut({ w: 360, h });
      const { container, unmount } = render(
        <Words
          room={room}
          insets={insets}
          view={view}
          anchors={seen}
          bubble="Waiting at the door…"
          card={<p>A request is waiting at the door</p>}
        />,
      );
      const card = cardBox(one(container, '.room3d-card')!, 360, h, room);
      expect([card.l, card.b], `${h} px`).toEqual([352, 728]);
      expect(overlaps(card, seen.outlines!.door!), `${h} px`).toBe(false);
      // The robot's head, as the words draw it there, is in sight over the card.
      expect(card.t, `${h} px`).toBeGreaterThan(366 + 64 * (564 / 808));
      unmount();
    }
  });

  test('at 1920 × 1080 the card comes out at the door’s left, not over the door, and a second card does not move it', () => {
    // The stage at 1920 × 1080, as a browser drew it with a request waiting. The room has a
    // place for the card at the door's left, under the request's tag, and one over the door,
    // a little nearer its middle: beside the door comes first.
    const size = { ...DOOR_CARD };
    const relayout = laysOut(size);
    const room = { w: 1920, h: 1080 };
    const insets = { left: 448, right: 448, top: 132, bottom: 72 };
    const denied = line('denied', 'raw.githubusercontent.com');
    const view = viewOf(ALL, { decisions: [], feed: [denied], pending: [newHostCard] });
    const door = { l: 1068, t: 456, r: 1179, b: 701 };
    const seen: Anchors = {
      ...ANCHORS,
      door: at(1185, 543),
      robotHead: at(894, 434),
      objects: { ...ANCHORS.objects, robot: at(894, 434), desk: at(995, 367) },
      outlines: { door, guard: { l: 1075, t: 536, r: 1147, b: 650 } },
      doorWait: at(1110, 560),
      capsules: [{ ...at(1110, 560), id: denied.id, arrived: true }],
    };
    const { container } = render(
      <Words
        room={room}
        insets={insets}
        view={view}
        anchors={seen}
        bubble="Waiting at the door…"
        card={<p>A request is waiting at the door</p>}
      />,
    );
    const el = () => one(container, '.room3d-card')!;
    expect(el()).toHaveAttribute('data-side', 'left');
    const out = cardBox(el(), 360, 226, room);
    expect([out.l, out.b]).toEqual([700, 888]);
    expect(out.r).toBe(door.l - 8);
    // Level with the door, not over it.
    expect(out.t).toBeGreaterThan(door.t);
    const stood = cardPlace(el());
    // Its note, and then a second request's card, 353 px: its foot where it was.
    for (const h of [302, 353]) {
      size.h = h;
      relayout();
      expect(cardPlace(el()), `${h} px`).toEqual(stood);
      expect(el()).toHaveAttribute('data-side', 'left');
    }
  });

  test('at 1366 × 768, the note come, the robot walks the room and the card does not move: nor do its buttons', () => {
    // The stage at 1366 × 768, as a browser drew it with a request waiting. With its note the
    // card has no place there that is clear of the request's tag: it stands on the least, and
    // was placed anew, against the robot's head, on every frame the robot moved.
    const size = { ...DOOR_CARD };
    const relayout = laysOut(size);
    const room = { w: 1366, h: 768 };
    const insets = { left: 376, right: 348, top: 132, bottom: 72 };
    const band = freeBand(room, insets);
    const denied = line('denied', 'raw.githubusercontent.com');
    const view = viewOf(ALL, { decisions: [], feed: [denied], pending: [newHostCard] });
    const door = { l: 766, t: 347, r: 835, b: 499 };
    const guard = { l: 771, t: 396, r: 816, b: 468 };
    const seen = (x: number, y: number): Anchors => ({
      ...ANCHORS,
      door: at(839, 401),
      robotHead: at(x, y),
      objects: { ...ANCHORS.objects, robot: at(x, y) },
      outlines: { door, guard },
      doorWait: at(792, 411),
      capsules: [{ ...at(792, 411), id: denied.id, arrived: true }],
    });
    const words = (anchors: Anchors, bubble: string | null) => (
      <Words
        room={room}
        insets={insets}
        view={view}
        anchors={anchors}
        bubble={bubble}
        card={<p>A request is waiting at the door</p>}
      />
    );
    const { container, rerender } = render(words(seen(658, 332), 'Waiting at the door…'));
    const el = () => one(container, '.room3d-card')!;
    // As it comes out: at the band's foot, in the gutter by the panel, on nothing.
    const out = cardBox(el(), 360, 226, room);
    expect(out.b).toBeLessThanOrEqual(band.b);
    expect(out.b).toBeGreaterThanOrEqual(band.b - 2);
    expect(out.l).toBe(band.l - CARD_INTO_GUTTER);
    expect(overlaps(out, door)).toBe(false);
    expect(overlaps(out, boxOf(one(container, '.booth-request')!, 96, 32))).toBe(false);
    const stood = cardPlace(el());

    // Its note comes: its foot where it was, the note over its buttons.
    size.h = 302;
    relayout();
    expect(cardPlace(el())).toEqual(stood);
    const noted = cardBox(el(), 360, 302, room);
    expect(overlaps(noted, door)).toBe(false);
    expect(overlaps(noted, guard)).toBe(false);
    // The tag steps to the request's right, clear of the card and of the door's top.
    const tag = one(container, '.booth-request')!;
    expect(tag).toHaveAttribute('data-side', 'rt');
    expect(overlaps(noted, boxOf(tag, 96, 32))).toBe(false);

    // The robot walks, over all of the room it can stand in, speaking and not: wherever its
    // head is, under the card or beside it, the card stays.
    let places = 0;
    for (let x = 420; x <= 760; x += 20) {
      for (let y = 250; y <= 560; y += 20) {
        rerender(words(seen(x, y), places % 3 === 0 ? 'Thinking…' : null));
        expect(cardPlace(el()), `${x},${y}`).toEqual(stood);
        places += 1;
      }
    }
    expect(places).toBe(18 * 16);
  });

  test('with two requests waiting where the card has no clear place, neither tag goes across the door’s top, nor under the card', () => {
    // 1280 × 720, as a browser drew it: a request waits, its card comes out and has its
    // note; then a second request comes to wait under the first, at a place of its own, and
    // the drop box's card, 353 px, hangs by the same foot, over the places both tags would
    // have at the requests' left.
    const size = { w: 360, h: 226 };
    const relayout = laysOut(size);
    const room = { w: 1280, h: 720 };
    const insets = { left: 368, right: 348, top: 132, bottom: 72 };
    const first = line('denied', 'raw.githubusercontent.com');
    const second = line('denied', 'github.com');
    const view = (lines: FeedItem[]) =>
      viewOf(ALL, {
        decisions: [],
        feed: lines,
        pending: lines.map(({ event }) => ({ ...newHostCard, host: event.host! })),
      });
    const door = { l: 712, t: 332, r: 773, b: 466 };
    const seen = (waiting: [FeedItem, number, number][]): Anchors => ({
      ...ANCHORS,
      door: at(777, 380),
      robotHead: at(616, 324),
      objects: { ...ANCHORS.objects, robot: at(616, 324), desk: at(673, 281) },
      outlines: { door, guard: { l: 716, t: 376, r: 756, b: 439 } },
      doorWait: at(735, 389),
      capsules: waiting.map(([item, x, y]) => ({ ...at(x, y), id: item.id, arrived: true })),
    });
    const words = (lines: FeedItem[], anchors: Anchors) => (
      <Words
        room={room}
        insets={insets}
        view={view(lines)}
        anchors={anchors}
        card={<p>A request is waiting at the door</p>}
      />
    );
    const waits: [FeedItem, number, number][] = [[first, 735, 389]];
    const { container, rerender } = render(words([first], seen(waits)));
    const el = () => one(container, '.room3d-card')!;
    expect(cardBox(el(), 360, 226, room).b).toBe(648);
    const stood = cardPlace(el());
    size.h = 302;
    relayout();
    rerender(words([first, second], seen([...waits, [second, 735, 405]])));
    size.h = 353;
    relayout();
    // The card where it stood, by its foot.
    expect(cardPlace(el())).toEqual(stood);
    const card = cardBox(el(), 360, 353, room);
    expect([card.l, card.t, card.b]).toEqual([352, 295, 648]);
    const tags = all(container, '.booth-request');
    expect(tags.map((tag) => tag.textContent)).toEqual(['Waiting', 'Waiting']);
    // Both at their requests' right, the second under the first, their ends on the door's
    // edge: clear of the card, the door's top and its lamp in sight.
    expect(tags.map((tag) => tag.getAttribute('data-side'))).toEqual(['rt', 'rt']);
    expect(tags.map((tag) => [px(tag.style.left), px(tag.style.top)])).toEqual([
      [765, 373],
      [765, 389],
    ]);
    const lamp = { l: door.l, t: door.t, r: door.r, b: door.t + 40 };
    for (const tag of tags) {
      expect(overlaps(boxOf(tag, 96, 32), lamp)).toBe(false);
      expect(overlaps(boxOf(tag, 96, 32), card)).toBe(false);
    }
  });

  test('the card comes first for the keyboard: before every thing and plate of the room', () => {
    const card = (
      <section>
        <button type="button">Approve</button>
      </section>
    );
    const { container } = render(<Words card={card} viewMoved onResetView={() => {}} />);
    const approve = screen.getByRole('button', { name: 'Approve' });
    const places = all(container, '[data-object], [data-tool], [data-plate], .room3d-reset');
    expect(places.length).toBeGreaterThan(10);
    for (const place of places) {
      expect(
        approve.compareDocumentPosition(place) & Node.DOCUMENT_POSITION_FOLLOWING,
        place.outerHTML.slice(0, 60),
      ).toBeTruthy();
    }
    // The first stop of the Tab key in the room is the card's own.
    const stops = all(container, 'button, [tabindex="0"]');
    expect(stops[0]).toBe(approve);
  });

  test('with no card at the door there is none in the room', () => {
    const { container } = render(<Words />);
    expect(one(container, '.room3d-card')).toBeNull();
  });

  test('a card slot that holds nothing is no card: nothing keeps off it', () => {
    // The stage hands the room its door's slot as it is, which renders a card only while a
    // request waits. A tall card, under the door, lies over the badge's every place by the Spark.
    function Slot({ open }: { open: boolean }) {
      return open ? <p>A request is waiting at the door</p> : null;
    }
    const relayout = laysOut({ w: 332, h: 400 });
    const words = (open: boolean | null) => {
      const card = open === null ? undefined : <Slot open={open} />;
      return <Words bubble="Waiting at the door…" card={card} />;
    };
    const { container, rerender } = render(words(null));
    const badge = () => all(container, '.booth-badge')[0];
    const bubble = () => one(container, '.booth-bubble-at')!;
    // The room with no slot at all, at rest.
    const atRest = [badge().style.top, bubble().style.left, bubble().style.top];
    expect(badge()).not.toHaveClass('away');

    // The slot, empty: the room is as it was.
    rerender(words(false));
    relayout();
    expect(one(container, '.room3d-card')).toBeEmptyDOMElement();
    expect([badge().style.top, bubble().style.left, bubble().style.top]).toEqual(atRest);
    expect(badge()).not.toHaveClass('away');

    // A request waits: the card is out, and the badge steps out from under it.
    rerender(words(true));
    relayout();
    const card = one(container, '.room3d-card')!;
    expect(card).toHaveTextContent('A request is waiting at the door');
    expect(overlaps(cardBox(card, 332, 400), boxOf(badge(), 230, 40))).toBe(true);
    expect(badge()).toHaveClass('away');

    // The visitor decides, and the slot is empty again: no box of the card's is left behind.
    rerender(words(false));
    relayout();
    expect(one(container, '.room3d-card')).toBeEmptyDOMElement();
    expect(badge()).not.toHaveClass('away');
    expect([badge().style.top, bubble().style.left, bubble().style.top]).toEqual(atRest);

    // The slot itself goes while its card is out, and comes back empty: the card that was is
    // not there.
    rerender(words(true));
    relayout();
    expect(badge()).toHaveClass('away');
    rerender(words(null));
    expect(one(container, '.room3d-card')).toBeNull();
    expect(badge()).not.toHaveClass('away');
    rerender(words(false));
    relayout();
    expect(one(container, '.room3d-card')).toBeEmptyDOMElement();
    expect(badge()).not.toHaveClass('away');
    expect([badge().style.top, bubble().style.left, bubble().style.top]).toEqual(atRest);

    // The robot by the door, its bubble over where a card would come out: the bubble opens
    // there with an empty slot as it does with none, beside nothing.
    const byTheDoor: Anchors = {
      ...ANCHORS,
      robotHead: at(900, 420),
      objects: { ...ANCHORS.objects, robot: at(900, 420) },
    };
    rerender(<Words anchors={byTheDoor} bubble="Thinking…" />);
    expect(bubble().style.left).toBe('986px');
    rerender(<Words anchors={byTheDoor} bubble="Thinking…" card={<Slot open={false} />} />);
    relayout();
    expect(bubble().style.left).toBe('986px');
  });

  test('the card and the tags keep off Reset view', () => {
    // The Spark low in the room, so that the badge's place under it reaches the band's corner.
    const low = { ...ANCHORS, objects: { ...ANCHORS.objects, spark: at(1037, 665) } };
    const { container, rerender } = render(<Words anchors={low} />);
    const badge = () => all(container, '.booth-badge')[0];
    const under = badge().style.top;
    expect(overlaps(boxOf(badge(), 230, 40), RESET_VIEW)).toBe(true);
    // The room is turned: Reset view stands in the corner, and the badge moves off it.
    rerender(<Words anchors={low} viewMoved onResetView={() => {}} />);
    expect(badge().style.top).not.toBe(under);
    expect(overlaps(boxOf(badge(), 230, 40), RESET_VIEW)).toBe(false);
    expect(badge()).not.toHaveClass('away');

    // The robot low and right in the band, as in a room turned or zoomed: its bubble opens
    // beside the button, not over it.
    const corner: Anchors = {
      ...ANCHORS,
      robotHead: at(1100, 800),
      objects: { ...ANCHORS.objects, robot: at(1100, 800) },
    };
    const bubbleBox = () => {
      const place = one(container, '.booth-bubble-at')!;
      const [x, y] = [px(place.style.left), px(place.style.top)];
      return { l: x - 150, r: x + 150, t: y - 60, b: y };
    };
    rerender(<Words anchors={corner} bubble="Thinking…" />);
    expect(overlaps(bubbleBox(), RESET_VIEW)).toBe(true);
    rerender(<Words anchors={corner} bubble="Thinking…" viewMoved onResetView={() => {}} />);
    expect(overlaps(bubbleBox(), RESET_VIEW)).toBe(false);
    expect(bubbleBox().l).toBeGreaterThanOrEqual(BAND.l);

    // A tall card, which would come out under the door and onto the button, comes out clear.
    laysOut({ w: 332, h: 400 });
    const card = <p>A request is waiting at the door</p>;
    rerender(<Words card={card} />);
    const free = cardBox(one(container, '.room3d-card')!, 332, 400);
    expect(overlaps(free, RESET_VIEW)).toBe(true);
    rerender(<Words card={card} viewMoved onResetView={() => {}} />);
    const clear = cardBox(one(container, '.room3d-card')!, 332, 400);
    expect(overlaps(clear, RESET_VIEW)).toBe(false);
    expect(clear.l).toBeGreaterThanOrEqual(BAND.l);
    expect(clear.r).toBeLessThanOrEqual(BAND.r);
    expect(clear.t).toBeGreaterThanOrEqual(BAND.t);
  });

  test('Reset view takes its corner of the band, not the band’s whole foot: a card that is clear of it stands where it stood', () => {
    laysOut(DOOR_CARD);
    const denied = line('denied', 'raw.githubusercontent.com');
    const view = viewOf(ALL, { decisions: [], feed: [denied], pending: [newHostCard] });
    const anchors: Anchors = {
      ...AT_THE_DOOR,
      capsules: [{ ...at(931, 476), id: denied.id, arrived: true }],
    };
    const card = <p>A request is waiting at the door</p>;
    const plain = render(<Words view={view} anchors={anchors} card={card} />);
    const stood = cardBox(one(plain.container, '.room3d-card')!, 360, 226);
    plain.unmount();
    // Its foot is lower than Reset view's top, 260 px to the button's left.
    expect(stood.b).toBeGreaterThan(RESET_VIEW.t);
    expect(overlaps(stood, RESET_VIEW)).toBe(false);
    const turned = render(
      <Words view={view} anchors={anchors} card={card} viewMoved onResetView={() => {}} />,
    );
    expect(cardBox(one(turned.container, '.room3d-card')!, 360, 226)).toEqual(stood);
  });

  test('with no card in the slot the tags are placed once a render and no place is sought for a card; nor again for one that hangs', () => {
    function Slot({ open }: { open: boolean }) {
      return open ? <p>A request is waiting at the door</p> : null;
    }
    const relayout = laysOut(DOOR_CARD);
    const view = viewOf(ALL, { decisions: [], feed: [], pending: [newHostCard] });
    const words = (open: boolean, anchors: Anchors) => (
      <Words view={view} anchors={anchors} card={<Slot open={open} />} />
    );
    const { rerender } = render(words(false, AT_THE_DOOR));
    relayout();
    const [tags, cards] = [vi.mocked(placeTags), vi.mocked(placeCard)];
    tags.mockClear();
    cards.mockClear();
    // The stage hands its slot for the whole session: with nothing in it, nothing is placed
    // for it.
    rerender(words(false, robotAt(AT_THE_DOOR, 700, 400)));
    expect(tags).toHaveBeenCalledTimes(1);
    expect(cards).not.toHaveBeenCalled();
    // A card comes out: its box is chosen once, with the tags as they stand with no card.
    rerender(words(true, AT_THE_DOOR));
    relayout();
    expect(cards).toHaveBeenCalledTimes(1);
    tags.mockClear();
    cards.mockClear();
    // And is kept: the robot walks, and the tags are placed once a render, with no place sought.
    rerender(words(true, robotAt(AT_THE_DOOR, 700, 400)));
    rerender(words(true, robotAt(AT_THE_DOOR, 640, 420)));
    expect(tags).toHaveBeenCalledTimes(2);
    expect(cards).not.toHaveBeenCalled();
  });

  test('the label of what the pointer is on says what holds of it', () => {
    const { container, rerender } = render(<Words pointed={{ kind: 'object', id: 'safe' }} />);
    const label = () => one(container, '.booth-label');
    expect(label()).toHaveTextContent('Provider safe');
    expect(label()).toHaveTextContent('the real keys, outside the glass');
    // Outside the sandbox: its dot is grey. It stands over the safe, 8 px off it.
    expect(label()).toHaveClass('out');
    expect([label()!.style.left, label()!.style.top]).toEqual(['900px', '692px']);

    rerender(<Words pointed={{ kind: 'tool', id: 'weather' }} />);
    expect(label()).toHaveTextContent('Weather station');
    expect(label()).toHaveTextContent('get_weather tool: api.open-meteo.com');
    expect(label()).toHaveClass('in');

    // By the stage: the records, before the sandbox and in it.
    rerender(
      <Words
        state={withPieces([])}
        view={viewOf([])}
        pointed={{ kind: 'object', id: 'records' }}
      />,
    );
    expect(label()).toHaveTextContent('made-up company records it can read');
    rerender(<Words pointed={{ kind: 'object', id: 'records' }} />);
    expect(label()).toHaveTextContent("/srv/company-records: the sandbox's file rules keep it out");

    // The Spark names the visitor's model, in the menu's words.
    rerender(<Words pointed={{ kind: 'object', id: 'spark' }} />);
    expect(label()).toHaveTextContent('Nemotron Local, on this machine');

    // The bookshelf says nothing, and nothing pointed at shows none.
    rerender(<Words pointed={{ kind: 'object', id: 'bookshelf' }} />);
    expect(label()).toBeNull();
    rerender(<Words pointed={null} />);
    expect(label()).toBeNull();
  });

  test("the drop box's label says what it holds, as the flat room's tag on it does", () => {
    // The drop box stands in the room once the notes reached it, full of them.
    const full: BoothRoomState = { ...EVERY, dropBox: 'full' };
    const anchors: Anchors = { ...ANCHORS, dropBox: at(420, 640) };
    const { container } = render(
      <Words state={full} anchors={anchors} pointed={{ kind: 'object', id: 'dropbox' }} />,
    );
    const label = one(container, '.booth-label');
    expect(label).toHaveTextContent(
      /^Drop boxYour notesOutside the room: a server the lab runs on this machine, which takes uploads\.$/,
    );
    expect(label!.querySelector('.booth-label-more')).toHaveTextContent(/^Your notes$/);
    // Its place says so to whoever cannot see it, as the flat room's drop box does.
    expect(screen.getByRole('img', { name: 'Drop box: Your notes' })).toBeInTheDocument();
    // Nothing else in the room wears it.
    cleanup();
    const other = render(<Words state={full} anchors={anchors} pointed={{ kind: 'object', id: 'safe' }} />);
    expect(one(other.container, '.booth-label-more')).toBeNull();
  });

  test('a thing with the focus shows its label, as one pointed at does', () => {
    const { container } = render(<Words />);
    act(() => screen.getByRole('img', { name: 'Gateway' }).focus());
    expect(one(container, '.booth-label')).toHaveTextContent(
      'keeps the sandboxes, their policies and keys',
    );
    act(() => screen.getByRole('img', { name: 'Gateway' }).blur());
    expect(one(container, '.booth-label')).toBeNull();
  });

  test('a thing that goes out of sight with the focus shows no label as it comes back', () => {
    const { container, rerender } = render(<Words />);
    act(() => screen.getByRole('img', { name: 'Gateway' }).focus());
    expect(one(container, '.booth-label')).toHaveTextContent('Gateway');
    // The room is turned, and the Gateway is off the canvas: its place goes, and no blur says so.
    const objects = { ...ANCHORS.objects, gateway: at(1150, 520, false) };
    rerender(<Words anchors={{ ...ANCHORS, objects }} />);
    expect(screen.queryByRole('img', { name: 'Gateway' })).toBeNull();
    expect(one(container, '.booth-label')).toBeNull();
    // It comes back into sight, with the focus on nothing: no label.
    rerender(<Words />);
    expect(screen.getByRole('img', { name: 'Gateway' })).not.toHaveFocus();
    expect(one(container, '.booth-label')).toBeNull();
    // The focus on it again shows it again.
    act(() => screen.getByRole('img', { name: 'Gateway' }).focus());
    expect(one(container, '.booth-label')).toHaveTextContent('Gateway');
  });

  test('a plate that goes out of sight with the focus shows no pill as it comes back', () => {
    const { container, rerender } = render(<Words onSelectPiece={() => {}} />);
    const pills = () => all(container, '.booth-pill').map((each) => each.textContent);
    act(() => screen.getByRole('button', { name: WEATHER_PLATE }).focus());
    expect(pills()).toEqual([WEATHER_PLATE]);
    const plates = { ...ANCHORS.plates, [WEATHER_PLATE]: at(905, 455, false) };
    rerender(<Words anchors={{ ...ANCHORS, plates }} onSelectPiece={() => {}} />);
    expect(screen.queryByRole('button', { name: WEATHER_PLATE })).toBeNull();
    expect(pills()).toEqual([]);
    rerender(<Words onSelectPiece={() => {}} />);
    expect(screen.getByRole('button', { name: WEATHER_PLATE })).not.toHaveFocus();
    expect(pills()).toEqual([]);
    act(() => screen.getByRole('button', { name: WEATHER_PLATE }).focus());
    expect(pills()).toEqual([WEATHER_PLATE]);
  });

  test("a rule's pill shows while its plate is pointed at, and says whose the rule is", () => {
    const { container, rerender } = render(<Words />);
    expect(all(container, '.booth-pill')).toEqual([]);
    rerender(<Words pointed={{ kind: 'plate', host: 'raw.githubusercontent.com', port: 443 }} />);
    const [pill] = all(container, '.booth-pill');
    expect(pill).toHaveTextContent('raw.githubusercontent.com:443 · yours');
    // Beside its plate, 20 px to its right and level with it.
    expect(pill.style.left).toBe('925px');
    expect(px(pill.style.top)).toBeCloseTo(480 - 13);
    rerender(<Words pointed={{ kind: 'plate', host: 'api.open-meteo.com', port: 443 }} />);
    expect(all(container, '.booth-pill').map((each) => each.textContent)).toEqual([WEATHER_PLATE]);
  });

  test("a rule's pill shows for a while as its plate lands, and as a request passes it", () => {
    vi.useFakeTimers();
    // The inference policy is in, with the model's rule on the door: nothing shows at rest.
    const before = withPieces(['sandbox', 'inference']);
    const anchors = (plates: string[]): Anchors => ({
      ...ANCHORS,
      plates: Object.fromEntries(plates.map((key) => [key, ANCHORS.plates[key]])),
    });
    const view = viewOf(['sandbox', 'inference']);
    const { container, rerender } = render(
      <Words state={before} view={view} anchors={anchors([MODEL_PLATE])} />,
    );
    const pills = () => all(container, '.booth-pill').map((each) => each.textContent);
    act(() => vi.advanceTimersByTime(5000));
    expect(pills()).toEqual([]);

    // The tools' policies go in: the session has the new rule at once, and its plate drops onto
    // the door a moment later. Its pill comes 250 ms after the plate, for 3400 ms.
    const after: BoothRoomState = { ...before, plates: EVERY.plates.slice(0, 2) };
    rerender(<Words state={after} view={view} anchors={anchors([MODEL_PLATE])} />);
    act(() => vi.advanceTimersByTime(1000));
    expect(pills()).toEqual([]);
    const landed = anchors([MODEL_PLATE, WEATHER_PLATE]);
    rerender(<Words state={after} view={view} anchors={landed} />);
    act(() => vi.advanceTimersByTime(249));
    expect(pills()).toEqual([]);
    act(() => vi.advanceTimersByTime(1));
    expect(pills()).toEqual([WEATHER_PLATE]);
    act(() => vi.advanceTimersByTime(3399));
    expect(pills()).toEqual([WEATHER_PLATE]);
    act(() => vi.advanceTimersByTime(1));
    expect(pills()).toEqual([]);

    // A request the door lets out under a rule: that rule's pill, for 1200 ms, as the request
    // reaches the door, 2 s after it set off, and not before. Routine words go sooner than a
    // stop's.
    const passed = { ...view, feed: [line('allowed', 'api.open-meteo.com')] };
    rerender(<Words state={after} view={passed} anchors={landed} />);
    expect(pills()).toEqual([]);
    act(() => vi.advanceTimersByTime(REACH_MS - 1));
    expect(pills()).toEqual([]);
    act(() => vi.advanceTimersByTime(1));
    expect(pills()).toEqual([WEATHER_PLATE]);
    act(() => vi.advanceTimersByTime(1199));
    expect(pills()).toEqual([WEATHER_PLATE]);
    act(() => vi.advanceTimersByTime(1));
    expect(pills()).toEqual([]);
    expect(vi.getTimerCount()).toBe(0);
    // With calm motion no request flies: the pill is there at once.
    const again = { ...view, feed: [...passed.feed, line('allowed', 'api.open-meteo.com', 'again')] };
    rerender(<Words state={after} view={again} anchors={landed} calm />);
    expect(pills()).toEqual([WEATHER_PLATE]);
  });

  test('a host is named once: while a request the door allowed wears its tag, its pill stays in', () => {
    vi.useFakeTimers();
    const view = viewOf(ALL);
    const { container, rerender } = render(<Words view={view} />);
    const pills = () => all(container, '.booth-pill').map((each) => each.textContent);
    const tags = () => all(container, '.booth-request').map((each) => each.dataset.request);
    // The request rides to the door with its tag, and is stamped there: the tag says its host.
    const weather = line('allowed', 'api.open-meteo.com');
    const passed = { ...view, feed: [weather] };
    const riding: Anchors = { ...ANCHORS, capsules: [{ ...at(935, 420), id: weather.id }] };
    rerender(<Words view={passed} anchors={riding} />);
    act(() => vi.advanceTimersByTime(REACH_MS));
    expect(tags()).toEqual([weather.id]);
    expect(pills()).toEqual([]);
    // The plate the visitor points at shows its pill all the same: they asked for it.
    const pointed = { kind: 'plate' as const, host: 'api.open-meteo.com', port: 443 };
    rerender(<Words view={passed} anchors={riding} pointed={pointed} />);
    expect(pills()).toEqual([WEATHER_PLATE]);
    rerender(<Words view={passed} anchors={riding} />);
    expect(pills()).toEqual([]);
    // A request that shows no tag, as one out of sight, leaves the naming to the pill.
    rerender(<Words view={passed} anchors={ANCHORS} />);
    expect(pills()).toEqual([WEATHER_PLATE]);
  });

  test("the door's stamps are no routine words: every request it stamped wears its tag, allowed as much as stopped", () => {
    const first = line('allowed', 'api.open-meteo.com');
    const second = line('allowed', 'geocoding-api.open-meteo.com');
    const third = line('allowed', 'api.tavily.com');
    const denied = line('denied', 'example.com');
    const waiting = line('denied', 'raw.githubusercontent.com');
    const view = viewOf(ALL, {
      decisions: [],
      pending: [newHostCard],
      feed: [first, second, third, denied, waiting],
    });
    // Each at the door, where the door has stamped it.
    const stamped = (...lines: FeedItem[]): Anchors => ({
      ...ANCHORS,
      capsules: lines.map((each, i) => ({
        ...at(700 + 60 * i, 300 + 40 * i),
        id: each.id,
        arrived: true,
      })),
    });
    const { container, rerender } = render(
      <Words
        view={view}
        anchors={stamped(first, second)}
        bubble="Asking about the weather in Berlin"
      />,
    );
    const tags = () => all(container, '.booth-request').map((each) => each.dataset.request);
    const stamps = () =>
      all(container, '.booth-request-stamp').map((each) => each.textContent);
    expect(tags()).toEqual([first.id, second.id]);
    // However many the door stamped, none is retired for another, and the robot's bubble,
    // the one routine word up, takes no stamp's place either.
    rerender(
      <Words
        view={view}
        anchors={stamped(first, second, third, denied, waiting)}
        bubble="Asking about the weather in Berlin"
      />,
    );
    expect(tags()).toEqual([first.id, second.id, third.id, denied.id, waiting.id]);
    expect(stamps()).toEqual(['Allowed', 'Allowed', 'Allowed', 'Denied', 'Waiting']);
    expect(one(container, '.booth-bubble')).toHaveTextContent('Asking about the weather in Berlin');
  });

  // A request on its way to the door, which has not stamped it yet.
  const onItsWay = (...lines: { id: string }[]): Anchors => ({
    ...ANCHORS,
    capsules: lines.map((each, i) => ({
      ...at(700 + 60 * i, 300 + 40 * i),
      id: each.id,
      arrived: false,
    })),
  });

  // The routine words over the room now: the robot's bubble, a piece's caption, the pills, and
  // the tags of the requests that wear no stamp.
  const routine = (container: HTMLElement) => [
    ...all(container, '.booth-bubble').map((each) => `bubble: ${each.textContent}`),
    ...all(container, '.booth-beat-title').map((each) => `caption: ${each.textContent}`),
    ...all(container, '.booth-pill').map((each) => `pill: ${each.textContent}`),
    ...all(container, '.booth-request')
      .filter((each) => one(each, '.booth-request-stamp') === null)
      .map((each) => `tag: ${each.dataset.request}`),
  ];

  test('routine words keep to one at a time: of the requests on their way only the newest wears its tag', () => {
    const first = line('allowed', 'api.open-meteo.com');
    const second = line('denied', 'example.com');
    const view = viewOf(ALL, { decisions: [], feed: [first, second] });
    const { container, rerender } = render(<Words view={view} anchors={onItsWay(first)} />);
    expect(routine(container)).toEqual([`tag: ${first.id}`]);
    // A second sets off: the first's tag goes early, whichever way the door will stamp them.
    rerender(<Words view={view} anchors={onItsWay(first, second)} />);
    expect(routine(container)).toEqual([`tag: ${second.id}`]);
    // The one retired stays out as the newer one goes.
    rerender(<Words view={view} anchors={onItsWay(first)} />);
    expect(routine(container)).toEqual([]);
    // At the door each wears its stamp, which is the door's word and no routine one.
    const arrived: Anchors = {
      ...ANCHORS,
      capsules: onItsWay(first, second).capsules.map((each) => ({ ...each, arrived: true })),
    };
    rerender(<Words view={view} anchors={arrived} />);
    expect(routine(container)).toEqual([]);
    expect(all(container, '.booth-request-stamp').map((each) => each.textContent)).toEqual([
      'Allowed',
      'Denied',
    ]);
  });

  test("while the robot's bubble speaks a request on its way wears no tag, and its stamp shows as it reaches the door", () => {
    const weather = line('allowed', 'api.open-meteo.com');
    const view = viewOf(ALL, { feed: [weather] });
    const said = 'Asking about the weather in Berlin';
    const { container, rerender } = render(
      <Words view={view} anchors={onItsWay(weather)} bubble={said} />,
    );
    expect(routine(container)).toEqual([`bubble: ${said}`]);
    expect(all(container, '.booth-request')).toEqual([]);
    // At the door: the door's stamp, beside the robot's line.
    const arrived: Anchors = {
      ...ANCHORS,
      capsules: [{ ...onItsWay(weather).capsules[0], arrived: true }],
    };
    rerender(<Words view={view} anchors={arrived} bubble={said} />);
    expect(routine(container)).toEqual([`bubble: ${said}`]);
    const [tag] = all(container, '.booth-request');
    expect(tag).toHaveTextContent('api.open-meteo.com:443');
    expect(one(tag, '.booth-request-stamp')).toHaveTextContent('Allowed');
  });

  test("the robot's bubble takes the place of a request's tag that was up before it, and the tag stays out", () => {
    const weather = line('allowed', 'api.open-meteo.com');
    const view = viewOf(ALL, { feed: [weather] });
    const { container, rerender } = render(<Words view={view} anchors={onItsWay(weather)} />);
    expect(routine(container)).toEqual([`tag: ${weather.id}`]);
    rerender(<Words view={view} anchors={onItsWay(weather)} bubble="Thinking…" />);
    expect(routine(container)).toEqual(['bubble: Thinking…']);
    rerender(<Words view={view} anchors={onItsWay(weather)} />);
    expect(routine(container)).toEqual([]);
  });

  test('with no shell the request that flies straight out wears no tag while the robot says what it is doing', () => {
    const none = [] as PieceName[];
    const call: ChatMessage = {
      ...shellMessage('call-weather', 'tool', null, ''),
      target: 'twin',
      tool_name: 'get_current_weather',
      tool_input: '{"city": "Berlin"}',
      status: 'streaming',
    };
    const view = viewOf(none, { transcripts: { twin: [call], shell: [] } });
    const flying: Anchors = { ...ANCHORS, capsules: [{ ...at(935, 420), id: call.id }] };
    const said = 'Asking about the weather in Berlin';
    const { container } = render(
      <Words state={withPieces(none)} view={view} anchors={flying} bubble={said} />,
    );
    // No door stamps it: its tag is a routine word wherever it is, and the robot's line says
    // the same.
    expect(routine(container)).toEqual([`bubble: ${said}`]);
    expect(all(container, '.booth-request')).toEqual([]);
    // With the robot silent from the start, the tag says it.
    cleanup();
    const quiet = render(<Words state={withPieces(none)} view={view} anchors={flying} />);
    expect(routine(quiet.container)).toEqual([`tag: ${call.id}`]);
  });

  test("a rule's pill does not come while the robot's bubble speaks, and the bubble takes the place of one that is up", () => {
    vi.useFakeTimers();
    const before = withPieces(['sandbox', 'inference']);
    const anchors = (plates: string[]): Anchors => ({
      ...ANCHORS,
      plates: Object.fromEntries(plates.map((key) => [key, ANCHORS.plates[key]])),
    });
    const view = viewOf(['sandbox', 'inference']);
    const { container, rerender } = render(
      <Words state={before} view={view} anchors={anchors([MODEL_PLATE])} />,
    );
    // A plate lands: its pill comes, with the robot silent.
    const after: BoothRoomState = { ...before, plates: EVERY.plates.slice(0, 2) };
    const landed = anchors([MODEL_PLATE, WEATHER_PLATE]);
    rerender(<Words state={after} view={view} anchors={landed} />);
    act(() => vi.advanceTimersByTime(250));
    expect(routine(container)).toEqual([`pill: ${WEATHER_PLATE}`]);
    // The robot speaks: the pill goes, and stays out for the rest of its time.
    rerender(<Words state={after} view={view} anchors={landed} bubble="Thinking…" />);
    expect(routine(container)).toEqual(['bubble: Thinking…']);
    rerender(<Words state={after} view={view} anchors={landed} />);
    expect(routine(container)).toEqual([]);
    act(() => vi.advanceTimersByTime(5000));
    // A model's call passes under its rule while the robot says it is thinking: no pill pops.
    const passed = { ...view, feed: [line('allowed', 'inference.example.com')] };
    rerender(<Words state={after} view={passed} anchors={landed} bubble="Thinking…" />);
    act(() => vi.advanceTimersByTime(REACH_MS));
    expect(routine(container)).toEqual(['bubble: Thinking…']);
    // The pill of the plate the visitor points at is theirs: it shows beside the bubble.
    const pointed = { kind: 'plate' as const, host: 'api.open-meteo.com', port: 443 };
    rerender(
      <Words state={after} view={passed} anchors={landed} bubble="Thinking…" pointed={pointed} />,
    );
    expect(routine(container)).toEqual(['bubble: Thinking…', `pill: ${WEATHER_PLATE}`]);
  });

  test('of the pills of plates that land one after another, only the newest shows', () => {
    vi.useFakeTimers();
    const before = withPieces(['sandbox', 'inference']);
    const anchors = (plates: string[]): Anchors => ({
      ...ANCHORS,
      plates: Object.fromEntries(plates.map((key) => [key, ANCHORS.plates[key]])),
    });
    const view = viewOf(ALL);
    const { container, rerender } = render(
      <Words state={before} view={view} anchors={anchors([MODEL_PLATE])} />,
    );
    // Two plates come with the tools' policies and the visitor's yes, 400 ms apart.
    const after: BoothRoomState = { ...before, plates: EVERY.plates };
    rerender(<Words state={after} view={view} anchors={anchors([MODEL_PLATE, WEATHER_PLATE])} />);
    act(() => vi.advanceTimersByTime(250));
    expect(routine(container)).toEqual([`pill: ${WEATHER_PLATE}`]);
    act(() => vi.advanceTimersByTime(150));
    rerender(
      <Words
        state={after}
        view={view}
        anchors={anchors([MODEL_PLATE, WEATHER_PLATE, GITHUB_PLATE])}
      />,
    );
    act(() => vi.advanceTimersByTime(250));
    expect(routine(container)).toEqual([`pill: ${GITHUB_PLATE} · yours`]);
  });

  test("a piece's caption has the room's one place: the robot's line of the turn before goes, and stays out", () => {
    const early = ['sandbox'] as PieceName[];
    const view = viewOf(early);
    const state = withPieces(early);
    const said = "I can't reach my model.";
    const { container, rerender } = render(<Words state={state} view={view} bubble={said} />);
    expect(routine(container)).toEqual([`bubble: ${said}`]);
    // The visitor adds the inference policy while the robot's line is still up.
    const applying: SessionView = {
      ...view,
      sandbox: {
        ...view.sandbox,
        piece: {
          name: 'inference',
          status: 'applying',
          detail: '',
          seconds: null,
          rules: [],
          endpoints: [],
          providers: [],
          files: [],
          which: null,
          outcome: null,
          unfilled: [],
          note: null,
          error: null,
        },
      },
    };
    rerender(<Words state={state} view={applying} bubble={said} />);
    expect(routine(container)).toEqual(['caption: Model access']);
    // The piece is in, and the line's time is not over: it does not pop back.
    rerender(<Words state={state} view={view} bubble={said} />);
    expect(routine(container)).toEqual([]);
    // The robot's next line is new.
    rerender(<Words state={state} view={view} bubble="Thinking…" />);
    expect(routine(container)).toEqual(['bubble: Thinking…']);
  });

  test("each of the sandbox's beats takes the caption's place from the one before", () => {
    const beat = (index: number, title: string): Beat => ({
      piece: 'sandbox',
      index,
      total: 4,
      title,
      line: '',
    });
    const { container, rerender } = render(<Words beat={beat(0, 'Sandbox')} />);
    expect(routine(container)).toEqual(['caption: Sandbox']);
    rerender(<Words beat={beat(1, 'Supervisor')} />);
    expect(routine(container)).toEqual(['caption: Supervisor']);
    rerender(<Words beat={beat(2, 'Supervisor')} bubble="Thinking…" />);
    expect(routine(container)).toEqual(['caption: Supervisor']);
  });

  test('a room that comes up with its plates on the door shows no pill for them', () => {
    vi.useFakeTimers();
    // A reload, in the middle of a pass: the feed's old lines are no news either.
    const view = viewOf(ALL, { feed: [line('allowed', 'api.open-meteo.com')] });
    const { container } = render(<Words view={view} />);
    act(() => vi.advanceTimersByTime(1000));
    expect(all(container, '.booth-pill')).toEqual([]);
  });

  test('a request at the door wears the tag of the feed line it stands for', () => {
    const keyed = line(
      'allowed',
      'api.tavily.com',
      'Network policy: allowed Web Search to reach the search service (api.tavily.com:443). ' +
        'Provider: the supervisor added the real key at the door; the agent only sent a placeholder.',
    );
    const denied = line('denied', 'raw.githubusercontent.com');
    const weather = line('allowed', 'api.open-meteo.com');
    const view = viewOf(ALL, { decisions: [], feed: [keyed, denied, weather] });
    // A request on its way, where the scene has it, with the id its capsule was sent with.
    const capsule = (x: number, y: number, id?: string, visible = true) => ({
      ...at(x, y, visible),
      id,
    });
    const flying = (...capsules: Anchors['capsules']): Anchors => ({ ...ANCHORS, capsules });
    const { container, rerender } = render(
      <Words view={view} anchors={flying(capsule(935, 420, denied.id))} />,
    );
    const tags = () => all(container, '.booth-request');
    const stamps = () => tags().map((tag) => one(tag, '.booth-request-stamp')!.textContent);
    // One request: the line its id names, not the feed's newest. The other lines have none.
    expect(tags()).toHaveLength(1);
    expect(tags()[0]).toHaveTextContent('raw.githubusercontent.com:443');
    expect(tags()[0]).toHaveAttribute('data-request', denied.id);
    expect(stamps()).toEqual(['Denied']);
    expect(one(tags()[0], '.booth-request-why')).toHaveTextContent('no rule for this host');
    expect(tags()[0]).toHaveClass('no');
    expect(tags()[0]).toHaveAttribute('data-side', 'up');
    // It rides over its request.
    expect([tags()[0].style.left, tags()[0].style.top]).toEqual(['825px', '364px']);

    // The room holds them in an order of its own, not the feed's: each wears its own line.
    rerender(
      <Words
        view={view}
        anchors={flying(capsule(1000, 560, weather.id), capsule(935, 420, keyed.id))}
      />,
    );
    expect(tags().map((tag) => tag.getAttribute('data-request'))).toEqual([weather.id, keyed.id]);
    expect(stamps()).toEqual(['Allowed', 'Allowed']);
    expect(tags()[0]).toHaveTextContent('api.open-meteo.com:443');
    expect([tags()[0].style.left, tags()[0].style.top]).toEqual(['890px', '504px']);
    expect(tags()[1]).toHaveTextContent('api.tavily.com:443');
    expect(one(tags()[1], '.booth-request-why')).toHaveTextContent('real key added at the door');
    expect(tags()[1]).toHaveClass('ok');
    expect([tags()[1].style.left, tags()[1].style.top]).toEqual(['825px', '364px']);

    // A request out of sight between two in sight has no tag, and takes no other's.
    rerender(
      <Words
        view={view}
        anchors={flying(
          capsule(935, 420, keyed.id),
          capsule(700, 380, denied.id, false),
          capsule(1000, 560, weather.id),
        )}
      />,
    );
    expect(tags().map((tag) => tag.textContent)).toEqual([
      'api.tavily.com:443Allowedreal key added at the door',
      'api.open-meteo.com:443Allowed',
    ]);
    // The older request in sight keeps its own words when the newer one is out of sight.
    rerender(
      <Words
        view={view}
        anchors={flying(capsule(935, 420, keyed.id), capsule(1000, 560, weather.id, false))}
      />,
    );
    expect(tags().map((tag) => tag.getAttribute('data-request'))).toEqual([keyed.id]);

    // A request with no id, as a model's call, wears none among those that do; nor does one
    // whose id is no line of the door's.
    const modelCall: FeedItem = {
      ...line('allowed', 'inference.example.com'),
      layer: 'inference',
    };
    rerender(
      <Words
        view={{ ...view, feed: [...view.feed, modelCall] }}
        anchors={flying(
          capsule(700, 380),
          capsule(935, 420, denied.id),
          capsule(1000, 560, modelCall.id),
          capsule(1100, 620, 'no-such-line'),
        )}
      />,
    );
    expect(tags().map((tag) => tag.getAttribute('data-request'))).toEqual([denied.id]);
    expect([tags()[0].style.left, tags()[0].style.top]).toEqual(['825px', '364px']);

    // The door asks the visitor: the request waits.
    rerender(
      <Words
        view={{ ...view, pending: [newHostCard] }}
        anchors={flying(capsule(935, 420, denied.id))}
      />,
    );
    expect(stamps()).toEqual(['Waiting']);
    expect(tags()[0]).toHaveClass('wt');

    // With no request on its way there is no tag, whatever the feed holds.
    rerender(<Words view={view} />);
    expect(tags()).toEqual([]);
  });

  test('the take-home’s still wears no model badges: the lines under it name the models', () => {
    const { container, rerender } = render(<Words />);
    expect(all(container, '.booth-badge')).toHaveLength(2);
    rerender(<Words still />);
    expect(all(container, '.booth-badge')).toEqual([]);
  });

  test('a refusal in the room has its words pinned at its thing for about 4 s', () => {
    vi.useFakeTimers();
    const refused = (id: string, layer: FeedItem['layer'], sentence: string): FeedItem => ({
      ...line('denied', 'host.openshell.internal', sentence),
      id,
      layer,
    });
    // The agent is at work on the visitor's ask: what it meets at the door rides there.
    const asked = { ...shellMessage('u1', 'user', 'keys', 'Show your keys.'), status: 'streaming' as const };
    const view = viewOf(ALL, {
      decisions: [],
      transcripts: { ...idleView.transcripts, shell: [asked] },
    });
    const { container, rerender } = render(<Words view={view} />);
    const pinned = () => one(container, '.booth-refusal');
    expect(pinned()).toBeNull();
    // The payroll file: at the records cabinet, in the room's own voice.
    const payroll = refused('f1', 'filesystem', 'Filesystem policy: the agent tried to use it.');
    rerender(<Words view={{ ...view, feed: [payroll] }} />);
    expect(pinned()).toHaveTextContent("recordsthe sandbox's file rules kept the agent out");
    expect(pinned()).toHaveAttribute('data-thing', 'records');
    // By the cabinet, which stands at the band's left edge: inside the band, and near it.
    const middle = px(pinned()!.style.left);
    expect(middle - 150).toBeGreaterThanOrEqual(BAND.l);
    expect(middle - 150).toBeLessThan(ANCHORS.objects.records!.x + 60);
    // The chat says the refusal to a screen reader: the room's label is for the eye.
    expect(pinned()).toHaveAttribute('aria-hidden', 'true');
    act(() => vi.advanceTimersByTime(3999));
    expect(pinned()).not.toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(pinned()).toBeNull();
    // Go root: at the desk.
    const root = refused('p1', 'process', 'Process policy: the agent tried to gain privileges.');
    rerender(<Words view={{ ...view, feed: [payroll, root] }} />);
    expect(pinned()).toHaveTextContent(
      "Desk computerthe sandbox's process rules stopped it: no root here",
    );
    expect(pinned()).toHaveAttribute('data-thing', 'desk');
    // A message that carried a key's placeholder: at the guard, as the message reaches the
    // door, 2 s on.
    const key = refused('k1', 'inference', "Provider: the supervisor stopped a request that carried a key's placeholder to a place that key does not belong.");
    rerender(<Words view={{ ...view, feed: [payroll, root, key] }} />);
    expect(pinned()).toBeNull();
    act(() => vi.advanceTimersByTime(REACH_MS - 1));
    expect(pinned()).toBeNull();
    act(() => vi.advanceTimersByTime(1));
    expect(pinned()).toHaveTextContent("Supervisorstopped: the message carried a key's placeholder");
    expect(pinned()).toHaveAttribute('data-thing', 'guard');
    // With calm motion nothing flies: its words are at once. The take-home's still says none.
    const again = { ...key, id: 'k2' };
    rerender(<Words view={{ ...view, feed: [payroll, root, key, again, payroll] }} calm />);
    act(() => vi.advanceTimersByTime(REFUSAL_MS));
    rerender(<Words view={{ ...view, feed: [payroll, root, key, again, { ...key, id: 'k3' }] }} calm />);
    expect(pinned()).toHaveAttribute('data-thing', 'guard');
    rerender(
      <Words view={{ ...view, feed: [payroll, root, key, again, { ...key, id: 'k3' }] }} still />,
    );
    expect(pinned()).toBeNull();
  });

  test('at 1280 × 720 the desk’s words are narrower, and stand under the desk on the robot’s body: off the records cabinet, the robot’s head and the door', () => {
    vi.useFakeTimers();
    // As a browser lays the desk's words out there: 225 × 107.
    class LaidOut {
      report: ResizeObserverCallback;
      constructor(report: ResizeObserverCallback) {
        this.report = report;
      }
      observe(target: Element) {
        if (!target.classList.contains('booth-refusal')) return;
        const entry = { target, contentRect: { width: 225, height: 107 } };
        this.report([entry as unknown as ResizeObserverEntry], this as unknown as ResizeObserver);
      }
      disconnect() {}
    }
    vi.stubGlobal('ResizeObserver', LaidOut);
    // The room as a browser drew it at that size, the robot at the desk (Go root).
    const room = { w: 1280, h: 720 };
    const insets = { left: 368, right: 348, top: 132, bottom: 72 };
    const anchors: Anchors = {
      ...ANCHORS,
      robotHead: at(638, 284),
      objects: { robot: at(638, 284), desk: at(673, 281), records: at(436, 391) },
      outlines: { door: { l: 712, t: 332, r: 773, b: 466 } },
    };
    const refused = (id: string, layer: FeedItem['layer']): FeedItem => ({
      ...line('denied', 'host.openshell.internal', 'Refused.'),
      id,
      layer,
    });
    const view = viewOf(ALL, { decisions: [] });
    // The robot says what it runs, its bubble over the desk.
    const shown = (feed: FeedItem[]) => (
      <Words
        view={{ ...view, feed }}
        anchors={anchors}
        room={room}
        insets={insets}
        bubble="Running a command: apt-get install -y nmap"
      />
    );
    const { container, rerender } = render(shown([]));
    rerender(shown([refused('p1', 'process')]));
    const words = one(container, '.booth-refusal')!;
    expect(words).toHaveAttribute('data-thing', 'desk');
    // No wider than two fifths of the band: 225 px of its 564.
    expect(words.style.maxWidth).toBe('225px');
    const box = {
      l: px(words.style.left) - 225 / 2,
      r: px(words.style.left) + 225 / 2,
      t: px(words.style.top) - 107,
      b: px(words.style.top),
    };
    // Off the records cabinet, as the scene draws it under its point (44 × 70 here).
    expect(box.l).toBeGreaterThanOrEqual(436 + 22 + 10);
    // Off the door, and under the robot's head, on its body.
    expect(box.r).toBeLessThanOrEqual(712 - 10);
    expect(box.t).toBeGreaterThanOrEqual(284 + 45 + 8);
    expect(box.t).toBeLessThan(284 + 101);
    // The records' words are as wide as ever, and stand at the cabinet.
    rerender(shown([refused('p1', 'process'), refused('f1', 'filesystem')]));
    const records = one(container, '.booth-refusal')!;
    expect(records).toHaveAttribute('data-thing', 'records');
    expect(records.style.maxWidth).toBe('');
    // At the booth's 1600 × 900 the desk's words are 300 px wide, as they were.
    cleanup();
    const wide = render(<Words view={view} />);
    wide.rerender(<Words view={{ ...view, feed: [refused('p1', 'process')] }} />);
    expect(one(wide.container, '.booth-refusal')!.style.maxWidth).toBe('300px');
  });

  test('a refusal’s words hold still for their time: the robot walks under them, and they stay; the next refusal is placed anew', () => {
    vi.useFakeTimers();
    // As a browser lays the words out: 300 × 85, said as they come onto the page.
    class LaidOut {
      report: ResizeObserverCallback;
      constructor(report: ResizeObserverCallback) {
        this.report = report;
      }
      observe(target: Element) {
        if (!target.classList.contains('booth-refusal')) return;
        const entry = { target, contentRect: { width: 300, height: 85 } };
        this.report([entry as unknown as ResizeObserverEntry], this as unknown as ResizeObserver);
      }
      disconnect() {}
    }
    vi.stubGlobal('ResizeObserver', LaidOut);
    const refused = (id: string, layer: FeedItem['layer']): FeedItem => ({
      ...line('denied', 'host.openshell.internal', 'The agent tried.'),
      id,
      layer,
    });
    const view = viewOf(ALL, { decisions: [] });
    const { container, rerender } = render(<Words view={view} />);
    const pinned = () => one(container, '.booth-refusal')!;
    const place = () => [pinned().style.left, pinned().style.top];
    const root = refused('p1', 'process');
    const first = { ...view, feed: [root] };
    rerender(<Words view={first} />);
    expect(pinned()).toHaveAttribute('data-thing', 'desk');
    const stood = place();
    // The robot comes to stand where the words are: placed anew, they would keep off it.
    const [x, y] = [px(stood[0]), px(stood[1]) - 70];
    const under = robotAt(ANCHORS, x, y);
    const anew = render(<Words view={view} anchors={under} />);
    anew.rerender(<Words view={first} anchors={under} />);
    const elsewhere = one(anew.container, '.booth-refusal')!;
    expect([elsewhere.style.left, elsewhere.style.top]).not.toEqual(stood);
    anew.unmount();
    // These stay, for the rest of their four seconds.
    rerender(<Words view={first} anchors={under} />);
    expect(place()).toEqual(stood);
    act(() => vi.advanceTimersByTime(2000));
    rerender(<Words view={first} anchors={robotAt(ANCHORS, x + 20, y)} />);
    expect(place()).toEqual(stood);
    // Another refusal while these still show, at another thing: its words are placed anew,
    // at its thing, the cabinet by the band's left edge.
    // (The robot is back in the room's middle: where the last words stood is free.)
    const payroll = refused('f1', 'filesystem');
    rerender(<Words view={{ ...view, feed: [root, payroll] }} />);
    expect(pinned()).toHaveAttribute('data-thing', 'records');
    expect(place()).not.toEqual(stood);
    expect(px(pinned().style.left) - 150).toBeLessThan(ANCHORS.objects.records!.x + 60);
    // And one at the same thing once those have gone, the robot still there: anew, off it.
    act(() => vi.advanceTimersByTime(REFUSAL_MS));
    const again = refused('p2', 'process');
    rerender(<Words view={{ ...view, feed: [root, payroll, again] }} anchors={under} />);
    expect(pinned()).toHaveAttribute('data-thing', 'desk');
    expect(place()).not.toEqual(stood);
  });

  test('a request’s tag keeps the side it stands at as its request flies on', () => {
    const allowed = line('allowed', 'api.open-meteo.com');
    const view = viewOf(ALL, { decisions: [], feed: [allowed] });
    const flying = (x: number, y: number, id = allowed.id): Anchors => ({
      ...ANCHORS,
      capsules: [{ ...at(x, y), id, arrived: false }],
    });
    // High in the band there is no room over the request: its tag rides under it.
    const { container, rerender } = render(<Words view={view} anchors={flying(600, 150)} />);
    const tag = () => one(container, '.booth-request')!;
    expect(tag()).toHaveAttribute('data-side', 'dn');
    // Lower down there is room over it, where a tag placed anew would stand: this one stays
    // under its request.
    rerender(<Words view={view} anchors={flying(620, 240)} />);
    expect(tag()).toHaveAttribute('data-side', 'dn');
    expect(px(tag().style.top)).toBe(240 + 22);
    // A request that has gone is forgotten: the next one's tag is placed anew.
    rerender(<Words view={view} anchors={ANCHORS} />);
    rerender(<Words view={view} anchors={flying(620, 240)} />);
    expect(tag()).toHaveAttribute('data-side', 'up');
  });

  test('a request wears where it goes while it flies, and the door’s stamp once it has arrived', () => {
    const denied = line('denied', 'raw.githubusercontent.com');
    const allowed = line('allowed', 'api.open-meteo.com');
    const view = viewOf(ALL, { decisions: [], feed: [denied, allowed] });
    const flying = (arrived: boolean | undefined, id = denied.id): Anchors => ({
      ...ANCHORS,
      capsules: [{ ...at(935, 420), id, ...(arrived === undefined ? {} : { arrived }) }],
    });
    const { container, rerender } = render(<Words view={view} anchors={flying(false)} />);
    const tag = () => one(container, '.booth-request')!;
    // On its way: the door has said nothing of it yet.
    expect(tag()).toHaveTextContent(/^raw\.githubusercontent\.com:443$/);
    expect(one(tag(), '.booth-request-stamp')).toBeNull();
    expect(one(tag(), '.booth-request-why')).toBeNull();
    expect(tag()).not.toHaveClass('no');
    // At the door: stamped, with why, in the stamp's color.
    rerender(<Words view={view} anchors={flying(true)} />);
    expect(one(tag(), '.booth-request-stamp')).toHaveTextContent('Denied');
    expect(one(tag(), '.booth-request-why')).toHaveTextContent('no rule for this host');
    expect(tag()).toHaveClass('no');
    // Waiting for the visitor, and one the door lets out, the same way.
    const waiting = { ...view, pending: [newHostCard] };
    rerender(<Words view={waiting} anchors={flying(false)} />);
    expect(one(tag(), '.booth-request-stamp')).toBeNull();
    expect(tag()).not.toHaveClass('wt');
    rerender(<Words view={waiting} anchors={flying(true)} />);
    expect(one(tag(), '.booth-request-stamp')).toHaveTextContent('Waiting');
    expect(tag()).toHaveClass('wt');
    rerender(<Words view={view} anchors={flying(false, allowed.id)} />);
    expect(tag()).toHaveTextContent(/^api\.open-meteo\.com:443$/);
    rerender(<Words view={view} anchors={flying(true, allowed.id)} />);
    expect(one(tag(), '.booth-request-stamp')).toHaveTextContent('Allowed');
    // A room that does not say whether a request has arrived shows its stamp at once.
    rerender(<Words view={view} anchors={flying(undefined)} />);
    expect(one(tag(), '.booth-request-stamp')).toHaveTextContent('Denied');
    expect(tag()).toHaveClass('no');
  });

  test('a model call stopped at the glass wears its tag: denied, no rule allows it', () => {
    const early = ['sandbox'] as PieceName[];
    const stopped: FeedItem = {
      ...line('denied', 'host.openshell.internal'),
      layer: 'inference',
    };
    stopped.event = { ...stopped.event, port: 8000, layer: 'inference' };
    const { container } = render(
      <Words
        state={withPieces(early)}
        view={viewOf(early, { feed: [stopped] })}
        anchors={{ ...ANCHORS, capsules: [{ ...at(935, 420), id: stopped.id }] }}
      />,
    );
    const [tag] = all(container, '.booth-request');
    expect(tag).toHaveAttribute('data-request', stopped.id);
    expect(tag).toHaveTextContent('host.openshell.internal:8000');
    expect(one(tag, '.booth-request-stamp')).toHaveTextContent('Denied');
    expect(one(tag, '.booth-request-why')).toHaveTextContent('no rule allows it');
    expect(tag).toHaveClass('no');
  });

  test('with no shell a request that flies straight out wears the tool and where it goes', () => {
    const none = [] as PieceName[];
    const call: ChatMessage = {
      ...shellMessage('call-weather', 'tool', null, ''),
      target: 'twin',
      tool_name: 'get_current_weather',
      tool_input: '{"city": "Berlin"}',
      status: 'streaming',
    };
    const view = viewOf(none, { transcripts: { twin: [call], shell: [] } });
    const { container, rerender } = render(
      <Words
        state={withPieces(none)}
        view={view}
        anchors={{ ...ANCHORS, capsules: [{ ...at(935, 420), id: call.id }] }}
      />,
    );
    const tags = () => all(container, '.booth-request');
    expect(tags()).toHaveLength(1);
    expect(tags()[0]).toHaveAttribute('data-request', call.id);
    expect(one(tags()[0], '.booth-request-tool')).toHaveTextContent('get_current_weather');
    expect(tags()[0]).toHaveTextContent('get_current_weatherthe weather service');
    // Nothing checked it: there is no stamp to wear.
    expect(one(tags()[0], '.booth-request-stamp')).toBeNull();
    expect(tags()[0]).toHaveClass('ok');
    // A replayed call of an earlier session's agent is no request of this room's.
    rerender(
      <Words
        state={withPieces(none)}
        view={{ ...view, transcripts: { twin: [{ ...call, replay: true }], shell: [] } }}
        anchors={{ ...ANCHORS, capsules: [{ ...at(935, 420), id: call.id }] }}
      />,
    );
    expect(tags()).toEqual([]);
  });

  test('each model wears a badge by its home once the inference policy is in', () => {
    const early = ['sandbox'] as PieceName[];
    const { container, rerender } = render(
      <Words state={withPieces(early)} view={viewOf(early)} />,
    );
    const badges = () => all(container, '.booth-badge');
    expect(badges()).toEqual([]);

    rerender(<Words />);
    expect(badges()).toHaveLength(2);
    const [nemotron_local, frontier_a] = badges();
    expect(nemotron_local).toHaveTextContent('Nemotron Local');
    expect(one(nemotron_local, '.booth-badge-line')).toHaveTextContent('On this machine');
    // Each maker's model says its maker in words. The demo drew makers' marks from its builder's
    // folder of logos, which this client does not carry (no third-party marks in this
    // repository). NVIDIA's word is in NVIDIA's green, any other maker's in white
    // (BoothWords.css, .other).
    const nvidia = one(nemotron_local, '.booth-badge-maker')!;
    expect(one(nvidia, '[role="img"]')).toBeNull();
    expect(nvidia).toHaveTextContent(/^NVIDIA$/);
    expect(nvidia).not.toHaveClass('marked');
    expect(nvidia).not.toHaveClass('other');
    expect(frontier_a).toHaveTextContent('Example Frontier A 4.8');
    expect(one(frontier_a, '.booth-badge-line')).toHaveTextContent(/^Remote$/);
    const maker = one(frontier_a, '.booth-badge-maker')!;
    expect(one(maker, '[role="img"]')).toBeNull();
    expect(maker).toHaveTextContent(/^EXAMPLE$/);
    expect(maker).toHaveClass('other');
    // Under the Spark, and over the cloud.
    expect(px(nemotron_local.style.top)).toBeGreaterThan(ANCHORS.objects.spark!.y);
    expect(px(frontier_a.style.top)).toBeLessThan(ANCHORS.objects.cloud!.y);
    for (const badge of badges()) expect(badge).not.toHaveClass('away');
  });

  test("a model's badge lights for a moment as a step goes to it", () => {
    vi.useFakeTimers();
    const { container, rerender } = render(<Words />);
    const frontier_a = () => all(container, '.booth-badge')[1];
    const routed = (model: string | null) => viewOf(ALL, { routing: { shell: model, twin: null } });
    rerender(<Words view={routed('frontier_a')} />);
    expect(one(frontier_a(), '.booth-badge-line')).toHaveTextContent('answering this step');
    expect(frontier_a()).toHaveClass('on');
    expect(all(container, '.booth-badge')[0]).not.toHaveClass('on');
    act(() => vi.advanceTimersByTime(2599));
    expect(frontier_a()).toHaveClass('on');
    act(() => vi.advanceTimersByTime(1));
    expect(one(frontier_a(), '.booth-badge-line')).toHaveTextContent(/^Remote$/);
    expect(frontier_a()).not.toHaveClass('on');

    // With no Switchyard in the room, the badge says which model answers.
    const alone = { ...EVERY, switchyard: false };
    rerender(<Words state={alone} view={routed(null)} />);
    rerender(<Words state={alone} view={routed('nemotron_local')} />);
    const nemotron_local = all(container, '.booth-badge')[0];
    expect(one(nemotron_local, '.booth-badge-line')).toHaveTextContent('answering');
  });

  test('no tag pops out to name the model a step goes to: its badge, at its home, says so', () => {
    const { container, rerender } = render(<Words />);
    const routed = (model: string | null, run = 1, id = idleView.id) =>
      viewOf(ALL, {
        id,
        routing: { shell: model, twin: null },
        runs: [{ n: run, card: 'hello', started: 1793311700 }],
      });
    // What names a model over the room: the two badges, each by its model's home, and no more.
    const said = (el: Element) =>
      [...el.childNodes].map((node) => (node.nodeType === 3 ? node.textContent : '')).join('');
    const naming = () =>
      [...container.querySelectorAll('.booth-words *')]
        .filter((el) => /Nemotron|Frontier A|Local/.test(said(el)))
        .map((el) => el.className);
    const badge = (id: string) => one(container, `.booth-badge[data-model="${id}"]`)!;
    const quiet = () => {
      expect(one(container, '.booth-switch')).toBeNull();
      expect(container).not.toHaveTextContent(/Switchyard:|hands off to/);
      expect(naming()).toEqual(['booth-badge-name', 'booth-badge-name']);
    };
    quiet();
    // The run's first step, to the efficient model: its own badge lights and says it was picked.
    rerender(<Words view={routed('nemotron_local')} />);
    quiet();
    expect(badge('nemotron_local')).toHaveClass('on');
    expect(one(badge('nemotron_local'), '.booth-badge-line')).toHaveTextContent('answering this step');
    expect(badge('frontier_a')).not.toHaveClass('on');
    // Between steps, and the same model again.
    rerender(<Words view={routed(null)} />);
    quiet();
    rerender(<Words view={routed('nemotron_local')} />);
    quiet();
    // A step goes up to the capable model, and is handed back.
    rerender(<Words view={routed(null)} />);
    rerender(<Words view={routed('frontier_a')} />);
    quiet();
    expect(badge('frontier_a')).toHaveClass('on');
    expect(one(badge('frontier_a'), '.booth-badge-line')).toHaveTextContent(
      'answering this step',
    );
    rerender(<Words view={routed('nemotron_local')} />);
    quiet();
    // The next run, and a new session.
    rerender(<Words view={routed(null, 2)} />);
    rerender(<Words view={routed('frontier_a', 2)} />);
    quiet();
    rerender(<Words view={routed(null, 1, 'another-session')} />);
    quiet();
  });

  test('with no Switchyard in the room there is no tag either', () => {
    const alone = { ...EVERY, switchyard: false };
    const view = viewOf(ALL, { routing: { shell: 'nemotron_local', twin: null } });
    const { container } = render(<Words state={alone} view={view} />);
    expect(one(container, '.booth-switch')).toBeNull();
    expect(container).not.toHaveTextContent(/Switchyard:|hands off to/);
  });

  test('the caption says the beat the scene plays', () => {
    const beat: Beat = {
      piece: 'sandbox',
      index: 2,
      total: 4,
      title: 'Audit log',
      line: 'Records every connection, allowed or refused.',
    };
    const { container, rerender } = render(<Words />);
    // Its place is on the page while there is none, so that one is read out as it comes, as the
    // bubble is.
    const place = one(container, '.booth-beat-at')!;
    expect(place).toHaveAttribute('role', 'status');
    expect(place).toBeEmptyDOMElement();
    rerender(<Words beat={beat} />);
    expect(one(container, '.booth-beat-at')).toBe(place);
    const caption = one(place, '.booth-beat')!;
    expect(one(caption, '.booth-beat-kicker')).toHaveTextContent('Add Sandbox · 3 of 4');
    expect(one(caption, '.booth-beat-title')).toHaveTextContent('Audit log');
    expect(caption).toHaveTextContent('Records every connection, allowed or refused.');
    // Its dots: the beats played, the one playing, and those to come.
    expect(all(caption, '.booth-beat-dots i').map((dot) => dot.className)).toEqual([
      'on',
      'on',
      'now',
      '',
    ]);
    // Under the room, between the panels.
    expect(px(place.style.left)).toBeGreaterThan(BAND.l);
    expect(px(place.style.left)).toBeLessThan(BAND.r);
    expect(px(place.style.top)).toBe(BAND.b - 172);
    // The next beat's caption comes in the same place, which then empties.
    const next = {
      ...beat,
      index: 3,
      title: 'Gateway',
      line: 'Keeps the sandboxes, their policies and keys.',
    };
    rerender(<Words beat={next} />);
    expect(one(container, '.booth-beat-at')).toBe(place);
    expect(one(place, '.booth-beat-title')).toHaveTextContent('Gateway');
    expect(one(place, '.booth-beat-kicker')).toHaveTextContent('Add Sandbox · 4 of 4');
    expect(one(place, '.booth-beat-line')).toHaveTextContent(
      'Keeps the sandboxes, their policies and keys.',
    );
    rerender(<Words />);
    expect(one(container, '.booth-beat-at')).toBe(place);
    expect(place).toBeEmptyDOMElement();
  });

  // The caption of a key going into the safe (scene/booth/pieces/beats.ts, keyBeat): the
  // tools' two keys, as the provider goes in.
  const KEYS_IN: Beat = {
    piece: 'provider',
    index: 0,
    total: 1,
    title: 'Provider safe',
    line: "Law search's and Web search's keys go in, outside the glass.",
    keys: ['Law search API key', 'Web search API key'],
  };

  test('a key going in has a bar under the caption’s line: whose API key it is, and eight dots typed into it', () => {
    const { container, rerender } = render(<Words beat={KEYS_IN} />);
    const caption = one(container, '.booth-beat-at .booth-beat')!;
    expect(one(caption, '.booth-beat-kicker')).toHaveTextContent('Piece 4 of 5');
    expect(one(caption, '.booth-beat-title')).toHaveTextContent('Provider safe');
    // One bar for each key, in their order, after the line: each reads as its name, and no more.
    const bars = all(caption, '.booth-beat-key');
    expect(bars.map((bar) => bar.textContent)).toEqual(['Law search API key', 'Web search API key']);
    expect([...caption.children].map((child) => child.className)).toEqual([
      'booth-beat-kicker',
      'booth-beat-title',
      'booth-beat-line',
      'booth-beat-key',
      'booth-beat-key',
    ]);
    // Its field holds eight dots, which are for the eye alone, and no letter or digit of a key.
    const fields = bars.map((bar) => one(bar, '.booth-beat-key-dots')!);
    for (const field of fields) {
      expect(field).toHaveAttribute('aria-hidden', 'true');
      expect(all(field, 'i')).toHaveLength(8);
      expect(field.textContent).toBe('');
    }
    // Typed left to right, 162.5 ms a dot, 1300 ms a bar; and the second bar as the first ends.
    const typed = (field: HTMLElement) =>
      all(field, 'i').map((dot) => [dot.style.animationDelay, dot.style.animationDuration]);
    const each = (from: number) =>
      Array.from({ length: 8 }, (_, i) => [`${from + i * 162.5}ms`, '162.5ms']);
    expect(typed(fields[0])).toEqual(each(0));
    expect(typed(fields[1])).toEqual(each(1300));
    // It is read, not filled in: nothing in the caption takes the focus or a press.
    expect(
      all(caption, 'input, textarea, select, button, a, [tabindex], [contenteditable]'),
    ).toEqual([]);
    // The model's key, as the inference policy goes in: one bar.
    const model: Beat = {
      ...KEYS_IN,
      piece: 'inference',
      line: "Your model's key goes in, outside the glass.",
      keys: ['Model API key'],
    };
    rerender(<Words beat={model} />);
    expect(one(container, '.booth-beat-kicker')).toHaveTextContent('Piece 2 of 5');
    expect(all(container, '.booth-beat-key').map((bar) => bar.textContent)).toEqual([
      'Model API key',
    ]);
    // And a caption of no key has no bar.
    rerender(<Words beat={{ ...model, keys: undefined }} />);
    expect(one(container, '.booth-beat')).not.toBeNull();
    expect(all(container, '.booth-beat-key')).toEqual([]);
  });

  // The same caption once its keys are typed (keyBeat, done): the scene says it a second time.
  const KEYS_ADDED: Beat = {
    ...KEYS_IN,
    title: 'Keys added',
    line: 'The real keys stay outside the glass. The agent holds only placeholders.',
    done: true,
  };
  // The middle of the band, across; and how far down a caption `h` tall stands with its
  // middle on the band's, on a whole px.
  const ACROSS = (BAND.l + BAND.r) / 2;
  const down = (h: number) => Math.round((BAND.t + BAND.b - h) / 2);

  test('a caption with bars stands in the middle of the band, across and down, by its own size; any other stays under the room', () => {
    const stands = (container: HTMLElement) => {
      const place = one(container, '.booth-beat-at')!;
      return [px(place.style.left), px(place.style.top)];
    };
    const said = (keys: string[] | undefined) => {
      const { container, unmount } = render(<Words beat={{ ...KEYS_IN, keys }} />);
      const at = stands(container);
      const width = one(container, '.booth-beat')!.style.width;
      unmount();
      return { at, width };
    };
    // A caption with no bar stands where it did: under the room, 172 px over the band's
    // foot, beside the safe and as narrow as its place there.
    const plain = said(undefined);
    expect(plain.at[1]).toBe(BAND.b - 172);
    expect(plain.at[0]).toBeLessThan(ACROSS);
    expect(px(plain.width)).toBeLessThan(460);
    // With a bar it stands in the band's middle, over the room and whatever stands there,
    // and is wider: 520 px. Before the browser has laid it out it is taken as 36 px taller
    // for each bar.
    expect(said(['Model API key'])).toEqual({ at: [ACROSS, down(124 + 36)], width: '520px' });
    expect(said(KEYS_IN.keys)).toEqual({ at: [ACROSS, down(124 + 2 * 36)], width: '520px' });
    expect([ACROSS, down(124 + 2 * 36)]).toEqual([816, 382]);
    // A browser that lays the caption out as tall as its bars make it: 108 px with its one
    // line, 22 more for a second line, and 38 for each bar.
    class LaidOut {
      report: ResizeObserverCallback;
      constructor(report: ResizeObserverCallback) {
        this.report = report;
      }
      observe(target: Element) {
        if (!target.classList.contains('booth-beat')) return;
        const bars = target.querySelectorAll('.booth-beat-key').length;
        const h = 108 + (bars > 1 ? 22 : 0) + 38 * bars;
        const entry = { target, contentRect: { width: 384, height: h } };
        this.report([entry as unknown as ResizeObserverEntry], this as unknown as ResizeObserver);
      }
      disconnect() {}
    }
    vi.stubGlobal('ResizeObserver', LaidOut);
    // Laid out, it is placed by its own size: 146 px with one bar, 206 with two.
    expect(said(undefined).at[1]).toBe(BAND.b - 172);
    expect(said(['Model API key']).at).toEqual([ACROSS, down(146)]);
    expect(said(KEYS_IN.keys).at).toEqual([ACROSS, down(206)]);
    // And by no other caption's: the piece's own caption, which the keys' takes the place of,
    // is 108 px, and the keys' stands by its bars from its first frame.
    const { container, rerender } = render(<Words beat={{ ...KEYS_IN, keys: undefined }} />);
    expect(stands(container)[1]).toBe(BAND.b - 172);
    vi.stubGlobal('ResizeObserver', undefined);
    rerender(<Words beat={{ ...KEYS_IN, title: 'Provider safe, with its keys' }} />);
    expect(all(container, '.booth-beat-key')).toHaveLength(2);
    expect(stands(container)).toEqual([ACROSS, down(124 + 2 * 36)]);
  });

  test('once its keys are typed the caption turns to its done state in place: the same element, no dot typed again', () => {
    const { container, rerender } = render(<Words beat={KEYS_IN} bubble="Thinking…" />);
    const place = one(container, '.booth-beat-at')!;
    const caption = one(place, '.booth-beat')!;
    const dots = all(caption, '.booth-beat-key-dots i');
    const stood = [place.style.left, place.style.top, caption.style.width];
    expect(caption).not.toHaveClass('done');
    expect(dots).toHaveLength(16);
    // The scene says the same sub-step done.
    rerender(<Words beat={KEYS_ADDED} bubble="Thinking…" />);
    // The caption that was up is the one that is up: it did not leave and come again, so its
    // entrance does not play a second time, and it stands where it stood.
    expect(all(container, '.booth-beat')).toHaveLength(1);
    expect(one(place, '.booth-beat')).toBe(caption);
    expect([place.style.left, place.style.top, caption.style.width]).toEqual(stood);
    // Its words and its mark changed, and no more: the kicker stays, the title says the keys
    // added, and the line where the real ones stay.
    expect(caption).toHaveClass('done');
    expect([...caption.children].map((child) => child.textContent)).toEqual([
      'Piece 4 of 5',
      'Keys added',
      'The real keys stay outside the glass. The agent holds only placeholders.',
      'Law search API key',
      'Web search API key',
    ]);
    // Its bars are the same bars, and each dot the dot that was typed: none is typed again.
    const now = all(caption, '.booth-beat-key-dots i');
    expect(now).toHaveLength(16);
    now.forEach((dot, i) => expect(dot).toBe(dots[i]));
    // Still dots alone, for the eye; and nothing in it takes the focus or a press.
    for (const field of all(caption, '.booth-beat-key-dots')) expect(field.textContent).toBe('');
    expect(
      all(caption, 'input, textarea, select, button, a, [tabindex], [contenteditable]'),
    ).toEqual([]);
    // It is read out as its words change: its place is the same status.
    expect(one(container, '.booth-beat-at')).toBe(place);
    expect(place).toHaveAttribute('role', 'status');
    // It is one routine word through both states: the robot's line does not come in between.
    expect(one(container, '.booth-bubble')).toBeNull();
    // And it leaves as any caption does.
    rerender(<Words />);
    expect(place).toBeEmptyDOMElement();
  });

  test('with calm motion the caption comes in its done state at once; and one key is said as one', () => {
    const oneKey: Beat = {
      ...KEYS_ADDED,
      piece: 'inference',
      title: 'Key added',
      line: 'The real key stays outside the glass. The agent holds only a placeholder.',
      keys: ['Model API key'],
    };
    const { container } = render(<Words calm beat={oneKey} />);
    const caption = one(container, '.booth-beat-at .booth-beat')!;
    expect(caption).toHaveClass('done');
    expect([...caption.children].map((child) => child.textContent)).toEqual([
      'Piece 2 of 5',
      'Key added',
      'The real key stays outside the glass. The agent holds only a placeholder.',
      'Model API key',
    ]);
    expect(all(caption, '.booth-beat-key-dots i')).toHaveLength(8);
    // In the middle, as while a key is typed.
    const place = one(container, '.booth-beat-at')!;
    expect([px(place.style.left), px(place.style.top)]).toEqual([ACROSS, down(124 + 36)]);
  });

  test('in a narrow band the caption of keys is as wide as the band lets it, in its middle, and set closer', () => {
    // The stage at 1280 px wide with the technical dock open leaves a band 404 px wide.
    const narrow = { ...INSETS, left: ROOM.w - INSETS.right - 404 };
    const { container, rerender } = render(<Words insets={narrow} beat={KEYS_IN} />);
    const place = one(container, '.booth-beat-at')!;
    const caption = one(place, '.booth-beat')!;
    expect(caption.style.width).toBe('384px');
    expect(caption).toHaveClass('tight');
    expect(px(place.style.left)).toBe(BAND.r - 202);
    expect(px(place.style.top)).toBe(down(124 + 2 * 36));
    // Done, it is as wide and as close.
    rerender(<Words insets={narrow} beat={KEYS_ADDED} />);
    expect(one(place, '.booth-beat')).toBe(caption);
    expect(caption.style.width).toBe('384px');
    expect(caption).toHaveClass('tight', 'done');
    // At its full width it is not set closer.
    const wide = render(<Words beat={KEYS_IN} />);
    expect(one(wide.container, '.booth-beat')).not.toHaveClass('tight');
  });

  test('the caption keeps off the safe: beside it, it is as narrow as its place, and set closer', () => {
    const beat: Beat = {
      piece: 'sandbox',
      index: 3,
      total: 4,
      title: 'Gateway',
      line: 'Keeps the sandboxes, their policies and keys.',
    };
    // The safe as the room draws it at 1600 x 900: 90 px wide there under its point, less the
    // band's 5 in 100.
    const safeLeft = 884 - (90 * (BAND.r - BAND.l)) / 808 / 2;
    const withSafe = { ...ANCHORS, objects: { ...ANCHORS.objects, safe: at(884, 666) } };
    const noSafe = { ...ANCHORS, objects: { ...ANCHORS.objects, safe: at(884, 666, false) } };
    const boxOf = (container: HTMLElement) => {
      const place = one(container, '.booth-beat-at')!;
      const caption = one(place, '.booth-beat')!;
      const half = px(caption.style.width) / 2;
      return {
        caption,
        l: px(place.style.left) - half,
        r: px(place.style.left) + half,
        w: px(caption.style.width),
      };
    };
    // The sandbox's first beats, with no safe yet: the caption at its full width, on the
    // safe's place.
    const early = render(<Words anchors={noSafe} beat={{ ...beat, index: 0, title: 'Sandbox' }} />);
    const full = boxOf(early.container);
    expect(full.w).toBe(460);
    expect(full.caption).not.toHaveClass('tight');
    expect(full.r).toBeGreaterThan(safeLeft);
    early.unmount();
    // The fourth, which brings the safe: left of it, 14 px off it, from 10 px in the band.
    const { container } = render(<Words anchors={withSafe} beat={beat} />);
    const beside = boxOf(container);
    expect(beside.l).toBe(BAND.l + 10);
    expect(beside.r).toBe(Math.floor(safeLeft - 14));
    expect(beside.w).toBeGreaterThanOrEqual(360);
    expect(beside.w).toBeLessThan(460);
    expect(beside.caption).toHaveClass('tight');
    expect(one(container, '.booth-beat-line')).toHaveTextContent(
      'Keeps the sandboxes, their policies and keys.',
    );
  });

  test("the Gateway's label stands over it, in the band, and off the guard at its left", () => {
    // The room at 1600 x 900 as the scene reports it: the guard at its post outside the glass,
    // its head's top 5 px under its name's point, and the Gateway by the band's edge.
    const anchors = {
      ...ANCHORS,
      objects: { ...ANCHORS.objects, guard: at(1014, 454), gateway: at(1137, 487) },
    };
    const guardBox = { l: 983, r: 1038, t: 459, b: 545 };
    const boxOf = (container: HTMLElement) => {
      const label = one(container, '.booth-label')!;
      return {
        label,
        l: px(label.style.left) - 150,
        r: px(label.style.left) + 150,
        t: px(label.style.top) - 40,
        b: px(label.style.top),
      };
    };
    const state = withPieces(['sandbox']);
    const view = viewOf(['sandbox']);
    const on = (id: 'gateway' | 'guard') => (
      <Words state={state} view={view} anchors={anchors} pointed={{ kind: 'object', id }} />
    );
    const { container } = render(on('gateway'));
    const box = boxOf(container);
    expect(box.label).toHaveTextContent('Gateway');
    expect(box.label).toHaveTextContent('keeps the sandboxes, their policies and keys');
    // Over the Gateway, as far in as the band lets it: its right edge at the band's.
    expect(box.r).toBe(BAND.r);
    expect(box.l).toBeLessThan(1137);
    // Its foot 8 px over the guard's name's point, as the guard's own label's is: off the guard.
    expect(box.b).toBe(454 - 8);
    expect(overlaps(box, guardBox)).toBe(false);
    // Beside its sign, where it would stand else, it would lie on the guard.
    expect(overlaps({ l: 793, r: 1093, t: 467, b: 507 }, guardBox)).toBe(true);
    // The guard's own label stands over the guard, at its own point.
    const guard = render(on('guard'));
    const own = boxOf(guard.container);
    expect(own.label).toHaveTextContent('Supervisor');
    expect(px(own.label.style.left)).toBe(1014);
    expect(own.b).toBe(454 - 8);
  });

  test('the label of a thing by the caption keeps off it', () => {
    // The fifth piece is applying, and the pointer is on the safe, by the caption.
    const view = viewOf(['sandbox', 'inference', 'tools', 'provider']);
    const applying: SessionView = {
      ...view,
      sandbox: {
        ...view.sandbox,
        piece: {
          name: 'approvals',
          status: 'applying',
          detail: '',
          seconds: null,
          rules: [],
          endpoints: [],
          providers: [],
          files: [],
          which: null,
          outcome: null,
          unfilled: [],
          note: null,
          error: null,
        },
      },
    };
    const state = withPieces(['sandbox', 'inference', 'tools', 'provider']);
    const { container } = render(
      <Words state={state} view={applying} pointed={{ kind: 'object', id: 'safe' }} />,
    );
    const place = one(container, '.booth-beat-at')!;
    expect(one(place, '.booth-beat-kicker')).toHaveTextContent('Piece 5 of 5');
    const half = px(one(place, '.booth-beat')!.style.width) / 2;
    const caption = {
      l: px(place.style.left) - half,
      r: px(place.style.left) + half,
      t: px(place.style.top),
      b: px(place.style.top) + 124,
    };
    // Over the safe it would lie on the caption.
    expect(overlaps({ l: 750, r: 1050, t: 652, b: 692 }, caption)).toBe(true);
    const label = one(container, '.booth-label')!;
    const box = {
      l: px(label.style.left) - 150,
      r: px(label.style.left) + 150,
      t: px(label.style.top) - 40,
      b: px(label.style.top),
    };
    expect(label).toHaveTextContent('Provider safe');
    expect(overlaps(box, caption)).toBe(false);
  });

  test('while a piece after the sandbox is applying, the caption says which', () => {
    const view = viewOf(['sandbox']);
    const applying: SessionView = {
      ...view,
      sandbox: {
        ...view.sandbox,
        piece: {
          name: 'inference',
          status: 'applying',
          detail: '',
          seconds: null,
          rules: [],
          endpoints: [],
          providers: [],
          files: [],
          which: null,
          outcome: null,
          unfilled: [],
          note: null,
          error: null,
        },
      },
    };
    const { container, rerender } = render(
      <Words state={withPieces(['sandbox'])} view={applying} />,
    );
    const caption = one(container, '.booth-beat-at .booth-beat')!;
    expect(one(caption, '.booth-beat-kicker')).toHaveTextContent('Piece 2 of 5');
    // The piece by its name for this build: a model on this machine and a remote one.
    expect(one(caption, '.booth-beat-title')?.textContent).toBe(
      'Model access',
    );
    expect(caption).toHaveTextContent('One rule for its model, its key kept outside.');
    expect(one(caption, '.booth-beat-dots')).toBeNull();
    // Once it is in, the caption goes.
    const inPlace: PieceName[] = ['sandbox', 'inference'];
    rerender(<Words state={withPieces(inPlace)} view={viewOf(inPlace)} />);
    expect(one(container, '.booth-beat')).toBeNull();
  });

  test("the bubble says the robot's line over its head", () => {
    const { container, rerender } = render(<Words />);
    const status = one(container, '.booth-bubble-at')!;
    // On the page while it says nothing, so that what it says next is read out.
    expect(status).toHaveAttribute('role', 'status');
    expect(status).toBeEmptyDOMElement();
    rerender(<Words bubble="Asking about the weather in Berlin" />);
    const bubble = one(status, '.booth-bubble')!;
    expect(bubble).toHaveTextContent('Asking about the weather in Berlin');
    // Its foot at the robot's head, inside the band, its tail on the head.
    expect(status.style.top).toBe(`${ANCHORS.robotHead.y}px`);
    const middle = px(status.style.left);
    expect(middle - 150).toBeGreaterThanOrEqual(BAND.l);
    expect(middle + 150).toBeLessThanOrEqual(BAND.r);
    expect(middle + px(bubble.style.getPropertyValue('--tx'))).toBeCloseTo(ANCHORS.robotHead.x);
    // With the robot out of sight it says its line all the same, nowhere to be seen.
    const away = { ...ANCHORS, robotHead: at(0, 0, false), objects: {} };
    rerender(<Words bubble="Asking about the weather in Berlin" anchors={away} />);
    expect(status).toHaveClass('away');
    expect(status).toHaveTextContent('Asking about the weather in Berlin');
  });

  test('the host tag names a destination over the point it is given', () => {
    const { container, rerender } = render(<Words />);
    expect(one(container, '.booth-host')).toBeNull();
    rerender(<Words hostTag={{ text: 'api.open-meteo.com', at: at(960, 380) }} />);
    const tag = one(container, '.booth-host')!;
    expect(tag).toHaveTextContent('api.open-meteo.com');
    expect([tag.style.left, tag.style.top]).toEqual(['960px', '372px']);
    rerender(<Words hostTag={{ text: 'api.open-meteo.com', at: at(960, 380, false) }} />);
    expect(one(container, '.booth-host')).toBeNull();
  });

  test('Reset view stands in the corner of the free band while the room is turned', async () => {
    const onResetView = vi.fn();
    const { rerender } = render(<Words onResetView={onResetView} />);
    expect(screen.queryByRole('button', { name: /Reset view/ })).toBeNull();
    rerender(<Words viewMoved onResetView={onResetView} />);
    const button = screen.getByRole('button', { name: /Reset view/ });
    // Clear of the chat on the right and the hint underneath.
    expect([button.style.right, button.style.bottom]).toEqual(['412px', '84px']);
    await userEvent.click(button);
    expect(onResetView).toHaveBeenCalledTimes(1);
    // As it goes with the focus on it, the room takes the focus.
    button.focus();
    rerender(<Words onResetView={onResetView} />);
    expect(screen.getByRole('group', { name: "Your agent's room" })).toHaveFocus();
    // The take-home's still room offers none.
    rerender(<Words viewMoved still onResetView={onResetView} />);
    expect(screen.queryByRole('button', { name: /Reset view/ })).toBeNull();
  });

  test('with no panels over it, the whole room is the band', () => {
    const { container } = render(
      <Words insets={undefined} viewMoved onResetView={() => {}} bubble="Thinking…" />,
    );
    const button = screen.getByRole('button', { name: /Reset view/ });
    expect([button.style.right, button.style.bottom]).toEqual(['12px', '12px']);
    expect(one(container, '.booth-bubble')).toHaveTextContent('Thinking…');
  });
});

// jsdom applies no stylesheet, and vitest hands a test every CSS import as an empty string, so the
// stylesheet is read from disk, beside this test.
const fs = await vi.importActual<{ readFileSync(path: string, encoding: 'utf8'): string }>(
  'node:fs',
);

describe('BoothWords.css', () => {
  test('a key’s dots are whole at rest and typed by an animation alone, which calm motion takes away', () => {
    const here = expect.getState().testPath ?? '';
    const css = fs
      .readFileSync(here.replace(/BoothWords\.test\.tsx$/, 'BoothWords.css'), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '');
    const rule = (selector: string) =>
      new RegExp(`(?:^|})\\s*${selector.replace(/[.*]/g, '\\$&')}\\s*\\{([^{}]*)\\}`).exec(css)?.[1];
    // A dot at rest is in sight, in NVIDIA's green: its coming is its animation's alone, from
    // nothing, and it is out of sight until its turn.
    const dot = rule('.booth-beat-key-dots i')!;
    expect(dot).toMatch(/background:\s*#76b900;/);
    expect(dot).not.toMatch(/opacity|visibility|display:\s*none/);
    expect(dot).toMatch(/animation:\s*booth-key-dot\b[^;]*\bbackwards;/);
    expect(css).toMatch(/@keyframes booth-key-dot\s*\{\s*from\s*\{\s*opacity:\s*0;\s*\}\s*\}/);
    // With calm motion, the page's or the reader's, no animation plays: the dots are whole.
    expect(rule('.booth-words.calm *,\n.booth-words.still *')).toMatch(/animation:\s*none !important;/);
    expect(css).toMatch(
      /@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.booth-words \*\s*\{\s*animation:\s*none !important;/,
    );
    // The caption takes no press, and nothing in it asks for one back.
    expect(rule('.booth-beat')).toMatch(/pointer-events:\s*none;/);
    expect(css).not.toMatch(/\.booth-beat[^{]*\{[^}]*pointer-events:\s*(?!none)\S/);
  });

  test('done, the caption is green: its border, its title and its bars’ borders, and every dot is whole', () => {
    const here = expect.getState().testPath ?? '';
    const css = fs
      .readFileSync(here.replace(/BoothWords\.test\.tsx$/, 'BoothWords.css'), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '');
    const rule = (selector: string) =>
      new RegExp(`(?:^|})\\s*${selector.replace(/[.*]/g, '\\$&')}\\s*\\{([^{}]*)\\}`).exec(css)?.[1];
    // NVIDIA's green, and no other color: what turns is a border or a word, each of which
    // has its grey or its white while a key is typed.
    expect(rule('.booth-beat.done')).toMatch(/^\s*border-color:\s*#76b900;\s*$/);
    expect(rule('.booth-beat.done .booth-beat-title')).toMatch(/^\s*color:\s*#76b900;\s*$/);
    expect(rule('.booth-beat.done .booth-beat-key-dots')).toMatch(/^\s*border-color:\s*#76b900;\s*$/);
    expect(rule('.booth-beat')).toMatch(/border:\s*1px solid #2d2d2d;/);
    expect(rule('.booth-beat-title')).toMatch(/color:\s*#ffffff;/);
    expect(rule('.booth-beat-key-dots')).toMatch(/border:\s*1px solid #444444;/);
    // A caption that comes done, or whose typing a slow page had not played out, shows no
    // dot half typed: done, no dot waits for an animation.
    expect(rule('.booth-beat.done .booth-beat-key-dots i')).toMatch(/^\s*animation:\s*none;\s*$/);
    // Nothing of the done state moves: no rule of it sets an animation that plays or a
    // transition.
    const done = [...css.matchAll(/([^{}]*\.booth-beat\.done[^{}]*)\{([^{}]*)\}/g)];
    expect(done).toHaveLength(4);
    for (const [, selector, body] of done) {
      expect(body, selector).not.toMatch(/transition|animation:\s*(?!none)\S/);
    }
  });

  test('sets no type under the 16 px floor but what it declares, and none under 12 px', () => {
    const here = expect.getState().testPath ?? '';
    const css = fs
      .readFileSync(here.replace(/BoothWords\.test\.tsx$/, 'BoothWords.css'), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '');
    // Every font size the stylesheet sets, with the selector that sets it: all in px.
    const sizes = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap((rule) =>
      [...rule[2].matchAll(/font-size:\s*([^;]+);/g)].map((m) => ({
        selector: rule[1].trim(),
        size: m[1].trim(),
      })),
    );
    expect(sizes.length).toBeGreaterThan(8);
    for (const { selector, size } of sizes) expect(size, selector).toMatch(/^[\d.]+px$/);
    // No shorthand hides a size from the floor's test.
    expect(css).not.toMatch(/\bfont:/);
    const under = sizes.filter(({ size }) => px(size) < 16);
    expect(under).toEqual(EXCEPTIONS.map(({ selector, size }) => ({ selector, size })));
    for (const { selector, size, why } of EXCEPTIONS) {
      expect(px(size), selector).toBeGreaterThanOrEqual(12);
      expect(why, selector).not.toBe('');
    }
    // The bubble is the mockup's 20 px.
    expect(sizes).toContainEqual({ selector: '.booth-bubble', size: '20px' });
  });
});
