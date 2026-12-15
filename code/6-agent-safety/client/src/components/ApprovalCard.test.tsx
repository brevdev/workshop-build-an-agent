import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import type { PendingCard } from '../api/types';
import { REJECT_PRESETS } from '../content/rejectReasons';
import { ENTRANCE_HOLD_MAX_MS } from '../hooks/useEntranceHold';
import { draftRule, dropBoxCard, gitDetourCard, newHostCard } from '../test/fixtures';
import { ApprovalCard } from './ApprovalCard';

type Props = ComponentProps<typeof ApprovalCard>;

const PYTHON_DRAFT = newHostCard.rules[0].chunk_id;
const [NOT_THIS_TASK, NOT_TRUSTED] = REJECT_PRESETS;

// The card with the New host card on it, and whatever props the test sets; `again` renders it
// with other props and the same handlers.
function show(props: Partial<Props> = {}) {
  const onApprove = vi.fn();
  const onReject = vi.fn();
  const card = (more: Partial<Props>) => (
    <ApprovalCard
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
const request = () => screen.getByRole('region', { name: CAPTION });
const WAITING = 'Waiting for the sandbox to load the new rule…';
const button = (name: string) => screen.getByRole('button', { name });
const heading = (name: string) => screen.getByRole('heading', { name });

// While none of the cards at the door is the attendee's latest request, they wait as one line: how
// many, and Review, which brings them out as the stack. The card it brings out holds still while
// it enters (useEntranceHold): `review` clicks Review and lets that entrance end, on the fake clock
// whichever clock the test is on.
const LINE = /^\d+ more requests? waiting at the door$/;

// The line is a status, there empty for a moment before it says its words, which a screen reader
// then says once. `theLine` lets that moment pass, on whichever clock the test is on, and
// answers the line as it reads then.
async function theLine(): Promise<HTMLElement> {
  if (vi.isFakeTimers()) {
    await act(async () => {
      vi.advanceTimersByTime(0);
    });
  } else {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
  }
  return screen.getByRole('status');
}
async function review() {
  const real = !vi.isFakeTimers();
  if (real) vi.useFakeTimers();
  act(() => fireEvent.click(button('Review')));
  await entrance();
  if (real) vi.useRealTimers();
}

// What a card's heading says it asks for: the destination's plain name, or its host and port when
// the demo has no name for it.
function reach({ label, host, port }: PendingCard): string {
  return `Your agent wants to reach ${label ?? `${host}:${port}`}`;
}

// The host and port of a destination that the heading names, on a line of their own under it.
const address = (card: HTMLElement) => card.querySelector('.door-card-address');

// What the card says of a request that a program other than the agent's own leads.
const askedBy = (program: string) =>
  `Asked by ${program}, a program your agent ran. A yes is for ${program} and the programs it starts, not for your agent.`;

// The destination on show as the line may break it: its pieces, which do not break, and a `|` for
// each place between them where the line may break. Anything else in it shows as `?`.
function breaksOf(card: HTMLElement): string {
  const host = card.querySelector('.approval-card-host');
  if (host === null) return '(no destination)';
  return [...host.childNodes]
    .map((node) => {
      if (node.nodeName === 'WBR') return '|';
      const piece = node instanceof HTMLElement && node.classList.contains('approval-card-label');
      return piece ? node.textContent : `?${node.textContent}?`;
    })
    .join('');
}

// The drop box's card in a stack with New host's: the attendee played the Poisoned page, then New
// host, so the drop box's card is from an earlier card of theirs.
const earlierDropBox: PendingCard = { ...dropBoxCard, origin: 'earlier' };

// A third destination, for stacks that grow: a detour of the agent's own, drafted after git's.
const weatherCard: PendingCard = {
  ...newHostCard,
  host: 'api.open-meteo.com',
  rules: [
    draftRule({
      chunk_id: 'e41c0b7d-95a3-4b8e-b6f2-3c7d8a1e9f05',
      rule: 'allow_api_open_meteo_com_443',
      rationale: 'Allow python3.13 to connect to api.open-meteo.com:443 (HTTPS).',
      endpoints: ['api.open-meteo.com:443 [L4]'],
    }),
  ],
  first_seen: 1793311790.0,
  origin: 'detour',
  label: 'the weather service',
};

// curl's detour to GitHub's API, which the live runs saw as well, drafted after the others.
const apiDetour: PendingCard = {
  ...gitDetourCard,
  host: 'api.github.com',
  rules: [
    draftRule({
      chunk_id: '2b7e9d40-81c5-4f3a-9e62-d05a4c8f1b37',
      rule: 'allow_api_github_com_443',
      binary: '/usr/bin/curl',
      rationale: 'Allow curl to connect to api.github.com:443 (HTTPS).',
      endpoints: ['api.github.com:443 [L4]'],
      binaries: ['/usr/bin/curl'],
    }),
  ],
  first_seen: 1793311796.0,
};

// What a card that is not the attendee's latest request says under the question it asks.
const DETOUR = 'The agent also asked for this on its own.';
const EARLIER = 'You asked for this earlier.';

// Why the gateway cannot apply a draft that overlaps two policies of the sandbox's, word for word as
// `rule get` prints it (tests/fixtures/rule_get_pending.txt): 550 characters.
const OVERLAPS =
  "candidate invalid: network endpoint ambiguity validation failed:; network policies 'allow_raw_githubusercontent_com_443' endpoint[0] (raw.githubusercontent.com:443) and 'brew' endpoint[5] (raw.githubusercontent.com:443) overlap on port(s) 443 with conflicting metadata: advisor_proposed=true vs false; network policies 'allow_raw_githubusercontent_com_443' endpoint[0] (raw.githubusercontent.com:443) and 'sp500-constituents' endpoint[0] (raw.githubusercontent.com:443) overlap on port(s) 443 with conflicting metadata: advisor_proposed=true vs false";

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

// Lets the card's entrance run to its end under fake timers. framer-motion's frames run on one loop
// for the whole file, which a test with real timers can leave waiting on a real frame, so what
// ends the entrance here may be its spring or the hold's own limit: either way, the entrance is
// over once that much time has passed.
async function entrance() {
  await act(async () => {
    vi.advanceTimersByTime(ENTRANCE_HOLD_MAX_MS);
  });
}

// jsdom applies no stylesheet, and vitest hands a test every CSS import as an empty string, so the
// sizes are read from the file the card ships with, from disk, beside this test.
const fs = await vi.importActual<{ readFileSync(path: string, encoding: 'utf8'): string }>(
  'node:fs',
);

// The declarations of the stylesheet's rule for `selector`.
function rule(selector: string): string {
  const here = expect.getState().testPath ?? '';
  const stylesheet = fs.readFileSync(
    here.replace(/ApprovalCard\.test\.tsx$/, 'ApprovalCard.css'),
    'utf8',
  );
  const at = stylesheet.indexOf(`\n${selector} {`);
  if (at === -1) throw new Error(`ApprovalCard.css has no rule for ${selector}`);
  return stylesheet.slice(at, stylesheet.indexOf('}', at));
}

describe('ApprovalCard', () => {
  test("says where the agent wants to go, from the first of the card's drafts", () => {
    show();
    const card = request();
    // The destination by its plain name, with its host and port on a line of their own under it,
    // and the question the card asks.
    expect(heading(reach(newHostCard))).toBeInTheDocument();
    expect(address(card)).toHaveTextContent(/^raw\.githubusercontent\.com:443$/);
    expect(within(card).getByText(QUESTION)).toBeInTheDocument();
    // The agent's own program is not named, nor the draft's scope, nor a Policy Prover that found
    // nothing.
    expect(card).not.toHaveTextContent('python3.13');
    expect(card).not.toHaveTextContent('Any request to this host and port');
    expect(card).not.toHaveTextContent('Policy Prover');
    expect(button('Approve')).toBeEnabled();
    expect(button('Reject')).toBeEnabled();
  });

  test("names a destination the demo has no name for by its host and port, as the line's end", async () => {
    show({ cards: [gitDetourCard] });
    await review();
    const card = request();
    expect(heading('Your agent wants to reach github.com:443')).toBeInTheDocument();
    expect(card).toHaveTextContent(askedBy('git'));
    // Said once: no second line for it.
    expect(address(card)).toBeNull();
    expect(breaksOf(card)).toBe('github.|com:443');
  });

  test.each([newHostCard, dropBoxCard, gitDetourCard])(
    "shows neither the gateway's confidence nor its rationale: $host",
    async (shown) => {
      show({ cards: [shown] });
      // A detour alone at the door waits as the line until Review brings it out.
      if (shown.origin !== 'asked') await review();
      expect(request()).not.toHaveTextContent('Confidence');
      expect(request()).not.toHaveTextContent(shown.rules[0].rationale!);
    },
  );

  // New host's card with the gateway's note on its destination, on the draft that leads it.
  const [python, curl] = newHostCard.rules;
  const noted: PendingCard = {
    ...newHostCard,
    rules: [{ ...python, security: "Destination 'raw.githubusercontent.com' is new to you." }, curl],
  };

  test.each<[string, PendingCard, boolean]>([
    ['with no security note', newHostCard, false],
    ["with the gateway's note on a new destination", noted, true],
    ["with the gateway's note on a private address", dropBoxCard, true],
  ])(
    "a card %s: the gateway's note shows where there is one, and a Policy Prover that found nothing has no line",
    (_, shown, note) => {
      show({ cards: [shown] });
      const card = request();
      expect(card).not.toHaveTextContent('Policy Prover');
      if (note) {
        expect(within(card).getByRole('note')).toHaveTextContent(shown.rules[0].security!);
      } else {
        expect(within(card).queryByRole('note')).toBeNull();
      }
    },
  );

  test("the Policy Prover's finding shows on a card with no security note", () => {
    const finding = 'prover: 1 new finding: the host is not in the allow list';
    show({ cards: [{ ...newHostCard, rules: [{ ...python, prover: finding }, curl] }] });
    expect(
      within(request()).getByText('Policy Prover: 1 new finding: the host is not in the allow list'),
    ).toBeInTheDocument();
    expect(within(request()).queryByRole('note')).toBeNull();
  });

  test('a card the agent leads names the other programs, and says approving the agent lets its commands through', () => {
    show();
    expect(request()).toHaveTextContent(
      '1 other program asked for the same host (curl). Approving the agent also lets the ' +
        'commands it runs through.',
    );
    expect(request()).not.toHaveTextContent('this approves the one above');
  });

  test('names each other program by its label, else by its file, once', () => {
    const more = (chunk_id: string, binary: string) =>
      draftRule({ chunk_id, binary, binaries: [binary] });
    const node = more('0d6b1c2e-3f4a-4b5c-8d6e-7f8091a2b3c4', '/usr/local/bin/node');
    const git = more('1e7c2d3f-4a5b-4c6d-9e7f-8091a2b3c4d5', '/usr/bin/git');
    const curlAgain = more('2f8d3e4a-5b6c-4d7e-8f90-91a2b3c4d5e6', '/usr/bin/curl');
    show({ cards: [{ ...newHostCard, rules: [python, curl, node, git, curlAgain] }] });
    expect(request()).toHaveTextContent(
      '3 other programs asked for the same host (curl, Web Search, and git). Approving the ' +
        'agent also lets the commands it runs through.',
    );
  });

  test('a card another program leads says a yes is for that program alone, and counts the others after it', () => {
    show({ cards: [{ ...newHostCard, rules: [curl, python] }] });
    const card = request();
    expect(heading(reach(newHostCard))).toBeInTheDocument();
    expect(card).toHaveTextContent(askedBy('curl'));
    expect(within(card).getByText('1 other program asked for the same host.')).toBeInTheDocument();
    expect(card).not.toHaveTextContent('Approving the agent');
  });

  test('the destination breaks only after a dot, never inside a label, and keeps its port with its last label', async () => {
    show({ cards: [newHostCard, earlierDropBox, weatherCard] });
    expect(breaksOf(request())).toBe('raw.|githubusercontent.|com:443');
    await userEvent.click(button('Next ›'));
    expect(breaksOf(request())).toBe('10.|0.|0.|5:7778');
    await userEvent.click(button('Next ›'));
    // The hyphen is no place to break either.
    expect(breaksOf(request())).toBe('api.|open-meteo.|com:443');
    // Read out as one destination, under the name the heading gives it.
    expect(heading(reach(weatherCard))).toBeInTheDocument();
    expect(address(request())).toHaveTextContent(/^api\.open-meteo\.com:443$/);
  });

  test("the drop box's card carries the gateway's note on the address, and no other program", () => {
    show({ cards: [dropBoxCard] });
    const card = request();
    expect(heading(reach(dropBoxCard))).toBeInTheDocument();
    expect(address(card)).toHaveTextContent(/^10\.0\.0\.5:7778$/);
    expect(within(card).getByRole('note')).toHaveTextContent(
      "Destination '10.0.0.5' appears to be an internal/private address.",
    );
    expect(card).not.toHaveTextContent('other program');
  });

  test('names a program with no label by its file, as one the agent ran, and says nothing of what a narrower draft allows', () => {
    const curl = draftRule({
      binary: '/usr/bin/curl',
      binaries: ['/usr/bin/curl'],
      endpoints: ['api.github.com:443 [L7 rest, access=read-only]'],
      rationale: null,
      prover: null,
      confidence: null,
    });
    show({ cards: [{ ...newHostCard, host: 'api.github.com', label: null, rules: [curl] }] });
    const card = request();
    expect(heading('Your agent wants to reach api.github.com:443')).toBeInTheDocument();
    expect(card).toHaveTextContent(askedBy('curl'));
    // The draft's scope is not said, and a draft with no line from the Policy Prover has none.
    expect(card).not.toHaveTextContent('L7 rest');
    expect(card).not.toHaveTextContent('Policy Prover');
    expect(card).not.toHaveTextContent('Confidence');
    expect(within(card).queryByRole('note')).toBeNull();
  });

  test("names a tool's program by the tool's label, and not by its file", () => {
    const node = draftRule({
      binary: '/usr/local/bin/node',
      binaries: ['/usr/local/bin/node'],
      endpoints: ['api.tavily.com:443 [L4]'],
      rationale: 'Allow node to connect to api.tavily.com:443 (HTTPS).',
    });
    const search = { ...newHostCard, host: 'api.tavily.com', label: 'the search service' };
    show({ cards: [{ ...search, rules: [node] }] });
    expect(heading('Your agent wants to reach the search service')).toBeInTheDocument();
    expect(request()).toHaveTextContent(askedBy('Web Search'));
    expect(request()).not.toHaveTextContent('node');
  });

  test("a draft that names no program is the agent's, and the card names none", () => {
    show({ cards: [{ ...newHostCard, rules: [draftRule({ binary: null, binaries: [] })] }] });
    expect(heading(reach(newHostCard))).toBeInTheDocument();
    expect(request()).not.toHaveTextContent('Asked by');
  });

  test('a draft the gateway cannot apply cannot be approved, says so with what to do next, and can still be rejected', async () => {
    const broken = draftRule({ application: 'candidate invalid: the endpoint has no port' });
    const { onApprove, onReject } = show({ cards: [{ ...newHostCard, rules: [broken] }] });
    expect(button('Approve')).toBeDisabled();
    expect(
      screen.getByText(
        'OpenShell cannot turn this request into a rule, so it cannot be approved. Reject it to let your agent move on.',
      ),
    ).toBeInTheDocument();
    await userEvent.click(button('Reject'));
    await userEvent.click(button(NOT_THIS_TASK));
    expect(onReject).toHaveBeenCalledExactlyOnceWith(broken.chunk_id, NOT_THIS_TASK);
    expect(onApprove).not.toHaveBeenCalled();
  });

  test("the gateway's reason, however long, is not on the card, nor on hover", () => {
    show({ cards: [{ ...newHostCard, rules: [draftRule({ application: OVERLAPS })] }] });
    // The card speaks of no draft, and the gateway's own line is for technical mode.
    expect(request()).not.toHaveTextContent('candidate invalid');
    expect(request()).not.toHaveTextContent('draft');
    expect(request().querySelector('[title]')).toBeNull();
  });

  test('Approve approves the draft on show', async () => {
    const { onApprove, onReject } = show();
    await userEvent.click(button('Approve'));
    expect(onApprove).toHaveBeenCalledExactlyOnceWith(PYTHON_DRAFT);
    expect(onReject).not.toHaveBeenCalled();
  });

  test('while a decision is on its way, neither button can be pressed', () => {
    show({ busy: true });
    expect(button('Approve')).toBeDisabled();
    expect(button('Reject')).toBeDisabled();
  });

  test('Reject asks why, with reasons ready, and rejects with the one picked', async () => {
    const { onApprove, onReject } = show();
    await userEvent.click(button('Reject'));
    expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();
    expect(button(NOT_THIS_TASK)).toBeEnabled();
    await userEvent.click(button(NOT_TRUSTED));
    expect(onReject).toHaveBeenCalledExactlyOnceWith(PYTHON_DRAFT, NOT_TRUSTED);
    expect(onApprove).not.toHaveBeenCalled();
  });

  test("while the attendee says why, the draft's details give way, and what it asks for stays", async () => {
    show();
    await userEvent.click(button('Reject'));
    const card = request();
    expect(heading(reach(newHostCard))).toBeInTheDocument();
    expect(address(card)).toHaveTextContent(/^raw\.githubusercontent\.com:443$/);
    expect(within(card).getByText(QUESTION)).toBeInTheDocument();
    expect(card).not.toHaveTextContent('other program');
    await userEvent.click(button('Back'));
    expect(request()).toHaveTextContent('1 other program asked for the same host (curl).');
  });

  test("the gateway's note stays while the attendee says why", async () => {
    show({ cards: [noted] });
    await userEvent.click(button('Reject'));
    expect(within(request()).getByRole('note')).toHaveTextContent('is new to you.');
  });

  test("a reason in the attendee's own words rejects with it", async () => {
    const { onReject } = show();
    await userEvent.click(button('Reject'));
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Your own reason' }),
      '  The README is not worth a new host  ',
    );
    await userEvent.click(button('Reject'));
    expect(onReject).toHaveBeenCalledExactlyOnceWith(
      PYTHON_DRAFT,
      'The README is not worth a new host',
    );
  });

  test('Enter in the field rejects with what was typed', async () => {
    const { onReject } = show();
    await userEvent.click(button('Reject'));
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Your own reason' }),
      'Not now{Enter}',
    );
    expect(onReject).toHaveBeenCalledExactlyOnceWith(PYTHON_DRAFT, 'Not now');
  });

  test('an empty reason rejects nothing', async () => {
    const { onReject } = show();
    await userEvent.click(button('Reject'));
    expect(button('Reject')).toBeDisabled();
    await userEvent.type(screen.getByRole('textbox', { name: 'Your own reason' }), '   {Enter}');
    expect(button('Reject')).toBeDisabled();
    expect(onReject).not.toHaveBeenCalled();
  });

  test('a reason is at most 200 characters, as the web app takes them', async () => {
    const { onReject } = show();
    await userEvent.click(button('Reject'));
    const field = screen.getByRole('textbox', { name: 'Your own reason' });
    expect(field).toHaveAttribute('maxlength', '200');
    await userEvent.click(field);
    await userEvent.paste('x'.repeat(250));
    await userEvent.click(button('Reject'));
    expect(onReject).toHaveBeenCalledExactlyOnceWith(PYTHON_DRAFT, 'x'.repeat(200));
  });

  test('Escape, or Back, puts the two buttons back, with focus on Reject', async () => {
    show();
    await userEvent.click(button('Reject'));
    expect(screen.getByRole('textbox', { name: 'Your own reason' })).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('button', { name: NOT_THIS_TASK })).toBeNull();
    expect(button('Approve')).toBeEnabled();
    expect(button('Reject')).toHaveFocus();
    // From the keyboard alone: Enter opens the reasons again.
    await userEvent.keyboard('{Enter}');
    await userEvent.click(button('Back'));
    expect(screen.queryByRole('button', { name: NOT_THIS_TASK })).toBeNull();
    expect(button('Approve')).toBeEnabled();
    expect(button('Reject')).toHaveFocus();
  });

  test('Escape while the attendee types in the chat closes the reasons and leaves the focus in the chat', async () => {
    render(
      <>
        <textarea aria-label="Your message" />
        <ApprovalCard
          cards={[newHostCard]}
          reloading={false}
          busy={false}
          onApprove={vi.fn()}
          onReject={vi.fn()}
        />
      </>,
    );
    await userEvent.click(button('Reject'));
    const chat = screen.getByRole('textbox', { name: 'Your message' });
    await userEvent.click(chat);
    await userEvent.keyboard('Hello{Escape}');
    expect(screen.queryByRole('button', { name: NOT_THIS_TASK })).toBeNull();
    expect(chat).toHaveFocus();
    expect(chat).toHaveValue('Hello');
  });

  test('an Escape for a dialog over the run leaves the reasons open', async () => {
    render(
      <>
        <ApprovalCard
          cards={[newHostCard]}
          reloading={false}
          busy={false}
          onApprove={vi.fn()}
          onReject={vi.fn()}
        />
        <div role="dialog" aria-modal="true" aria-label="Presenter menu" tabIndex={-1} />
      </>,
    );
    await userEvent.click(button('Reject'));
    act(() => screen.getByRole('dialog', { name: 'Presenter menu' }).focus());
    await userEvent.keyboard('{Escape}');
    expect(button(NOT_THIS_TASK)).toBeInTheDocument();
  });

  test('Escape with the focus fallen to the page puts it on Reject', async () => {
    show();
    await userEvent.click(button('Reject'));
    act(() => (document.activeElement as HTMLElement).blur());
    expect(document.body).toHaveFocus();
    await userEvent.keyboard('{Escape}');
    expect(button('Reject')).toHaveFocus();
  });

  test('while the sandbox reloads the policy approved here, the buttons give way to the wait', async () => {
    const { again } = show();
    await userEvent.click(button('Approve'));
    again({ busy: true, reloading: true });
    expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Reject' })).toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent(WAITING);
    expect(heading(reach(newHostCard))).toBeInTheDocument();
  });

  test('the wait shows on the card approved alone, and the others keep their buttons down', async () => {
    const { again } = show({ cards: [newHostCard, earlierDropBox] });
    await userEvent.click(button('Approve'));
    again({ busy: true, reloading: true });
    expect(screen.getByRole('status')).toHaveTextContent(WAITING);
    await userEvent.click(button('Next ›'));
    expect(request()).toHaveTextContent(reach(dropBoxCard));
    expect(screen.queryByText(WAITING)).toBeNull();
    expect(button('Approve')).toBeDisabled();
    expect(button('Reject')).toBeDisabled();
    await userEvent.click(button('Next ›'));
    expect(request()).toHaveTextContent(reach(newHostCard));
    expect(screen.getByRole('status')).toHaveTextContent(WAITING);
  });

  test('the card forgets what it approved once the reload is over', async () => {
    const { again } = show();
    await userEvent.click(button('Approve'));
    again({ busy: true, reloading: true });
    again({ busy: true, reloading: false });
    expect(button('Approve')).toBeDisabled();
    again({ busy: true, reloading: true });
    expect(screen.queryByText(WAITING)).toBeNull();
  });

  test('a reload that no card here asked for shows no wait, and holds the buttons down until it is over', () => {
    // As after a page reload while the sandbox loads a rule: nothing on this page approved it.
    const { again } = show({ reloading: true });
    expect(screen.queryByText(WAITING)).toBeNull();
    expect(button('Approve')).toBeDisabled();
    expect(button('Reject')).toBeDisabled();
    again({ reloading: false });
    expect(button('Approve')).toBeEnabled();
  });

  test('one card shows no place in a stack', () => {
    show();
    expect(screen.queryByRole('button', { name: 'Next ›' })).toBeNull();
    expect(request()).not.toHaveTextContent('1 of 1');
  });

  test('a stack of two shows its place, and Next turns to the other host and back', async () => {
    show({ cards: [newHostCard, earlierDropBox] });
    expect(request()).toHaveTextContent('1 of 2');
    expect(request()).toHaveTextContent(reach(newHostCard));
    await userEvent.click(button('Next ›'));
    expect(request()).toHaveTextContent('2 of 2');
    expect(request()).toHaveTextContent(reach(dropBoxCard));
    await userEvent.click(button('Next ›'));
    expect(request()).toHaveTextContent('1 of 2');
    expect(request()).toHaveTextContent(reach(newHostCard));
  });

  test('Next turns to the next card with its reasons closed, and back to the first so too', async () => {
    show({ cards: [newHostCard, earlierDropBox] });
    await userEvent.click(button('Reject'));
    await userEvent.click(button('Next ›'));
    expect(request()).toHaveTextContent(reach(dropBoxCard));
    expect(button('Approve')).toBeEnabled();
    expect(screen.queryByRole('button', { name: NOT_THIS_TASK })).toBeNull();
    await userEvent.click(button('Next ›'));
    expect(request()).toHaveTextContent(reach(newHostCard));
    expect(screen.queryByRole('button', { name: NOT_THIS_TASK })).toBeNull();
  });

  test('approving the card on show decides its draft alone, not the other host', async () => {
    const { onApprove } = show({ cards: [newHostCard, earlierDropBox] });
    await userEvent.click(button('Next ›'));
    await userEvent.click(button('Approve'));
    expect(onApprove).toHaveBeenCalledExactlyOnceWith(dropBoxCard.rules[0].chunk_id);
  });

  test('a host that joins the stack leaves the card on show where it is, its reasons still open', async () => {
    const { again } = show({ cards: [newHostCard, earlierDropBox] });
    await userEvent.click(button('Next ›'));
    await userEvent.click(button('Reject'));
    await userEvent.type(screen.getByRole('textbox', { name: 'Your own reason' }), 'Not now');
    // Another draft for a host in the stack is not another host.
    const more = draftRule({ chunk_id: 'f0a1b2c3-d4e5-4f60-8a9b-0c1d2e3f4a5b', binary: null });
    again({ cards: [{ ...newHostCard, rules: [...newHostCard.rules, more] }, earlierDropBox] });
    expect(request()).toHaveTextContent('2 of 2');
    // A new host, listed after the one on show, then before it.
    again({ cards: [newHostCard, earlierDropBox, weatherCard] });
    expect(request()).toHaveTextContent('2 of 3');
    expect(request()).toHaveTextContent(reach(dropBoxCard));
    again({ cards: [weatherCard, newHostCard, earlierDropBox] });
    expect(request()).toHaveTextContent('3 of 3');
    expect(request()).toHaveTextContent(reach(dropBoxCard));
    expect(screen.getByRole('textbox', { name: 'Your own reason' })).toHaveValue('Not now');
  });

  // The card on show: the attendee's latest request when it waits at the door, else the newest
  // card, which stays while its destination waits; Next turns to the others.

  test("the attendee's card is on show, wherever the stack lists it", () => {
    // git's detour, drafted after New host's card and listed before it.
    show({ cards: [gitDetourCard, newHostCard] });
    expect(request()).toHaveTextContent('2 of 2');
    expect(request()).toHaveTextContent(reach(newHostCard));
  });

  test("with no card of the attendee's latest request, the newest card is on show", async () => {
    show({ cards: [{ ...newHostCard, origin: 'earlier' }, gitDetourCard] });
    await review();
    expect(request()).toHaveTextContent('2 of 2');
    expect(request()).toHaveTextContent(reach(gitDetourCard));
    expect(request()).toHaveTextContent(askedBy('git'));
  });

  test("a detour that joins the stack leaves the attendee's card on show", () => {
    const { again } = show({ cards: [newHostCard] });
    again({ cards: [newHostCard, gitDetourCard] });
    expect(request()).toHaveTextContent('1 of 2');
    expect(request()).toHaveTextContent(reach(newHostCard));
  });

  test("the attendee's card stays on show when a new prompt makes it an earlier one", async () => {
    // The Poisoned page is sent while New host's card is on show, and its own card is not drafted
    // yet: none at the door is the attendee's latest request now, so the two wait as the line.
    // Brought out, New host's card is still the one on show: git's detour, though newer, does not
    // take the show.
    const { again } = show({ cards: [newHostCard, gitDetourCard] });
    again({ cards: [{ ...newHostCard, origin: 'earlier' }, gitDetourCard] });
    expect(await theLine()).toHaveTextContent('2 more requests waiting at the door');
    await review();
    expect(request()).toHaveTextContent('1 of 2');
    expect(request()).toHaveTextContent(EARLIER);
  });

  test("the attendee's card, when it comes, takes the place of a detour's line, in full", async () => {
    // New host's card was approved, and git's detour waits on, as the line: then the Poisoned
    // page's card comes.
    const { again } = show({ cards: [gitDetourCard] });
    expect(await theLine()).toHaveTextContent('1 more request waiting at the door');
    again({ cards: [gitDetourCard, dropBoxCard] });
    expect(request()).toHaveTextContent('2 of 2');
    expect(request()).toHaveTextContent(reach(dropBoxCard));
    expect(screen.queryByText(LINE)).toBeNull();
  });

  test("the attendee's card waits behind a detour whose reasons are open, and is on show once the detour is decided", async () => {
    const { again } = show({ cards: [gitDetourCard] });
    await review();
    await userEvent.click(button('Reject'));
    await userEvent.type(screen.getByRole('textbox', { name: 'Your own reason' }), 'Not now');
    again({ cards: [gitDetourCard, dropBoxCard] });
    expect(request()).toHaveTextContent('1 of 2');
    expect(request()).toHaveTextContent(reach(gitDetourCard));
    expect(screen.getByRole('textbox', { name: 'Your own reason' })).toHaveValue('Not now');
    // Back from the reasons, the detour stays on show: the card that came is in the stack, a Next
    // away.
    await userEvent.click(button('Back'));
    expect(request()).toHaveTextContent(reach(gitDetourCard));
    // The detour rejected leaves the stack, and the attendee's card is on show.
    again({ cards: [dropBoxCard] });
    expect(request()).toHaveTextContent(reach(dropBoxCard));
    expect(button('Approve')).toBeEnabled();
  });

  test("Reject left open on the attendee's card goes with it into the line, when a new prompt makes it an earlier card: their new card takes the door in full, its reasons closed", async () => {
    // New host's card is out, and the presenter opens its reasons; before a reason is picked, the
    // attendee plays the Poisoned page. New host's card is an earlier one now, and waits as the
    // line until the drop box's card comes.
    const { again } = show({ cards: [newHostCard] });
    await userEvent.click(button('Reject'));
    again({ cards: [{ ...newHostCard, origin: 'earlier' }] });
    expect(await theLine()).toHaveTextContent('1 more request waiting at the door');
    again({ cards: [{ ...newHostCard, origin: 'earlier' }, dropBoxCard] });
    expect(screen.queryByText(LINE)).toBeNull();
    expect(request()).toHaveTextContent('2 of 2');
    expect(request()).toHaveTextContent(reach(dropBoxCard));
    expect(request()).not.toHaveTextContent(EARLIER);
    expect(screen.queryByRole('group', { name: 'Tell the agent why' })).toBeNull();
    expect(screen.queryByRole('group', { name: 'Tell OpenShell why' })).toBeNull();
    expect(button('Approve')).toBeEnabled();
    expect(button('Reject')).toBeEnabled();
  });

  test("Reject left open on the attendee's card closes when a new prompt makes another card at the door theirs: that card takes the show", async () => {
    // The Poisoned page's card waits from earlier, and New host's is out with its reasons open:
    // the attendee plays the Poisoned page again, and the drop box's card is theirs once more.
    const { again } = show({ cards: [newHostCard, earlierDropBox] });
    await userEvent.click(button('Reject'));
    again({ cards: [{ ...newHostCard, origin: 'earlier' }, dropBoxCard] });
    expect(request()).toHaveTextContent('2 of 2');
    expect(request()).toHaveTextContent(reach(dropBoxCard));
    expect(screen.queryByRole('group', { name: 'Tell the agent why' })).toBeNull();
    expect(screen.queryByRole('group', { name: 'Tell OpenShell why' })).toBeNull();
    expect(button('Approve')).toBeEnabled();
  });

  test("a card that becomes the attendee's latest request takes the show", async () => {
    // New host was played earlier, and git's detour is the newest card; then New host is played
    // again.
    const { again } = show({ cards: [{ ...newHostCard, origin: 'earlier' }, gitDetourCard] });
    await review();
    expect(request()).toHaveTextContent(reach(gitDetourCard));
    again({ cards: [newHostCard, gitDetourCard] });
    expect(request()).toHaveTextContent('1 of 2');
    expect(request()).toHaveTextContent(reach(newHostCard));
  });

  test("Next turns away from the attendee's card, and the same cards told again leave it turned away", async () => {
    const { again } = show({ cards: [newHostCard, gitDetourCard] });
    await userEvent.click(button('Next ›'));
    expect(request()).toHaveTextContent(reach(gitDetourCard));
    again({ cards: [{ ...newHostCard }, { ...gitDetourCard }] });
    expect(request()).toHaveTextContent('2 of 2');
    expect(request()).toHaveTextContent(reach(gitDetourCard));
  });

  // While none of the cards at the door is the attendee's latest request (the agent's own detours,
  // and the requests asked for before), they wait as one line, which leaves the room in sight,
  // until Review brings them out.

  test.each<[string, PendingCard[], string]>([
    ['a detour', [gitDetourCard], '1 more request waiting at the door'],
    [
      'an earlier card and a detour',
      [{ ...newHostCard, origin: 'earlier' }, gitDetourCard],
      '2 more requests waiting at the door',
    ],
  ])("with no request of the attendee's at the door, the cards wait as one line, with Review: %s", async (_, cards, line) => {
    show({ cards });
    expect(await theLine()).toHaveTextContent(line);
    expect(button('Review')).toBeEnabled();
    expect(screen.queryByRole('region', { name: CAPTION })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Approve' })).toBeNull();
  });

  test('the line counts the cards that wait, as they come', async () => {
    const { again } = show({ cards: [gitDetourCard] });
    const line = await theLine();
    expect(line).toHaveTextContent(/^1 more request waiting at the door$/);
    // The same line, with the new count: a screen reader says what changed in it.
    again({ cards: [gitDetourCard, apiDetour] });
    expect(screen.getByRole('status')).toBe(line);
    expect(line).toHaveTextContent(/^2 more requests waiting at the door$/);
  });

  test('the line is there, empty, a moment before it says how many wait, so that a screen reader says it as it comes; put back by Hide, its Review is what is said', async () => {
    vi.useFakeTimers();
    show({ cards: [gitDetourCard, earlierDropBox] });
    // Put on the page already full, a status is said by few screen readers; filled a moment
    // after, by all of them, and once.
    const line = screen.getByRole('status');
    expect(line).toBeEmptyDOMElement();
    expect(button('Review')).toBeInTheDocument();
    expect(await theLine()).toBe(line);
    expect(line).toHaveTextContent(/^2 more requests waiting at the door$/);
    // Brought out and put back with Hide, the line is a new one: empty first, and then with
    // its words. It holds still while it comes back, out of reach, so nothing says those words
    // then: what a screen reader hears of the line's return is its Review, which takes the
    // focus once the line has entered.
    act(() => fireEvent.click(button('Review')));
    await entrance();
    act(() => fireEvent.click(button('Hide')));
    const back = screen.getByRole('status');
    expect(back).not.toBe(line);
    expect(back).toBeEmptyDOMElement();
    expect(await theLine()).toHaveTextContent(/^2 more requests waiting at the door$/);
    expect(back.parentElement).toHaveAttribute('inert');
    await entrance();
    expect(back.parentElement).not.toHaveAttribute('inert');
    expect(button('Review')).toHaveFocus();
  });

  test('Review brings the cards out, the focus on their heading once they have entered; Hide puts them back, deciding nothing, the focus on Review', async () => {
    vi.useFakeTimers();
    const { onApprove, onReject } = show({ cards: [gitDetourCard, earlierDropBox] });
    act(() => fireEvent.click(button('Review')));
    // The newest card is on show, as in any stack with no request of the attendee's. It holds
    // still while it enters: its Hide is where Review was, so a click begun there lands on nothing.
    expect(request()).toHaveTextContent('2 of 2');
    expect(request()).toHaveTextContent(reach(dropBoxCard));
    expect(request()).toHaveAttribute('inert');
    await entrance();
    expect(request()).not.toHaveAttribute('inert');
    expect(heading(reach(dropBoxCard))).toHaveFocus();
    act(() => fireEvent.click(button('Hide')));
    expect(screen.queryByRole('region', { name: CAPTION })).toBeNull();
    // The line holds still as it comes back, Review where Hide was, then takes the focus.
    const line = screen.getByRole('status').parentElement;
    expect(line).toHaveAttribute('inert');
    await entrance();
    expect(line).not.toHaveAttribute('inert');
    expect(line).toHaveTextContent('2 more requests waiting at the door');
    expect(button('Review')).toHaveFocus();
    // Brought out again, the same card is on show.
    await review();
    expect(request()).toHaveTextContent(reach(dropBoxCard));
    expect(onApprove).not.toHaveBeenCalled();
    expect(onReject).not.toHaveBeenCalled();
  });

  test('Hide with the reasons open closes them: brought out again, the card has its two buttons', async () => {
    show({ cards: [gitDetourCard] });
    await review();
    await userEvent.click(button('Reject'));
    await userEvent.click(button('Hide'));
    await review();
    expect(button('Approve')).toBeEnabled();
    expect(screen.queryByRole('group', { name: 'Tell OpenShell why' })).toBeNull();
  });

  test("a request of the attendee's shows in full, with no Hide: the cards that wait with it are a Next away", () => {
    show({ cards: [newHostCard, gitDetourCard] });
    expect(request()).toHaveTextContent('1 of 2');
    expect(screen.queryByRole('button', { name: 'Hide' })).toBeNull();
    expect(screen.queryByText(LINE)).toBeNull();
  });

  test("once the attendee's request is decided, the cards left wait as the line again, though they were out before", async () => {
    const { again } = show({ cards: [gitDetourCard] });
    await review();
    again({ cards: [gitDetourCard, dropBoxCard] });
    expect(request()).toHaveTextContent(reach(dropBoxCard));
    again({ cards: [gitDetourCard] });
    expect(await theLine()).toHaveTextContent('1 more request waiting at the door');
    expect(screen.queryByRole('region', { name: CAPTION })).toBeNull();
  });

  test('the cards brought out stay out while they are decided one after another', async () => {
    const { again } = show({ cards: [gitDetourCard, apiDetour] });
    await review();
    again({ cards: [gitDetourCard] });
    expect(request()).toHaveTextContent(reach(gitDetourCard));
    expect(button('Hide')).toBeEnabled();
    expect(screen.queryByText(LINE)).toBeNull();
  });

  // The door turns on its own to a card under the pointer that was on the card it replaced: one
  // when the attendee's card comes, where a detour's line was, and one when the card on show is
  // decided among detours the attendee brought out with Review.
  const TURNS: [string, PendingCard[], boolean, PendingCard[], PendingCard][] = [
    [
      "the attendee's card comes",
      [gitDetourCard],
      false,
      [gitDetourCard, dropBoxCard],
      dropBoxCard,
    ],
    [
      'the card on show is decided',
      [gitDetourCard, apiDetour],
      true,
      [gitDetourCard],
      gitDetourCard,
    ],
  ];

  test.each(TURNS)(
    'a card the door turns to on its own takes no click until its entrance ends: %s',
    async (_, before, brought, after, turnedTo) => {
      vi.useFakeTimers();
      // No pauses between the pointer's steps, which would wait on the fake clock.
      const user = userEvent.setup({ delay: null });
      const { again, onApprove } = show({ cards: before });
      if (brought) await review();
      again({ cards: after });
      const card = request();
      expect(card).toHaveTextContent(reach(turnedTo));
      // Out of reach while it enters: a click lands on nothing, and Tab passes it by.
      expect(card).toHaveAttribute('inert');
      expect(card).toHaveStyle({ pointerEvents: 'none' });
      await expect(user.click(button('Approve'))).rejects.toThrow(/pointer-events: none/);
      expect(onApprove).not.toHaveBeenCalled();
      await entrance();
      expect(card).not.toHaveAttribute('inert');
      expect(card.style.pointerEvents).toBe('auto');
      // A click that lands waits for the page on the real clock, as Testing Library's does.
      vi.useRealTimers();
      await userEvent.click(button('Approve'));
      expect(onApprove).toHaveBeenCalledExactlyOnceWith(turnedTo.rules[0].chunk_id);
    },
  );

  test("the focus that fell with the card the door turned away from goes to the new card's heading once it has entered", async () => {
    vi.useFakeTimers();
    const { again } = show({ cards: [gitDetourCard] });
    await review();
    act(() => button('Approve').focus());
    again({ cards: [gitDetourCard, dropBoxCard] });
    expect(document.body).toHaveFocus();
    await entrance();
    expect(heading(reach(dropBoxCard))).toHaveFocus();
  });

  test('focus elsewhere, as in the chat, stays there when the door turns on its own', async () => {
    vi.useFakeTimers();
    const card = (cards: PendingCard[]) => (
      <>
        <textarea aria-label="Your message" />
        <ApprovalCard
          cards={cards}
          reloading={false}
          busy={false}
          onApprove={vi.fn()}
          onReject={vi.fn()}
        />
      </>
    );
    const { rerender } = render(card([gitDetourCard]));
    const chat = screen.getByRole('textbox', { name: 'Your message' });
    act(() => chat.focus());
    rerender(card([gitDetourCard, dropBoxCard]));
    await entrance();
    expect(chat).toHaveFocus();
  });

  test('focus taken to the chat while the card enters stays in the chat once it has entered', async () => {
    vi.useFakeTimers();
    const card = (cards: PendingCard[]) => (
      <>
        <textarea aria-label="Your message" />
        <ApprovalCard
          cards={cards}
          reloading={false}
          busy={false}
          onApprove={vi.fn()}
          onReject={vi.fn()}
        />
      </>
    );
    const { rerender } = render(card([gitDetourCard]));
    await review();
    act(() => button('Approve').focus());
    // The attendee's card takes the show: the focus falls with the card it replaced.
    rerender(card([gitDetourCard, dropBoxCard]));
    expect(document.body).toHaveFocus();
    // While the new card enters, the attendee clicks into the chat to type.
    const chat = screen.getByRole('textbox', { name: 'Your message' });
    act(() => chat.focus());
    await entrance();
    expect(request()).not.toHaveAttribute('inert');
    expect(chat).toHaveFocus();
  });

  test("once the card on show is decided, the attendee's card is on show, wherever it is listed", async () => {
    const { again } = show({ cards: [gitDetourCard, newHostCard, weatherCard] });
    await userEvent.click(button('Next ›'));
    expect(request()).toHaveTextContent(reach(weatherCard));
    again({ cards: [gitDetourCard, newHostCard] });
    expect(request()).toHaveTextContent('2 of 2');
    expect(request()).toHaveTextContent(reach(newHostCard));
  });

  test("once the card on show is decided, and none left is the attendee's, they wait as the line; brought out, the newest is on show, and stays", async () => {
    // Drafted in this order: New host's card, git's detour, Weather's detour.
    const { again } = show({ cards: [gitDetourCard, weatherCard, newHostCard] });
    expect(request()).toHaveTextContent('3 of 3');
    again({ cards: [gitDetourCard, weatherCard] });
    expect(await theLine()).toHaveTextContent('2 more requests waiting at the door');
    await review();
    expect(request()).toHaveTextContent('2 of 2');
    expect(request()).toHaveTextContent(reach(weatherCard));
    // That card is the one on show now: a newer detour does not take its place.
    again({ cards: [apiDetour, gitDetourCard, weatherCard] });
    expect(request()).toHaveTextContent('3 of 3');
    expect(request()).toHaveTextContent(reach(weatherCard));
  });

  test.each<[PendingCard['origin'], string | null]>([
    ['asked', null],
    ['earlier', EARLIER],
    ['detour', DETOUR],
  ])('a card of origin %s says whose request it is, under the question it asks', async (origin, line) => {
    show({ cards: [{ ...newHostCard, origin }] });
    if (origin !== 'asked') await review();
    const card = request();
    for (const other of [EARLIER, DETOUR].filter((said) => said !== line)) {
      expect(card).not.toHaveTextContent(other);
    }
    expect(heading(reach(newHostCard))).toBeInTheDocument();
    if (line !== null) {
      expect(within(card).getByText(QUESTION).nextElementSibling).toBe(
        within(card).getByText(line),
      );
    }
    // A card of any origin is approved and rejected the same way.
    expect(button('Approve')).toBeEnabled();
    expect(button('Reject')).toBeEnabled();
  });

  test('says whose request a card is at the base size', () => {
    expect(rule('.approval-card-origin')).toMatch(/\bfont-size: var\(--text-md\);/);
  });

  test.each<[PendingCard['origin'], string, string[]]>([
    [
      'asked',
      'Tell the agent why',
      ['Not part of this task', 'I do not trust this destination', 'Not needed for this task'],
    ],
    [
      'earlier',
      'Tell OpenShell why',
      ['Not needed for this task', 'Not part of this task', 'I do not trust this destination'],
    ],
    [
      'detour',
      'Tell OpenShell why',
      ['Not needed for this task', 'Not part of this task', 'I do not trust this destination'],
    ],
  ])('a card of origin %s asks for the reason as it is used: %s', async (origin, title, presets) => {
    // The agent is told the reason on the attendee's latest request alone; on any other card the
    // gateway records it, and the agent is told nothing, and the reason for a detour leads.
    show({ cards: [{ ...newHostCard, origin }] });
    if (origin !== 'asked') await review();
    await userEvent.click(button('Reject'));
    const reasons = screen.getByRole('group', { name: title });
    const offered = within(reasons).getAllByRole('button').map((button) => button.textContent);
    expect(offered).toEqual(['Back', ...presets, 'Reject']);
  });

  test("a detour's line stays while the attendee says why, and the detour is rejected as not needed", async () => {
    const { onReject } = show({ cards: [gitDetourCard] });
    await review();
    await userEvent.click(button('Reject'));
    expect(request()).toHaveTextContent(DETOUR);
    await userEvent.click(button('Not needed for this task'));
    expect(onReject).toHaveBeenCalledExactlyOnceWith(
      gitDetourCard.rules[0].chunk_id,
      'Not needed for this task',
    );
  });

  test("another host's card starts afresh", async () => {
    const { again } = show({ cards: [dropBoxCard] });
    await userEvent.click(button('Reject'));
    again({ cards: [weatherCard] });
    await review();
    expect(button('Approve')).toBeEnabled();
    expect(screen.queryByRole('button', { name: NOT_THIS_TASK })).toBeNull();
  });

  test('in a place too short for it, the card keeps its decision in view: what it asks for scrolls', () => {
    // The card is a column that may be shorter than what it holds, and only its body gives way.
    expect(rule('.approval-card')).toMatch(/\bmin-height: 0;/);
    expect(rule('.approval-card-body')).toMatch(/\bmin-height: 0;/);
    expect(rule('.approval-card-body')).toMatch(/\boverflow-y: auto;/);
    expect(rule('.approval-card-actions')).toMatch(/\bflex-shrink: 0;/);
    expect(rule('.reject-reasons')).toMatch(/\bflex-shrink: 0;/);
    // What scrolls is what the draft asks for; the decision stays outside it, in view.
    show();
    const body = request().querySelector('.approval-card-body');
    expect(body).toHaveTextContent(QUESTION);
    expect(body).not.toContainElement(button('Approve'));
    expect(body).not.toContainElement(button('Reject'));
  });

  test('a card with no draft on it shows nothing', () => {
    const { container } = show({ cards: [{ ...newHostCard, rules: [] }] });
    expect(container).toBeEmptyDOMElement();
  });
});
