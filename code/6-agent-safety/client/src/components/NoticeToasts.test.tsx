import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { act } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { Notice } from '../api/stream';
import { forgetTold, tellVisitors } from '../hooks/useApiAction';
import { setCalmMotion } from '../hooks/useCalmMotion';
import { declared, stylesheetRules } from '../test/stylesheets';
import { NoticeToasts } from './NoticeToasts';

// The lab's own notices, each written for the learner (lab/server/engine.py, session.notice).
const SANDBOX_GONE =
  'The sandbox is gone: it was deleted outside this page. The room is empty again. Add ' +
  '"Sandbox" to build it again.';
const NOT_EMPTIED = 'Emptying the room did not finish: Error: sandbox not found';
const NOT_LOADED =
  'The sandbox did not say that it loaded the change within 30 seconds. It may still be ' +
  'loading it: if the agent is refused there again, ask again in a moment.';

const notices: Notice[] = [
  { id: 1, text: SANDBOX_GONE, level: 'warn', ts: 1793275200 },
  { id: 2, text: NOT_EMPTIED, level: 'error', ts: 1793275201 },
  { id: 4, text: NOT_LOADED, level: 'warn', ts: 1793275202 },
];

// Refusals of the lab's, as the page pushes them (engine.py, DoorFailed and PieceFailed), with
// the line the page tells the learner in their place (content/notices.ts): the door's line and
// why, in the lab's words; a piece by its name, whose why shows under its row.
const DOOR_FAILED = 'The answer at the door failed: Error: chunk not found';
const DECISION_LINE = 'Your decision did not go through.\nError: chunk not found';
const PIECE_FAILED =
  'The "Tool rules" piece failed: Error: policy is not valid: ' +
  "unknown field 'endpoint'. See the policy schema.";
const PIECE_LINE = 'Tool rules: not added this time. Try adding it again.';
// Two more failures of the same piece, in other words.
const PIECE_STOPPED = 'The "Tool rules" piece failed: tools_policy() stopped with KeyError: \'endpoints\'';
const PIECE_EXIT = 'The "Tool rules" piece failed: exit code 1';

// Notes the line the page tells the learner for each failure of the tool rules, as useApiAction
// does as it pushes the refusal.
function toldOfThePiece(...texts: string[]): void {
  for (const text of texts) tellVisitors(text, PIECE_LINE, '/act2/piece');
}

function notice(id: number, text: string, level: Notice['level'] = 'error'): Notice {
  return { id, text, level, ts: 1793275200 + id };
}

const shown = () => screen.getAllByRole('button').map((toast) => toast.textContent);

beforeEach(() => forgetTold());

afterEach(() => {
  act(() => setCalmMotion(false));
  localStorage.clear();
});

describe('NoticeToasts', () => {
  test('shows each notice in the order it came, in the tone of its level', () => {
    render(<NoticeToasts notices={notices} onDismiss={() => {}} />);
    const toasts = screen.getAllByRole('button');
    // The lab's notices are written for the learner: each is shown as it is.
    expect(toasts.map((toast) => [toast.textContent, toast.dataset.level])).toEqual([
      [SANDBOX_GONE, 'warn'],
      [NOT_EMPTIED, 'error'],
      [NOT_LOADED, 'warn'],
    ]);
  });

  test('a click dismisses the notice clicked', async () => {
    const onDismiss = vi.fn();
    render(<NoticeToasts notices={notices} onDismiss={onDismiss} />);
    await userEvent.click(screen.getByRole('button', { name: NOT_LOADED }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(onDismiss).toHaveBeenCalledWith(4);
  });

  test("the learner reads a refusal by what the page told of it, and the lab's notice as it is", () => {
    tellVisitors(DOOR_FAILED, DECISION_LINE, '/rules/097cc892/approve');
    toldOfThePiece(PIECE_FAILED);
    render(
      <NoticeToasts
        notices={[notice(1, DOOR_FAILED), notice(2, PIECE_FAILED), notice(3, SANDBOX_GONE, 'warn')]}
        onDismiss={() => {}}
      />,
    );
    expect(shown()).toEqual([DECISION_LINE, PIECE_LINE, SANDBOX_GONE]);
    // Of the lab's own words for a refusal, a toast says only why an answer at the door failed:
    // a piece's why shows under its row (PiecesPanel). Nothing is behind a pointer.
    expect(document.body).not.toHaveTextContent(/policy is not valid/);
    for (const toast of screen.getAllByRole('button')) expect(toast).not.toHaveAttribute('title');
  });

  test('a reason of several lines is whole in its toast, which the keyboard reaches', async () => {
    const report =
      'The answer at the door failed: Error:   × the gateway refused the change\n' +
      '  ╰─▶ the proposal is not pending';
    const line =
      'Your decision did not go through.\nError:   × the gateway refused the change\n' +
      '  ╰─▶ the proposal is not pending';
    tellVisitors(report, line, '/rules/097cc892/approve');
    render(<NoticeToasts notices={[notice(1, report)]} onDismiss={() => {}} />);
    expect(shown()).toEqual([line]);
    await userEvent.tab();
    expect(screen.getByRole('button')).toHaveFocus();
  });

  test("in technical mode each notice says the lab's own words", () => {
    tellVisitors(DOOR_FAILED, DECISION_LINE, '/rules/097cc892/approve');
    toldOfThePiece(PIECE_FAILED);
    const raw = [notice(1, DOOR_FAILED), notice(2, PIECE_FAILED), notice(3, SANDBOX_GONE, 'warn')];
    const { rerender } = render(<NoticeToasts notices={raw} onDismiss={() => {}} technical />);
    expect(shown()).toEqual([DOOR_FAILED, PIECE_FAILED, SANDBOX_GONE]);
    // And plain words again as technical mode goes off.
    rerender(<NoticeToasts notices={raw} onDismiss={() => {}} />);
    expect(shown()[0]).toBe(DECISION_LINE);
  });

  test('notices that say the same to the learner are one toast, and a press dismisses them all', async () => {
    const onDismiss = vi.fn();
    toldOfThePiece(PIECE_EXIT, PIECE_STOPPED);
    const twice = [
      notice(1, PIECE_EXIT),
      notice(2, SANDBOX_GONE, 'warn'),
      notice(3, PIECE_STOPPED),
    ];
    const { rerender } = render(<NoticeToasts notices={twice} onDismiss={onDismiss} />);
    expect(shown()).toEqual([PIECE_LINE, SANDBOX_GONE]);
    await userEvent.click(screen.getByRole('button', { name: /^Tool rules/ }));
    expect(onDismiss.mock.calls).toEqual([[1], [3]]);
    // In technical mode they say different things, and are two.
    rerender(<NoticeToasts notices={twice} onDismiss={onDismiss} technical />);
    expect(shown()).toHaveLength(3);
  });

  test('a toast that stands for two notices stays as it is while either of them lives', () => {
    toldOfThePiece(PIECE_EXIT, PIECE_STOPPED, PIECE_FAILED);
    const first = notice(1, PIECE_EXIT, 'warn');
    const second = notice(3, PIECE_STOPPED, 'warn');
    const { rerender } = render(<NoticeToasts notices={[first, second]} onDismiss={() => {}} />);
    const toast = screen.getByRole('button');
    // The first has had its six seconds, and goes: the toast is the same one, with nothing
    // leaving and nothing coming in its place.
    rerender(<NoticeToasts notices={[second]} onDismiss={() => {}} />);
    expect(screen.getAllByRole('button')).toEqual([toast]);
    expect(toast).toHaveTextContent(/^Tool rules: not added this time\./);
    expect(toast.style.opacity).not.toBe('0');
    // A third joins it, and it is still the one toast.
    rerender(
      <NoticeToasts
        notices={[second, notice(5, PIECE_FAILED, 'warn')]}
        onDismiss={() => {}}
      />,
    );
    expect(screen.getAllByRole('button')).toEqual([toast]);
  });

  test('in technical mode, where each of them is a toast of its own, the second stays as it is when the first goes', () => {
    toldOfThePiece(PIECE_EXIT, PIECE_STOPPED, PIECE_FAILED);
    const first = notice(1, PIECE_EXIT, 'warn');
    const second = notice(3, PIECE_STOPPED, 'warn');
    const { rerender } = render(
      <NoticeToasts notices={[first, second]} onDismiss={() => {}} technical />,
    );
    const [leaving, toast] = screen.getAllByRole('button');
    expect(toast.textContent).toBe(PIECE_STOPPED);
    // The toasts on the page but for the first's, which stays a moment as it goes.
    const others = () => screen.getAllByRole('button').filter((each) => each !== leaving);
    // The first has had its six seconds, and goes: the second is the same element, which did
    // not leave to come in again with the same words.
    rerender(<NoticeToasts notices={[second]} onDismiss={() => {}} technical />);
    expect(others()).toEqual([toast]);
    expect(toast.textContent).toBe(PIECE_STOPPED);
    // Technical mode goes off: it is the same toast still, in the learner's words.
    rerender(<NoticeToasts notices={[second]} onDismiss={() => {}} />);
    expect(others()).toEqual([toast]);
    expect(toast).toHaveTextContent(/^Tool rules: not added this time\./);
    // A third that says the same joins it, and the second goes: one toast throughout.
    const third = notice(5, PIECE_FAILED, 'warn');
    rerender(<NoticeToasts notices={[second, third]} onDismiss={() => {}} />);
    expect(others()).toEqual([toast]);
    rerender(<NoticeToasts notices={[third]} onDismiss={() => {}} />);
    expect(others()).toEqual([toast]);
  });

  test('one toast becomes two as technical mode goes on, the first of them the same toast, and one again as it goes off', () => {
    toldOfThePiece(PIECE_EXIT, PIECE_STOPPED);
    const first = notice(1, PIECE_EXIT, 'warn');
    const second = notice(3, PIECE_STOPPED, 'warn');
    const both = [first, second];
    const { rerender } = render(<NoticeToasts notices={both} onDismiss={() => {}} />);
    const toast = screen.getByRole('button');
    rerender(<NoticeToasts notices={both} onDismiss={() => {}} technical />);
    const two = screen.getAllByRole('button');
    expect(two).toHaveLength(2);
    expect(two[0]).toBe(toast);
    expect(two.map((each) => each.textContent)).toEqual([first.text, second.text]);
    // Off again, and the first of them goes: the toast that stood for both stands for the second.
    rerender(<NoticeToasts notices={both} onDismiss={() => {}} />);
    rerender(<NoticeToasts notices={[second]} onDismiss={() => {}} />);
    const left = screen.getAllByRole('button').filter((each) => each.style.opacity !== '0');
    expect(left).toEqual([toast]);
  });

  test('a notice on show keeps the words it came with, whatever is refused in the same words after it', () => {
    // The lab's refusal of anything while the room is being emptied (engine.py, Busy).
    const emptying = 'The room is being emptied: wait for it to finish.';
    const clock = vi.spyOn(Date, 'now');
    clock.mockReturnValue(1793311800_000);
    tellVisitors(emptying, 'One moment: the lab is starting over.', '/act2/piece');
    const came = [{ id: 1, text: emptying, level: 'error' as const, ts: 1793311800 }];
    const { rerender } = render(<NoticeToasts notices={came} onDismiss={() => {}} />);
    expect(shown()).toEqual(['One moment: the lab is starting over.']);
    // Another ask is refused in the same words: the stream adds no notice for it.
    clock.mockReturnValue(1793311802_000);
    tellVisitors(emptying, 'One moment: the lab is already starting over.', '/reset');
    rerender(<NoticeToasts notices={[...came]} onDismiss={() => {}} />);
    expect(shown()).toEqual(['One moment: the lab is starting over.']);
    clock.mockRestore();
  });

  test('a notice springs up into place, and with calm motion is simply there', async () => {
    const one = [notice(1, SANDBOX_GONE, 'warn')];
    const { rerender, unmount } = render(<NoticeToasts notices={[]} onDismiss={() => {}} />);
    rerender(<NoticeToasts notices={one} onDismiss={() => {}} />);
    // On its way in: 16 px under its place, and not yet seen.
    const moving = screen.getByRole('button');
    expect(moving.style.opacity).toBe('0');
    expect(moving.style.transform).toBe('translateY(16px)');
    unmount();
    // Calm motion, the presenter's switch: nothing moves and nothing fades.
    act(() => setCalmMotion(true));
    const calm = render(<NoticeToasts notices={[]} onDismiss={() => {}} />);
    calm.rerender(<NoticeToasts notices={one} onDismiss={() => {}} />);
    const still = screen.getByRole('button');
    expect(still.style.opacity).not.toBe('0');
    expect(still.style.transform).not.toContain('translateY');
    // And it goes as it came: at once, with nothing left on the page to fade out.
    calm.rerender(<NoticeToasts notices={[]} onDismiss={() => {}} />);
    await waitFor(() => expect(screen.queryByRole('button')).toBeNull());
  });
});

// jsdom applies no stylesheet: the rules are read as written.
describe('NoticeToasts.css', () => {
  const rule = (selector: string) => {
    const found = stylesheetRules('./NoticeToasts.css', import.meta.url).find(
      (each) => each.selector === selector,
    );
    if (found === undefined) throw new Error(`NoticeToasts.css has no rule for ${selector}`);
    return found.body;
  };

  test("a toast keeps the lab's line breaks, wraps a long word, and scrolls past a height, and shows where the keyboard is", () => {
    const toast = rule('.notice-toast');
    expect(declared(toast, 'white-space')).toBe('pre-wrap');
    expect(declared(toast, 'overflow-wrap')).toBe('anywhere');
    expect(declared(toast, 'max-height')).toBeDefined();
    expect(declared(toast, 'overflow')).toBe('auto');
    // A toast is a button: the keyboard reaches it, to scroll it too.
    expect(declared(rule('.notice-toast:focus-visible'), 'outline')).toBeDefined();
  });
});
