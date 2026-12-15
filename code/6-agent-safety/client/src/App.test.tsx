/// <reference types="node" />
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, onTestFinished, test, vi } from 'vitest';
import { forgetTold } from './hooks/useApiAction';
import { setCalmMotion } from './hooks/useCalmMotion';
import App from './App';
import { api, ApiError } from './api/client';
import { type ConfigResponse, type Phase, type SessionView } from './api/types';
import { forgetChat } from './components/chat/chatMemory';
import { forgetAsked } from './state/outcomes';
import { FakeEventSource, stream } from './test/fakeEventSource';
import { config, content, idleView, runView } from './test/fixtures';

vi.mock('./api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./api/client')>();
  return {
    ...actual,
    // start and pickModels: what the demo's builder sent as the visitor's first action, here to
    // be seen never called (this client has no builder). reset: Start over, on the take-home
    // screen, and the reset at the end of the top bar and of the stage's header. addPiece and
    // exportRepo: what the demo's presenter's menu asked for (this client has no such menu).
    // setup: Try again, on the setup screen.
    api: {
      config: vi.fn(),
      content: vi.fn(),
      setup: vi.fn(),
      start: vi.fn(),
      pickModels: vi.fn(),
      reset: vi.fn(),
      addPiece: vi.fn(),
      exportRepo: vi.fn(),
    },
  };
});

beforeEach(() => {
  vi.resetAllMocks();
  forgetAsked();
  forgetChat();
  forgetTold();
  vi.mocked(api.config).mockResolvedValue(config);
  vi.mocked(api.content).mockResolvedValue(content);
  FakeEventSource.instances = [];
  vi.stubGlobal('EventSource', FakeEventSource);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
  // The page is still up as this runs: what it draws anew for it, it draws as a test does.
  act(() => setCalmMotion(false));
  // What the stage keeps for the tab: technical mode, and the sessions that have arrived.
  sessionStorage.clear();
});

// A session nobody has started, as the demo's server opened it on its fake backend: these tests
// are of the stage at the build and of the fake backend's tag. (The lab's server opens a session
// at the agent with no OpenShell, on the real backend: idleView.)
const unstarted: SessionView = { ...idleView, phase: 'idle', fake: true };

// The web app's side of the stream: it opens and sends the session, which nobody has started.
function connect() {
  act(() => {
    stream().open();
    stream().send('snapshot', unstarted, '0');
  });
}

// The stage at the build, which the page opens on: by the stage's title for it. (The demo's
// builder stood there; this client has none, and the name stays.)
function builder(): Promise<HTMLElement> {
  return screen.findByRole('heading', { name: 'Build your agent' });
}

// What the landing page showed, of which nothing is on the page: Start, its title and its pitch.
// Start over, the reset on every screen, is not the landing page's.
function expectNoLandingPage() {
  expect(screen.queryByRole('button', { name: /^Start(?! over$)/ })).not.toBeInTheDocument();
  expect(document.querySelector('.idle-screen')).toBeNull();
  expect(document.body).not.toHaveTextContent(
    'Build an agent. Then build the shell that keeps it honest.',
  );
}

describe('App', () => {
  test('shows nothing but the background until the setup is in', async () => {
    let answer: (config: ConfigResponse) => void = () => {};
    vi.mocked(api.config).mockReturnValue(new Promise((resolve) => (answer = resolve)));
    render(<App />);
    connect();
    // The setup's other half, and the snapshot, are in: still nothing.
    await act(async () => {});
    expect(screen.queryByRole('heading')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    answer(config);
    expect(await builder()).toBeInTheDocument();
  });

  // The demo's page opened on its builder, every model to add and none in; this client has no
  // builder, and the stage opens at the build with no panel for it.
  test('there is no landing page: the page opens on the stage at the build, and loading it starts and resets nothing', async () => {
    render(<App />);
    connect();
    expect(await builder()).toBeInTheDocument();
    expectNoLandingPage();
    // Every tab shows the one session: a page that opens, or is loaded again, sends nothing.
    expect(api.start).not.toHaveBeenCalled();
    expect(api.reset).not.toHaveBeenCalled();
    expect(api.pickModels).not.toHaveBeenCalled();
  });

  // The demo showed such a session in its builder, its picks in, and a change there went alone;
  // this client has no builder, and what is left is that the page starts nothing.
  test('a session another tab already started shows at its step, and is not started again', async () => {
    const theirs: SessionView = {
      ...unstarted,
      flow: 'asyougo',
      phase: 'act1.tools',
      selection: { seats: { efficient: 'frontier_a', capable: null }, tools: ['weather'] },
    };
    render(<App />);
    act(() => {
      stream().open();
      stream().send('snapshot', theirs, '7');
    });
    expect(await builder()).toBeInTheDocument();
    expect(api.start).not.toHaveBeenCalled();
    expect(api.pickModels).not.toHaveBeenCalled();
  });

  test('the builder the page opens on has the stage\'s own header, not the top bar: no title page stands before it', async () => {
    render(<App />);
    connect();
    const title = await builder();
    expect(topBarNow()).not.toBeInTheDocument();
    expect(screen.queryByText('OpenShell Lab')).not.toBeInTheDocument();
    const header = title.closest('header')!;
    expect(header).toHaveTextContent('NVIDIA OPENSHELL LAB');
    // The reset is there from the first, ready to press.
    expect(resetIn(header)).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Technical' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  test("the stage has a header of its own in the top bar's place, and a small tag in the fake backend banner's", async () => {
    const banner = 'FAKE BACKEND · nothing on this screen is real';
    // The demo's server on its fake backend said so in its configuration too; the lab's says
    // fake: false (the fixture), and shows neither the banner nor the tag.
    vi.mocked(api.config).mockResolvedValue({ ...config, fake: true });
    const move = await moves();
    const title = await builder();
    // The session starts: the same stage, with nothing sliding out or in.
    move('idle', 'act1.tools');
    expect(screen.getByRole('heading', { level: 1 })).toBe(title);
    // Nothing over the stage pushes it down: no top bar, and no banner.
    expect(topBarNow()).not.toBeInTheDocument();
    expect(screen.queryByText('OpenShell Lab')).not.toBeInTheDocument();
    expect(screen.queryByText(banner)).not.toBeInTheDocument();
    expect(screen.getByText('Fake backend · nothing here is real')).toBeInTheDocument();
    const header = title.closest('header')!;
    expect(header).toHaveTextContent('NVIDIA OPENSHELL LAB');
    expect(within(header).getAllByRole('button').map((button) => button.textContent)).toEqual([
      'Technical',
      'Start over',
    ]);
    // The take-home screen has main's frame again, once the stage has slid out from under none.
    move('act2.run', 'act3.export');
    expect(title).toBeInTheDocument();
    expect(topBarNow()).not.toBeInTheDocument();
    expect(await screen.findByText('Getting your files ready…')).toBeInTheDocument();
    expect(topBarNow()).toHaveTextContent('OpenShell Lab');
    expect(screen.getByText(banner)).toBeInTheDocument();
    expect(screen.queryByText('Fake backend · nothing here is real')).not.toBeInTheDocument();
  });

  // Main's top bar, if it is on the page. The stage's own header is a header too.
  function topBarNow(): HTMLElement | null {
    return document.querySelector<HTMLElement>('.top-bar');
  }

  // The session moved from one phase to the next, as the web app says it.
  async function moves() {
    render(<App />);
    connect();
    await builder();
    let id = 0;
    return (from: Phase, phase: Phase) =>
      act(() => stream().send('phase', { phase, from, cards: [], artifacts: {} }, String(++id)));
  }

  test('keeps the stage in place from the page opening to the last piece: only its title and its left panel change', async () => {
    const move = await moves();
    const title = await builder();
    const room = document.querySelector('.stage-room')!;
    const chat = document.querySelector('.stage-chat')!;
    const steps: [Phase, Phase, string][] = [
      // The session starts, by the visitor's first action: nothing slides.
      ['idle', 'act1.tools', 'Build your agent'],
      ['act1.tools', 'act1.building', 'Build your agent'],
      // As when the agent failed to start.
      ['act1.building', 'act1.tools', 'Build your agent'],
      ['act1.tools', 'act1.building', 'Build your agent'],
      ['act1.building', 'act1.unshielded', 'Meet your agent'],
      ['act1.unshielded', 'act2.build', 'Build the room, test as you go'],
      ['act2.build', 'act2.sealing', 'Build the room, test as you go'],
      // As when the sandbox failed to come up.
      ['act2.sealing', 'act2.build', 'Build the room, test as you go'],
      ['act2.build', 'act2.sealing', 'Build the room, test as you go'],
      ['act2.sealing', 'act2.run', 'Build the room, test as you go'],
    ];
    for (const [from, phase, name] of steps) {
      move(from, phase);
      expect(screen.getByRole('heading', { level: 1 }), phase).toBe(title);
      expect(title, phase).toHaveTextContent(name);
      expect(document.querySelector('.stage-room'), phase).toBe(room);
      expect(document.querySelector('.stage-chat'), phase).toBe(chat);
    }
  });

  // The demo's builder showed the picks before the reset and none after it; this client has no
  // builder, and the rest stands.
  test('a reset shows that it is resetting, then the next session at its build, with nothing started', async () => {
    render(<App />);
    act(() => {
      stream().open();
      stream().send(
        'snapshot',
        {
          ...unstarted,
          flow: 'asyougo',
          phase: 'act1.tools',
          selection: { seats: { efficient: 'nemotron_local', capable: null }, tools: ['weather'] },
        },
        '1',
      );
    });
    const before = await builder();
    act(() =>
      stream().send('phase', { phase: 'reset', from: 'act1.tools', cards: [], artifacts: {} }, '2'),
    );
    // The screen says so, and so does the reset's pill at the end of the top bar.
    expect(await within(screen.getByRole('main')).findByText('Starting over…')).toBeInTheDocument();
    expect(resetIn(await topBar())).toHaveTextContent(/^Starting over…$/);
    act(() =>
      stream().send('snapshot', { ...unstarted, id: '9b1f0c3e5a7d4e2f8c6b4a2d0e8f6c4a' }, '3'),
    );
    // The reset, as the kiosk's own after a while with nobody at it, comes back to the build:
    // the next session's, on a stage of its own, with no landing page before it.
    await waitFor(() => expect(before).not.toBeInTheDocument());
    expect(await builder()).toBeInTheDocument();
    expectNoLandingPage();
    expect(api.start).not.toHaveBeenCalled();
  });

  // The top bar, by the NVIDIA mark in it: some screens have a header of their own.
  async function topBar(): Promise<HTMLElement> {
    return (await screen.findByRole('img', { name: 'NVIDIA' })).closest('header')!;
  }

  // The reset at the end of the top bar, by its name.
  function resetIn(bar: HTMLElement): HTMLElement {
    return within(bar).getByRole('button', { name: 'Start over' });
  }

  // The stage's own header, by its title.
  async function stageHeader(): Promise<HTMLElement> {
    return (await screen.findByRole('heading', { level: 1 })).closest('header')!;
  }

  test.each<Phase>(['act3.export'])(
    'in %s, the reset is at the right end of the top bar, ready to press',
    async (phase) => {
      render(<App />);
      act(() => {
        stream().open();
        stream().send('snapshot', { ...runView, phase }, '0');
      });
      const bar = await topBar();
      const reset = resetIn(bar);
      expect(reset).toBeEnabled();
      expect(within(bar).getAllByRole('button').at(-1)).toBe(reset);
    },
  );

  test.each<Phase>([
    // A session nobody has started is on the stage too, at its builder.
    'idle',
    'act1.tools',
    'act1.building',
    'act1.unshielded',
    'act2.build',
    'act2.sealing',
    'act2.run',
  ])("in %s, the reset is at the right end of the stage's header, ready to press", async (phase) => {
    render(<App />);
    act(() => {
      stream().open();
      stream().send('snapshot', { ...runView, phase }, '0');
    });
    const header = await stageHeader();
    const reset = resetIn(header);
    expect(reset).toBeEnabled();
    expect(within(header).getAllByRole('button').at(-1)).toBe(reset);
    // The one reset on the page.
    expect(screen.getAllByRole('button', { name: 'Start over' })).toEqual([reset]);
  });

  test('the reset from the stage: one question, then Starting over… until the next session is up', async () => {
    vi.mocked(api.reset).mockResolvedValue({ phase: 'idle' });
    render(<App />);
    act(() => {
      stream().open();
      stream().send('snapshot', runView, '28');
    });
    const header = await stageHeader();
    await userEvent.click(resetIn(header));
    const question = within(header).getByRole('group', { name: 'Start over? Your room.py stays.' });
    await userEvent.click(within(question).getByRole('button', { name: 'Yes, start over' }));
    expect(api.reset).toHaveBeenCalledTimes(1);
    expect(resetIn(header)).toHaveAttribute('aria-disabled', 'true');
    expect(resetIn(header)).toHaveTextContent('Starting over…');
    act(() =>
      stream().send('phase', { phase: 'reset', from: 'act2.run', cards: [], artifacts: {} }, '29'),
    );
    // The stage goes, its header with it, and the top bar is back with the reset, which has
    // nothing to press while the session resets.
    await waitFor(() => expect(header).not.toBeInTheDocument());
    expect(within(screen.getByRole('main')).getByText('Starting over…')).toBeInTheDocument();
    const bar = await topBar();
    expect(resetIn(bar)).toHaveAttribute('aria-disabled', 'true');
    // A pill of its own, which made no call: it says what the stage's said as it left.
    expect(resetIn(bar)).toHaveTextContent(/^Starting over…$/);
    act(() =>
      stream().send('snapshot', { ...unstarted, id: '9b1f0c3e5a7d4e2f8c6b4a2d0e8f6c4a' }, '30'),
    );
    // The next session's builder, on a stage of its own, whose reset takes a press again.
    const next = (await builder()).closest('header')!;
    expect(next).not.toBe(header);
    expectNoLandingPage();
    expect(resetIn(next)).not.toHaveAttribute('aria-disabled');
    expect(resetIn(next)).toHaveTextContent(/^Start over$/);
  });

  // jsdom applies no stylesheet that is imported: App.css, which hides the reset under the
  // connection overlay, is put on the page as written, for the test that calls this. A path in a
  // variable: Vite turns new URL() of a literal into an asset's address.
  function withAppStylesheet() {
    const sheet = './App.css';
    const style = document.createElement('style');
    style.textContent = readFileSync(new URL(sheet, import.meta.url), 'utf8');
    document.head.append(style);
    onTestFinished(() => style.remove());
  }

  test("the stage's reset goes while the connection overlay is up, as the top bar's does", async () => {
    withAppStylesheet();
    vi.useFakeTimers();
    render(<App />);
    act(() => {
      stream().open();
      stream().send('snapshot', runView, '28');
    });
    // The setup comes in.
    await act(async () => {});
    const header = screen.getByRole('heading', { level: 1 }).closest('header')!;
    const place = header.querySelector('.reset-demo')!;
    const seen = () => getComputedStyle(place).visibility !== 'hidden';
    expect(resetIn(header)).toBeEnabled();
    expect(seen()).toBe(true);
    act(() => stream().fail());
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.getByText('Reconnecting…')).toBeInTheDocument();
    expect(seen()).toBe(false);
    expect(within(header).queryByRole('button', { name: 'Start over' })).not.toBeInTheDocument();
    act(() => stream().open());
    expect(seen()).toBe(true);
    expect(resetIn(header)).toBeEnabled();
  });

  test("the top bar's reset goes while the connection overlay is up, keeping its place, and comes back with the stream", async () => {
    withAppStylesheet();
    vi.useFakeTimers();
    render(<App />);
    act(() => {
      stream().open();
      // The take-home screen, which stands under the top bar.
      stream().send('snapshot', { ...idleView, phase: 'act3.export' }, '0');
    });
    // The setup comes in.
    await act(async () => {});
    const bar = screen.getByRole('img', { name: 'NVIDIA' }).closest('header')!;
    // The reset, which keeps its place in the top bar whether it is seen or not.
    const place = bar.querySelector('.reset-demo')!;
    const seen = () => getComputedStyle(place).visibility !== 'hidden';
    expect(resetIn(bar)).toBeEnabled();
    expect(seen()).toBe(true);
    act(() => stream().fail());
    act(() => vi.advanceTimersByTime(4999));
    expect(seen()).toBe(true);
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByText('Reconnecting…')).toBeInTheDocument();
    expect(seen()).toBe(false);
    expect(within(bar).queryByRole('button', { name: 'Start over' })).not.toBeInTheDocument();
    expect(place).toBeInTheDocument();
    act(() => stream().open());
    expect(screen.queryByText('Reconnecting…')).not.toBeInTheDocument();
    expect(seen()).toBe(true);
    expect(resetIn(bar)).toBeEnabled();
  });

  test('the take-home screen follows the export to the files to keep, and Start over resets', async () => {
    vi.mocked(api.reset).mockResolvedValue({ phase: 'reset' });
    const room = '/project/code/6-agent-safety/room';
    const files = ['room/1-sandbox-policy.yaml', 'room/commands.log'];
    render(<App />);
    act(() => {
      stream().open();
      stream().send('snapshot', { ...idleView, phase: 'act3.export' }, '0');
    });
    expect(await screen.findByText('Getting your files ready…')).toBeInTheDocument();
    act(() => stream().send('export', { status: 'running', mode: 'local', step: 'scan' }, '1'));
    expect(screen.getByText('Reading what your code wrote…')).toBeInTheDocument();
    const recap = {
      models: [{ id: 'nemotron_local', label: 'Nemotron Local', seat: 'efficient', steps: 5 }],
      tools: ['Web Fetch'],
      allowed_hosts: 4,
      read_only_paths: 8,
      approved: 0,
      rejected: 0,
      revoked: 0,
      standing: 0,
      pieces: [],
    };
    act(() =>
      stream().send(
        'export',
        { status: 'done', step: '', url: room, files, recap },
        '2',
      ),
    );
    expect(
      await screen.findByRole('heading', { name: 'Your agent and its sandbox' }),
    ).toBeInTheDocument();
    expect(screen.queryByText(room)).not.toBeInTheDocument();
    const built = screen.getByRole('region', { name: 'What you built' });
    expect(within(built).getAllByRole('listitem')[0]).toHaveTextContent(
      'Model: Nemotron Local',
    );
    const kept = screen.getByRole('region', { name: 'Files to keep' });
    expect(within(kept).getAllByRole('listitem').map((file) => file.textContent)).toEqual(files);
    // The screen's own Start over, which asks nothing first: the top bar's asks (ResetButton).
    await userEvent.click(
      within(screen.getByRole('main')).getByRole('button', { name: 'Start over' }),
    );
    expect(api.reset).toHaveBeenCalledTimes(1);
  });

  // Nothing in the room works until the lab under it is up (lab/server/engine.py, NOT_UP): until
  // then the page shows the lab coming up, whatever the phase, and the stage once it is.
  test('shows the setup screen until the lab is up, then the stage', async () => {
    vi.mocked(api.setup).mockResolvedValue({ status: 'running' });
    const steps = idleView.setup.steps.map((step, i) => ({
      ...step,
      status: i === 0 ? ('failed' as const) : ('waiting' as const),
    }));
    const failedSetup = {
      status: 'failed' as const,
      steps,
      checks: [
        {
          id: 'docker',
          title: 'Docker answers',
          ok: false,
          detail: 'Docker did not answer.',
          fix: 'Start Docker, then press Try again.',
        },
      ],
      error:
        'This machine is not ready for the lab: Docker answers. Each check that failed says how to fix it.',
    };
    render(<App />);
    act(() => {
      stream().open();
      stream().send('snapshot', { ...idleView, setup: failedSetup }, '0');
    });
    expect(await screen.findByRole('heading', { name: 'The lab is not set up' })).toBeInTheDocument();
    // The stage's title at the agent with no OpenShell, where the lab's session opens.
    expect(screen.queryByRole('heading', { name: 'Meet your agent' })).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(failedSetup.error);
    expect(screen.getByText('Start Docker, then press Try again.')).toBeInTheDocument();
    // Its one action is its own: no reset stands over it, nor anything of the room.
    expect(screen.queryByRole('button', { name: /Reset/ })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(api.setup).toHaveBeenCalledTimes(1);
    // The whole setup comes in each setup event: here it runs, then the lab is up.
    act(() => stream().send('setup', { ...failedSetup, status: 'running', error: null }, '1'));
    expect(await screen.findByRole('heading', { name: 'Setting up the lab' })).toBeInTheDocument();
    act(() => stream().send('setup', idleView.setup, '2'));
    expect(await screen.findByRole('heading', { name: 'Meet your agent' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Setting up the lab' })).not.toBeInTheDocument();
  });

  test('a lab found down says why once: on the setup screen, and not again as a toast', async () => {
    // The lab finds its gateway gone: it says so on the setup and in a notice, in the same
    // words (lab/server/engine.py, _apply).
    const why = "The lab's OpenShell gateway is not running. Set the lab up again to bring it back.";
    render(<App />);
    act(() => {
      stream().open();
      stream().send('snapshot', idleView, '0');
    });
    expect(await screen.findByRole('heading', { name: 'Meet your agent' })).toBeInTheDocument();
    act(() => {
      stream().send('setup', { ...idleView.setup, status: 'failed', error: why }, '1');
      stream().send('notice', { text: why, level: 'warn' }, '2');
      stream().send('notice', { text: 'Something else the lab says.', level: 'warn' }, '3');
    });
    expect(await screen.findByRole('heading', { name: 'The lab is not set up' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(why);
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Something else the lab says.' })).toBeInTheDocument(),
    );
    expect(screen.queryByRole('button', { name: why })).not.toBeInTheDocument();
    expect(screen.getAllByText(why)).toHaveLength(1);
  });

  test('has no banner on the real backend', async () => {
    vi.mocked(api.config).mockResolvedValue({ ...config, fake: false });
    render(<App />);
    // The real backend's session says so too.
    act(() => {
      stream().open();
      stream().send('snapshot', { ...unstarted, fake: false }, '0');
    });
    expect(await builder()).toBeInTheDocument();
    expect(
      screen.queryByText('FAKE BACKEND · nothing on this screen is real'),
    ).not.toBeInTheDocument();
    // Nor the stage's own small tag for it.
    expect(document.body).not.toHaveTextContent(/fake backend/i);
    // The take-home screen, under the top bar, has none either.
    act(() => stream().send('snapshot', { ...unstarted, fake: false, phase: 'act3.export' }, '1'));
    expect(await screen.findByText('Getting your files ready…')).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(/fake backend/i);
  });

  test('a call that fails on any screen shows its notice, in plain words', async () => {
    // The lab's own refusal while the room is being emptied (lab/server/engine.py, Busy).
    const refusal = 'The room is being emptied: wait for it to finish.';
    vi.mocked(api.reset).mockRejectedValue(new ApiError(409, refusal, '/reset'));
    render(<App />);
    connect();
    const header = (await builder()).closest('header')!;
    await userEvent.click(resetIn(header));
    await userEvent.click(within(header).getByRole('button', { name: 'Yes, start over' }));
    // What was asked is under way already: the notice says so, and nothing of the lab's own
    // sentence.
    expect(
      await screen.findByRole('button', { name: 'One moment: the lab is already starting over.' }),
    ).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(refusal);
  });

  test("a notice stands in the stage's own band on the stage, from the builder the page opens on, and at the page's bottom right on the take-home screen", async () => {
    const toasts = () => [...document.querySelectorAll<HTMLElement>('.notice-toasts')];
    // The lab's own notice, written for the learner, which every screen shows as it is
    // (lab/server/engine.py, the end of emptying the room).
    const plain = 'Emptying the room did not finish: Error: sandbox not found';
    const said = () => screen.getByRole('button', { name: plain });
    const move = await moves();
    act(() => stream().send('notice', { text: plain, level: 'error' }, '90'));
    // On the stage, with the session still to start: the stage's, laid out among its panels,
    // and no other on the page.
    expect(toasts()).toHaveLength(1);
    expect(toasts()[0].parentElement).toHaveClass('stage-layout');
    expect(toasts()[0]).toContainElement(said());
    move('idle', 'act1.tools');
    await builder();
    // And as the session starts: the same.
    expect(toasts()).toHaveLength(1);
    expect(toasts()[0].parentElement).toHaveClass('stage-layout');
    expect(toasts()[0]).toContainElement(said());
    expect(toasts()[0]).toHaveAttribute('aria-live', 'polite');
    expect(document.querySelector('.stage-chat')).not.toContainElement(said());
    move('act1.tools', 'act3.export');
    await screen.findByText('Getting your files ready…');
    await waitFor(() => expect(toasts()[0].parentElement).toHaveClass('app'));
    expect(toasts()).toHaveLength(1);
    // Still an error, until it is dismissed, as on any screen: it then fades out.
    await userEvent.click(said());
    await waitFor(() => expect(screen.queryByRole('button', { name: plain })).toBeNull());
  });

  // The demo's tab kept Switchyard too, which its builder brought into the room; this client has
  // no builder, so nothing brings it in, and the rest stands.
  test("a session put back to idle with its id starts its next pass afresh: technical mode off, and nothing kept", async () => {
    const id = unstarted.id;
    const move = await moves();
    move('idle', 'act1.tools');
    const title = await builder();
    const technical = () => screen.getByRole('button', { name: 'Technical' });
    await userEvent.click(technical());
    expect(technical()).toHaveAttribute('aria-pressed', 'true');
    // What the tab keeps of the pass: technical mode, and that its agent has arrived.
    expect(sessionStorage.getItem(`m6lab.technical.${id}`)).toBe('1');
    expect(sessionStorage.getItem(`m6lab.arrived.${id}`)).toBe('1');
    // The session goes back to idle and keeps its id, as no reset leaves it: the stage stays,
    // and not at the dock, and nothing of the last pass is kept.
    move('act1.tools', 'idle');
    await act(async () => {});
    expect(screen.getByRole('heading', { level: 1 })).toBe(title);
    expect(technical()).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByRole('region', { name: 'Technical mode' })).not.toBeInTheDocument();
    expect(sessionStorage.getItem(`m6lab.technical.${id}`)).toBeNull();
    expect(sessionStorage.getItem(`m6lab.switchyard.${id}`)).toBeNull();
    expect(sessionStorage.getItem(`m6lab.arrived.${id}`)).toBeNull();
    // The next visitor's first step finds the stage, not the dock.
    move('idle', 'act1.tools');
    expect(technical()).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByRole('region', { name: 'Technical mode' })).not.toBeInTheDocument();
  });

  test('a session still to start keeps what the tab is told of it: technical mode switched on at its builder is there as it starts', async () => {
    const id = unstarted.id;
    const move = await moves();
    const technical = () => screen.getByRole('button', { name: 'Technical' });
    await userEvent.click(technical());
    expect(sessionStorage.getItem(`m6lab.technical.${id}`)).toBe('1');
    // It starts, from another tab: the id is the one it had, and so is what was kept.
    move('idle', 'act1.tools');
    expect(technical()).toHaveAttribute('aria-pressed', 'true');
    expect(sessionStorage.getItem(`m6lab.technical.${id}`)).toBe('1');
  });

  test("what the tab kept of a session that has ended goes with it: only the session on show's stays", async () => {
    const kept = () => Object.keys(sessionStorage).sort();
    const technical = () => screen.getByRole('button', { name: 'Technical' });
    const first = unstarted.id;
    render(<App />);
    act(() => {
      stream().open();
      stream().send('snapshot', { ...unstarted, flow: 'asyougo', phase: 'act1.tools' }, '1');
    });
    const before = await builder();
    await userEvent.click(technical());
    expect(kept()).toEqual([`m6lab.arrived.${first}`, `m6lab.technical.${first}`]);
    // A reset: the last session's phase, then the next session, still to start, at its builder.
    // Nothing of the last one is kept: only that the next has come onto its stage.
    act(() => stream().send('phase', { phase: 'reset', from: 'act1.tools' }, '2'));
    act(() => stream().send('snapshot', { ...unstarted, id: 'the-next-visitor' }, '3'));
    await waitFor(() => expect(before).not.toBeInTheDocument());
    await builder();
    expect(technical()).toHaveAttribute('aria-pressed', 'false');
    expect(kept()).toEqual(['m6lab.arrived.the-next-visitor']);
    // The next visitor's pass keeps its own.
    act(() =>
      stream().send(
        'snapshot',
        { ...unstarted, id: 'the-next-visitor', flow: 'asyougo', phase: 'act1.tools' },
        '4',
      ),
    );
    await builder();
    await userEvent.click(technical());
    expect(kept()).toEqual([
      'm6lab.arrived.the-next-visitor',
      'm6lab.technical.the-next-visitor',
    ]);
    // A tab whose stream was down over a reset finds another session under way: the one it
    // showed has ended, and what was kept of it goes.
    act(() =>
      stream().send(
        'snapshot',
        { ...unstarted, id: 'the-one-after', flow: 'asyougo', phase: 'act1.unshielded' },
        '5',
      ),
    );
    await waitFor(() => expect(kept()).toEqual(['m6lab.arrived.the-one-after']));
  });

  test("a call's refusal that comes after a reset is not shown to the next attendee", async () => {
    // The stage's reset waits on the web app; meanwhile the kiosk is reset from elsewhere, and
    // the next attendee's session comes in, which clears the last one's notices. Then the web app
    // refuses the reset, whose session is gone: the next attendee's builder says nothing of
    // it.
    let refuse: (error: Error) => void = () => {};
    vi.mocked(api.reset).mockReturnValue(new Promise((_, reject) => (refuse = reject)));
    render(<App />);
    act(() => {
      stream().open();
      stream().send('snapshot', runView, '28');
    });
    const header = await stageHeader();
    await userEvent.click(resetIn(header));
    await userEvent.click(within(header).getByRole('button', { name: 'Yes, start over' }));
    expect(api.reset).toHaveBeenCalledTimes(1);
    act(() => stream().send('snapshot', { ...unstarted, id: 'the-next-attendee' }, '29'));
    await act(async () => refuse(new ApiError(409, 'The kiosk was reset while this waited')));
    await waitFor(() => expect(header).not.toBeInTheDocument());
    expect(await builder()).toBeInTheDocument();
    expect(document.querySelector('.notice-toast')).toBeNull();
    expect(
      screen.queryByRole('button', { name: 'The kiosk was reset while this waited' }),
    ).not.toBeInTheDocument();
  });

  test('a setup that does not load becomes an error notice and a Retry', async () => {
    vi.mocked(api.config).mockRejectedValue(new ApiError(502, 'Bad Gateway'));
    // useFetchOnce logs the failure as well.
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(<App />);
    connect();
    expect(await screen.findByRole('button', { name: 'Retry' })).toBeInTheDocument();
    // The notice comes from an effect of the render that shows Retry: it may be a moment later.
    // It says what to press, and nothing of how the web app answered.
    expect(
      await screen.findByRole('button', {
        name: "This page could not load the lab's setup. Press Retry.",
      }),
    ).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent('Bad Gateway');
    // No screen: neither the builder nor anything to press on it.
    expect(screen.queryByRole('heading', { name: 'Build your agent' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Add / })).not.toBeInTheDocument();
    logged.mockRestore();
  });

  // As Reload does (ConnectionLost): a tab that a stand-in handed over goes back to the stand-in,
  // which takes over once the server it handed the tab to is gone (lab/server/handover.py); any
  // other tab reloads the page where it is.
  test('Retry goes back to the stand-in that handed this tab over, and otherwise reloads the page', async () => {
    vi.mocked(api.config).mockRejectedValue(new ApiError(502, 'Bad Gateway'));
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
    onTestFinished(() => {
      window.name = '';
      logged.mockRestore();
    });
    render(<App />);
    connect();
    const retry = await screen.findByRole('button', { name: 'Retry' });
    expect(retry).toHaveAttribute('type', 'button');
    const page = { href: location.href, search: '', reload: vi.fn(), replace: vi.fn() };
    vi.stubGlobal('location', page);
    act(() => retry.click());
    expect(page.reload).toHaveBeenCalledTimes(1);
    const standIn = new URL('/user/me/proxy/8792/', page.href).href;
    window.name = `m6lab:${standIn}`;
    act(() => retry.click());
    expect(page.replace).toHaveBeenCalledExactlyOnceWith(standIn);
    expect(page.reload).toHaveBeenCalledTimes(1);
  });

  test("a device that may not drive the kiosk sees the server's sentence, over the whole page, and nothing else", async () => {
    // A phone on the office network that opened the kiosk's address: every /api route, the stream
    // among them, answers 403 with the server's sentence (shellblocks/server/clients.py).
    const refusal = new ApiError(403, 'This kiosk is driven from its own screen.');
    vi.mocked(api.config).mockRejectedValue(refusal);
    vi.mocked(api.content).mockRejectedValue(refusal);
    // useFetchOnce logs the failure as well.
    const logged = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.useFakeTimers();
    const { container } = render(<App />);
    // The browser gives up on a stream answered with 403 at once.
    act(() => stream().giveUp());
    await act(async () => {});
    const page = screen.getByRole('main');
    expect(page).toHaveClass('app-refused');
    expect(within(page).getByRole('heading', { level: 1 })).toHaveTextContent(
      /^This kiosk is driven from its own screen\.$/,
    );
    expect(container).toHaveTextContent(/^This kiosk is driven from its own screen\.$/);
    // However long it stays: no error notice, no Retry, no reset, and no connection overlay.
    act(() => vi.advanceTimersByTime(60_000));
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    expect(container.querySelector('.reset-demo')).not.toBeInTheDocument();
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(container).toHaveTextContent(/^This kiosk is driven from its own screen\.$/);
    logged.mockRestore();
  });

  test('connection lost shows after five seconds: the stream down for 5 s says so, and what to do when the browser gave up', async () => {
    vi.useFakeTimers();
    render(<App />);
    // The setup comes in.
    await act(async () => {});
    act(() => vi.advanceTimersByTime(4999));
    expect(screen.queryByText('Reconnecting…')).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByText('Reconnecting…')).toBeInTheDocument();
    act(() => stream().open());
    expect(screen.queryByText('Reconnecting…')).not.toBeInTheDocument();
    act(() => stream().giveUp());
    act(() => vi.advanceTimersByTime(4999));
    expect(screen.queryByText('The connection was lost.')).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByText('The connection was lost.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument();
  });
});
