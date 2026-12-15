/// <reference types="node" />
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import App from './App';
import { api } from './api/client';
import type { Recap, SessionView } from './api/types';
import { forgetChat } from './components/chat/chatMemory';
import { setCalmMotion } from './hooks/useCalmMotion';
import { forgetAsked } from './state/outcomes';
import { FakeEventSource, stream } from './test/fakeEventSource';
import { config, content, gitDetourCard, newHostCard } from './test/fixtures';
import {
  CARD,
  GITHUB_REFUSED,
  decided,
  first,
  line,
  meet,
  said,
  sandbox,
  session,
} from './test/pieceFlow';

vi.mock('./api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./api/client')>();
  return {
    ...actual,
    // What the page asks for as it loads.
    api: { config: vi.fn(), content: vi.fn() },
  };
});

beforeEach(() => {
  vi.resetAllMocks();
  forgetAsked();
  forgetChat();
  vi.mocked(api.config).mockResolvedValue(config);
  vi.mocked(api.content).mockResolvedValue(content);
  FakeEventSource.instances = [];
  vi.stubGlobal('EventSource', FakeEventSource);
});

afterEach(() => {
  vi.unstubAllGlobals();
  // The page is still up as this runs: what it draws anew for it, it draws as a test does.
  act(() => setCalmMotion(false));
  sessionStorage.clear();
});

// Whether an address, as the page would follow it, is on another origin than the page's own.
function elsewhere(address: string): boolean {
  return new URL(address, location.href).origin !== location.origin;
}

// Every way out of the demo that the page holds: a link or an image map's area whose address is
// on another origin, a form that would send the page to one, anything that asks for a window or
// a tab of its own, and a frame, which shows another page inside this one. The booth's screen is
// a kiosk, with no address bar and no back button: whatever leads out of the demo leaves the
// visitor, and everyone after them, somewhere else.
function waysOut(root: ParentNode = document): string[] {
  const found: string[] = [];
  const named = (element: Element, what: string) =>
    found.push(`<${element.tagName.toLowerCase()}> ${what}`);
  for (const link of root.querySelectorAll('a, area')) {
    const address = link.getAttribute('href') ?? link.getAttribute('xlink:href');
    if (address !== null && elsewhere(address)) named(link, `to ${address}`);
  }
  for (const form of root.querySelectorAll('form[action]')) {
    const address = form.getAttribute('action')!;
    if (elsewhere(address)) named(form, `to ${address}`);
  }
  for (const element of root.querySelectorAll('[formaction]')) {
    const address = element.getAttribute('formaction')!;
    if (elsewhere(address)) named(element, `to ${address}`);
  }
  for (const element of root.querySelectorAll('[target]')) {
    const target = element.getAttribute('target')!;
    if (target !== '' && target !== '_self') named(element, `opens in ${target}`);
  }
  for (const frame of root.querySelectorAll('iframe, frame, embed, object')) named(frame, 'frame');
  return found;
}

// An address on another origin, as the agent, a page it read or the gateway might write one.
const OUTSIDE = 'https://elsewhere.example';

// What the agent with no shell wrote, in its markdown: a link, a bare address, which GitHub's
// markdown makes a link of, one in angle brackets, and a picture.
const WRITTEN =
  `Read [the guide](${OUTSIDE}/guide), or ${OUTSIDE}/bare, or <${OUTSIDE}/pointed>. ` +
  `![a chart](${OUTSIDE}/chart.png)`;

// One session through all of its pass: the stage stays up, and a stage keeps to its session.
const ID = 'a-session-with-no-way-out';
const during = (view: SessionView): SessionView => ({ ...view, id: ID });

const RECAP: Recap = {
  models: [{ id: 'nemotron_local', label: 'Nemotron Local', seat: 'efficient', steps: 5 }],
  tools: ['Weather'],
  allowed_hosts: 4,
  read_only_paths: 8,
  approved: 1,
  rejected: 0,
  revoked: 0,
  standing: 1,
  pieces: first(5),
};

// The session, as the stream brings it whole.
let sent = 0;
function shows(view: SessionView) {
  sent += 1;
  act(() => stream().send('snapshot', { ...view, seq: sent }, String(sent)));
}

describe('the kiosk stays in the demo', () => {
  test('the walk finds a way out where there is one', () => {
    const page = document.createElement('div');
    page.innerHTML =
      `<a href="${OUTSIDE}/">out</a><a href="/exports/a.zip">in</a><a>no address</a>` +
      `<a href="#here" target="_blank">a new tab</a>` +
      `<form action="${OUTSIDE}/post"></form><form></form>` +
      `<map><area href="//elsewhere.example/map"></map>` +
      `<svg><a xlink:href="${OUTSIDE}/drawn"></a></svg><iframe src="about:blank"></iframe>`;
    expect(waysOut(page)).toEqual([
      `<a> to ${OUTSIDE}/`,
      '<area> to //elsewhere.example/map',
      `<a> to ${OUTSIDE}/drawn`,
      `<form> to ${OUTSIDE}/post`,
      '<a> opens in _blank',
      '<iframe> frame',
    ]);
  });

  test('nothing on any panel of the stage, or on the screens round it, leads to another origin', async () => {
    const opened = vi.spyOn(window, 'open').mockReturnValue(null);
    render(<App />);
    act(() => stream().open());

    // The builder the page opens on, with the session still to start: no landing page.
    shows(during(session({ phase: 'idle' })));
    await screen.findByRole('heading', { name: 'Build your agent' });
    expect(screen.queryByRole('button', { name: 'Start' })).not.toBeInTheDocument();
    expect(waysOut(), 'idle').toEqual([]);

    // The builder, once the session is started.
    shows(during(session()));
    await screen.findByRole('heading', { name: 'Build your agent' });
    expect(waysOut(), 'build').toEqual([]);

    // The agent with no shell, which has written links and a picture: the chat shows their
    // words.
    const twin = [
      said('twin', 10, 'user', 'What can you do?'),
      said('twin', 12, 'assistant', WRITTEN),
    ];
    shows(during(meet(twin)));
    expect(await screen.findByText('the guide')).toHaveClass('chat-link');
    expect(screen.getByText('a chart')).toBeInTheDocument();
    expect(waysOut(), 'meet').toEqual([]);

    // What can go wrong: its five cards, which name no source and open to none.
    shows(during(meet(twin, { risks: true })));
    await screen.findByRole('heading', { name: 'Before the sandbox' });
    expect(document.querySelectorAll('.risks-panel .risk-card')).toHaveLength(5);
    expect(document.querySelector('.risks-panel details')).toBeNull();
    expect(screen.queryByRole('list', { name: 'Sources' })).toBeNull();
    expect(waysOut(), 'risks').toEqual([]);

    // The five pieces, a request at the door and another behind it, a rule approved earlier,
    // and the feed's lines, which name addresses.
    const pieces = during(
      sandbox(first(5), [{ card: CARD.newHost.id, held: true }], {
        risks: true,
        pending: [newHostCard, gitDetourCard],
        decisions: [decided('approved', newHostCard, 1)],
        feed: [
          line('denied', 'network', 1, GITHUB_REFUSED, {
            host: 'raw.githubusercontent.com',
            port: 443,
            url: `${OUTSIDE}/asked-for`,
            raw:
              '[1793315401.2] [sandbox] [OCSF] [ocsf] HTTP:GET [MED] DENIED python3.13(41) -> ' +
              `${OUTSIDE}/asked-for`,
          }),
        ],
        transcripts: { twin, shell: [said('shell', 3700, 'assistant', WRITTEN)] },
      }),
    );
    shows(pieces);
    await screen.findByRole('heading', { name: 'Every piece is in' });
    expect(screen.getByRole('button', { name: /^Approve/ })).toBeInTheDocument();
    expect(waysOut(), 'pieces').toEqual([]);
    // Each piece's explainer in turn.
    const rows = [...document.querySelectorAll<HTMLElement>('button.piece-row')];
    expect(rows).toHaveLength(5);
    for (const row of rows) {
      await userEvent.click(row);
      expect(document.querySelector('.piece-explainer'), row.textContent!).not.toBeNull();
      expect(waysOut(), `explainer: ${row.textContent}`).toEqual([]);
    }

    // Technical mode: the dock, with the gateway's raw lines.
    await userEvent.click(screen.getByRole('button', { name: 'Technical' }));
    expect(screen.getByRole('region', { name: 'Technical mode' })).toBeInTheDocument();
    expect(document.querySelector('.tech-log')).toHaveTextContent(`${OUTSIDE}/asked-for`);
    expect(waysOut(), 'technical').toEqual([]);

    // A notice that names an address: on the page, in the backend's own words while technical
    // mode is on, and no link.
    act(() => stream().send('notice', { text: `See ${OUTSIDE}/notice`, level: 'error' }, '900'));
    const toast = screen.getByRole('button', { name: `See ${OUTSIDE}/notice` });
    expect(toast).toHaveClass('notice-toast');
    expect(document.querySelector('.stage-layout')).toContainElement(toast);
    expect(waysOut(), 'a notice').toEqual([]);

    // The take-home: the files to keep, by their paths. The folder's address, a path on this
    // machine, is not on it.
    const room = '/project/code/6-agent-safety/room';
    const exported = { ...pieces.export, files: ['room/1-sandbox-policy.yaml'] };
    shows({ ...pieces, phase: 'act3.export', export: { ...exported, status: 'running' } });
    await screen.findByText('Getting your files ready…');
    expect(waysOut(), 'take-home, gathering').toEqual([]);
    shows({
      ...pieces,
      phase: 'act3.export',
      export: { ...exported, status: 'done', url: room, recap: RECAP },
    });
    await screen.findByRole('heading', { name: 'Your agent and its sandbox' });
    expect(document.body).not.toHaveTextContent(room);
    expect(waysOut(), 'take-home').toEqual([]);
    // A take-home that failed says the lab's reason on the page, in its own words: an address in
    // them is words, and no link.
    shows({
      ...pieces,
      phase: 'act3.export',
      export: { ...exported, status: 'failed', error: `The gateway said no: ${OUTSIDE}/why` },
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(`${OUTSIDE}/why`);
    expect(waysOut(), 'take-home, failed').toEqual([]);

    // And through all of it the page opened no window.
    expect(opened).not.toHaveBeenCalled();
  });
});

// The app's source folder, which this file stands in.
const SRC = path.dirname(fileURLToPath(import.meta.url));

// A module's code without its comments, which say what is not done and do none of it. The
// comments here are whole lines: a line that begins with `//`, and a block that opens at the
// start of a line, with a brace before it in JSX. Only those are taken out. A `/*` further
// along a line is in a string, as the pattern `logos/*.svg` is, and taking out from there to
// the next `*/` would hide the code between them from the scan below.
function codeOf(source: string): string {
  return source
    .replace(/^[ \t]*\{?\/\*[\s\S]*?\*\/\}?/gm, '')
    .replace(/^[ \t]*\/\/.*$/gm, '');
}

// The app's own source, as written: every module under `folder` that is no test, by its name
// from the source folder.
function sources(folder: string = SRC): { name: string; code: string }[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(folder, entry.name);
    if (entry.isDirectory()) return sources(file);
    if (!/\.tsx?$/.test(entry.name) || /\.test\.tsx?$/.test(entry.name)) return [];
    return [{ name: path.relative(SRC, file), code: codeOf(readFileSync(file, 'utf8')) }];
  });
}

describe('the source', () => {
  // What a module would need to write to send the page elsewhere, or to open another: a link,
  // drawn or made, an address for one to follow, a window, an address given to the page, a tab
  // asked for, or a frame.
  const WAYS: [string, RegExp][] = [
    ['a link', /<(?:motion\.)?(?:a|area)[\s>]|createElement\(\s*['"`](?:a|area)['"`]/],
    ['an address to follow', /\bhref\b/],
    ['a window', /\bwindow\s*\.\s*open\b|(^|[^.\w])open\s*\(\s*['"`]https?:/m],
    [
      'an address for the page',
      /\blocation\s*(\.\s*href\s*)?=[^=]|\blocation\s*\.\s*(assign|replace)\b/,
    ],
    ['a new tab', /target\s*[=:]\s*['"{`]\s*['"`]?_blank/],
    // A tag, not a type's argument: `new Set<object>()` is no frame, so the `<` must not follow a
    // name.
    ['a frame', /(?<![\w$])<(iframe|frame|embed|object)[\s>]/],
  ];
  const waysIn = (code: string) => WAYS.filter(([, way]) => way.test(code)).map(([name]) => name);
  // The one module that gives the page an address: api/reload.ts, which Reload and Retry call
  // when the lab's server is gone. It reads the page's own address, and sends the page only to the
  // stand-in that handed this tab over, on the page's own origin (handedFrom, whose tests hold it
  // to that origin): no way out of the lab.
  const BACK_TO_THE_STAND_IN = [
    'api/reload.ts: an address to follow',
    'api/reload.ts: an address for the page',
  ];

  test('no module draws a link, names an address to follow, opens a window or sends the page to one', () => {
    const found = sources().flatMap(({ name, code }) =>
      waysIn(code).map((way) => `${name}: ${way}`),
    );
    expect(found.filter((way) => !BACK_TO_THE_STAND_IN.includes(way))).toEqual([]);
    // And that module is still read: it is there, and it does give the page an address.
    expect(found).toEqual(expect.arrayContaining(BACK_TO_THE_STAND_IN));
  });

  test('that reading finds each way where it is written', () => {
    const written: [string, string[]][] = [
      ['<a href={url}>out</a>', ['a link', 'an address to follow']],
      ['<motion.a href={url}>out</motion.a>', ['a link', 'an address to follow']],
      ["createElement('a', { href: url }, 'out')", ['a link', 'an address to follow']],
      ['createElement("area")', ['a link']],
      ["link.setAttribute('href', url)", ['an address to follow']],
      ['const props = { href: url };', ['an address to follow']],
      ["window.open(url, '_blank')", ['a window']],
      ['location.href = url;', ['an address to follow', 'an address for the page']],
      ['window.location = url;', ['an address for the page']],
      ['location.assign(url)', ['an address for the page']],
      ['document.location.replace(url)', ['an address for the page']],
      ['<span target="_blank" />', ['a new tab']],
      ['<iframe src={url} />', ['a frame']],
      ['return <object data={url} />', ['a frame']],
      ['const seen = new Set<object>();', []],
      ['const held: Map<object, number> = new Map();', []],
    ];
    for (const [code, ways] of written) expect(waysIn(code), code).toEqual(ways);
    // What the app does write, and may: a reload, a read of its own address, and words that
    // only begin as a link's do.
    for (const code of [
      'location.reload()',
      'new URLSearchParams(location.search)',
      '<aside>',
      '<motion.article>',
      "createElement('div')",
    ]) {
      expect(waysIn(code), code).toEqual([]);
    }
  });

  test('only whole-line comments are left out: the code after a `/*` that a string holds is still read', () => {
    // A pattern in a string, as the demo's builder read its marks (that builder is not in this
    // client).
    const module = [
      "const MARKS = import.meta.glob('../../assets/logos/*.svg');",
      'location.href = url;',
      '// A comment: <a href="https://elsewhere.example">no link</a>.',
      '  /* A block, which says',
      '     window.open(url) and does not. */',
      '      {/* The same in JSX: <iframe src={url} /> */}',
      'const rest = 1; /* a note after the code */',
    ].join('\n');
    expect(codeOf(module)).toContain("glob('../../assets/logos/*.svg')");
    expect(waysIn(codeOf(module))).toEqual(['an address to follow', 'an address for the page']);
    expect(codeOf(module)).not.toMatch(/A comment|A block|The same in JSX/);
  });
});
