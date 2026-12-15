import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { Notice } from '../../api/stream';
import type { SessionView } from '../../api/types';
import { tellVisitors } from '../../hooks/useApiAction';
import { setCalmMotion } from '../../hooks/useCalmMotion';
import { NoticesContext } from '../../hooks/useNotices';
import { declared, stylesheetRules } from '../../test/stylesheets';
import { idleView } from '../../test/fixtures';
import type { HintTone } from '../../content/stageCopy';
import { type LeftPanel, StageLayout } from './StageLayout';
import { useStageInsets } from './stageInsets';

const VIEW: SessionView = { ...idleView, flow: 'asyougo', phase: 'act1.tools' };

// What the room reads of the stage it stands on.
function Room() {
  const { left, right, top, bottom } = useStageInsets();
  return (
    <div role="group" aria-label="The room">
      {`${left} ${right} ${top} ${bottom}`}
    </div>
  );
}

type Shown = {
  view?: SessionView;
  panel?: LeftPanel;
  left?: ReactNode;
  title?: string;
  sub?: string;
  hint?: string;
  hintTone?: HintTone;
  technical?: boolean;
  wideChat?: boolean;
  onTechnical?: (on: boolean) => void;
};

function layout({
  view = VIEW,
  panel = 'pieces',
  left = <p>The pieces</p>,
  title = 'Build the room, test as you go',
  sub = '2 of 5 pieces in',
  hint = 'Test it in the chat.',
  hintTone = null,
  technical = false,
  wideChat = false,
  onTechnical = () => {},
}: Shown = {}) {
  return (
    <StageLayout
      view={view}
      title={title}
      sub={sub}
      panel={panel}
      left={left}
      chat={<p>The chat</p>}
      room={<Room />}
      hint={hint}
      hintTone={hintTone}
      technical={technical}
      onTechnical={onTechnical}
      wideChat={wideChat}
    />
  );
}

// The window as wide as a kiosk's screen, and told so.
function resize(width: number) {
  act(() => {
    window.innerWidth = width;
    window.dispatchEvent(new Event('resize'));
  });
}

const stage = (container: HTMLElement) => container.querySelector<HTMLElement>('.stage-layout')!;

const WIDTH = window.innerWidth;

beforeEach(() => {
  window.innerWidth = 1600;
});

afterEach(() => {
  window.innerWidth = WIDTH;
  // The stage is still up as this runs: what it draws anew for it, it draws as a test does.
  act(() => setCalmMotion(false));
});

describe('StageLayout', () => {
  test('StageLayout renders title, sub, panels and hint', () => {
    const { container } = render(layout());
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      /^Build the room, test as you go$/,
    );
    expect(screen.getByText('2 of 5 pieces in')).toHaveClass('stage-sub');
    expect(container.querySelector('.stage-left')).toHaveTextContent(/^The pieces$/);
    expect(container.querySelector('.stage-chat')).toHaveTextContent(/^The chat$/);
    expect(container.querySelector('.stage-room')).toContainElement(
      screen.getByRole('group', { name: 'The room' }),
    );
    expect(screen.getByRole('status')).toHaveTextContent(/^Test it in the chat\.$/);
  });

  test('a step with no sub has none', () => {
    const { container } = render(layout({ title: 'Build your agent', sub: '' }));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/^Build your agent$/);
    expect(container.querySelector('.stage-sub')).not.toBeInTheDocument();
  });

  test('the stage header has Technical and Reset', () => {
    const { container } = render(layout());
    const header = container.querySelector('header')!;
    expect(header.querySelector('.stage-eyebrow')).toHaveTextContent(
      /^NVIDIA OPENSHELL LAB$/,
    );
    expect(header.querySelector('.stage-eyebrow b')).toHaveTextContent(/^NVIDIA$/);
    const buttons = within(header).getAllByRole('button');
    expect(buttons.map((button) => button.textContent)).toEqual(['Technical', 'Start over']);
    // Main's reset, as it is everywhere: a press asks first.
    expect(buttons[1]).toBeEnabled();
    expect(header.querySelector('.reset-demo')).toContainElement(buttons[1]);
  });

  test('the Technical pill says whether it is on, and a press asks for the other', async () => {
    const onTechnical = vi.fn();
    const { rerender } = render(layout({ onTechnical }));
    const pill = screen.getByRole('button', { name: 'Technical' });
    expect(pill).toHaveAttribute('aria-pressed', 'false');
    expect(pill).toHaveAttribute('title', 'Technical mode (backtick key)');
    await userEvent.click(pill);
    expect(onTechnical).toHaveBeenCalledExactlyOnceWith(true);
    rerender(layout({ onTechnical, technical: true }));
    expect(pill).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(pill);
    expect(onTechnical).toHaveBeenLastCalledWith(false);
  });

  test('the backtick key presses the pill, but not while it is typed into a box, nor with a modifier', () => {
    const onTechnical = vi.fn();
    render(
      <>
        {layout({ onTechnical })}
        <input aria-label="Ask your agent" />
        <textarea aria-label="Why not" />
      </>,
    );
    fireEvent.keyDown(document.body, { key: '`' });
    expect(onTechnical).toHaveBeenCalledExactlyOnceWith(true);
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Ask your agent' }), { key: '`' });
    fireEvent.keyDown(screen.getByRole('textbox', { name: 'Why not' }), { key: '`' });
    fireEvent.keyDown(document.body, { key: '`', ctrlKey: true });
    fireEvent.keyDown(document.body, { key: '`', altKey: true });
    fireEvent.keyDown(document.body, { key: '`', metaKey: true });
    fireEvent.keyDown(document.body, { key: '`', repeat: true });
    expect(onTechnical).toHaveBeenCalledTimes(1);
  });

  test("the backtick key is a modal's while one is over the stage", () => {
    const onTechnical = vi.fn();
    render(
      <>
        {layout({ onTechnical })}
        <div role="dialog" aria-modal="true" aria-label="Presenter menu" />
      </>,
    );
    fireEvent.keyDown(document.body, { key: '`' });
    expect(onTechnical).not.toHaveBeenCalled();
  });

  test("sets the panels' widths from the window's, and again when it is resized", () => {
    const { container } = render(layout());
    expect(stage(container).style.getPropertyValue('--left-w')).toBe('384px');
    expect(stage(container).style.getPropertyValue('--chat-w')).toBe('352px');
    resize(1366);
    expect(stage(container).style.getPropertyValue('--left-w')).toBe('328px');
    expect(stage(container).style.getPropertyValue('--chat-w')).toBe('301px');
  });

  test('under 1013 px wide the stage re-flows, and tells its stylesheet so, with how wide each column is', () => {
    const { container, rerender } = render(layout());
    expect(stage(container)).not.toHaveAttribute('data-narrow');
    expect(stage(container).style.getPropertyValue('--head-w')).toBe('');
    resize(950);
    expect(stage(container)).toHaveAttribute('data-narrow');
    // The header's column at the room's left, the left panel under it as wide, the chat the rest.
    expect(stage(container).style.getPropertyValue('--head-w')).toBe('323px');
    expect(stage(container).style.getPropertyValue('--left-w')).toBe('323px');
    expect(stage(container).style.getPropertyValue('--chat-w')).toBe('579px');
    // The room is framed in its band, beside the column and over the hint; and the stylesheet
    // reads how much the hint's place is, for what stands over it (the notices).
    expect(screen.getByRole('group', { name: 'The room' })).toHaveTextContent(/^355 16 16 52$/);
    expect(stage(container).style.getPropertyValue('--room-foot')).toBe('52px');
    expect(stage(container)).not.toHaveAttribute('data-chat-aside');
    // At 770 px the technical dock takes the width under the room, and the chat stands aside.
    resize(770);
    rerender(layout({ technical: true }));
    expect(stage(container).style.getPropertyValue('--left-w')).toBe('738px');
    expect(stage(container).style.getPropertyValue('--chat-w')).toBe('0px');
    expect(stage(container)).toHaveAttribute('data-chat-aside');
    // From 1013 px the three stand side by side again, the room keeping its share between them.
    rerender(layout());
    resize(1036);
    expect(stage(container)).not.toHaveAttribute('data-narrow');
    expect(stage(container)).not.toHaveAttribute('data-chat-aside');
    expect(stage(container).style.getPropertyValue('--head-w')).toBe('');
    expect(stage(container).style.getPropertyValue('--left-w')).toBe('294px');
    expect(stage(container).style.getPropertyValue('--chat-w')).toBe('300px');
    // The room between them is too narrow for the door's hint on one line: it keeps two free.
    expect(screen.getByRole('group', { name: 'The room' })).toHaveTextContent(/^342 348 132 94$/);
    expect(stage(container).style.getPropertyValue('--room-foot')).toBe('94px');
  });

  test('the room reads how much of it the panels, the header and the hint cover', () => {
    const { rerender } = render(layout());
    const room = screen.getByRole('group', { name: 'The room' });
    expect(room).toHaveTextContent(/^432 400 132 72$/);
    resize(1366);
    expect(room).toHaveTextContent(/^376 349 132 72$/);
    // The technical dock is wider than the panel whose place it takes.
    rerender(layout({ technical: true }));
    expect(room).toHaveTextContent(/^528 349 132 72$/);
    expect(screen.getByRole('group', { name: 'The room' })).toBe(room);
  });

  test("with technical on, the left panel is the dock's width and the hint goes", () => {
    const { container, rerender } = render(layout());
    expect(stage(container)).not.toHaveAttribute('data-technical');
    expect(screen.getByRole('status')).toBeInTheDocument();
    rerender(layout({ technical: true }));
    expect(stage(container)).toHaveAttribute('data-technical');
    expect(stage(container).style.getPropertyValue('--left-w')).toBe('544px');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(container.querySelector('.stage-hint')).toHaveAttribute('hidden');
  });

  test('while the chat is read large, the hint goes and the stage says so to its stylesheet', () => {
    const { container, rerender } = render(layout());
    expect(stage(container)).not.toHaveAttribute('data-wide-chat');
    rerender(layout({ wideChat: true }));
    expect(stage(container)).toHaveAttribute('data-wide-chat');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  test('a hint with nothing to say is no pill', () => {
    const { container } = render(layout({ hint: '' }));
    expect(container.querySelector('.stage-hint')).toBeEmptyDOMElement();
    const empty = RULES.find((rule) => rule.selector === '.stage-hint:empty')!;
    expect(declared(empty.body, 'opacity')).toBe('0');
  });

  test('a hint that has nothing more to say goes at once, and never fades out as a pill with no words', () => {
    // The pill fades as it comes, and as it goes with technical mode, by its own transition.
    expect(declared(rule('.stage-hint'), 'transition')).toBe('opacity 0.3s');
    // Its words go the moment it has none: faded out, it stood there empty until the fade's end.
    expect(declared(rule('.stage-hint:empty'), 'opacity')).toBe('0');
    expect(declared(rule('.stage-hint:empty'), 'transition')).toBe('none');
  });

  test("the hint wears a verdict's tone, and none for the step's own line", () => {
    const { rerender } = render(layout());
    const hint = screen.getByRole('status');
    expect(hint).not.toHaveAttribute('data-tone');
    rerender(layout({ hint: 'Blocked by OpenShell: Network policy.', hintTone: 'red' }));
    // The same line of the page, told as it changes: its words, and how they are drawn.
    expect(screen.getByRole('status')).toBe(hint);
    expect(hint).toHaveTextContent(/^Blocked by OpenShell: Network policy\.$/);
    expect(hint).toHaveAttribute('data-tone', 'red');
    rerender(layout({ hint: 'The model said no this time.', hintTone: 'grey' }));
    expect(hint).toHaveAttribute('data-tone', 'grey');
    rerender(layout());
    expect(hint).not.toHaveAttribute('data-tone');
    // The other branch's two tones: red and bold, and its grey, bold.
    expect(declared(rule(".stage-hint[data-tone='red']"), 'color')).toBe('#f44336');
    expect(declared(rule(".stage-hint[data-tone='red']"), 'font-weight')).toBe('700');
    expect(declared(rule(".stage-hint[data-tone='grey']"), 'color')).toBe('#b3b3b3');
    expect(declared(rule(".stage-hint[data-tone='grey']"), 'font-weight')).toBe('700');
  });

  // The notices as App hands them down: what the stream brought, and the way to dismiss one. The
  // lab's own notice, written for the learner and shown as it is (lab/server/engine.py,
  // SANDBOX_GONE); and a refusal of the lab's as the page pushes it, with the line it tells the
  // learner in its place (useApiAction).
  const SANDBOX_GONE =
    'The sandbox is gone: it was deleted outside this page. The room is empty again. Add ' +
    '"Sandbox" to build it again.';
  const PIECE_FAILED = 'The "Model access" piece failed: Error: provider \'nvidia\' already exists';
  const PIECE_LINE = 'Model access: not added this time. Try adding it again.';
  const NOTICES: Notice[] = [
    { id: 1, text: SANDBOX_GONE, level: 'warn', ts: 1793275200 },
    { id: 2, text: PIECE_FAILED, level: 'error', ts: 1793275201 },
  ];

  function noticed(dismiss: (id: number) => void = () => {}, shown: Shown = {}) {
    tellVisitors(PIECE_FAILED, PIECE_LINE, '/act2/piece');
    return (
      <NoticesContext value={{ notices: NOTICES, dismiss }}>{layout(shown)}</NoticesContext>
    );
  }

  test('the stage draws the notices itself, on its own ground, each still a press that dismisses it', async () => {
    const dismiss = vi.fn();
    const { container } = render(noticed(dismiss));
    const toasts = stage(container).querySelector<HTMLElement>('.notice-toasts')!;
    // Told as they come, as on every other screen.
    expect(toasts).toHaveAttribute('aria-live', 'polite');
    expect(
      within(toasts)
        .getAllByRole('button')
        .map((toast) => [toast.textContent, toast.dataset.level]),
    ).toEqual([
      [SANDBOX_GONE, 'warn'],
      [PIECE_LINE, 'error'],
    ]);
    // Neither in a panel nor in the header: nothing of the stage is theirs to cover.
    for (const part of ['.stage-header', '.stage-left', '.stage-chat', '.stage-hint-band']) {
      expect(container.querySelector(part)).not.toContainElement(toasts);
    }
    await userEvent.click(screen.getByRole('button', { name: /^Model access: not added/ }));
    expect(dismiss).toHaveBeenCalledExactlyOnceWith(2);
  });

  test("the notices say plain words to the learner, and the lab's own in technical mode", () => {
    const { container, rerender } = render(noticed());
    const said = () =>
      within(stage(container).querySelector<HTMLElement>('.notice-toasts')!)
        .getAllByRole('button')
        .map((toast) => toast.textContent);
    expect(said()).toEqual([SANDBOX_GONE, PIECE_LINE]);
    rerender(noticed(undefined, { technical: true }));
    expect(said()).toEqual([SANDBOX_GONE, PIECE_FAILED]);
    rerender(noticed());
    expect(said()).toEqual([SANDBOX_GONE, PIECE_LINE]);
  });

  // What the left panel holds at three steps, as the panels are made: a heading, then controls.
  // Each is a panel of its own, as the stage's are: none is drawn in another's elements.
  const BUILD = (
    <section key="build">
      <h2>Model garden</h2>
      <button type="button">Next: what can go wrong</button>
    </section>
  );
  const RISKS = (
    <section key="risks">
      <h2>Before the sandbox</h2>
      <button type="button">Add Sandbox</button>
    </section>
  );
  const PIECES = (
    <section key="pieces">
      <h2>The five pieces</h2>
      <button type="button">Add Model access</button>
    </section>
  );

  test("as the left panel gives way to the next, the focus that was in it goes to the next one's heading, not to the page", async () => {
    const { rerender } = render(layout({ panel: 'build', left: BUILD }));
    // The keyboard is on the panel's button, and presses it: the panel goes.
    const next = screen.getByRole('button', { name: 'Next: what can go wrong' });
    act(() => next.focus());
    rerender(layout({ panel: 'risks', left: RISKS }));
    const heading = screen.getByRole('heading', { name: 'Before the sandbox' });
    expect(heading).toHaveFocus();
    // A heading takes the focus without joining the order Tab goes round in, and after a key
    // a ring says where the keyboard is.
    expect(heading).toHaveAttribute('tabindex', '-1');
    expect(declared(rule('.stage-left :is(h2, h3):focus-visible'), 'outline')).toBe(
      '3px solid var(--accent-color)',
    );
    // From there Tab goes on into the panel.
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Add Sandbox' })).toHaveFocus();
    // And so on, at each step, and as the technical dock takes the panel's place and gives it
    // back.
    await userEvent.keyboard('{Enter}');
    rerender(layout({ panel: 'pieces', left: PIECES }));
    expect(screen.getByRole('heading', { name: 'The five pieces' })).toHaveFocus();
  });

  test('every panel that comes starts at its top, however far the one before it was scrolled', () => {
    const { container, rerender } = render(layout({ panel: 'build', left: BUILD }));
    const scroller = container.querySelector<HTMLElement>('.stage-left')!;
    // On a short screen the visitor had scrolled the builder down, to Switchyard and the build.
    scroller.scrollTop = 175;
    // The same panel drawn again, as with every event of the stream, stays where it was put.
    rerender(layout({ panel: 'build', left: BUILD, hint: 'Build the agent.' }));
    expect(scroller.scrollTop).toBe(175);
    // The agent is built: What can go wrong opens at its heading, not under it.
    rerender(layout({ panel: 'risks', left: RISKS }));
    expect(container.querySelector('.stage-left')).toBe(scroller);
    expect(scroller.scrollTop).toBe(0);
    // And so from the risks to the pieces.
    scroller.scrollTop = 96;
    rerender(layout({ panel: 'pieces', left: PIECES }));
    expect(scroller.scrollTop).toBe(0);
    // And as the technical dock takes the panel's place and gives it back.
    scroller.scrollTop = 40;
    rerender(layout({ panel: 'dock', left: PIECES, technical: true }));
    expect(scroller.scrollTop).toBe(0);
    scroller.scrollTop = 12;
    rerender(layout({ panel: 'pieces', left: PIECES }));
    expect(scroller.scrollTop).toBe(0);
  });

  test('a panel with no heading takes the focus on its first control', () => {
    const { rerender } = render(layout({ panel: 'build', left: BUILD }));
    act(() => screen.getByRole('button', { name: 'Next: what can go wrong' }).focus());
    const bare = (
      <div key="bare">
        <button type="button" disabled>
          Not yet
        </button>
        <button type="button">Add Sandbox</button>
      </div>
    );
    rerender(layout({ panel: 'risks', left: bare }));
    expect(screen.getByRole('button', { name: 'Add Sandbox' })).toHaveFocus();
  });

  test('the focus that is somewhere else stays there, and the same panel drawn again moves nothing', () => {
    const page = (shown: Shown) => (
      <>
        {layout(shown)}
        <input aria-label="Your message" />
      </>
    );
    const { rerender } = render(page({ panel: 'build', left: BUILD }));
    // In the chat, where the visitor may be typing as the step changes.
    const chat = screen.getByRole('textbox', { name: 'Your message' });
    act(() => chat.focus());
    rerender(page({ panel: 'risks', left: RISKS }));
    expect(chat).toHaveFocus();
    // On the page itself, with the panel the same: nothing has gone, and nothing takes it.
    act(() => chat.blur());
    expect(document.body).toHaveFocus();
    rerender(page({ panel: 'risks', left: RISKS, hint: 'Try it, then add Sandbox.' }));
    expect(document.body).toHaveFocus();
    // On the room's box, which holds it for whoever looks round the room with the keys.
    const { container } = render(<div tabIndex={-1} data-focus-rest />);
    act(() => (container.firstChild as HTMLElement).focus());
    rerender(page({ panel: 'pieces', left: PIECES }));
    expect(container.firstChild).toHaveFocus();
  });

  // The stage with the chat's box in its chat, as the stage has it.
  const withChat = (shown: Shown) => (
    <>
      {layout(shown)}
      <input aria-label="Your message" />
    </>
  );

  test("a focus that fell to the page from somewhere else is not the panel's to take: the chat's box gets it back after an answer, with the dock opened meanwhile", () => {
    const { rerender } = render(withChat({ panel: 'pieces', left: PIECES }));
    const chat = screen.getByRole('textbox', { name: 'Your message' }) as HTMLInputElement;
    // A typed message is on its way: the box is disabled while the agent answers, and the
    // browser drops the focus it had to the page.
    act(() => chat.focus());
    act(() => {
      chat.blur();
      chat.disabled = true;
    });
    expect(document.body).toHaveFocus();
    // The backtick meanwhile: the dock takes the panel's place.
    const dock = (
      <section key="dock">
        <h2>Technical</h2>
      </section>
    );
    rerender(withChat({ panel: 'dock', left: dock, technical: true }));
    // The focus did not fall from the panel: it stays where it is, for the chat to take back.
    expect(document.body).toHaveFocus();
    expect(screen.getByRole('heading', { name: 'Technical' })).not.toHaveAttribute('tabindex');
    rerender(withChat({ panel: 'pieces', left: PIECES }));
    expect(document.body).toHaveFocus();
  });

  test('a focus that fell from a button of the panel, disabled as it was pressed, goes to the panel that comes', () => {
    const { rerender } = render(withChat({ panel: 'risks', left: RISKS }));
    const add = screen.getByRole('button', { name: 'Add Sandbox' }) as HTMLButtonElement;
    // Pressed from the keyboard: the button is disabled while its call is out, and the browser
    // drops its focus to the page before the panel has gone.
    act(() => add.focus());
    act(() => {
      add.blur();
      add.disabled = true;
    });
    expect(document.body).toHaveFocus();
    rerender(withChat({ panel: 'pieces', left: PIECES }));
    expect(screen.getByRole('heading', { name: 'The five pieces' })).toHaveFocus();
  });

  test('a focus the visitor took off the panel themselves, to the page, stays on the page', async () => {
    const { rerender } = render(withChat({ panel: 'risks', left: RISKS }));
    const add = screen.getByRole('button', { name: 'Add Sandbox' });
    act(() => add.focus());
    // A press on the page beside it: the button is still there, and gave the focus up.
    act(() => add.blur());
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    // The step changes later, by another hand: nothing takes the focus.
    rerender(withChat({ panel: 'pieces', left: PIECES }));
    expect(document.body).toHaveFocus();
  });

  test('a page nobody has put the focus on keeps it on the page as the panel changes', () => {
    const { rerender } = render(withChat({ panel: 'build', left: BUILD }));
    expect(document.body).toHaveFocus();
    rerender(withChat({ panel: 'risks', left: RISKS }));
    expect(document.body).toHaveFocus();
  });

  test('with no notice the stage keeps their place, empty, to tell the next one from', () => {
    const { container } = render(layout());
    const toasts = stage(container).querySelector('.notice-toasts')!;
    expect(toasts).toBeEmptyDOMElement();
    expect(toasts).toHaveAttribute('aria-live', 'polite');
  });

  test('with the reset\'s question up, a press on the Technical pill goes on to the pill', async () => {
    const onTechnical = vi.fn();
    const { container } = render(layout({ onTechnical }));
    const reset = container.querySelector('.stage-buttons .reset-demo')!;
    await userEvent.click(screen.getByRole('button', { name: 'Start over' }));
    const question = screen.getByRole('group', { name: 'Start over? Your room.py stays.' });
    // The question is the reset's own, and the Technical pill is no part of it.
    expect(reset).toContainElement(question);
    const pill = screen.getByRole('button', { name: 'Technical' });
    expect(question).not.toContainElement(pill);
    // Main's rule: a press anywhere else takes the question away and does what it pressed.
    await userEvent.click(pill);
    expect(onTechnical).toHaveBeenCalledExactlyOnceWith(true);
    expect(screen.queryByRole('group', { name: 'Start over? Your room.py stays.' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Start over' })).toBeEnabled();
  });

  test('on the fake backend a small tag says so, in place of the banner, and on the real one nothing does', () => {
    const { rerender } = render(layout({ view: { ...VIEW, fake: true } }));
    expect(screen.getByText('Fake backend · nothing here is real')).toHaveClass('stage-tag');
    rerender(layout({ view: { ...VIEW, fake: false } }));
    expect(screen.queryByText(/Fake backend/)).not.toBeInTheDocument();
  });

  test('calm motion is told to the stylesheet, which then moves nothing', () => {
    const { container } = render(layout());
    expect(stage(container)).not.toHaveAttribute('data-calm');
    act(() => setCalmMotion(true));
    expect(stage(container)).toHaveAttribute('data-calm');
    const calm = RULES.filter((rule) => rule.selector.includes('[data-calm]'));
    expect(calm).not.toEqual([]);
    for (const rule of calm) {
      expect(declared(rule.body, 'transition') ?? declared(rule.body, 'animation')).toBe('none');
    }
  });
});

// The stylesheet the stage ships with, as written: jsdom applies none.
const RULES = stylesheetRules('./StageLayout.css', import.meta.url);

// Main's reset, which the stage's header holds as it is on every screen.
const RESET_RULES = stylesheetRules('../ResetButton.css', import.meta.url);

function rule(selector: string): string {
  const found = RULES.find((each) => each.selector === selector);
  if (found === undefined) throw new Error(`StageLayout.css has no rule for ${selector}`);
  return found.body;
}

// The notices' rules for the stage's states: a request waiting with its card out, in any of
// the three boxes a card is drawn in; the chat read large; the terminal read large.
const CARDS = ['.room3d-card', '.booth2d-dock', '.stage-room-off-card'];
const WAITING =
  '.stage-layout:not([data-wide-chat]):not(:has(.tech-tui-large .ost-veil))' +
  `:has(${CARDS.map((box) => `${box}:not(:empty)`).join(', ')}) .notice-toasts`;
const WIDE_CHAT = '.stage-layout[data-wide-chat] .notice-toasts';
const TERMINAL = '.stage-layout:has(.tech-tui-large .ost-veil) .notice-toasts';

// A selector's specificity as CSS counts it: its ids, then its classes, attributes and
// pseudo-classes, then its elements and pseudo-elements. `:not()`, `:has()` and `:is()` count
// as the most specific of their arguments, and `:where()` as nothing.
function specificity(selector: string): [number, number, number] {
  const sum: [number, number, number] = [0, 0, 0];
  const add = (more: number[]) => more.forEach((n, i) => (sum[i] += n));
  // The arguments of the brackets that open at `from`, and where they close.
  const brackets = (from: number): { args: string[]; end: number } => {
    const args: string[] = [];
    let depth = 0;
    let start = from + 1;
    for (let at = from; at < selector.length; at += 1) {
      if (selector[at] === '(') depth += 1;
      if (selector[at] === ')') depth -= 1;
      if ((selector[at] === ',' && depth === 1) || depth === 0) {
        args.push(selector.slice(start, at).trim());
        start = at + 1;
      }
      if (depth === 0) return { args, end: at + 1 };
    }
    throw new Error(`${selector} has a bracket that is never closed`);
  };
  const name = /[\w-]+/y;
  const named = (from: number): number => {
    name.lastIndex = from;
    return name.exec(selector) === null ? from : name.lastIndex;
  };
  let at = 0;
  while (at < selector.length) {
    const char = selector[at];
    if (char === '#') {
      add([1, 0, 0]);
      at = named(at + 1);
    } else if (char === '.') {
      add([0, 1, 0]);
      at = named(at + 1);
    } else if (char === '[') {
      add([0, 1, 0]);
      at = selector.indexOf(']', at) + 1;
    } else if (char === ':' && selector[at + 1] === ':') {
      add([0, 0, 1]);
      at = named(at + 2);
    } else if (char === ':') {
      const end = named(at + 1);
      const pseudo = selector.slice(at + 1, end);
      const inside = selector[end] === '(' ? brackets(end) : null;
      if (inside !== null && ['not', 'has', 'is'].includes(pseudo)) {
        const most = inside.args
          .map(specificity)
          .sort((a, b) => b[0] - a[0] || b[1] - a[1] || b[2] - a[2])[0];
        add(most);
      } else if (pseudo !== 'where') {
        add([0, 1, 0]);
      }
      at = inside === null ? end : inside.end;
    } else if (/[a-zA-Z]/.test(char)) {
      add([0, 0, 1]);
      at = named(at);
    } else {
      at += 1;
    }
  }
  return sum;
}

describe('StageLayout.css', () => {
  test("the reset's question is in the header's row: the stage takes it out of the row nowhere", () => {
    // The question opens in the reset's place (ResetButton.css), and the Technical pill moves
    // left for it: no rule of the stage's lays it over or under the row.
    const mains = RESET_RULES.find((each) => each.selector === '.reset-demo-confirm')!.body;
    expect(declared(mains, 'position')).toBeUndefined();
    // The stage has no rule for the reset: it is main's, as on every screen.
    expect(RULES.filter((one) => one.selector.includes('reset-demo'))).toEqual([]);
    // The row keeps its width in the header, at its right end, and the words at the left give
    // way to it.
    expect(declared(rule('.stage-buttons'), 'flex')).toBe('none');
    expect(declared(rule('.stage-head'), 'min-width')).toBe('0');
    expect(declared(rule('.stage-header'), 'justify-content')).toBe('space-between');
    for (const each of RULES.filter((one) => one.selector.includes('.stage-buttons'))) {
      expect(declared(each.body, 'display'), each.selector).not.toBe('none');
    }
  });

  test('the row ends above the panels, with the question in it as with the pill', () => {
    // The row starts where the top bar's does on the other screens, the bar's padding down
    // (--space-3, 12 px), and is as tall as the reset: 48rem / 18, or 46 px under a finger
    // (touch.css), the question in it no taller (ResetButton.css).
    const rowBottom = 12 + 46;
    const panelsTop = Number.parseInt(declared(rule('.stage-layout'), '--stage-panels-top')!, 10);
    expect(declared(rule('.stage-header'), 'padding')).toBe('0 var(--space-6) 0 40px');
    expect(declared(rule('.stage-buttons'), 'margin-top')).toBe('var(--space-3)');
    expect(rowBottom).toBeLessThan(panelsTop);
    // The chat in its place starts under the row, which is all the header has over its column,
    // with a gap of at least 12 px.
    const chatTop = Number.parseInt(declared(rule('.stage-layout'), '--stage-chat-top')!, 10);
    expect(rowBottom + 12).toBeLessThanOrEqual(chatTop);
    expect(chatTop).toBeLessThan(panelsTop);
  });

  test('the notices stand in the band the panels leave free, over the hint, stacked up from it', () => {
    const notices = rule('.stage-layout .notice-toasts');
    expect(declared(notices, 'position')).toBe('absolute');
    // The hint's own band, between the panels.
    const band = rule('.stage-hint-band');
    expect(declared(notices, 'left')).toBe(declared(band, 'left'));
    expect(declared(notices, 'right')).toBe(declared(band, 'right'));
    // Clear of the hint: it stands 24 px from the foot, 44 px tall on one line and 66 on two, in
    // the room's foot the stage keeps for it (--room-foot, stageInsets.ts: 72 px, or 94), and
    // they stand 8 px over that.
    expect(declared(band, 'bottom')).toBe('24px');
    expect(declared(notices, 'bottom')).toBe('calc(var(--room-foot, 72px) + 8px)');
    expect(72).toBeGreaterThanOrEqual(24 + 44);
    expect(94).toBeGreaterThanOrEqual(24 + 66);
    expect(declared(notices, 'align-items')).toBe('center');
    // On the panels' layer. The door's card is drawn over that layer: while one is out the
    // notices stand elsewhere (the next test).
    expect(declared(notices, 'z-index')).toBe('var(--stage-layer-panel)');
  });

  test('while a request waits with its card out, the notices stand at the band’s head, over the card: a press reaches them, and they are off Approve and Reject', () => {
    // The card hangs by its foot near the band's foot, where the notices stand, and is drawn
    // over them: a notice there lay under the card, and a press on it went to the card. A
    // notice over the card there would lie on its buttons, which are at its foot.
    const notices = rule(WAITING);
    // From the band's top down, as under the chat read large, and in the same band.
    const wide = rule('.stage-layout[data-wide-chat] .notice-toasts');
    expect(declared(notices, 'top')).toBe(declared(wide, 'top'));
    expect(declared(notices, 'bottom')).toBe('auto');
    expect(declared(notices, 'left')).toBeUndefined();
    expect(declared(notices, 'right')).toBeUndefined();
    // Over the card, wherever a tall card and three notices meet: a press reaches the notice.
    // What it can lie on there is the card's head; its buttons are at its foot.
    expect(declared(notices, 'z-index')).toBe('calc(var(--stage-layer-door) + 1)');
    // Each box named is one a room draws the card in, and one that shows nothing when no
    // request waits: so the notices keep their place over the hint until a card is out.
    const sheets = {
      '.room3d-card': '../Room3D/Room3D.css',
      '.booth2d-dock': '../BoothRoom2D/BoothRoom2D.css',
      '.stage-room-off-card': './StageRoom.css',
    };
    for (const box of CARDS) {
      const sheet = stylesheetRules(sheets[box as keyof typeof sheets], import.meta.url);
      const empty = sheet.find((each) => each.selector === `${box}:empty`);
      expect(declared(empty?.body ?? '', 'display'), box).toBe('none');
    }
    // The chat read large, and the terminal read large, keep their own layer over it: this
    // rule is for neither, and says so itself, by the very words of their two rules. (Which of
    // the notices' rules holds in each state is the next test.)
    expect(WAITING).toContain(':not([data-wide-chat])');
    expect(WAITING).toContain(':not(:has(.tech-tui-large .ost-veil))');
    expect(RULES.some((each) => each.selector === WIDE_CHAT)).toBe(true);
    expect(RULES.some((each) => each.selector === TERMINAL)).toBe(true);
    // Three notices of two lines each, the most that show at once, end over the card's buttons
    // on the smallest stage: there the card's foot is 72 px from the stage's (stageInsets.ts),
    // and Approve's top 92 px over that, as the browser has it.
    const top = Number.parseInt(declared(rule('.stage-layout'), '--stage-panels-top')!, 10) + 10;
    expect(declared(notices, 'top')).toBe('calc(var(--stage-panels-top) + 10px)');
    expect(top + 3 * 74 + 2 * 12).toBeLessThan(720 - 72 - 92);
    // In the flat room the card stands higher: there Approve's top is 434 px down that stage,
    // as the browser has it, and the three still end over it. What they would reach is the
    // first row of the reasons that Reject opens (349 to 398 px), which the rule's comment
    // says: the buttons that are clear of every notice are Approve and Reject.
    expect(top + 3 * 74 + 2 * 12).toBeLessThan(434);
    expect(top + 3 * 74 + 2 * 12).toBeGreaterThan(349);
  });

  test('whichever of the notices’ rules hold at once, the one that counts is the right one: by specificity, then by order', () => {
    // The stage in each state, as the page builds it: a card out in a room's box, the chat
    // read large, the terminal read large behind its veil.
    const stageWith = ({ card = false, wideChat = false, terminal = false, narrow = false }) => {
      const made = document.createElement('div');
      made.className = 'stage-layout';
      if (wideChat) made.setAttribute('data-wide-chat', 'true');
      if (narrow) made.setAttribute('data-narrow', 'true');
      made.innerHTML =
        `<div class="stage-room"><div class="room3d-card">${card ? '<section>card</section>' : ''}</div></div>` +
        (terminal ? '<div class="stage-portal tech-tui-large"><div class="ost-veil"></div></div>' : '') +
        '<div class="notice-toasts"></div>';
      document.body.append(made);
      return made.querySelector('.notice-toasts')!;
    };
    // What the stylesheet says of the notices in that state, as a browser resolves it: of the
    // rules that match and declare the property, the most specific, and of equals the last.
    const resolved = (state: Parameters<typeof stageWith>[0], property: string) => {
      const toasts = stageWith(state);
      const held = RULES.map((each, order) => ({ ...each, order }))
        .filter((each) => each.selector.endsWith('.notice-toasts') && toasts.matches(each.selector))
        .filter((each) => declared(each.body, property) !== undefined)
        .sort((a, b) => {
          const [x, y] = [specificity(a.selector), specificity(b.selector)];
          return x[0] - y[0] || x[1] - y[1] || x[2] - y[2] || a.order - b.order;
        });
      toasts.closest('.stage-layout')!.remove();
      return declared(held.at(-1)!.body, property);
    };
    const OVER_THE_CARD = 'calc(var(--stage-layer-door) + 1)';
    const OVER_THE_LARGE_VIEW = 'calc(var(--stage-layer-wide) + 1)';
    // No card: on the panels' layer, over the hint, as high as the room keeps free for it on one
    // line or on two (stageInsets.ts, the stage's --room-foot).
    expect(resolved({}, 'z-index')).toBe('var(--stage-layer-panel)');
    expect(resolved({}, 'bottom')).toBe('calc(var(--room-foot, 72px) + 8px)');
    // A card out: over it, at the band's head.
    expect(resolved({ card: true }, 'z-index')).toBe(OVER_THE_CARD);
    expect(resolved({ card: true }, 'bottom')).toBe('auto');
    // A card out and the terminal read large: over the large view, as with no card, and in
    // their band as ever. The large view is on the layer over the door's: on the card's layer
    // a notice would be under it, unseen and out of reach until the view is closed.
    expect(resolved({ terminal: true }, 'z-index')).toBe(OVER_THE_LARGE_VIEW);
    expect(resolved({ card: true, terminal: true }, 'z-index')).toBe(OVER_THE_LARGE_VIEW);
    expect(resolved({ card: true, terminal: true }, 'bottom')).toBe(
      'calc(var(--room-foot, 72px) + 8px)',
    );
    // A card out and the chat read large: over the chat, at its head.
    expect(resolved({ card: true, wideChat: true }, 'z-index')).toBe(OVER_THE_LARGE_VIEW);
    expect(resolved({ card: true, wideChat: true }, 'bottom')).toBe('auto');
    expect(resolved({ card: true, wideChat: true, terminal: true }, 'z-index')).toBe(
      OVER_THE_LARGE_VIEW,
    );
    // On a narrow stage they keep to the room's band, beside the header's column: stacked up
    // from over the hint at its foot, or from its head while a card is out, each on the layer it
    // has on a wide stage.
    const BESIDE = 'calc(var(--head-w) + 2 * var(--stage-gutter))';
    expect(resolved({ narrow: true }, 'left')).toBe(BESIDE);
    expect(resolved({ narrow: true }, 'right')).toBe('var(--stage-gutter)');
    expect(resolved({ narrow: true }, 'bottom')).toBe(
      'calc(100% - var(--room-h) + var(--room-foot, 52px) + 8px)',
    );
    expect(resolved({ narrow: true }, 'z-index')).toBe('var(--stage-layer-panel)');
    expect(resolved({ narrow: true, card: true }, 'bottom')).toBe('auto');
    expect(resolved({ narrow: true, card: true }, 'top')).toBe('calc(var(--stage-panels-top) + 10px)');
    expect(resolved({ narrow: true, card: true }, 'left')).toBe(BESIDE);
    expect(resolved({ narrow: true, card: true }, 'z-index')).toBe(OVER_THE_CARD);
    expect(resolved({ narrow: true, card: true, terminal: true }, 'z-index')).toBe(
      OVER_THE_LARGE_VIEW,
    );
    // Read large, the chat covers the stage on a narrow one: they stand under its head, clear of
    // its Close, over it.
    expect(resolved({ narrow: true, wideChat: true }, 'top')).toBe('calc(var(--stage-gutter) + 64px)');
    expect(resolved({ narrow: true, wideChat: true }, 'bottom')).toBe('auto');
    expect(resolved({ narrow: true, wideChat: true, card: true }, 'z-index')).toBe(
      OVER_THE_LARGE_VIEW,
    );

    // Why the card's rule must say that it is not the terminal's: it is the more specific of
    // the two, so where both held it would count, wherever in the stylesheet it stands.
    expect(specificity(TERMINAL)).toEqual([0, 4, 0]);
    expect(specificity(WIDE_CHAT)).toEqual([0, 3, 0]);
    const unsaid = WAITING.replace(':not(:has(.tech-tui-large .ost-veil))', '');
    expect(specificity(unsaid)).toEqual([0, 5, 0]);
    expect(specificity(WAITING)).toEqual([0, 7, 0]);
    const both = stageWith({ card: true, terminal: true });
    expect(both.matches(unsaid)).toBe(true);
    expect(both.matches(WAITING)).toBe(false);
    both.closest('.stage-layout')!.remove();
    // The count itself, on selectors whose count is known.
    expect(specificity('.stage-layout .notice-toasts')).toEqual([0, 2, 0]);
    expect(specificity('#a b.c:hover::before')).toEqual([1, 2, 2]);
    expect(specificity('ul li:nth-child(2n + 1) > a[href]:where(.x, #y)')).toEqual([0, 2, 3]);
    expect(specificity(':is(.a, #b .c) :not(p, .d.e)')).toEqual([1, 3, 0]);
  });

  test('while the terminal is read large, the notices stand over it: an error can be read and dismissed there', () => {
    // The large view is a layer of the stage's, over the panels, behind a dark veil: a notice
    // on the panels' layer would be under it, unseen, for as long as the view is open.
    const notices = rule('.stage-layout:has(.tech-tui-large .ost-veil) .notice-toasts');
    expect(declared(notices, 'z-index')).toBe('calc(var(--stage-layer-wide) + 1)');
    // In their band, as ever: the veil is over the whole stage, and takes none of it from them.
    for (const property of ['top', 'bottom', 'left', 'right']) {
      expect(declared(notices, property), property).toBeUndefined();
    }
    const view = stylesheetRules('../../technical/TechnicalDock.css', import.meta.url);
    const large = view.find((each) => each.selector === '.tech-tui-large')!;
    expect(declared(large.body, 'z-index')).toBe('var(--stage-layer-wide, 30)');
  });

  test('while the chat is read large over that band, the notices stand at its head, over it', () => {
    const notices = rule('.stage-layout[data-wide-chat] .notice-toasts');
    expect(declared(notices, 'z-index')).toBe('calc(var(--stage-layer-wide) + 1)');
    // From the chat's top down, so that its chips, its box and Send, at its foot, stay free.
    expect(declared(notices, 'bottom')).toBe('auto');
    expect(declared(notices, 'top')).toMatch(/^calc\(var\(--stage-panels-top\) \+ \d+px\)$/);
    // In the same band as ever, which ends short of the chat's Close in its top right corner.
    expect(declared(notices, 'right')).toBeUndefined();
    expect(declared(notices, 'left')).toBeUndefined();
  });

  test('the room fills the stage behind the panels, and makes no layer of its own', () => {
    const room = rule('.stage-room');
    expect(declared(room, 'position')).toBe('absolute');
    expect(declared(room, 'inset')).toBe('0');
    // What the room draws over itself, such as the door's card, can then rise over a panel.
    expect(declared(room, 'z-index')).toBeUndefined();
    expect(declared(room, 'isolation')).toBeUndefined();
  });

  test('the panels float over it at the widths the stage sets, a gutter from its edges', () => {
    expect(declared(rule('.stage-layout'), '--stage-gutter')).toBe('24px');
    const left = rule('.stage-left');
    expect(declared(left, 'left')).toBe('var(--stage-gutter)');
    expect(declared(left, 'width')).toBe('var(--left-w)');
    const chat = rule('.stage-chat');
    expect(declared(chat, 'right')).toBe('var(--stage-gutter)');
    expect(declared(chat, 'width')).toBe('var(--chat-w)');
  });

  test('the left panel is as tall as what it holds, down to a gutter from the foot, and scrolls on a short screen', () => {
    const left = rule('.stage-left');
    expect(declared(left, 'max-height')).toBe(
      'calc(100% - var(--stage-panels-top) - var(--stage-gutter))',
    );
    expect(declared(left, 'overflow-y')).toBe('auto');
    // The chat and the technical dock end higher, over the fake backend's tag and beside the hint.
    expect(declared(rule('.stage-layout'), '--stage-panels-bottom')).toBe('44px');
    const dock = rule('.stage-layout[data-technical] .stage-left');
    expect(declared(dock, 'bottom')).toBe('var(--stage-panels-bottom)');
    expect(declared(dock, 'max-height')).toBe('none');
  });

  test('the chat keeps to its column from under the header\'s buttons to the foot, whatever the left panel holds', () => {
    const chat = rule('.stage-chat');
    expect(declared(chat, 'top')).toBe('var(--stage-chat-top)');
    expect(declared(chat, 'bottom')).toBe('var(--stage-panels-bottom)');
    // Read large it starts where the left panel does, under the header's words, which it would
    // cut, and moves there as it widens.
    expect(declared(rule('.stage-layout[data-wide-chat] .stage-chat'), 'top')).toBe(
      'var(--stage-panels-top)',
    );
    expect(declared(chat, 'transition')).toMatch(/^top 0\.33s /);
  });

  test('read large, the chat stops a gutter short of the left panel, over everything else', () => {
    const wide = rule('.stage-layout[data-wide-chat] .stage-chat');
    expect(declared(wide, 'width')).toBe(
      'min(clamp(640px, 72vw, 1156px), calc(100% - var(--left-w) - 3 * var(--stage-gutter)))',
    );
    expect(declared(wide, 'z-index')).toBe('var(--stage-layer-wide)');
  });

  test("the door's card has a layer of its own, over the panels and the dock, under the chat read large", () => {
    const stage = rule('.stage-layout');
    const layer = (name: string) => Number(declared(stage, name));
    expect(layer('--stage-layer-panel')).toBe(10);
    expect(layer('--stage-layer-door')).toBeGreaterThan(layer('--stage-layer-panel'));
    expect(layer('--stage-layer-door')).toBeLessThan(layer('--stage-layer-wide'));
    // The panels, the dock in the left panel's place among them, stand on the panels' layer.
    const panels = RULES.find(
      (each) => each.selector.replace(/\s+/g, ' ') === '.stage-left, .stage-chat',
    )!;
    expect(declared(panels.body, 'z-index')).toBe('var(--stage-layer-panel)');
  });

  test('the hint stands in the middle of what the panels leave free', () => {
    const hint = rule('.stage-hint-band');
    expect(declared(hint, 'left')).toBe('calc(var(--left-w) + 2 * var(--stage-gutter))');
    expect(declared(hint, 'right')).toBe('calc(var(--chat-w) + 2 * var(--stage-gutter))');
    expect(declared(hint, 'justify-content')).toBe('center');
    // Never wider than that: a long hint takes a second line, and covers no panel.
    const pill = rule('.stage-hint');
    expect(declared(pill, 'max-width')).toBe('100%');
    expect(declared(pill, 'white-space')).toBe('normal');
  });
});

describe('StageLayout.css on a narrow stage', () => {
  test('the room is a band across the top, 38% of the stage tall and never under 220 px, and the panels stand under it', () => {
    const narrow = rule('.stage-layout[data-narrow]');
    expect(declared(narrow, '--room-h')).toBe('max(220px, 38%)');
    expect(declared(narrow, '--stage-gutter')).toBe('16px');
    const room = rule('.stage-layout[data-narrow] .stage-room');
    expect(declared(room, 'bottom')).toBe('auto');
    expect(declared(room, 'height')).toBe('var(--room-h)');
    // The left panel and the chat side by side under it, each scrolling inside itself, from a
    // little under the band to a gutter from the stage's foot.
    const left = rule('.stage-layout[data-narrow] .stage-left');
    expect(declared(left, 'top')).toBe('calc(var(--room-h) + 8px)');
    expect(declared(left, 'max-height')).toBe(
      'calc(100% - var(--room-h) - 8px - var(--stage-gutter))',
    );
    expect(declared(narrow, '--stage-chat-top')).toBe('calc(var(--room-h) + 8px)');
    expect(declared(narrow, '--stage-panels-bottom')).toBe('var(--stage-gutter)');
    // The technical dock in the left panel's place, as tall as the chat beside it.
    const dock = rule('.stage-layout[data-narrow][data-technical] .stage-left');
    expect(declared(dock, 'max-height')).toBe('none');
  });

  test("the header is a column at the band's left, as wide as the left panel under it, its words over its buttons", () => {
    const header = rule('.stage-layout[data-narrow] .stage-header');
    expect(declared(header, 'right')).toBe('auto');
    expect(declared(header, 'left')).toBe('var(--stage-gutter)');
    expect(declared(header, 'width')).toBe('var(--head-w)');
    expect(declared(header, 'flex-direction')).toBe('column');
    expect(declared(header, 'align-items')).toBe('flex-start');
    // What starts under the header on a wide stage, the notices' head and the empty room's card,
    // starts at the band's top here, beside the column.
    expect(declared(rule('.stage-layout[data-narrow]'), '--stage-panels-top')).toBe(
      'var(--stage-gutter)',
    );
  });

  test("what floats over the room keeps to the band beside the header's column, and covers no panel", () => {
    const BESIDE = 'calc(var(--head-w) + 2 * var(--stage-gutter))';
    // The hint, at the band's foot.
    const hint = rule('.stage-layout[data-narrow] .stage-hint-band');
    expect(declared(hint, 'left')).toBe(BESIDE);
    expect(declared(hint, 'right')).toBe('var(--stage-gutter)');
    expect(declared(hint, 'bottom')).toBe('calc(100% - var(--room-h) + 8px)');
    // The notices: the same band (the test of their rules above says which holds when).
    const notices = rule('.stage-layout[data-narrow] .notice-toasts');
    expect(declared(notices, 'left')).toBe(BESIDE);
    expect(declared(notices, 'right')).toBe('var(--stage-gutter)');
    // The empty room's card, in the band's box (StageRoom.css): from its top down to 8 px over
    // its foot, the hint's place too, as a room's card has it there (the next test).
    const off = stylesheetRules('./StageRoom.css', import.meta.url).find(
      (each) => each.selector === '.stage-layout[data-narrow] .stage-room-off',
    )!.body;
    expect(declared(off, 'left')).toBe(BESIDE);
    expect(declared(off, 'right')).toBe('var(--stage-gutter)');
    expect(declared(off, 'bottom')).toBe('8px');
    // The fake backend's tag, at the band's top right: the panels reach the stage's foot.
    const tag = rule('.stage-layout[data-narrow] .stage-tag');
    expect(declared(tag, 'top')).toBe('8px');
    expect(declared(tag, 'bottom')).toBe('auto');
  });

  test("while a request waits with its card out, the card has the band's whole height, and the hint is away", () => {
    // The band is lower than the card (in a room's words, BoothWords.tsx and the flat room's
    // dock; the empty room's box above): the card comes down over the hint's place, to 8 px over
    // the band's foot, and the hint, which says only that a request waits, gives it the place.
    const away = rule(
      '.stage-layout[data-narrow]:has(.room3d-card:not(:empty), .booth2d-dock:not(:empty), .stage-room-off-card:not(:empty)) .stage-hint-band',
    );
    expect(declared(away, 'visibility')).toBe('hidden');
    // It is the same card the notices make way for (the test of their rules above).
    const made = document.createElement('div');
    made.className = 'stage-layout';
    made.setAttribute('data-narrow', 'true');
    made.innerHTML =
      '<div class="stage-room"><div class="booth2d-dock"><section>card</section></div></div>' +
      '<div class="stage-hint-band"></div>';
    document.body.append(made);
    const band = made.querySelector('.stage-hint-band')!;
    const selector =
      '.stage-layout[data-narrow]:has(.room3d-card:not(:empty), .booth2d-dock:not(:empty), .stage-room-off-card:not(:empty)) .stage-hint-band';
    expect(band.matches(selector)).toBe(true);
    made.querySelector('.booth2d-dock')!.replaceChildren();
    expect(band.matches(selector)).toBe(false);
    made.remove();
  });

  test('read large, the chat covers the stage; set aside, it is not seen', () => {
    const wide = rule('.stage-layout[data-narrow][data-wide-chat] .stage-chat');
    expect(declared(wide, 'top')).toBe('var(--stage-gutter)');
    expect(declared(wide, 'left')).toBe('var(--stage-gutter)');
    expect(declared(wide, 'width')).toBe('auto');
    // The chat in its place, and read large, is the container its asks are laid out by: one wide
    // enough has them beside the conversation (LiveChat.css).
    expect(declared(rule('.stage-layout[data-narrow] .stage-chat'), 'container')).toBe(
      'stage-chat / inline-size',
    );
    // Set aside, as for the technical dock at the whole width: not seen, nor reached, until
    // technical mode is off; read large, it is.
    const aside = rule('.stage-layout[data-chat-aside]:not([data-wide-chat]) .stage-chat');
    expect(declared(aside, 'visibility')).toBe('hidden');
  });
});
