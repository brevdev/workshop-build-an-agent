import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { ConnectionLost } from './ConnectionLost';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  window.name = '';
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

  // A tab that a second opening of the lab handed to the server that ran first keeps the address
  // of its own stand-in in its name (lab/server/handover.py). Once that server is gone, reloading
  // its address finds nothing: Reload goes back to the stand-in, which takes over as the lab's
  // server. With any other name, or none, it reloads the page as it did.
  test('Reload goes back to the stand-in that handed this tab over, and otherwise reloads the page', () => {
    const page = {
      href: 'http://localhost:3000/user/me/proxy/8791/',
      search: '',
      reload: vi.fn(),
      replace: vi.fn(),
    };
    vi.stubGlobal('location', page);
    render(<ConnectionLost closed />);
    act(() => vi.advanceTimersByTime(5000));
    const reload = screen.getByRole('button', { name: 'Reload' });
    // A button its own handler runs: the launcher's frame submits no form.
    expect(reload).toHaveAttribute('type', 'button');
    expect(reload.closest('form')).toBeNull();
    act(() => reload.click());
    expect(page.reload).toHaveBeenCalledTimes(1);
    window.name = 'm6lab:http://localhost:3000/user/me/proxy/8792/';
    act(() => reload.click());
    expect(page.replace).toHaveBeenCalledExactlyOnceWith(
      'http://localhost:3000/user/me/proxy/8792/',
    );
    // One on another origin is not the stand-in's.
    window.name = 'm6lab:http://elsewhere.example/user/me/proxy/8792/';
    act(() => reload.click());
    expect(page.reload).toHaveBeenCalledTimes(2);
    expect(page.replace).toHaveBeenCalledTimes(1);
    // The words are as they were.
    expect(screen.getByRole('alertdialog', { name: 'The connection was lost.' })).toBeInTheDocument();
  });
});
