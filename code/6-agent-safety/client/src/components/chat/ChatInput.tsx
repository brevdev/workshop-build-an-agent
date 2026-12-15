import { type RefObject, useLayoutEffect, useRef, useState } from 'react';
import { sendsOnEnter } from '../../a11y/enter';
import { focusLost } from '../../a11y/layers';

type ChatInputProps = {
  // Whether typed words can go to the agent now.
  typing: boolean;
  // Why they cannot, in a few words, as Send says it while it waits; null when they can.
  waits: string | null;
  // What the box says while it is empty: to ask, or why it takes no words now. A reason too
  // `long` for a narrow box at the base type is set smaller there, so that it shows whole.
  placeholder: string;
  long: boolean;
  // Whether a run of the agent's is in flight: Send is then a Stop.
  busy: boolean;
  // Sends typed text, and answers whether the web app took it: the text stays in the box if not.
  onSend: (text: string) => Promise<boolean>;
  // Stops the agent's run in flight, and answers whether the web app took the stop.
  onStop: () => Promise<boolean>;
  // What stands over the input, the chips: where Stop's focus goes when the box takes no words.
  asks: RefObject<HTMLElement | null>;
};

// How long Stop takes no click once it has taken Send's place, in ms, as main's chat has it (its
// STOP_ARMS_MS): the second click of a double click on Send lands once the message has gone out,
// and would stop the run that the first began. The asks that More asks opens wait as long
// (AskChips).
export const STOP_ARMS_MS = 400;

// The chips over the input that take a press now, an ask's or a risky one's: where Stop's focus
// goes once it is a Send that takes none. The first of them in the page is the next ask, after
// More asks in its row.
const TAKES_A_PRESS =
  '.live-chat-chip:not([aria-disabled="true"]), .live-chat-risky-chip:not([aria-disabled="true"])';

// The chat's input, at its foot, as the other branch's page draws it: one line to type in, and
// Send, lit whenever words can be typed. Enter sends too. While the agent works, Send is main's
// red Stop in the same place, whether or not typing is allowed: the agent with no shell takes no
// typed words while the presenter has them locked, and can still be stopped. The box takes no words
// while the agent answers them; if it had the focus as the visitor sent, it has it again as it
// opens. A message is as long as the visitor likes, as in main's chat.
//
// Where no words can be typed, Send says that it waits, and why (aria-disabled, with the reason
// for its description and on hover): it takes no press, and is not disabled, so that it keeps
// the focus and is still said to whoever cannot see it.
export function ChatInput({
  typing,
  waits,
  placeholder,
  long,
  busy,
  onSend,
  onStop,
  asks,
}: ChatInputProps) {
  const [draft, setDraft] = useState('');
  // Whether a stop is on its way, which Stop waits for.
  const [stopping, setStopping] = useState(false);
  // Send, or Stop in its place; and the box, with whether it had the focus as the visitor sent
  // from it.
  const button = useRef<HTMLButtonElement>(null);
  const box = useRef<HTMLInputElement>(null);
  const sentFromBox = useRef(false);
  // When Stop took Send's place, by the clock.
  const stopSince = useRef(-Infinity);

  // As Stop takes Send's place, its moment starts; as it turns back into a Send that takes no
  // click, where typing is not allowed, the focus it held goes on to the first chip that takes
  // one: there is nothing to do where it was.
  useLayoutEffect(() => {
    if (busy) {
      stopSince.current = Date.now();
      return;
    }
    const held = button.current;
    if (held === null || held !== document.activeElement) return;
    if (held.getAttribute('aria-disabled') !== 'true') return;
    asks.current?.querySelector<HTMLElement>(TAKES_A_PRESS)?.focus();
  }, [busy, asks]);

  // As the box opens again after words sent from it, it takes the focus back: a browser takes
  // the focus off a box that takes no words, to the page. Not when the visitor has taken it
  // elsewhere since, as to Stop.
  useLayoutEffect(() => {
    if (!typing || !sentFromBox.current) return;
    sentFromBox.current = false;
    const field = box.current;
    if (field !== null && (focusLost() || document.activeElement === field)) field.focus();
  }, [typing]);

  const send = async () => {
    const text = draft.trim();
    if (!typing || text === '') return;
    sentFromBox.current = document.activeElement === box.current;
    const sent = draft;
    // What was typed while the message went out stays.
    if (await onSend(text)) setDraft((now) => (now === sent ? '' : now));
  };

  // Once the web app has stopped the run, its transcript says so, and Stop is Send again; a stop
  // it refused leaves Stop to take a click again. Stop takes none for its first STOP_ARMS_MS, nor
  // while a stop is on its way.
  const stop = async () => {
    if (stopping || Date.now() - stopSince.current < STOP_ARMS_MS) return;
    setStopping(true);
    try {
      await onStop();
    } finally {
      setStopping(false);
    }
  };

  // No form: JupyterLab's launcher opens the page in a frame that submits none, where a form's
  // Enter and its submit button would send nothing. Enter in the box and Send each send by a
  // handler of their own.
  return (
    <div className="live-chat-form">
      <input
        ref={box}
        type="text"
        className="live-chat-box"
        value={draft}
        autoComplete="off"
        spellCheck={false}
        placeholder={placeholder}
        data-long={long || undefined}
        aria-label="Your message"
        disabled={!typing}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (!sendsOnEnter(e)) return;
          e.preventDefault();
          void send();
        }}
      />
      {/* One button, Send or Stop, in one place: React keeps the element as it turns from one to
          the other, and with it the focus on it. While its stop is on its way, Stop says that it
          waits and takes no click, but is not disabled, which would drop the focus. */}
      {busy ? (
        <button
          ref={button}
          type="button"
          className="live-chat-send live-chat-stop"
          aria-disabled={stopping || undefined}
          onClick={() => void stop()}
        >
          Stop
        </button>
      ) : (
        <button
          ref={button}
          type="button"
          className="live-chat-send"
          aria-disabled={!typing || undefined}
          title={typing ? undefined : (waits ?? undefined)}
          onClick={() => void send()}
        >
          Send
        </button>
      )}
    </div>
  );
}
