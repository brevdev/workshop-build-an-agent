/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { api, forgetApiCalls } from '../api/client';
import { useSessionStream } from '../api/stream';
import type { CommandView, SessionView } from '../api/types';
import { StageLayout } from '../components/stage/StageLayout';
import { PushNoticeContext, forgetTold, useApiAction } from '../hooks/useApiAction';
import { NoticesContext } from '../hooks/useNotices';
import { FakeEventSource } from '../test/fakeEventSource';
import { idleView } from '../test/fixtures';
import { declared, stylesheetRules } from '../test/stylesheets';
import { A_TUI, FAKE_WORLD, NO_TUI, type Shown, pieces } from './dockFixtures';
import { forgetTechEvents } from './eventLog';
import { INTRO } from './technicalLog';
import { feedLine as line } from './testFeed';
import { Around, Docked, TheDock } from './testStage';

// The steps of the pass (usePassSteps; the chips' own tests are in StepChips.test.tsx) come up
// with the stage, which takes them once and hands them to the dock; here the test's stage takes
// them round the dock, the same way (StagePass, in testStage.tsx). The dock itself asks for
// nothing. The demo's steps also asked the web app what the kiosk offers, for its builder's
// build, which the test answered here; this client has no builder. Every call goes to the
// page's own client, over the fetch below, so that the strip logs it.

const DENIED =
  '[1793311763.653] [sandbox] [OCSF ] [ocsf] NET:OPEN [MED] DENIED /usr/local/bin/python3.13(240) ' +
  '-> pypi.org:443 [policy:- engine:opa]';
const ALLOWED =
  '[1793311761.997] [sandbox] [OCSF ] [ocsf] NET:OPEN [INFO] ALLOWED /usr/local/bin/node(85) -> ' +
  'api.tavily.com:443 [policy:web_search_tavily engine:opa]';

const fetchMock = vi.fn<typeof fetch>();
// What GET /api/tui answers: the fake world's refusal, until a test has a TUI.
let tui: Record<string, unknown>;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

beforeEach(() => {
  forgetApiCalls();
  forgetTechEvents();
  forgetTold();
  tui = NO_TUI;
  vi.resetAllMocks();
  fetchMock.mockImplementation(async (url) => {
    if (url === './api/tui') return json(tui);
    if (url === 'api/start') return json({ phase: 'act1.tools' });
    return json({});
  });
  vi.stubGlobal('fetch', fetchMock);
  FakeEventSource.instances = [];
  vi.stubGlobal('EventSource', FakeEventSource);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// The dock where the stage puts it, with what the stage hands it.
function docked(view: SessionView, shown: Shown = {}) {
  return <Docked view={view} shown={shown} />;
}

// The stage round the dock, as StageScreen draws it: the pill and the backtick key switch
// technical mode, and the dock stands in the left panel's place only while it is on.
function Stage({ view, closed = false }: { view: SessionView; closed?: boolean }) {
  const [technical, setTechnical] = useState(!closed);
  const itsDock = <TheDock view={view} />;
  return (
    <Around view={view}>
      <StageLayout
        view={view}
        title="Build the room, test as you go"
        sub="2 of 5 pieces in"
        hint=""
        technical={technical}
        onTechnical={setTechnical}
        wideChat={false}
        panel={technical ? 'dock' : 'pieces'}
        left={technical ? itsDock : <p>The pieces</p>}
        chat={<p>The chat</p>}
        room={<p>The room</p>}
      />
    </Around>
  );
}

const pill = () => screen.getByRole('button', { name: 'Technical' });
const dock = () => screen.queryByRole('region', { name: 'Technical mode' });
const tuiScreen = () => document.querySelector<HTMLElement>('.ost-screen');
const openStreams = () => FakeEventSource.instances.filter((stream) => !stream.closed);

// The TUI's screen, once the server has said the TUI is there.
async function tuiShown(): Promise<HTMLElement> {
  await vi.waitFor(() => expect(tuiScreen()).not.toBeNull());
  return tuiScreen()!;
}

describe('TechnicalDock', () => {
  test('the dock renders its parts from a view', async () => {
    render(docked({ ...pieces('sandbox'), feed: [line(ALLOWED)] }));

    const region = screen.getByRole('region', { name: 'Technical mode' });
    // The header, in the other branch's words.
    expect(
      within(region).getByRole('heading', {
        name: 'Technical · the real OpenShell: its commands and its TUI',
      }),
    ).toBeInTheDocument();
    // The steps, the TUI's box, and the commands and log lines, in that order down the dock.
    const parts = [...region.children].map((part) => part.className);
    expect(parts).toEqual(['tech-kick', 'tech-chips', 'tech-tui', 'tech-log']);
    expect(within(region).getByRole('list', { name: 'The steps' })).toBeInTheDocument();
    const log = within(region).getByRole('region', { name: 'Commands and log lines' });
    expect(within(log).getByText(`# ${INTRO}`)).toBeInTheDocument();
    expect(log).toHaveTextContent(ALLOWED);
    await screen.findByText(FAKE_WORLD);
  });

  test("the fake backend's reason shows", async () => {
    render(docked(pieces('sandbox')));

    expect(await screen.findByText(FAKE_WORLD)).toBeInTheDocument();
    // As text and no more: no screen, no keys, and no stream was asked for.
    expect(tuiScreen()).toBeNull();
    expect(screen.queryByRole('button', { name: 'Expand' })).toBeNull();
    expect(FakeEventSource.instances).toEqual([]);
  });

  test('the TUI unmounts on toggle off', async () => {
    tui = A_TUI;
    render(<Stage view={pieces('sandbox')} />);
    await tuiShown();
    const [stream] = FakeEventSource.instances;
    expect(stream.url).toBe('./api/tui/screen');
    expect(document.getElementById('ost-style')).not.toBeNull();

    fireEvent.click(pill());

    expect(dock()).toBeNull();
    expect(screen.getByText('The pieces')).toBeInTheDocument();
    expect(stream.closed).toBe(true);
    expect(document.querySelector('.ost')).toBeNull();
    expect(document.querySelector('.tech-tui-large')).toBeNull();
    // Its stylesheet, and the font's two faces in it, went with it.
    expect(document.getElementById('ost-style')).toBeNull();
  });

  test('toggled many times, the dock leaves nothing behind', async () => {
    tui = A_TUI;
    render(<Stage view={pieces('sandbox')} />);

    for (let round = 0; round < 6; round += 1) {
      await tuiShown();
      // On: one stream, one stylesheet, one layer for the large view, which is open.
      expect(openStreams()).toHaveLength(1);
      expect(document.querySelectorAll('#ost-style')).toHaveLength(1);
      expect(document.querySelectorAll('.tech-tui-large')).toHaveLength(1);
      fireEvent.click(screen.getByRole('button', { name: 'Expand' }));
      expect(document.querySelectorAll('.ost-veil')).toHaveLength(1);

      fireEvent.click(pill());
      // Off: none of them.
      expect(openStreams()).toEqual([]);
      for (const left of ['#ost-style', '.tech-tui-large', '.ost-veil', '.ost', '.tech-dock']) {
        expect(document.querySelectorAll(left), left).toHaveLength(0);
      }
      fireEvent.click(pill());
    }
    await tuiShown();
    expect(FakeEventSource.instances).toHaveLength(7);
    expect(openStreams()).toHaveLength(1);
    // Each stream was asked for after a look at whether the TUI is there, and none more often.
    expect(fetchMock.mock.calls.filter(([url]) => url === './api/tui')).toHaveLength(7);
  });

  test('the large view opens over the room, inside the stage, and Esc closes it', async () => {
    tui = A_TUI;
    const { container } = render(<Stage view={pieces('sandbox')} />);
    const tuiBox = (await tuiShown()).closest('.tech-tui')!;
    const stage = container.querySelector('.stage-layout')!;

    fireEvent.click(screen.getByRole('button', { name: 'Expand' }));

    const large = screen.getByRole('dialog', { name: 'The OpenShell TUI, large' });
    // On the stage's own layer for what is read large, in the stage's type, and not in the dock.
    const layer = large.closest('.tech-tui-large')!;
    expect(layer.parentElement).toBe(stage);
    expect(layer).toHaveClass('stage-portal');
    expect(tuiBox.contains(large)).toBe(false);
    expect(within(large).getByText('openshell term')).toBeInTheDocument();
    expect(within(large).getByText('the real OpenShell TUI, read only')).toBeInTheDocument();
    expect(large.contains(tuiScreen())).toBe(true);

    fireEvent.keyDown(tuiScreen()!, { key: 'Escape' });

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(tuiBox.contains(tuiScreen())).toBe(true);
    // Esc closed the view and was not sent to the TUI.
    expect(fetchMock.mock.calls.filter(([url]) => String(url).endsWith('api/tui/key'))).toEqual([]);
    expect(dock()).not.toBeNull();
    // The keyboard is back on what opened the view, from where Tab goes on down the dock.
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Expand' }));
  });

  test('Close puts the large view back too', async () => {
    tui = A_TUI;
    render(<Stage view={pieces('sandbox')} />);
    await tuiShown();
    fireEvent.click(screen.getByRole('button', { name: 'Expand' }));

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Expand' }));
  });

  test("a backtick on the TUI's screen leaves the terminal for the Technical pill", async () => {
    // On the screen Tab, Shift-Tab and Esc are the TUI's: the backtick is the keyboard's way out.
    tui = A_TUI;
    render(<Stage view={pieces('sandbox')} />);
    const surface = await tuiShown();
    surface.focus();
    expect(document.activeElement).toBe(surface);

    fireEvent.keyDown(surface, { key: '`' });

    // The focus is on the pill, and technical mode is as it was: the key did not switch it.
    expect(document.activeElement).toBe(pill());
    expect(pill()).toHaveAttribute('aria-pressed', 'true');
    expect(dock()).not.toBeNull();
    // It is sent nowhere: backtick is none of the TUI's keys.
    expect(fetchMock.mock.calls.filter(([url]) => String(url).endsWith('api/tui/key'))).toEqual([]);
    // The screen says so to whoever cannot see it, after the keys the TUI takes.
    expect(surface).toHaveAttribute(
      'aria-label',
      'The OpenShell TUI, read only: arrows, Page Up and Down, Tab, Esc, p for the policy, ' +
        'r for the rules, l for the logs; press backtick to leave the terminal',
    );
  });

  test('a backtick held with a modifier is not the way out', async () => {
    tui = A_TUI;
    render(<Stage view={pieces('sandbox')} />);
    const surface = await tuiShown();
    surface.focus();

    fireEvent.keyDown(surface, { key: '`', ctrlKey: true });
    fireEvent.keyDown(surface, { key: '`', altKey: true });
    fireEvent.keyDown(surface, { key: '`', metaKey: true });
    expect(document.activeElement).toBe(surface);
    expect(dock()).not.toBeNull();
  });

  test('a backtick on a key of the row under the screen leaves for the Technical pill too', async () => {
    tui = A_TUI;
    render(<Stage view={pieces('sandbox')} />);
    await tuiShown();
    const policy = screen.getByRole('button', { name: 'Policy' });
    policy.focus();

    fireEvent.keyDown(policy, { key: '`', ctrlKey: true });
    expect(document.activeElement).toBe(policy);

    fireEvent.keyDown(policy, { key: '`' });
    // As from the screen: the focus is on the pill, and the key switched nothing.
    expect(document.activeElement).toBe(pill());
    expect(pill()).toHaveAttribute('aria-pressed', 'true');
    expect(dock()).not.toBeNull();
    expect(fetchMock.mock.calls.filter(([url]) => String(url).endsWith('api/tui/key'))).toEqual([]);

    // And from Expand, the last key of the row.
    const expand = screen.getByRole('button', { name: 'Expand' });
    expand.focus();
    fireEvent.keyDown(expand, { key: '`' });
    expect(document.activeElement).toBe(pill());
    expect(dock()).not.toBeNull();
  });

  test('the screen says its way out: the backtick in the dock, and Esc in the large view', async () => {
    tui = A_TUI;
    render(<Stage view={pieces('sandbox')} />);
    const surface = await tuiShown();
    const keys =
      'The OpenShell TUI, read only: arrows, Page Up and Down, Tab, Esc, p for the policy, ' +
      'r for the rules, l for the logs';
    await vi.waitFor(() =>
      expect(surface).toHaveAttribute(
        'aria-label',
        `${keys}; press backtick to leave the terminal`,
      ),
    );

    // Large, the backtick stays in the view: Esc is the way out, and the label says so.
    fireEvent.click(screen.getByRole('button', { name: 'Expand' }));
    await vi.waitFor(() =>
      expect(surface).toHaveAttribute('aria-label', `${keys}; press Esc to leave the large view`),
    );

    // Back in the dock, the backtick again.
    fireEvent.keyDown(surface, { key: 'Escape' });
    await vi.waitFor(() =>
      expect(surface).toHaveAttribute(
        'aria-label',
        `${keys}; press backtick to leave the terminal`,
      ),
    );
  });

  test("Tab passes the TUI's screen, which a click, a key of the row and Expand still focus", async () => {
    tui = A_TUI;
    render(<Stage view={pieces('sandbox')} />);
    const surface = await tuiShown();
    // Out of the order Tab goes round in: on the screen Tab is the TUI's own, and a keyboard
    // that came to it on its way through the stage would go no further.
    await vi.waitFor(() => expect(surface).toHaveAttribute('tabindex', '-1'));

    fireEvent.mouseDown(surface);
    expect(document.activeElement).toBe(surface);

    pill().focus();
    fireEvent.click(screen.getByRole('button', { name: 'Policy' }));
    expect(document.activeElement).toBe(surface);

    pill().focus();
    fireEvent.click(screen.getByRole('button', { name: 'Expand' }));
    expect(document.activeElement).toBe(surface);
    expect(surface).toHaveAttribute('tabindex', '-1');
  });

  test('Tab goes on from the Technical pill through the dock to the room and the chat, and never stops on the screen', async () => {
    tui = A_TUI;
    const view = pieces('sandbox');
    render(
      <Around view={view}>
        <StageLayout
          view={view}
          title="Build the room, test as you go"
          sub="1 of 5 pieces in"
          hint=""
          technical
          onTechnical={() => {}}
          wideChat={false}
          panel="dock"
          left={<TheDock view={view} />}
          chat={<input aria-label="Your message" />}
          room={<button type="button">The room</button>}
        />
      </Around>,
    );
    const surface = await tuiShown();
    await vi.waitFor(() => expect(surface).toHaveAttribute('tabindex', '-1'));
    pill().focus();
    // Forward, a key at a time: every stop on the way, until the chat's box.
    const stops: (string | null)[] = [];
    for (let i = 0; i < 40 && document.activeElement?.tagName !== 'INPUT'; i += 1) {
      await userEvent.tab();
      const at = document.activeElement!;
      expect(at).not.toBe(surface);
      stops.push(at.getAttribute('aria-label') ?? at.textContent);
    }
    // The reset, the dock's chips, the row of keys under the screen with Expand, the strip,
    // then out of the dock: the room, and the chat.
    expect(stops[0]).toBe('Start over');
    expect(stops).toContain('Policy');
    expect(stops).toContain('Expand');
    expect(stops.slice(-3)).toEqual(['Commands and log lines', 'The room', 'Your message']);
  });

  test('the label is watched for where the screen stands, and not for every frame it draws', async () => {
    const observe = vi.spyOn(MutationObserver.prototype, 'observe');
    tui = A_TUI;
    render(<Stage view={pieces('sandbox')} />);
    const surface = await tuiShown();

    // What is watched of the TUI: the dock's box, tui.js's panel in it, and the large view's
    // layer, each for its own children alone. The screen's lines are none of them.
    const watched = observe.mock.calls.filter(
      ([target]) => target instanceof Element && target.closest('.tech-tui, .tech-tui-large'),
    );
    expect(watched.map(([target]) => (target as Element).className)).toEqual([
      'tech-tui',
      'ost',
      'stage-portal tech-tui-large',
    ]);
    for (const [, options] of watched) expect(options).toEqual({ childList: true });
    for (const [target] of watched) expect(surface.contains(target as Element)).toBe(false);
  });

  test('in the large view a backtick stays in the view, and elsewhere it still switches the mode', async () => {
    tui = A_TUI;
    render(<Stage view={pieces('sandbox')} />);
    await tuiShown();
    fireEvent.click(screen.getByRole('button', { name: 'Expand' }));
    const large = tuiScreen()!;
    expect(document.activeElement).toBe(large);

    // The pill is under the view: the way out of the view is Esc, which closes it.
    fireEvent.keyDown(large, { key: '`' });
    fireEvent.keyDown(screen.getByRole('button', { name: 'Close' }), { key: '`' });
    expect(document.activeElement).toBe(large);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(dock()).not.toBeNull();

    // Anywhere else on the stage, the key still switches technical mode.
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    fireEvent.keyDown(screen.getByText('The chat'), { key: '`' });
    expect(dock()).toBeNull();
  });

  test("the log shows the commands that really ran, the page's calls and the raw lines", async () => {
    // lab/server/engine.py: each command that ran, masked, whose it was, and what it printed.
    const commands: CommandView[] = [
      {
        id: 'cmd-1',
        ts: 1793311752.1,
        text:
          'openshell sandbox create --name my-agent --from m6lab-agent:5f2c9a1e7b30 --policy ' +
          'room/1-sandbox-policy.yaml --no-auto-providers --detach -- sleep infinity',
        exit: 0,
        output: 'Created sandbox my-agent\n',
        seconds: 6.3,
        by: 'yours',
        piece: 'sandbox',
      },
      {
        id: 'cmd-2',
        ts: 1793311753.4,
        text: 'openshell sandbox list',
        exit: 0,
        output: 'NAME      PHASE\nmy-agent  Ready',
        seconds: 0.4,
        by: 'lab',
        piece: null,
      },
    ];
    const view = { ...pieces('sandbox'), feed: [line(ALLOWED), line(DENIED)], commands };
    render(docked(view));
    const log = screen.getByRole('region', { name: 'Commands and log lines' });
    const rows = () => [...log.querySelectorAll('.tech-row')];
    const row = (text: string | RegExp) =>
      rows().find((found) =>
        typeof text === 'string' ? found.textContent === text : text.test(found.textContent ?? ''),
      )!;

    // A command that ran, as typed at a prompt, with whose it was, then what it printed.
    const create = row(/^\$ openshell sandbox create --name my-agent/);
    expect(create.querySelector('.tech-prompt')).toHaveTextContent('$');
    expect(create.querySelector('.tech-typed')).toHaveTextContent(commands[0].text);
    expect(create.querySelector('.tech-by')).toHaveTextContent('your code');
    expect(row('Created sandbox my-agent')).toHaveAttribute('data-kind', 'output');
    // The lab's own housekeeping is marked as the lab's.
    const look = row(/^\$ openshell sandbox list/);
    expect(look.querySelector('.tech-by')).toHaveTextContent("the lab's own");
    expect(row('my-agent  Ready')).toHaveAttribute('data-kind', 'output');
    // Nothing made up: the only commands are the two that ran.
    expect(rows().filter((each) => each.getAttribute('data-kind') === 'command')).toHaveLength(2);
    // A raw line, whole, its head quiet and its verdict in its tone.
    expect(row(ALLOWED).querySelector('.tech-ok')).toHaveTextContent(/^ALLOWED$/);
    expect(row(DENIED).querySelector('.tech-bad')).toHaveTextContent(/^DENIED$/);
    expect(row(DENIED).querySelector('.tech-quiet')).toHaveTextContent(
      '[1793311763.653] [sandbox] [OCSF ] [ocsf]',
    );
    expect(row(DENIED)).toHaveAttribute('data-tone', 'bad');
    // A note, as a comment.
    expect(row(`# ${INTRO}`).querySelector('.tech-quiet')).toHaveTextContent(`# ${INTRO}`);

    // A call the page makes shows as soon as it is answered: here, ten seconds into the session.
    const before = rows().length;
    vi.spyOn(Date, 'now').mockReturnValue(1793311760_510);
    await act(async () => {
      await api.start();
    });
    expect(row('# page: POST /api/start {"flow":"asyougo"} -> 200 act1.tools')).toBeDefined();
    expect(rows()).toHaveLength(before + 1);
  });

  test('the strip keeps what the backend said while the dock was closed, and after the turn', () => {
    // The page as the kiosk has it: one stream from its first load on, the dock closed.
    function Page() {
      const { view } = useSessionStream();
      return view === null ? null : <Stage view={view} closed />;
    }
    render(<Page />);
    const [events] = FakeEventSource.instances;
    expect(events.url).toBe('api/events');
    const send = (type: string, data: unknown, id: number) =>
      act(() => events.send(type, data, String(id)));
    const seats = { efficient: 'nemotron_local', capable: null };

    send('snapshot', { ...idleView, phase: 'idle', fake: false, flow: 'asyougo' }, 1);
    send('phase', { phase: 'act1.tools', from: 'idle', flow: 'asyougo' }, 2);
    send('selection', { selection: { seats, tools: ['weather'] } }, 3);
    send('routing', { target: 'shell', model: 'nemotron_local' }, 4);
    // The turn is over: the view's routing is empty again.
    send('routing', { target: 'shell', model: null }, 5);
    expect(dock()).toBeNull();

    fireEvent.click(pill());
    const log = screen.getByRole('region', { name: 'Commands and log lines' });
    const rows = () => [...log.querySelectorAll('.tech-row')].map((row) => row.textContent);
    const said = [
      `# ${INTRO}`,
      '# the lab: session 4d7cd626, phase idle',
      '# model: none; tools: none',
      '# phase idle -> act1.tools',
      '# model: nemotron_local; tools: weather',
      '# model: nemotron_local is answering',
    ];
    expect(rows()).toEqual(said);

    // And it grows as the backend goes on.
    send('notice', { text: 'Sealed in 31.0 s, over the 30 s budget', level: 'warn' }, 6);
    expect(rows()).toEqual([...said, '# warn: Sealed in 31.0 s, over the 30 s budget']);
  });

  test("the learner reads a refusal in plain words and the lab's notice as it is; technical mode has the lab's own, in the notices and in the strip", async () => {
    // An answer at the door that OpenShell did not take (lab/server/engine.py, DoorFailed), and
    // a notice of the lab's, written for the learner.
    const decided = 'The answer at the door failed: Error: chunk not found';
    const failed = 'Emptying the room did not finish: Error: sandbox not found';
    fetchMock.mockImplementation(async (url) => {
      if (url === './api/tui') return json(tui);
      return json({ detail: decided }, 502);
    });
    // A press of the page's own, as the door's card makes it.
    function Approve() {
      const { run } = useApiAction();
      return (
        <button type="button" onClick={() => void run(() => api.approve('097cc892'))}>
          Approve
        </button>
      );
    }
    // The page as App has it: the notices are the stream's, and a failed call's go to them.
    function Page() {
      const { view, notices, dismiss, pushNotice } = useSessionStream();
      if (view === null) return null;
      return (
        <PushNoticeContext value={pushNotice}>
          <NoticesContext value={{ notices, dismiss }}>
            <Stage view={view} closed />
            <Approve />
          </NoticesContext>
        </PushNoticeContext>
      );
    }
    render(<Page />);
    const [events] = FakeEventSource.instances;
    act(() => events.send('snapshot', { ...pieces('sandbox', 'inference'), fake: false }, '1'));
    await act(async () => fireEvent.click(screen.getByRole('button', { name: 'Approve' })));
    act(() => events.send('notice', { text: failed, level: 'error' }, '2'));
    const toasts = () =>
      [...document.querySelectorAll('.notice-toast')].map((toast) => toast.textContent);

    // The learner's stage: the door's line, then why, in the lab's words (OpenShell's error),
    // with nothing of the request's id; and the lab's notice as it is.
    const plainly = 'Your decision did not go through.\nError: chunk not found';
    expect(toasts()).toEqual([plainly, failed]);
    expect(document.body).not.toHaveTextContent(/097cc892/);

    // Technical mode: the same notices in the lab's words, and the strip has both as they came,
    // the page's call with the lab's answer and the lab's notice.
    fireEvent.click(pill());
    expect(toasts()).toEqual([decided, failed]);
    const log = screen.getByRole('region', { name: 'Commands and log lines' });
    const rows = [...log.querySelectorAll('.tech-row')].map((row) => row.textContent);
    expect(rows).toContain(`# page: POST /api/rules/097cc892/approve -> 502 ${decided}`);
    expect(rows).toContain(`# error: ${failed}`);

    // And plain words again as it goes off.
    fireEvent.click(pill());
    expect(toasts()[0]).toBe(plainly);
  });

  test('the log can be scrolled from the keyboard', () => {
    render(docked(pieces('sandbox')));
    expect(screen.getByRole('region', { name: 'Commands and log lines' })).toHaveAttribute(
      'tabindex',
      '0',
    );
  });
});

// jsdom applies no stylesheet, so the dock's is read as written.
const RULES = stylesheetRules('./TechnicalDock.css', import.meta.url);

function rule(selector: string): string {
  const found = RULES.filter((one) => one.selector.replace(/\s+/g, ' ') === selector);
  expect(found, selector).toHaveLength(1);
  return found[0].body;
}

describe("the dock's stylesheet", () => {
  test('the dock fills the place the stage gives it, and its parts are sized by its width', () => {
    const dock = rule('.tech-dock');
    expect(declared(dock, 'flex')).toBe('1');
    expect(declared(dock, 'min-height')).toBe('0');
    expect(declared(dock, 'flex-direction')).toBe('column');
    expect(declared(dock, 'container')).toBe('tech-dock / inline-size');
  });

  test("a chip is a button in the stage's type, and shows under the pointer that it takes a press", () => {
    const chip = rule('.tech-chip');
    expect(declared(chip, 'font')).toBe('inherit');
    expect(declared(chip, 'font-size')).toBe('13px');
    expect(declared(chip, 'height')).toBe('26px');
    expect(declared(chip, 'cursor')).toBe('pointer');
    // The other branch's hover (its .tm-can), for a chip that takes a press and is not filled.
    // The filled chip keeps its dark words on its green under the pointer: white ones there
    // would be too faint to read. None on a chip that takes no press, which keeps the plain
    // pointer.
    const lit = ".tech-chip:not([aria-disabled='true']):not([data-state='next']):hover";
    const hover = rule(lit);
    expect(declared(hover, 'border-color')).toBe('#76b900');
    expect(declared(hover, 'color')).toBe('#ffffff');
    expect(declared(rule(".tech-chip[data-state='next']"), 'color')).toBe('#000000');
    expect(declared(rule(".tech-chip[aria-disabled='true']"), 'cursor')).toBe('default');
    expect(
      RULES.filter((one) => one.selector.includes(':hover')).map((one) => one.selector),
    ).toEqual([lit]);
    // The keyboard's focus shows, on the green chip and on the dark ones.
    const focus = rule('.tech-chip:focus-visible');
    expect(declared(focus, 'outline')).toBe('2px solid #76b900');
    expect(declared(focus, 'outline-offset')).toBe('2px');
    // The row is as tall as its chips: a chip fills its place in the list.
    expect(declared(rule('.tech-chips li'), 'display')).toBe('flex');
  });

  test("the frame's sums are tui.js's own, for the screen the server sizes", () => {
    // The stylesheet works out the frame's height as tui.js fits a screen: were one of these
    // numbers to change there, or the screen's size on the server, the frame would no longer
    // be the screen's. The paths are variables: Vite rewrites `new URL` of a written-out one.
    const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
    const js = read('./tui/tui.js');
    const found = (text: string, pattern: RegExp) => {
      const match = pattern.exec(text);
      expect(match, String(pattern)).not.toBeNull();
      return match![1];
    };
    // The screen's size as GET /api/tui says it (dockFixtures.ts). The demo read it from its
    // server's own file, which is not in this client.
    const cols = String(NO_TUI.cols);
    const rows = String(NO_TUI.rows);
    // In tui.js: the line height in ems, the font's advance where it cannot be measured (and
    // JetBrains Mono's own), the margin round the screen, and the step the font's size keeps to.
    const line = found(js, /var LINE = ([\d.]+);/);
    const advance = found(js, /advance = box\.width \/ 100 \/ 100 \|\| ([\d.]+);/);
    const margin = Number(found(js, /var width = screen\.clientWidth - (\d+),/));
    const steps = Number(found(js, /Math\.floor\(size \* (\d+)\) \/ \1\)/));
    expect([cols, rows, line, advance, margin, steps]).toEqual(['116', '42', '1.2', '0.6', 12, 4]);

    const sized = rule('.tech-dock, .tech-tui-large');
    expect(declared(sized, '--tui-cols')).toBe(cols);
    expect(declared(sized, '--tui-rows')).toBe(rows);
    expect(declared(sized, '--tui-line')).toBe(line);
    expect(declared(sized, '--tui-advance')).toBe(advance);
    expect(declared(sized, '--tui-margin')).toBe(`${margin}px`);
    // The frame: the dock's width less its two hairlines and the margin, in columns of the
    // font's advance, to a quarter of a pixel; rows of whole pixels at the line height.
    const frame = rule('.tech-tui:has(.ost-screen)');
    expect(declared(frame, '--tui-font')).toBe(
      `round( down, (100cqw - 2px - var(--tui-margin)) / (var(--tui-cols) * var(--tui-advance)), ${1 / steps}px )`,
    );
    expect(declared(frame, '--tui-row')).toBe('round(var(--tui-font) * var(--tui-line), 1px)');
    expect(declared(frame, 'height')).toBe(
      'calc( max(var(--tui-row), var(--tui-font) * var(--tui-line)) * var(--tui-rows) + ' +
        'var(--tui-margin) + var(--tui-keys) + var(--tui-note) + 2px )',
    );
  });

  test('the large view is tall enough for letters of 12 px, down to no margin at all', () => {
    // 42 rows at 1.2 of 12 px, the margin round the screen, the view's head, its keys and its
    // note, its two hairlines, and a pixel to spare: 709.8 px, which a stage 720 px tall has.
    const sized = rule('.tech-dock, .tech-tui-large');
    expect(declared(sized, '--tui-large-head')).toBe('30px');
    expect(declared(sized, '--tui-large-keys')).toBe('39px');
    expect(declared(sized, '--tui-large-note')).toBe('21px');
    const big = rule('.tech-tui-large .ost-big');
    expect(declared(big, '--tui-large-least')).toBe(
      'calc( var(--tui-rows) * 12px * var(--tui-line) + var(--tui-margin) + ' +
        'var(--tui-large-head) + var(--tui-large-keys) + var(--tui-large-note) + 2px + 1px )',
    );
    expect(42 * 12 * 1.2 + 12 + 30 + 39 + 21 + 2 + 1).toBeCloseTo(709.8);
    // tui.js's own 780 px at the most, with 24 px round it where the stage has them; never less
    // than the least while the stage is as tall as that.
    expect(declared(big, 'height')).toBe(
      'min(780px, max(100% - 48px, min(100%, var(--tui-large-least))))',
    );
    expect(declared(rule('.tech-tui-large .ost-big .ost-note'), 'height')).toBe(
      'var(--tui-large-note)',
    );
  });

  test('the strip takes what the TUI leaves, 40% of the dock and three lines at the least, and the TUI gives way', () => {
    const log = rule('.tech-log');
    expect(declared(log, 'flex')).toBe('1 1 0');
    // Three lines of 16 px, the padding over and under them, and the hairline round them; and
    // never less than 40% of the dock's height, whatever the TUI would take: it has its own
    // Expand, to be read large.
    expect(declared(log, 'line-height')).toBe('16px');
    expect(declared(log, 'padding')).toBe('6px 10px 7px');
    expect(declared(log, 'border')).toBe('1px solid #2d2d2d');
    expect(declared(log, 'min-height')).toBe(`max(${3 * 16 + 6 + 7 + 2}px, 40%)`);
    expect(declared(log, 'overflow-y')).toBe('auto');
    // Only the reader moves it (useStickToBottom).
    expect(declared(log, 'overflow-anchor')).toBe('none');

    const tui = rule('.tech-tui');
    expect(declared(tui, 'flex')).toBe('0 1 auto');
    expect(declared(tui, 'min-height')).toBe('0');
    expect(declared(tui, 'overflow')).toBe('hidden');
  });

  test('raw lines stay raw: the strip joins no two characters into one sign', () => {
    // JetBrains Mono would draw `->` as an arrow and `--tail` with one long dash.
    expect(declared(rule('.tech-log'), 'font-variant-ligatures')).toBe('none');
    expect(declared(rule('.tech-row'), 'white-space')).toBe('pre-wrap');
  });

  test("the screen's letters stand where the font's measures put them", () => {
    // tui.js fits 116 columns by the font's advance; letters set on whole pixels are wider.
    const screen = rule('.tech-tui .ost-pre, .tech-tui-large .ost-pre');
    expect(declared(screen, 'text-rendering')).toBe('geometricPrecision');
  });

  test("the large view's layer is the stage's layer for what is read large", () => {
    const layer = rule('.tech-tui-large');
    expect(declared(layer, 'position')).toBe('absolute');
    expect(declared(layer, 'inset')).toBe('0');
    expect(declared(layer, 'z-index')).toBe('var(--stage-layer-wide, 30)');
    // Empty, it lets every press through to the stage under it.
    expect(declared(layer, 'pointer-events')).toBe('none');
  });

  test("tui.js's own sizes are said again from the frame and the layer, none under 12 px", () => {
    // Said from an ancestor, each rule outweighs the one tui.js adds to the page after it.
    // The rules for an element that tui.js draws: its classes all begin with `ost`.
    const again = RULES.filter((one) =>
      one.selector.split(',').some((part) => /\s\.ost[\w-]*$/.test(part.trim())),
    );
    expect(again.length).toBeGreaterThan(0);
    for (const { selector } of again) {
      for (const part of selector.split(',')) {
        expect(part.trim(), selector).toMatch(/^\.tech-tui(-large)? \.ost/);
      }
    }
    const sizes = again
      .map((one) => [one.selector.replace(/\s+/g, ' '), declared(one.body, 'font-size')])
      .filter(([, size]) => size !== undefined);
    expect(sizes).toEqual([
      ['.tech-tui .ost-k, .tech-tui-large .ost-big .ost-k', '12px'],
      ['.tech-tui .ost-note, .tech-tui-large .ost-big .ost-note', '12px'],
      ['.tech-tui .ost-off', '13px'],
      ['.tech-tui-large .ost-head', '13px'],
      ['.tech-tui-large .ost-close', '12px'],
    ]);
  });

  test('nothing in the dock moves: it has no transition and no animation to calm', () => {
    for (const { selector, body } of RULES) {
      expect(declared(body, 'transition'), selector).toBeUndefined();
      expect(declared(body, 'animation'), selector).toBeUndefined();
    }
  });
});
