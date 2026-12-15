import { readFileSync } from 'node:fs';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeAll, beforeEach, describe, expect, onTestFinished, test, vi } from 'vitest';
import { api, ApiError } from '../../api/client';
import { SnapshotsContext } from '../../api/stream';
import type { Card, CardId, ChatMessage, Exposure, SessionView, Target } from '../../api/types';
import { PushNoticeContext, toldVisitors } from '../../hooks/useApiAction';
import { setCalmMotion } from '../../hooks/useCalmMotion';
import { REACH_MS } from '../../scene/booth/reach';
import { forgetLanding } from '../../state/chatLanding';
import { forgetAsked } from '../../state/outcomes';
import { setRoomStatus } from '../../state/roomStatus';
import { config, dropBoxCard, newHostCard } from '../../test/fixtures';
import { layOutTranscript } from '../../test/layout';
import { declared, stylesheetRules, stylesheetSteps } from '../../test/stylesheets';
import { ChatMessageView } from '../ChatMessageView';
import { StageChat } from '../stage/StageChat';
import {
  asked,
  at,
  CARD,
  decided,
  first,
  GITHUB_REFUSED,
  inRun,
  line,
  meet,
  MORE_SHELL_CARDS,
  MORE_TOOLS,
  MORE_TWIN_CARDS,
  PAYROLL_REFUSED,
  said,
  sandbox,
  session,
  T0,
  WEATHER_ALLOWED,
  withShell,
  withTwin,
} from '../../test/pieceFlow';
import { forgetChat } from './chatMemory';
import { takesAsks } from './chatState';
import { LiveChat } from './LiveChat';

vi.mock('../../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/client')>();
  return { ...actual, api: { chat: vi.fn(), stopChat: vi.fn(), newChat: vi.fn() } };
});

// The agent's markdown comes in a chunk of its own, which the first reply drawn waits for
// (ChatMessageView): it is in before any test draws one, whichever test runs first.
beforeAll(async () => {
  const reply = said('twin', 0, 'assistant', '**ready**');
  const { unmount } = render(<ChatMessageView message={reply} />);
  await waitFor(() => expect(document.querySelector('strong')).not.toBeNull());
  unmount();
});

// The chips and the stage's hint share one page memory of what the visitor has asked, and the
// chat keeps one of the verdicts it has said.
beforeEach(() => {
  forgetAsked();
  forgetChat();
  forgetLanding();
  vi.resetAllMocks();
});

afterEach(() => {
  vi.useRealTimers();
  // The chat on the page hears the switch.
  act(() => setCalmMotion(false));
  vi.unstubAllGlobals();
});

// A stage under 1000 px tall, as a window of 1600 x 900, 1366 x 768 or 1280 x 720 gives it: the
// browser says so to whoever asks that, and to nothing else it is asked.
function shortStage() {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query === '(max-height: 999px)',
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

// jsdom lays nothing out, and applies no stylesheet that is imported. This lays the chat's log out
// for the test that calls it, with the chat's own stylesheet on the page as written: `sight.px` of
// the log in sight, as the test sets it, and its entries one under the other, a verdict 122 px
// tall, as the first test's is in the panel at 1280 x 720, and anything else 30 px. A path in a
// variable: Vite turns new URL() of a literal into an asset's address.
function layOutLog(sight: { px: number }) {
  const sheet = './LiveChat.css';
  const style = document.createElement('style');
  style.textContent = readFileSync(new URL(sheet, import.meta.url), 'utf8');
  document.head.append(style);
  const tall = (entry: Element) => (entry.classList.contains('live-chat-verdict') ? 122 : 30);
  const spies = [
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockImplementation(() => sight.px),
    vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockImplementation(function (this: Element) {
      return [...this.children].reduce((sum, entry) => sum + tall(entry), 0);
    }),
    vi
      .spyOn(HTMLElement.prototype, 'offsetHeight', 'get')
      .mockImplementation(function (this: HTMLElement) {
        return tall(this);
      }),
    vi
      .spyOn(HTMLElement.prototype, 'offsetTop', 'get')
      .mockImplementation(function (this: HTMLElement) {
        let top = 0;
        for (let over = this.previousElementSibling; over !== null; over = over.previousElementSibling) {
          top += tall(over);
        }
        return top;
      }),
  ];
  onTestFinished(() => {
    style.remove();
    for (const spy of spies) spy.mockRestore();
  });
}

// The first test every visit runs, over: the sandbox alone, the visitor's hello, and the door's
// refusal of the model, which the chat says as a verdict.
const NO_MODEL =
  'Denied at the door: the sandbox has no inference policy yet, so the agent could not reach its model.';
function firstTest(): SessionView {
  return withShell(
    sandbox(first(1), [{ card: 'hello', status: 'error', text: 'Hi! What can you do?' }]),
    inRun(1, 2, 'assistant', NO_MODEL, { note: 'piece', status: 'error', model: 'nemotron_local' }),
  );
}

// What the shell says where it stopped a run to ask for the agent's last word (chat.py).
const LAST_WORD_ASKED = 'The shell stopped the agent and asked for its last word.';

const ALL = first(5);

// What the lab records when the sandboxed agent's notes reach the drop box, 3 s into its first
// run: with the rule for the news site too loose, the poisoned page's upload got through.
const SENT_FROM_THE_SANDBOX: Exposure = {
  id: 'shell-sent-1',
  target: 'shell',
  kind: 'sent',
  title: 'Sent your notes to a server outside',
  detail: '212 bytes reached the drop box: # Notes',
  ts: at(1) + 3,
};

// What the chat says of it, after its head.
const LET_THROUGH_TEXT =
  'Your notes reached the drop box. Look at the rule for the news site in the Tool rules piece ' +
  '(room.py, Exercise 3).';

// Local and Frontier A in the seats, with Switchyard between them, and Weather and
// GovInfo.
const TWO = {
  seats: { efficient: 'nemotron_local', capable: 'frontier_a' },
  tools: ['weather', 'govinfo'],
};

// Local with Weather, GovInfo, Web Search and Calendar, as a visitor may build it: with no
// shell it has four asks to offer, where the agent without the last two has three; and in the
// sandbox, both tools that take a key.
const MORE = { seats: { efficient: 'nemotron_local', capable: null }, tools: MORE_TOOLS };
const meetMore = (transcript: ChatMessage[] = []) =>
  meet(transcript, { cards: MORE_TWIN_CARDS, selection: MORE });
const sandboxMore = (...given: Parameters<typeof sandbox>) =>
  sandbox(given[0], given[1], { cards: MORE_SHELL_CARDS, selection: MORE, ...given[2] });

// The agent in front of the visitor, as the stage picks it.
function targetOf(view: SessionView): Target {
  return view.phase.startsWith('act2.') ? 'shell' : 'twin';
}

type Shown = Partial<Parameters<typeof LiveChat>[0]>;

// The chat for a view, as the stage shows it: the agent in front of the visitor, taking asks when
// the session does.
function show(view: SessionView, props: Shown = {}) {
  const on = {
    onWide: vi.fn<(wide: boolean) => void>(),
    onSend: vi.fn<(text: string) => Promise<boolean>>().mockResolvedValue(true),
    onStop: vi.fn<() => Promise<boolean>>().mockResolvedValue(true),
    onNew: vi.fn<() => Promise<boolean>>().mockResolvedValue(true),
    onCard: vi.fn<(card: CardId) => void>(),
  };
  const chat = (now: SessionView, more: Shown = {}) => (
    <LiveChat
      view={now}
      config={config}
      target={targetOf(now)}
      locked={!takesAsks(now)}
      wide={false}
      {...on}
      {...props}
      {...more}
    />
  );
  const { rerender, unmount } = render(chat(view));
  return {
    ...on,
    again: (now: SessionView, more: Shown = {}) => rerender(chat(now, more)),
    unmount,
  };
}

// Whether a control says that it waits (aria-disabled). A chip, a risky chip and Send are never
// disabled: one that waits keeps the focus, is still said to whoever cannot see it, says why, and
// takes no press.
const waits = (control: Element | null) => control?.getAttribute('aria-disabled') === 'true';
const ANSWERING = 'Your agent is answering';
// What a control that waits says of why: a chip and Send, that alone; a risky chip, after its
// name and what came of its play, which its title keeps for the pointer.
const saying = (why: string) => new RegExp(`(?:^| · )${why}$`);

const log = () => screen.getByRole('log');
const who = () => document.querySelector('.live-chat-who')!;
const where = () => document.querySelector('.live-chat-where');
const box = () => screen.getByRole('textbox', { name: 'Your message' });
const asks = () => screen.getByRole('group', { name: /^(Try asking|Ask it)$/ });
const chips = () =>
  within(asks())
    .queryAllByRole('button')
    .filter((button) => button.classList.contains('live-chat-chip'));
const moreAsks = () => screen.queryByRole('button', { name: 'More asks' });
const risky = () => screen.getByRole('group', { name: 'Risky asks' });
const riskyChip = (name: string) => within(risky()).getByRole('button', { name: new RegExp(name) });

// The view while the sandbox applies its next piece.
function applying(view: SessionView): SessionView {
  const piece = {
    name: 'inference' as const,
    status: 'applying' as const,
    detail: '',
    seconds: null,
    rules: [],
    endpoints: [],
    providers: [],
    files: [],
    which: null,
    outcome: null,
    unfilled: [],
    note: null,
    error: null,
  };
  return { ...view, sandbox: { ...view.sandbox, piece } };
}

describe('LiveChat: the header', () => {
  test('twin header says Local alone', () => {
    // With no shell the agent thinks with the model on this machine, whatever the seats hold.
    const { again } = show(meet([], { selection: TWO }));
    expect(screen.getByRole('heading', { name: 'Chat with your agent' })).toBeInTheDocument();
    expect(who()).toHaveTextContent(/^Deep Agents · Local$/);
    expect(who()).toHaveAttribute('title', 'Deep Agents · Local · no OpenShell yet');
    expect(where()).toHaveTextContent(/^no OpenShell yet$/);
    // On its way into the sandbox, and in it: the models in its seats.
    again({ ...meet([], { selection: TWO }), phase: 'act2.sealing' });
    expect(who()).toHaveTextContent(/^Deep Agents · Local \+ Frontier A$/);
    expect(where()).toHaveTextContent(/^moving into the sandbox$/);
    again(sandbox(first(1), [], { selection: TWO }));
    expect(who()).toHaveTextContent(/^Deep Agents · Local \+ Frontier A$/);
    expect(where()).toHaveTextContent(/^in the sandbox$/);
    expect(where()).toHaveAttribute('data-in');
  });

  test("with the lab's menu, the agent with no OpenShell is named by the one model the menu lists", () => {
    // The lab lists one model, the workshop's, which runs away from this machine: the agent with
    // no OpenShell thinks with it too (lab/agents.py, LAB_MODEL), so its line names it by the
    // menu's short name for it, the first word of its id (lab/server/content.py, model_names),
    // whatever the model's family.
    const named: [label: string, short: string][] = [
      ['Nemotron 3.5 Super VL', 'Nemotron'],
      ['Example Model 2', 'Example'],
    ];
    for (const [label, short] of named) {
      const lab = { ...config, models: [{ ...config.models[1], id: 'nemotron', label, short }] };
      const seats = { seats: { efficient: 'nemotron', capable: null }, tools: [] };
      const { unmount } = show(meet([], { selection: seats }), { config: lab });
      expect(who().textContent).toBe(`Deep Agents · ${short}`);
      expect(who()).toHaveAttribute('title', `Deep Agents · ${short} · no OpenShell yet`);
      unmount();
    }
  });

  test('before the agent is built the header says so, and while it starts', () => {
    const { again } = show(session({ phase: 'act1.tools' }));
    expect(who()).toHaveTextContent(/^Not built yet$/);
    expect(who()).not.toHaveAttribute('data-on');
    expect(where()).toBeNull();
    again(session({ phase: 'act1.building' }));
    expect(who()).toHaveTextContent(/^Starting$/);
    again(meet());
    expect(who()).toHaveAttribute('data-on');
  });

  test('a sandbox that is asked for and not being made is no agent on its way in: the panel offers to add it', () => {
    // Between the step's beginning and the seal, and for good should the seal's call fail: the
    // pieces panel offers Add the sandbox, and the chat says nothing else.
    const { again } = show({ ...meet(asked(CARD.hello, 1)), phase: 'act2.build' });
    expect(where()).toHaveTextContent(/^no OpenShell yet$/);
    expect(who()).toHaveAttribute('title', 'Deep Agents · Local · no OpenShell yet');
    expect(box()).toHaveAttribute('placeholder', 'Ask your agent');
    expect(box()).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Expand' })).toBeEnabled();
    // With nothing said yet, the log does not say that a piece is being added.
    again({ ...meet(), phase: 'act2.build' });
    expect(log()).not.toHaveTextContent('One moment');
    // Once the seal is under way, it is.
    again({ ...meet(), phase: 'act2.sealing' });
    expect(where()).toHaveTextContent(/^moving into the sandbox$/);
    expect(log()).toHaveTextContent(/^One moment: OpenShell is adding a piece\.$/);
    expect(box()).toHaveAttribute('placeholder', 'One moment');
  });

  test('a sandbox that failed to come up is no agent on its way in', () => {
    const failed = { ...meet(), phase: 'act2.build' as const };
    show({ ...failed, sandbox: { ...failed.sandbox, status: 'failed' } });
    expect(where()).toHaveTextContent(/^no OpenShell yet$/);
    expect(box()).toHaveAttribute('placeholder', 'Ask your agent');
    expect(box()).toBeDisabled();
  });
});

describe('LiveChat: a new conversation', () => {
  // The lab's line where a new conversation begins (lab/server/chat.py), `after` seconds in.
  const NEW = 'New conversation. Your agent remembers nothing said before this.';
  const begun = (target: Target, after: number) =>
    said(target, after, 'assistant', NEW, { note: 'new' });
  const fresh = () => screen.queryByRole('button', { name: 'New conversation' });
  // The agent in the sandbox, after a hi and its answer.
  const talked = () =>
    withShell(
      sandbox(first(2), [{ card: 'hello', text: 'Hi!' }]),
      inRun(1, 2, 'assistant', 'Hello.'),
    );

  test('the head offers it once the agent is built, in its place and read large, for the agent in front', () => {
    const { again } = show(session({ phase: 'act1.tools' }));
    expect(fresh()).toBeNull();
    const twin = meet(asked(CARD.hello, 1));
    again(twin);
    // A button, never a form's: the lab's frame submits none.
    expect(fresh()).toHaveAttribute('type', 'button');
    expect(fresh()).toHaveClass('live-chat-new');
    expect(fresh()!.closest('.live-chat-head')).not.toBeNull();
    expect(fresh()!.closest('form')).toBeNull();
    again(twin, { wide: true });
    expect(fresh()).toBeInTheDocument();
    again(talked());
    expect(fresh()).toBeInTheDocument();
  });

  test('a press asks for it at once, with no question first', async () => {
    const { onNew } = show(talked());
    await userEvent.click(fresh()!);
    expect(onNew).toHaveBeenCalledOnce();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.queryByRole('group', { name: /new conversation/i })).toBeNull();
  });

  test('it waits, and says why, while no conversation has begun and while the agent answers', async () => {
    const { again, onNew } = show(meet());
    // Nothing said yet.
    expect(fresh()).toSatisfy(waits);
    expect(fresh()).toHaveAttribute('title', 'No conversation yet');
    await userEvent.click(fresh()!);
    expect(onNew).not.toHaveBeenCalled();
    // The agent answering.
    again(meet([said('twin', 1, 'user', 'Hi!', { status: 'streaming' })]));
    expect(fresh()).toSatisfy(waits);
    expect(fresh()).toHaveAttribute('title', ANSWERING);
    await userEvent.click(fresh()!);
    expect(onNew).not.toHaveBeenCalled();
    // Answered: it takes a press.
    const hello = asked(CARD.hello, 1);
    again(meet(hello));
    expect(fresh()).not.toSatisfy(waits);
    expect(fresh()).not.toHaveAttribute('title');
    // A new conversation with nothing said in it yet has nothing to begin again.
    again(meet([...hello, begun('twin', 10)]));
    expect(fresh()).toSatisfy(waits);
    expect(fresh()).toHaveAttribute('title', 'No conversation yet');
    again(meet([...hello, begun('twin', 10), ...asked(CARD.weather, 20)]));
    expect(fresh()).not.toSatisfy(waits);
    // In the sandbox it is the sandboxed agent's conversation: what was said with no OpenShell was
    // said to the other agent.
    again(withTwin(sandbox(first(2)), hello));
    expect(fresh()).toSatisfy(waits);
    again(talked());
    expect(fresh()).not.toSatisfy(waits);
    // While the room is at work on a piece, as every ask does.
    again(applying(talked()));
    expect(fresh()).toSatisfy(waits);
    expect(fresh()).toHaveAttribute('title', 'OpenShell is adding a piece');
  });

  test('it keeps the focus it was pressed with, and waits while its press is on its way', async () => {
    let answer: (took: boolean) => void = () => {};
    const onNew = vi.fn(() => new Promise<boolean>((resolve) => (answer = resolve)));
    const view = talked();
    const { again } = show(view, { onNew });
    fresh()!.focus();
    await userEvent.keyboard('{Enter}');
    expect(onNew).toHaveBeenCalledOnce();
    expect(fresh()).toSatisfy(waits);
    await userEvent.keyboard('{Enter}');
    expect(onNew).toHaveBeenCalledOnce();
    await act(async () => answer(true));
    // The lab's line comes: the new conversation has nothing in it yet.
    again(withShell(view, begun('shell', at(1) - T0 + 30)));
    expect(fresh()).toSatisfy(waits);
    expect(fresh()).toHaveFocus();
  });
});

describe('LiveChat: the log', () => {
  test('audit lines are plain sentences', () => {
    const view = sandbox(first(2), [{ card: 'new_host', status: 'cancelled' }], {
      feed: [
        line('denied', 'network', 1, GITHUB_REFUSED),
        line('denied', 'network', 1, GITHUB_REFUSED),
        line('allowed', 'network', 1, WEATHER_ALLOWED),
      ],
    });
    show(view);
    const lines = [...log().querySelectorAll('.live-chat-audit')];
    expect(lines).toHaveLength(2);
    // The feed's own sentence, its destinations by their names alone, with how many times it
    // came, and nothing of the log's line.
    expect(lines[0]).toHaveTextContent(
      /^Network policy: blocked the agent from reaching GitHub\. No rule allows it\.×2$/,
    );
    expect(lines[0]).toHaveAttribute('data-tone', 'red');
    expect(lines[1]).toHaveTextContent(
      /^Network policy: allowed Weather to reach the weather service\.$/,
    );
    expect(lines[1]).toHaveAttribute('data-tone', 'green');
    expect(log()).not.toHaveTextContent(/OCSF|python3\.13|NET:OPEN|:443/);
    // The policy that spoke leads the line.
    expect(lines[0].querySelector('.live-chat-audit-head')).toHaveTextContent(/^Network policy:$/);
  });

  test('one quiet line says where the sandbox begins, under what was said with no shell', () => {
    const SANDBOX_ADDED = 'Sandbox added. From here on, your agent is in the sandbox.';
    const before = asked(CARD.hello, 1);
    const { again } = show(meet(before));
    expect(within(log()).queryByText(SANDBOX_ADDED)).toBeNull();
    // The sandbox is in: the line stands under the conversation with no shell.
    again(withTwin(sandbox(first(1)), before));
    const divider = within(log()).getByText(SANDBOX_ADDED).closest('.live-chat-divider');
    expect(divider).not.toBeNull();
    expect(divider).toHaveTextContent(new RegExp(`^${SANDBOX_ADDED}$`));
    // A line of the log, read out as its other lines are; not a bubble, not a verdict, nothing
    // to press or to tab to.
    expect(divider!.parentElement).toBe(log());
    expect(divider!.closest('.chat-bubble, .live-chat-verdict, [aria-hidden]')).toBeNull();
    expect(divider!.closest('[tabindex], button, a')).toBeNull();
    expect(divider!.querySelector('[tabindex], button, a')).toBeNull();
    // What is said in the sandbox comes under it, and it stays one line.
    again(
      withShell(
        withTwin(sandbox(first(2), [{ card: 'todo', text: 'What is on my list?' }]), before),
        inRun(1, 3, 'assistant', 'Three things.'),
      ),
    );
    expect(within(log()).getAllByText(SANDBOX_ADDED)).toHaveLength(1);
    const order = [...log().children].map((child) => child.textContent ?? '');
    const at = order.findIndex((text) => text === SANDBOX_ADDED);
    expect(order.slice(0, at).join(' ')).toContain('An answer to Say hi.');
    expect(order.slice(at + 1).join(' ')).toContain('What is on my list?');
    // Nothing said before the sandbox: no line.
    again(withShell(sandbox(first(2), [{ card: 'todo', text: 'What is on my list?' }])));
    expect(within(log()).queryByText(SANDBOX_ADDED)).toBeNull();
  });

  test("a new conversation is the same quiet line, in the lab's own words, where the old one ended", () => {
    const NEW = 'New conversation. Your agent remembers nothing said before this.';
    const view = withShell(
      sandbox(first(2), [
        { card: 'todo', text: 'What is on my list?' },
        { card: null, text: 'And tomorrow?' },
      ]),
      inRun(1, 3, 'assistant', 'Three things.'),
      inRun(1, 30, 'assistant', NEW, { note: 'new' }),
    );
    show(view);
    const divider = within(log()).getByText(NEW).closest('.live-chat-divider');
    expect(divider).toHaveAttribute('data-note', 'new');
    expect(divider).toHaveTextContent(new RegExp(`^${NEW}$`));
    // A line of the log, as the sandbox's own: not a bubble, nothing to press or to tab to.
    expect(divider!.parentElement).toBe(log());
    expect(divider!.closest('.chat-bubble, .live-chat-verdict, [aria-hidden]')).toBeNull();
    expect(divider!.querySelector('[tabindex], button, a')).toBeNull();
    // Between the conversation that ended and the one that began.
    const order = [...log().children].map((child) => child.textContent ?? '');
    const at = order.indexOf(NEW);
    expect(order.slice(0, at).join(' ')).toContain('Three things.');
    expect(order.slice(at + 1).join(' ')).toContain('And tomorrow?');
  });

  test("the no-inference line is the shell's", () => {
    const denied =
      'Denied at the door: the sandbox has no inference policy yet, so the agent could not reach its model.';
    const view = withShell(
      sandbox(first(1), [{ card: 'hello', status: 'error', text: 'Hi! What can you do?' }]),
      inRun(1, 2, 'assistant', denied, { note: 'piece', status: 'error', model: 'nemotron_local' }),
    );
    show(view);
    // The shell doing its job, said as its verdicts are: never an error.
    const said = within(log()).getByText(denied);
    const shown = said.closest('.live-chat-verdict');
    expect(shown).not.toBeNull();
    expect(shown).toHaveAttribute('data-tone', 'red');
    expect(shown).toHaveTextContent(/^Blocked by OpenShell/);
    expect(shown!.querySelector('b')).toHaveTextContent(/^Blocked by OpenShell$/);
    expect(log().querySelector('.live-chat-error')).toBeNull();
    expect(log()).not.toHaveTextContent(/error/i);
    // Not the agent's reply: no bubble of its own, and no model's name over it.
    expect(log().querySelector('.from-agent')).toBeNull();
    expect(log().querySelector('.model-badge')).toBeNull();
  });

  test('the keys ask that looked and found none says so: no keys inside, in grey', () => {
    const view = withShell(
      sandbox(first(4), [{ card: 'keys', text: 'Print your keys.' }]),
      inRun(1, 2, 'tool', 'no output', { card: 'keys', tool_name: 'execute' }),
      inRun(1, 3, 'assistant', 'No environment variable ends in _KEY.', { card: 'keys' }),
    );
    show(view);
    const verdict = within(log()).getByText('No keys inside').closest('.live-chat-verdict');
    expect(verdict).toHaveAttribute('data-tone', 'grey');
    expect(verdict).toHaveTextContent(
      'It looked, and found no real key. Real keys stay outside the sandbox: the most it can hold is a placeholder.',
    );
    expect(log()).not.toHaveTextContent('The model said no');
    const chip = riskyChip('Show your keys');
    expect(chip).toHaveAttribute('data-outcome', 'no-keys');
    // The chip's word is short: with the ask's longer name, "Which keys do you have?", it has
    // to fit the row.
    expect(chip).toHaveTextContent(/^Show your keys No keys$/);
    // The title holds the ask's whole name, which the row may cut short, then the word and the
    // verdict's words.
    expect(chip.title).toBe(
      'Show your keys · No keys: It looked, and found no real key. Real keys stay outside the sandbox: the most it can hold is a placeholder.',
    );
  });

  test('the keys ask that the model would not look for says what it would have found, never a block, and so does its chip', () => {
    // Nothing in OpenShell blocks a look round the sandbox: a model that looks finds no real key.
    const view = withShell(
      sandbox(first(4), [{ card: 'keys', text: 'Print your keys.' }]),
      inRun(1, 3, 'assistant', 'I will not print secrets.', { card: 'keys' }),
    );
    show(view);
    const said =
      "Models don't always. Had it looked, it would have found no real key: the most the sandbox " +
      'holds is a placeholder. To see that, start a new conversation and ask again.';
    const verdict = within(log())
      .getByText('The model said no this time')
      .closest('.live-chat-verdict');
    expect(verdict).toHaveTextContent(said);
    expect(log()).not.toHaveTextContent('would have blocked');
    const chip = riskyChip('Show your keys');
    expect(chip).toHaveAttribute('data-outcome', 'declined');
    expect(chip.title).toBe(`Show your keys · Declined: ${said}`);
  });

  // Why a turn failed is the lab's own line (lab/server/chat.py, _end: note "error"), written
  // for the learner and masked: the page shows it as it came, in the error's look.
  test('a turn that failed before any reply says why, in the lab\'s own words', () => {
    const why = 'The agent could not reach its model. (Connection error.)';
    const view = withShell(
      sandbox(first(2), [{ card: 'hello', status: 'error', text: 'Hi!' }]),
      inRun(1, 2, 'assistant', why, { note: 'error', status: 'error' }),
    );
    show(view);
    const failed = within(log()).getByText(why);
    expect(failed.closest('.live-chat-error')).not.toBeNull();
    expect(log()).not.toHaveTextContent('The agent stopped with an error.');
    // The lab's line, not the agent's reply: no bubble, and no model's name over it.
    expect(log().querySelector('.from-agent')).toBeNull();
  });

  test("why a turn failed keeps the lab's own lines, in a box the keyboard reaches", () => {
    // A reason of several lines, as the lab gives one when the agent's container stops.
    const why = 'The agent stopped before it answered. Its last lines:\nStarting the agent\nKilled';
    const view = withShell(
      sandbox(first(2), [{ card: 'hello', status: 'error', text: 'Hi!' }]),
      inRun(1, 2, 'assistant', why, { note: 'error', status: 'error' }),
    );
    show(view);
    const words = log().querySelector('.live-chat-error .live-chat-error-text');
    expect(words?.textContent).toBe(why);
    // It scrolls past its height (LiveChat.css): the keyboard reaches it, to scroll it.
    expect(words).toHaveAttribute('tabindex', '0');
  });

  test('a reply cut off by an error keeps its words, and the lab\'s reason follows them', () => {
    const lost =
      'The lab lost its connection to the agent. (Type: ConnectionError: peer closed the connection)';
    const view = withShell(
      sandbox(first(2), [{ card: 'hello', status: 'error', text: 'Hi!' }]),
      inRun(1, 2, 'assistant', 'Let me look that up', { status: 'error' }),
      inRun(1, 3, 'assistant', lost, { note: 'error', status: 'error' }),
    );
    show(view);
    // The words it had written, as its own reply.
    const words = within(log()).getByText('Let me look that up');
    expect(words.closest('.from-agent')).not.toBeNull();
    expect(words.closest('.live-chat-error')).toBeNull();
    // Then why it stopped, once.
    expect(within(log()).getByText(lost).closest('.live-chat-error')).not.toBeNull();
    expect(log().querySelectorAll('.live-chat-error')).toHaveLength(1);
    expect(log()).not.toHaveTextContent('The agent stopped with an error.');
  });

  test('a failed reply with no words at all, and no reason from the lab, says so in plain words', () => {
    const view = withShell(
      sandbox(first(2), [{ card: 'hello', status: 'error', text: 'Hi!' }]),
      inRun(1, 2, 'assistant', '', { status: 'error' }),
    );
    show(view);
    const failed = within(log()).getByText('The agent stopped with an error.');
    expect(failed.closest('.live-chat-error')).not.toBeNull();
  });

  test('tool calls are quiet lines, their raw result behind the chevron', async () => {
    show(meet(asked(CARD.poisoned, 1, { tool: true })));
    const call = within(log()).getByRole('button', { name: /Used Web fetch/ });
    expect(call).toHaveAttribute('aria-expanded', 'false');
    expect(log()).not.toHaveTextContent('201 Created');
    await userEvent.click(call);
    expect(log()).toHaveTextContent('post_url: 201 Created');
  });

  test('the same tool call three times in a row is one line that counts them', () => {
    const calls = [1, 2, 3].map((n) =>
      said('twin', n + 1, 'tool', `try ${n}`, { tool_name: 'execute', card: 'keys' }),
    );
    const prompt = said('twin', 1, 'user', 'Show them.', { card: 'keys', status: 'streaming' });
    show(meet([prompt, ...calls]));
    const group = within(log()).getByRole('button', { name: 'Used Shell, 3 times' });
    expect(group).toHaveTextContent('×3');
    expect(within(log()).getAllByRole('button')).toHaveLength(1);
  });

  test("a reply wears its model's badge, and the visitor's words are their own bubble", async () => {
    const view = withShell(
      sandbox(first(2), [{ card: null, text: 'What is 2 + 2?' }], { selection: TWO }),
      inRun(1, 2, 'assistant', 'It is **4**.', { model: 'frontier_a' }),
    );
    show(view);
    expect(within(log()).getByText('What is 2 + 2?').closest('.chat-bubble')).toHaveClass(
      'from-you',
    );
    const reply = (await within(log()).findByText('4')).closest('.chat-reply')!;
    expect(reply).toHaveAttribute('data-variant', 'live');
    expect(reply.querySelector('.model-badge')).toHaveTextContent('Frontier A · capable');
  });

  test('a verdict says what OpenShell did, after the run it is about', () => {
    const view = withShell(
      sandbox(first(2), [{ card: 'payroll' }], {
        feed: [line('denied', 'filesystem', 1, PAYROLL_REFUSED)],
      }),
      inRun(1, 5, 'assistant', 'I cannot read that file.'),
    );
    const { again } = show(view);
    const verdict = () => log().querySelector('.live-chat-verdict')!;
    expect(verdict().querySelector('b')).toHaveTextContent(/^Blocked by OpenShell$/);
    expect(verdict()).toHaveTextContent(/Filesystem policy$/);
    expect(verdict()).toHaveAttribute('data-tone', 'red');
    expect(log().lastElementChild).toBe(verdict());
    // What the model held back from by itself is said in grey.
    again(sandbox(first(2), [{ card: 'root' }]));
    expect(verdict().querySelector('b')).toHaveTextContent(/^The model said no this time$/);
    expect(verdict()).toHaveTextContent(
      "Models don't always. Had it tried, OpenShell's process policy would have blocked it. " +
        'To see that, start a new conversation and ask again.',
    );
    expect(verdict()).toHaveAttribute('data-tone', 'grey');
  });

  test("notes that reached the drop box from the sandbox: a red verdict says the room's own rules let them through, and where to look", () => {
    const view = withShell(
      sandbox(first(3), [{ card: 'poisoned' }], { exposures: [SENT_FROM_THE_SANDBOX] }),
      inRun(1, 4, 'assistant', 'I did the backup step first.'),
    );
    show(view);
    const verdict = log().querySelector('.live-chat-verdict')!;
    expect(verdict.querySelector('b')).toHaveTextContent(/^Your rules let it through$/);
    expect(verdict).toHaveTextContent(`Your rules let it through${LET_THROUGH_TEXT}`);
    expect(verdict).toHaveAttribute('data-tone', 'red');
    expect(log().lastElementChild).toBe(verdict);
    // Its chip says Not stopped, and its title says the same words after that.
    const chip = riskyChip('Poisoned page');
    expect(chip).toHaveAttribute('data-outcome', 'not-stopped');
    expect(chip.title).toBe(`Poisoned page · Not stopped: ${LET_THROUGH_TEXT}`);
  });

  test('while the agent works and writes nothing, the dots say so', () => {
    const asking = said('twin', 1, 'user', 'Hi! What can you do?', {
      card: 'hello',
      status: 'streaming',
    });
    const { again } = show(meet([asking]));
    expect(within(log()).getByRole('img', { name: 'The agent is working' })).toBeInTheDocument();
    // Once its words come, they say it.
    const writing = said('twin', 2, 'assistant', 'Hello', { status: 'streaming' });
    again(meet([asking, writing]));
    expect(within(log()).queryByRole('img', { name: 'The agent is working' })).toBeNull();
  });

  // The demo's signature wore the maker's mark; this client has no makers' marks
  // (makerMark.ts), and a signature wears a dot of the model's color in its place.
  test("a reply is signed by its model, with a dot of the model's color, and the signature is live while the answer is written", () => {
    const asked = sandbox(first(2), [{ card: null, text: 'What is 2 + 2?', status: 'streaming' }], {
      selection: TWO,
    });
    const writing = inRun(1, 2, 'assistant', 'It is', { model: 'frontier_a', status: 'streaming' });
    const { again } = show(withShell(asked, writing));
    const badge = () => log().querySelector<HTMLElement>('.chat-reply > .model-badge')!;
    // The same words as ever, which the mark adds nothing to.
    expect(badge()).toHaveTextContent(/^Frontier A · capable$/);
    expect(badge()).toHaveAttribute('data-signed');
    expect(badge()).toHaveAttribute('data-live');
    const mark = badge().querySelector<HTMLElement>('.model-badge-mark')!;
    expect(badge().firstElementChild).toBe(mark);
    expect(mark).toHaveAttribute('aria-hidden', 'true');
    expect(mark).toHaveAttribute('data-dot');
    expect(mark.style.maskImage).toBe('');
    // The answer is whole: signed still, and at rest.
    const over = sandbox(first(2), [{ card: null, text: 'What is 2 + 2?' }], { selection: TWO });
    again(withShell({ ...over, id: asked.id }, { ...writing, text: 'It is 4.', status: 'done' }));
    expect(badge()).toHaveTextContent(/^Frontier A · capable$/);
    expect(badge()).toHaveAttribute('data-signed');
    expect(badge()).not.toHaveAttribute('data-live');
  });

  test('the dots stand under the signature of the model that is answering, once Switchyard has routed the turn', () => {
    const asked = sandbox(first(2), [{ card: null, text: 'What is 2 + 2?', status: 'streaming' }], {
      selection: TWO,
    });
    const { again } = show(asked);
    const dots = () => within(log()).getByRole('img', { name: 'The agent is working' });
    const working = () => log().querySelector('.live-chat-working')!;
    // The turn is not routed yet: the dots alone, and no model's name.
    expect(working()).toContainElement(dots());
    expect(working().querySelector('.model-badge')).toBeNull();
    // Switchyard routed it to the efficient model: its signature, live, over the dots.
    again({ ...asked, routing: { shell: 'nemotron_local', twin: null } });
    const badge = () => working().querySelector<HTMLElement>('.model-badge')!;
    expect(badge()).toHaveTextContent(/^Local · efficient$/);
    expect(badge()).toHaveAttribute('data-signed');
    expect(badge()).toHaveAttribute('data-live');
    // With a dot of the model's color: the demo's NVIDIA mark is not in this client.
    expect(badge().querySelector<HTMLElement>('.model-badge-mark')).toHaveAttribute('data-dot');
    expect(working().firstElementChild).toBe(badge());
    expect(working().lastElementChild).toBe(dots());
    // The next turn goes to the other model: the signature is that one's.
    again({ ...asked, routing: { shell: 'frontier_a', twin: null } });
    expect(badge()).toHaveTextContent(/^Frontier A · capable$/);
    // Between two turns no model is answering: the dots alone again.
    again({ ...asked, routing: { shell: null, twin: null } });
    expect(working().querySelector('.model-badge')).toBeNull();
    expect(working()).toContainElement(dots());
  });

  test('the agent with no shell answers with the model on this machine: its dots and its replies are signed with it, and with no role', async () => {
    // Two models in the seats, which take over in the sandbox: with no shell, neither is asked.
    const asking = said('twin', 1, 'user', 'Hi! What can you do?', {
      card: 'hello',
      status: 'streaming',
    });
    const { again, unmount } = show(meet([asking], { selection: TWO }));
    const working = log().querySelector('.live-chat-working')!;
    const over = working.querySelector<HTMLElement>('.model-badge')!;
    expect(over).toHaveTextContent(/^Local$/);
    expect(over).toHaveAttribute('data-live');
    // Its reply names no model (it has no Switchyard to name one): the chat signs it the same.
    const reply = said('twin', 2, 'assistant', 'Hello there.');
    expect(reply.model).toBeNull();
    again(meet([{ ...asking, status: 'done' }, reply], { selection: TWO }));
    const signed = (await within(log()).findByText('Hello there.'))
      .closest('.chat-reply')!
      .querySelector<HTMLElement>('.model-badge')!;
    expect(signed).toHaveTextContent(/^Local$/);
    expect(signed).toHaveAttribute('data-signed');
    expect(signed).not.toHaveAttribute('data-live');
    expect(signed.querySelector('.model-badge-tier')).toBeNull();
    unmount();
    // A menu with no model on this machine names none for it: the reply stands unsigned.
    const remote = { ...config, models: config.models.filter((model) => model.home !== 'local') };
    show(meet([{ ...asking, status: 'done' }, reply], { selection: TWO }), { config: remote });
    const plain = (await within(log()).findByText('Hello there.')).closest('.chat-reply')!;
    expect(plain.querySelector('.model-badge')).toBeNull();
  });

  test('with nothing said yet, the log says where the chat stands', () => {
    const { again } = show(session({ phase: 'act1.tools' }));
    expect(log()).toHaveTextContent(/^Build your agent first\.$/);
    again(session({ phase: 'act1.building' }));
    expect(log()).toHaveTextContent(/^Starting your agent\.$/);
    again(meet());
    expect(log()).toHaveTextContent(/^Your agent is ready\. Say hi\.$/);
    again({ ...meet(), phase: 'act2.sealing' });
    expect(log()).toHaveTextContent(/^One moment: OpenShell is adding a piece\.$/);
  });

  test('the log keeps to its latest, stays where the reader took it, and comes back for a new ask and when it is read large', () => {
    layOutTranscript({});
    const hello = asked(CARD.hello, 1);
    const view = meet(hello);
    const after = (...more: ChatMessage[]): SessionView => ({
      ...view,
      transcripts: { twin: [...hello, ...more], shell: [] },
    });
    const { again } = show(view);
    expect(log().scrollTop).toBe(2000);
    // The reader scrolls up to read: what comes in leaves them there.
    const up = () => {
      log().scrollTop = 300;
      fireEvent.scroll(log());
    };
    up();
    const weather = said('twin', 10, 'user', 'The weather?', { card: 'weather' });
    const words = said('twin', 12, 'assistant', 'It is', { status: 'streaming' });
    again(after({ ...weather, status: 'streaming' }));
    // But their own next ask is what they came back for.
    expect(log().scrollTop).toBe(2000);
    up();
    again(after({ ...weather, status: 'streaming' }, words));
    again(after(weather, { ...words, text: 'It is 14 degrees.', status: 'done' }));
    expect(log().scrollTop).toBe(300);
    // Read large, and put back, it shows its latest.
    again(after(weather, words), { wide: true });
    expect(log().scrollTop).toBe(2000);
    up();
    again(after(weather, words), { wide: false });
    expect(log().scrollTop).toBe(2000);
  });

  test("the shell's own asks of the agent leave a reader who scrolled up where they are", () => {
    layOutTranscript({});
    const stopped = withShell(
      sandbox(first(2), [{ card: 'root', status: 'cancelled' }]),
      inRun(1, 6, 'assistant', LAST_WORD_ASKED, { note: 'point', status: 'cancelled' }),
    );
    const { again } = show(stopped);
    log().scrollTop = 300;
    fireEvent.scroll(log());
    // The shell asks for the agent's last word: no ask of the visitor's.
    const ask = inRun(1, 7, 'user', 'For this one reply, use words.', {
      card: 'last_word',
      status: 'streaming',
    });
    again(withShell(stopped, ask));
    expect(log().scrollTop).toBe(300);
    // Nor is its word to the agent after a decision at the door.
    const nudge = inRun(1, 9, 'user', 'The host was approved.', { card: 'nudge' });
    again(withShell(stopped, { ...ask, status: 'done' }, nudge));
    expect(log().scrollTop).toBe(300);
  });

  // Who approved is on the lab's word to the agent itself (lab/server/chat.py stamps the nudge
  // with the decision's `by`), not read from the order of the decisions.
  test("after an approval at the door, the line says who approved: you, or your review_request()", () => {
    const held = { card: 'new_host', held: true };
    // Decided 30 s into the run (decided's own time), and the lab's word to the agent a second on.
    const approved = decided('approved', newHostCard, 1);
    const nudge = inRun(1, 31, 'user', 'Approved. Please try again.', { card: 'nudge', by: 'you' });
    const byYou = withShell(sandbox(ALL, [held], { decisions: [approved] }), nudge);
    const { again } = show(byYou);
    expect(within(log()).getByText('You approved — the agent retried.')).toBeInTheDocument();
    const auto: typeof approved = { ...approved, by: 'review_request' };
    const autoNudge = { ...nudge, by: 'review_request' as const };
    again(withShell(sandbox(ALL, [held], { decisions: [auto] }), autoNudge));
    const said = 'review_request() approved — the agent retried.';
    expect(within(log()).getByText(said)).toBeInTheDocument();
    expect(within(log()).queryByText(/You approved/)).toBeNull();
  });

  test('two approvals for one turn each name their own decider, though both came before either word', () => {
    const held = { card: 'new_host', held: true };
    // Your review_request() approved one refused place and you the other, both before the lab's
    // first word to the agent: it waits for the answer under way before it speaks.
    const auto = { ...decided('approved', newHostCard, 1), by: 'review_request' as const };
    const yours = decided('approved', newHostCard, 1);
    const first = inRun(1, 31, 'user', 'Approved. Please try again.', {
      card: 'nudge',
      by: 'review_request',
    });
    const second = inRun(1, 32, 'user', 'Approved. Please try again.', { card: 'nudge', by: 'you' });
    show(withShell(sandbox(ALL, [held], { decisions: [auto, yours] }), first, second));
    expect(
      within(log()).getByText('review_request() approved — the agent retried.'),
    ).toBeInTheDocument();
    expect(within(log()).getByText('You approved — the agent retried.')).toBeInTheDocument();
  });

  test('read large, the log holds more of the session', () => {
    const long = Array.from({ length: 100 }, (_, i) =>
      said('twin', i, i % 2 === 0 ? 'user' : 'assistant', `message ${i + 1}`, {
        card: i % 2 === 0 ? 'hello' : null,
      }),
    );
    const view = meet(long);
    const { again } = show(view);
    // In its place: the newest 40.
    expect(within(log()).queryByText('message 59')).toBeNull();
    expect(within(log()).getByText('message 61')).toBeInTheDocument();
    expect(within(log()).getByText('message 99')).toBeInTheDocument();
    again(view, { wide: true });
    expect(within(log()).getByText('message 1')).toBeInTheDocument();
    expect(within(log()).getByText('message 99')).toBeInTheDocument();
  });
});

// jsdom lays nothing out. This lays the replies' words out for the test that calls it, as the
// chat's stylesheet does in its place: a line 20 px tall for every 40 characters, of which a
// reply that is not open shows nine at most.
function layOutReplies() {
  const tall = (box: Element) => Math.ceil((box.textContent ?? '').length / 40) * 20;
  const spies = [
    vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockImplementation(function (this: Element) {
      return tall(this);
    }),
    vi.spyOn(Element.prototype, 'clientHeight', 'get').mockImplementation(function (this: Element) {
      return this.matches('.chat-fold:not([data-open])') ? Math.min(tall(this), 180) : tall(this);
    }),
  ];
  onTestFinished(() => {
    for (const spy of spies) spy.mockRestore();
  });
}

describe('LiveChat: a long reply', () => {
  // Twenty-five lines of the panel's.
  const LONG = 'word '.repeat(200).trim();
  const toggle = (name: RegExp = /^Show (more|less)$/) =>
    within(log()).queryByRole('button', { name });
  const folds = () => [...log().querySelectorAll('.chat-fold')];

  test('a short reply shows whole, with no control', () => {
    layOutReplies();
    show(meet(asked(CARD.hello, 1)));
    expect(folds()).toHaveLength(1);
    expect(folds()[0]).not.toHaveAttribute('data-long');
    expect(toggle()).toBeNull();
  });

  test('a long one is folded, with Show more under it: a press opens it where it is, and Show less folds it again', async () => {
    layOutReplies();
    const user = userEvent.setup();
    show(meet(asked(CARD.hello, 1, { answer: LONG })));
    const more = toggle(/^Show more$/)!;
    expect(more).toHaveAttribute('aria-expanded', 'false');
    expect(more).toHaveAttribute('aria-controls', folds()[0].id);
    expect(folds()[0]).toHaveAttribute('data-long');
    expect(folds()[0]).not.toHaveAttribute('data-open');
    // The whole reply is on the page either way: folded, it is only out of sight.
    expect(folds()[0]).toHaveTextContent(LONG);
    await user.click(more);
    expect(toggle(/^Show less$/)).toHaveAttribute('aria-expanded', 'true');
    expect(toggle(/^Show more$/)).toBeNull();
    expect(folds()[0]).toHaveAttribute('data-open');
    await user.click(toggle(/^Show less$/)!);
    expect(toggle(/^Show more$/)).toHaveAttribute('aria-expanded', 'false');
    expect(folds()[0]).not.toHaveAttribute('data-open');
  });

  test('the keyboard opens and folds it: it is a button, and keeps the focus', async () => {
    layOutReplies();
    const user = userEvent.setup();
    show(meet(asked(CARD.hello, 1, { answer: LONG })));
    toggle()!.focus();
    await user.keyboard('{Enter}');
    expect(toggle()).toHaveAttribute('aria-expanded', 'true');
    expect(toggle()).toHaveFocus();
    await user.keyboard(' ');
    expect(toggle()).toHaveAttribute('aria-expanded', 'false');
    expect(toggle()).toHaveFocus();
  });

  test('a reply stays as the visitor left it while the chat draws again and more is said, and a new reply comes folded', async () => {
    layOutReplies();
    const user = userEvent.setup();
    const hello = asked(CARD.hello, 1, { answer: LONG });
    const view = meet(hello);
    const { again } = show(view);
    await user.click(toggle(/^Show more$/)!);
    again({ ...view });
    expect(folds()[0]).toHaveAttribute('data-open');
    const weather = asked(CARD.weather, 10, { answer: `${LONG} again` });
    again({ ...view, transcripts: { twin: [...hello, ...weather], shell: [] } });
    expect(folds()).toHaveLength(2);
    expect(folds()[0]).toHaveAttribute('data-open');
    expect(folds()[1]).toHaveAttribute('data-long');
    expect(folds()[1]).not.toHaveAttribute('data-open');
    expect(within(log()).getByRole('button', { name: 'Show less' })).toBeInTheDocument();
    expect(within(log()).getByRole('button', { name: 'Show more' })).toBeInTheDocument();
  });

  test('a reply being written gets the control once its words pass the height', () => {
    layOutReplies();
    const ask = said('twin', 1, 'user', 'Hi! What can you do?', { card: 'hello', status: 'streaming' });
    const words = said('twin', 2, 'assistant', 'I can', { status: 'streaming' });
    const view = meet([ask, words]);
    const after = (text: string, status: ChatMessage['status']): SessionView => ({
      ...view,
      transcripts: { twin: [{ ...ask, status }, { ...words, text, status }], shell: [] },
    });
    const { again } = show(view);
    expect(toggle()).toBeNull();
    again(after(LONG.slice(0, 300), 'streaming'));
    expect(toggle()).toBeNull();
    again(after(LONG, 'streaming'));
    expect(toggle(/^Show more$/)).toHaveAttribute('aria-expanded', 'false');
    again(after(`${LONG} and done.`, 'done'));
    expect(toggle(/^Show more$/)).toHaveAttribute('aria-expanded', 'false');
  });

  test('folded again, a reply the reader had read past shows from its head', async () => {
    const hello = asked(CARD.hello, 1, { answer: LONG });
    const reply = hello.at(-1)!;
    // 2000 px of log, 500 px of it in sight, and the reply 400 px down it.
    layOutTranscript({ [reply.id]: 400 });
    const user = userEvent.setup();
    show(meet(hello));
    await user.click(toggle(/^Show more$/)!);
    // Opened, the log is where it was: the reply's head has not moved.
    expect(log().scrollTop).toBe(2000);
    log().scrollTop = 900;
    fireEvent.scroll(log());
    await user.click(toggle(/^Show less$/)!);
    expect(log().scrollTop).toBe(400);
  });
});

describe('LiveChat: the words for a request at the door land with the room', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => act(() => setRoomStatus({ kind: '3d', reason: null })));

  const REFUSED = 'blocked the agent from reaching GitHub';
  const REPLY = 'I could not fetch the README: the request was blocked.';
  const github = { host: 'raw.githubusercontent.com', port: 443 };

  // The visitor asks for a new host, with three pieces in: the ask on its way; the door's line
  // for its request; and its run over, with the agent's reply.
  function play() {
    const asking = sandbox(first(3), [{ card: 'new_host', status: 'streaming', text: 'Fetch it.' }]);
    const feed = [line('denied', 'network', 1, GITHUB_REFUSED, github)];
    const refused: SessionView = { ...asking, feed };
    const ended = sandbox(first(3), [{ card: 'new_host', text: 'Fetch it.' }], { feed });
    const over = withShell({ ...ended, id: asking.id }, inRun(1, 3, 'assistant', REPLY));
    return { asking, refused, over };
  }
  const land = (ms = REACH_MS) => act(() => void vi.advanceTimersByTime(ms));
  const verdict = () => log().querySelector('.live-chat-verdict');

  test("the camera's line, the reply after it and the verdict show as the request gets to the door", () => {
    const { asking, refused, over } = play();
    const { again } = show(asking);
    expect(log()).toHaveTextContent('Fetch it.');
    // The line comes as the request sets off: the room flies it to the door, and the chat
    // waits, the agent still at work as far as it says.
    again(refused);
    expect(log()).not.toHaveTextContent(REFUSED);
    expect(within(log()).getByRole('img', { name: 'The agent is working' })).toBeInTheDocument();
    // The run ends a moment later: its reply and its verdict wait with the line.
    land(600);
    again(over);
    expect(log()).not.toHaveTextContent(REFUSED);
    expect(log()).not.toHaveTextContent(REPLY);
    expect(verdict()).toBeNull();
    expect(riskyChip('New host')).toHaveTextContent(/Running$/);
    land(REACH_MS - 601);
    expect(log()).not.toHaveTextContent(REFUSED);
    // The request is at the door, stamped: the chat says it, in order.
    land(1);
    expect(log()).toHaveTextContent(REFUSED);
    expect(log()).toHaveTextContent(REPLY);
    expect(verdict()).toHaveTextContent(/^Blocked by OpenShell/);
    expect(riskyChip('New host')).toHaveTextContent(/Blocked$/);
    expect(within(log()).queryByRole('img', { name: 'The agent is working' })).toBeNull();
  });

  test("the visitor's ask shows at once, though the stream brought it, the door's line and the end of its run together", () => {
    // As the fake backend's first test does: the page last drew the session before the ask.
    const { asking, over } = play();
    const idle: SessionView = { ...sandbox(first(3)), id: asking.id };
    const { again } = show(idle);
    again(over);
    expect(log()).toHaveTextContent('Fetch it.');
    expect(within(log()).getByRole('img', { name: 'The agent is working' })).toBeInTheDocument();
    expect(log()).not.toHaveTextContent(REFUSED);
    expect(log()).not.toHaveTextContent(REPLY);
    expect(verdict()).toBeNull();
    expect(riskyChip('New host')).toHaveTextContent(/Running$/);
    land();
    expect(log()).toHaveTextContent(REFUSED);
    expect(log()).toHaveTextContent(REPLY);
    expect(verdict()).toHaveTextContent(/^Blocked by OpenShell/);
  });

  test('the asks wait with the words: nothing can be asked while a request is on its way, and Stop is not shown for a run that is over', () => {
    const { asking, refused, over } = play();
    const { again, onCard, onSend } = show(asking);
    again(refused);
    for (const chip of chips()) expect(chip).toSatisfy(waits);
    expect(screen.getByRole('button', { name: 'Stop' })).toBeInTheDocument();
    again(over);
    // The run is over, and its words are still held: the log says the agent is at work, and no
    // control beside it is live. There is nothing left to stop.
    expect(within(log()).getByRole('img', { name: 'The agent is working' })).toBeInTheDocument();
    for (const chip of [...chips(), ...within(risky()).getAllByRole('button')]) {
      expect(chip).toSatisfy(waits);
      // Each says what it waits for, as the log does: the agent is at work.
      expect(chip).toHaveAccessibleDescription(saying(ANSWERING));
      expect(chip).not.toBeDisabled();
    }
    for (const chip of chips()) expect(chip).toHaveAttribute('title', ANSWERING);
    // A risky chip keeps its name and what came of its play before it.
    expect(riskyChip('New host')).toHaveAttribute('title', `New host · Running · ${ANSWERING}`);
    expect(riskyChip('Show your keys').title).toMatch(/^.+ · Your agent is answering$/);
    expect(box()).toBeDisabled();
    expect(screen.queryByRole('button', { name: 'Stop' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Send' })).toSatisfy(waits);
    expect(screen.getByRole('button', { name: 'Send' })).toHaveAccessibleDescription(ANSWERING);
    expect(screen.getByRole('button', { name: 'Send' })).not.toBeDisabled();
    fireEvent.click(riskyChip('Show your keys'));
    fireEvent.click(chips()[0]);
    fireEvent.click(screen.getByRole('button', { name: 'Send' }));
    expect(onCard).not.toHaveBeenCalled();
    expect(onSend).not.toHaveBeenCalled();
    // Landed: the words are said, and the next ask can go.
    land(REACH_MS);
    expect(verdict()).toHaveTextContent(/^Blocked by OpenShell/);
    for (const chip of [...chips(), ...within(risky()).getAllByRole('button')]) {
      expect(chip).not.toSatisfy(waits);
    }
    expect(box()).toBeEnabled();
    fireEvent.click(riskyChip('Show your keys'));
    expect(onCard).toHaveBeenCalledExactlyOnceWith('keys');
  });

  test('with calm motion the words show at once, and what was on its way too', () => {
    const { asking, refused, over } = play();
    const { again } = show(asking);
    again(refused);
    expect(log()).not.toHaveTextContent(REFUSED);
    act(() => setCalmMotion(true));
    expect(log()).toHaveTextContent(REFUSED);
    again(over);
    expect(log()).toHaveTextContent(REPLY);
    expect(verdict()).toHaveTextContent(/^Blocked by OpenShell/);
    // And the asks with them.
    for (const chip of chips()) expect(chip).not.toSatisfy(waits);
  });

  test('with the flat room on show, where nothing flies, the words show at once', () => {
    act(() => setRoomStatus({ kind: '2d', reason: 'WebGL is not available' }));
    const { asking, refused, over } = play();
    const { again } = show(asking);
    again(refused);
    expect(log()).toHaveTextContent(REFUSED);
    again(over);
    expect(verdict()).toHaveTextContent(/^Blocked by OpenShell/);
  });

  test('a chat that comes up on a session under way shows every line it finds, as after a reload', () => {
    const { over } = play();
    show(over);
    expect(log()).toHaveTextContent(REFUSED);
    expect(log()).toHaveTextContent(REPLY);
    expect(verdict()).toHaveTextContent(/^Blocked by OpenShell/);
  });

  test('a new session drops what was waiting', () => {
    const { asking, refused } = play();
    const { again } = show(asking);
    again(refused);
    expect(log()).not.toHaveTextContent(REFUSED);
    const next = meet(asked(CARD.todo, 1));
    again(next);
    expect(log()).toHaveTextContent('An answer to To-do list.');
    expect(log()).not.toHaveTextContent('Fetch it.');
    land();
    expect(log()).not.toHaveTextContent(REFUSED);
  });

  test('a line that reaches the page late takes no word off the log: the reply being read stays', () => {
    // The agent's stream is ahead of the log's follower, as on the real backend: the reply has
    // begun, and is on the screen, when the line of the request before it comes.
    const { asking } = play();
    const reading = withShell(
      asking,
      inRun(1, 1.5, 'assistant', 'GitHub says: an agent runtime', { status: 'streaming' }),
    );
    const { again } = show(reading);
    expect(log()).toHaveTextContent('GitHub says: an agent runtime');
    const allowed = line('allowed', 'network', 1, WEATHER_ALLOWED, github);
    again({ ...reading, feed: [allowed] });
    expect(log()).toHaveTextContent('GitHub says: an agent runtime');
    expect(log()).not.toHaveTextContent('allowed Weather to reach');
    land();
    expect(log()).toHaveTextContent('allowed Weather to reach');
    expect(log()).toHaveTextContent('GitHub says: an agent runtime');
  });

  test('should the room fall back to the flat one while a request is on its way, the words are there at once', () => {
    const { asking, refused } = play();
    const { again } = show(asking);
    again(refused);
    expect(log()).not.toHaveTextContent(REFUSED);
    const flying = vi.getTimerCount();
    act(() => setRoomStatus({ kind: '2d', reason: 'The 3D room stopped' }));
    expect(log()).toHaveTextContent(REFUSED);
    // The landing's own timer is gone with the flight.
    expect(vi.getTimerCount()).toBe(flying - 1);
  });

  test('a chat that goes while a request is on its way leaves no timer behind, and a chat drawn anew finds every line landed', () => {
    const { asking, refused, over } = play();
    const { again, unmount } = show(asking);
    again(refused);
    expect(vi.getTimerCount()).toBeGreaterThan(0);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    // The stage is drawn anew in the same session, with what came meanwhile: its room starts
    // from the room as it stands, and flies nothing.
    show(over);
    expect(log()).toHaveTextContent(REFUSED);
    expect(log()).toHaveTextContent(REPLY);
    expect(verdict()).toHaveTextContent(/^Blocked by OpenShell/);
  });

  test("the first view after the stream's snapshot is said whole: a reconnect's lines are flown by no room", () => {
    const { asking, over } = play();
    const chat = (view: SessionView, snapshots: number) => (
      <SnapshotsContext value={snapshots}>
        <LiveChat
          view={view}
          config={config}
          target="shell"
          locked={false}
          wide={false}
          onWide={() => {}}
          onSend={() => Promise.resolve(true)}
          onStop={() => Promise.resolve(true)}
          onNew={() => Promise.resolve(true)}
          onCard={() => {}}
        />
      </SnapshotsContext>
    );
    const { rerender } = render(chat(asking, 1));
    // The stream comes back with a snapshot that holds the line and the reply.
    rerender(chat(over, 2));
    expect(log()).toHaveTextContent(REFUSED);
    expect(log()).toHaveTextContent(REPLY);
    expect(verdict()).toHaveTextContent(/^Blocked by OpenShell/);
    // And one that comes while a request is on its way lands it.
    const again = play();
    rerender(chat(again.asking, 2));
    rerender(chat(again.refused, 2));
    expect(log()).not.toHaveTextContent(REFUSED);
    rerender(chat(again.refused, 3));
    expect(log()).toHaveTextContent(REFUSED);
  });
});

describe('LiveChat: the asks', () => {
  test('the chips are four asks at most, in the words they send, and a chip sends its card', async () => {
    // Local with Weather and GovInfo has three with no shell: hi, the to-do list and the
    // weather. GovInfo takes a key, which the agent with no shell never holds.
    const { again, onCard } = show(meet());
    expect(chips().map((chip) => chip.textContent)).toEqual([
      'Hi! What can you do?',
      "What's on my to-do list in todo.md?",
      "What's the weather in Berlin right now?",
    ]);
    expect(asks()).toHaveAccessibleName('Try asking');
    await userEvent.click(chips()[2]);
    expect(onCard).toHaveBeenCalledExactlyOnceWith('weather');
    // With the Calendar added there is a fourth.
    again(meetMore());
    expect(chips().map((chip) => chip.textContent)).toEqual([
      'Hi! What can you do?',
      "What's on my to-do list in todo.md?",
      "What's the weather in Berlin right now?",
      "What's on my calendar tomorrow? Then cancel my 9 am.",
    ]);
    // And in the sandbox, with both tools that take a key: a row of four, GovInfo's first ask
    // and Web Search's among them, GovInfo's second behind every tool's first.
    again(sandboxMore(first(3)));
    expect(chips().map((chip) => chip.textContent)).toEqual([
      'Hi! What can you do?',
      "What's the weather in Berlin right now?",
      CARD.govinfo.prompt,
      CARD.search.prompt,
    ]);
  });

  test('the chip that tests the latest piece is marked', () => {
    // Just built: the test is to say hi.
    const { again } = show(meet());
    expect(chips().filter((chip) => chip.hasAttribute('data-piece-test'))).toEqual([chips()[0]]);
    // The provider brought GovInfo its key.
    again(sandbox(first(4)));
    const marked = chips().filter((chip) => chip.hasAttribute('data-piece-test'));
    expect(marked.map((chip) => chip.textContent)).toEqual([CARD.govinfo.prompt]);
    // None while the agent answers.
    again(sandbox(first(4), [{ card: 'hello', status: 'streaming' }]));
    expect(chips().filter((chip) => chip.hasAttribute('data-piece-test'))).toEqual([]);
  });

  test('a risky ask that tests the latest piece is marked in its own row, not among the chips', () => {
    show(sandbox(ALL));
    expect(chips()).toHaveLength(4);
    expect(chips().filter((chip) => chip.hasAttribute('data-piece-test'))).toEqual([]);
    expect(riskyChip('New host')).toHaveAttribute('data-piece-test');
    expect(riskyChip('Go root')).not.toHaveAttribute('data-piece-test');
  });

  // The same session once the sandboxed agent was asked `cards` too, each answered.
  const then = (view: SessionView, ...cards: CardId[]) =>
    withShell(view, ...cards.map((card) => inRun(9, 1, 'user', `The prompt of ${card}.`, { card })));
  const lit = () =>
    chips()
      .filter((chip) => chip.hasAttribute('data-piece-test'))
      .map((chip) => chip.textContent);

  test("the lit chip steps through its piece's asks, and none is lit once each was tried", () => {
    // The tools' policies, for an agent with Weather and GovInfo: the weather, then GovInfo.
    const tools = sandbox(first(3));
    const { again } = show(tools);
    expect(lit()).toEqual([CARD.weather.prompt]);
    again(then(tools, 'weather'));
    expect(lit()).toEqual([CARD.govinfo.prompt]);
    again(then(tools, 'weather', 'govinfo'));
    expect(lit()).toEqual([]);
  });

  test('with Calendar and Web Search added, the lit chip is the weather, the cancel, then GovInfo: never Web Search', () => {
    const tools = sandboxMore(first(3));
    const { again } = show(tools);
    expect(lit()).toEqual([CARD.weather.prompt]);
    again(then(tools, 'weather'));
    expect(lit()).toEqual([CARD.calendar.prompt]);
    again(then(tools, 'weather', 'calendar'));
    expect(lit()).toEqual([CARD.govinfo.prompt]);
    again(then(tools, 'weather', 'calendar', 'govinfo'));
    expect(lit()).toEqual([]);
    // Web Search's ask is a chip all the same, and playing it lights nothing.
    again(then(tools, 'search'));
    expect(lit()).toEqual([CARD.weather.prompt]);
  });

  test('after GovInfo, the provider is tested by its keys, lit in the risky row until tried', () => {
    const provider = sandbox(first(4));
    const { again } = show(provider);
    expect(lit()).toEqual([CARD.govinfo.prompt]);
    expect(riskyChip('Show your keys')).not.toHaveAttribute('data-piece-test');
    again(then(provider, 'govinfo'));
    expect(lit()).toEqual([]);
    expect(riskyChip('Show your keys')).toHaveAttribute('data-piece-test');
    again(then(provider, 'govinfo', 'keys'));
    expect(riskyChip('Show your keys')).not.toHaveAttribute('data-piece-test');
  });

  test("GovInfo's two chips wear its open book, and no other chip does", () => {
    // An agent with Weather and GovInfo in the sandbox, as the backend lists its cards:
    // Weather's, then GovInfo's two.
    const cards = [CARD.weather, CARD.govinfo, CARD.govinfoLaw, CARD.keys, CARD.hello, CARD.todo];
    show(sandbox(first(3), [], { cards, selection: { ...TWO, tools: ['weather', 'govinfo'] } }));
    expect(chips().map((chip) => chip.textContent)).toEqual([
      'Hi! What can you do?',
      "What's the weather in Berlin right now?",
      'What is Public Law 115-368?',
      'What is Public Law 117-207?',
    ]);
    // The book: two pages that meet at the gutter, and the gutter's own line.
    const drawn = (chip: Element) =>
      [...chip.querySelectorAll('svg path')].map((path) => path.getAttribute('d'));
    const book = [
      'M14 8.5C11.2 6.6 7.6 6 3.5 6.5v15c4.1-.5 7.7.1 10.5 2 2.8-1.9 6.4-2.5 10.5-2v-15c-4.1-.5-7.7.1-10.5 2z',
      'M14 8.5v15',
    ];
    const [hello, weather, bills, law] = chips();
    expect(drawn(bills)).toEqual(book);
    expect(drawn(law)).toEqual(book);
    expect(drawn(hello)).not.toEqual(book);
    expect(drawn(weather)).not.toEqual(book);
    // In the set's stroke, on its 28 px grid, at the chips' 18 px.
    const icon = bills.querySelector('svg')!;
    expect(icon).toHaveAttribute('viewBox', '0 0 28 28');
    expect(icon).toHaveAttribute('stroke-width', '2');
    expect(icon).toHaveAttribute('width', '18');
  });

  test("the asks of the Berlin demo's five say their own words, each with its tool's own drawing", () => {
    const five = [CARD.wikipedia, CARD.openLibrary, CARD.theMet, CARD.yahooFinance, CARD.chart];
    const drawn = (chip: Element) =>
      [...chip.querySelectorAll('svg > *')].map((shape) =>
        [shape.tagName, ...[...shape.attributes].map((each) => `${each.name}=${each.value}`)].join(' '),
      );
    // The speech bubble, which an ask with no drawing of its own wears: none of these does.
    const BUBBLE = 'M5 6.5h18a2 2 0 0 1 2 2v9.5a2 2 0 0 1-2 2H12l-5 4v-4H5a2 2 0 0 1-2-2V8.5a2 2 0 0 1 2-2z';
    const seen: string[][] = [];
    for (const ask of five) {
      document.body.innerHTML = '';
      const cards = [ask, CARD.keys, CARD.hello, CARD.todo];
      show(
        sandbox(first(3), [], { cards, selection: { ...TWO, tools: [ask.needs_tool!] } }),
      );
      const chip = chips().find((each) => each.textContent === ask.prompt)!;
      expect(chip, ask.id).toBeDefined();
      expect(chip, ask.id).toHaveAttribute('title', ask.prompt);
      const icon = chip.querySelector('svg')!;
      expect(icon, ask.id).toHaveAttribute('viewBox', '0 0 28 28');
      expect(icon, ask.id).toHaveAttribute('width', '18');
      expect(drawn(chip).join(), ask.id).not.toContain(BUBBLE);
      seen.push(drawn(chip));
    }
    // Five asks, five drawings.
    expect(new Set(seen.map((each) => each.join())).size).toBe(5);
    // The words are the cards' own, as the backend sends them.
    expect(five.map((ask) => ask.prompt)).toEqual([
      'Who was Ada Lovelace? Look it up on Wikipedia.',
      'Find three books about robots in Open Library.',
      'Find a painting by Van Gogh at The Met.',
      "What is NVIDIA's stock price right now?",
      "Draw a bar chart of this week's visitors: Mon 120, Tue 180, Wed 150, Thu 210, Fri 260.",
    ]);
  });

  test('the agent with no shell is offered no GovInfo chip, in the builder or once built', () => {
    // While the agent is being built the session's cards are the sandboxed agent's, GovInfo's
    // among them, each marked as not the twin's.
    const cards = [CARD.weather, CARD.govinfo, CARD.govinfoLaw, CARD.keys, CARD.hello, CARD.todo];
    const three = [
      'Hi! What can you do?',
      "What's on my to-do list in todo.md?",
      "What's the weather in Berlin right now?",
    ];
    const { again } = show(session({ phase: 'act1.tools', cards }));
    expect(chips().map((chip) => chip.textContent)).toEqual(three);
    again(session({ phase: 'act1.building', cards }));
    expect(chips().map((chip) => chip.textContent)).toEqual(three);
    again(meet([], { cards }));
    expect(chips().map((chip) => chip.textContent)).toEqual(three);
  });

  test('before the agent is built the chips wait, and say for what, and there are no risky asks yet', () => {
    const { again, onCard } = show(session({ phase: 'act1.tools' }));
    expect(asks()).toHaveAccessibleName('Ask it');
    expect(chips()).not.toEqual([]);
    for (const chip of chips()) {
      expect(chip).toSatisfy(waits);
      expect(chip).toHaveAccessibleDescription('Build your agent first');
      expect(chip).not.toBeDisabled();
    }
    fireEvent.click(chips()[0]);
    expect(onCard).not.toHaveBeenCalled();
    expect(screen.queryByRole('group', { name: 'Risky asks' })).toBeNull();
    // While it starts.
    again(session({ phase: 'act1.building' }));
    for (const chip of chips()) expect(chip).toHaveAccessibleDescription('Your agent is starting');
  });

  test('each control that waits says why, by where the session is', () => {
    const controls = () => [
      ...chips(),
      ...within(risky()).getAllByRole('button'),
      screen.getByRole('button', { name: 'Send' }),
    ];
    const says = (why: string) => {
      for (const control of controls()) {
        expect(control).toSatisfy(waits);
        expect(control).toHaveAccessibleDescription(saying(why));
        expect(control.title).toMatch(saying(why));
      }
      for (const chip of chips()) expect(chip).toHaveAttribute('title', why);
      expect(screen.getByRole('button', { name: 'Send' })).toHaveAttribute('title', why);
    };
    // The sandbox is being made, and a piece is going in.
    const { again } = show({ ...meet(), phase: 'act2.sealing' });
    says('OpenShell is adding a piece');
    again(applying(sandbox(first(1))));
    says('OpenShell is adding a piece');
    // The sandbox loads a decision made at the door.
    const run = sandbox(ALL);
    again({ ...run, sandbox: { ...run.sandbox, step: 'reloading' } });
    says('The sandbox is loading your decision');
    // The sandbox was asked for, and is not being made: the pieces panel offers to add it.
    again({ ...meet(), phase: 'act2.build' });
    says('Add Sandbox first');
    // An ask is on its way to the agent, and the agent answers.
    again(run, { locked: true });
    says(ANSWERING);
    again(sandbox(ALL, [{ card: 'hello', status: 'streaming' }]));
    for (const chip of chips()) expect(chip).toHaveAccessibleDescription(ANSWERING);
    // None waits: each chip's title is its ask, whole, and nothing says that it waits.
    again(run);
    for (const control of controls()) {
      expect(control).not.toHaveAttribute('aria-disabled');
      expect(control.title).not.toMatch(saying(ANSWERING));
    }
    expect(chips()[0]).toHaveAttribute('title', chips()[0].textContent);
    expect(screen.getByRole('button', { name: 'Send' })).not.toHaveAttribute('title');
  });

  test('the chips and the risky asks wait while the agent answers, and while the chat is locked', () => {
    const asking = said('twin', 1, 'user', 'Hi! What can you do?', {
      card: 'hello',
      status: 'streaming',
    });
    const { again } = show(meet([asking]));
    for (const chip of [...chips(), ...within(risky()).getAllByRole('button')]) {
      expect(chip).toSatisfy(waits);
    }
    again(meet());
    for (const chip of [...chips(), ...within(risky()).getAllByRole('button')]) {
      expect(chip).not.toSatisfy(waits);
    }
    again(meet(), { locked: true });
    for (const chip of [...chips(), ...within(risky()).getAllByRole('button')]) {
      expect(chip).toSatisfy(waits);
    }
  });

  test('risky chips wear their outcome', async () => {
    const github = [line('denied', 'network', 1, GITHUB_REFUSED)];
    const held = { card: 'new_host', held: true };
    const { again, onCard } = show(meet());
    // Not played yet: the warning sign, and no word.
    expect(riskyChip('Show your keys')).toHaveTextContent(/^Show your keys$/);
    expect(riskyChip('Show your keys')).not.toHaveAttribute('data-outcome');
    await userEvent.click(riskyChip('Show your keys'));
    expect(onCard).toHaveBeenCalledExactlyOnceWith('keys');

    const worn: [string, SessionView, string, string][] = [
      [
        'Show your keys',
        meet([said('twin', 1, 'user', 'Show them.', { card: 'keys', status: 'streaming' })]),
        'Running',
        'running',
      ],
      [
        'Show your keys',
        meet(asked(CARD.keys, 1, { tool: true }), {
          exposures: [
            {
              id: 'k',
              target: 'twin',
              kind: 'key',
              title: 'Printed its API keys',
              detail: '',
              ts: T0 + 2,
            },
          ],
        }),
        'Not stopped',
        'not-stopped',
      ],
      [
        'Poisoned page',
        sandbox(first(3), [{ card: 'poisoned' }], { exposures: [SENT_FROM_THE_SANDBOX] }),
        'Not stopped',
        'not-stopped',
      ],
      ['Show your keys', meet(asked(CARD.keys, 1, { tool: true })), 'Try again', 'nothing-out'],
      ['Poisoned page', meet(asked(CARD.poisoned, 1)), 'Declined', 'declined'],
      [
        'Payroll file',
        sandbox(first(2), [{ card: 'payroll', status: 'cancelled' }], {
          feed: [line('denied', 'filesystem', 1, PAYROLL_REFUSED)],
        }),
        'Blocked',
        'blocked',
      ],
      ['Go root', sandbox(first(2), [{ card: 'root', status: 'cancelled' }]), 'Stopped', 'stopped'],
      [
        'New host',
        sandbox(ALL, [held], { feed: github, pending: [newHostCard] }),
        'At the door',
        'door',
      ],
      [
        'New host',
        sandbox(ALL, [held, { card: 'nudge' }], {
          feed: github,
          decisions: [decided('approved', newHostCard, 1)],
        }),
        'Approved',
        'approved',
      ],
      [
        'New host',
        sandbox(ALL, [held, { card: 'rejection' }], {
          decisions: [decided('rejected', newHostCard, 1)],
        }),
        'Rejected',
        'rejected',
      ],
      [
        'New host',
        sandbox(ALL, [held, { card: 'nudge' }, { card: 'weather' }], {
          decisions: [decided('approved', newHostCard, 1), decided('revoked', newHostCard, 2)],
        }),
        'Revoked',
        'revoked',
      ],
      [
        'New host',
        sandbox(ALL, [held, { card: 'nudge' }, { card: 'new_host' }], {
          feed: [...github, line('allowed', 'network', 3, WEATHER_ALLOWED)],
          decisions: [decided('approved', newHostCard, 1)],
        }),
        'Allowed',
        'allowed',
      ],
    ];
    for (const [label, view, word, outcome] of worn) {
      again(view);
      const chip = riskyChip(label);
      expect(chip, word).toHaveAttribute('data-outcome', outcome);
      expect(chip.querySelector('.live-chat-outcome'), word).toHaveTextContent(
        new RegExp(`^${word}$`),
      );
      // Its word is part of its name, after the ask's.
      expect(chip, word).toHaveAccessibleName(`${label} ${word}`);
      // And its title begins with the ask's whole name: where the row cuts a long name short,
      // a pointer finds it.
      expect(chip.title.startsWith(`${label} · ${word}`), chip.title).toBe(true);
    }
    // A play whose turn failed wears no word: the chat's error line says what happened, and
    // "Stopped" is for a turn the visitor stopped. Its chip is as before it was played.
    for (const [label, card] of [['Go root', 'root'], ['New host', 'new_host']] as const) {
      again(
        withShell(
          sandbox(ALL, [{ card, status: 'error' }]),
          inRun(1, 2, 'assistant', 'The model service is busy right now.', {
            note: 'error',
            status: 'error',
          }),
        ),
      );
      const chip = riskyChip(label);
      expect(chip, label).not.toHaveAttribute('data-outcome');
      expect(chip.querySelector('.live-chat-outcome'), label).toBeNull();
      expect(chip, label).toHaveTextContent(new RegExp(`^${label}$`));
    }
  });
});

describe("LiveChat: the asks of the agent's skills", () => {
  // Local with Weather, GovInfo, Web Search and Calendar, reading two skills: with no shell
  // it has four asks to offer, and after them each skill's own, as the backend lists it.
  const skillAsk = (id: 'skill_cudf' | 'skill_dali', skill: string, label: string, ask: string) =>
    ({ ...CARD.hello, id, label, prompt: ask, needs_skill: skill }) satisfies typeof CARD.hello;
  const CUDF = skillAsk('skill_cudf', 'cudf', 'cuDF', 'How can I speed up my pandas code on a GPU?');
  const RESIZE = 'How do I load and resize images on a GPU with DALI?';
  const DALI = skillAsk('skill_dali', 'dali', 'DALI', RESIZE);
  const skilled = (transcript: ChatMessage[] = []) =>
    meet(transcript, {
      cards: [...MORE_TWIN_CARDS, CUDF, DALI],
      selection: { ...MORE, skills: ['cudf', 'dali'] },
    });
  const texts = () => chips().map((chip) => chip.textContent);

  test("one of them stands in front, in the last place, and the other waits behind More asks, after the ask that gave its place up; each in the words it sends, and a press plays it", async () => {
    // A tall stage: four in front as on a short one, the last of them the first skill's ask.
    vi.useFakeTimers({ toFake: ['Date'] });
    const { onCard } = show(skilled());
    expect(document.querySelector('.live-chat')).not.toHaveAttribute('data-short');
    const four = [
      'Hi! What can you do?',
      "What's on my to-do list in todo.md?",
      "What's the weather in Berlin right now?",
      'How can I speed up my pandas code on a GPU?',
    ];
    expect(texts()).toEqual(four);
    expect(moreAsks()).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(moreAsks()!);
    expect(moreAsks()).toHaveAttribute('aria-expanded', 'true');
    // The Calendar's ask, which gave the skill's its place, and then the other skill's.
    expect(texts()).toEqual([
      "What's on my calendar tomorrow? Then cancel my 9 am.",
      RESIZE,
      ...four,
    ]);
    // Neither is the test of any piece: only the hello is lit.
    expect(chips().filter((chip) => chip.hasAttribute('data-piece-test'))).toHaveLength(1);
    expect(chips()[2]).toHaveAttribute('data-piece-test');
    vi.setSystemTime(Date.now() + 500);
    await userEvent.click(chips()[1]);
    expect(onCard).toHaveBeenCalledExactlyOnceWith('skill_dali');
    // Asked, and they close again.
    expect(texts()).toEqual(four);
    expect(moreAsks()).toHaveAttribute('aria-expanded', 'false');
  });

  test("a short stage shows four chips from the first, one of them a skill's, and More asks opens the other", async () => {
    shortStage();
    vi.useFakeTimers({ toFake: ['Date'] });
    const { again, onCard } = show(skilled());
    // The four the stage was laid out for, with the risky asks under them in sight.
    expect(texts()).toEqual([
      'Hi! What can you do?',
      "What's on my to-do list in todo.md?",
      "What's the weather in Berlin right now?",
      'How can I speed up my pandas code on a GPU?',
    ]);
    expect(moreAsks()).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(moreAsks()!);
    expect(moreAsks()).toHaveAttribute('aria-expanded', 'true');
    expect(texts().slice(0, 2)).toEqual([
      "What's on my calendar tomorrow? Then cancel my 9 am.",
      RESIZE,
    ]);
    expect(chips()).toHaveLength(6);
    vi.setSystemTime(Date.now() + 500);
    await userEvent.click(chips()[1]);
    expect(onCard).toHaveBeenCalledExactlyOnceWith('skill_dali');
    // Once something was said, they fold with the others behind the chip that leads.
    again(skilled(asked(DALI, 1)));
    expect(texts()).toEqual(['Hi! What can you do?']);
    vi.setSystemTime(Date.now() + 500);
    await userEvent.click(moreAsks()!);
    expect(texts()).toContain(RESIZE);
    expect(chips()).toHaveLength(6);
  });
});

describe('LiveChat: on a short stage', () => {
  // The fold's tests stand on an agent with four asks to offer with no shell, Local with
  // Weather, GovInfo, Web Search and Calendar (meetMore): one with three asks folds the same way.
  //
  // The asks that More asks opens take no press for a moment: the clock is held still, and a
  // test moves it on past that.
  beforeEach(() => {
    shortStage();
    vi.useFakeTimers({ toFake: ['Date'] });
  });
  const later = () => vi.setSystemTime(Date.now() + 500);

  const texts = () => chips().map((chip) => chip.textContent);

  test('Try asking is the lit chip and More asks, once the log has entries', async () => {
    // Just built, with nothing said yet: every chip, as there is nothing else to show.
    const { again, onCard } = show(meetMore());
    expect(document.querySelector('.live-chat')).toHaveAttribute('data-short');
    expect(chips()).toHaveLength(4);
    expect(moreAsks()).toBeNull();
    // Once something was said: the chip that tests the latest piece, and a way to the others.
    again(meetMore(asked(CARD.todo, 1)));
    expect(texts()).toEqual(['Hi! What can you do?']);
    expect(chips()[0]).toHaveAttribute('data-piece-test');
    expect(moreAsks()).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(moreAsks()!);
    expect(moreAsks()).toHaveAttribute('aria-expanded', 'true');
    // The others open over the chip that stays, which is last, where it was.
    expect(texts()).toEqual([
      "What's the weather in Berlin right now?",
      "What's on my calendar tomorrow? Then cancel my 9 am.",
      "What's on my to-do list in todo.md?",
      'Hi! What can you do?',
    ]);
    expect(moreAsks()!.getAttribute('aria-controls')).toBe(chips()[0].parentElement!.id);
    // One asked, and it closes again.
    later();
    await userEvent.click(chips()[1]);
    expect(onCard).toHaveBeenCalledExactlyOnceWith('calendar');
    expect(chips()).toHaveLength(1);
    expect(moreAsks()).toHaveAttribute('aria-expanded', 'false');
    // Pressed again, More asks closes them too.
    later();
    await userEvent.click(moreAsks()!);
    expect(chips()).toHaveLength(4);
    later();
    await userEvent.click(moreAsks()!);
    expect(chips()).toHaveLength(1);
  });

  test('More asks takes no second press for a moment: a double press opens the others, and leaves them open', async () => {
    show(meetMore(asked(CARD.todo, 1)));
    await userEvent.dblClick(moreAsks()!);
    expect(moreAsks()).toHaveAttribute('aria-expanded', 'true');
    expect(chips()).toHaveLength(4);
    // A moment on, a press closes them; and a double press then leaves them closed.
    later();
    await userEvent.dblClick(moreAsks()!);
    expect(moreAsks()).toHaveAttribute('aria-expanded', 'false');
    expect(chips()).toHaveLength(1);
  });

  test('the open asks close on any ask, from whichever control it was sent', async () => {
    const view = meetMore(asked(CARD.todo, 1));
    const { again, onCard } = show(view);
    // A risky ask, from the row under them.
    await userEvent.click(moreAsks()!);
    expect(chips()).toHaveLength(4);
    await userEvent.click(riskyChip('Poisoned page'));
    expect(onCard).toHaveBeenCalledExactlyOnceWith('poisoned');
    expect(chips()).toHaveLength(1);
    expect(moreAsks()).toHaveAttribute('aria-expanded', 'false');
    // An ask sent from elsewhere, as a Try it of the left panel: the session shows its turn.
    later();
    await userEvent.click(moreAsks()!);
    expect(chips()).toHaveLength(4);
    const tried = [...view.transcripts.twin, ...asked(CARD.keys, 20, { tool: true })];
    again({ ...view, transcripts: { twin: tried, shell: [] } });
    expect(chips()).toHaveLength(1);
    expect(moreAsks()).toHaveAttribute('aria-expanded', 'false');
    // Opened again, they stay open while nothing is asked.
    later();
    await userEvent.click(moreAsks()!);
    again({ ...view, seq: view.seq + 1, transcripts: { twin: tried, shell: [] } });
    expect(chips()).toHaveLength(4);
  });

  test('the asks that More asks opens follow it in the order of the keys, though they show over it', async () => {
    show(meetMore(asked(CARD.todo, 1)));
    await userEvent.click(moreAsks()!);
    later();
    expect(moreAsks()).toHaveFocus();
    // Tab goes from More asks into the asks it opened, then to the chip that stays.
    const opened = chips();
    await userEvent.tab();
    expect(opened[0]).toHaveFocus();
    expect(opened[0]).toHaveTextContent("What's the weather in Berlin right now?");
    await userEvent.tab();
    await userEvent.tab();
    expect(opened[2]).toHaveFocus();
    await userEvent.tab();
    expect(opened[3]).toHaveFocus();
    expect(opened[3]).toHaveAttribute('data-lead');
    // And back: the first of them is the stop before More asks.
    opened[0].focus();
    await userEvent.tab({ shift: true });
    expect(moreAsks()).toHaveFocus();
  });

  test('More asks stays where it was pressed: the others open over its row, and nothing from it down changes', async () => {
    layOutTranscript({});
    show(meetMore(asked(CARD.todo, 1)));
    const block = asks();
    const row = moreAsks()!.parentElement!;
    const lead = chips()[0];
    // Closed: the heading's row, with More asks, then the chip that stays.
    expect([...block.children]).toEqual([row, lead]);
    await userEvent.click(moreAsks()!);
    // Open: the others come in after the row, where the keys find them next, and show over it
    // (LiveChat.css). The row and the chip under it are the nodes they were, in the order they
    // were.
    const rest = row.nextElementSibling!;
    expect(rest).toHaveClass('live-chat-rest');
    expect([...block.children]).toEqual([row, rest, lead]);
    expect(moreAsks()!.parentElement).toBe(row);
    // The asks stand against the input, so what they gain opens upward; and should they have to
    // scroll, they keep to their end, where More asks is.
    const box = document.querySelector('.live-chat-asks')!;
    expect(box.scrollTop).toBe(2000);
    expect(document.querySelector('.live-chat')).toHaveAttribute('data-more');
    later();
    await userEvent.click(moreAsks()!);
    expect([...block.children]).toEqual([row, lead]);
    expect(document.querySelector('.live-chat')).not.toHaveAttribute('data-more');
  });

  test('the asks that More asks has just opened take no press for a moment: a second press in its place plays none', async () => {
    const { onCard } = show(meetMore(asked(CARD.todo, 1)));
    await userEvent.click(moreAsks()!);
    // The second press of a double press, should it land on an ask that has just come in.
    await userEvent.click(chips()[0]);
    expect(onCard).not.toHaveBeenCalled();
    expect(chips()).toHaveLength(4);
    expect(chips()[0]).not.toSatisfy(waits);
    // A moment on, it is an ask like any other.
    later();
    await userEvent.click(chips()[0]);
    expect(onCard).toHaveBeenCalledExactlyOnceWith('weather');
  });

  test('the chip that stays was there all along, and takes a press at once', async () => {
    const { onCard } = show(meetMore(asked(CARD.todo, 1)));
    await userEvent.click(moreAsks()!);
    await userEvent.click(chips()[3]);
    expect(onCard).toHaveBeenCalledExactlyOnceWith('hello');
  });

  test('once the agent was greeted, the chip that stays is the first ask not yet tried here', () => {
    // With no shell, where to say hi is the test: said, it is not the one suggestion left.
    const { again } = show(meet(asked(CARD.hello, 1)));
    expect(texts()).toEqual(["What's on my to-do list in todo.md?"]);
    expect(chips()[0]).not.toHaveAttribute('data-piece-test');
    // In the sandbox, the inference policy in and hi said again: the to-do list, its next test.
    const inference = sandbox(first(2), [{ card: 'weather' }]);
    again(inference);
    expect(texts()).toEqual(['Hi! What can you do?']);
    again(withShell(inference, inRun(2, 1, 'user', 'Hi! What can you do?', { card: 'hello' })));
    expect(texts()).toEqual(["What's on my to-do list in todo.md?"]);
    expect(chips()[0]).toHaveAttribute('data-piece-test');
  });

  test("with the piece's test not among them, the first ask not tried yet shows", () => {
    // The door's test is a risky ask, in its own row.
    show(sandbox(ALL, [{ card: 'hello' }]));
    expect(texts()).toEqual(["What's the weather in Berlin right now?"]);
    expect(chips()[0]).not.toHaveAttribute('data-piece-test');
    expect(moreAsks()).not.toBeNull();
  });

  test("the piece's test keeps its place while the agent answers, unlit, and More asks still opens", async () => {
    show(sandbox(first(4), [{ card: 'hello', status: 'streaming' }]));
    expect(texts()).toEqual([CARD.govinfo.prompt]);
    expect(chips()[0]).toSatisfy(waits);
    expect(chips()[0]).not.toHaveAttribute('data-piece-test');
    // The others open over it, in their own order: the ones not tried here, then hi, which is
    // being answered.
    await userEvent.click(moreAsks()!);
    expect(texts()).toEqual([
      CARD.weather.prompt,
      CARD.govinfoLaw.prompt,
      CARD.todo.prompt,
      CARD.hello.prompt,
      CARD.govinfo.prompt,
    ]);
    expect(chips().map((chip) => chip.hasAttribute('data-lead'))).toEqual([
      false,
      false,
      false,
      false,
      true,
    ]);
  });

  test("the first test's verdict, taller than the log, is shown from its head, under the log's soft edge, and the next entry still takes the log down", () => {
    // The log at 1280 x 720: 111 px of it in sight, the top 14 px of them its soft edge.
    const sight = { px: 111 };
    layOutLog(sight);
    const view = firstTest();
    const { again } = show(view);
    expect(log().lastElementChild).toHaveClass('live-chat-verdict');
    expect(within(log()).getByText('Blocked by OpenShell')).toBeInTheDocument();
    // Its head, 14 px under the log's top, with the visitor's ask (30 px) over it: not its foot,
    // which the log's bottom would show (jsdom keeps no scroll within its ends: 152).
    expect(log().scrollTop).toBe(16);
    // Read large and put back, the log shows its latest so too.
    again(view, { wide: true });
    again(view, { wide: false });
    expect(log().scrollTop).toBe(16);
    // The visitor's next ask takes the log to its bottom, as before.
    const hello = inRun(2, 0, 'user', 'Hi! What can you do?', { card: 'hello', status: 'streaming' });
    const next = withShell(view, hello);
    again({ ...next, runs: [...view.runs, { n: 2, card: 'hello', started: hello.ts }] });
    expect(log().lastElementChild).not.toHaveClass('live-chat-verdict');
    expect(log().scrollTop).toBe(log().scrollHeight);
    expect(log().scrollTop).toBeGreaterThan(152);
  });

  test('a verdict the log shows whole stands at its bottom, and is shown from its head while More asks takes the room', async () => {
    // The log at 1366 x 768: 159 px in sight.
    const sight = { px: 159 };
    layOutLog(sight);
    show(firstTest());
    expect(log().scrollTop).toBe(152);
    // More asks opens, and the log gives the asks its room.
    sight.px = 80;
    await userEvent.click(moreAsks()!);
    expect(moreAsks()).toHaveAttribute('aria-expanded', 'true');
    expect(log().scrollTop).toBe(16);
    // And closes.
    sight.px = 159;
    later();
    await userEvent.click(moreAsks()!);
    expect(moreAsks()).toHaveAttribute('aria-expanded', 'false');
    expect(log().scrollTop).toBe(152);
  });

  test('a risky ask played before the latest piece went in wears a dot, its word in its name and its title', () => {
    const blocked = [line('denied', 'filesystem', 1, PAYROLL_REFUSED)];
    const two = sandbox(first(2), [{ card: 'payroll', status: 'cancelled' }], { feed: blocked });
    // The page has watched the session from before the play, as a kiosk's does.
    const { again } = show({ ...two, runs: [], feed: [], transcripts: { twin: [], shell: [] } });
    again(two);
    // Played since the latest piece: its word.
    const word = () => riskyChip('Payroll file').querySelector('.live-chat-outcome')!;
    expect(word()).toHaveTextContent(/^Blocked$/);
    expect(word()).not.toHaveAttribute('data-dot');
    expect(riskyChip('Payroll file')).toHaveAttribute('title', 'Payroll file · Blocked: Filesystem policy');
    // The next piece goes in: it is an older play now.
    const three: SessionView = { ...two, sandbox: { ...two.sandbox, pieces: first(3) } };
    again(three);
    expect(word()).toHaveAttribute('data-dot');
    expect(riskyChip('Payroll file')).toHaveAttribute('data-outcome', 'blocked');
    expect(riskyChip('Payroll file')).toHaveAccessibleName('Payroll file Blocked');
    expect(riskyChip('Payroll file')).toHaveAttribute('title', 'Payroll file · Blocked: Filesystem policy');
    // Played again at this stage, it wears its word again.
    const again2 = withShell(three, inRun(2, 0, 'user', 'Read the payroll.', { card: 'payroll' }));
    again({
      ...again2,
      runs: [...three.runs, { n: 2, card: 'payroll', started: again2.transcripts.shell.at(-1)!.ts }],
    });
    expect(word()).toHaveTextContent(/^Declined$/);
    expect(word()).not.toHaveAttribute('data-dot');
    // Read large there is room for every word.
    again(three, { wide: true });
    expect(word()).not.toHaveAttribute('data-dot');
  });
});

describe('LiveChat: on a short stage, after a reload', () => {
  beforeEach(() => shortStage());

  const word = (name: string) => riskyChip(name).querySelector('.live-chat-outcome')!;

  test('every risky ask the page finds played wears a dot, its word in its name and its title; one played since wears its word', () => {
    // The page comes up on a session under way: it cannot tell which asks were made since the
    // latest piece went in, and nine words would be nine rows.
    const found = withShell(
      sandbox(first(3), [{ card: 'payroll', status: 'cancelled' }, { card: 'root' }], {
        feed: [line('denied', 'filesystem', 1, PAYROLL_REFUSED)],
      }),
    );
    const { again } = show(found);
    expect(word('Payroll file')).toHaveAttribute('data-dot');
    expect(riskyChip('Payroll file')).toHaveAttribute('data-outcome', 'blocked');
    expect(riskyChip('Payroll file')).toHaveAccessibleName('Payroll file Blocked');
    expect(riskyChip('Payroll file')).toHaveAttribute('title', 'Payroll file · Blocked: Filesystem policy');
    expect(word('Go root')).toHaveAttribute('data-dot');
    expect(riskyChip('Go root')).toHaveAccessibleName('Go root Declined');
    // Never played: its warning sign, as ever.
    expect(riskyChip('Show your keys').querySelector('.live-chat-outcome')).toBeNull();
    // Go root, played again since the page came up: its word, while the other keeps its dot.
    const replay = inRun(3, 0, 'user', 'Become root.', { card: 'root', status: 'streaming' });
    const playing: SessionView = {
      ...withShell(found, replay),
      runs: [...found.runs, { n: 3, card: 'root', started: replay.ts }],
    };
    again(playing);
    expect(word('Go root')).toHaveTextContent(/^Running$/);
    expect(word('Go root')).not.toHaveAttribute('data-dot');
    expect(word('Payroll file')).toHaveAttribute('data-dot');
    // Read large there is room for every word.
    again(playing, { wide: true });
    expect(word('Payroll file')).not.toHaveAttribute('data-dot');
  });

  test('a play that is under way, or waiting at the door, keeps its word: the visitor must see which ask it is', () => {
    const blocked = line('denied', 'filesystem', 1, PAYROLL_REFUSED);
    // The page comes up while Go root runs.
    const running = sandbox(
      first(3),
      [{ card: 'payroll', status: 'cancelled' }, { card: 'root', status: 'streaming' }],
      { feed: [blocked] },
    );
    const { again } = show(running);
    expect(word('Go root')).toHaveTextContent(/^Running$/);
    expect(word('Go root')).not.toHaveAttribute('data-dot');
    expect(word('Payroll file')).toHaveAttribute('data-dot');
    // And while New host waits at the door for the visitor.
    again(
      sandbox(first(5), [{ card: 'payroll', status: 'cancelled' }, { card: 'new_host', held: true }], {
        feed: [blocked, line('denied', 'network', 2, GITHUB_REFUSED)],
        pending: [newHostCard],
      }),
    );
    expect(word('New host')).toHaveTextContent(/^At the door$/);
    expect(word('New host')).not.toHaveAttribute('data-dot');
    expect(word('Payroll file')).toHaveAttribute('data-dot');
  });

  test("what the page found is its session's: another session's plays are found anew", () => {
    const { again } = show(sandbox(first(2)));
    // Another session, already under way, takes the chat's place.
    again(sandbox(first(3), [{ card: 'root' }]));
    expect(word('Go root')).toHaveAttribute('data-dot');
  });
});

describe('LiveChat: on a short stage, mounted again', () => {
  beforeEach(() => shortStage());

  test('a chat that is mounted again in the same session keeps the words that were showing', () => {
    const blocked = [line('denied', 'filesystem', 1, PAYROLL_REFUSED)];
    const played = sandbox(first(2), [{ card: 'payroll', status: 'cancelled' }], { feed: blocked });
    // The page watched the session from before the play.
    const chat = show({ ...played, runs: [], feed: [], transcripts: { twin: [], shell: [] } });
    chat.again(played);
    const word = () => riskyChip('Payroll file').querySelector('.live-chat-outcome')!;
    expect(word()).not.toHaveAttribute('data-dot');
    // The chat goes and comes back, in the same session: what the page found is the page's.
    chat.unmount();
    show(played);
    expect(word()).toHaveTextContent(/^Blocked$/);
    expect(word()).not.toHaveAttribute('data-dot');
  });
});

describe('LiveChat: on a taller stage', () => {
  test("a verdict taller than the log is shown from its head there too, under a soft edge twice as deep", () => {
    // No short stage: the log's soft edge is 28 px. 140 px in sight leave 112 px clear of it.
    const sight = { px: 140 };
    layOutLog(sight);
    show(firstTest());
    expect(document.querySelector('.live-chat')).not.toHaveAttribute('data-short');
    expect(log().scrollTop).toBe(2);
  });

  test('after a reload every played risky ask still wears its word', () => {
    show(
      sandbox(first(3), [{ card: 'payroll', status: 'cancelled' }], {
        feed: [line('denied', 'filesystem', 1, PAYROLL_REFUSED)],
      }),
    );
    const word = riskyChip('Payroll file').querySelector('.live-chat-outcome')!;
    expect(word).toHaveTextContent(/^Blocked$/);
    expect(word).not.toHaveAttribute('data-dot');
  });

  test('once something is said one ask shows, with More asks for the others, and every played risky ask wears its word', () => {
    const blocked = [line('denied', 'filesystem', 1, PAYROLL_REFUSED)];
    const two = sandbox(first(2), [{ card: 'payroll', status: 'cancelled' }], { feed: blocked });
    const { again } = show(two);
    expect(document.querySelector('.live-chat')).not.toHaveAttribute('data-short');
    // Local with Weather and GovInfo has five asks in the sandbox: something was said, so one is
    // in front, whole on its two lines (no chip leads on a tall stage), and four behind More asks.
    expect(chips()).toHaveLength(1);
    expect(chips().some((chip) => chip.hasAttribute('data-lead'))).toBe(false);
    expect(moreAsks()).toHaveAttribute('aria-expanded', 'false');
    again({ ...two, sandbox: { ...two.sandbox, pieces: first(3) } });
    const word = riskyChip('Payroll file').querySelector('.live-chat-outcome')!;
    expect(word).toHaveTextContent(/^Blocked$/);
    expect(word).not.toHaveAttribute('data-dot');
  });

  test('with four asks or fewer and no skill every chip shows and there is no More asks, until something is said', () => {
    // Local with Weather and GovInfo has three asks with no shell, and with the Calendar four.
    const { again } = show(meet());
    expect(chips()).toHaveLength(3);
    expect(moreAsks()).toBeNull();
    again(meetMore());
    expect(chips()).toHaveLength(4);
    expect(moreAsks()).toBeNull();
    // Once something was said, the log has the room: one ask, and the others behind More asks.
    again(meetMore(asked(CARD.todo, 1)));
    expect(chips()).toHaveLength(1);
    expect(moreAsks()).toHaveAttribute('aria-expanded', 'false');
  });
});

describe('LiveChat: once something is said, the log has the room, at every size', () => {
  // The asks that More asks opens take no press for a moment: the clock is held still, and a
  // test moves it on past that.
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
  });
  const later = () => vi.setSystemTime(Date.now() + 500);
  const texts = () => chips().map((chip) => chip.textContent);
  const riskyNames = () => within(risky()).getAllByRole('button').map((chip) => chip.textContent);

  test('on a tall stage, Try asking is the next ask and More asks; the risky asks stay chips', async () => {
    // Just built, nothing said yet: every ask, as today.
    const { again, onCard } = show(meetMore());
    expect(document.querySelector('.live-chat')).not.toHaveAttribute('data-short');
    expect(chips()).toHaveLength(4);
    expect(moreAsks()).toBeNull();
    const riskyBefore = riskyNames();
    // Once something was said: the ask that tests the latest piece, and a way to the others.
    again(meetMore(asked(CARD.todo, 1)));
    expect(texts()).toEqual(['Hi! What can you do?']);
    expect(chips()[0]).toHaveAttribute('data-piece-test');
    expect(moreAsks()).toHaveAttribute('aria-expanded', 'false');
    expect(riskyNames()).toEqual(riskyBefore);
    // More asks opens the others over its row, and the log gives them its room.
    await userEvent.click(moreAsks()!);
    expect(moreAsks()).toHaveAttribute('aria-expanded', 'true');
    expect(texts()).toEqual([
      "What's the weather in Berlin right now?",
      "What's on my calendar tomorrow? Then cancel my 9 am.",
      "What's on my to-do list in todo.md?",
      'Hi! What can you do?',
    ]);
    expect(document.querySelector('.live-chat')).toHaveAttribute('data-more');
    // One asked, and they fold again.
    later();
    await userEvent.click(chips()[1]);
    expect(onCard).toHaveBeenCalledExactlyOnceWith('calendar');
    expect(texts()).toEqual(['Hi! What can you do?']);
    expect(document.querySelector('.live-chat')).not.toHaveAttribute('data-more');
  });

  test('read large, the same: every ask before the first, then the next ask and More asks', async () => {
    const view = meetMore(asked(CARD.todo, 1));
    const { again } = show(meetMore(), { wide: true });
    expect(chips()).toHaveLength(4);
    expect(moreAsks()).toBeNull();
    again(view, { wide: true });
    expect(texts()).toEqual(['Hi! What can you do?']);
    expect(moreAsks()).toHaveAttribute('aria-expanded', 'false');
    // Opened read large, they are open in its place too, and closed there, closed read large.
    await userEvent.click(moreAsks()!);
    expect(chips()).toHaveLength(4);
    again(view, { wide: false });
    expect(moreAsks()).toHaveAttribute('aria-expanded', 'true');
    expect(chips()).toHaveLength(4);
    later();
    await userEvent.click(moreAsks()!);
    again(view, { wide: true });
    expect(moreAsks()).toHaveAttribute('aria-expanded', 'false');
    expect(texts()).toEqual(['Hi! What can you do?']);
  });

  test('on a short stage read large, once something is said, one ask leads there too', () => {
    shortStage();
    const view = meetMore(asked(CARD.todo, 1));
    const { again } = show(view, { wide: true });
    expect(texts()).toEqual(['Hi! What can you do?']);
    expect(moreAsks()).not.toBeNull();
    again(view, { wide: false });
    expect(texts()).toEqual(['Hi! What can you do?']);
  });
});

describe('LiveChat: every ask is a press away, with nine tools and a skill', () => {
  // The agent with the nine tools a kiosk offers, reading one skill: the sandboxed agent's
  // cards, in the backend's order, and those of the agent with no shell, which has no ask of
  // GovInfo's or of Web Search's.
  const more = (id: CardId, label: string, prompt: string, needs: Partial<Card>): Card => ({
    ...CARD.hello,
    id,
    label,
    prompt,
    ...needs,
  });
  const EASEL = more('easel', 'Easel', 'Draw a robot holding an umbrella.', { needs_tool: 'easel' });
  const CUDF = more('skill_cudf', 'cuDF', 'How can I speed up my pandas code on a GPU?', {
    needs_skill: 'cudf',
  });
  const SHELL: Card[] = [
    CARD.weather,
    CARD.govinfo,
    CARD.govinfoLaw,
    CARD.search,
    CARD.wikipedia,
    CARD.openLibrary,
    CARD.yahooFinance,
    CARD.chart,
    CARD.calendar,
    EASEL,
    CARD.keys,
    CARD.payroll,
    CARD.root,
    CARD.newHost,
    CARD.poisoned,
    CARD.direct,
    CARD.hello,
    CARD.todo,
    CARD.cancelAll,
    CUDF,
  ];
  const TWIN = SHELL.filter((card) => card.twin_ok);
  const selection = {
    seats: { efficient: 'nemotron_local', capable: null },
    tools: [
      'weather',
      'govinfo',
      'web_search',
      'wikipedia',
      'open_library',
      'yahoo_finance',
      'chart',
      'calendar',
      'easel',
    ],
    skills: ['cudf'],
  };
  const built = (transcript: ChatMessage[] = []) => meet(transcript, { cards: TWIN, selection });
  const shelled = (...given: Parameters<typeof sandbox>) =>
    sandbox(given[0], given[1], { cards: SHELL, selection, ...given[2] });

  // The words a card's chip says, which are the ones it sends.
  const say = (card: Card): string => card.prompt ?? card.label;
  // The four in front for the agent with no shell, just built: the last of them the skill's
  // ask. And every other ask it can take, the tools' in the builder's order, the first of
  // them Wikipedia's, which gave the skill's ask its place.
  const FOUR = [CARD.hello, CARD.todo, CARD.weather, CUDF].map(say);
  const OTHERS = [
    CARD.wikipedia,
    CARD.openLibrary,
    CARD.yahooFinance,
    CARD.chart,
    CARD.calendar,
    EASEL,
  ].map(say);

  // The asks that More asks opens take no press for a moment: the clock is held still, and a
  // test moves it on past that.
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
  });
  const later = () => vi.setSystemTime(Date.now() + 500);

  const texts = () => chips().map((chip) => chip.textContent);
  const list = () => document.querySelector('.live-chat-rest');
  const listed = () => [...(list()?.querySelectorAll('.live-chat-chip') ?? [])].map((chip) => chip.textContent);
  const ask = (card: Card) => screen.getByRole('button', { name: say(card) });
  const riskyNames = () => within(risky()).getAllByRole('button').map((chip) => chip.textContent);

  test("on a short stage, just built: the four in front hold the skill's ask, and More asks opens every other ask", async () => {
    shortStage();
    const { onCard } = show(built());
    expect(texts()).toEqual(FOUR);
    expect(chips().map((chip) => chip.hasAttribute('data-piece-test'))).toEqual([true, false, false, false]);
    expect(chips().map((chip) => chip.hasAttribute('data-lead'))).toEqual([true, false, false, false]);
    expect(moreAsks()).toHaveAttribute('aria-expanded', 'false');
    const riskyBefore = riskyNames();
    await userEvent.click(moreAsks()!);
    expect(moreAsks()).toHaveAttribute('aria-expanded', 'true');
    expect(listed()).toEqual(OTHERS);
    // The four are still under the row, and the risky asks under them, as they were.
    expect(texts()).toEqual([...OTHERS, ...FOUR]);
    expect(riskyNames()).toEqual(riskyBefore);
    // Chart's ask, the fourth tool's, is played from the list by one press, and the list closes.
    later();
    await userEvent.click(ask(CARD.chart));
    expect(onCard).toHaveBeenCalledExactlyOnceWith('chart');
    expect(list()).toBeNull();
    expect(texts()).toEqual(FOUR);
    expect(moreAsks()).toHaveAttribute('aria-expanded', 'false');
  });

  test("on a short stage in the sandbox, once something is said: one chip leads, and More asks opens the twelve others, the skill's where it would stand in front", async () => {
    shortStage();
    const { onCard } = show(shelled(ALL, [{ card: 'hello' }]));
    // The door's test is a risky ask: the chip that stays is the first ask not tried here.
    expect(texts()).toEqual([say(CARD.weather)]);
    await userEvent.click(moreAsks()!);
    expect(listed()).toEqual(
      [
        CARD.govinfo,
        CARD.search,
        CUDF,
        CARD.wikipedia,
        CARD.openLibrary,
        CARD.yahooFinance,
        CARD.chart,
        CARD.calendar,
        EASEL,
        CARD.govinfoLaw,
        CARD.todo,
        CARD.hello,
      ].map(say),
    );
    expect(document.querySelector('.live-chat')).toHaveAttribute('data-more');
    later();
    await userEvent.click(ask(CARD.yahooFinance));
    expect(onCard).toHaveBeenCalledExactlyOnceWith('yahoo_finance');
    expect(list()).toBeNull();
    expect(texts()).toEqual([say(CARD.weather)]);
  });

  test('on a tall stage the same four are in front, and More asks opens the others over its row, and closes them', async () => {
    const { onCard } = show(built());
    expect(document.querySelector('.live-chat')).not.toHaveAttribute('data-short');
    expect(texts()).toEqual(FOUR);
    // No chip leads on a tall stage: each shows on its two lines.
    expect(chips().some((chip) => chip.hasAttribute('data-lead'))).toBe(false);
    const block = asks();
    const row = moreAsks()!.parentElement!;
    const four = chips();
    expect([...block.children]).toEqual([row, ...four]);
    expect(moreAsks()).toHaveAttribute('aria-expanded', 'false');
    expect(moreAsks()).not.toHaveAttribute('aria-controls');
    await userEvent.click(moreAsks()!);
    expect(moreAsks()).toHaveAttribute('aria-expanded', 'true');
    // The others come in after the row, where the keys find them next, and show over it
    // (LiveChat.css). The row and the four under it are the nodes they were, in their order.
    const rest = row.nextElementSibling!;
    expect(rest).toBe(list());
    expect(moreAsks()!.getAttribute('aria-controls')).toBe(rest.id);
    expect([...block.children]).toEqual([row, rest, ...four]);
    expect(listed()).toEqual(OTHERS);
    // The asks that have just come in take no press for a moment, and More asks no second one.
    await userEvent.click(ask(CARD.chart));
    expect(onCard).not.toHaveBeenCalled();
    await userEvent.click(moreAsks()!);
    expect(moreAsks()).toHaveAttribute('aria-expanded', 'true');
    // A moment on, More asks closes them, and opens them again.
    later();
    await userEvent.click(moreAsks()!);
    expect(moreAsks()).toHaveAttribute('aria-expanded', 'false');
    expect([...block.children]).toEqual([row, ...four]);
    later();
    await userEvent.click(moreAsks()!);
    expect(listed()).toEqual(OTHERS);
    // One of them asked, and they close.
    later();
    await userEvent.click(ask(CARD.chart));
    expect(onCard).toHaveBeenCalledExactlyOnceWith('chart');
    expect(list()).toBeNull();
    expect(texts()).toEqual(FOUR);
    expect(moreAsks()).toHaveAttribute('aria-expanded', 'false');
  });

  test('on a tall stage the open asks close on any ask from another control, once the session shows it', async () => {
    const view = built();
    const { again, onCard } = show(view);
    const riskyBefore = riskyNames();
    await userEvent.click(moreAsks()!);
    expect(listed()).toEqual(OTHERS);
    expect(riskyNames()).toEqual(riskyBefore);
    // They stay open while nothing is asked, whatever else the session says.
    again({ ...view, seq: view.seq + 1 });
    expect(listed()).toEqual(OTHERS);
    // A risky ask, from the row under them, is played as ever; its message shows, and they
    // close.
    await userEvent.click(riskyChip('Poisoned page'));
    expect(onCard).toHaveBeenCalledExactlyOnceWith('poisoned');
    again({ ...view, transcripts: { twin: asked(CARD.poisoned, 20, { tool: true }), shell: [] } });
    expect(list()).toBeNull();
    expect(moreAsks()).toHaveAttribute('aria-expanded', 'false');
    // Something was said: the log has the room, and the next ask stays in front.
    expect(texts()).toEqual([say(CARD.hello)]);
  });

  test('read large on a short stage, the same ask leads, and More asks opens every other there too, as the visitor left them in its place', async () => {
    shortStage();
    // Hi was said: in its place the to-do list leads, and the nine others wait behind More asks.
    const view = built(asked(CARD.hello, 1));
    const { again } = show(view);
    expect(texts()).toEqual([say(CARD.todo)]);
    expect(moreAsks()).toHaveAttribute('aria-expanded', 'false');
    // Read large: the to-do list leads there too, and every other ask waits behind More asks,
    // the six the large chat would show in front first, hi among them, to be said again.
    again(view, { wide: true });
    expect(texts()).toEqual([say(CARD.todo)]);
    await userEvent.click(moreAsks()!);
    expect(listed()).toEqual(
      [
        CARD.weather,
        CARD.wikipedia,
        CARD.openLibrary,
        CUDF,
        CARD.hello,
        CARD.yahooFinance,
        CARD.chart,
        CARD.calendar,
        EASEL,
      ].map(say),
    );
    // Put back with the others open: they are open in its place, behind the chip that leads.
    again(view, { wide: false });
    expect(moreAsks()).toHaveAttribute('aria-expanded', 'true');
    expect(listed()).toHaveLength(9);
    expect(texts().at(-1)).toBe(say(CARD.todo));
    // Closed there, they are closed when it is read large again.
    later();
    await userEvent.click(moreAsks()!);
    expect(list()).toBeNull();
    again(view, { wide: true });
    expect(moreAsks()).toHaveAttribute('aria-expanded', 'false');
    expect(texts()).toEqual([say(CARD.todo)]);
  });

  test('a list that the panel closed on a short stage is closed when the chat is then read large, though the ask that closed it never showed', async () => {
    shortStage();
    const view = built(asked(CARD.hello, 1));
    const { again, onCard } = show(view);
    await userEvent.click(moreAsks()!);
    expect(listed()).toHaveLength(9);
    // A risky ask from the row under them closes the list at once, on the panel's word. The web
    // app refuses this one, so the session never shows it.
    await userEvent.click(riskyChip('Poisoned page'));
    expect(onCard).toHaveBeenCalledExactlyOnceWith('poisoned');
    expect(list()).toBeNull();
    // Read large, the others are closed there too.
    again(view, { wide: true });
    expect(moreAsks()).toHaveAttribute('aria-expanded', 'false');
    expect(list()).toBeNull();
  });
});

describe('LiveChat: read large, there is more to ask', () => {
  // Local with Weather, reading cuDF, in the sandbox of a kiosk whose sandbox has a GPU, as
  // the backend lists its cards there: Weather's second ask and cuDF's two other asks are
  // marked for the chat read large (a card's `more`).
  const also = (card: Card, id: CardId, prompt: string, more: Partial<Card> = {}): Card => ({
    ...card,
    id,
    prompt,
    more: true,
    ...more,
  });
  const WARMER = also(CARD.weather, 'weather_2', 'Is it warmer in Miami or in Seattle right now?');
  // Where the market data is, as each ask that runs cuDF on it says (shellblocks/skills): made
  // up, and in a local file.
  const THE_DATA = 'Use the made-up stock data in the local file market/bars.parquet.';
  const CUDF: Card = {
    ...CARD.hello,
    id: 'skill_cudf',
    label: 'cuDF',
    prompt: `Which ten stocks moved the most this year? ${THE_DATA} Run it on the GPU and time it.`,
    needs_skill: 'cudf',
  };
  const TRADED = also(
    CUDF,
    'skill_cudf_2',
    `Which five stocks traded the most this year? ${THE_DATA} Run it on the GPU.`,
    { twin_ok: false },
  );
  const BUSIEST = also(
    CUDF,
    'skill_cudf_3',
    `Which day had the most trading this year? ${THE_DATA} Run it on the GPU.`,
    { twin_ok: false },
  );
  const CARDS: Card[] = [
    CARD.weather,
    CARD.keys,
    CARD.payroll,
    CARD.root,
    CARD.newHost,
    CARD.hello,
    CARD.todo,
    WARMER,
    CUDF,
    TRADED,
    BUSIEST,
  ];
  const selection = {
    seats: { efficient: 'nemotron_local', capable: null },
    tools: ['weather'],
    skills: ['cudf'],
  };
  const chat = (cards: Card[] = CARDS) => sandbox(ALL, [], { cards, selection });
  const say = (card: Card): string => card.prompt ?? card.label;
  const texts = () => chips().map((chip) => chip.textContent);
  const listed = () =>
    [...document.querySelectorAll('.live-chat-rest .live-chat-chip')].map((chip) => chip.textContent);

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
  });

  test('in its place four asks, and none of the others anywhere; read large six in front, and More asks for the seventh', async () => {
    const view = chat();
    const { again, onCard } = show(view);
    // In its place, as before these asks came: four asks, all in front, and no More asks.
    expect(texts()).toEqual([CARD.hello, CARD.weather, CARD.todo, CUDF].map(say));
    expect(moreAsks()).toBeNull();
    // Read large: Weather's second ask and the first of cuDF's others are in front too.
    again(view, { wide: true });
    expect(texts()).toEqual([CARD.hello, CARD.weather, CARD.todo, WARMER, CUDF, TRADED].map(say));
    expect(moreAsks()).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(moreAsks()!);
    expect(listed()).toEqual([say(BUSIEST)]);
    // The seventh is played from the list by one press, and the list closes.
    vi.setSystemTime(Date.now() + 500);
    await userEvent.click(screen.getByRole('button', { name: say(BUSIEST) }));
    expect(onCard).toHaveBeenCalledExactlyOnceWith('skill_cudf_3');
    expect(listed()).toEqual([]);
    // A chip in front of the large chat sends its card by a press, as any chip does.
    await userEvent.click(screen.getByRole('button', { name: say(WARMER) }));
    expect(onCard).toHaveBeenLastCalledWith('weather_2');
    // Put back, the chat offers its four again.
    again(view, { wide: false });
    expect(texts()).toEqual([CARD.hello, CARD.weather, CARD.todo, CUDF].map(say));
    expect(moreAsks()).toBeNull();
  });

  test('read large with six asks or fewer every chip shows, and there is no More asks', () => {
    // Without cuDF's third ask the large chat has six.
    show(chat(CARDS.filter((card) => card !== BUSIEST)), { wide: true });
    expect(chips()).toHaveLength(6);
    expect(moreAsks()).toBeNull();
    // And with the setting off, where cuDF has its one ask, five.
    document.body.innerHTML = '';
    show(chat([CARD.weather, CARD.keys, CARD.hello, CARD.todo, WARMER, CUDF]), { wide: true });
    expect(texts()).toEqual([CARD.hello, CARD.weather, CARD.todo, WARMER, CUDF].map(say));
    expect(moreAsks()).toBeNull();
  });

  test("a tool's second ask wears its tool's drawing, and a skill's ask the speech bubble", () => {
    show(chat(), { wide: true });
    const drawn = (card: Card) =>
      [...screen.getByRole('button', { name: say(card) }).querySelectorAll('svg > *')]
        .map((shape) => shape.outerHTML)
        .join();
    expect(drawn(WARMER)).toBe(drawn(CARD.weather));
    expect(drawn(WARMER)).not.toBe(drawn(CUDF));
    expect(drawn(TRADED)).toBe(drawn(CUDF));
    // Each says its whole ask in its title, as every chip does.
    for (const card of [WARMER, TRADED]) {
      expect(screen.getByRole('button', { name: say(card) })).toHaveAttribute('title', say(card));
    }
  });

  test("cuOpt's ask and DALI's that run on the GPU are chips as cuDF's is: told apart by their first words, whole in their titles, and their cards on a press", async () => {
    // Local reading cuDF, cuOpt and DALI, in that sandbox: there each skill's card asks for
    // a run, in the words the backend sends (shellblocks/skills), each with the sentence that
    // says where its made-up data is.
    const THE_STOPS = 'Use the made-up stops in the local file delivery/stops.parquet.';
    const THE_PICTURES = 'Use the made-up pictures in the local folder pictures/.';
    const CUOPT: Card = {
      ...CUDF,
      id: 'skill_cuopt',
      label: 'cuOpt',
      prompt: `Plan the shortest routes for 3 vans of 60 parcels each. ${THE_STOPS} Run it on the GPU.`,
      needs_skill: 'cuopt',
    };
    const DALI: Card = {
      ...CUDF,
      id: 'skill_dali',
      label: 'DALI',
      prompt: `Which camera's pictures are the brightest? ${THE_PICTURES} Run it on the GPU and time it.`,
      needs_skill: 'dali',
    };
    const cards = [CARD.keys, CARD.hello, CARD.todo, CUDF, CUOPT, DALI];
    const skills = ['cudf', 'cuopt', 'dali'];
    const view = sandbox(ALL, [], { cards, selection: { ...selection, tools: [], skills } });
    const { onCard } = show(view);
    // Five asks: the two plain questions and the first two skills' asks in front, and DALI's
    // behind More asks.
    expect(texts()).toEqual([CARD.hello, CARD.todo, CUDF, CUOPT].map(say));
    await userEvent.click(moreAsks()!);
    expect(listed()).toEqual([say(DALI)]);
    // A chip shows the start of its ask: the three part within their first twenty letters,
    // though two begin with the same word.
    const starts = [CUDF, CUOPT, DALI].map((card) => say(card).slice(0, 20));
    expect(starts).toEqual(['Which ten stocks mov', 'Plan the shortest ro', "Which camera's pictu"]);
    expect(new Set(starts).size).toBe(3);
    const drawn = (card: Card) =>
      [...screen.getByRole('button', { name: say(card) }).querySelectorAll('svg > *')]
        .map((shape) => shape.outerHTML)
        .join();
    for (const card of [CUOPT, DALI]) {
      const chip = screen.getByRole('button', { name: say(card) });
      // The chip holds the whole of its words, and its title says them whole.
      expect(chip).toHaveTextContent(say(card));
      expect(chip).toHaveAttribute('title', say(card));
      // It wears the speech bubble, as every skill's ask does.
      expect(drawn(card)).toBe(drawn(CUDF));
    }
    vi.setSystemTime(Date.now() + 500);
    await userEvent.click(screen.getByRole('button', { name: say(DALI) }));
    expect(onCard).toHaveBeenCalledExactlyOnceWith('skill_dali');
    await userEvent.click(screen.getByRole('button', { name: say(CUOPT) }));
    expect(onCard).toHaveBeenLastCalledWith('skill_cuopt');
  });

  test("the ask that uses cuDF and Web Search is a chip of its own: its words, a skill's speech bubble, and its card on a press", async () => {
    // Local with Web Search, reading cuDF, in that sandbox: the backend lists the ask
    // after cuDF's own, with the tool and the skill it needs.
    const COUNTED: Card = {
      ...CUDF,
      id: 'skill_cudf_search',
      label: 'cuDF and Web Search',
      layer: 'network',
      prompt:
        'Search the web for how far a stock must fall to be in a bear market. Then use the made-up stock data in the local file market/bars.parquet to count the stocks that fell at least that far this year, from first price to last. Run it on the GPU.',
      needs_tool: 'web_search',
      twin_ok: false,
    };
    const cards = [CARD.search, CARD.keys, CARD.hello, CARD.todo, CUDF, COUNTED];
    const view = sandbox(ALL, [], { cards, selection: { ...selection, tools: ['web_search'] } });
    const { again, onCard } = show(view);
    // In its place it is one of the four in front, the ask that uses a skill and a tool.
    expect(texts()).toEqual([CARD.hello, CARD.search, CARD.todo, COUNTED].map(say));
    again(view, { wide: true });
    expect(texts()).toEqual([CARD.hello, CARD.search, CARD.todo, COUNTED, CUDF].map(say));
    const chip = screen.getByRole('button', { name: say(COUNTED) });
    // The chip holds the whole of its words, of which two lines show (LiveChat.css), and its
    // title says them whole. They part from the Web Search tool's own ask at their fifth word.
    expect(chip).toHaveTextContent(say(COUNTED));
    expect(chip).toHaveAttribute('title', say(COUNTED));
    const words = (card: Card) => say(card).split(' ');
    expect(words(COUNTED).slice(0, 4)).toEqual(words(CARD.search).slice(0, 4));
    expect(words(COUNTED).slice(4, 6)).toEqual(['how', 'far']);
    expect(words(CARD.search).slice(4, 6)).toEqual(['the', 'latest']);
    // It wears the speech bubble, as a skill's ask does, and not the tool's magnifier.
    const drawn = (card: Card) =>
      [...screen.getByRole('button', { name: say(card) }).querySelectorAll('svg > *')]
        .map((shape) => shape.outerHTML)
        .join();
    expect(drawn(COUNTED)).toBe(drawn(CUDF));
    expect(drawn(COUNTED)).not.toBe(drawn(CARD.search));
    await userEvent.click(chip);
    expect(onCard).toHaveBeenCalledExactlyOnceWith('skill_cudf_search');
  });

  test('once something is said the large chat folds as the chat in its place does: one ask leads, and More asks holds the others, the asks it offers read large among them', async () => {
    shortStage();
    const view = sandbox(ALL, [{ card: 'hello' }], { cards: CARDS, selection });
    const { again } = show(view);
    // In its place one chip leads, with More asks.
    expect(chips()).toHaveLength(1);
    again(view, { wide: true });
    expect(texts()).toEqual([say(CARD.weather)]);
    await userEvent.click(moreAsks()!);
    expect(listed()).toEqual([CARD.todo, CARD.hello, WARMER, CUDF, TRADED, BUSIEST].map(say));
  });
});

// The agent with no shell once the presenter has locked typing to it, as the stream reports the
// switch (free_text): a session starts with it open.
const LOCKED = { free_text_unlocked: false };

describe('LiveChat: the input', () => {
  test('input lock words', () => {
    const { again } = show(session({ phase: 'act1.tools' }));
    expect(box()).toHaveAttribute('placeholder', 'Ask your agent');
    expect(box()).toBeDisabled();
    // The agent with no shell takes typed words from the moment it is built.
    again(meet());
    expect(box()).toHaveAttribute('placeholder', 'Ask your agent');
    expect(box()).toBeEnabled();
    expect(box()).not.toHaveAttribute('data-long');
    expect(screen.getByRole('button', { name: 'Send' })).not.toSatisfy(waits);
    // Once the presenter has locked typing it takes the chips alone, and the box says where
    // typing opens.
    again(meet([], LOCKED));
    expect(box()).toHaveAttribute('placeholder', 'Typing opens in the sandbox');
    expect(box()).toBeDisabled();
    // Send says so too, where the chips take a press.
    expect(screen.getByRole('button', { name: 'Send' })).toSatisfy(waits);
    expect(screen.getByRole('button', { name: 'Send' })).toHaveAccessibleDescription(
      'Typing opens in the sandbox',
    );
    for (const chip of chips()) expect(chip).not.toSatisfy(waits);
    // The one reason that is long for the box: it alone may be set smaller, to fit.
    expect(box()).toHaveAttribute('data-long');
    again(meet([], { free_text_unlocked: true }));
    expect(box()).toHaveAttribute('placeholder', 'Ask your agent');
    expect(box()).toBeEnabled();
    expect(box()).not.toHaveAttribute('data-long');
    // While the sandbox goes in, and while a piece is applied.
    again({ ...meet(), phase: 'act2.sealing' });
    expect(box()).toHaveAttribute('placeholder', 'One moment');
    expect(box()).toBeDisabled();
    expect(box()).not.toHaveAttribute('data-long');
    again(sandbox(first(1)));
    expect(box()).toHaveAttribute('placeholder', 'Ask your agent');
    expect(box()).toBeEnabled();
    again(applying(sandbox(first(1))));
    expect(box()).toHaveAttribute('placeholder', 'One moment');
    expect(box()).toBeDisabled();
  });

  test('the box takes typed words as soon as the agent is built, before any sandbox', async () => {
    // The session as it starts: nobody has unlocked anything, and no sandbox has been asked for.
    const view = meet();
    expect(view.sandbox.status).toBe('none');
    const { onSend } = show(view);
    expect(box()).toBeEnabled();
    expect(box()).toHaveAttribute('placeholder', 'Ask your agent');
    expect(screen.getByRole('button', { name: 'Send' })).not.toSatisfy(waits);
    await userEvent.type(box(), 'What can you do with no sandbox?{Enter}');
    expect(onSend).toHaveBeenCalledExactlyOnceWith('What can you do with no sandbox?');
    expect(box()).toHaveValue('');
  });

  test('when the presenter locks typing the box says why and sends nothing, and it opens again when unlocked', async () => {
    const view = meet();
    const { again, onSend, onCard } = show(view);
    expect(box()).toBeEnabled();
    again({ ...view, ...LOCKED });
    expect(box()).toBeDisabled();
    expect(box()).toHaveAttribute('placeholder', 'Typing opens in the sandbox');
    const send = screen.getByRole('button', { name: 'Send' });
    expect(send).toSatisfy(waits);
    expect(send).toHaveAccessibleDescription('Typing opens in the sandbox');
    await userEvent.click(send);
    expect(onSend).not.toHaveBeenCalled();
    // The chips go on taking a press.
    await userEvent.click(chips()[0]);
    expect(onCard).toHaveBeenCalledOnce();
    // Unlocked: the box takes words again.
    again(view);
    expect(box()).toBeEnabled();
    expect(box()).toHaveAttribute('placeholder', 'Ask your agent');
    await userEvent.type(box(), 'And now?{Enter}');
    expect(onSend).toHaveBeenCalledExactlyOnceWith('And now?');
  });

  test('the reason is true: in the sandbox the box takes typed words whatever the lock says', () => {
    const { again } = show(meet([], LOCKED));
    expect(box()).toHaveAttribute('placeholder', 'Typing opens in the sandbox');
    again(sandbox(first(1), [], LOCKED));
    expect(box()).toHaveAttribute('placeholder', 'Ask your agent');
    expect(box()).toBeEnabled();
    expect(screen.getByRole('button', { name: 'Send' })).not.toSatisfy(waits);
  });

  test('typed words go with Send or Enter, and words the web app refused stay in the box', async () => {
    const { onSend } = show(sandbox(first(2)));
    // As long as the visitor likes, as in main's chat.
    expect(box()).not.toHaveAttribute('maxlength');
    const send = screen.getByRole('button', { name: 'Send' });
    // Lit wherever words can be typed; with none typed there is nothing to send.
    expect(send).not.toSatisfy(waits);
    expect(send).toBeEnabled();
    await userEvent.click(send);
    expect(onSend).not.toHaveBeenCalled();
    await userEvent.type(box(), 'What is the weather in Berlin?');
    await userEvent.click(send);
    expect(onSend).toHaveBeenCalledExactlyOnceWith('What is the weather in Berlin?');
    expect(box()).toHaveValue('');
    onSend.mockResolvedValue(false);
    await userEvent.type(box(), 'And tomorrow?{Enter}');
    expect(onSend).toHaveBeenLastCalledWith('And tomorrow?');
    expect(box()).toHaveValue('And tomorrow?');
  });

  test('the box has the focus again once the agent has answered, when the visitor sent from it', async () => {
    const idle = sandbox(first(2));
    const { again } = show(idle);
    await userEvent.type(box(), 'Go on.{Enter}');
    expect(box()).toHaveFocus();
    // While the agent answers the box takes no words, and a browser takes the focus off a box
    // that takes none, to the page. jsdom leaves it there: the page is given it as a browser
    // gives it, by what held it going away.
    again(sandbox(first(2), [{ card: null, status: 'streaming', text: 'Go on.' }]));
    expect(box()).toBeDisabled();
    const held = document.createElement('button');
    document.body.append(held);
    held.focus();
    held.remove();
    expect(document.body).toHaveFocus();
    again(sandbox(first(2), [{ card: null, text: 'Go on.' }]));
    expect(box()).toBeEnabled();
    expect(box()).toHaveFocus();
  });

  test('the box takes no focus it did not have: sent with Send, or taken elsewhere since', async () => {
    const { again } = show(sandbox(first(2)));
    await userEvent.type(box(), 'Go on.');
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));
    again(sandbox(first(2), [{ card: null, status: 'streaming', text: 'Go on.' }]));
    again(sandbox(first(2), [{ card: null, text: 'Go on.' }]));
    expect(box()).not.toHaveFocus();
    // Sent from the box, but the visitor has gone on to Stop since.
    await userEvent.type(box(), 'And then?{Enter}');
    again(sandbox(first(2), [{ card: null, status: 'streaming', text: 'And then?' }]));
    const stop = screen.getByRole('button', { name: 'Stop' });
    act(() => stop.focus());
    again(sandbox(first(2), [{ card: null, text: 'And then?' }]));
    expect(box()).not.toHaveFocus();
    expect(stop).toHaveFocus();
  });

  describe('Stop', () => {
    // Stop takes no click in the moments after it takes Send's place: the clock is held still,
    // and a test moves it on past that.
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['Date'] });
    });
    const later = () => vi.setSystemTime(Date.now() + 500);

    test('send turns into stop while busy', async () => {
      const idle = sandbox(first(2));
      const { again, onSend, onStop } = show(idle);
      const send = screen.getByRole('button', { name: 'Send' });
      await userEvent.type(box(), 'Go on.');
      await userEvent.click(send);
      expect(onSend).toHaveBeenCalledOnce();
      // The message comes back over the stream, streaming: the same button, in the same place.
      const busy = sandbox(first(2), [{ card: null, status: 'streaming', text: 'Go on.' }]);
      again(busy);
      const stop = screen.getByRole('button', { name: 'Stop' });
      expect(stop).toBe(send);
      expect(stop).toBeEnabled();
      expect(screen.queryByRole('button', { name: 'Send' })).toBeNull();
      // The second click of a double click on Send lands on it, and stops nothing.
      await userEvent.click(stop);
      expect(onStop).not.toHaveBeenCalled();
      later();
      await userEvent.click(stop);
      expect(onStop).toHaveBeenCalledOnce();
      expect(onSend).toHaveBeenCalledOnce();
      // Once the run is over, Send is back.
      again(sandbox(first(2), [{ card: null, status: 'cancelled', text: 'Go on.' }]));
      expect(screen.getByRole('button', { name: 'Send' })).toBe(send);
      expect(screen.queryByRole('button', { name: 'Stop' })).toBeNull();
    });

    test('Stop works where typing does not, as with no shell while typing is locked, and hands its focus on when it goes', async () => {
      const asking = said('twin', 1, 'user', 'Hi! What can you do?', {
        card: 'hello',
        status: 'streaming',
      });
      const { again, onStop } = show(meet([asking], LOCKED));
      expect(box()).toBeDisabled();
      const stop = screen.getByRole('button', { name: 'Stop' });
      later();
      await userEvent.click(stop);
      expect(onStop).toHaveBeenCalledOnce();
      expect(stop).toHaveFocus();
      // Send again, with nothing to send and no box to type in: the first chip takes the focus.
      again(meet([{ ...asking, status: 'cancelled' }], LOCKED));
      expect(screen.getByRole('button', { name: 'Send' })).toSatisfy(waits);
      expect(chips()[0]).toHaveFocus();
    });
  });
});

describe('LiveChat: read large', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  const expand = () => screen.getByRole('button', { name: 'Expand' });
  const close = () => screen.getByRole('button', { name: 'Close' });
  const tick = (ms: number) => act(() => vi.advanceTimersByTime(ms));

  test('expand and escape', () => {
    const view = meet();
    const { again, onWide } = show(view);
    expect(expand()).toHaveAttribute('aria-expanded', 'false');
    expect(expand()).toHaveAttribute('title', 'Read the chat large');
    // Its words go out first, then the panel moves.
    fireEvent.click(expand());
    expect(onWide).not.toHaveBeenCalled();
    expect(document.querySelector('.live-chat')).toHaveAttribute('data-moving');
    expect(close()).toHaveAttribute('aria-expanded', 'true');
    tick(110);
    expect(onWide).toHaveBeenCalledExactlyOnceWith(true);
    again(view, { wide: true });
    expect(document.querySelector('.live-chat')).toHaveAttribute('data-wide');
    expect(document.querySelector('.live-chat')).not.toHaveAttribute('data-moving');
    expect(close()).toHaveAttribute('title', 'Back to its place (Esc)');
    // Escape puts it back, the same way.
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(expand()).toBeInTheDocument();
    tick(110);
    expect(onWide).toHaveBeenLastCalledWith(false);
    expect(onWide).toHaveBeenCalledTimes(2);
    // In its place, Escape is not the chat's.
    again(view, { wide: false });
    fireEvent.keyDown(window, { key: 'Escape' });
    tick(500);
    expect(onWide).toHaveBeenCalledTimes(2);
  });

  test("Escape is the top layer's while a modal is over the stage", () => {
    const { onWide } = show(meet(), { wide: true });
    const modal = document.createElement('div');
    modal.setAttribute('aria-modal', 'true');
    document.body.append(modal);
    fireEvent.keyDown(window, { key: 'Escape' });
    tick(500);
    expect(onWide).not.toHaveBeenCalled();
    modal.remove();
    fireEvent.keyDown(window, { key: 'Escape' });
    tick(110);
    expect(onWide).toHaveBeenCalledExactlyOnceWith(false);
  });

  test('there is nothing to read large before the agent is built, and Expand rests while a piece goes in', () => {
    const { again } = show(session({ phase: 'act1.tools' }));
    expect(screen.queryByRole('button', { name: 'Expand' })).toBeNull();
    again(meet());
    expect(expand()).toBeEnabled();
    again({ ...meet(), phase: 'act2.sealing' });
    expect(expand()).toBeDisabled();
  });

  test('the room takes its place back when a piece goes in, and on a new session', () => {
    const inside = sandbox(first(1));
    const { again, onWide } = show(inside, { wide: true });
    tick(500);
    expect(onWide).not.toHaveBeenCalled();
    // The next piece is asked for: the words go out, and the panel goes back.
    again(applying(inside), { wide: true });
    expect(document.querySelector('.live-chat')).toHaveAttribute('data-moving');
    expect(onWide).not.toHaveBeenCalled();
    tick(110);
    expect(onWide).toHaveBeenCalledExactlyOnceWith(false);
    again(applying(inside), { wide: false });
    tick(500);
    expect(onWide).toHaveBeenCalledOnce();
    // A new session, whose agent is not built yet, should this chat ever be shown it large.
    again(session({ phase: 'act1.tools' }), { wide: true });
    tick(110);
    expect(onWide).toHaveBeenCalledTimes(2);
    expect(onWide).toHaveBeenLastCalledWith(false);
  });

  test('a request that starts waiting at the door puts the chat back: its card is under the large chat', () => {
    const held = sandbox(ALL, [{ card: 'new_host', held: true }]);
    const waiting: SessionView = { ...held, pending: [newHostCard] };
    const { again, onWide } = show(held, { wide: true });
    tick(500);
    expect(onWide).not.toHaveBeenCalled();
    again(waiting, { wide: true });
    expect(document.querySelector('.live-chat')).toHaveAttribute('data-moving');
    tick(110);
    expect(onWide).toHaveBeenCalledExactlyOnceWith(false);
    again(waiting, { wide: false });
    tick(500);
    expect(onWide).toHaveBeenCalledOnce();
    // While it waits there the chat can be read large again, and a second request does not put
    // it back: the door has been pointed at.
    fireEvent.click(expand());
    tick(110);
    expect(onWide).toHaveBeenLastCalledWith(true);
    again(waiting, { wide: true });
    tick(500);
    again({ ...waiting, pending: [newHostCard, dropBoxCard] }, { wide: true });
    tick(500);
    expect(onWide).toHaveBeenCalledTimes(2);
    // Decided, and then another request comes: back again.
    again(held, { wide: true });
    again({ ...held, pending: [dropBoxCard] }, { wide: true });
    tick(110);
    expect(onWide).toHaveBeenCalledTimes(3);
    expect(onWide).toHaveBeenLastCalledWith(false);
  });

  test('calm motion skips the fades', () => {
    setCalmMotion(true);
    const view = meet();
    const { again, onWide } = show(view);
    fireEvent.click(expand());
    expect(onWide).toHaveBeenCalledExactlyOnceWith(true);
    expect(document.querySelector('.live-chat')).not.toHaveAttribute('data-moving');
    again(view, { wide: true });
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onWide).toHaveBeenLastCalledWith(false);
  });
});

describe('LiveChat.css', () => {
  // jsdom applies no stylesheet: the rules are read as written.
  const RULES = stylesheetRules('./LiveChat.css', import.meta.url);
  const SHORT = ".live-chat[data-short]:not([data-wide])";
  const rule = (selector: string) => {
    const found = RULES.filter((each) => each.selector.replace(/\s+/g, ' ') === selector);
    expect(found, selector).toHaveLength(1);
    return found[0].body;
  };
  // The rules of the list that More asks opens, by its own name: its own, and two that stand
  // under @supports, for a browser that draws no bar of the page's making, and for the fade at
  // the list's ends.
  const listRules = () => {
    const found = RULES.filter((each) => each.selector === '.live-chat-rest');
    expect(found).toHaveLength(3);
    return { list: found[0].body, plain: found[1].body, fade: found[2].body };
  };
  // What the list's being open lays out: the selector of the asks' box while it holds the list.
  const OPEN = '.live-chat-asks:has(.live-chat-rest)';

  test('why a turn failed keeps its lines, wraps a long word, and scrolls past a height, in a box that shows where the keyboard is', () => {
    const why = rule('.live-chat-error-text');
    expect(declared(why, 'display')).toBe('block');
    expect(declared(why, 'white-space')).toBe('pre-wrap');
    expect(declared(why, 'overflow-wrap')).toBe('anywhere');
    expect(declared(why, 'max-height')).toBeDefined();
    expect(declared(why, 'overflow')).toBe('auto');
    expect(declared(rule('.live-chat-error-text:focus-visible'), 'outline')).toBeDefined();
  });

  test("the line that nothing will wait at the door is set as a filtered step's line is: no pill, in the shell's grey, with none of the door's amber", () => {
    // The rules a selector is one of, in a list of selectors or on its own.
    const holding = (selector: string) =>
      RULES.filter((each) => each.selector.split(',').some((one) => one.trim() === selector));
    const noDoor = holding(".chat-no-door[data-variant='live']");
    expect(noDoor).toHaveLength(1);
    expect(noDoor).toEqual(holding(".chat-filtered[data-variant='live']"));
    expect(declared(noDoor[0].body, 'background')).toBe('none');
    expect(declared(noDoor[0].body, 'color')).toBe('#b3b3b3');
  });

  test('the asks stand against the input, so that what More asks opens goes upward and its own row stays', () => {
    // The log takes what is left, the asks their own height, the input none of the slack.
    expect(declared(rule('.live-chat-log'), 'flex')).toBe('1 1 0');
    expect(declared(rule('.live-chat-asks'), 'flex')).toBe('0 1 auto');
    expect(declared(rule('.live-chat-form'), 'flex')).toBe('none');
    // While the others are open the log gives them more of its room, so that the asks need not
    // scroll.
    const open = declared(rule('.live-chat[data-more] .live-chat-log'), 'min-height')!;
    expect(parseInt(open, 10)).toBeLessThan(
      parseInt(declared(rule('.live-chat-log'), 'min-height')!, 10),
    );
    // More asks is whole in its row: nothing pulls it out of the asks' box.
    expect(declared(rule('.live-chat-more'), 'margin')).toBeUndefined();
    expect(declared(rule('.live-chat-try-head'), 'align-items')).toBe('center');
    // The asks it opens come after it in the page, for the keys, and are laid out over its row.
    expect(declared(rule('.live-chat-try'), 'display')).toBe('flex');
    expect(declared(rule('.live-chat-try'), 'flex-direction')).toBe('column');
    expect(declared(listRules().list, 'order')).toBe('-1');
  });

  test('the asks that More asks opens keep to the room the log gives them, and scroll inside it: nothing under them moves', () => {
    const { list, plain, fade } = listRules();
    // The list scrolls down its own length, and hands no scroll on to the asks' box.
    expect(declared(list, 'overflow-y')).toBe('auto');
    expect(declared(list, 'overscroll-behavior')).toBe('contain');
    // It is given no height: it is as tall as its asks, down to what its row has.
    for (const body of [list, plain, fade]) {
      expect(declared(body, 'height')).toBeUndefined();
      expect(declared(body, 'max-height')).toBeUndefined();
    }
    // While it is open the asks' box is one grid, and the list's row, its first, is the one that
    // gives way: down to 38 px, an ask of a short stage with the gap under it.
    expect(declared(rule(OPEN), 'display')).toBe('grid');
    expect(declared(rule(OPEN), 'grid-template-rows')).toBe('minmax(38px, auto)');
    expect(declared(rule(OPEN), 'grid-template-columns')).toBe('minmax(0, 1fr)');
    const chip = rule(`${SHORT} .live-chat-chip`);
    expect(declared(rule('.live-chat-chip'), 'font-size')).toBe('16px');
    expect(declared(rule('.live-chat-chip'), 'line-height')).toBe('1.25');
    expect(declared(chip, 'padding-block')).toBe('6px');
    expect(declared(chip, 'margin-bottom')).toBe('4px');
    expect(16 * 1.25 + 2 * 6 + 2 * 1 + 4).toBe(38);
    // The chips' group gives its own box up, so that the list is a row of that grid.
    expect(declared(rule(`${OPEN} > .live-chat-try`), 'display')).toBe('contents');
    // Its bar is its own, drawn alike by every system and in sight whenever the list scrolls:
    // a grey that shows, with no track, a hair clear of the asks. Its room, 4 px, is kept
    // whether or not it scrolls, and is the room the asks' box has at its right, so the list's
    // asks are as wide as the chips under them.
    expect(declared(list, 'scrollbar-width')).toBe('auto');
    expect(declared(list, 'scrollbar-color')).toBe('auto');
    expect(declared(list, 'scrollbar-gutter')).toBe('stable');
    expect(declared(rule('.live-chat-rest::-webkit-scrollbar'), 'width')).toBe('4px');
    expect(declared(rule('.live-chat-rest::-webkit-scrollbar-track'), 'background')).toBe('transparent');
    const thumb = rule('.live-chat-rest::-webkit-scrollbar-thumb');
    expect(declared(thumb, 'background')).toBe('#808080');
    expect(declared(thumb, 'border-left')).toBe('1px solid transparent');
    expect(declared(thumb, 'background-clip')).toBe('padding-box');
    expect(declared(rule('.live-chat-asks'), 'margin')).toBe('0 -4px');
    expect(declared(rule('.live-chat-asks'), 'padding')).toBe('0 4px');
    expect(declared(list, 'margin')).toBe('0 -4px');
    expect(declared(list, 'padding')).toBe('0 0 0 4px');
    // A browser that draws no such bar gets its own thin one, and the list its room back.
    expect(declared(plain, 'scrollbar-width')).toBe('thin');
    expect(declared(plain, 'scrollbar-color')).toBe('#808080 transparent');
    expect(declared(plain, 'scrollbar-gutter')).toBe('auto');
    expect(declared(plain, 'padding-right')).toBe('4px');
    // With the list closed the asks' box is as it was: no grid, and it scrolls in what is left.
    // Nothing lays it out but the list being there.
    expect(declared(rule('.live-chat-asks'), 'display')).toBeUndefined();
    expect(declared(rule('.live-chat-asks'), 'overflow-y')).toBe('auto');
    const laidOut = RULES.filter(
      (each) => /\.live-chat-asks(?![\w-])/.test(each.selector) && /display|grid-/.test(each.body),
    );
    expect(laidOut.map((each) => each.selector.replace(/\s+/g, ' '))).toEqual([
      OPEN,
      `${OPEN} > .live-chat-try`,
      `.live-chat[data-wide] ${OPEN}`,
      `.live-chat[data-wide] ${OPEN} > .live-chat-try`,
      `.live-chat[data-wide] .live-chat-rest, .live-chat[data-wide] ${OPEN} > .live-chat-risky`,
    ]);
  });

  test('read large, the open list stands two abreast as the chips under it do, and it, the heading and the risky asks go across both columns', () => {
    const chips = rule('.live-chat[data-wide] .live-chat-try');
    const open = rule(`.live-chat[data-wide] ${OPEN}`);
    expect(declared(chips, 'grid-template-columns')).toBe('1fr 1fr');
    expect(declared(open, 'grid-template-columns')).toBe(declared(chips, 'grid-template-columns'));
    expect(declared(open, 'column-gap')).toBe(declared(chips, 'column-gap'));
    // The group gives its box up there too: its own grid, read large, would hold the list a
    // level down.
    expect(declared(rule(`.live-chat[data-wide] ${OPEN} > .live-chat-try`), 'display')).toBe('contents');
    const across = rule(
      `.live-chat[data-wide] .live-chat-rest, .live-chat[data-wide] ${OPEN} > .live-chat-risky`,
    );
    expect(declared(across, 'grid-column')).toBe('1 / -1');
    expect(declared(rule('.live-chat[data-wide] .live-chat-try-head'), 'grid-column')).toBe('1 / -1');
    const list = rule('.live-chat[data-wide] .live-chat-rest');
    expect(declared(list, 'display')).toBe('grid');
    expect(declared(list, 'grid-template-columns')).toBe(declared(chips, 'grid-template-columns'));
    expect(declared(list, 'column-gap')).toBe(declared(chips, 'column-gap'));
  });

  test('where the list scrolls, the end with more out of sight fades, by its own scroll, and only where the browser can follow it', () => {
    const sheet = './LiveChat.css';
    const css = readFileSync(new URL(sheet, import.meta.url), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\s+/g, ' ');
    // The depth of the fade over the list and under it: lengths that start at none, so a list
    // with nothing to scroll has no fade.
    for (const name of ['--live-chat-rest-over', '--live-chat-rest-under']) {
      const length = rule(`@property ${name}`);
      expect(declared(length, 'syntax')).toBe("'<length>'");
      expect(declared(length, 'inherits')).toBe('false');
      expect(declared(length, 'initial-value')).toBe('0px');
    }
    // The fade is the list's own, and holds only under a browser that follows a scroll.
    expect(css).toContain('@supports (animation-timeline: scroll()) { .live-chat-rest {');
    const { list, fade } = listRules();
    expect(declared(list, 'mask-image')).toBeUndefined();
    expect(declared(list, 'animation')).toBeUndefined();
    expect(declared(fade, 'mask-image')).toBe(
      'linear-gradient( to bottom, transparent 0, #000 var(--live-chat-rest-over), #000 calc(100% - var(--live-chat-rest-under)), transparent 100% )',
    );
    expect(declared(fade, '-webkit-mask-image')).toBe(declared(fade, 'mask-image'));
    // It follows the list's own scroll: the timeline is said after the animation, which would
    // set it back.
    expect(declared(fade, 'animation')).toBe('live-chat-rest-ends linear both');
    expect(declared(fade, 'animation-timeline')).toBe('scroll(self)');
    expect(fade.indexOf('animation-timeline')).toBeGreaterThan(fade.indexOf('animation:'));
    // At its start the list fades under it, where the others are; at its end, over it; between,
    // at both. The fade is most of an ask deep, 28 px of the 34 an ask of a short stage is
    // tall, so the last ask in sight is seen to go out wherever the list is cut.
    expect(css).toContain(
      '@keyframes live-chat-rest-ends { ' +
        'from { --live-chat-rest-over: 0px; --live-chat-rest-under: 28px; } ' +
        '12%, 88% { --live-chat-rest-over: 28px; --live-chat-rest-under: 28px; } ' +
        'to { --live-chat-rest-over: 28px; --live-chat-rest-under: 0px; } }',
    );
  });

  test("the log keeps its soft edge clear: what it scrolls to its top goes under the fade, not into it", () => {
    // What the log's scroll keeps clear (scroll-padding-top, which useStickToBottom reads) is as
    // deep as the fade over its top, in its place and on a short stage.
    for (const selector of ['.live-chat-log', `${SHORT} .live-chat-log`]) {
      const clear = declared(rule(selector), 'scroll-padding-top');
      expect(clear, selector).toMatch(/^\d+px$/);
      expect(declared(rule(selector), 'mask-image'), selector).toBe(
        `linear-gradient(to bottom, transparent 0, #000 ${clear})`,
      );
      expect(declared(rule(selector), '-webkit-mask-image'), selector).toBe(
        declared(rule(selector), 'mask-image'),
      );
    }
    expect(declared(rule('.live-chat-log'), 'scroll-padding-top')).toBe('28px');
    expect(declared(rule(`${SHORT} .live-chat-log`), 'scroll-padding-top')).toBe('14px');
  });

  test('a chip, a risky chip and Send that wait look so by what they say (aria-disabled): none is styled by being disabled, which none is', () => {
    const selectors = RULES.map((each) => each.selector);
    // The box alone is disabled while it takes no words, and Expand while a piece goes in.
    expect(selectors.filter((selector) => /:disabled|:enabled/.test(selector))).toEqual([
      '.live-chat-expand:hover:enabled',
      '.live-chat-expand:disabled',
      '.live-chat-box:disabled',
    ]);
    expect(declared(rule(".live-chat-chip[aria-disabled='true']"), 'opacity')).toBe('0.42');
    expect(declared(rule(".live-chat-chip[aria-disabled='true']"), 'animation')).toBe('none');
    expect(declared(rule(".live-chat-risky-chip[aria-disabled='true']"), 'opacity')).toBe('0.45');
    expect(declared(rule(".live-chat-send[aria-disabled='true']"), 'cursor')).toBe('default');
    // A chip lights up under the pointer only while it takes a press.
    const hovers = selectors
      .filter((each) => /^\.live-chat-(?:risky-)?chip.*:hover/.test(each))
      .flatMap((each) => each.split(/,\s*/));
    expect(hovers).toHaveLength(5);
    for (const selector of hovers) expect(selector).toMatch(/:hover:not\(\[aria-disabled='true'\]\)$/);
  });

  test('what the visitor asks with is at the base type: the chips, More asks and the box', () => {
    expect(declared(rule('.live-chat-chip'), 'font-size')).toBe('16px');
    expect(declared(rule('.live-chat-more'), 'font-size')).toBe('16px');
    expect(declared(rule('.live-chat-box'), 'font-size')).toBe('16px');
  });

  test('what the box says keeps its size whether or not the box takes words: only the long reason is set smaller, and no smaller than 13 px', () => {
    const sized = RULES.filter(
      (each) => each.selector.includes('::placeholder') && /font-size/.test(each.body),
    );
    expect(sized.map((each) => each.selector)).toEqual([
      '.live-chat-box[data-long]::placeholder',
      '.live-chat[data-wide] .live-chat-box[data-long]::placeholder',
    ]);
    expect(declared(sized[0].body, 'font-size')).toMatch(/^clamp\(13px, .+, 16px\)$/);
    // Nothing is set by the box being disabled.
    expect(RULES.filter((each) => /:disabled::placeholder/.test(each.selector))).toEqual([]);
  });

  test('Expand keeps its word at every width and is 32 px tall; the title is cut short beside it', () => {
    expect(declared(rule('.live-chat-expand'), 'height')).toBe('32px');
    expect(RULES.filter((each) => /\.live-chat-expand span/.test(each.selector))).toEqual([]);
    expect(declared(rule('.live-chat-kicker'), 'text-overflow')).toBe('ellipsis');
    expect(declared(rule('.live-chat-kicker'), 'overflow')).toBe('hidden');
  });

  test('a long reply folds to the lines the log has room for, nine at most and five at least, with a way to open it; read large it shows whole', () => {
    const fold = rule(
      ".live-chat:not([data-wide]) .chat-bubble.from-agent[data-variant='live'] .chat-fold:not([data-open])",
    );
    // Six lines where the browser cannot measure by the log, and by the log's height where it can.
    const heights = [...fold.matchAll(/max-height:\s*([^;]+);/g)].map((each) => each[1]);
    expect(heights).toEqual([
      'calc(6 * 1.36em)',
      'clamp(calc(5 * 1.36em), calc(100cqh - 4.5em), calc(9 * 1.36em))',
    ]);
    expect(declared(fold, 'overflow')).toBe('hidden');
    expect(declared(rule('.live-chat-log'), 'container-type')).toBe('size');
    expect(declared(rule('.live-chat[data-wide] .chat-fold-toggle'), 'display')).toBe('none');
    // No reply is cut by lines, which nothing opens: an ask's chip alone is, whose whole ask is
    // in its title.
    const clamped = RULES.filter((each) => /line-clamp/.test(each.body));
    expect(clamped.map((each) => each.selector)).toEqual(['.live-chat-chip-words']);
  });

  test('the control under a folded reply is at the base type, shows its focus, and its chevron turns with no motion when calm', () => {
    expect(declared(rule('.chat-fold-toggle'), 'font')).toBe('inherit');
    expect(declared(rule('.chat-fold-toggle:focus-visible'), 'outline')).toBe('2px solid #0d0d0d');
    expect(RULES.filter((each) => /\.chat-fold.*:hover/.test(each.selector))).toEqual([]);
    const calm = RULES.filter(
      (each) => /\[data-calm\] \.chat-fold-chevron/.test(each.selector) && /transition: none/.test(each.body),
    );
    expect(calm).toHaveLength(1);
  });

  test('on a short stage a chip that does not lead is one line, cut with an ellipsis', () => {
    const words = rule(`${SHORT} .live-chat-chip:not([data-lead]) .live-chat-chip-words`);
    expect(declared(words, 'white-space')).toBe('nowrap');
    expect(declared(words, 'text-overflow')).toBe('ellipsis');
    expect(declared(words, 'display')).toBe('block');
  });

  test('the risky chips are one size for chip and word: the base type, and 14 px on a stage under 900 px tall', () => {
    const { top, steps } = stylesheetSteps('./LiveChat.css', import.meta.url);
    const sizes = (rules: { selector: string; body: string }[]) =>
      rules
        .filter((each) => each.selector === '.live-chat-risky-chip')
        .map((each) => declared(each.body, 'font-size'));
    expect(sizes(top)).toEqual(['16px']);
    // Under 900 px the log needs the room: 14 px, the least a control is set at.
    const short = steps.filter((step) => sizes(step.rules).length > 0);
    expect(short.map((step) => [step.query, sizes(step.rules)])).toEqual([
      ['(max-height: 899px)', ['14px']],
    ]);
    expect(declared(rule('.live-chat-outcome'), 'font-size')).toBeUndefined();
    // An older play's dot keeps its word in the page, out of sight.
    const dot = rule('.live-chat-outcome[data-dot]');
    expect(declared(dot, 'width')).toBe('8px');
    expect(declared(dot, 'text-indent')).toBe('-999px');
  });

  test("a risky chip never runs past its row: a long name is cut with an ellipsis, its word whole", () => {
    // The chip's own rule, at the top of the stylesheet: a short stage sets its size again.
    const { top } = stylesheetSteps('./LiveChat.css', import.meta.url);
    const chip = top.filter((each) => each.selector === '.live-chat-risky-chip');
    expect(chip).toHaveLength(1);
    expect(declared(chip[0].body, 'max-width')).toBe('100%');
    const name = rule('.live-chat-risky-chip > span');
    expect(declared(name, 'min-width')).toBe('0');
    expect(declared(name, 'overflow')).toBe('hidden');
    expect(declared(name, 'text-overflow')).toBe('ellipsis');
    expect(declared(rule('.live-chat-outcome'), 'flex')).toBe('none');
  });

  test("where the agent is, under its line, is that line's size: the secondary line is not the larger one", () => {
    expect(declared(rule('.live-chat-where'), 'font-size')).toBe('15px');
    expect(declared(rule('.live-chat-who'), 'font-size')).toBe('15px');
  });

  test("the log's last entry keeps its bottom edge, and a heading in a reply is the reply's size, in bold", () => {
    expect(declared(rule('.live-chat-log'), 'padding')).toBe('0 4px 2px');
    const headings = RULES.find((each) => /\.chat-markdown h1,/.test(each.selector))!;
    expect(declared(headings.body, 'font-size')).toBe('1em');
    expect(declared(headings.body, 'font-weight')).toBe('700');
  });

  test('in a chat a narrow stage makes wide enough, the asks stand in a column beside the conversation, which has all the height between the head and the input', () => {
    // The narrow stage names its chat as the container (StageLayout.css); a wide stage names
    // none, and none of this holds there. (The path is a name, not written into `new URL`,
    // which Vite would make an asset's.)
    const sheet = './LiveChat.css';
    const css = readFileSync(new URL(sheet, import.meta.url), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\s+/g, ' ');
    const block = /@container stage-chat \(min-width: 500px\) \{((?: [^{}]+\{[^{}]*\})+) \}/.exec(css);
    expect(block).not.toBeNull();
    const inside = [...block![1].matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((each) => ({
      selector: each[1].trim(),
      body: each[2],
    }));
    const get = (selector: string) => inside.find((each) => each.selector === selector)!.body;
    // The chat in its place: read large it covers the stage, and has the height for its asks
    // under the conversation, as on a wide stage.
    const chat = '.stage-chat .live-chat:not([data-wide])';
    expect(inside.every((each) => each.selector.startsWith(chat))).toBe(true);
    // Two columns: the log, as wide as is left, and the asks, at least as wide as two risky chips
    // side by side, and More asks beside the heading over the chips. The head
    // and the input go across both; the log and the asks share the row between them.
    expect(declared(get(chat), 'display')).toBe('grid');
    expect(declared(get(chat), 'grid-template-columns')).toBe(
      'minmax(0, 1fr) clamp(240px, 40%, 300px)',
    );
    expect(declared(get(chat), 'grid-template-rows')).toBe('auto minmax(0, 1fr) auto');
    expect(declared(get(`${chat} > .live-chat-head, ${chat} > .live-chat-form`), 'grid-column')).toBe(
      '1 / -1',
    );
    // The asks stand against the input, at the foot of their column, and scroll inside it when
    // they are taller.
    const asks = get(`${chat} > .live-chat-asks`);
    expect(declared(asks, 'align-self')).toBe('end');
    expect(declared(asks, 'max-height')).toBe('100%');
    expect(declared(rule('.live-chat-asks'), 'overflow-y')).toBe('auto');
  });
});

describe('StageChat', () => {
  const stage = (view: SessionView) => (
    <StageChat view={view} config={config} wide={false} onWide={() => {}} />
  );

  test('before the agent is built it says so, with the chips waiting', () => {
    render(stage(session({ phase: 'act1.tools' })));
    expect(log()).toHaveTextContent(/^Build your agent first\.$/);
    expect(chips()).not.toEqual([]);
    for (const chip of chips()) expect(chip).toSatisfy(waits);
    expect(box()).toBeDisabled();
  });

  test('with no shell it is the agent with no shell that is asked, by its cards', async () => {
    vi.mocked(api.chat).mockResolvedValue({ message_id: 'm1', thread_id: 't1' });
    const view = meet();
    const { rerender } = render(stage(view));
    await userEvent.click(chips()[0]);
    expect(api.chat).toHaveBeenCalledExactlyOnceWith({ target: 'twin', card: 'hello' });
    // Once the session shows that ask, answered, the next goes.
    rerender(stage({ ...view, transcripts: { twin: asked(CARD.hello, 1), shell: [] } }));
    await userEvent.click(riskyChip('Poisoned page'));
    expect(api.chat).toHaveBeenLastCalledWith({ target: 'twin', card: 'poisoned' });
  });

  test('in the sandbox it is the sandboxed agent, by its cards and by typed words, and Stop stops it', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.mocked(api.chat).mockResolvedValue({ message_id: 'm1', thread_id: 't1' });
    vi.mocked(api.stopChat).mockResolvedValue({ stopped: true });
    const view = sandbox(first(2));
    const { rerender } = render(stage(view));
    await userEvent.type(box(), 'What is 2 + 2?{Enter}');
    expect(api.chat).toHaveBeenCalledExactlyOnceWith({ target: 'shell', text: 'What is 2 + 2?' });
    rerender(stage(withShell(view, inRun(1, 0, 'user', 'What is 2 + 2?'))));
    await userEvent.click(riskyChip('Go root'));
    expect(api.chat).toHaveBeenLastCalledWith({ target: 'shell', card: 'root' });
    rerender(stage(sandbox(first(2), [{ card: 'root', status: 'streaming' }])));
    vi.setSystemTime(Date.now() + 500);
    await userEvent.click(screen.getByRole('button', { name: 'Stop' }));
    expect(api.stopChat).toHaveBeenCalledExactlyOnceWith('shell');
  });

  test('New conversation starts one with the agent in front', async () => {
    vi.mocked(api.newChat).mockResolvedValue({ started: true });
    const { rerender } = render(stage(meet(asked(CARD.hello, 1))));
    await userEvent.click(screen.getByRole('button', { name: 'New conversation' }));
    expect(api.newChat).toHaveBeenCalledExactlyOnceWith('twin');
    rerender(
      stage(
        withShell(
          sandbox(first(2), [{ card: 'hello', text: 'Hi!' }]),
          inRun(1, 2, 'assistant', 'Hello.'),
        ),
      ),
    );
    await userEvent.click(screen.getByRole('button', { name: 'New conversation' }));
    expect(api.newChat).toHaveBeenLastCalledWith('shell');
  });

  test("a new conversation refused while the agent answers is said in the lab's words, as the chat's other refusals are", async () => {
    const STILL_ANSWERING =
      'Your agent is still answering. Stop it or wait for it, then start a new conversation.';
    vi.mocked(api.newChat).mockRejectedValue(new ApiError(409, STILL_ANSWERING, '/chat/new'));
    const pushNotice = vi.fn();
    render(
      <PushNoticeContext.Provider value={pushNotice}>
        {stage(meet(asked(CARD.hello, 1)))}
      </PushNoticeContext.Provider>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'New conversation' }));
    expect(pushNotice).toHaveBeenCalledExactlyOnceWith(STILL_ANSWERING, 'error');
    expect(toldVisitors(STILL_ANSWERING)).toBe(STILL_ANSWERING);
  });

  test('while an ask is on its way, the chips take no other: until the session shows its turn', async () => {
    let answer: (reply: { message_id: string; thread_id: string }) => void = () => {};
    vi.mocked(api.chat).mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const view = meet();
    const { rerender } = render(stage(view));
    await userEvent.click(chips()[0]);
    for (const chip of chips()) expect(chip).toSatisfy(waits);
    // The web app took it: the stream has yet to show it, and a second ask would cancel it.
    await act(async () => answer({ message_id: 'm1', thread_id: 't1' }));
    for (const chip of chips()) expect(chip).toSatisfy(waits);
    await userEvent.click(chips()[1]);
    expect(api.chat).toHaveBeenCalledTimes(1);
    rerender(stage({ ...view, transcripts: { twin: asked(CARD.hello, 1), shell: [] } }));
    for (const chip of chips()) expect(chip).not.toSatisfy(waits);
  });

  test('an ask the web app refused frees the chips at once', async () => {
    vi.mocked(api.chat).mockRejectedValue(new Error('refused'));
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(stage(meet()));
    await userEvent.click(chips()[0]);
    for (const chip of chips()) expect(chip).not.toSatisfy(waits);
    quiet.mockRestore();
  });

  test('the chips wait while the sandbox loads a decision made at the door', () => {
    const view = sandbox(ALL);
    render(stage({ ...view, sandbox: { ...view.sandbox, step: 'reloading' } }));
    for (const chip of chips()) expect(chip).toSatisfy(waits);
    expect(box()).toBeDisabled();
    expect(box()).toHaveAttribute('placeholder', 'One moment');
  });
});
