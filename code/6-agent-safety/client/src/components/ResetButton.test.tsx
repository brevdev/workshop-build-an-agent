/// <reference types="node" />
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { readdirSync, readFileSync } from 'node:fs';
import { beforeEach, describe, expect, onTestFinished, test, vi } from 'vitest';
import { api, ApiError } from '../api/client';
import type { Phase, SessionView } from '../api/types';
import { PushNoticeContext } from '../hooks/useApiAction';
import { setCalmMotion } from '../hooks/useCalmMotion';
import { idleView, runView } from '../test/fixtures';
import { declared, stylesheetRules } from '../test/stylesheets';
import { ResetButton } from './ResetButton';

vi.mock('../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../api/client')>();
  return { ...actual, api: { reset: vi.fn() } };
});

const pushNotice = vi.fn();

beforeEach(() => {
  vi.resetAllMocks();
});

// The next attendee's session, which a reset begins: a new id, at idle.
const nextSession: SessionView = { ...idleView, id: '9b1f0c3e5a7d4e2f8c6b4a2d0e8f6c4a' };

// The screen beside the pill: a control of its own, to press elsewhere. (The demo's screens
// also did their one action on an Enter anywhere on the page, its useEnterKey; no screen of this
// client does, so these tests no longer watch for it.)
function Screen() {
  return <button type="button">Show your keys</button>;
}

function renderPill(view: SessionView = runView) {
  const page = (shown: SessionView) => (
    <PushNoticeContext value={pushNotice}>
      <ResetButton view={shown} />
      <Screen />
    </PushNoticeContext>
  );
  const { rerender } = render(page(view));
  return { rerender: (next: SessionView) => rerender(page(next)) };
}

const pill = () => screen.getByRole('button', { name: 'Start over' });
const asked = () => screen.queryByRole('group', { name: 'Start over? Your room.py stays.' });
// A pill that waits says so, and is still there for the keyboard: it is not disabled.
const waits = (element: HTMLElement) =>
  element.getAttribute('aria-disabled') === 'true' && !(element as HTMLButtonElement).disabled;

// The stylesheet the pill ships with, as written: vitest hands a test an empty string for an
// imported one. A path in a variable: Vite turns new URL() of a literal into an asset's address.
const STYLESHEET = './ResetButton.css';
const SRC = '../';

// The declarations of the stylesheet's rule for `selector`.
function rule(selector: string): string {
  const css = readFileSync(new URL(STYLESHEET, import.meta.url), 'utf8');
  const at = css.indexOf(`\n${selector} {`);
  if (at === -1) throw new Error(`ResetButton.css has no rule for ${selector}`);
  return css.slice(at, css.indexOf('}', at));
}

describe('ResetButton', () => {
  test.each<Phase>([
    'idle',
    'act1.tools',
    'act1.building',
    'act1.unshielded',
    'act2.build',
    'act2.sealing',
    'act2.run',
    'act3.export',
  ])('is a pill, "Start over", to press in %s', (phase) => {
    renderPill({ ...runView, phase });
    expect(pill()).not.toSatisfy(waits);
    expect(pill()).toHaveTextContent(/^Start over$/);
    expect(pill()).toHaveAttribute('aria-label', 'Start over');
    expect(asked()).not.toBeInTheDocument();
  });

  test('has nothing to press while the session resets, and says that it is resetting', () => {
    renderPill({ ...runView, phase: 'reset' });
    expect(pill()).toSatisfy(waits);
    // Whoever asked for the reset: a pill that made no call says so too, as the top bar's does
    // once the stage, whose own pill made it, has left.
    expect(pill()).toHaveTextContent(/^Starting over…$/);
    expect(api.reset).not.toHaveBeenCalled();
  });

  test('while it resets the pill stays in reach of the keyboard and says why, and a press of it asks nothing', async () => {
    const { rerender } = renderPill({ ...runView, phase: 'reset' });
    // It waits, and will take a press again with the next session: it keeps its place in the
    // order Tab goes round in, where a disabled button would leave it.
    expect(pill()).not.toBeDisabled();
    expect(pill()).toHaveAttribute('aria-disabled', 'true');
    expect(pill()).toHaveAttribute('title', 'The lab is starting over');
    await userEvent.tab();
    expect(pill()).toHaveFocus();
    await userEvent.click(pill());
    await userEvent.keyboard('{Enter}');
    expect(asked()).not.toBeInTheDocument();
    expect(api.reset).not.toHaveBeenCalled();
    // The next session: it takes a press again, and says nothing of a reset.
    rerender(nextSession);
    expect(pill()).not.toHaveAttribute('aria-disabled');
    expect(pill()).not.toHaveAttribute('title');
    // The stylesheet knows a pill that waits by what it says, since it is never disabled.
    const css = readFileSync(new URL(STYLESHEET, import.meta.url), 'utf8');
    expect(css).not.toMatch(/:disabled|:enabled/);
    expect(rule(".reset-demo-pill[aria-disabled='true']")).toMatch(/\bcursor: wait;/);
  });

  test('a reset begun elsewhere says Starting over… on the pill until the next session is on screen', () => {
    const { rerender } = renderPill(runView);
    expect(pill()).toHaveTextContent(/^Start over$/);
    rerender({ ...runView, phase: 'reset' });
    expect(pill()).toSatisfy(waits);
    expect(pill()).toHaveTextContent(/^Starting over…$/);
    rerender(nextSession);
    expect(pill()).not.toSatisfy(waits);
    expect(pill()).toHaveTextContent(/^Start over$/);
  });

  test('the first press asks "Start over? Your room.py stays.", with the focus on No, and resets nothing', async () => {
    renderPill();
    await userEvent.click(pill());
    const question = asked()!;
    expect(question).toBeInTheDocument();
    expect(
      within(question)
        .getAllByRole('button')
        .map((button) => button.textContent),
    ).toEqual(['Yes, start over', 'No']);
    expect(within(question).getByRole('button', { name: 'No' })).toHaveFocus();
    // The pill is out of the row, unseen, until the question goes.
    expect(screen.queryByRole('button', { name: 'Start over' })).not.toBeInTheDocument();
    expect(api.reset).not.toHaveBeenCalled();
  });

  describe('the question opens in place, in the row', () => {
    const RULES = stylesheetRules(STYLESHEET, import.meta.url);
    const css = (selector: string) => RULES.find((each) => each.selector === selector)?.body ?? '';
    const box = () => document.querySelector<HTMLElement>('.reset-demo')!;

    // How wide a browser would lay the box out: as wide as the pill, or as its question. jsdom
    // lays nothing out.
    const PILL = 132;
    const QUESTION = 338;
    // What a browser's own way of moving a box was asked for, each time.
    const moves = vi.fn((...frames: unknown[]) => {
      void frames;
      return { finished: new Promise(() => {}), cancel: () => {} };
    });

    beforeEach(() => {
      vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
        this: Element,
      ) {
        if (!this.classList.contains('reset-demo')) return new DOMRect(0, 0, 0, 0);
        const asking = this.querySelector('.reset-demo-confirm') !== null;
        return new DOMRect(0, 0, asking ? QUESTION : PILL, 44);
      });
      Element.prototype.animate = moves as unknown as Element['animate'];
      onTestFinished(() => {
        vi.restoreAllMocks();
        Reflect.deleteProperty(Element.prototype, 'animate');
        act(() => setCalmMotion(false));
      });
    });

    const SHORT = { duration: 180, easing: 'ease-out' };
    const widened = [[{ width: `${PILL}px` }, { width: `${QUESTION}px` }], SHORT];
    const back = [[{ width: `${QUESTION}px` }, { width: `${PILL}px` }], SHORT];

    test('the question is in its box, in the flow of the row: nothing is laid over a neighbour', async () => {
      renderPill();
      await userEvent.click(pill());
      // In the reset's own box, which is then as wide as the question: the pill gives it its
      // place, and takes no room unseen.
      expect(box()).toContainElement(asked());
      expect(box()).toHaveAttribute('data-asking');
      expect(box().querySelector<HTMLElement>('.reset-demo-pill')!.style.display).toBe('none');
      await userEvent.click(screen.getByRole('button', { name: 'No' }));
      expect(box()).not.toHaveAttribute('data-asking');
      expect(box().querySelector<HTMLElement>('.reset-demo-pill')!.style.display).toBe('');
      // No box of the reset's is taken out of the flow, or laid over anything.
      for (const { selector, body } of RULES.filter((each) => each.selector.includes('reset-demo'))) {
        for (const property of ['position', 'top', 'right', 'translate', 'z-index', 'inset']) {
          if (selector === '.reset-demo' && property === 'position') continue;
          expect(declared(body, property), `${selector} ${property}`).toBeUndefined();
        }
      }
      expect(declared(css('.reset-demo'), 'position')).toBe('relative');
      // It keeps its width in a row, and grows from its right end, where the row ends.
      expect(declared(css('.reset-demo'), 'flex-shrink')).toBe('0');
      expect(declared(css('.reset-demo'), 'justify-content')).toBe('flex-end');
    });

    test("the question is as tall as the pill: the row's height is the same with either in it", () => {
      const pillBox = css('.reset-demo-pill');
      const question = css('.reset-demo-confirm');
      expect(declared(pillBox, 'min-height')).toBe('calc(48rem / 18)');
      expect(declared(question, 'min-height')).toBe('calc(48rem / 18)');
      expect(declared(question, 'box-sizing')).toBe('border-box');
      // Its buttons, 44rem/18, and its hairline twice, with no room over and under them.
      expect(declared(question, 'padding')).toBe('0 var(--space-1) 0 var(--space-5)');
    });

    test("the box widens to the question's width with one short move, and back as No takes it away", async () => {
      renderPill();
      expect(moves).not.toHaveBeenCalled();
      await userEvent.click(pill());
      expect(moves).toHaveBeenCalledTimes(1);
      expect(moves.mock.contexts[0]).toBe(box());
      expect(moves.mock.calls[0]).toEqual(widened);
      // While it moves, what does not fit yet is cut at the box's edge.
      expect(box()).toHaveAttribute('data-moving');
      expect(declared(css('.reset-demo[data-moving]'), 'overflow')).toBe('hidden');
      await userEvent.click(screen.getByRole('button', { name: 'No' }));
      expect(moves).toHaveBeenCalledTimes(2);
      expect(moves.mock.calls[1]).toEqual(back);
    });

    test.each<[string, () => Promise<void>]>([
      ['Escape', async () => void (await userEvent.keyboard('{Escape}'))],
      [
        'a press elsewhere',
        async () => void (await userEvent.click(screen.getByRole('button', { name: 'Show your keys' }))),
      ],
    ])('%s moves it back', async (_, away) => {
      renderPill();
      await userEvent.click(pill());
      await away();
      expect(asked()).not.toBeInTheDocument();
      expect(moves.mock.calls).toEqual([widened, back]);
    });

    test('6 s without an answer moves it back', () => {
      vi.useFakeTimers();
      onTestFinished(() => {
        vi.useRealTimers();
      });
      renderPill();
      fireEvent.click(pill(), { detail: 1 });
      act(() => vi.advanceTimersByTime(6000));
      expect(asked()).not.toBeInTheDocument();
      expect(moves.mock.calls).toEqual([widened, back]);
    });

    test('Yes, start over moves it back too, to the pill that says Starting over…', async () => {
      vi.mocked(api.reset).mockReturnValue(new Promise(() => {}));
      renderPill();
      await userEvent.click(pill());
      await userEvent.click(screen.getByRole('button', { name: 'Yes, start over' }));
      expect(pill()).toHaveTextContent(/^Starting over…$/);
      expect(moves.mock.calls).toEqual([widened, back]);
    });

    test('a move still under way as the next begins is ended first, and the next starts from where it had got to', async () => {
      // Half way from the pill's width to the question's, for as long as the first move runs.
      const HALF_WAY = 240;
      let running = false;
      const order: string[] = [];
      moves.mockImplementation(() => {
        const n = moves.mock.calls.length;
        order.push(`move ${n}`);
        running = true;
        return {
          playState: 'running',
          finished: new Promise(() => {}),
          cancel: () => {
            running = false;
            order.push(`end ${n}`);
          },
        };
      });
      vi.mocked(Element.prototype.getBoundingClientRect).mockImplementation(function (
        this: Element,
      ) {
        if (!this.classList.contains('reset-demo')) return new DOMRect(0, 0, 0, 0);
        if (running) return new DOMRect(0, 0, HALF_WAY, 44);
        const asking = this.querySelector('.reset-demo-confirm') !== null;
        return new DOMRect(0, 0, asking ? QUESTION : PILL, 44);
      });
      renderPill();
      await userEvent.click(pill());
      await userEvent.click(screen.getByRole('button', { name: 'No' }));
      expect(order).toEqual(['move 1', 'end 1', 'move 2']);
      // From where the box was, to the pill's own width, measured with the first move over.
      expect(moves.mock.calls[1]).toEqual([
        [{ width: `${HALF_WAY}px` }, { width: `${PILL}px` }],
        SHORT,
      ]);
    });

    test('a pill whose own words change, as to Starting over…, does not move: only the question does', () => {
      const { rerender } = renderPill(runView);
      rerender({ ...runView, phase: 'reset' });
      rerender(nextSession);
      expect(moves).not.toHaveBeenCalled();
    });

    test('with calm motion nothing moves or fades: the box is simply as wide as what it holds', async () => {
      act(() => setCalmMotion(true));
      renderPill();
      expect(box()).toHaveAttribute('data-calm');
      await userEvent.click(pill());
      expect(asked()).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'No' }));
      expect(moves).not.toHaveBeenCalled();
      expect(box()).not.toHaveAttribute('data-moving');
      // The question's own fade is off with it.
      expect(declared(css('.reset-demo-confirm'), 'animation')).toMatch(/^reset-demo-ask /);
      expect(declared(css('.reset-demo[data-calm] .reset-demo-confirm'), 'animation')).toBe('none');
    });

    test('where the browser has no way to move a box, the question is simply there', async () => {
      Reflect.deleteProperty(Element.prototype, 'animate');
      renderPill();
      await userEvent.click(pill());
      expect(asked()).toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: 'No' }));
      expect(asked()).not.toBeInTheDocument();
      expect(pill()).not.toSatisfy(waits);
    });
  });

  // How the pill is pressed: with a pointer, or from the keyboard, with Enter on it. Pressed from
  // the keyboard, it has the focus back once the question goes; with a pointer, the page has it.
  const PRESSES: [string, () => Promise<void>, () => HTMLElement][] = [
    [
      'with a pointer',
      async () => {
        await userEvent.click(pill());
      },
      () => document.body,
    ],
    [
      'from the keyboard',
      async () => {
        act(() => pill().focus());
        await userEvent.keyboard('{Enter}');
      },
      () => pill(),
    ],
  ];

  describe.each(PRESSES)('pressed %s', (_, press, focused) => {
    test.each<[string, () => Promise<void>]>([
      [
        'No',
        async () => {
          await userEvent.click(screen.getByRole('button', { name: 'No' }));
        },
      ],
      [
        'Escape',
        async () => {
          await userEvent.keyboard('{Escape}');
        },
      ],
      // On No, Enter presses No: a stray Enter resets nothing.
      [
        'Enter',
        async () => {
          await userEvent.keyboard('{Enter}');
        },
      ],
    ])('%s takes the question away and resets nothing', async (_, answer) => {
      renderPill(runView);
      await press();
      expect(screen.getByRole('button', { name: 'No' })).toHaveFocus();
      await answer();
      expect(asked()).not.toBeInTheDocument();
      expect(pill()).not.toSatisfy(waits);
      expect(focused()).toHaveFocus();
      expect(api.reset).not.toHaveBeenCalled();
    });
  });

  test('a press elsewhere takes the question away, resets nothing, and does what it pressed', async () => {
    renderPill();
    await userEvent.click(pill());
    const elsewhere = screen.getByRole('button', { name: 'Show your keys' });
    await userEvent.click(elsewhere);
    expect(asked()).not.toBeInTheDocument();
    expect(pill()).not.toSatisfy(waits);
    expect(elsewhere).toHaveFocus();
    expect(api.reset).not.toHaveBeenCalled();
  });

  // The click a pointer makes has a detail of 1; the one Enter or Space makes on a button, 0.
  test.each<[string, number, () => HTMLElement]>([
    ['with a pointer', 1, () => document.body],
    ['from the keyboard', 0, () => pill()],
  ])('6 s without an answer takes the question away, as No would, pressed %s', (_, detail, focused) => {
    vi.useFakeTimers();
    onTestFinished(() => {
      vi.useRealTimers();
    });
    renderPill();
    fireEvent.click(pill(), { detail });
    act(() => vi.advanceTimersByTime(5999));
    expect(asked()).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(asked()).not.toBeInTheDocument();
    expect(focused()).toHaveFocus();
    expect(api.reset).not.toHaveBeenCalled();
  });

  test('a question still up when the next session comes goes with the last one', async () => {
    const { rerender } = renderPill(runView);
    await userEvent.click(pill());
    rerender(nextSession);
    expect(asked()).not.toBeInTheDocument();
    expect(pill()).not.toSatisfy(waits);
    expect(document.body).toHaveFocus();
    expect(api.reset).not.toHaveBeenCalled();
  });

  test('the pill does not take the focus into the next session', async () => {
    const { rerender } = renderPill(runView);
    // A presenter reached it from the keyboard and answered No; then Build another, the presenter
    // menu or the idle reset began the next session.
    act(() => pill().focus());
    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard('{Enter}');
    expect(pill()).toHaveFocus();
    rerender(nextSession);
    expect(document.body).toHaveFocus();
    // An Enter there asks nothing.
    await userEvent.keyboard('{Enter}');
    expect(asked()).not.toBeInTheDocument();
  });

  test("an Escape is for the layer on top: under a modal, such as the presenter menu, the question stays", async () => {
    render(
      <PushNoticeContext value={pushNotice}>
        <ResetButton view={runView} />
        <div role="dialog" aria-modal="true" aria-label="Presenter menu" />
      </PushNoticeContext>,
    );
    await userEvent.click(pill());
    await userEvent.keyboard('{Escape}');
    expect(asked()).toBeInTheDocument();
  });

  test('Yes, start over makes the reset call once, and the pill says Starting over… until the next session is on screen', async () => {
    let answer: (reply: { phase: Phase }) => void = () => {};
    vi.mocked(api.reset).mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const { rerender } = renderPill(runView);
    await userEvent.click(pill());
    await userEvent.click(screen.getByRole('button', { name: 'Yes, start over' }));
    expect(api.reset).toHaveBeenCalledExactlyOnceWith();
    expect(asked()).not.toBeInTheDocument();
    expect(pill()).toSatisfy(waits);
    expect(pill()).toHaveTextContent(/^Starting over…$/);
    await userEvent.click(pill());
    // The web app answers once the reset is over; the stream may bring the next session after it.
    await act(async () => answer({ phase: 'idle' }));
    expect(pill()).toSatisfy(waits);
    expect(pill()).toHaveTextContent(/^Starting over…$/);
    rerender({ ...runView, phase: 'reset' });
    expect(pill()).toSatisfy(waits);
    rerender(nextSession);
    expect(pill()).not.toSatisfy(waits);
    expect(pill()).toHaveTextContent(/^Start over$/);
    expect(api.reset).toHaveBeenCalledTimes(1);
  });

  test('when the stream brings the next session before the answer, the pill waits for the answer', async () => {
    let answer: (reply: { phase: Phase }) => void = () => {};
    vi.mocked(api.reset).mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const { rerender } = renderPill(runView);
    await userEvent.click(pill());
    await userEvent.click(screen.getByRole('button', { name: 'Yes, start over' }));
    rerender(nextSession);
    expect(pill()).toSatisfy(waits);
    expect(pill()).toHaveTextContent(/^Starting over…$/);
    await act(async () => answer({ phase: 'idle' }));
    expect(pill()).not.toSatisfy(waits);
    expect(pill()).toHaveTextContent(/^Start over$/);
  });

  test('on the idle screen it resets as well, and comes back with the next session', async () => {
    vi.mocked(api.reset).mockResolvedValue({ phase: 'idle' });
    const { rerender } = renderPill(idleView);
    await userEvent.click(pill());
    await userEvent.click(screen.getByRole('button', { name: 'Yes, start over' }));
    expect(api.reset).toHaveBeenCalledTimes(1);
    expect(pill()).toSatisfy(waits);
    rerender(nextSession);
    expect(pill()).not.toSatisfy(waits);
  });

  test.each<[string, Error, string]>([
    [
      'a reset the lab refuses, as while the room is already being emptied,',
      new ApiError(409, 'The room is being emptied: wait for it to finish.'),
      'The room is being emptied: wait for it to finish.',
    ],
    ['a reset that never reaches the web app', new TypeError('Failed to fetch'), 'Failed to fetch'],
  ])('%s is an error notice, and the pill is back at once', async (_, error, notice) => {
    vi.mocked(api.reset).mockRejectedValue(error);
    renderPill();
    await userEvent.click(pill());
    await userEvent.click(screen.getByRole('button', { name: 'Yes, start over' }));
    expect(pushNotice).toHaveBeenCalledExactlyOnceWith(notice, 'error');
    expect(pill()).not.toSatisfy(waits);
    expect(pill()).toHaveTextContent(/^Start over$/);
  });

  test('every press is 44 px high or more at the 18 px base, the pill as Take it home →', () => {
    expect(rule('.reset-demo-pill')).toMatch(/\bmin-height: calc\(48rem \/ 18\);/);
    expect(rule('.reset-demo-yes,\n.reset-demo-no')).toMatch(/\bmin-height: calc\(44rem \/ 18\);/);
  });

  test('one look on every screen: no stylesheet but its own draws the reset', () => {
    // Every stylesheet of the app, by its path from src/. In a variable, as STYLESHEET is.
    const src = new URL(SRC, import.meta.url);
    const naming = readdirSync(src, { recursive: true, encoding: 'utf8' })
      .filter((name) => name.endsWith('.css'))
      .flatMap((name) =>
        stylesheetRules(name, src.href)
          .filter((each) => each.selector.includes('reset-demo'))
          .map((each) => ({ name: name.replaceAll('\\', '/'), ...each })),
      );
    const by = (name: string) => naming.filter((each) => each.name === name);
    expect([...new Set(naming.map((each) => each.name))].sort()).toEqual([
      'App.css',
      'components/ResetButton.css',
      'styles/touch.css',
    ]);
    // App.css hides it under the connection overlay, and draws nothing of it.
    expect(by('App.css').map((each) => each.body.trim())).toEqual(['visibility: hidden;']);
    // Under a finger its presses are taller, on every screen, the landing page that the app no
    // longer shows among them: the pill and the question's box alike, the two answers the box's
    // hairline shorter.
    const touch = by('styles/touch.css');
    expect(touch.map((each) => [each.selector, declared(each.body, 'min-height')])).toEqual([
      [':root .reset-demo-yes,\n  :root .reset-demo-no', '44px'],
      [
        ':root .reset-demo-pill,\n  :root .reset-demo-confirm,\n  :root .technical-pill',
        'max(46px, calc(48rem / 18))',
      ],
    ]);
    for (const each of touch) {
      expect(each.selector).not.toMatch(/idle-screen/);
      expect(each.body.trim().split(';').filter(Boolean)).toHaveLength(1);
    }
  });
});
