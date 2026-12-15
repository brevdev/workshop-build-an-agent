import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { ConnectionLost } from './ConnectionLost';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('ConnectionLost', () => {
  // The stream asks the browser to try again 2 s after it drops: a drop that the first try mends
  // passes unremarked.
  test('after 5 s without the stream, says it is reconnecting, with nothing to press', () => {
    render(<ConnectionLost closed={false} />);
    act(() => vi.advanceTimersByTime(4999));
    expect(screen.queryByText('Reconnecting…')).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByText('Reconnecting…')).toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  // The demo also checked here that an Enter under the dialog did not reach a screen's one
  // action (its useEnterKey); no screen of this client takes Enter so.
  test('is a modal alert dialog, with the focus', () => {
    render(
      <>
        <p>A screen</p>
        <ConnectionLost closed={false} />
      </>,
    );
    act(() => vi.advanceTimersByTime(5000));
    const dialog = screen.getByRole('alertdialog', { name: 'Reconnecting…' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveFocus();
  });

  test('puts the focus on Reload once the browser gave up, and gives it back when the stream returns', () => {
    // The page under the dialog, which App shows the dialog over while the stream is down.
    const Page = ({ lost, closed }: { lost: boolean; closed: boolean }) => (
      <>
        <button type="button">Start</button>
        {lost && <ConnectionLost closed={closed} />}
      </>
    );
    const { rerender } = render(<Page lost closed={false} />);
    const start = screen.getByRole('button', { name: 'Start' });
    act(() => start.focus());
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.getByRole('alertdialog')).toHaveFocus();
    rerender(<Page lost closed />);
    expect(
      screen.getByRole('alertdialog', { name: 'The connection was lost.' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reload' })).toHaveFocus();
    // The stream is back: App takes the dialog away.
    rerender(<Page lost={false} closed />);
    expect(start).toHaveFocus();
  });

  // The page under the dialog: a button before it, as the landing page's Start was, the top
  // bar's Take it home → after it, as Tab would reach them from the dialog.
  const Page = ({ closed }: { closed: boolean }) => (
    <>
      <button type="button">Start</button>
      <ConnectionLost closed={closed} />
      <button type="button">Take it home →</button>
    </>
  );

  test('keeps the focus on Reload: Tab and Shift+Tab come back to it, and nothing under it takes it', async () => {
    render(<Page closed />);
    act(() => vi.advanceTimersByTime(5000));
    // The dialog is up: user-event's keys want the real clock.
    vi.useRealTimers();
    const user = userEvent.setup();
    const reload = screen.getByRole('button', { name: 'Reload' });
    expect(reload).toHaveFocus();
    // On from Reload: not to Take it home →, which Enter or Space would press under the dialog.
    await user.tab();
    expect(reload).toHaveFocus();
    // Back from Reload: not to Start.
    await user.tab({ shift: true });
    expect(reload).toHaveFocus();
    // However the focus goes under it.
    act(() => screen.getByRole('button', { name: 'Start' }).focus());
    expect(reload).toHaveFocus();
  });

  test('while it reconnects, with nothing to press, the focus stays on the dialog', async () => {
    render(<Page closed={false} />);
    act(() => vi.advanceTimersByTime(5000));
    vi.useRealTimers();
    const user = userEvent.setup();
    const dialog = screen.getByRole('alertdialog', { name: 'Reconnecting…' });
    expect(dialog).toHaveFocus();
    await user.tab();
    expect(dialog).toHaveFocus();
    await user.tab({ shift: true });
    expect(dialog).toHaveFocus();
  });

  test('when the browser gave up, says the connection was lost and offers a reload', () => {
    render(<ConnectionLost closed />);
    act(() => vi.advanceTimersByTime(4999));
    expect(screen.queryByText('The connection was lost.')).not.toBeInTheDocument();
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByText('The connection was lost.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reload' })).toBeInTheDocument();
    expect(screen.queryByText('Reconnecting…')).not.toBeInTheDocument();
  });
});
