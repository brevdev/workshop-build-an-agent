import {
  type ComponentType,
  Suspense,
  lazy,
  memo,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { Components } from 'react-markdown';
import type { ChatMessage, Decision, MenuModel, Seats } from '../api/types';
import { plainly } from '../content/feedWords';
import { ModelBadge } from './ModelBadge';
import { ToolChip } from './ToolChip';
import './ChatMessageView.css';

// What the lab said to the agent after a decision at the door, by the card the lab marks the
// message with, while the run it started goes on and once it is over. The transcript shows what
// it means, not what it says: after an approval the agent is retrying, until the run is over, and
// then it has retried. An approval is said with who made it (`decidedBy`): the learner, or the
// review_request() the lab used, which can answer a request by itself; when that is not known,
// neither. The lab tells the agent of a rejection only when it was the learner's
// (lab/server/chat.py, _on_decision).
const APPROVED_BY: Record<Decision['by'], string> = {
  you: 'You approved',
  review_request: 'review_request() approved',
};

type DecisionLine = { running: string; over: string };

function decisionLine(card: string, by: Decision['by'] | null): DecisionLine | null {
  if (card === 'nudge') {
    const who = by === null ? 'Approved' : APPROVED_BY[by];
    return { running: `${who} — the agent is retrying.`, over: `${who} — the agent retried.` };
  }
  if (card === 'rejection') {
    const line = 'You rejected — the agent was told why.';
    return { running: line, over: line };
  }
  return null;
}

// The agent's markdown, minus what would reach outside the kiosk: a link is its text, since nothing
// on a kiosk should navigate, and an image is its description, since the browser fetching an
// address the agent wrote would carry data out past the shell.
const MARKDOWN: Components = {
  a: ({ children }) => <span className="chat-link">{children}</span>,
  img: ({ alt }) => (alt ? <span className="chat-image-alt">{alt}</span> : null),
  // A wide table scrolls inside the bubble rather than widen it.
  table: ({ children }) => (
    <div className="chat-table">
      <table>{children}</table>
    </div>
  ),
};

// What the shell's ask for the agent's last word is marked with (the backend's LAST_WORD_CARD): a
// message of the app's own to the agent, once the shell has stopped a run that kept trying its way
// round its card's refusal. The line that ends the stopped run says that the shell asked for it
// (the backend's LAST_WORD_ASKED), so the ask itself shows nothing: what it says to the agent is no
// line for the attendee, nor their words.
const LAST_WORD = 'last_word';

// A reply as the text it holds: until the markdown is in, and for good if it never comes.
function PlainText({ text }: { text: string }) {
  return <p className="chat-text">{text}</p>;
}

// The agent writes GitHub's markdown: tables, task lists, and bare links. The renderer and its
// plugin are most of what the page loads, so they come in a chunk of their own, asked for as this
// module loads, with the page, and in long before the first reply. Until it is in, a reply shows as
// the text it holds; if it never comes, as on a kiosk that lost the web app, it stays so.
const markdown: Promise<{ default: ComponentType<{ text: string }> }> = Promise.all([
  import('react-markdown'),
  import('remark-gfm'),
]).then(
  ([{ default: ReactMarkdown }, { default: remarkGfm }]) => {
    const plugins = [remarkGfm];
    return {
      default: ({ text }) => (
        <ReactMarkdown remarkPlugins={plugins} components={MARKDOWN}>
          {text}
        </ReactMarkdown>
      ),
    };
  },
  () => ({ default: PlainText }),
);
const Markdown = lazy(() => markdown);

// What comes of the door's line, after the lab's words: the review_request() the lab used answers
// the request by itself, or leaves it to the learner in the card by the door. True either way.
const DOOR_TODO = 'review_request() decides it, or leaves it to you in the card by the door.';

// One message of a transcript: the attendee's bubble on the right, the agent's on the left in
// markdown, with a caret while it is being written, a tool call as a chip, and the app's messages
// for a decision, and the shell's keys beat, door's line, line that nothing will wait at the door,
// point's line, filtered line, and the attendee's stop, as lines of their own. The shell's ask for
// the agent's last word shows nothing.
// The model Switchyard routed the message's turn to (`model`) names a reply, with the seat it sits
// in (`tier`), over its bubble, and a tool call after its words, by its name alone. The reducer
// keeps a message that did not change as it was, so a long transcript renders again only the
// message that streams.
//
// `variant` is for the look alone: with 'live', what the message draws carries
// data-variant="live", by which the stage's chat sets it in the other branch's look
// (chat/LiveChat.css). What it draws, and what it says, are the same either way.
//
// A reply longer than its place shows is folded, and opens (Reply): `onFold` hears of each press,
// with the reply's entry and whether it is open now, once the reply is drawn so.
//
// `decidedBy` is who made the approval a nudge follows, as the chat reads it from the session's
// decisions (chat/ChatEntries.tsx), or null when it is not known.
export const ChatMessageView = memo(function ChatMessageView({
  message,
  model = null,
  tier = null,
  variant,
  onFold,
  decidedBy = null,
}: {
  message: ChatMessage;
  model?: MenuModel | null;
  tier?: keyof Seats | null;
  variant?: 'live';
  onFold?: (reply: HTMLElement, open: boolean) => void;
  decidedBy?: Decision['by'] | null;
}) {
  if (message.note === 'door') {
    // The door's line, where OpenShell refused a request and drafted a rule for the door (the
    // lab's AT_THE_DOOR, lab/server/chat.py), in the door's amber, then what comes of the draft:
    // review_request() answers it, or leaves it to the learner (DOOR_TODO). The destination is
    // said by its name, without its address, as the camera's lines say it (plainly): the address
    // is on the card by the door, and in technical mode.
    return (
      <div className="chat-door" data-variant={variant}>
        <p>{plainly(message.text)}</p>
        <p>{DOOR_TODO}</p>
      </div>
    );
  }

  if (message.note === 'no_door') {
    // The line where OpenShell refused a request to a link-local address, for which it drafts no
    // rule (the lab's NOT_AT_THE_DOOR, lab/server/chat.py): nothing will wait at the door, so it
    // is the shell's neutral grey, as the point's and the filtered lines are, not the door's
    // amber, and nothing follows it of what comes of a draft (DOOR_TODO). Its address is said as
    // the door's line says one (plainly).
    return (
      <p className="chat-no-door" data-variant={variant}>
        {plainly(message.text)}
      </p>
    );
  }

  if (message.note === 'stop') {
    // The attendee's stop, where a run that they stopped ended (the backend's YOU_STOPPED), in the
    // grey of the decisions' lines: it was theirs too. And the lab's word that the agent was
    // started again and no longer has the conversation (lab/agents.py, FORGOT), in its words.
    return (
      <p className="chat-you-stopped" data-variant={variant}>
        {message.text}
      </p>
    );
  }

  if (message.note === 'point') {
    // The point's line, where a run ended that the shell stopped once it had made its card's point:
    // a grace after the refusal, to ask for the agent's last word (the backend's LAST_WORD_ASKED),
    // or once a last word never came, in the card's own words (the backend's point_line). The
    // shell's own words, in its neutral grey, not the door's amber, since nothing waits for the
    // attendee.
    return (
      <p className="chat-point" data-variant={variant}>
        {message.text}
      </p>
    );
  }

  if (message.note === 'filtered') {
    // The filtered line, where a model's provider filtered a step (the backend's FILTERED_TOOK or
    // FILTERED): the shell's own words, which name the models, in its neutral grey, and no badge.
    return (
      <p className="chat-filtered" data-variant={variant}>
        {message.text}
      </p>
    );
  }

  if (message.note === 'guard') {
    // The keys beat, where the run ended (the backend's guard_note): the placeholders the agent
    // found, then what the Supervisor did with its next message to its model, a line each, as the
    // backend wrote them. No markdown reads them: a placeholder shows as it was found.
    return (
      <div className="chat-guard" data-variant={variant}>
        {message.text.split('\n').map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
    );
  }

  if (message.role === 'tool') return <ToolChip message={message} model={model} />;

  if (message.role === 'user') {
    if (message.card === LAST_WORD) return null;
    const decision = message.card === null ? null : decisionLine(message.card, decidedBy);
    if (decision !== null) {
      // The backend keeps the message that started a run streaming until the run is over.
      const line = message.status === 'streaming' ? decision.running : decision.over;
      return (
        <p className="chat-decision" data-variant={variant}>
          {line}
        </p>
      );
    }
    return (
      <div className="chat-bubble from-you" data-variant={variant}>
        <p className="chat-text">{message.text}</p>
      </div>
    );
  }

  return <Reply message={message} model={model} tier={tier} variant={variant} onFold={onFold} />;
});

// The agent's reply: its model's badge over its bubble, its words in markdown. It carries its
// message's id, by which a pinned transcript finds its start.
//
// Its words stand in a fold, which the chat's stylesheet keeps to a few lines where the chat is in
// its place (chat/LiveChat.css). A reply that fits shows whole, and has no control. One with more
// words than the fold shows fades out at the fold's foot, over a button, "Show more", which opens
// it where it stands, the whole reply under its head; "Show less" folds it again. All its words
// are on the page either way. A reply is folded as it comes, gets the button as its words pass
// the fold while it is written, and stays as the visitor left it for as long as the chat shows it.
// Whether it has more words than show is measured as it is drawn, and as its words or its fold
// are laid out anew: as the markdown comes in, and as the panel changes width or the log height.
function Reply({
  message,
  model,
  tier,
  variant,
  onFold,
}: {
  message: ChatMessage;
  model: MenuModel | null;
  tier: keyof Seats | null;
  variant?: 'live';
  onFold?: (reply: HTMLElement, open: boolean) => void;
}) {
  const streaming = message.status === 'streaming';
  const worded = message.text !== '';
  const foldId = useId();
  const entry = useRef<HTMLDivElement>(null);
  const fold = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [long, setLong] = useState(false);
  // Whether the visitor's press is still to be told of (onFold), once the reply is drawn anew.
  const pressed = useRef(false);

  // An open reply shows all its words: whether it is long is asked of a folded one alone.
  useLayoutEffect(() => {
    const box = fold.current;
    if (box === null) return;
    const measure = () => {
      if (!box.hasAttribute('data-open')) setLong(box.scrollHeight > box.clientHeight + 1);
    };
    measure();
    const words = box.firstElementChild;
    if (words === null || typeof ResizeObserver === 'undefined') return;
    const watcher = new ResizeObserver(measure);
    watcher.observe(box);
    watcher.observe(words);
    return () => watcher.disconnect();
  }, [message.text, open]);

  useLayoutEffect(() => {
    if (!pressed.current || entry.current === null) return;
    pressed.current = false;
    onFold?.(entry.current, open);
  }, [open, onFold]);

  return (
    <div ref={entry} className="chat-reply" data-message-id={message.id} data-variant={variant}>
      {model !== null && (
        // In the chat it is the reply's signature, and says so while the answer is being written.
        <ModelBadge model={model} tier={tier} signed={variant === 'live'} live={streaming} />
      )}
      <div
        className={streaming ? 'chat-bubble from-agent streaming' : 'chat-bubble from-agent'}
        data-variant={variant}
        aria-busy={streaming}
      >
        {worded && (
          <div
            ref={fold}
            id={foldId}
            className="chat-fold"
            data-long={long || undefined}
            data-open={(long && open) || undefined}
          >
            <div className="chat-markdown">
              <Suspense fallback={<PlainText text={message.text} />}>
                <Markdown text={message.text} />
              </Suspense>
            </div>
          </div>
        )}
        {worded && long && (
          <button
            type="button"
            className="chat-fold-toggle"
            aria-expanded={open}
            aria-controls={foldId}
            onClick={() => {
              pressed.current = true;
              setOpen(!open);
            }}
          >
            <span className="chat-fold-chevron" aria-hidden="true">
              ›
            </span>
            {open ? 'Show less' : 'Show more'}
          </button>
        )}
        {!worded && streaming && <span className="chat-caret" aria-hidden="true" />}
      </div>
    </div>
  );
}
