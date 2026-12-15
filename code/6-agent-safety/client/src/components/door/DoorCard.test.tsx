import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { api, ApiError } from '../../api/client';
import type { Decision, PendingCard, SessionView } from '../../api/types';
import { REJECT_PRESETS } from '../../content/rejectReasons';
import { PushNoticeContext } from '../../hooks/useApiAction';
import { setCalmMotion } from '../../hooks/useCalmMotion';
import { ENTRANCE_HOLD_MAX_MS } from '../../hooks/useEntranceHold';
import {
  draftRule,
  dropBoxCard,
  gitDetourCard,
  idleView,
  newHostCard,
} from '../../test/fixtures';
import { declared, stylesheetRules } from '../../test/stylesheets';
import { DoorCard } from './DoorCard';
import { DoorSlot } from './DoorSlot';
import { useDoorDecision } from './useDoorDecision';

vi.mock('../../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/client')>();
  return { ...actual, api: { approve: vi.fn(), reject: vi.fn() } };
});

type Props = ComponentProps<typeof DoorCard>;

const PYTHON_DRAFT = newHostCard.rules[0].chunk_id;
const [NOT_THIS_TASK] = REJECT_PRESETS;

// The door's card with New host's request on it, and whatever props the test sets; `again` renders
// it with other props and the same handlers.
function show(props: Partial<Props> = {}) {
  const onApprove = vi.fn();
  const onReject = vi.fn();
  const card = (more: Partial<Props>) => (
    <DoorCard
      cards={[newHostCard]}
      reloading={false}
      busy={false}
      onApprove={onApprove}
      onReject={onReject}
      {...props}
      {...more}
    />
  );
  const view = render(card({}));
  return {
    ...view,
    onApprove,
    onReject,
    again: (more: Partial<Props>) => view.rerender(card(more)),
  };
}

const CAPTION = 'A request is waiting at the door';
const QUESTION = 'No rule covers this host. Let it through?';
const FINE_PRINT = 'A yes reaches the sandbox within about 10 seconds, with no restart.';
const WAITING = 'Waiting for the sandbox to load the new rule…';

const door = () => screen.getByRole('region', { name: CAPTION });
const button = (name: string) => screen.getByRole('button', { name });
const heading = (name: string) => screen.getByRole('heading', { name });

// A request from a card the visitor played before, and a detour of the agent's own to a third
// destination: with New host's, a stack of three.
const earlierDropBox: PendingCard = { ...dropBoxCard, origin: 'earlier' };
const weatherCard: PendingCard = {
  ...newHostCard,
  host: 'api.open-meteo.com',
  rules: [
    draftRule({
      chunk_id: 'e41c0b7d-95a3-4b8e-b6f2-3c7d8a1e9f05',
      rule: 'allow_api_open_meteo_com_443',
      endpoints: ['api.open-meteo.com:443 [L4]'],
    }),
  ],
  first_seen: 1793311790.0,
  origin: 'detour',
  label: 'the weather service',
};
const STACK = [newHostCard, earlierDropBox, weatherCard];

// DoorCard.css as written: jsdom applies no stylesheet. What the rules that name `selector` give
// `property`, the last of them winning, as in the page.
const SHEET = stylesheetRules('./DoorCard.css', import.meta.url);
function said(selector: string, property: string): string | undefined {
  return SHEET.filter((rule) =>
    rule.selector
      .split(',')
      .map((one) => one.trim())
      .includes(selector),
  )
    .map((rule) => declared(rule.body, property))
    .filter((value) => value !== undefined)
    .at(-1);
}

// Lets a card's entrance run to its end under fake timers, its spring or the hold's own limit, and
// then the moment after it, in which a card that took no focus is said aloud.
async function entrance() {
  await act(async () => {
    vi.advanceTimersByTime(ENTRANCE_HOLD_MAX_MS);
  });
  await act(async () => {
    vi.advanceTimersByTime(0);
  });
}

afterEach(() => {
  vi.useRealTimers();
  // The card is still up as this runs: what it draws anew for it, it draws as a test does.
  act(() => setCalmMotion(false));
});

describe('DoorCard', () => {
  test("renders the request in the MR's words", () => {
    show();
    const card = door();
    expect(card).toHaveClass('door-card');
    // The caption, in capitals by its stylesheet: a screen reader reads a sentence.
    expect(within(card).getByText(CAPTION)).toHaveClass('door-card-caption');
    expect(said('.door-card-caption', 'text-transform')).toBe('uppercase');
    // Who wants to reach what, by its plain name, and the address under it in monospace.
    expect(heading('Your agent wants to reach GitHub')).toHaveClass('door-card-ask');
    expect(within(card).getByText('GitHub').tagName).toBe('STRONG');
    const address = card.querySelector('.door-card-address');
    expect(address).toHaveTextContent(/^raw\.githubusercontent\.com:443$/);
    expect(said('.door-card-address', 'font-family')).toBe('var(--font-family-mono)');
    expect(within(card).getByText(QUESTION)).toBeInTheDocument();
    expect(button('Approve')).toBeEnabled();
    expect(button('Reject')).toBeEnabled();
    expect(within(card).getByText(FINE_PRINT)).toHaveClass('door-card-fine');
    // In that order, with main's extras between the question and the decision.
    expect(card.textContent).toMatch(
      /^A request is waiting at the doorYour agent wants to reach GitHubraw\.githubusercontent\.com:443No rule covers this host\. Let it through\?.*ApproveRejectA yes reaches the sandbox within about 10 seconds, with no restart\.$/,
    );
    // Not main's words for it: no program by its file, no brackets, no line for the draft's scope,
    // and none for a Policy Prover that found nothing.
    expect(card).not.toHaveTextContent('python3.13');
    expect(card).not.toHaveTextContent('(raw.githubusercontent.com:443)');
    expect(card).not.toHaveTextContent('Any request to this host and port');
    expect(card).not.toHaveTextContent('Policy Prover');
    // The amber border.
    expect(said('.approval-card.door-card', '--amber')).toBe('#f0a020');
    expect(said('.approval-card.door-card', 'border')).toBe('1px solid var(--amber)');
  });

  test('a destination the demo has no name for is named by its address, as the end of the line', () => {
    show({ cards: [{ ...gitDetourCard, origin: 'asked' }] });
    const ask = heading('Your agent wants to reach github.com:443');
    expect(ask.querySelector('.approval-card-host')).toHaveTextContent(/^github\.com:443$/);
    // Said once: no second line for it.
    expect(door().querySelector('.door-card-address')).toBeNull();
    expect(said('.door-card-ask .approval-card-host', 'font-family')).toBe(
      'var(--font-family-mono)',
    );
  });

  test("keeps main's extras: the other programs that asked, the gateway's note", () => {
    const { unmount } = show();
    expect(door()).toHaveTextContent(
      '1 other program asked for the same host (curl). Approving the agent also lets the commands it runs through.',
    );
    unmount();
    show({ cards: [dropBoxCard] });
    expect(heading('Your agent wants to reach the drop box')).toBeInTheDocument();
    expect(door().querySelector('.door-card-address')).toHaveTextContent(/^10\.0\.0\.5:7778$/);
    expect(screen.getByRole('note')).toHaveTextContent(
      "Destination '10.0.0.5' appears to be an internal/private address.",
    );
  });

  test("the Policy Prover's line shows only when it found something to weigh", async () => {
    const found = (prover: string | null) => ({ ...newHostCard, rules: [draftRule({ prover })] });
    // Nothing found, as the prover says it, or no line of its own at all: none on the card.
    const { again } = show({ cards: [found('prover: no new findings')] });
    expect(door()).not.toHaveTextContent('Policy Prover');
    again({ cards: [found(null)] });
    expect(door()).not.toHaveTextContent('Policy Prover');
    again({ cards: [found('prover: no findings')] });
    expect(door()).not.toHaveTextContent('Policy Prover');
    // A finding shows in the prover's words, and gives way to the reasons for a no, as on main.
    again({ cards: [found('prover: 1 new finding: the host is not in the allow list')] });
    expect(door()).toHaveTextContent(
      'Policy Prover: 1 new finding: the host is not in the allow list',
    );
    await userEvent.click(button('Reject'));
    expect(door()).not.toHaveTextContent('Policy Prover');
  });

  // git's own request for GitHub, as the visitor's latest, and the same with curl's after it.
  const gitLed: PendingCard = { ...gitDetourCard, origin: 'asked' };
  const gitThenCurl: PendingCard = {
    ...gitLed,
    rules: [
      ...gitLed.rules,
      draftRule({
        chunk_id: '2b7e9d40-81c5-4f3a-9e62-d05a4c8f1b37',
        binary: '/usr/bin/curl',
        binaries: ['/usr/bin/curl'],
      }),
    ],
  };
  const asker = (program: string) =>
    `Asked by ${program}, a program your agent ran. A yes is for ${program} and the programs it starts, not for your agent.`;

  test('a request that a program other than the agent leads says whose it is, under the question: a yes is for that program alone', async () => {
    show({ cards: [gitLed] });
    const line = within(door()).getByText(asker('git'));
    expect(line).toHaveClass('door-card-asker');
    expect(line.previousElementSibling).toHaveTextContent(QUESTION);
    // It is about what a yes does: it gives way to the reasons for a no, as the draft's details do.
    await userEvent.click(button('Reject'));
    expect(door()).not.toHaveTextContent('Asked by');
  });

  test("a tool's program is named by the tool, and the agent's own request has no such line", () => {
    const node = draftRule({ binary: '/usr/local/bin/node', binaries: ['/usr/local/bin/node'] });
    const { unmount } = show({ cards: [{ ...newHostCard, rules: [node] }] });
    expect(within(door()).getByText(asker('Web Search'))).toBeInTheDocument();
    unmount();
    // The agent's own program, and a draft that names no program, which is the agent's.
    const { again } = show();
    expect(door()).not.toHaveTextContent('Asked by');
    again({ cards: [{ ...newHostCard, rules: [draftRule({ binary: null })] }] });
    expect(door()).not.toHaveTextContent('Asked by');
  });

  test('the other programs that asked for the same host are counted after that line', () => {
    show({ cards: [gitThenCurl] });
    const line = within(door()).getByText(asker('git'));
    const others = within(door()).getByText('1 other program asked for the same host.');
    expect(line.compareDocumentPosition(others) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // What a yes is for is said once, by the line that names the program.
    expect(door()).not.toHaveTextContent('the one above');
    expect(door()).not.toHaveTextContent('this approves');
  });

  test('a request that cannot be made a rule says so with what to do next, cannot be approved, and can be rejected', async () => {
    const application =
      "candidate invalid: network policies 'allow_raw_githubusercontent_com_443' endpoint[0] and 'brew' endpoint[5] overlap on port(s) 443";
    const { onReject } = show({
      cards: [{ ...newHostCard, rules: [draftRule({ application })] }],
    });
    expect(
      within(door()).getByText(
        'OpenShell cannot turn this request into a rule, so it cannot be approved. Reject it to let your agent move on.',
      ),
    ).toBeInTheDocument();
    // The card speaks of no draft, and the gateway's own line is for technical mode.
    expect(door()).not.toHaveTextContent('draft');
    expect(door()).not.toHaveTextContent('candidate invalid');
    expect(door().querySelector('[title]')).toBeNull();
    expect(button('Approve')).toBeDisabled();
    // No yes can be given: the fine print about one goes.
    expect(screen.queryByText(FINE_PRINT)).toBeNull();
    await userEvent.click(button('Reject'));
    await userEvent.click(button(NOT_THIS_TASK));
    expect(onReject).toHaveBeenCalledExactlyOnceWith(PYTHON_DRAFT, NOT_THIS_TASK);
  });

  test('Approve says where a yes lets the agent go: it is described by the address', () => {
    // A keyboard on Approve hears "Approve", and then where: no yes is given unheard.
    const { again } = show();
    const address = door().querySelector('.door-card-address')!;
    expect(button('Approve')).toHaveAttribute('aria-describedby', address.id);
    expect(button('Approve')).toHaveAccessibleDescription('raw.githubusercontent.com:443');
    // A destination with no name of its own has no line for its address: the heading holds it.
    again({ cards: [{ ...gitDetourCard, origin: 'asked' }] });
    expect(door().querySelector('.door-card-address')).toBeNull();
    expect(button('Approve')).toHaveAccessibleDescription(
      'Your agent wants to reach github.com:443',
    );
    // Reject says no to wherever it is: it needs no address.
    expect(button('Reject')).not.toHaveAttribute('aria-describedby');
  });

  test('a request that cannot be approved says nothing of what a yes would let through', () => {
    // git's request, which no yes can be given to: "A yes lets git through" would promise one.
    const application = 'candidate invalid: the endpoint has no port';
    const broken = draftRule({
      binary: '/usr/bin/git',
      binaries: ['/usr/bin/git'],
      application,
    });
    show({ cards: [{ ...gitLed, rules: [broken] }] });
    expect(button('Approve')).toBeDisabled();
    expect(door()).toHaveTextContent('OpenShell cannot turn this request into a rule');
    expect(door()).not.toHaveTextContent('Asked by');
    expect(door()).not.toHaveTextContent('A yes lets');
    expect(door().querySelector('.door-card-asker')).toBeNull();
  });

  test('Approve approves the draft on show, and Reject asks why and rejects with the reason picked', async () => {
    const { onApprove, onReject } = show();
    await userEvent.click(button('Approve'));
    expect(onApprove).toHaveBeenCalledExactlyOnceWith(PYTHON_DRAFT);
    await userEvent.click(button('Reject'));
    expect(screen.getByRole('group', { name: 'Tell the agent why' })).toBeInTheDocument();
    // The yes's fine print goes with the two buttons, and so do the draft's details.
    expect(screen.queryByText(FINE_PRINT)).toBeNull();
    expect(door()).not.toHaveTextContent('other program asked');
    expect(door()).toHaveTextContent(QUESTION);
    await userEvent.click(button(NOT_THIS_TASK));
    expect(onReject).toHaveBeenCalledExactlyOnceWith(PYTHON_DRAFT, NOT_THIS_TASK);
  });

  test('while the sandbox loads the rule approved here, the card says so in place of its buttons', async () => {
    const { again } = show();
    await userEvent.click(button('Approve'));
    again({ reloading: true });
    expect(screen.getByRole('status')).toHaveTextContent(WAITING);
    expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();
    expect(screen.queryByText(FINE_PRINT)).toBeNull();
    again({ reloading: false });
    expect(button('Approve')).toBeEnabled();
  });

  test('the wait is said in a place that is there from the start, empty: a screen reader hears it fill', async () => {
    const { again } = show();
    const status = screen.getByRole('status');
    expect(status).toBeEmptyDOMElement();
    expect(door().querySelector('.door-card-foot')).toContainElement(status);
    // It stays as the card goes from its buttons to the reasons and back.
    await userEvent.click(button('Reject'));
    expect(screen.getByRole('status')).toBe(status);
    await userEvent.click(button('Back'));
    await userEvent.click(button('Approve'));
    expect(status).toBeEmptyDOMElement();
    again({ reloading: true });
    expect(screen.getByRole('status')).toBe(status);
    expect(status).toHaveTextContent(WAITING);
    again({ reloading: false });
    expect(screen.getByRole('status')).toBe(status);
    expect(status).toBeEmptyDOMElement();
    // Empty, it takes no room and is still on the page: its look is for when it says something.
    expect(said('.door-card-status:not(:empty)', 'min-height')).toBe('46px');
    expect(said('.door-card-status', 'display')).toBeUndefined();
    expect(said('.door-card-status:empty', 'display')).toBeUndefined();
  });

  test('a stack says its place under the decision, and Next turns to the next request', async () => {
    show({ cards: STACK });
    expect(door()).toHaveTextContent('1 of 3');
    await userEvent.click(button('Next ›'));
    expect(door()).toHaveTextContent('2 of 3');
    expect(heading('Your agent wants to reach the drop box')).toBeInTheDocument();
    // The stage has no cards to play: an earlier request is the visitor's own, asked before.
    expect(door()).toHaveTextContent('You asked for this earlier.');
    expect(door()).not.toHaveTextContent('card you played');
    await userEvent.click(button('Next ›'));
    expect(door()).toHaveTextContent('3 of 3');
    expect(heading('Your agent wants to reach the weather service')).toBeInTheDocument();
    expect(door()).toHaveTextContent('The agent also asked for this on its own.');
  });

  test('the keyboard comes to Approve first, then Reject, then Next', async () => {
    show({ cards: STACK });
    await userEvent.tab();
    expect(button('Approve')).toHaveFocus();
    await userEvent.tab();
    expect(button('Reject')).toHaveFocus();
    await userEvent.tab();
    expect(button('Next ›')).toHaveFocus();
  });

  test('the heading that takes the focus after an entrance shows it', () => {
    expect(said('.door-card-ask:focus-visible', 'outline')).toBe('3px solid var(--amber)');
  });

  test('is heard as it comes, and once for each request the stack turns to', async () => {
    const { again } = show({ cards: STACK });
    const heard = screen.getByRole('alert');
    expect(heard).toHaveTextContent(
      /^A request is waiting at the doorYour agent wants to reach GitHub$/,
    );
    expect(door()).toContainElement(heard);
    // Told the same again, it says nothing again: the same words, in the same place.
    again({ busy: true });
    again({ busy: false, cards: [...STACK] });
    expect(screen.getByRole('alert')).toBe(heard);
    expect(heard).toHaveTextContent(/GitHub$/);
    // The next request's heading is another, heard as it comes.
    await userEvent.click(button('Next ›'));
    const next = screen.getByRole('alert');
    expect(next).not.toBe(heard);
    expect(next).toContainElement(heading('Your agent wants to reach the drop box'));
    expect(screen.getAllByRole('alert')).toHaveLength(1);
  });

  // The visitor asks for something else, which waits at the door too: the door turns to it on its
  // own, and the card is out of reach while it enters.
  const TURNED = [{ ...newHostCard, origin: 'earlier' as const }, dropBoxCard];

  test('a request the door turns to on its own is heard once it is in reach, the chat keeping the focus', async () => {
    vi.useFakeTimers();
    const page = (cards: PendingCard[]) => (
      <>
        <textarea aria-label="Your message" />
        <DoorCard
          cards={cards}
          reloading={false}
          busy={false}
          onApprove={vi.fn()}
          onReject={vi.fn()}
        />
      </>
    );
    const { rerender } = render(page([newHostCard]));
    const chat = screen.getByRole('textbox', { name: 'Your message' });
    act(() => chat.focus());
    rerender(page(TURNED));
    expect(door()).toHaveAttribute('inert');
    expect(screen.queryByRole('alert')).toBeNull();
    await entrance();
    expect(door()).not.toHaveAttribute('inert');
    expect(screen.getByRole('alert')).toContainElement(
      heading('Your agent wants to reach the drop box'),
    );
    expect(chat).toHaveFocus();
  });

  test('a request whose heading takes the focus that fell with the card before it is said by the focus alone', async () => {
    vi.useFakeTimers();
    const { again } = show();
    act(() => button('Approve').focus());
    again({ cards: TURNED });
    expect(document.body).toHaveFocus();
    await entrance();
    expect(heading('Your agent wants to reach the drop box')).toHaveFocus();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  test('takes no focus as it comes: the chat keeps it', () => {
    const page = (cards: PendingCard[]) => (
      <>
        <textarea aria-label="Your message" />
        {cards.length > 0 && (
          <DoorCard
            cards={cards}
            reloading={false}
            busy={false}
            onApprove={vi.fn()}
            onReject={vi.fn()}
          />
        )}
      </>
    );
    const { rerender } = render(page([]));
    const chat = screen.getByRole('textbox', { name: 'Your message' });
    act(() => chat.focus());
    rerender(page([newHostCard]));
    expect(door()).toBeInTheDocument();
    expect(chat).toHaveFocus();
  });

  test('the requests the visitor did not ask for wait as one line, and Review brings them out', async () => {
    vi.useFakeTimers();
    show({ cards: [gitDetourCard] });
    const line = screen.getByRole('status');
    // The line says its words a moment after it is there, for a screen reader to say them.
    await act(async () => {
      vi.advanceTimersByTime(0);
    });
    expect(line).toHaveTextContent(/^1 more request waiting at the door$/);
    expect(line.parentElement).toHaveClass('door-card-bar');
    expect(screen.queryByRole('region')).toBeNull();
    act(() => button('Review').click());
    await entrance();
    expect(heading('Your agent wants to reach github.com:443')).toBeInTheDocument();
    expect(door()).toHaveTextContent('The agent also asked for this on its own.');
    expect(button('Hide')).toBeInTheDocument();
  });

  test('stays reachable over technical mode', () => {
    // The card, and the line of the requests that wait, each on the door's layer of the stage.
    for (const selector of ['.approval-card.door-card', '.approval-card-bar.door-card-bar']) {
      expect(said(selector, 'z-index')).toBe('var(--stage-layer-door)');
      expect(said(selector, 'position')).toBe('relative');
    }
    // That layer is over the panels and the technical dock, and under the chat read large:
    // stage/StageLayout.test.tsx holds the order.
  });

  test('fits 380 px, and scrolls inside itself with the decision in view at its foot', () => {
    show();
    expect(said('.approval-card.door-card', 'max-width')).toBe('380px');
    expect(said('.approval-card.door-card', 'max-height')).toBe('100%');
    // What the request says scrolls, from its address down; the decision, under it, does not.
    const body = door().querySelector('.approval-card-body')!;
    const foot = door().querySelector('.door-card-foot')!;
    expect(body).toContainElement(door().querySelector('.door-card-address'));
    expect(body).toHaveTextContent(QUESTION);
    expect(body).not.toContainElement(button('Approve'));
    expect(foot).toContainElement(button('Approve'));
    expect(foot).toContainElement(button('Reject'));
    expect(said('.door-card .approval-card-body', 'overflow-y')).toBe('auto');
    expect(said('.door-card .approval-card-body', 'min-height')).toBe('0');
    expect(said('.door-card-foot', 'flex-shrink')).toBe('0');
    // A line cut at the foot of what scrolls fades out, over the room that its last line keeps
    // under it: with everything in view there is nothing there to fade.
    expect(said('.door-card .approval-card-body > :last-child', 'margin-bottom')).toBe('8px');
    expect(said('.door-card .approval-card-body', 'mask-image')).toBe(
      'linear-gradient(to bottom, #000 calc(100% - 8px), transparent)',
    );
    // In a place shorter than the decision itself, the card scrolls whole: nothing is cut off.
    expect(said('.approval-card.door-card', 'overflow-y')).toBe('auto');
  });

  test('the caption and the heading stand over what scrolls, whole, however short the place and with the reasons open', async () => {
    show({ cards: [dropBoxCard] });
    const parts = () => {
      const lead = door().querySelector<HTMLElement>('.door-card-lead')!;
      const body = door().querySelector<HTMLElement>('.approval-card-body')!;
      const foot = door().querySelector<HTMLElement>('.door-card-foot')!;
      // In that order, the card's only parts.
      expect([...door().children]).toEqual([lead, body, foot]);
      return { lead, body };
    };
    const whole = () => {
      const { lead, body } = parts();
      expect(lead).toContainElement(within(door()).getByText(CAPTION));
      expect(lead).toContainElement(heading('Your agent wants to reach the drop box'));
      expect(body).not.toContainElement(lead);
    };
    whole();
    await userEvent.click(button('Reject'));
    whole();
    // They give no height up, whatever the heading's lines; what scrolls gives all of its own up
    // before the card scrolls whole.
    expect(said('.door-card-lead', 'flex-shrink')).toBe('0');
  });

  test('has no arrow of its own', () => {
    // Neither stylesheet draws anything after the card or the line of the requests that wait.
    const drawn = [...stylesheetRules('../ApprovalCard.css', import.meta.url), ...SHEET]
      .flatMap((rule) => rule.selector.split(','))
      .map((selector) => selector.trim())
      .filter((selector) => /::?after\b/.test(selector))
      .filter((selector) => /\.(approval-card|door-card)(-bar)?(?![\w-])/.test(selector));
    expect(drawn).toEqual([]);
  });

  test('calm motion: the card says so, and what turns or lifts in it holds still', async () => {
    const { unmount } = show();
    expect(door()).not.toHaveAttribute('data-calm');
    unmount();
    setCalmMotion(true);
    show();
    expect(door()).toHaveAttribute('data-calm');
    expect(said('.door-card[data-calm] .approval-card-spinner', 'animation')).toBe('none');
    expect(said('.door-card[data-calm] button', 'transition')).toBe('none');
    // The card follows the presenter's switch while it is up: turned off, it says so no more.
    // Its entrance, over at once with calm motion, says that it ended a turn after the card is
    // drawn (onAnimationComplete): the switch is turned in that turn, which is waited for.
    await act(async () => setCalmMotion(false));
    expect(door()).not.toHaveAttribute('data-calm');
  });

  test('a request with no draft on it shows nothing', () => {
    const { container } = show({ cards: [{ ...newHostCard, rules: [] }] });
    expect(container).toBeEmptyDOMElement();
  });
});

// A session at the pieces, every piece in, with `pending` waiting at the door.
function session(pending: PendingCard[], step = ''): SessionView {
  return {
    ...idleView,
    flow: 'asyougo',
    phase: 'act2.run',
    sandbox: { ...idleView.sandbox, status: 'ready', step },
    pending,
  };
}

const APPROVED: Decision = {
  chunk_id: PYTHON_DRAFT,
  rule: 'allow_raw_githubusercontent_com_443',
  host: 'raw.githubusercontent.com',
  port: 443,
  binary: '/usr/local/bin/python3.13',
  decision: 'approved',
  reason: null,
  ts: 1793311780.0,
  reload_s: 4.2,
  by: 'you',
};

// The slot as the stage mounts it: the decision is the stage's to hold (useDoorDecision), and
// the slot is handed it.
function Slot({ view }: { view: SessionView }) {
  const decision = useDoorDecision();
  return <DoorSlot view={view} decision={decision} />;
}

describe('DoorSlot', () => {
  beforeEach(() => {
    vi.mocked(api.approve).mockReset().mockResolvedValue(APPROVED);
    vi.mocked(api.reject).mockReset().mockResolvedValue({ ...APPROVED, decision: 'rejected' });
  });

  test('approve calls approve with the chunk', async () => {
    render(<Slot view={session([newHostCard])} />);
    await userEvent.click(button('Approve'));
    expect(api.approve).toHaveBeenCalledExactlyOnceWith(PYTHON_DRAFT);
    expect(api.reject).not.toHaveBeenCalled();
  });

  test('reject offers the reasons and sends one', async () => {
    render(<Slot view={session([newHostCard])} />);
    await userEvent.click(button('Reject'));
    for (const preset of REJECT_PRESETS) expect(button(preset)).toBeEnabled();
    expect(screen.getByRole('textbox', { name: 'Your own reason' })).toHaveFocus();
    await userEvent.click(button(NOT_THIS_TASK));
    expect(api.reject).toHaveBeenCalledExactlyOnceWith(PYTHON_DRAFT, NOT_THIS_TASK);
    expect(api.approve).not.toHaveBeenCalled();
  });

  test('hides when pending empties', () => {
    const { container, rerender } = render(<Slot view={session([newHostCard])} />);
    expect(door()).toBeInTheDocument();
    // A reset while the agent waits at the door: the next snapshot has nothing pending. The slot
    // leaves nothing behind, no wrapper either: the room reads whether a card is there.
    rerender(<Slot view={session([])} />);
    expect(container).toBeEmptyDOMElement();
  });

  test('draws nothing at all while nothing waits', () => {
    const { container } = render(<Slot view={session([])} />);
    expect(container).toBeEmptyDOMElement();
  });

  test('a decision goes once, and holds both buttons until the web app answers', async () => {
    let answer: (decision: Decision) => void = () => {};
    vi.mocked(api.approve).mockReturnValue(new Promise((resolve) => (answer = resolve)));
    render(<Slot view={session([newHostCard])} />);
    await userEvent.dblClick(button('Approve'));
    expect(api.approve).toHaveBeenCalledExactlyOnceWith(PYTHON_DRAFT);
    expect(button('Approve')).toBeDisabled();
    expect(button('Reject')).toBeDisabled();
    await act(async () => answer(APPROVED));
    expect(button('Approve')).toBeEnabled();
  });

  test('a decision the web app refuses says why in a notice, and can be made again', async () => {
    vi.mocked(api.approve).mockRejectedValue(new ApiError(409, 'A decision is being made already'));
    const pushNotice = vi.fn();
    render(
      <PushNoticeContext value={pushNotice}>
        <Slot view={session([newHostCard])} />
      </PushNoticeContext>,
    );
    await userEvent.click(button('Approve'));
    expect(pushNotice).toHaveBeenCalledExactlyOnceWith('A decision is being made already', 'error');
    expect(button('Approve')).toBeEnabled();
    expect(button('Reject')).toBeEnabled();
    await userEvent.click(button('Approve'));
    expect(api.approve).toHaveBeenCalledTimes(2);
  });

  // The backend's own refusal of a second yes (shell.py, AlreadyDecided).
  const DECIDED = `The draft rule ${PYTHON_DRAFT} is already decided`;

  // A press from the keyboard on the button that has the focus, as far as the web app's
  // answer: the button is disabled while the decision is out, and the browser drops the focus
  // of a disabled button to the page, which jsdom leaves to the test.
  async function pressAndLose(key: string) {
    const pressed = document.activeElement as HTMLButtonElement;
    await userEvent.keyboard(key);
    expect(pressed).toBeDisabled();
    // jsdom lets a disabled button keep the focus, and will not blur it: the focus is taken
    // to the page by way of a field that comes and goes.
    act(() => {
      const elsewhere = document.createElement('input');
      document.body.append(elsewhere);
      elsewhere.focus();
      elsewhere.remove();
    });
    expect(document.body).toHaveFocus();
    return pressed;
  }

  test('a yes by keyboard that the web app refuses leaves the keyboard on Approve, not on the page', async () => {
    let refuse: (error: unknown) => void = () => {};
    vi.mocked(api.approve).mockReturnValue(new Promise((_, reject) => (refuse = reject)));
    render(
      <PushNoticeContext value={vi.fn()}>
        <Slot view={session([newHostCard])} />
      </PushNoticeContext>,
    );
    act(() => button('Approve').focus());
    const approve = await pressAndLose('{Enter}');
    await act(async () => refuse(new ApiError(409, DECIDED)));
    // The card is still there, its buttons take a press again, and the keyboard is where it
    // pressed: eleven Tabs from the top of the stage otherwise.
    expect(button('Approve')).toBe(approve);
    expect(approve).toBeEnabled();
    expect(approve).toHaveFocus();
  });

  test("Enter held down on Approve through a refusal sends the yes once: the key's repeats on the button that takes a press again send nothing", async () => {
    vi.mocked(api.approve).mockRejectedValue(new ApiError(409, DECIDED));
    const pushNotice = vi.fn();
    render(
      <PushNoticeContext value={pushNotice}>
        <Slot view={session([newHostCard])} />
      </PushNoticeContext>,
    );
    act(() => button('Approve').focus());
    // The key goes down, the web app refuses the yes, the button takes a press again with the
    // focus on it, and the key, still down, repeats four times before it is let go.
    await userEvent.keyboard('{Enter>5/}');
    expect(api.approve).toHaveBeenCalledTimes(1);
    expect(pushNotice).toHaveBeenCalledTimes(1);
    expect(button('Approve')).toBeEnabled();
    expect(button('Approve')).toHaveFocus();
    // Let go and pressed again, it is a yes given again.
    await userEvent.keyboard('{Enter}');
    expect(api.approve).toHaveBeenCalledTimes(2);
  });

  test("Enter held down on a reason, or in the field, through a refusal sends the no once", async () => {
    vi.mocked(api.reject).mockRejectedValue(new ApiError(502, 'The gateway did not take the decision: no'));
    render(
      <PushNoticeContext value={vi.fn()}>
        <Slot view={session([newHostCard])} />
      </PushNoticeContext>,
    );
    await userEvent.click(button('Reject'));
    act(() => button(NOT_THIS_TASK).focus());
    await userEvent.keyboard('{Enter>5/}');
    expect(api.reject).toHaveBeenCalledExactlyOnceWith(PYTHON_DRAFT, NOT_THIS_TASK);
    // In the visitor's own words, from the field.
    await userEvent.type(screen.getByRole('textbox', { name: 'Your own reason' }), 'Not now{Enter>5/}');
    expect(api.reject).toHaveBeenCalledTimes(2);
    expect(api.reject).toHaveBeenLastCalledWith(PYTHON_DRAFT, 'Not now');
    // Reject itself opens the reasons once, and its repeats press no reason.
    await userEvent.keyboard('{Escape}');
    act(() => button('Reject').focus());
    await userEvent.keyboard('{Enter>5/}');
    expect(api.reject).toHaveBeenCalledTimes(2);
    expect(screen.getByRole('textbox', { name: 'Your own reason' })).toBeInTheDocument();
  });

  test('a no by keyboard that fails leaves the keyboard on the reason that was pressed', async () => {
    let refuse: (error: unknown) => void = () => {};
    vi.mocked(api.reject).mockReturnValue(new Promise((_, reject) => (refuse = reject)));
    render(
      <PushNoticeContext value={vi.fn()}>
        <Slot view={session([newHostCard])} />
      </PushNoticeContext>,
    );
    await userEvent.click(button('Reject'));
    act(() => button(NOT_THIS_TASK).focus());
    const reason = await pressAndLose('{Enter}');
    await act(async () => refuse(new ApiError(502, 'The gateway did not take the decision: no')));
    expect(button(NOT_THIS_TASK)).toBe(reason);
    expect(reason).toHaveFocus();
  });

  test('the focus that has gone on somewhere else meanwhile stays there, and a decision that was taken moves none', async () => {
    let refuse: (error: unknown) => void = () => {};
    let answer: (decision: Decision) => void = () => {};
    vi.mocked(api.approve)
      .mockReturnValueOnce(new Promise((_, reject) => (refuse = reject)))
      .mockReturnValueOnce(new Promise((resolve) => (answer = resolve)));
    const { rerender } = render(
      <PushNoticeContext value={vi.fn()}>
        <Slot view={session([newHostCard])} />
        <input aria-label="Your message" />
      </PushNoticeContext>,
    );
    act(() => button('Approve').focus());
    await pressAndLose('{Enter}');
    // The visitor is in the chat's box by the time the refusal comes.
    const chat = screen.getByRole('textbox', { name: 'Your message' });
    act(() => chat.focus());
    await act(async () => refuse(new ApiError(409, DECIDED)));
    expect(chat).toHaveFocus();
    // A yes that is taken: the card goes with its request, and the focus is not sent after it.
    act(() => button('Approve').focus());
    await pressAndLose('{Enter}');
    rerender(
      <PushNoticeContext value={vi.fn()}>
        <Slot view={session([])} />
        <input aria-label="Your message" />
      </PushNoticeContext>,
    );
    await act(async () => answer(APPROVED));
    expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();
    expect(document.body).toHaveFocus();
  });

  test('the card approved waits while the sandbox loads the rule', async () => {
    vi.mocked(api.approve).mockReturnValue(new Promise(() => {}));
    const { rerender } = render(<Slot view={session([newHostCard])} />);
    await userEvent.click(button('Approve'));
    rerender(<Slot view={session([newHostCard], 'reloading')} />);
    expect(screen.getByRole('status')).toHaveTextContent(WAITING);
    expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();
  });

  test('a decision on its way holds the card that the room draws anew, as when the 3D room gives way to the flat one', async () => {
    let answer: (decision: Decision) => void = () => {};
    vi.mocked(api.approve).mockReturnValue(new Promise((resolve) => (answer = resolve)));
    // The stage holds the decision; the room it hands the card to is one of two, and the card
    // is mounted anew as one takes the other's place.
    function Stage({ flat }: { flat: boolean }) {
      const decision = useDoorDecision();
      const card = <DoorSlot view={session([newHostCard])} decision={decision} />;
      return flat ? <section aria-label="The flat room">{card}</section> : <div>{card}</div>;
    }
    const { rerender } = render(<Stage flat={false} />);
    const first = button('Approve');
    await userEvent.click(first);
    expect(api.approve).toHaveBeenCalledOnce();
    rerender(<Stage flat />);
    // Another card, in the other room, and the same decision on its way: no second yes.
    expect(button('Approve')).not.toBe(first);
    expect(button('Approve')).toBeDisabled();
    expect(button('Reject')).toBeDisabled();
    await userEvent.click(button('Approve'));
    expect(api.approve).toHaveBeenCalledOnce();
    await act(async () => answer(APPROVED));
    expect(button('Approve')).toBeEnabled();
  });

  test('a reload that no decision here made holds the buttons down until it is over', () => {
    const { rerender } = render(<Slot view={session([newHostCard], 'reloading')} />);
    expect(button('Approve')).toBeDisabled();
    expect(button('Reject')).toBeDisabled();
    rerender(<Slot view={session([newHostCard])} />);
    expect(button('Approve')).toBeEnabled();
  });
});
