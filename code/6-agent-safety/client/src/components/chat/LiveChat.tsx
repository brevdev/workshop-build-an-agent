import {
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { topLayer } from '../../a11y/layers';
import type { CardId, ConfigResponse, SessionView, Target } from '../../api/types';
import { useBusy } from '../../hooks/useBusy';
import { useCalmMotion } from '../../hooks/useCalmMotion';
import { useLeaving } from '../../hooks/useLeaving';
import { latestAsk } from '../../state/outcomes';
import { AskChips } from './AskChips';
import { ChatEntries } from './ChatEntries';
import { CHAT_CAP, CHAT_CAP_WIDE, chatEntries } from './chatEntries';
import { ChatHeader } from './ChatHeader';
import { ChatInput } from './ChatInput';
import {
  conversationBegun,
  isAdding,
  isBuilt,
  isSettling,
  takesTyping,
  whyNoAsk,
} from './chatState';
import { ExpandIcon } from './icons';
import { NewConversation } from './NewConversation';
import { RiskyRow } from './RiskyRow';
import { useLanded } from './useLanded';
import { useShortStage } from './useShortStage';
import './LiveChat.css';

export type LiveChatProps = {
  view: SessionView;
  config: ConfigResponse;
  // The agent in front of the visitor: the one with no shell, or the one in the sandbox.
  target: Target;
  // Whether the chat takes no ask now, neither a chip's nor typed words: there is no agent to
  // ask yet, the room is at work, or an ask is on its way to the web app.
  locked: boolean;
  // Whether the chat is read large, over the room, and the way to say so: the stage holds it.
  wide: boolean;
  onWide: (wide: boolean) => void;
  // Sends typed text, and answers whether the web app took it: the text stays in the box if not.
  onSend: (text: string) => Promise<boolean>;
  // Stops the agent's run in flight, and answers whether the web app took the stop.
  onStop: () => Promise<boolean>;
  // Begins a new conversation with the agent in front of the visitor, and answers whether the
  // web app took it.
  onNew: () => Promise<boolean>;
  // Plays a card, a chip's or a risky ask's, on the agent in front of the visitor.
  onCard: (card: CardId) => void;
};

// What the input says while it is empty: to ask, as soon as the agent is built, with no shell
// too; that typing opens in the sandbox, where the presenter has locked it for the agent with no
// shell, which then takes the chips alone (the sandboxed agent takes typed words whatever the
// lock says, so the reason is true whenever it shows); or to wait, while the sandbox loads a
// piece or a decision.
const ASK = 'Ask your agent';
const TYPING_LATER = 'Typing opens in the sandbox';
const ONE_MOMENT = 'One moment';

// What a chip, a risky chip and Send say they wait for while the agent answers, an ask is on its
// way to it, or the words of a request on its way to the door are held: the log's dots say the
// same.
const ANSWERING = 'Your agent is answering';

// How long the chat's words take to go out before its panel moves, in ms. LiveChat.css holds the
// rest: the words stay out while the panel moves, and come back in at its new size.
const FADE_MS = 110;

// What New conversation says while nothing has been said since the last new one, or at all.
const NO_CONVERSATION = 'No conversation yet';

// The stage's chat, one for the whole pass, in the look of the other branch's live page: its
// head (ChatHeader), with the agent and where it is, and New conversation (NewConversation),
// which waits as the asks do and while nothing has been said yet to begin again; the log
// (ChatEntries), with the messages,
// the audit camera's lines, the tool calls and the verdicts; the asks, four chips under "Try
// asking" with every other ask behind "More asks" (AskChips), and the risky ones in a red row
// of their own (RiskyRow); and the input
// (ChatInput), whose Send is a Stop while the agent works.
//
// The log is what the learner came for, and has the panel's height: once anything is said,
// "Try asking" folds to the next ask and More asks, at every size and read large, and the
// risky asks stay as they are (AskChips). Before the first ask every chip shows.
//
// Expand reads it large, over the room: the stage lays the panel out wide (`wide`), and this
// asks it to (`onWide`). Large, the chat has room under its log, and offers more to ask: six
// chips in front, and asks it offers nowhere else (AskChips). Its words go out first, then the
// panel moves, and they come back in at the new size, so that no line reflows in sight; calm
// motion moves it at once. Close puts it back, and so do Escape, a piece going in, a request
// that starts waiting at the door, whose card the large chat would cover, and a session with no
// agent built yet, as a new one is.
//
// On a short stage (useShortStage) the chat in its place packs closer still, so that the log
// keeps room for a reply and its verdict: see AskChips, RiskyRow and LiveChat.css.
//
// What the log says, and what a risky chip says came of its play, land with the room: while a
// request is on its way to the door they are said of the session as the page had it before that
// request's line came (useLanded), and the camera's line, the reply after it and the verdict
// show as the request is stamped there. The asks wait with the words: while they are held the
// log says the agent is at work, and neither a chip nor the box takes an ask beside it. Send is
// a Stop only while a run is in flight: one that is over has nothing left to stop.
//
// A chip, a risky chip and Send that take no press say that they wait, and why (aria-disabled,
// with the reason for their description and on hover): the session's own reason where it takes
// no ask (whyNoAsk), else that the agent is answering. None of them is disabled: each will take
// a press again where it stands, keeps the focus it was pressed with, and is still said to
// whoever cannot see it. The box is: it says why in its own words, where they are typed.
export function LiveChat({
  view,
  config,
  target,
  locked,
  wide,
  onWide,
  onSend,
  onStop,
  onNew,
  onCard,
}: LiveChatProps) {
  const titleId = useId();
  const logId = useId();
  const calm = useCalmMotion();
  const leaving = useLeaving();
  const short = useShortStage();
  const asks = useRef<HTMLDivElement>(null);
  const shown = useLanded(view);
  const entries = chatEntries(shown, target, wide ? CHAT_CAP_WIDE : CHAT_CAP);
  // Large, the panel has the room a short stage lacks.
  const compact = short && !wide;
  // Whether the visitor has opened the other asks with More asks (AskChips), at any size and
  // read large alike: the log then gives the list more of its room. They stay open until an ask
  // is made, from whichever control: the visitor's latest ask of the agent in front of them is
  // no longer the one it was as they opened.
  const latest = latestAsk(view);
  const [more, setMore] = useState<{ since: string | null } | null>(null);
  const moreOpen = more !== null && more.since === latest;
  const busy = useBusy(view.transcripts[target] ?? []);
  const built = isBuilt(view);
  const adding = isAdding(view);
  // Expand and New conversation, from the moment there is an agent to the take-home, whose
  // screen comes in over the stage.
  const controls = built && view.phase !== 'act3.export';
  // No ask goes to the agent while it answers the last one, nor while the words of a request on
  // its way to the door are held.
  const waits = locked || busy || shown !== view;
  const why = waits ? (whyNoAsk(view) ?? ANSWERING) : null;
  const typing = !waits && takesTyping(view);
  // A new conversation waits as an ask does, and while there is nothing to begin again.
  const begun = conversationBegun(view.transcripts[target] ?? []);
  const fresh = why ?? (begun ? null : NO_CONVERSATION);
  // The agent with no shell takes the chips alone while the presenter has typing locked.
  const chipsOnly = built && target === 'twin' && !takesTyping(view);
  const placeholder = isSettling(view) ? ONE_MOMENT : chipsOnly ? TYPING_LATER : ASK;

  // Where the visitor asked the panel to go, large (true) or back (false), until it is there.
  const [asked, setAsked] = useState<boolean | null>(null);
  if (asked === wide) setAsked(null);
  // Whether a request waits at the door, and whether it began to while the chat was large: the
  // door then calls the chat back, until it is back. Its card comes out by the door in the room,
  // under the large chat, and the door's own line in the log points at it. Once back, the chat
  // may be read large again while the request waits.
  const atDoor = view.pending.length > 0;
  const [door, setDoor] = useState({ waiting: atDoor, calls: false });
  if (door.waiting !== atDoor) setDoor({ waiting: atDoor, calls: atDoor && wide });
  else if (door.calls && !wide) setDoor({ waiting: atDoor, calls: false });
  // The room takes its place back for its own moments: a piece going in, a request at the door,
  // the take-home, and a session whose agent is not built.
  const roomsTurn = !built || adding || door.calls || view.phase === 'act3.export';
  const moveTo = asked ?? (wide && roomsTurn ? false : null);
  // Whether the panel is on its way: its words are out until it moves.
  const moving = moveTo !== null && moveTo !== wide;
  // What Expand says of the panel: where it is, or where it is going.
  const large = moveTo ?? wide;

  const move = useEffectEvent((to: boolean) => {
    setAsked(null);
    onWide(to);
  });
  useEffect(() => {
    if (!moving || moveTo === null) return;
    const timer = window.setTimeout(() => move(moveTo), calm ? 0 : FADE_MS);
    return () => window.clearTimeout(timer);
  }, [moving, moveTo, calm]);

  const read = (to: boolean) => {
    if (to === large) return;
    // With calm motion nothing fades: the panel is simply large, or back.
    if (calm) {
      setAsked(null);
      onWide(to);
    } else {
      setAsked(to);
    }
  };

  // The asks stand against the input. Should they have to scroll once the others are open,
  // they keep to their end, where More asks and the chip under it are: so those stay where they
  // were, under the pointer that pressed.
  useLayoutEffect(() => {
    const box = asks.current;
    if (moreOpen && box !== null) box.scrollTop = box.scrollHeight;
  }, [moreOpen]);

  // Escape puts the large chat back, unless a modal over the stage has the key, or something
  // else on the page took it.
  const back = useEffectEvent(() => read(false));
  useEffect(() => {
    if (!large || leaving) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented || topLayer() !== null) return;
      e.preventDefault();
      back();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [large, leaving]);

  return (
    <section
      className="live-chat"
      aria-labelledby={titleId}
      data-wide={wide || undefined}
      data-short={short || undefined}
      data-more={moreOpen || undefined}
      data-moving={moving || undefined}
      data-calm={calm || undefined}
    >
      {controls && (
        <button
          type="button"
          className="live-chat-expand"
          aria-expanded={large}
          aria-controls={logId}
          title={large ? 'Back to its place (Esc)' : 'Read the chat large'}
          disabled={adding}
          onClick={() => read(!large)}
        >
          <ExpandIcon wide={large} />
          <span>{large ? 'Close' : 'Expand'}</span>
        </button>
      )}
      <ChatHeader
        view={view}
        config={config}
        target={target}
        titleId={titleId}
        action={controls ? <NewConversation waits={fresh} onNew={onNew} /> : null}
      />
      <ChatEntries
        entries={entries}
        view={shown}
        config={config}
        target={target}
        wide={wide}
        id={logId}
        titleId={titleId}
      />
      <div ref={asks} className="live-chat-asks">
        <AskChips
          view={view}
          waits={why}
          compact={compact}
          wide={wide}
          said={entries.length > 0}
          open={moreOpen}
          onOpen={(open) => setMore(open ? { since: latest } : null)}
          onCard={onCard}
        />
        <RiskyRow
          view={view}
          shown={shown}
          target={target}
          waits={why}
          compact={compact}
          onCard={(card) => {
            setMore(null);
            onCard(card);
          }}
        />
      </div>
      <ChatInput
        typing={typing}
        waits={why ?? (typing ? null : (whyNoAsk(view) ?? TYPING_LATER))}
        placeholder={placeholder}
        long={placeholder === TYPING_LATER}
        busy={busy}
        onSend={onSend}
        onStop={onStop}
        asks={asks}
      />
    </section>
  );
}
