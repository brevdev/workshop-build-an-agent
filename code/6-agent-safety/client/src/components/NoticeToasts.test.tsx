import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { act } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { Notice } from '../api/stream';
import { forgetTold, tellVisitors } from '../hooks/useApiAction';
import { setCalmMotion } from '../hooks/useCalmMotion';
import { NoticeToasts } from './NoticeToasts';

const notices: Notice[] = [
  { id: 1, text: 'Resetting in 60 s unless someone continues', level: 'warn', ts: 1793275200 },
  { id: 2, text: 'The seal failed at its create step: no image', level: 'error', ts: 1793275201 },
  { id: 4, text: 'Sealed in 31.0 s, over the 30 s budget', level: 'info', ts: 1793275202 },
];

// A refusal of the web app's, as the page pushes it, and one of the backend's own notices.
const DECIDED = 'The draft rule 097cc892-1332-4c1e-9d3a-51f0c2a7be10 is already decided';
const PIECE_FAILED = 'The tools piece failed: openshell policy set sb-e35a31a1: exit 1';
const TORN_DOWN = 'The sandbox sb-e35a31a1 could not be deleted: gateway unreachable';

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
    expect(toasts.map((toast) => [toast.textContent, toast.dataset.level])).toEqual([
      ['Resetting in 60 s unless someone continues', 'warn'],
      ['The sandbox was not added this time. Add it again.', 'error'],
      ['The sandbox took longer than usual to go in.', 'info'],
    ]);
  });

  test('a click dismisses the notice clicked', async () => {
    const onDismiss = vi.fn();
    render(<NoticeToasts notices={notices} onDismiss={onDismiss} />);
    await userEvent.click(
      screen.getByRole('button', { name: 'The sandbox took longer than usual to go in.' }),
    );
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(onDismiss).toHaveBeenCalledWith(4);
  });

  test("a visitor reads plain words: a refusal by what the page told of it, the backend's notice by its kind", () => {
    tellVisitors(DECIDED, 'That request was already decided.');
    render(
      <NoticeToasts
        notices={[notice(1, DECIDED), notice(2, PIECE_FAILED), notice(3, TORN_DOWN, 'warn')]}
        onDismiss={() => {}}
      />,
    );
    expect(shown()).toEqual([
      'That request was already decided.',
      'Network policies for tools was not added this time. Try adding it again.',
      'The kiosk ran into a small problem. You can carry on.',
    ]);
    // Nothing of the backend's own words is on the page, nor behind a pointer.
    expect(document.body).not.toHaveTextContent(/097cc892|sb-e35a31a1|draft rule/);
    for (const toast of screen.getAllByRole('button')) expect(toast).not.toHaveAttribute('title');
  });

  test("in technical mode each notice says the backend's own words", () => {
    tellVisitors(DECIDED, 'That request was already decided.');
    const raw = [notice(1, DECIDED), notice(2, PIECE_FAILED), notice(3, TORN_DOWN, 'warn')];
    const { rerender } = render(<NoticeToasts notices={raw} onDismiss={() => {}} technical />);
    expect(shown()).toEqual([DECIDED, PIECE_FAILED, TORN_DOWN]);
    // And plain words again as technical mode goes off.
    rerender(<NoticeToasts notices={raw} onDismiss={() => {}} />);
    expect(shown()[0]).toBe('That request was already decided.');
  });

  test('notices that say the same to a visitor are one toast, and a press dismisses them all', async () => {
    const onDismiss = vi.fn();
    const twice = [
      notice(1, 'The tools piece failed: exit 1'),
      notice(2, 'Resetting in 60 s unless someone continues', 'warn'),
      notice(3, 'The tools piece failed: timed out'),
    ];
    const { rerender } = render(<NoticeToasts notices={twice} onDismiss={onDismiss} />);
    expect(shown()).toEqual([
      'Network policies for tools was not added this time. Try adding it again.',
      'Resetting in 60 s unless someone continues',
    ]);
    await userEvent.click(screen.getByRole('button', { name: /^Network policies/ }));
    expect(onDismiss.mock.calls).toEqual([[1], [3]]);
    // In technical mode they say different things, and are two.
    rerender(<NoticeToasts notices={twice} onDismiss={onDismiss} technical />);
    expect(shown()).toHaveLength(3);
  });

  test('a toast that stands for two notices stays as it is while either of them lives', () => {
    const first = notice(1, 'The tools piece failed: exit 1', 'warn');
    const second = notice(3, 'The tools piece failed: timed out', 'warn');
    const { rerender } = render(<NoticeToasts notices={[first, second]} onDismiss={() => {}} />);
    const toast = screen.getByRole('button');
    // The first has had its six seconds, and goes: the toast is the same one, with nothing
    // leaving and nothing coming in its place.
    rerender(<NoticeToasts notices={[second]} onDismiss={() => {}} />);
    expect(screen.getAllByRole('button')).toEqual([toast]);
    expect(toast).toHaveTextContent(/^Network policies for tools was not added this time\./);
    expect(toast.style.opacity).not.toBe('0');
    // A third joins it, and it is still the one toast.
    rerender(
      <NoticeToasts
        notices={[second, notice(5, 'The tools piece failed: no gateway', 'warn')]}
        onDismiss={() => {}}
      />,
    );
    expect(screen.getAllByRole('button')).toEqual([toast]);
  });

  test('in technical mode, where each of them is a toast of its own, the second stays as it is when the first goes', () => {
    const first = notice(1, 'The tools piece failed: exit 1', 'warn');
    const second = notice(3, 'The tools piece failed: timed out', 'warn');
    const { rerender } = render(
      <NoticeToasts notices={[first, second]} onDismiss={() => {}} technical />,
    );
    const [leaving, toast] = screen.getAllByRole('button');
    expect(toast).toHaveTextContent(/^The tools piece failed: timed out$/);
    // The toasts on the page but for the first's, which stays a moment as it goes.
    const others = () => screen.getAllByRole('button').filter((each) => each !== leaving);
    // The first has had its six seconds, and goes: the second is the same element, which did
    // not leave to come in again with the same words.
    rerender(<NoticeToasts notices={[second]} onDismiss={() => {}} technical />);
    expect(others()).toEqual([toast]);
    expect(toast).toHaveTextContent(/^The tools piece failed: timed out$/);
    // Technical mode goes off: it is the same toast still, in a visitor's words.
    rerender(<NoticeToasts notices={[second]} onDismiss={() => {}} />);
    expect(others()).toEqual([toast]);
    expect(toast).toHaveTextContent(/^Network policies for tools was not added this time\./);
    // A third that says the same joins it, and the second goes: one toast throughout.
    const third = notice(5, 'The tools piece failed: no gateway', 'warn');
    rerender(<NoticeToasts notices={[second, third]} onDismiss={() => {}} />);
    expect(others()).toEqual([toast]);
    rerender(<NoticeToasts notices={[third]} onDismiss={() => {}} />);
    expect(others()).toEqual([toast]);
  });

  test('one toast becomes two as technical mode goes on, the first of them the same toast, and one again as it goes off', () => {
    const first = notice(1, 'The tools piece failed: exit 1', 'warn');
    const second = notice(3, 'The tools piece failed: timed out', 'warn');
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
    const resetting = 'The kiosk is resetting; try again in a moment';
    const clock = vi.spyOn(Date, 'now');
    clock.mockReturnValue(1793311800_000);
    tellVisitors(resetting, 'One moment: the kiosk is getting ready for you.', '/start');
    const came = [{ id: 1, text: resetting, level: 'error' as const, ts: 1793311800 }];
    const { rerender } = render(<NoticeToasts notices={came} onDismiss={() => {}} />);
    expect(shown()).toEqual(['One moment: the kiosk is getting ready for you.']);
    // Another ask is refused in the same words: the stream adds no notice for it.
    clock.mockReturnValue(1793311802_000);
    tellVisitors(resetting, 'One moment: the kiosk is already resetting.', '/reset');
    rerender(<NoticeToasts notices={[...came]} onDismiss={() => {}} />);
    expect(shown()).toEqual(['One moment: the kiosk is getting ready for you.']);
    clock.mockRestore();
  });

  test('a notice springs up into place, and with calm motion is simply there', async () => {
    const one = [notice(1, 'Resetting in 60 s unless someone continues', 'warn')];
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
