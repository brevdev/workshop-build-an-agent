import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { ApiError, api, forgetApiCalls } from '../api/client';
import type { SessionView } from '../api/types';
import { PiecesPanel } from '../components/pieces/PiecesPanel';
import { RisksPanel } from '../components/risks/RisksPanel';
import { stageStep } from '../components/stage/stageStep';
import { forgetAsked } from '../state/outcomes';
import { FakeEventSource } from '../test/fakeEventSource';
import { config, content } from '../test/fixtures';
import {
  BEGUN,
  BUILD,
  BUILT,
  FIVE,
  NO_TUI,
  RISKS,
  SEALING,
  STARTING,
  type Shown,
  answering,
  asked,
  later,
  nothing,
  pieces,
} from './dockFixtures';
import { forgetTechEvents } from './eventLog';
import { Around, Docked } from './testStage';

// The calls a step of the pass makes are the test's to answer. The build is among them, so that
// a test can see that nothing asks for it: this client has no builder.
vi.mock('../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/client')>();
  return {
    ...actual,
    api: {
      ...actual.api,
      build: vi.fn(),
      beginShell: vi.fn(),
      seal: vi.fn(),
      addPiece: vi.fn(),
      exportRepo: vi.fn(),
    },
  };
});

// The calls that take a step of the pass.
const STEP_CALLS = ['build', 'beginShell', 'seal', 'addPiece', 'exportRepo'] as const;

const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  forgetApiCalls();
  forgetTechEvents();
  forgetAsked();
  vi.resetAllMocks();
  // The dock's TUI asks whether the backend has one: the fake world's has none.
  fetchMock.mockImplementation(async () => new Response(JSON.stringify(NO_TUI), { status: 200 }));
  vi.stubGlobal('fetch', fetchMock);
  FakeEventSource.instances = [];
  vi.stubGlobal('EventSource', FakeEventSource);
  vi.mocked(api.build).mockResolvedValue({ phase: 'act1.building' });
  vi.mocked(api.beginShell).mockResolvedValue({ phase: 'act2.build' });
  vi.mocked(api.seal).mockResolvedValue({ phase: 'act2.sealing' });
  vi.mocked(api.addPiece).mockResolvedValue(asked(RISKS, 'inference', 'in').sandbox.piece!);
  vi.mocked(api.exportRepo).mockResolvedValue({ phase: 'act3.export' });
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// The dock where the stage puts it, with what the stage hands it.
function docked(view: SessionView, shown: Shown = {}) {
  return <Docked view={view} shown={shown} />;
}

// The chips, in their row over the TUI.
function allChips(): HTMLElement[] {
  return within(screen.getByRole('list', { name: 'The steps' })).getAllByRole('button');
}

// Whether a chip takes a press.
const live = (chip: HTMLElement) => chip.getAttribute('aria-disabled') !== 'true';

// The chips, each as its words, how it is drawn, and whether it takes a press.
function chips(): [string, string | null, boolean][] {
  return allChips().map((chip) => [
    chip.textContent ?? '',
    chip.getAttribute('data-state'),
    live(chip),
  ]);
}

// The chip with these words.
function chip(words: string): HTMLElement {
  const found = allChips().filter((each) => each.textContent === words);
  expect(found, words).toHaveLength(1);
  return found[0];
}

// A panel as it stands a second after it came: the risks panel's own Add the sandbox takes no
// press before that, where the dock's chip takes one at once. The clock is the test's own for
// that second alone.
function aSecondOn<T>(draw: () => T): T {
  vi.useFakeTimers();
  try {
    const drawn = draw();
    act(() => vi.advanceTimersByTime(1000));
    return drawn;
  } finally {
    vi.useRealTimers();
  }
}

// A press of the pointer, and the turn in which the web app answers it.
async function press(element: HTMLElement) {
  fireEvent.click(element, { detail: 1 });
  await act(async () => {});
}

// What was asked of the web app to take a step of the pass, call by call.
function stepCalls(): Record<string, unknown[][]> {
  return Object.fromEntries(STEP_CALLS.map((name) => [name, vi.mocked(api[name]).mock.calls]));
}

const NO_CALLS = Object.fromEntries(STEP_CALLS.map((name) => [name, []]));

// A call to the web app that the test answers when it chooses to.
function pending<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('the step chips', () => {
  const BUILD_CHIPS = ['Build the agent'];
  const PIECE_CHIPS = [
    'Add the sandbox',
    'Add the inference policy',
    'Add network policies for tools',
    'Add the API provider for tools',
    'Put yourself at the door',
  ];
  const ALL_IN = ['done', 'done', 'done', 'done', 'done'];
  const ALL_DIM = ['dim', 'dim', 'dim', 'dim', 'dim'];
  const TWO_IN = pieces('sandbox', 'inference');

  // Chips as the row shows them: each one's words, how it is drawn, and whether it takes a
  // press, which only `pressed` does.
  const drawn = (words: string[], how: string[], pressed: string | null = null) =>
    words.map((word, i) => [word, how[i], word === pressed]);

  describe('chips per step', () => {
    // This client has no builder, whose step the build was: its chip stays filled, and takes no
    // press.
    test('before the build: Build the agent, filled, is the one step, and takes no press', () => {
      render(docked(BUILD));
      expect(chips()).toEqual(drawn(BUILD_CHIPS, ['next']));
    });

    test('while the agent starts, Build the agent stays filled and takes no press', () => {
      render(docked(STARTING));
      expect(chips()).toEqual(drawn(BUILD_CHIPS, ['next']));
    });

    test("built: the build leads to the sandbox, the five pieces by their buttons' words, the sandbox filled", () => {
      const { rerender } = render(docked(BUILT));
      expect(chips()).toEqual(
        drawn(PIECE_CHIPS, ['next', 'dim', 'dim', 'dim', 'dim'], 'Add the sandbox'),
      );
      expect(chip('Add the sandbox')).toHaveAttribute('aria-current', 'step');
      // No chip is a way on to What can go wrong: no press opens it.
      expect(allChips().map((each) => each.textContent)).not.toContain('Next: what can go wrong');
      // Whatever the session says of having opened that step.
      rerender(docked(RISKS));
      expect(chips()).toEqual(
        drawn(PIECE_CHIPS, ['next', 'dim', 'dim', 'dim', 'dim'], 'Add the sandbox'),
      );
    });

    test('2 of 5 in: those two checked and grey, the next filled, the rest dim', () => {
      render(docked(TWO_IN));
      expect(chips()).toEqual(
        drawn(
          PIECE_CHIPS,
          ['done', 'done', 'next', 'dim', 'dim'],
          'Add network policies for tools',
        ),
      );
      expect(
        within(chip('Add the sandbox')).getByRole('img', { name: 'Done' }),
      ).toBeInTheDocument();
      expect(within(chip('Add the API provider for tools')).queryByRole('img')).toBeNull();
    });

    test('5 of 5: five checked, and Take it home, drawn plain', () => {
      render(docked(FIVE));
      expect(chips()).toEqual([...drawn(PIECE_CHIPS, ALL_IN), ['Take it home', 'ready', true]]);
    });
  });

  describe("the live chip does what the panel's button does", () => {
    test('before the build, Build the agent asks for nothing: this client has no builder', async () => {
      render(docked(BUILD));
      await press(chip('Build the agent'));
      expect(stepCalls()).toEqual(NO_CALLS);
    });

    test('built, Add the sandbox begins the shell, then asks for the seal: no call opens What can go wrong first', async () => {
      render(docked(BUILT));
      await press(chip('Add the sandbox'));
      expect(stepCalls()).toEqual({
        ...NO_CALLS,
        beginShell: [[]],
        seal: [[content.suggested_order]],
      });
      const [began] = vi.mocked(api.beginShell).mock.invocationCallOrder;
      const [sealed] = vi.mocked(api.seal).mock.invocationCallOrder;
      expect(began).toBeLessThan(sealed);
    });

    test('with the shell begun, Add the sandbox asks for the seal alone', async () => {
      render(docked(BEGUN));
      await press(chip('Add the sandbox'));
      expect(stepCalls()).toEqual({ ...NO_CALLS, seal: [[content.suggested_order]] });
    });

    test('with 2 of 5 in, the next chip adds its piece', async () => {
      render(docked(TWO_IN));
      await press(chip('Add network policies for tools'));
      expect(stepCalls()).toEqual({ ...NO_CALLS, addPiece: [['tools']] });
    });

    test('with 5 of 5 in, Take it home asks for the take-home', async () => {
      render(docked(FIVE));
      await press(chip('Take it home'));
      expect(stepCalls()).toEqual({ ...NO_CALLS, exportRepo: [[]] });
    });
  });

  describe('the dock and the panels agree', () => {
    // The stage's left panel for a session, as StageScreen picks it. Before the agent is built
    // the stage has none here: the demo's builder's panel is not in this client, and its chip
    // takes no press (above).
    function panelFor(view: SessionView) {
      const step = stageStep(view);
      if (step === 'risks') return <RisksPanel view={view} config={config} content={content} />;
      return (
        <PiecesPanel
          view={view}
          config={config}
          content={content}
          selected={null}
          onSelect={nothing}
        />
      );
    }

    // The panel's button for the next step: the risks' Add the sandbox, and in the pieces panel
    // the row whose turn it is, or Take it home.
    function stepButton(view: SessionView): HTMLButtonElement {
      const step = stageStep(view);
      const found =
        step === 'risks'
          ? document.querySelector('.risks-add')
          : (document.querySelector('.pieces-home') ??
            document.querySelector('button.piece-row:not([data-state="done"])'));
      expect(found).toBeInstanceOf(HTMLButtonElement);
      return found as HTMLButtonElement;
    }

    // A session, from the agent built on.
    const VIEWS: [string, SessionView][] = [
      ['the agent built', BUILT],
      ['the agent built, and answering', answering(BUILT)],
      ['the agent built, the session saying What can go wrong is open', RISKS],
      ['the agent built and answering, the session saying so too', answering(RISKS)],
      ['the shell begun, and no sandbox asked for', BEGUN],
      ['the sandbox being made', SEALING],
      ['one piece in', pieces('sandbox')],
      ['two pieces in', TWO_IN],
      ['three pieces in', pieces('sandbox', 'inference', 'tools')],
      ['four pieces in', pieces('sandbox', 'inference', 'tools', 'provider')],
      ['a piece going in', asked(TWO_IN, 'tools', 'applying')],
      ['a piece that failed', asked(TWO_IN, 'tools', 'failed')],
      ['two pieces in, the agent answering', answering(TWO_IN)],
      ['every piece in', FIVE],
      ['every piece in, the agent answering', answering(FIVE)],
    ];

    test.each(VIEWS)('%s', async (_name, view) => {
      // The panel: whether its button takes a press, and what a press of it asks for, once it
      // has been up a second.
      const panel = aSecondOn(() =>
        render(
          <Around view={view}>
            {panelFor(view)}
          </Around>,
        ),
      );
      await act(async () => {});
      const button = stepButton(view);
      const taken = !button.disabled && live(button);
      await press(button);
      const byPanel = structuredClone(stepCalls());
      panel.unmount();
      for (const name of STEP_CALLS) vi.mocked(api[name]).mockClear();

      // The dock: one chip is live exactly when that button takes a press, and the chips, each
      // pressed in turn, ask for the same and no more.
      render(docked(view));
      await act(async () => {});
      expect(allChips().filter(live)).toHaveLength(taken ? 1 : 0);
      for (const each of allChips()) await press(each);
      expect(stepCalls()).toEqual(byPanel);
    });
  });

  test('no chip is live while the agent answers, a piece applies, or the sandbox seals', async () => {
    const pressAll = () => allChips().forEach((each) => fireEvent.click(each, { detail: 1 }));
    const { rerender } = render(docked(answering(BUILT)));
    expect(chips()).toEqual(drawn(PIECE_CHIPS, ALL_DIM));
    pressAll();

    rerender(docked(answering(RISKS)));
    expect(chips()).toEqual(drawn(PIECE_CHIPS, ALL_DIM));
    pressAll();

    rerender(docked(answering(TWO_IN)));
    expect(chips()).toEqual(drawn(PIECE_CHIPS, ['done', 'done', 'dim', 'dim', 'dim']));
    pressAll();

    rerender(docked(asked(TWO_IN, 'tools', 'applying')));
    expect(chips()).toEqual(drawn(PIECE_CHIPS, ['done', 'done', 'dim', 'dim', 'dim']));
    pressAll();

    rerender(docked(SEALING));
    expect(chips()).toEqual(drawn(PIECE_CHIPS, ALL_DIM));
    pressAll();

    // With every piece in: Take it home waits for the answer, and dims while it is made.
    rerender(docked(answering(FIVE)));
    expect(chips()).toEqual([...drawn(PIECE_CHIPS, ALL_IN), ['Take it home', 'dim', false]]);
    pressAll();

    rerender(docked({ ...FIVE, phase: 'act3.export' }));
    expect(chips()).toEqual([...drawn(PIECE_CHIPS, ALL_IN), ['Take it home', 'dim', false]]);
    pressAll();

    await act(async () => {});
    expect(stepCalls()).toEqual(NO_CALLS);
  });

  test("a failed piece's chip retries it", async () => {
    render(docked(asked(TWO_IN, 'tools', 'failed')));
    expect(chips()).toEqual(
      drawn(PIECE_CHIPS, ['done', 'done', 'next', 'dim', 'dim'], 'Add network policies for tools'),
    );
    await press(chip('Add network policies for tools'));
    expect(stepCalls()).toEqual({ ...NO_CALLS, addPiece: [['tools']] });
  });

  test('a sandbox that failed is tried again by its chip, with the seal alone', async () => {
    const back = { ...BEGUN, sandbox: { ...BEGUN.sandbox, status: 'failed' as const } };
    render(docked(asked(back, 'sandbox', 'failed')));
    expect(chips()).toEqual(
      drawn(PIECE_CHIPS, ['next', 'dim', 'dim', 'dim', 'dim'], 'Add the sandbox'),
    );
    await press(chip('Add the sandbox'));
    expect(stepCalls()).toEqual({ ...NO_CALLS, seal: [[content.suggested_order]] });
  });

  describe('a press while the call is out sends nothing more', () => {
    // The step, its session, its chip, its call, how the chip is drawn while the call is out,
    // and whether the chip takes a press again once the call is answered and the session is
    // still as it was: a step that moves the session on stays down until the stream says so.
    type Case = [string, SessionView, string, (typeof STEP_CALLS)[number], string, boolean];
    // The build is not here: its chip takes no press in this client, which has no builder.
    const CASES: Case[] = [
      ['Add the sandbox', RISKS, 'Add the sandbox', 'beginShell', 'dim', false],
      ['a piece', TWO_IN, 'Add network policies for tools', 'addPiece', 'dim', true],
      ['Take it home', FIVE, 'Take it home', 'exportRepo', 'dim', false],
    ];

    test.each(CASES)('%s', async (_name, view, words, call, how, again) => {
      const out = pending<never>();
      vi.mocked(api[call]).mockReturnValue(out.promise);
      render(docked(view));

      await press(chip(words));
      // Out, and the chip takes no other press, and is drawn as it waits.
      expect(chips().find(([word]) => word === words)).toEqual([words, how, false]);
      await press(chip(words));
      await press(chip(words));
      expect(api[call]).toHaveBeenCalledOnce();
      expect(allChips().filter(live)).toEqual([]);

      // Answered, with the stream yet to say what it brought.
      await act(async () => out.resolve(undefined as never));
      expect(allChips().filter(live)).toEqual(again ? [chip(words)] : []);
    });
  });

  test('Add the sandbox takes no other press while its two calls are out, whatever step the first one brought', async () => {
    const seal = pending<{ phase: 'act2.sealing' }>();
    vi.mocked(api.seal).mockReturnValue(seal.promise);
    const { rerender } = render(docked(RISKS));
    await press(chip('Add the sandbox'));
    expect(api.beginShell).toHaveBeenCalledOnce();
    expect(api.seal).toHaveBeenCalledOnce();

    // The shell has begun, and the stream says so: the step is the pieces', whose own Add the
    // sandbox would ask for the seal again.
    rerender(docked(later(BEGUN, {})));
    expect(chips()).toEqual(drawn(PIECE_CHIPS, ALL_DIM));
    await press(chip('Add the sandbox'));
    expect(api.seal).toHaveBeenCalledOnce();

    // The seal is answered, and the sandbox is being made: every chip is dim.
    await act(async () => seal.resolve({ phase: 'act2.sealing' }));
    rerender(docked(SEALING));
    expect(chips()).toEqual(drawn(PIECE_CHIPS, ALL_DIM));
  });

  test("a step taken stays down only while the session is at it: back there, as a presenter's skip brings it, its chip takes a press again", async () => {
    const { rerender } = render(docked(BUILT));
    await press(chip('Add the sandbox'));
    expect(allChips().filter(live)).toEqual([]);
    rerender(docked(later(SEALING, {})));
    expect(stepCalls()).toEqual({
      ...NO_CALLS,
      beginShell: [[]],
      seal: [[content.suggested_order]],
    });

    // Back at the built agent, with the dock up all the while: the sandbox can be asked for
    // anew.
    rerender(docked(later(RISKS, { seq: 41 })));
    expect(chips()).toEqual(
      drawn(PIECE_CHIPS, ['next', 'dim', 'dim', 'dim', 'dim'], 'Add the sandbox'),
    );
    expect(chip('Add the sandbox')).not.toHaveAttribute('title');
    await press(chip('Add the sandbox'));
    expect(api.beginShell).toHaveBeenCalledTimes(2);
    expect(api.seal).toHaveBeenCalledTimes(2);
  });

  test("a shell that does not begin is said in a line under the chips, in the web app's own words, for as long as it stands", async () => {
    const refused = new ApiError(
      409,
      'The agent with no shell is still answering: wait for it to finish, or stop it, and then ' +
        'add the sandbox again',
    );
    // By the risks panel's button the refusal is said in a visitor's words, with none of the web
    // app's: those are technical mode's.
    vi.mocked(api.beginShell).mockRejectedValueOnce(refused);
    const panel = aSecondOn(() =>
      render(
        <Around view={RISKS}>
          <RisksPanel view={RISKS} config={config} content={content} />
        </Around>,
      ),
    );
    await press(screen.getByRole('button', { name: 'Add the sandbox' }));
    expect(screen.getByRole('alert').textContent).toBe('That cannot be done right now.');
    expect(screen.getByRole('alert')).toHaveAttribute('title', 'That cannot be done right now.');
    panel.unmount();
    // The dock's line for it, in the panel's own component, which cuts a long one short and
    // keeps the whole on hover.
    const words = /^The sandbox was not added: The agent with no shell .*…$/;
    const whole = `The sandbox was not added: ${refused.detail}`;

    // The dock says nothing until there is something to say.
    vi.mocked(api.beginShell).mockRejectedValueOnce(refused);
    const first = render(docked(RISKS));
    const parts = () =>
      [...screen.getByRole('region', { name: 'Technical mode' }).children].map(
        (part) => part.className,
      );
    expect(screen.queryByRole('alert')).toBeNull();
    expect(parts()).toEqual(['tech-kick', 'tech-chips', 'tech-tui', 'tech-log']);

    await press(chip('Add the sandbox'));
    // The web app's words, said as they come, under the chips and over the TUI.
    const said = screen.getByRole('alert');
    expect(said.textContent).toMatch(words);
    expect(said.textContent!.length).toBeLessThanOrEqual(96);
    expect(said).toHaveAttribute('title', whole);
    expect(parts()).toEqual(['tech-kick', 'tech-chips', 'tech-why', 'tech-tui', 'tech-log']);
    // The chip is still the step to take.
    expect(chips()[0]).toEqual(['Add the sandbox', 'next', true]);

    // From the next press the failure stands no more.
    await press(chip('Add the sandbox'));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(parts()).toEqual(['tech-kick', 'tech-chips', 'tech-tui', 'tech-log']);
    expect(api.seal).toHaveBeenCalledExactlyOnceWith(content.suggested_order);
    first.unmount();

    // Nor once the session has left the step, as when it went on from another tab.
    vi.mocked(api.beginShell).mockRejectedValueOnce(refused);
    const { rerender } = render(docked(RISKS));
    await press(chip('Add the sandbox'));
    expect(screen.getByRole('alert')).toBeInTheDocument();
    rerender(docked(later(BEGUN, {})));
    expect(screen.queryByRole('alert')).toBeNull();
  });

  test("the sandbox's refusals are the risks panel's: a shell that does not begin says why on its chip, and a seal refused for its phase is quiet", async () => {
    const notice = vi.fn();
    vi.mocked(api.beginShell).mockRejectedValueOnce(new ApiError(409, 'The agent is answering'));
    render(docked(RISKS, { notice }));
    await press(chip('Add the sandbox'));
    expect(api.seal).not.toHaveBeenCalled();
    // Still the step to take, and it says why the last press came to nothing.
    expect(chips()[0]).toEqual(['Add the sandbox', 'next', true]);
    expect(chip('Add the sandbox')).toHaveAttribute(
      'title',
      'The sandbox was not added: The agent is answering',
    );

    // Pressed again, the shell begins, and the seal finds another under way.
    vi.mocked(api.seal).mockRejectedValueOnce(
      new ApiError(409, 'This needs act2.build, and the session is in act2.sealing'),
    );
    await press(chip('Add the sandbox'));
    expect(api.beginShell).toHaveBeenCalledTimes(2);
    expect(api.seal).toHaveBeenCalledExactlyOnceWith(content.suggested_order);
    expect(chip('Add the sandbox')).not.toHaveAttribute(
      'title',
      expect.stringMatching(/not added/),
    );
    expect(notice).not.toHaveBeenCalled();
  });

  test("a piece's refusals are the pieces panel's: one that failed is quiet, and any other is a notice", async () => {
    const notice = vi.fn();
    vi.mocked(api.addPiece).mockRejectedValueOnce(new ApiError(502, 'the gateway refused it'));
    render(docked(pieces('sandbox'), { notice }));
    await press(chip('Add the inference policy'));
    // Its row and the web app's own notice say so.
    expect(notice).not.toHaveBeenCalled();

    vi.mocked(api.addPiece).mockRejectedValueOnce(new ApiError(409, 'A piece is being added'));
    await press(chip('Add the inference policy'));
    expect(notice).toHaveBeenCalledExactlyOnceWith('A piece is being added', 'error');
  });

  test('every chip is a button, and one that takes no press says why', () => {
    const titles = () => allChips().map((each) => each.getAttribute('title'));
    const SANDBOX_FIRST = Array(4).fill('Add the sandbox first');
    const TOOLS_FIRST = Array(2).fill('Add network policies for tools first');
    const IN = 'Already in';

    // Build the agent, which takes no press in this client (it has no builder), has nothing to
    // say before the build: what the demo's said then was its builder's.
    const { rerender } = render(docked(BUILD));
    expect(titles()).toEqual([null]);
    rerender(docked(STARTING));
    expect(titles()).toEqual(['Your agent is starting']);
    rerender(docked(BUILT));
    expect(titles()).toEqual([null, ...SANDBOX_FIRST]);
    rerender(docked(answering(BUILT)));
    expect(titles()).toEqual(['Your agent is answering', ...SANDBOX_FIRST]);

    rerender(docked(RISKS));
    expect(titles()).toEqual([null, ...SANDBOX_FIRST]);
    rerender(docked(answering(RISKS)));
    expect(titles()).toEqual(['Your agent is answering', ...SANDBOX_FIRST]);
    rerender(docked(SEALING));
    expect(titles()).toEqual(['Being added', ...SANDBOX_FIRST]);

    rerender(docked(TWO_IN));
    expect(titles()).toEqual([IN, IN, null, ...TOOLS_FIRST]);
    rerender(docked(answering(TWO_IN)));
    expect(titles()).toEqual([IN, IN, 'Your agent is answering', ...TOOLS_FIRST]);
    rerender(docked(asked(TWO_IN, 'tools', 'applying')));
    expect(titles()).toEqual([IN, IN, 'Being added', ...TOOLS_FIRST]);
    // The seal is done, and the session does not run yet.
    const dwell = { ...asked(pieces('sandbox'), 'sandbox', 'in'), phase: 'act2.sealing' as const };
    rerender(docked(dwell));
    expect(titles()).toEqual([
      IN,
      'Waiting for the sandbox',
      ...Array(3).fill('Add the inference policy first'),
    ]);

    rerender(docked(FIVE));
    expect(titles()).toEqual([IN, IN, IN, IN, IN, null]);
    rerender(docked(answering(FIVE)));
    expect(titles()).toEqual([IN, IN, IN, IN, IN, 'Your agent is answering']);
    rerender(docked({ ...FIVE, phase: 'act3.export' }));
    expect(titles()).toEqual([IN, IN, IN, IN, IN, 'Taking it home']);

    for (const each of allChips()) {
      expect(each.tagName).toBe('BUTTON');
      expect(each).toHaveAttribute('type', 'button');
      // One that takes no press says so, and keeps the keyboard: it is not disabled.
      expect(each).not.toBeDisabled();
      expect(each.closest('li')).not.toBeNull();
    }
  });

  test('the keyboard stays in the row as the steps change under it', async () => {
    const { rerender } = render(docked(RISKS));
    const add = chip('Add the sandbox');
    add.focus();
    await press(add);

    // The sandbox is being made: the same chips, in the same row of buttons.
    rerender(docked(later(SEALING, {})));
    const row = screen.getByRole('list', { name: 'The steps' });
    expect(row).toContainElement(document.activeElement as HTMLElement);
    // On a chip that takes no press: a key held down does not take the next step too.
    expect(live(document.activeElement as HTMLElement)).toBe(false);
  });

  // The demo's version of this pressed Build the agent first, and saw that press not add the
  // sandbox too. This client has no builder, so Build the agent takes no press: what is left is
  // the place, and that a chip takes only a press of its own.
  test("Build the agent's place is Add the sandbox's once the agent is built, and a chip takes only a press of its own", async () => {
    const { rerender } = render(docked(BUILD));
    const build = chip('Build the agent');
    build.focus();
    await press(build);
    expect(stepCalls()).toEqual(NO_CALLS);

    // The agent is built: the pieces' chips, in the same row of buttons, the keyboard still on
    // the first of them, which is now Add the sandbox, and takes a press.
    rerender(docked(later(BUILT, {})));
    const add = chip('Add the sandbox');
    expect(add).toHaveFocus();
    expect(live(add)).toBe(true);
    // The second click of a double click is the first one's: it presses nothing.
    fireEvent.click(add, { detail: 2 });
    // And Enter held down presses nothing more.
    expect(fireEvent.keyDown(add, { key: 'Enter', repeat: true })).toBe(false);
    await act(async () => {});
    expect(stepCalls()).toEqual(NO_CALLS);
    // A press of its own takes the step: a click, and a key pressed anew.
    expect(fireEvent.keyDown(add, { key: 'Enter' })).toBe(true);
    await press(add);
    expect(stepCalls()).toEqual({
      ...NO_CALLS,
      beginShell: [[]],
      seal: [[content.suggested_order]],
    });
  });
});
