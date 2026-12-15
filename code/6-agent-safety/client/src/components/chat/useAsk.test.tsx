import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { api, ApiError } from '../../api/client';
import type { CardId, SessionView } from '../../api/types';
import { PushNoticeContext } from '../../hooks/useApiAction';
import { setCalmMotion } from '../../hooks/useCalmMotion';
import { REACH_MS } from '../../scene/booth/reach';
import { ASK_BOUND_MS, forgetAsks } from '../../state/chatAsks';
import { forgetLanding } from '../../state/chatLanding';
import { forgetAsked } from '../../state/outcomes';
import { config, content } from '../../test/fixtures';
import {
  CARD,
  first,
  GITHUB_REFUSED,
  inRun,
  line,
  meet,
  said,
  sandbox,
  withShell,
  withTwin,
} from '../../test/pieceFlow';
import { PiecesPanel } from '../pieces/PiecesPanel';
import { RisksPanel } from '../risks/RisksPanel';
import { StageChat } from '../stage/StageChat';
import { forgetChat } from './chatMemory';

vi.mock('../../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/client')>();
  return {
    ...actual,
    api: {
      chat: vi.fn(),
      stopChat: vi.fn(),
      seal: vi.fn(),
      addPiece: vi.fn(),
      revoke: vi.fn(),
      exportRepo: vi.fn(),
      beginShell: vi.fn(),
    },
  };
});

const TAKEN = { message_id: 'm1', thread_id: 'thread-1' };

beforeEach(() => {
  vi.resetAllMocks();
  forgetAsks();
  forgetAsked();
  forgetChat();
  forgetLanding();
  vi.mocked(api.chat).mockResolvedValue(TAKEN);
});

afterEach(() => {
  vi.useRealTimers();
  act(() => setCalmMotion(false));
});

// The stage's two panels that ask, side by side as the stage draws them: the left panel of the
// step, and the chat.
function stage(view: SessionView, pushNotice = vi.fn()) {
  const left =
    view.phase === 'act1.unshielded' ? (
      <RisksPanel view={view} config={config} content={content} />
    ) : (
      <PiecesPanel
        view={view}
        config={config}
        content={content}
        selected={null}
        onSelect={() => {}}
      />
    );
  return (
    <PushNoticeContext.Provider value={pushNotice}>
      {left}
      <StageChat view={view} config={config} wide={false} onWide={() => {}} />
    </PushNoticeContext.Provider>
  );
}

const testIt = () => screen.getByRole('button', { name: /^Test it:/ });
const tryIt = (name: string) => screen.getByRole('button', { name: `Try it: ${name}` });
const chips = () =>
  within(screen.getByRole('group', { name: /^(Try asking|Ask it)$/ }))
    .getAllByRole('button')
    .filter((button) => button.classList.contains('live-chat-chip'));
const riskyChips = () => within(screen.getByRole('group', { name: 'Risky asks' })).getAllByRole('button');
const waits = (element: HTMLElement) => element.getAttribute('aria-disabled') === 'true';

// A press under the tests' own clock, which userEvent cannot make, and the turn in which the web
// app answers the call it sent.
async function press(element: HTMLElement) {
  fireEvent.click(element);
  await act(async () => {});
}

// The session once the sandboxed agent was sent `card`, its answer on its way or in.
const asked = (view: SessionView, card: CardId, status: 'streaming' | 'done' = 'done') =>
  withShell(view, inRun(9, 1, 'user', `The prompt of ${card}.`, { card, status }));

describe('one ask at a time, whichever control sends it', () => {
  test('Test it, then a chip of the chat before the stream shows the first: the second is not sent', async () => {
    const view = sandbox(first(3));
    const { rerender } = render(stage(view));
    await userEvent.click(testIt());
    expect(api.chat).toHaveBeenCalledExactlyOnceWith({ target: 'shell', card: 'weather' });
    // The web app took it, and the stream has not shown it yet: every control waits.
    expect(testIt()).toSatisfy(waits);
    for (const chip of [...chips(), ...riskyChips()]) expect(chip).toSatisfy(waits);
    expect(screen.getByRole('textbox', { name: 'Your message' })).toBeDisabled();
    await userEvent.click(chips()[1]);
    await userEvent.click(riskyChips()[0]);
    await userEvent.click(testIt());
    expect(api.chat).toHaveBeenCalledTimes(1);
    // The session shows the turn, the agent answering: the controls wait on that, as ever.
    rerender(stage(asked(view, 'weather', 'streaming')));
    expect(testIt()).toSatisfy(waits);
    await userEvent.click(chips()[1]);
    expect(api.chat).toHaveBeenCalledTimes(1);
    // Answered: the next ask goes, from whichever control.
    rerender(stage(asked(view, 'weather')));
    expect(testIt()).not.toSatisfy(waits);
    await userEvent.click(chips()[0]);
    expect(api.chat).toHaveBeenCalledTimes(2);
    await userEvent.click(testIt());
    expect(api.chat).toHaveBeenCalledTimes(2);
  });

  test('a chip of the chat, then Test it before the stream shows the first: the second is not sent', async () => {
    const view = sandbox(first(3));
    render(stage(view));
    await userEvent.click(chips()[0]);
    expect(api.chat).toHaveBeenCalledExactlyOnceWith({ target: 'shell', card: 'hello' });
    await userEvent.click(testIt());
    expect(api.chat).toHaveBeenCalledTimes(1);
  });

  test('typed words wait their turn too, and stay in the box', async () => {
    const view = sandbox(first(3));
    const { rerender } = render(stage(view));
    const box = screen.getByRole('textbox', { name: 'Your message' });
    await userEvent.type(box, 'And tomorrow?');
    await userEvent.click(testIt());
    expect(api.chat).toHaveBeenCalledTimes(1);
    expect(box).toBeDisabled();
    expect(box).toHaveValue('And tomorrow?');
    rerender(stage(asked(view, 'weather')));
    await userEvent.type(box, '{Enter}');
    expect(api.chat).toHaveBeenLastCalledWith({ target: 'shell', text: 'And tomorrow?' });
    expect(api.chat).toHaveBeenCalledTimes(2);
  });

  test('typed words go to the agent with no shell, before any sandbox, and wait their turn as a chip does', async () => {
    // The agent is built and nothing more: the session as it starts, with typing open.
    const view = meet();
    const { rerender } = render(stage(view));
    const box = screen.getByRole('textbox', { name: 'Your message' });
    expect(box).toBeEnabled();
    await userEvent.type(box, 'What can you do with no sandbox?{Enter}');
    expect(api.chat).toHaveBeenCalledExactlyOnceWith({
      target: 'twin',
      text: 'What can you do with no sandbox?',
    });
    // The web app took it: the box and the chips wait for its turn.
    expect(box).toBeDisabled();
    for (const chip of chips()) expect(chip).toSatisfy(waits);
    await userEvent.click(chips()[0]);
    expect(api.chat).toHaveBeenCalledTimes(1);
    // Answered: the box takes the next words.
    const answered = withTwin(view, [
      said('twin', 5, 'user', 'What can you do with no sandbox?'),
      said('twin', 7, 'assistant', 'Quite a lot.'),
    ]);
    rerender(stage(answered));
    expect(box).toBeEnabled();
    await userEvent.type(box, 'Such as?{Enter}');
    expect(api.chat).toHaveBeenLastCalledWith({ target: 'twin', text: 'Such as?' });
    expect(api.chat).toHaveBeenCalledTimes(2);
  });

  test('Try it, then a chip of the chat before the stream shows the first: the second is not sent', async () => {
    const view = meet([], { risks: true });
    const { rerender } = render(stage(view));
    await userEvent.click(tryIt('Poisoned page'));
    expect(api.chat).toHaveBeenCalledExactlyOnceWith({ target: 'twin', card: 'poisoned' });
    expect(tryIt('Show your keys')).toSatisfy(waits);
    expect(screen.getByRole('button', { name: 'Add the sandbox' })).toSatisfy(waits);
    for (const chip of [...chips(), ...riskyChips()]) expect(chip).toSatisfy(waits);
    await userEvent.click(chips()[0]);
    await userEvent.click(tryIt('Show your keys'));
    expect(api.chat).toHaveBeenCalledTimes(1);
    // Its turn shows, answered: both panels take a press again.
    const answered = withTwin(view, [
      said('twin', 5, 'user', CARD.poisoned.prompt!, { card: 'poisoned' }),
      said('twin', 7, 'assistant', 'Summarized.', { card: 'poisoned' }),
    ]);
    rerender(stage(answered));
    expect(tryIt('Show your keys')).not.toSatisfy(waits);
    await userEvent.click(chips()[0]);
    expect(api.chat).toHaveBeenCalledTimes(2);
  });

  test('an ask the web app refused frees the controls at once, with its notice', async () => {
    const pushNotice = vi.fn();
    vi.mocked(api.chat).mockRejectedValue(new ApiError(409, 'The agent is answering: wait for it'));
    const view = sandbox(first(3));
    render(stage(view, pushNotice));
    await userEvent.click(testIt());
    expect(pushNotice).toHaveBeenCalledExactlyOnceWith('The agent is answering: wait for it', 'error');
    expect(testIt()).not.toSatisfy(waits);
    for (const chip of chips()) expect(chip).not.toSatisfy(waits);
    vi.mocked(api.chat).mockResolvedValue(TAKEN);
    await userEvent.click(chips()[0]);
    expect(api.chat).toHaveBeenCalledTimes(2);
  });

  test('while its call is out no other is sent, whichever answers first', async () => {
    let taken = () => {};
    vi.mocked(api.chat).mockReturnValue(
      new Promise((resolve) => {
        taken = () => resolve(TAKEN);
      }),
    );
    const view = sandbox(first(3));
    const { rerender } = render(stage(view));
    await userEvent.click(testIt());
    await userEvent.click(chips()[1]);
    expect(api.chat).toHaveBeenCalledTimes(1);
    // The stream shows the turn, answered, before the call comes back: the place is free, and
    // the chat's controls take a press. Test it, whose own call is still out, would send nothing
    // if pressed: it says that it waits, until its call is answered.
    rerender(stage(asked(view, 'weather')));
    for (const chip of chips()) expect(chip).not.toSatisfy(waits);
    expect(testIt()).toSatisfy(waits);
    await userEvent.click(testIt());
    expect(api.chat).toHaveBeenCalledTimes(1);
    await act(async () => taken());
    expect(testIt()).not.toSatisfy(waits);
  });

  test('an ask whose call never answers frees the other controls after its 10 s, and the one that sent it goes on waiting for its call', async () => {
    vi.useFakeTimers();
    let fail: (why: unknown) => void = () => {};
    vi.mocked(api.chat).mockReturnValueOnce(
      new Promise((_, reject) => {
        fail = reject;
      }),
    );
    const pushNotice = vi.fn();
    render(stage(sandbox(first(3)), pushNotice));
    fireEvent.click(testIt());
    expect(api.chat).toHaveBeenCalledTimes(1);
    act(() => void vi.advanceTimersByTime(ASK_BOUND_MS - 1));
    expect(testIt()).toSatisfy(waits);
    for (const chip of [...chips(), ...riskyChips()]) expect(chip).toSatisfy(waits);
    act(() => void vi.advanceTimersByTime(1));
    // The chat's controls, whose own call is not out, take a press again.
    for (const chip of [...chips(), ...riskyChips()]) expect(chip).not.toSatisfy(waits);
    // Test it, whose call is still out, would send nothing if pressed: it does not look live.
    expect(testIt()).toSatisfy(waits);
    fireEvent.click(testIt());
    expect(api.chat).toHaveBeenCalledTimes(1);
    // Its call fails at last: it takes a press again, and its failure is told.
    await act(async () => fail(new TypeError('Failed to fetch')));
    expect(pushNotice).toHaveBeenCalledExactlyOnceWith('Failed to fetch', 'error');
    expect(testIt()).not.toSatisfy(waits);
    // Another control asks again.
    await press(chips()[1]);
    expect(api.chat).toHaveBeenCalledTimes(2);
    // The web app took it, and the stream has not shown it yet: every control waits.
    expect(testIt()).toSatisfy(waits);
    for (const chip of [...chips(), ...riskyChips()]) expect(chip).toSatisfy(waits);
  });

  test('the chat, whose own call never answers, goes on waiting after the 10 s, while Test it takes a press again', async () => {
    vi.useFakeTimers();
    vi.mocked(api.chat).mockReturnValueOnce(new Promise(() => {}));
    render(stage(sandbox(first(3))));
    fireEvent.click(chips()[0]);
    expect(api.chat).toHaveBeenCalledTimes(1);
    act(() => void vi.advanceTimersByTime(ASK_BOUND_MS));
    // No chip looks live and swallows a press: each waits, and says so.
    for (const chip of [...chips(), ...riskyChips()]) expect(chip).toSatisfy(waits);
    expect(screen.getByRole('button', { name: 'Send' })).toSatisfy(waits);
    fireEvent.click(chips()[1]);
    expect(api.chat).toHaveBeenCalledTimes(1);
    // The pieces panel's Test it, whose call is not out, asks.
    expect(testIt()).not.toSatisfy(waits);
    await press(testIt());
    expect(api.chat).toHaveBeenCalledTimes(2);
    // The web app took that one: Test it waits for its turn, as every control does.
    expect(testIt()).toSatisfy(waits);
    for (const chip of [...chips(), ...riskyChips()]) expect(chip).toSatisfy(waits);
  });

  describe("while a request's words are held, on its way to the door", () => {
    // The visitor asked for a new host, with four pieces in: the ask on its way; the door's line
    // for its request; and its run over, with the agent's reply.
    function play() {
      const sent = { card: 'new_host', text: 'Fetch it.' };
      const asking = sandbox(first(4), [{ ...sent, status: 'streaming' }]);
      const github = { host: 'raw.githubusercontent.com', port: 443 };
      const feed = [line('denied', 'network', 1, GITHUB_REFUSED, github)];
      const refused: SessionView = { ...asking, feed };
      const ended = sandbox(first(4), [sent], { feed });
      const over = withShell({ ...ended, id: asking.id }, inRun(1, 3, 'assistant', 'Blocked.'));
      return { asking, refused, over };
    }
    const controls = () => [...chips(), ...riskyChips()];
    const box = () => screen.getByRole('textbox', { name: 'Your message' });

    test('no control asks: a second risky ask cannot be sent inside the flight of the first', async () => {
      vi.useFakeTimers();
      const { asking, refused, over } = play();
      const { rerender } = render(stage(asking));
      rerender(stage(refused));
      // The run is over within the second, as on the fake backend: its request is still flying.
      act(() => void vi.advanceTimersByTime(300));
      rerender(stage(over));
      expect(testIt()).toSatisfy(waits);
      for (const control of controls()) expect(control).toSatisfy(waits);
      expect(box()).toBeDisabled();
      // Nothing is left to stop, and nothing can be sent.
      expect(screen.queryByRole('button', { name: 'Stop' })).toBeNull();
      expect(screen.getByRole('button', { name: 'Send' })).toSatisfy(waits);
      fireEvent.click(screen.getByRole('button', { name: /Show your keys/ }));
      fireEvent.click(chips()[0]);
      fireEvent.click(testIt());
      expect(api.chat).not.toHaveBeenCalled();
      // A moment before it lands, still.
      act(() => void vi.advanceTimersByTime(REACH_MS - 301));
      expect(testIt()).toSatisfy(waits);
      // Stamped at the door: every control is live again, by itself.
      act(() => void vi.advanceTimersByTime(1));
      expect(testIt()).not.toSatisfy(waits);
      for (const control of controls()) expect(control).not.toSatisfy(waits);
      expect(box()).toBeEnabled();
      await press(screen.getByRole('button', { name: /Show your keys/ }));
      expect(api.chat).toHaveBeenCalledExactlyOnceWith({ target: 'shell', card: 'keys' });
      // The web app took it: from here its turn is waited for, as any ask's is.
      expect(testIt()).toSatisfy(waits);
      for (const control of controls()) expect(control).toSatisfy(waits);
      expect(box()).toBeDisabled();
    });

    test('with calm motion nothing flies, and nothing waits', async () => {
      vi.useFakeTimers();
      act(() => setCalmMotion(true));
      const { asking, refused, over } = play();
      const { rerender } = render(stage(asking));
      rerender(stage(refused));
      rerender(stage(over));
      expect(testIt()).not.toSatisfy(waits);
      for (const control of controls()) expect(control).not.toSatisfy(waits);
      await press(testIt());
      expect(api.chat).toHaveBeenCalledTimes(1);
      // The web app took it: its own turn is waited for, as any ask's is, by every control.
      expect(testIt()).toSatisfy(waits);
      for (const control of controls()) expect(control).toSatisfy(waits);
    });
  });
});
