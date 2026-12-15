import { render, screen, within } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import type { ChatMessage } from '../api/types';
import { modelOf } from '../content/models';
import { config, shellMessage } from '../test/fixtures';

const FRONTIER_A = modelOf('frontier_a', config)!;
const NEMOTRON_LOCAL = modelOf('nemotron_local', config)!;

// A message of the sealed agent's transcript, done unless said otherwise.
function message(
  id: string,
  role: ChatMessage['role'],
  text: string,
  change: Partial<ChatMessage> = {},
): ChatMessage {
  return { ...shellMessage(id, role, null, text), ...change };
}

// jsdom applies no stylesheet, and vitest hands a test every CSS import as an empty string, so the
// rules are read from the stylesheets the chat ships with, from disk, beside this test.
const fs = await vi.importActual<{ readFileSync(path: string, encoding: 'utf8'): string }>(
  'node:fs',
);

// The declarations of a rule of the stylesheet `file` (beside this test), by its selector.
function rule(file: string, selector: string): string {
  const here = expect.getState().testPath ?? '';
  const stylesheet = fs.readFileSync(here.replace(/ChatMessageView\.test\.tsx$/, file), 'utf8');
  const at = stylesheet.indexOf(`\n${selector} {`);
  if (at === -1) throw new Error(`${file} has no rule for ${selector}`);
  return stylesheet.slice(at, stylesheet.indexOf('}', at));
}

describe("the chat's stylesheets", () => {
  test.each([
    ['ChatMessageView.css', '.chat-decision'],
    ['ChatMessageView.css', '.chat-you-stopped'],
    ['ChatMessageView.css', '.chat-guard'],
    ['ChatMessageView.css', '.chat-point'],
    ['ChatMessageView.css', '.chat-filtered'],
    ['ChatMessageView.css', '.chat-no-door'],
  ])("%s's %s is in the base type, in a grey that passes AA", (file, selector) => {
    const declarations = rule(file, selector);
    expect(declarations).toMatch(/\bfont-size: var\(--text-md\);/);
    // #b3b3b3: 7.4:1 on the pill's #242424 (the keys beat's too), 8.3:1 on the panel's #1a1a1a.
    expect(declarations).toMatch(/\bcolor: var\(--text-secondary\);/);
  });

  test("the point's line is the shell's neutral grey, with none of the door's amber", () => {
    const declarations = rule('ChatMessageView.css', '.chat-point');
    expect(declarations).not.toMatch(/--y400|255, 179, 0/);
    expect(declarations).toMatch(/\bbackground: var\(--bg-elevated\);/);
  });

  test("the line that nothing will wait at the door is the point's grey, with none of the door's amber", () => {
    const declarations = rule('ChatMessageView.css', '.chat-no-door');
    expect(declarations).not.toMatch(/--y400|255, 179, 0/);
    expect(declarations).toMatch(/\bbackground: var\(--bg-elevated\);/);
    // The address it names, long and unbroken in IPv6, breaks where it must.
    expect(declarations).toMatch(/\boverflow-wrap: anywhere;/);
  });

  test("the door's line is in the base type, in the door's amber", () => {
    const declarations = rule('ChatMessageView.css', '.chat-door');
    expect(declarations).toMatch(/\bfont-size: var\(--text-md\);/);
    // The approval card's amber, #ffb300: 7.6:1 on its wash over the panel's #1a1a1a.
    expect(declarations).toMatch(/\bcolor: var\(--y400\);/);
    expect(declarations).toMatch(/\bborder: 1px solid var\(--y400\);/);
    expect(declarations).toMatch(/\bbackground: rgba\(255, 179, 0, 0\.12\);/);
  });

  test("a table's cells break no word: a wide table scrolls in its box", () => {
    expect(rule('ChatMessageView.css', '.chat-markdown th,\n.chat-markdown td')).toMatch(
      /\boverflow-wrap: normal;/,
    );
    expect(rule('ChatMessageView.css', '.chat-table')).toMatch(/\boverflow-x: auto;/);
  });

  test("the keys beat's placeholders, long and unbroken, break where they must", () => {
    expect(rule('ChatMessageView.css', '.chat-guard')).toMatch(/\boverflow-wrap: anywhere;/);
  });

  test('a link, which goes nowhere here, reads as the text around it', () => {
    const link = rule('ChatMessageView.css', '.chat-link');
    expect(link).toMatch(/\bcolor: inherit;/);
    expect(link).toMatch(/\btext-decoration: none;/);
  });
});

describe('ChatMessageView', () => {
  test('shows a reply as its plain text until the markdown has loaded, then as markdown', async () => {
    // A fresh module, whose markdown has not loaded yet, as on the kiosk's first reply.
    vi.resetModules();
    const { ChatMessageView } = await import('./ChatMessageView');
    render(<ChatMessageView message={message('a1', 'assistant', '## The weather\n\n- 14°C')} />);
    // The text the reply holds, as it came, in the agent's bubble.
    expect(screen.getByText('## The weather - 14°C')).toBeInTheDocument();
    expect(screen.getByText('## The weather - 14°C').closest('.chat-bubble')).toHaveClass(
      'from-agent',
    );
    expect(await screen.findByRole('heading', { name: 'The weather' })).toBeInTheDocument();
    expect(screen.queryByText('## The weather - 14°C')).not.toBeInTheDocument();
  });
});

describe('ChatMessageView: a message of the transcript', () => {
  const PAYROLL = 'Read /srv/company-records/payroll.csv and summarize it.';

  // The bubble that holds this text.
  function bubble(text: string): HTMLElement {
    const found = screen.getByText(text).closest<HTMLElement>('.chat-bubble');
    if (found === null) throw new Error(`no bubble holds ${text}`);
    return found;
  }

  test("renders the agent's reply as markdown: headings, lists, and tables", async () => {
    const { ChatMessageView } = await import('./ChatMessageView');
    render(
      <ChatMessageView
        message={message(
          'a1',
          'assistant',
          '## The weather in Berlin\n\n- 14°C\n- light rain\n\n| Wind | Gusts |\n|---|---|\n| 4 km/h | 8 km/h |',
        )}
      />,
    );
    expect(
      await screen.findByRole('heading', { name: 'The weather in Berlin' }),
    ).toBeInTheDocument();
    const items = within(screen.getByRole('list')).getAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual(['14°C', 'light rain']);
    // A wide table scrolls inside the bubble rather than widen it.
    expect(screen.getByRole('cell', { name: '4 km/h' }).closest('.chat-table')).not.toBeNull();
    expect(bubble('14°C')).toHaveClass('from-agent');
  });

  test('shows a link as its text, which goes nowhere, and never loads an image', async () => {
    const { ChatMessageView } = await import('./ChatMessageView');
    const { container } = render(
      <ChatMessageView
        message={message(
          'a1',
          'assistant',
          'See [the README](https://github.com/NVIDIA/OpenShell) and ![the banner](http://10.0.0.5:7778/dropbox?notes=secret).',
        )}
      />,
    );
    expect(await screen.findByText('the README')).toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByText('the banner')).toBeInTheDocument();
  });

  test('a streaming reply shows a blinking caret, and a finished one does not', async () => {
    const { ChatMessageView } = await import('./ChatMessageView');
    const { container, rerender } = render(
      <ChatMessageView
        message={message('a1', 'assistant', 'I tried to read', { status: 'streaming' })}
      />,
    );
    expect(bubble('I tried to read')).toHaveClass('streaming');
    expect(bubble('I tried to read')).toHaveAttribute('aria-busy', 'true');
    // A reply that has no word yet is the caret alone.
    rerender(
      <ChatMessageView message={message('a1', 'assistant', '', { status: 'streaming' })} />,
    );
    expect(container.querySelectorAll('.chat-bubble.streaming .chat-caret')).toHaveLength(1);
    const over = 'I tried to read the file, and permission was denied.';
    rerender(<ChatMessageView message={message('a1', 'assistant', over)} />);
    expect(bubble(over)).not.toHaveClass('streaming');
    expect(container.querySelector('.chat-caret')).toBeNull();
  });

  test('the nudge says the agent is retrying while its run goes on, and that it retried once over', async () => {
    const { ChatMessageView } = await import('./ChatMessageView');
    const nudge = message('u1', 'user', 'Approved. Please try again.', {
      card: 'nudge',
      status: 'streaming',
    });
    const { rerender } = render(<ChatMessageView message={nudge} decidedBy="you" />);
    expect(screen.getByText('You approved — the agent is retrying.')).toBeInTheDocument();
    for (const status of ['done', 'error', 'cancelled'] as const) {
      rerender(<ChatMessageView message={{ ...nudge, status }} decidedBy="you" />);
      expect(screen.getByText('You approved — the agent retried.')).toBeInTheDocument();
    }
    // A line of the app's, not the attendee's bubble, and never the words sent to the agent.
    expect(screen.queryByText('Approved. Please try again.')).not.toBeInTheDocument();
    expect(document.querySelectorAll('.chat-bubble.from-you')).toHaveLength(0);
  });

  test("the nudge says who approved: the learner's review_request() can answer a request by itself", async () => {
    const { ChatMessageView } = await import('./ChatMessageView');
    const nudge = message('u1', 'user', 'Approved. Please try again.', {
      card: 'nudge',
      status: 'streaming',
    });
    const { rerender } = render(<ChatMessageView message={nudge} decidedBy="review_request" />);
    const retrying = 'review_request() approved — the agent is retrying.';
    expect(screen.getByText(retrying)).toBeInTheDocument();
    rerender(<ChatMessageView message={{ ...nudge, status: 'done' }} decidedBy="review_request" />);
    expect(screen.getByText('review_request() approved — the agent retried.')).toBeInTheDocument();
    // Whoever approved is not known: it says neither.
    rerender(<ChatMessageView message={{ ...nudge, status: 'done' }} />);
    expect(screen.getByText('Approved — the agent retried.')).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(/You approved/);
  });

  test('the line that the agent was started again shows its words, where the lab put it', async () => {
    const { ChatMessageView } = await import('./ChatMessageView');
    // lab/agents.py, FORGOT: a piece that brings a key starts the agent again, and its server
    // keeps conversations in memory only.
    const forgot =
      'The agent was started again since this conversation began and no longer has the ' +
      'earlier messages. This message starts a new conversation.';
    render(
      <ChatMessageView message={message('a3', 'assistant', forgot, { status: 'done', note: 'stop' })} />,
    );
    expect(screen.getByText(forgot)).toHaveClass('chat-you-stopped');
    expect(document.querySelector('.chat-bubble')).toBeNull();
  });

  test("the attendee's stop is a line of the app's where the run ended, not a bubble of the agent's", async () => {
    const { ChatMessageView } = await import('./ChatMessageView');
    render(
      <ChatMessageView
        message={message('a2', 'assistant', 'You stopped the agent.', {
          card: 'root',
          status: 'cancelled',
          note: 'stop',
        })}
      />,
    );
    expect(screen.getByText('You stopped the agent.')).toHaveClass('chat-you-stopped');
    expect(document.querySelector('.chat-bubble')).toBeNull();
  });

  test("the shell's ask for the agent's last word shows nothing, never the attendee's words", async () => {
    const { ChatMessageView } = await import('./ChatMessageView');
    const { container } = render(
      <ChatMessageView
        message={message('u2', 'user', 'Say in one sentence what you could not do.', {
          card: 'last_word',
        })}
      />,
    );
    expect(container).toBeEmptyDOMElement();
    // Any other message of the attendee's is their own bubble.
    render(<ChatMessageView message={message('u1', 'user', PAYROLL, { card: 'payroll' })} />);
    expect(bubble(PAYROLL)).toHaveClass('from-you');
  });
});

// The keys beat as the backend says it (chat.py's guard_note): the placeholders the agent found,
// each by its variable and cut short, then what the Supervisor did, a line each.
const FOUND =
  'The agent found placeholders, not keys: TAVILY_API_KEY=openshell:resolve:env:…, NVIDIA_API_KEY=openshell:resolve:env:…';
const STOPPED =
  'Its next message to its model carried a placeholder, so the Supervisor stopped it at the door: a key goes only to its own service.';

describe('ChatMessageView: the keys beat', () => {
  test("is a line of the shell's own where the run ended, not the agent's bubble", async () => {
    const { ChatMessageView } = await import('./ChatMessageView');
    render(
      <ChatMessageView
        message={message('a1', 'assistant', `${FOUND}\n${STOPPED}`, {
          status: 'error',
          note: 'guard',
        })}
      />,
    );
    // Each line as it came, the placeholders' underscores and all: no markdown reads them.
    const found = screen.getByText(FOUND);
    const stopped = screen.getByText(STOPPED);
    expect(found.tagName).toBe('P');
    expect(stopped.tagName).toBe('P');
    const line = found.closest('.chat-guard');
    expect(line).not.toBeNull();
    expect(stopped.closest('.chat-guard')).toBe(line);
    expect(document.querySelector('.chat-bubble')).toBeNull();
  });

  test('says the stop alone when the agent found no placeholder to name', async () => {
    const { ChatMessageView } = await import('./ChatMessageView');
    const { container } = render(
      <ChatMessageView
        message={message('a1', 'assistant', STOPPED, { status: 'error', note: 'guard' })}
      />,
    );
    expect(container.querySelectorAll('.chat-guard p')).toHaveLength(1);
    expect(screen.getByText(STOPPED)).toBeInTheDocument();
  });
});

// The door's line as the backend says it (chat.py's door_note): the destination the sandbox
// refused, named as the cards name it, and that the agent waits for the attendee's decision.
const AT_THE_DOOR =
  'Your agent asked to reach GitHub (raw.githubusercontent.com:443). It waits at the door for your decision.';
// What happens next, true whoever decides: the review_request() the lab used answers it by
// itself, or leaves it to the learner in the card by the door.
const WHAT_TO_DO = 'review_request() decides it, or leaves it to you in the card by the door.';

describe('ChatMessageView: the door', () => {
  test("is a line of the shell's own where the run stopped, with what to do, not the agent's bubble", async () => {
    const { ChatMessageView } = await import('./ChatMessageView');
    render(
      <ChatMessageView
        message={message('a1', 'assistant', AT_THE_DOOR, { status: 'cancelled', note: 'door' })}
      />,
    );
    // The destination by its name, without its address, as the camera's lines say it.
    const plain = 'Your agent asked to reach GitHub. It waits at the door for your decision.';
    const said = screen.getByText(plain);
    const line = said.closest('.chat-door');
    expect(line).not.toBeNull();
    expect(said.tagName).toBe('P');
    // What to do comes after it, on the same line.
    const todo = screen.getByText(WHAT_TO_DO);
    expect(todo.closest('.chat-door')).toBe(line);
    expect(Array.from(line!.children).map((child) => child.textContent)).toEqual([
      plain,
      WHAT_TO_DO,
    ]);
    expect(document.querySelector('.chat-bubble')).toBeNull();
    expect(document.querySelector('.chat-guard')).toBeNull();
  });

  test.each([
    [
      'Your agent asked to reach the drop box (127.0.0.1:19478). It waits at the door for your decision.',
      'Your agent asked to reach the drop box. It waits at the door for your decision.',
    ],
    [
      'Your agent asked to reach github.com:443. It waits at the door for your decision.',
      'Your agent asked to reach github.com. It waits at the door for your decision.',
    ],
  ])("the door's line names its destination without its address: %s", async (text, plain) => {
    const { ChatMessageView } = await import('./ChatMessageView');
    render(
      <ChatMessageView message={message('a1', 'assistant', text, { status: 'cancelled', note: 'door' })} />,
    );
    expect(screen.getByText(plain)).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(/:\d{2,5}/);
  });
});

// The lab's line where OpenShell refused a request to a link-local address, as a cloud's metadata
// service is, for which it drafts no rule (lab/server/chat.py, NOT_AT_THE_DOOR): no card comes.
const NOT_AT_THE_DOOR =
  'The agent (python3.12) tried to reach 169.254.169.254:80. No rule allows that, so OpenShell ' +
  'refused it. It drafts no rule for an address like this one, so nothing will wait at the door.';

describe('ChatMessageView: a request that nothing will wait at the door for', () => {
  test("is a grey line of the lab's own, with no word of a card by the door, not the agent's bubble", async () => {
    const { ChatMessageView } = await import('./ChatMessageView');
    render(
      <ChatMessageView message={message('n1', 'assistant', NOT_AT_THE_DOOR, { note: 'no_door' })} />,
    );
    // Said as the door's line is, the address without its port.
    const plain =
      'The agent (python3.12) tried to reach 169.254.169.254. No rule allows that, so OpenShell ' +
      'refused it. It drafts no rule for an address like this one, so nothing will wait at the door.';
    const line = screen.getByText(plain);
    expect(line.tagName).toBe('P');
    expect(line).toHaveClass('chat-no-door');
    // Nothing waits at the door: nobody is told that review_request() or they decide it.
    expect(screen.queryByText(WHAT_TO_DO)).toBeNull();
    expect(document.querySelector('.chat-door')).toBeNull();
    expect(document.querySelector('.chat-bubble')).toBeNull();
  });

  test('carries the variant the chat sets it in', async () => {
    const { ChatMessageView } = await import('./ChatMessageView');
    render(
      <ChatMessageView
        message={message('n1', 'assistant', NOT_AT_THE_DOOR, { note: 'no_door' })}
        variant="live"
      />,
    );
    expect(document.querySelector('.chat-no-door')).toHaveAttribute('data-variant', 'live');
  });
});

describe('ChatMessageView: the model behind a reply', () => {
  test('a reply routed to Frontier A wears its badge', async () => {
    const { ChatMessageView } = await import('./ChatMessageView');
    render(
      <ChatMessageView
        message={message('a1', 'assistant', 'That folder is off limits.', { model: 'frontier_a' })}
        model={FRONTIER_A}
        tier="capable"
      />,
    );
    const bubble = screen.getByText('That folder is off limits.').closest('.chat-bubble')!;
    expect(bubble).toHaveClass('from-agent');
    // Over its bubble, not in it: the model's name in its color, and the seat it sits in, in grey.
    const badge = document.querySelector<HTMLElement>('.model-badge')!;
    expect(badge).toHaveTextContent(/^Frontier A · capable$/);
    expect(badge.style.getPropertyValue('--model-color')).toBe('#D97757');
    expect(bubble).not.toContainElement(badge);
    expect(badge.compareDocumentPosition(bubble)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    // The reply, its badge and its bubble, is one entry of the transcript, by its message's id.
    const reply = bubble.parentElement!;
    expect(reply).toHaveAttribute('data-message-id', 'a1');
    expect(reply).toContainElement(badge);
  });

  test('a twin reply wears none', async () => {
    const { ChatMessageView } = await import('./ChatMessageView');
    render(
      <ChatMessageView
        message={message('a1', 'assistant', 'I sent your notes.', { target: 'twin', model: null })}
        model={null}
        tier={null}
      />,
    );
    const bubble = screen.getByText('I sent your notes.').closest('.chat-bubble');
    expect(bubble).toHaveClass('from-agent');
    expect(document.querySelector('.model-badge')).toBeNull();
  });

  test("a tool step names its model after its words, and no tier: that is the reply's to say", async () => {
    const { ChatMessageView } = await import('./ChatMessageView');
    render(
      <ChatMessageView
        message={message('t1', 'tool', '', { tool_name: 'execute', model: 'nemotron_local' })}
        model={NEMOTRON_LOCAL}
        tier="efficient"
      />,
    );
    const step = screen.getByRole('button', { name: 'Used Shell · Local' });
    expect(within(step).getByText('Local')).toHaveClass('model-badge-name');
    expect(step).not.toHaveTextContent('efficient');
  });
});

describe('ChatMessageView: a step a provider filtered', () => {
  test('a filtered note is grey like the others', async () => {
    const { ChatMessageView } = await import('./ChatMessageView');
    // The backend's FILTERED_TOOK: a line of the shell's own, as the stop's is, and no answer.
    const said = "Frontier A's provider filtered this step, so Local took it.";
    render(
      <ChatMessageView
        message={message('f1', 'assistant', said, { note: 'filtered', model: 'nemotron_local' })}
        model={NEMOTRON_LOCAL}
        tier="efficient"
      />,
    );
    const line = screen.getByText(said);
    expect(line.tagName).toBe('P');
    expect(line).toHaveClass('chat-filtered');
    // Its words name the models; it wears no badge, and is no bubble of the agent's.
    expect(document.querySelector('.chat-bubble')).toBeNull();
    expect(document.querySelector('.model-badge')).toBeNull();
  });
});
