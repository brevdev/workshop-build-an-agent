/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs';
import { fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { FakeEventSource } from '../../test/fakeEventSource';
import { mount, parseScreen, type TuiHandle } from './tui.js';

// The real TUI's screens, `openshell term` captured with their colors (`tmux capture-pane -p -e`),
// kept beside the lab's own tests: code/6-agent-safety/tests/fixtures/tui/, which is
// ../tests/fixtures/tui/ from this client. The demo read its own rig's screens from the same
// place in its repo. The path is a variable: Vite rewrites `new URL` of a written-out path into
// the URL the page would load the file from.
const FIXTURES = '../../../../tests/fixtures/tui/';
const COLS = 116;
const ROWS = 42;

function fixture(name: string): string[] {
  const path = `${FIXTURES}${name}.ansi`;
  return readFileSync(new URL(path, import.meta.url), 'utf8').split('\n').slice(0, ROWS);
}

const SCREENS = readdirSync(new URL(FIXTURES, import.meta.url))
  .filter((name) => name.endsWith('.ansi'))
  .map((name) => name.slice(0, -'.ansi'.length))
  .sort();

// A line without its escape codes, read another way than parseScreen reads it: each code is the
// escape character, a bracket, its numbers, and the letter that ends it.
const ESC = String.fromCharCode(27);
const CODE = new RegExp(`${ESC}\\[[0-9;:?]*[@-~]`, 'g');

function plain(line: string): string {
  return line.replace(CODE, '');
}

// What a run's style may say, in the order parseScreen says it.
const RGB = 'rgb\\(\\d+,\\d+,\\d+\\);';
const STYLE = new RegExp(
  `^(color:${RGB})?(background:${RGB})?(font-weight:700;)?(font-style:italic;)?` +
    '(text-decoration:underline;)?$',
);

function textOf(runs: [string, string][]): string {
  return runs.map(([, text]) => text).join('');
}

// The thirteen navigation keys the server takes from a viewer (shellblocks/server/tui.py, KEYS),
// each with the key of the keyboard that sends it.
const THIRTEEN: [name: string, key: string, shift?: boolean][] = [
  ['up', 'ArrowUp'],
  ['down', 'ArrowDown'],
  ['pageup', 'PageUp'],
  ['pagedown', 'PageDown'],
  ['tab', 'Tab'],
  ['shift-tab', 'Tab', true],
  ['esc', 'Escape'],
  ['policy', 'p'],
  ['rules', 'r'],
  ['logs', 'l'],
  ['top', 'g'],
  ['bottom', 'G'],
  ['follow', 'f'],
];
const NAMES = THIRTEEN.map(([name]) => name);

// Every other key a keyboard has: each printable character, and the keys with a name, among them
// the ones that change, open, type or quit something in the real TUI (Enter, q, c, d, a, x, :).
const SENDING = new Set(THIRTEEN.map(([, key]) => key));
const OTHERS = [
  ...Array.from({ length: 94 }, (_, i) => String.fromCharCode(33 + i)),
  ...[' ', 'Enter', 'Backspace', 'Delete', 'Home', 'End', 'Insert', 'ArrowLeft', 'ArrowRight'],
  ...['F1', 'F5', 'Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'ContextMenu'],
].filter((key) => !SENDING.has(key));

const FONTS = { regular: '/assets/regular.woff2', bold: '/assets/bold.woff2' };

const fetchMock = vi.fn<typeof fetch>();
// What GET /api/tui answers in a test: the TUI is there, with the server's keys, until a test
// says otherwise.
let status: Record<string, unknown>;

// An answer of the server's, as far as tui.js reads one: whether it is a refusal, its status and
// its JSON. It is no real Response, whose body a test on fake timers could wait on for good.
function json(body: unknown, code = 200): Response {
  return { ok: code >= 200 && code < 300, status: code, json: async () => body } as Response;
}

// The requests the page made to a path, each with its method and its parsed body.
function sent(path: string): { method: string; body: unknown }[] {
  return fetchMock.mock.calls
    .filter(([url]) => url === path)
    .map(([, init]) => ({
      method: init?.method ?? 'GET',
      body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined,
    }));
}

const keysSent = () => sent('/api/tui/key').map(({ body }) => (body as { key: string }).key);

// Lets what a request set going run on: its answer, and what waits for the answer.
async function settle(): Promise<void> {
  for (let i = 0; i < 5; i += 1) await Promise.resolve();
  await new Promise((resolve) => setTimeout(resolve, 0));
}

let box: HTMLDivElement;
let mounted: TuiHandle[];

// A TUI in the page, once the server has said it is there and its screen is in the panel.
async function shown(options: Parameters<typeof mount>[1] = {}): Promise<HTMLElement> {
  mounted.push(mount(box, { fontUrls: FONTS, ...options }));
  await vi.waitFor(() => expect(box.querySelector('.ost-screen')).not.toBeNull());
  return box.querySelector<HTMLElement>('.ost-screen')!;
}

beforeEach(() => {
  status = {
    available: true,
    reason: null,
    cols: COLS,
    rows: ROWS,
    keys: NAMES,
    command: 'openshell term',
  };
  fetchMock.mockReset();
  fetchMock.mockImplementation(async (url, init) => {
    if (url === '/api/tui') return json(status);
    if (url === '/api/tui/key') return json({ key: JSON.parse(String(init?.body)).key });
    if (url === '/api/tui/home') return json({ view: 'dashboard', sandbox: null });
    return json({ detail: 'Not Found' }, 404);
  });
  vi.stubGlobal('fetch', fetchMock);
  FakeEventSource.instances = [];
  vi.stubGlobal('EventSource', FakeEventSource);
  box = document.createElement('div');
  document.body.append(box);
  mounted = [];
});

afterEach(() => {
  for (const tui of mounted) tui.unmount();
  box.remove();
  vi.unstubAllGlobals();
});

describe('parseScreen', () => {
  test('parseScreen reads a fixture screen', () => {
    const lines = fixture('sandbox-policy');
    const screen = parseScreen(lines);

    expect(screen).toHaveLength(ROWS);
    // The title bar: the prompt in bold NVIDIA green on the TUI's dark green, then the version,
    // dim white on the dark green (white mixed 55 to 45 with the green under it), each run with
    // the colors its escape codes gave it and none of the codes. (The demo's screens, of an older
    // OpenShell, said ALPHA there, in black on the green.)
    expect(screen[0][0]).toEqual([
      'color:rgb(118,185,0);background:rgb(18,49,35);font-weight:700;',
      ' >_ OpenShell ',
    ]);
    expect(screen[0][1]).toEqual([
      'color:rgb(148,162,156);background:rgb(18,49,35);font-weight:700;',
      'v0.1.12 | ',
    ]);
    expect(textOf(screen[0])).toContain(
      'Current Gateway: m6lab [user] (Healthy) | Workspace: default | Sandbox: my-agent',
    );
    // A panel's border, in the TUI's own dark green, and its title.
    expect(textOf(screen[1])).toMatch(/^┌ Sandbox: my-agent .*─┐$/);
    expect(screen[1][0]).toEqual(['color:rgb(18,49,35);', '┌']);
    // Every line says what the screen said, and no more.
    expect(screen.map(textOf)).toEqual(lines.map(plain));
  });

  test.each(SCREENS)('the %s screen is read whole: its rows, its words, no code left', (name) => {
    const lines = fixture(name);
    const screen = parseScreen(lines);
    expect(screen).toHaveLength(ROWS);
    expect(screen.map(textOf)).toEqual(lines.map(plain));
    for (const runs of screen) {
      expect(textOf(runs)).not.toContain(ESC);
      expect([...textOf(runs)].length).toBeLessThanOrEqual(COLS);
      // A style is the inline CSS of its run: colors, weight, slant and underline, and no other.
      for (const [style] of runs) expect(style).toMatch(STYLE);
    }
  });

  // The demo had nine, one of them a dashboard with no gateway; the lab keeps eight, and none
  // without a gateway.
  test('the fixtures are the eight screens the lab keeps', () => {
    expect(SCREENS).toHaveLength(8);
    expect(SCREENS).toContain('splash');
    expect(SCREENS).toContain('sandbox-logs');
  });

  test('a color runs on from one line into the next, as tmux carries it', () => {
    const [first, second] = parseScreen([`${ESC}[31mred`, `still red${ESC}[0m plain`]);
    expect(first).toEqual([['color:rgb(244,67,54);', 'red']]);
    expect(second).toEqual([
      ['color:rgb(244,67,54);', 'still red'],
      ['', ' plain'],
    ]);
  });
});

describe('the module', () => {
  test('mount and parseScreen are the page-wide OpenShellTui too', () => {
    const page = window as unknown as { OpenShellTui: { mount: unknown; parseScreen: unknown } };
    expect(page.OpenShellTui.mount).toBe(mount);
    expect(page.OpenShellTui.parseScreen).toBe(parseScreen);
  });
});

describe('mount', () => {
  test('only the thirteen keys are sent', async () => {
    const screen = await shown();

    // Each of the thirteen, from the keyboard, sends its name.
    for (const [name, key, shiftKey = false] of THIRTEEN) {
      fireEvent.keyDown(screen, { key, shiftKey });
      await settle();
      expect(keysSent().at(-1), key).toBe(name);
    }
    expect(keysSent()).toEqual(NAMES);

    // No other key of the keyboard sends anything, with Shift or without.
    for (const key of OTHERS) {
      fireEvent.keyDown(screen, { key });
      fireEvent.keyDown(screen, { key, shiftKey: true });
    }
    // Nor does one of the thirteen held with Ctrl, Alt or the Meta key: those are the browser's.
    for (const [, key] of THIRTEEN) {
      fireEvent.keyDown(screen, { key, ctrlKey: true });
      fireEvent.keyDown(screen, { key, altKey: true });
      fireEvent.keyDown(screen, { key, metaKey: true });
    }
    await settle();
    expect(keysSent()).toEqual(NAMES);
    // Every key that went was one request to the one route that takes keys.
    expect(sent('/api/tui/key').every(({ method }) => method === 'POST')).toBe(true);
  });

  test('the row of keys sends none but the thirteen, and Sandbox asks for it', async () => {
    const screen = await shown();
    const row = [...box.querySelectorAll<HTMLButtonElement>('.ost-bar .ost-k')];
    expect(row.map((button) => button.textContent)).toEqual(
      ['Policy', 'Rules', 'Logs', '↑', '↓', 'PgUp', 'PgDn', 'Tab', 'Back', 'Sandbox', 'Expand'],
    );

    // Expand opens the large view and sends nothing: every other button is pressed.
    for (const button of row.slice(0, -1)) {
      fireEvent.click(button);
      await settle();
    }
    expect(keysSent()).toEqual(
      ['policy', 'rules', 'logs', 'up', 'down', 'pageup', 'pagedown', 'tab', 'esc'],
    );
    for (const key of keysSent()) expect(NAMES).toContain(key);
    expect(sent('/api/tui/home')).toEqual([{ method: 'POST', body: undefined }]);
    // A press of the row leaves the keyboard with the screen.
    expect(document.activeElement).toBe(screen);
  });

  test('a key the server does not list is not sent, and its button is off', async () => {
    status = { ...status, keys: ['up', 'down'] };
    const screen = await shown();

    for (const [, key, shiftKey = false] of THIRTEEN) {
      fireEvent.keyDown(screen, { key, shiftKey });
      await settle();
    }
    expect(keysSent()).toEqual(['up', 'down']);
    const off = [...box.querySelectorAll<HTMLButtonElement>('.ost-bar .ost-k:disabled')];
    expect(off.map((button) => button.textContent)).toEqual(
      ['Policy', 'Rules', 'Logs', 'PgUp', 'PgDn', 'Tab', 'Back'],
    );
  });

  test('a key it sends goes no further up the page, and one it does not send does', async () => {
    const screen = await shown();
    const heard: string[] = [];
    const hear = (event: KeyboardEvent) => heard.push(event.key);
    window.addEventListener('keydown', hear);

    fireEvent.keyDown(screen, { key: 'p' });
    fireEvent.keyDown(screen, { key: 'q' });
    window.removeEventListener('keydown', hear);
    expect(heard).toEqual(['q']);
  });

  test('the font comes from where the page says its two files are', async () => {
    await shown();
    const css = document.getElementById('ost-style')?.textContent ?? '';
    expect(css).toContain(
      "@font-face{font-family:'OpenShell TUI Mono';font-style:normal;font-weight:400;" +
        'font-display:block;src:url("/assets/regular.woff2") format("woff2")}',
    );
    expect(css).toContain(
      "@font-face{font-family:'OpenShell TUI Mono';font-style:normal;font-weight:700;" +
        'font-display:block;src:url("/assets/bold.woff2") format("woff2")}',
    );
    // The two faces and no third.
    expect(css.match(/@font-face/g)).toHaveLength(2);
  });

  test('a screen the stream sends is drawn, row by row', async () => {
    await shown();
    const [stream] = FakeEventSource.instances;
    expect(stream.url).toBe('/api/tui/screen');
    const lines = fixture('dashboard-sandboxes');
    const frame = { cols: COLS, rows: ROWS, lines, view: 'dashboard', place: 'sandboxes' };
    stream.send('screen', { ...frame, note: '', state: 'running' }, '1');

    const rows = [...box.querySelectorAll('.ost-pre .ost-ln')];
    expect(rows).toHaveLength(ROWS);
    expect(rows[0].textContent).toBe(plain(lines[0]));
    expect(rows[0].querySelector('span')?.getAttribute('style')).toBe(
      'color:rgb(118,185,0);background:rgb(18,49,35);font-weight:700;',
    );
  });

  test('where the backend has no TUI the panel says why, and opens no stream', async () => {
    const reason =
      'The OpenShell TUI is not available: this backend runs the fake world, with no OpenShell ' +
      'gateway to show.';
    status = { ...status, available: false, reason };
    mounted.push(mount(box, { fontUrls: FONTS }));

    await vi.waitFor(() => expect(box.querySelector('.ost-off')?.textContent).toBe(reason));
    expect(box.querySelector('.ost-screen')).toBeNull();
    expect(FakeEventSource.instances).toEqual([]);
  });

  test('closing the large view gives the focus back to Expand, which opened it', async () => {
    // Not to the screen, where Tab and Esc are the TUI's and the keyboard could not get away.
    const screen = await shown();
    const expand = box.querySelector<HTMLButtonElement>('.ost-x')!;
    const close = () => document.querySelector<HTMLButtonElement>('.ost-close');
    const veil = () => document.querySelector<HTMLElement>('.ost-veil');

    // Close.
    fireEvent.click(expand);
    expect(document.querySelector('.ost-big')?.contains(screen)).toBe(true);
    // While it is open the keyboard is the screen's.
    expect(document.activeElement).toBe(screen);
    fireEvent.click(close()!);
    expect(veil()).toBeNull();
    expect(box.contains(screen)).toBe(true);
    expect(document.activeElement).toBe(expand);

    // Esc, from wherever the focus is in the view.
    fireEvent.click(expand);
    close()!.focus();
    fireEvent.keyDown(close()!, { key: 'Escape' });
    expect(veil()).toBeNull();
    expect(document.activeElement).toBe(expand);

    // A press outside the view, which a click on the screen opened.
    fireEvent.click(screen);
    expect(veil()).not.toBeNull();
    fireEvent.pointerDown(veil()!);
    fireEvent.click(veil()!);
    expect(veil()).toBeNull();
    expect(document.activeElement).toBe(expand);

    // Esc closed the view and was not sent.
    await settle();
    expect(keysSent()).toEqual([]);
  });

  test('with another modal over the large view, Esc is that modal\'s: the view stays until it has gone', async () => {
    const screen = await shown();
    fireEvent.click(box.querySelector<HTMLButtonElement>('.ost-x')!);
    const veil = () => document.querySelector<HTMLElement>('.ost-veil');
    expect(veil()).not.toBeNull();
    // The presenter's menu, opened over it: a modal later in the page, which Esc closes.
    const menu = document.createElement('div');
    menu.setAttribute('role', 'dialog');
    menu.setAttribute('aria-modal', 'true');
    menu.tabIndex = -1;
    document.body.append(menu);
    menu.focus();
    const heard = vi.fn();
    window.addEventListener('keydown', heard);
    fireEvent.keyDown(menu, { key: 'Escape' });
    // The view is still there, and the key went on to whoever is over it.
    expect(veil()).not.toBeNull();
    expect(heard).toHaveBeenCalledOnce();
    expect(heard.mock.calls[0][0].defaultPrevented).toBe(false);
    // The menu has closed: the next Esc is the view's own.
    menu.remove();
    fireEvent.keyDown(screen, { key: 'Escape' });
    expect(veil()).toBeNull();
    expect(heard).toHaveBeenCalledOnce();
    window.removeEventListener('keydown', heard);
    await settle();
    expect(keysSent()).toEqual([]);
  });

  test('unmount leaves nothing: no stream, no stylesheet, no panel, no large view', async () => {
    const screen = await shown();
    const [stream] = FakeEventSource.instances;
    fireEvent.click(box.querySelector('.ost-x')!);
    expect(document.querySelector('.ost-veil')).not.toBeNull();
    expect(document.getElementById('ost-style')).not.toBeNull();

    mounted.pop()!.unmount();

    expect(stream.closed).toBe(true);
    expect(box.childElementCount).toBe(0);
    expect(document.querySelector('.ost-veil')).toBeNull();
    expect(document.getElementById('ost-style')).toBeNull();
    expect(screen.isConnected).toBe(false);
    // Esc is the page's again: the large view's hold on it went with the view.
    const heard: string[] = [];
    const hear = (event: KeyboardEvent) => heard.push(event.key);
    window.addEventListener('keydown', hear);
    fireEvent.keyDown(document.body, { key: 'Escape' });
    window.removeEventListener('keydown', hear);
    expect(heard).toEqual(['Escape']);
  });

  test('the stylesheet stays while another TUI is mounted, and goes with the last', async () => {
    await shown();
    const other = document.createElement('div');
    document.body.append(other);
    const second = mount(other, { fontUrls: FONTS });

    mounted.pop()!.unmount();
    expect(document.querySelectorAll('#ost-style')).toHaveLength(1);
    second.unmount();
    // Unmounted twice, it is still gone once.
    second.unmount();
    expect(document.getElementById('ost-style')).toBeNull();
    other.remove();

    // And the next to mount brings it back.
    await shown();
    expect(document.querySelectorAll('#ost-style')).toHaveLength(1);
  });

  test('a key refused after the TUI is gone starts no timer', async () => {
    vi.useFakeTimers();
    try {
      mounted.push(mount(box, { fontUrls: FONTS }));
      await vi.advanceTimersByTimeAsync(0);
      const screen = box.querySelector<HTMLElement>('.ost-screen')!;
      // The key's answer is a refusal that comes once the TUI has been unmounted.
      let refuse: (answer: Response) => void = () => {};
      fetchMock.mockImplementationOnce(() => new Promise((resolve) => (refuse = resolve)));
      fireEvent.keyDown(screen, { key: 'p' });
      mounted.pop()!.unmount();
      expect(vi.getTimerCount()).toBe(0);

      refuse(json({ detail: 'The OpenShell TUI: tmux went away' }, 502));
      await vi.advanceTimersByTimeAsync(0);
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  test('a TUI that could not be asked for is asked again, and not once it is gone', async () => {
    vi.useFakeTimers();
    try {
      fetchMock.mockImplementation(async () => json({ detail: 'Bad Gateway' }, 502));
      mounted.push(mount(box, { fontUrls: FONTS }));
      await vi.advanceTimersByTimeAsync(0);
      expect(box.querySelector('.ost-off')?.textContent).toBe(
        'The OpenShell TUI could not be asked for: HTTP 502',
      );
      await vi.advanceTimersByTimeAsync(5000);
      expect(sent('/api/tui')).toHaveLength(2);

      mounted.pop()!.unmount();
      expect(vi.getTimerCount()).toBe(0);
      await vi.advanceTimersByTimeAsync(20_000);
      expect(sent('/api/tui')).toHaveLength(2);
    } finally {
      vi.useRealTimers();
    }
  });

  test('a stream the server ended is asked for again in a while, and not once it is gone', async () => {
    vi.useFakeTimers();
    try {
      mounted.push(mount(box, { fontUrls: FONTS }));
      await vi.advanceTimersByTimeAsync(0);
      const [stream] = FakeEventSource.instances;

      // A connection that dropped is the browser's to bring back: nothing is started for it.
      stream.fail();
      expect(vi.getTimerCount()).toBe(0);

      // A stream that was refused, or ended, is closed for good: the TUI is asked for again.
      stream.giveUp();
      expect(vi.getTimerCount()).toBe(1);
      await vi.advanceTimersByTimeAsync(4999);
      expect(sent('/api/tui')).toHaveLength(1);
      await vi.advanceTimersByTimeAsync(1);
      expect(sent('/api/tui')).toHaveLength(2);
      expect(FakeEventSource.instances).toHaveLength(2);
      const [, again] = FakeEventSource.instances;
      expect(again.url).toBe('/api/tui/screen');
      // The screen stayed in the panel meanwhile, and the new stream draws on it.
      again.send('screen', { cols: COLS, rows: ROWS, lines: ['back'], note: '' }, '1');
      expect(box.querySelector('.ost-ln')?.textContent).toBe('back');

      // Ended again, and the TUI unmounted before the wait is over: it is not asked for.
      again.giveUp();
      expect(vi.getTimerCount()).toBe(1);
      mounted.pop()!.unmount();
      expect(vi.getTimerCount()).toBe(0);
      await vi.advanceTimersByTimeAsync(20_000);
      expect(sent('/api/tui')).toHaveLength(2);
      expect(FakeEventSource.instances).toHaveLength(2);
    } finally {
      vi.useRealTimers();
    }
  });
});
