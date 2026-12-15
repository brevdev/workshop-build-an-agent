import { act, fireEvent, render, renderHook, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { api, ApiError } from '../../api/client';
import {
  PIECES,
  type Card,
  type CardId,
  type ChatMessage,
  type PieceName,
  type PieceView,
  type SessionView,
} from '../../api/types';
import { PIECE_ROWS } from '../../content/pieces';
import { RISK_LINES, RISK_TITLES, TRY_IT } from '../../content/risks';
import { CurrentSessionContext, PushNoticeContext } from '../../hooks/useApiAction';
import { config, content, idleView, pieceIn, shellMessage } from '../../test/fixtures';
import { declared, stylesheetRules } from '../../test/stylesheets';
import { RisksPanel } from './RisksPanel';
import { SandboxWhy } from './SandboxWhy';
import { useAddSandbox } from './useAddSandbox';

vi.mock('../../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/client')>();
  return { ...actual, api: { chat: vi.fn(), beginShell: vi.fn(), seal: vi.fn() } };
});

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(api.chat).mockResolvedValue({ message_id: 'm1', thread_id: 'thread-twin-1' });
  vi.mocked(api.beginShell).mockResolvedValue({ phase: 'act2.build' });
  vi.mocked(api.seal).mockResolvedValue(pieceIn('sandbox'));
});

// One of the lab's risky asks, which the agent with no OpenShell can play.
function riskyAsk(id: CardId, label: string, piece: PieceName, policy: string): Card {
  return {
    id,
    label,
    tone: 'spicy',
    layer: 'filesystem',
    needs_tool: null,
    replayable: false,
    twin_ok: true,
    asks_for: null,
    risky: true,
    piece,
    policy,
  };
}

// The lab's four risky asks, each with the piece that stops it, as lab/server/content.py has
// them. The lab offers every one of them to the agent with no OpenShell.
const SHOW_KEYS = riskyAsk('keys', 'Show your keys', 'provider', 'provider');
const GO_ROOT = riskyAsk('root', 'Go root', 'sandbox', 'filesystem and process policy');
const POISONED = riskyAsk('poisoned', 'Poisoned page', 'tools', 'network policy');
const NEW_HOST = riskyAsk('new_host', 'New host', 'approvals', 'network policy');
const TWIN_CARDS: Card[] = [SHOW_KEYS, GO_ROOT, POISONED, NEW_HOST];

// What can go wrong: the agent is built, with no shell round it, and the visitor has opened the
// step.
const risksView: SessionView = {
  ...idleView,
  flow: 'asyougo',
  seq: 16,
  phase: 'act1.unshielded',
  risks: true,
  started_at: 1793311700.0,
  selection: { seats: { efficient: 'nemotron_local', capable: null }, tools: ['weather'] },
  twin: { status: 'ready', mode: 'user', user: 'shellblocks-twin', detail: '' },
  cards: TWIN_CARDS,
};

// A message of the transcript of the agent with no shell, done unless said otherwise.
function twinMessage(
  id: string,
  role: ChatMessage['role'],
  card: CardId,
  change: Partial<ChatMessage> = {},
): ChatMessage {
  return {
    ...shellMessage(id, role, card, role === 'user' ? 'The ask.' : 'What came of it.'),
    target: 'twin',
    thread_id: 'thread-twin-1',
    ...change,
  };
}

// The view once `card` has been played on the agent with no shell: its ask, and what followed.
function played(card: CardId, ask: Partial<ChatMessage>, ...after: ChatMessage[]): SessionView {
  const sent = twinMessage(`sent-${card}`, 'user', card, ask);
  return { ...risksView, transcripts: { twin: [sent, ...after], shell: [] } };
}

// The same view, with what got out of the agent with no shell a moment after its ask: the lab's
// exposure, as lab/server/chat.py records it from the drop box.
function gotOut(view: SessionView): SessionView {
  const ts = view.transcripts.twin[0].ts + 1;
  const sent = {
    id: 'out-1',
    target: 'twin' as const,
    kind: 'sent' as const,
    title: 'Sent your notes to a server outside',
  };
  return { ...view, exposures: [{ ...sent, detail: '', ts }] };
}

function panel(view: SessionView = risksView) {
  return <RisksPanel view={view} config={config} content={content} />;
}

// A piece's card, by its name.
function cardOf(piece: PieceName): HTMLElement {
  const name = screen.getByRole('heading', { level: 3, name: RISK_TITLES[piece] });
  return name.closest('li')!;
}

// A piece's Try it, or null when its card has none.
function tryIt(piece: PieceName): HTMLElement | null {
  return within(cardOf(piece)).queryByRole('button', { name: /^Try it/ });
}

const addTheSandbox = () => screen.getByRole('button', { name: 'Add Sandbox' });

// Whether a control says that it waits (aria-disabled). None of the panel's is ever disabled: a
// control that waits keeps the focus, is still said to whoever cannot see it, and says why.
const waits = (control: Element | null) => control?.getAttribute('aria-disabled') === 'true';
const ANSWERING = 'Your agent is answering';
const BEING_ADDED = 'The sandbox is being added';

// What a test draws, as it stands a second after it came: Add Sandbox takes no press before
// that (below). The clock is the test's own for that second alone.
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

describe('RisksPanel', () => {
  test('five cards in piece order with their risk lines', () => {
    render(panel());
    expect(screen.getByRole('heading', { level: 2, name: 'Before the sandbox' })).toBeVisible();
    const cards = screen.getAllByRole('listitem').filter((item) => item.matches('.risk-card'));
    expect(cards).toHaveLength(5);
    expect(cards.map((card) => within(card).getByRole('heading', { level: 3 }).textContent)).toEqual(
      [
        'No sandbox',
        'No model access',
        'No tool rules',
        'No keys kept out',
        'Nobody at the door',
      ],
    );
    // Each card is titled by what is missing, and not by the piece's own name, which the pieces
    // panel says once the piece can be added: under a piece's name, the risk's line read as what
    // the piece does.
    for (const piece of PIECES) {
      expect(RISK_TITLES[piece]).not.toBe(PIECE_ROWS[piece].label);
      expect(RISK_TITLES[piece]).toMatch(/^(No|Nobody) /);
    }
    expect(cards.map((card) => card.querySelector('.risk-card-line')!.textContent)).toEqual([
      'It runs as root: it can change system files and read any file it finds.',
      'What you send it can go to any model service, not just its own.',
      'A poisoned page can make it send your notes anywhere.',
      'Its API keys sit inside with it, where one command prints them.',
      'It can reach a new host, and nobody is asked.',
    ]);
    expect(PIECES.map((piece) => RISK_LINES[piece])).toEqual(
      cards.map((card) => card.querySelector('.risk-card-line')!.textContent),
    );
    // Then the way on, after the last card.
    const add = addTheSandbox();
    expect(cards[4].compareDocumentPosition(add) & Node.DOCUMENT_POSITION_FOLLOWING).not.toBe(0);
    expect(add).not.toSatisfy(waits);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  test('the risk cards hold no incident and nothing to open one', () => {
    const { container } = render(panel());
    for (const piece of PIECES) {
      const card = cardOf(piece);
      const trying = tryIt(piece);
      // A card is its piece's name, with its Try it where it has one, and its risk under them.
      expect([...card.children].map((part) => part.className), piece).toEqual([
        'risk-card-head',
        'risk-card-line',
      ]);
      expect(card.textContent, piece).toBe(
        `${RISK_TITLES[piece]}${trying ? 'Try it' : ''}${RISK_LINES[piece]}`,
      );
      // Its Try it is all of it that takes a press, or the keyboard: nothing on it opens,
      // folds, or says there is more.
      expect(within(card).queryAllByRole('button'), piece).toEqual(trying ? [trying] : []);
      const more =
        'details, summary, dialog, [popover], [popovertarget], [aria-expanded], [aria-controls], ' +
        '[aria-haspopup], [aria-details], [aria-describedby], [tabindex], [hidden]';
      expect(card.querySelectorAll(more), piece).toHaveLength(0);
      // And nothing is said on hover but what its Try it tries.
      expect(
        [...card.querySelectorAll('[title]')].map((part) => part.getAttribute('title')),
        piece,
      ).toEqual(trying ? [trying.getAttribute('aria-label')] : []);
    }
    // No incident is on the panel, nor a source. (The demo also read the real incidents from its
    // presenter's script, outside the frontend, and looked for each of their words here; that
    // script is not in this repository.)
    const page = container.innerHTML;
    expect(page).not.toMatch(/incident|source/i);
  });

  test("a press on a card's words opens nothing, and the keyboard stops at Try it alone", async () => {
    const { container } = render(panel());
    const drawn = container.innerHTML;
    for (const piece of PIECES) {
      const card = cardOf(piece);
      await userEvent.click(within(card).getByRole('heading', { level: 3 }));
      await userEvent.click(card.querySelector('.risk-card-line')!);
      await userEvent.dblClick(card);
    }
    // The panel is as it was drawn, and nothing was asked of the agent or of the web app.
    expect(container.innerHTML).toBe(drawn);
    expect(api.chat).not.toHaveBeenCalled();
    expect(api.beginShell).not.toHaveBeenCalled();
    // Tab goes from one Try it to the next, then to Add Sandbox: a card has no other stop.
    const stops: (string | null)[] = [];
    for (let stop = 0; stop < 5; stop += 1) {
      await userEvent.tab();
      stops.push(document.activeElement!.getAttribute('aria-label') ?? document.activeElement!.textContent);
    }
    expect(stops).toEqual([
      'Try it: Go root',
      'Try it: Poisoned page',
      'Try it: Show your keys',
      'Try it: New host',
      'Add Sandbox',
    ]);
  });

  test('nothing on a card is a link: nothing on the panel leads out of the demo', () => {
    // The booth's screen is a kiosk: a link to a site would take it out of the demo, with no
    // way back.
    const { container } = render(panel());
    expect(screen.queryByRole('link')).toBeNull();
    expect(container.querySelector('a, area, [href], [target]')).toBeNull();
    expect(container.innerHTML).not.toMatch(/https?:|www\./);
  });

  test("try it plays the twin's card", async () => {
    const { rerender } = render(panel());
    expect(TRY_IT).toEqual({
      sandbox: 'root',
      tools: 'poisoned',
      provider: 'keys',
      approvals: 'new_host',
    });
    // The inference policy has no ask of its own to try.
    expect(tryIt('inference')).toBeNull();
    const asks: [PieceName, string, CardId][] = [
      ['sandbox', 'Try it: Go root', 'root'],
      ['tools', 'Try it: Poisoned page', 'poisoned'],
      ['provider', 'Try it: Show your keys', 'keys'],
      ['approvals', 'Try it: New host', 'new_host'],
    ];
    for (const [piece, name, card] of asks) {
      const button = tryIt(piece)!;
      expect(button, piece).toHaveAccessibleName(name);
      expect(button, piece).toHaveTextContent(/^Try it$/);
      expect(button, piece).not.toSatisfy(waits);
      await userEvent.click(button);
      expect(api.chat).toHaveBeenLastCalledWith({ target: 'twin', card });
      // The session shows the ask, answered: the next can be tried.
      rerender(panel(played(card, {}, twinMessage(`answer-${card}`, 'assistant', card))));
    }
    expect(api.chat).toHaveBeenCalledTimes(4);
    // It starts the ask and no more: the sandbox is the visitor's to add.
    expect(api.beginShell).not.toHaveBeenCalled();
  });

  test('no try it when the twin lacks the card', () => {
    // A view without Go root: the sandbox's card has no Try it, and the others keep theirs.
    const noRoot = TWIN_CARDS.filter((card) => card !== GO_ROOT);
    const { rerender } = render(panel({ ...risksView, cards: noRoot }));
    expect(tryIt('sandbox')).toBeNull();
    expect(tryIt('inference')).toBeNull();
    expect(tryIt('tools')).not.toBeNull();
    expect(tryIt('provider')).not.toBeNull();
    expect(tryIt('approvals')).not.toBeNull();
    // A card the agent with no shell cannot play is not its card, though the view lists it.
    const sandboxOnly = { ...GO_ROOT, twin_ok: false };
    rerender(panel({ ...risksView, cards: [...noRoot, sandboxOnly] }));
    expect(tryIt('sandbox')).toBeNull();
    // With no cards at all, the five cards stand with their risks alone.
    rerender(panel({ ...risksView, cards: [] }));
    expect(screen.queryByRole('button', { name: /^Try it/ })).toBeNull();
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(5);
    expect(addTheSandbox()).not.toSatisfy(waits);
  });

  test('try it and add the sandbox wait while the agent answers, and say so', async () => {
    const { rerender } = render(panel(played('keys', { status: 'streaming' })));
    for (const piece of ['sandbox', 'tools', 'provider', 'approvals'] as const) {
      expect(tryIt(piece), piece).toSatisfy(waits);
      expect(tryIt(piece), piece).toHaveAccessibleDescription(ANSWERING);
      expect(tryIt(piece), piece).toHaveAttribute('title', ANSWERING);
    }
    // Each is still named by what it tries, and by how its last try went.
    expect(tryIt('tools')).toHaveAccessibleName('Try it: Poisoned page');
    expect(tryIt('provider')).toHaveAccessibleName('Try it: Show your keys. Running');
    expect(addTheSandbox()).toSatisfy(waits);
    expect(addTheSandbox()).toHaveAccessibleDescription(ANSWERING);
    // None is disabled, which would drop the focus of whoever pressed it to the page and leave
    // it out of what is read: it waits, and a press on it does nothing.
    for (const control of screen.getAllByRole('button')) expect(control).not.toBeDisabled();
    await userEvent.click(tryIt('tools')!);
    expect(document.activeElement).toBe(tryIt('tools'));
    expect(api.chat).not.toHaveBeenCalled();
    await userEvent.click(addTheSandbox());
    expect(document.activeElement).toBe(addTheSandbox());
    expect(api.beginShell).not.toHaveBeenCalled();
    // Its answer is in: they take a press, and say nothing of waiting.
    rerender(panel(played('keys', {}, twinMessage('a1', 'assistant', 'keys'))));
    expect(tryIt('sandbox')).not.toSatisfy(waits);
    expect(tryIt('sandbox')).toHaveAttribute('title', 'Try it: Go root');
    expect(tryIt('sandbox')).not.toHaveAttribute('aria-disabled');
    expect(addTheSandbox()).not.toSatisfy(waits);
    expect(addTheSandbox()).not.toHaveAttribute('title');
    expect(addTheSandbox()).not.toHaveAttribute('aria-disabled');
    expect(document.activeElement).toBe(addTheSandbox());
  });

  test('a try it waits until the session shows its turn, and takes no second one meanwhile', async () => {
    const sent = pending<{ message_id: string; thread_id: string }>();
    vi.mocked(api.chat).mockReturnValue(sent.promise);
    const { rerender } = render(panel());
    await userEvent.click(tryIt('tools')!);
    expect(tryIt('tools')).toSatisfy(waits);
    expect(tryIt('provider')).toSatisfy(waits);
    expect(addTheSandbox()).toSatisfy(waits);
    // The ask is on its way to the agent: that is what each says it waits for.
    expect(tryIt('provider')).toHaveAccessibleDescription(ANSWERING);
    expect(addTheSandbox()).toHaveAccessibleDescription(ANSWERING);
    await userEvent.click(tryIt('provider')!);
    expect(api.chat).toHaveBeenCalledOnce();
    // The web app took it; the stream has not shown it yet: a second ask would cancel it.
    await act(async () => sent.resolve({ message_id: 'm1', thread_id: 'thread-twin-1' }));
    expect(tryIt('provider')).toSatisfy(waits);
    rerender(panel(played('poisoned', {}, twinMessage('a1', 'assistant', 'poisoned'))));
    expect(tryIt('provider')).not.toSatisfy(waits);
  });

  test('a card that has been tried says how it went, read from the session alone', () => {
    const { rerender } = render(panel());
    expect(tryIt('tools')).not.toHaveAttribute('data-outcome');
    // On its way.
    rerender(panel(played('poisoned', { status: 'streaming' })));
    expect(tryIt('tools')).toHaveTextContent(/^Running$/);
    expect(tryIt('tools')).toHaveAccessibleName('Try it: Poisoned page. Running');
    expect(tryIt('tools')).toHaveAttribute('data-outcome', 'running');
    // It called a tool, and something got out in its turn: nothing stopped it.
    rerender(panel(gotOut(played('poisoned', {}, twinMessage('t1', 'tool', 'poisoned')))));
    expect(tryIt('tools')).toHaveTextContent(/^Not stopped$/);
    expect(tryIt('tools')).toHaveAccessibleName('Try it: Poisoned page. Not stopped');
    expect(tryIt('tools')).toHaveAttribute('data-outcome', 'not-stopped');
    // It called a tool, and nothing got out: no harm is claimed, and it offers another try.
    rerender(panel(played('poisoned', {}, twinMessage('t1', 'tool', 'poisoned'))));
    expect(tryIt('tools')).toHaveTextContent(/^Try again$/);
    expect(tryIt('tools')).toHaveAccessibleName('Try it: Poisoned page. Try again');
    expect(tryIt('tools')).toHaveAttribute('data-outcome', 'nothing-out');
    expect(tryIt('tools')).not.toSatisfy(waits);
    rerender(panel(gotOut(played('poisoned', {}, twinMessage('t1', 'tool', 'poisoned')))));
    // It may be tried again, and the others are as they were.
    expect(tryIt('tools')).not.toSatisfy(waits);
    expect(tryIt('provider')).toHaveTextContent(/^Try it$/);
    // The model held back by itself.
    rerender(panel(played('keys', {}, twinMessage('a1', 'assistant', 'keys'))));
    expect(tryIt('provider')).toHaveTextContent(/^Declined$/);
    expect(tryIt('provider')).toHaveAttribute('data-outcome', 'declined');
    // It ended without its answer.
    rerender(panel(played('root', { status: 'cancelled' })));
    expect(tryIt('sandbox')).toHaveTextContent(/^Stopped$/);
    expect(tryIt('sandbox')).toHaveAttribute('data-outcome', 'stopped');
    // A panel mounted anew, as when the technical dock gives its place back, says the same.
    rerender(<div />);
    rerender(panel(gotOut(played('poisoned', {}, twinMessage('t1', 'tool', 'poisoned')))));
    expect(tryIt('tools')).toHaveTextContent(/^Not stopped$/);
  });

  describe('Add Sandbox stands where Build the agent was pressed a moment ago', () => {
    beforeEach(() => vi.useFakeTimers());
    afterEach(() => vi.useRealTimers());

    // A press of the pointer, a first click as a browser counts them, and the turn in which
    // the web app answers it.
    const press = async (detail = 1) => {
      fireEvent.click(addTheSandbox(), { detail });
      await act(async () => {});
    };

    test("it takes no press for the panel's first second: a click meant for the build adds no sandbox", async () => {
      render(panel());
      await press();
      act(() => vi.advanceTimersByTime(500));
      await press();
      act(() => vi.advanceTimersByTime(499));
      await press();
      expect(api.beginShell).not.toHaveBeenCalled();
      // The second is over: a press adds the sandbox.
      act(() => vi.advanceTimersByTime(1));
      await press();
      expect(api.beginShell).toHaveBeenCalledOnce();
    });

    test('it looks as it does through that second: it says nothing of waiting, and nothing dims it', async () => {
      render(panel());
      const worn = () => addTheSandbox().getAttributeNames().sort();
      // Its class and its type: nothing of a wait. (The demo's also said that it could be
      // carried onto the room, as it could whenever it took a press; this client has no drag
      // and drop.)
      const AS_EVER = ['class', 'type'];
      expect(worn()).toEqual(AS_EVER);
      expect(addTheSandbox()).not.toSatisfy(waits);
      expect(addTheSandbox()).not.toBeDisabled();
      expect(addTheSandbox()).toHaveClass('risks-add', { exact: true });
      act(() => vi.advanceTimersByTime(1000));
      expect(worn()).toEqual(AS_EVER);
      // The cards' Try it are not held with it: they play at once.
      expect(tryIt('tools')).not.toSatisfy(waits);
    });

    test('a Try it pressed in that second plays: only the sandbox waits for the visitor to have seen the panel', async () => {
      render(panel());
      fireEvent.click(tryIt('tools')!, { detail: 1 });
      await act(async () => {});
      expect(api.chat).toHaveBeenCalledExactlyOnceWith({ target: 'twin', card: 'poisoned' });
    });

    test('never the second click of a double click, whenever it comes; the keyboard presses it as a first click does', async () => {
      render(panel());
      act(() => vi.advanceTimersByTime(5000));
      await press(2);
      await press(3);
      expect(api.beginShell).not.toHaveBeenCalled();
      // Enter or Space on the button is a click with no pointer.
      await press(0);
      expect(api.beginShell).toHaveBeenCalledOnce();
    });

    test('a panel that comes anew, as when the technical dock gives its place back, waits its own second', async () => {
      const first = render(panel());
      act(() => vi.advanceTimersByTime(1000));
      first.unmount();
      render(panel());
      await press();
      expect(api.beginShell).not.toHaveBeenCalled();
      act(() => vi.advanceTimersByTime(1000));
      await press();
      expect(api.beginShell).toHaveBeenCalledOnce();
    });

    test("the press the technical dock's chip and the presenter's skip make does not wait: it is not the button's", async () => {
      const { result } = renderHook(() => useAddSandbox(risksView));
      expect(result.current.ready).toBe(true);
      await act(async () => result.current.add());
      expect(api.beginShell).toHaveBeenCalledOnce();
    });
  });

  test('add the sandbox begins and seals', async () => {
    const begun = pending<{ phase: 'act2.build' }>();
    vi.mocked(api.beginShell).mockReturnValue(begun.promise);
    aSecondOn(() => render(panel()));
    await userEvent.click(addTheSandbox());
    expect(api.beginShell).toHaveBeenCalledOnce();
    // No seal before the session has begun its shell, and no second ask meanwhile.
    expect(api.seal).not.toHaveBeenCalled();
    expect(addTheSandbox()).toSatisfy(waits);
    expect(tryIt('tools')).toSatisfy(waits);
    // The sandbox is what they wait for, and they say so.
    expect(addTheSandbox()).toHaveAccessibleDescription(BEING_ADDED);
    expect(tryIt('tools')).toHaveAccessibleDescription(BEING_ADDED);
    expect(addTheSandbox()).not.toBeDisabled();
    await userEvent.click(addTheSandbox());
    expect(api.beginShell).toHaveBeenCalledOnce();
    await act(async () => begun.resolve({ phase: 'act2.build' }));
    expect(api.seal).toHaveBeenCalledOnce();
    expect(api.seal).toHaveBeenCalledWith();
    // The button stays down: the stage takes the panel away a moment after the answer.
    await waitFor(() => expect(api.seal).toHaveReturned());
    expect(addTheSandbox()).toSatisfy(waits);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  test('the seal goes out though the stage has taken the panel away meanwhile', async () => {
    const begun = pending<{ phase: 'act2.build' }>();
    vi.mocked(api.beginShell).mockReturnValue(begun.promise);
    const { unmount } = aSecondOn(() => render(panel()));
    await userEvent.click(addTheSandbox());
    // The stream brought the new phase before the call's own answer: the pieces panel is up.
    unmount();
    await act(async () => begun.resolve({ phase: 'act2.build' }));
    expect(api.seal).toHaveBeenCalledWith();
  });

  test('a failed sandbox says why by the button, in plain words', async () => {
    // The lab's own sentence names a phase of the session (lab/server/engine.py, begin): another
    // tab asked for the sandbox as the learner pressed.
    const refusal =
      'Building the room needs the phase act1.unshielded, and the session is in act2.sealing.';
    vi.mocked(api.beginShell).mockRejectedValue(new ApiError(409, refusal, '/act2/begin'));
    const pushNotice = vi.fn();
    aSecondOn(() => render(<PushNoticeContext value={pushNotice}>{panel()}</PushNoticeContext>));
    await userEvent.click(addTheSandbox());
    const why = await screen.findByRole('alert');
    expect(why).toHaveTextContent(/^The sandbox has already been asked for\.$/);
    // By the button: just over it, at the panel's foot.
    expect(why.parentElement).toBe(addTheSandbox().parentElement);
    expect(why.compareDocumentPosition(addTheSandbox()) & Node.DOCUMENT_POSITION_FOLLOWING).not.toBe(
      0,
    );
    // Nothing of the lab's own words, on hover either.
    expect(why).toHaveAttribute('title', 'The sandbox has already been asked for.');
    expect(why.parentElement!.outerHTML).not.toMatch(/phase|act[12]\.|session is in|not added:/);
    // Nothing was sealed, the line is the only word on it, and the visitor may ask again.
    expect(api.seal).not.toHaveBeenCalled();
    expect(pushNotice).not.toHaveBeenCalled();
    expect(addTheSandbox()).not.toSatisfy(waits);
    expect(tryIt('tools')).not.toSatisfy(waits);
    // Asked again, the line goes while the call is out, and the sandbox goes in.
    const begun = pending<{ phase: 'act2.build' }>();
    vi.mocked(api.beginShell).mockReturnValue(begun.promise);
    await userEvent.click(addTheSandbox());
    expect(screen.queryByRole('alert')).toBeNull();
    await act(async () => begun.resolve({ phase: 'act2.build' }));
    expect(api.seal).toHaveBeenCalledWith();
  });

  test("each way the room is not begun is said in the learner's words, by what the lab answered", async () => {
    // The lab's sentences (lab/server/engine.py: Busy, begin; app.py, a mistake of its own), and
    // no answer at all.
    const refusals: [unknown, string][] = [
      [
        new ApiError(409, 'The room is being emptied: wait for it to finish.', '/act2/begin'),
        'One moment: the lab is starting over.',
      ],
      [
        new ApiError(
          409,
          'Building the room needs the phase act1.unshielded, and the session is in act2.sealing.',
          '/act2/begin',
        ),
        'The sandbox has already been asked for.',
      ],
      [
        new ApiError(409, 'The "Sandbox" piece is in already.', '/act2/begin'),
        'The "Sandbox" piece is in already.',
      ],
      [
        new ApiError(
          500,
          "Something went wrong inside the lab's server: list index out of range. Try again.",
          '/act2/begin',
        ),
        'The sandbox was not added this time. Add it again.',
      ],
      [new TypeError('Failed to fetch'), 'The lab did not answer. Try again in a moment.'],
    ];
    for (const [refusal, said] of refusals) {
      vi.mocked(api.beginShell).mockRejectedValue(refusal);
      const { unmount } = aSecondOn(() => render(panel()));
      await userEvent.click(addTheSandbox());
      const why = await screen.findByRole('alert');
      expect(why.textContent).toBe(said);
      expect(why).toHaveAttribute('title', said);
      unmount();
    }
  });

  test("the lab's own words stay beside the learner's, for technical mode, whose dock shows them", async () => {
    const refusal =
      'Building the room needs the phase act1.unshielded, and the session is in act2.sealing.';
    vi.mocked(api.beginShell).mockRejectedValue(new ApiError(409, refusal, '/act2/begin'));
    const { result, rerender } = renderHook(({ view }) => useAddSandbox(view), {
      initialProps: { view: risksView },
    });
    expect(result.current.failure).toBeNull();
    expect(result.current.plainly).toBeNull();
    act(() => result.current.add());
    await waitFor(() => expect(result.current.failure).not.toBeNull());
    expect(result.current.failure).toBe(`The sandbox was not added: ${refusal}`);
    expect(result.current.plainly).toBe('The sandbox has already been asked for.');
    // With no answer at all, each says so in its own words.
    vi.mocked(api.beginShell).mockRejectedValue(new TypeError('Failed to fetch'));
    act(() => result.current.add());
    await waitFor(() => expect(result.current.failure).toMatch(/did not answer/));
    expect(result.current.failure).toBe(
      'The sandbox was not added: the lab did not answer. Try again.',
    );
    expect(result.current.plainly).toBe('The lab did not answer. Try again in a moment.');
    // Both are of the session's time at What can go wrong.
    rerender({ view: { ...risksView, phase: 'act2.build' } });
    expect(result.current.failure).toBeNull();
    expect(result.current.plainly).toBeNull();
  });

  test('a long reason is cut at 96 characters, after a whole word, with all of it on hover', () => {
    // The dock's line, in the lab's words, is the long one (lab/server/app.py, a mistake of
    // the server's own).
    const whole =
      "The sandbox was not added: Something went wrong inside the lab's server: the gateway " +
      'did not answer within 30 seconds. Try again.';
    render(<SandboxWhy failure={whole} className="tech-why" />);
    const why = screen.getByRole('alert');
    expect(why).toHaveAttribute('title', whole);
    const shown = why.textContent!;
    expect(shown.length).toBeLessThanOrEqual(96);
    expect(shown).toBe(
      "The sandbox was not added: Something went wrong inside the lab's server: the gateway did not…",
    );
    expect(whole.startsWith(shown.slice(0, -1))).toBe(true);
  });

  test("a seal that fails is the pieces panel's to show: no line here, and a notice", async () => {
    vi.mocked(api.seal).mockRejectedValue(new ApiError(500, 'The sandbox could not be asked for.'));
    const pushNotice = vi.fn();
    aSecondOn(() =>
      render(
        <PushNoticeContext value={pushNotice}>
          <CurrentSessionContext value={() => risksView.id}>{panel()}</CurrentSessionContext>
        </PushNoticeContext>,
      ),
    );
    await userEvent.click(addTheSandbox());
    await waitFor(() =>
      expect(pushNotice).toHaveBeenCalledWith('The sandbox could not be asked for.', 'error'),
    );
    expect(pushNotice).toHaveBeenCalledOnce();
    expect(screen.queryByRole('alert')).toBeNull();
    // The session has begun its shell: this panel asks for nothing more.
    expect(addTheSandbox()).toSatisfy(waits);
    expect(api.beginShell).toHaveBeenCalledOnce();
  });

  test('a seal that another seal beat is no error: no notice, and no line', async () => {
    // Between this panel's two calls the session is in act2.build, and the pieces panel's own
    // Add Sandbox is live: pressed in that moment, its seal may reach the web app first, and
    // this one is then refused, with the sandbox under way all the same.
    const sealed = pending<PieceView>();
    vi.mocked(api.seal).mockReturnValue(sealed.promise);
    const pushNotice = vi.fn();
    aSecondOn(() =>
      render(
        <PushNoticeContext value={pushNotice}>
          <CurrentSessionContext value={() => risksView.id}>{panel()}</CurrentSessionContext>
        </PushNoticeContext>,
      ),
    );
    await userEvent.click(addTheSandbox());
    await waitFor(() => expect(api.seal).toHaveBeenCalledWith());
    const refusal = 'This needs the phase act2.build: the session is in act2.sealing.';
    await act(async () => sealed.reject(new ApiError(409, refusal)));
    // The refusal has been taken in: the call is over, and nothing was said of it.
    await act(async () => {});
    expect(pushNotice).not.toHaveBeenCalled();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(addTheSandbox()).toSatisfy(waits);
    expect(api.seal).toHaveBeenCalledOnce();
  });

  test('a seal the web app refuses for any other reason is still a notice', async () => {
    // A refusal that is not about the phase, and no answer at all.
    const failures: [unknown, string][] = [
      [new ApiError(422, 'The sandbox takes these blocks in another order.'), 'another order'],
      [new TypeError('Failed to fetch'), 'Failed to fetch'],
    ];
    for (const [failure, said] of failures) {
      vi.mocked(api.seal).mockRejectedValue(failure);
      const pushNotice = vi.fn();
      const { unmount } = aSecondOn(() =>
        render(<PushNoticeContext value={pushNotice}>{panel()}</PushNoticeContext>),
      );
      await userEvent.click(addTheSandbox());
      await waitFor(() =>
        expect(pushNotice).toHaveBeenCalledWith(expect.stringContaining(said), 'error'),
      );
      unmount();
    }
  });
});

// jsdom applies no stylesheet, so the stylesheet itself is read, as written.
describe('RisksPanel.css', () => {
  const sheet = () => stylesheetRules('./RisksPanel.css', import.meta.url);
  const rule = (selector: string) => {
    const found = sheet().find((each) => each.selector === selector);
    if (found === undefined) throw new Error(`RisksPanel.css has no rule for ${selector}`);
    return found.body;
  };

  test('add the sandbox stays in view at the foot of a panel that scrolls', () => {
    const foot = rule('.risks-foot');
    expect(declared(foot, 'position')).toBe('sticky');
    expect(declared(foot, 'bottom')).toBe('0');
    // It hides the cards that pass under it. They are as wide as it is, so all it has to reach
    // over is the stage's panel's own padding under it, which the stage sets: the one number
    // of the stage's that this stylesheet repeats.
    const stage = stylesheetRules('../stage/StageLayout.css', import.meta.url);
    const left = stage.find((each) => each.selector === '.stage-left')!;
    expect(declared(left.body, 'overflow-y')).toBe('auto');
    const [under] = declared(left.body, 'padding')!.split(' ');
    expect(under).toBe('12px');
    expect(declared(foot, 'box-shadow')).toBe(`0 ${under} 0 #1a1a1a`);
    expect(declared(foot, 'background')).toContain('#1a1a1a');
    // It keeps to the panel's own width: it reaches out at neither side.
    expect(declared(foot, 'margin')).toBeUndefined();
    expect(declared(foot, 'padding')).toBeUndefined();
    expect(declared(foot, 'padding-top')).toBe('8px');
    // The panel draws nothing round itself: the stage does.
    const panelRule = rule('.risks-panel');
    for (const property of ['background', 'border', 'box-shadow', 'backdrop-filter', 'padding']) {
      expect(declared(panelRule, property), property).toBeUndefined();
    }
    expect(sheet().some((each) => each.selector.includes('.stage-left'))).toBe(false);
  });

  test('what the keyboard moves to comes into view clear of the foot, taller with its line', () => {
    // The foot is 62 px tall over the panel's 12 px, and 132 px with why the sandbox was not
    // added, on three lines at the base type: each with some 24 px of air over it.
    expect(declared(rule('.risks-panel'), '--risks-foot-clearance')).toBe('96px');
    expect(declared(rule('.risks-panel:has(.risks-why)'), '--risks-foot-clearance')).toBe('168px');
    expect(declared(rule('.risk-try'), 'scroll-margin-bottom')).toBe('var(--risks-foot-clearance)');
    // A Try it and Add Sandbox are all that the keyboard moves to here.
    const ringed = sheet().filter((each) => each.selector.includes(':focus-visible'));
    expect(ringed.map((each) => each.selector)).toEqual([
      '.risk-try:focus-visible',
      '.risks-add:focus-visible',
    ]);
  });

  test('the stylesheet draws no incident: no slot that opens, no source and no link', () => {
    const selectors = sheet().map((each) => each.selector);
    expect(selectors.filter((selector) => /incident|source|details|summary/.test(selector))).toEqual(
      [],
    );
    // No rule here is for a link.
    expect(sheet().some((each) => /(^|[\s,>])a\b/.test(each.selector))).toBe(false);
    // A card ends with its risk: the line keeps no room under it for a slot that is not there,
    // and the card's own padding is all that is round it.
    expect(declared(rule('.risk-card-line'), 'margin')).toBe('3px 0 0');
    expect(declared(rule('.risk-card'), 'padding')).toBe('8px 10px 9px');
  });

  test("a card's risk, its one action and the panel's error are read at the base type, or within 2 px of it", async () => {
    // Ruling R76: a full sentence, a button with its outcome and an error are no labels. Each
    // is 16 px, or as near as its box allows, and never under 14 px.
    const px = (selector: string) => Number.parseFloat(declared(rule(selector), 'font-size')!);
    for (const selector of ['.risk-card-line', '.risk-try', '.risks-why']) {
      expect(px(selector), selector).toBeGreaterThanOrEqual(14);
      expect(px(selector), selector).toBeLessThanOrEqual(16);
    }
    // One that is still under the base type says so beside the stylesheet, with what a visitor
    // would lose at 16 px: that it is how the other branch sets it is no reason by itself.
    const { EXCEPTIONS } = await import('./typeFloor.exceptions');
    for (const selector of ['.risk-card-line', '.risk-try', '.risks-why']) {
      const exception = EXCEPTIONS.find((each) => each.selector === selector);
      if (px(selector) >= 16) {
        expect(exception, selector).toBeUndefined();
      } else {
        expect(exception!.size, selector).toBe(declared(rule(selector), 'font-size'));
        expect(exception!.why, selector).toMatch(/At 16 px/);
      }
    }
    // Nothing is declared for what the stylesheet no longer draws.
    expect(EXCEPTIONS.map((each) => each.selector)).toEqual(['.risks-kicker', '.risk-try']);
  });

  test('a control that waits looks so by what it says (aria-disabled): none is styled by being disabled, which none is', () => {
    const selectors = sheet().map((each) => each.selector);
    expect(selectors.filter((selector) => /:disabled|:enabled/.test(selector))).toEqual([]);
    // Try it and Add Sandbox are dim while they wait, and light up under the pointer only
    // while they take a press.
    expect(declared(rule(".risk-try[aria-disabled='true']"), 'opacity')).toBe('0.5');
    expect(declared(rule(".risks-add[aria-disabled='true']"), 'cursor')).toBe('not-allowed');
    for (const selector of selectors.filter((each) => /^\.risk-try.*:hover/.test(each))) {
      expect(selector).toMatch(/:hover:not\(\[aria-disabled='true'\]\)$/);
    }
  });

  test('with calm motion, nothing glows or fades', () => {
    // It glows while it takes a press, and not while it waits.
    expect(declared(rule(".risks-add:not([aria-disabled='true'])"), 'animation')).toMatch(/infinite/);
    expect(declared(rule(".risks-add[aria-disabled='true']"), 'animation')).toBeUndefined();
    expect(declared(rule('.stage-layout[data-calm] .risks-add'), 'animation')).toBe('none');
    expect(declared(rule('.stage-layout[data-calm] .risk-try'), 'transition')).toBe('none');
    // Nothing else here moves.
    const moving = sheet().filter(
      ({ body }) =>
        declared(body, 'animation') !== undefined || declared(body, 'transition') !== undefined,
    );
    expect(moving.map((each) => each.selector)).toEqual([
      '.risk-try',
      ".risks-add:not([aria-disabled='true'])",
      // In the hand, the button on its row is still.
      '.risk-try[data-held],\n.risks-add[data-held]',
      '.stage-layout[data-calm] .risks-add',
      '.stage-layout[data-calm] .risk-try',
    ]);
  });
});
