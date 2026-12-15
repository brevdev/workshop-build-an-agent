import { useId, useRef, useState } from 'react';
import type { Card, CardId, SessionView } from '../../api/types';
import {
  chipsFor,
  chipsInFront,
  latestAsk,
  testAskFor,
  testedHere,
} from '../../state/outcomes';
import { STOP_ARMS_MS } from './ChatInput';
import { takesAsks } from './chatState';
import { ChatIcon, type ChatIconName } from './icons';

// The demo let a hand pick this control up and carry it onto the room (its dnd/carry.ts, under
// its builder's drag and drop). This client has no drag and drop: nothing is picked up, and the
// control takes its press alone. Kept as a stub so that the control's own code stays as it was:
// it takes what the demo's took, and reads none of it. `grip` is spread onto the control, as the
// demo's was: typed as the object it was, or null.
const useCarry: (...carried: unknown[]) => {
  setNodeRef: undefined;
  held: boolean;
  grip: object | null;
} = () => ({ setNodeRef: undefined, held: false, grip: null });

type AskChipsProps = {
  view: SessionView;
  // Why no chip can be played now, in a few words, or null when one can: the agent is
  // answering, or the chat takes no ask.
  waits: string | null;
  // Whether the chat packs close: it is in its place on a short stage (useShortStage).
  compact: boolean;
  // Whether the chat is read large, over the room: it then offers more asks, six in front.
  wide: boolean;
  // Whether anything has been said yet: the log has an entry to show.
  said: boolean;
  // Whether the visitor has opened the other asks with More asks, and the way to say so: the
  // chat's panel holds it where it packs close, to give the open list room. It says so only
  // on a short stage with the chat in its place: elsewhere the chips keep it themselves.
  open: boolean;
  onOpen: (open: boolean) => void;
  onCard: (card: CardId) => void;
};

// What each ask is about, as its chip draws it: the agent itself for the hello, the filing
// drawer for the to-do list, and the tool an ask uses, GovInfo's open book for both of its
// asks, for each of the Berlin demo's five its own drawing, and for a tool's second ask its
// tool's. Any other ask is a speech bubble, a skill's among them.
const ICONS: Partial<Record<CardId, ChatIconName>> = {
  hello: 'harness',
  todo: 'cabinet',
  weather: 'weather',
  weather_2: 'weather',
  govinfo: 'govinfo',
  govinfo_law: 'govinfo',
  search: 'search',
  search_2: 'search',
  wikipedia: 'wikipedia',
  wikipedia_2: 'wikipedia',
  open_library: 'open_library',
  open_library_2: 'open_library',
  the_met: 'the_met',
  the_met_2: 'the_met',
  yahoo_finance: 'yahoo_finance',
  yahoo_finance_2: 'yahoo_finance',
  chart: 'chart',
  chart_2: 'chart',
  calendar: 'calendar',
  calendar_2: 'calendar',
  codelab: 'codelab',
  easel: 'easel',
  easel_2: 'easel',
  email: 'email',
};

// The asks the chat offers, under "Try asking": four chips in front, the first four of the
// agent's asks (chipsFor), each an ask in the words it sends, on two lines at most, its whole
// text in its title. Every other ask the agent can take waits behind "More asks", in the
// heading's row over the chips: the other plain questions and tools' asks, the ones not yet
// tried here first, then the asks of the agent's skills. It opens them until one of them is
// asked or it is pressed again, on a short stage and on a tall one, so that each tool's ask is
// a press away however many tools the agent has. With four asks or fewer there is no More asks.
//
// Read large (`wide`) the chat has the room for more, and offers more: six chips in front, in
// three rows of two, and among its asks each tool's second ask and the other asks that run a
// skill's library, which it offers nowhere else (chipsFor). With six asks or fewer there is
// then no More asks. And in its place and large alike, one of the chips in front is a
// skill's ask when the agent has a skill: one that uses a skill and a tool where the
// session offers one.
//
// The chip that tests the latest piece is lit, while it can be played and until it was: Test it
// steps through the piece's asks (testAskFor), and once each was tried none is lit. While the
// chat takes no ask the heading says "Ask it", and the chips wait: each says so, and why in
// place of its text on hover (aria-disabled), takes no press, and is not disabled, so that it
// keeps the focus.
//
// On a short stage with the chat in its place, once the log has something to show, they give
// it their room: one chip stays, the piece's test while it is still to try, or the first ask
// not yet tried here when that test was tried or is not among them, and the other three wait
// behind More asks too, before the rest. Before that, a short stage shows the four chips, the
// most it was laid out for with the risky asks under them.
//
// The asks stand against the input, so what they gain opens upward. The others therefore show
// over the heading's row (LiveChat.css), and that row and the chip under it stay where they
// were: More asks is still under the pointer that pressed it, to press again. In the page they
// come after the row, so that the keys go from More asks into the asks it opened. And for a
// moment after a press of More asks neither it nor the asks that have just come in take
// another, as Stop takes none when it has just taken Send's place: the second press of a
// double press plays nothing, and closes nothing it has just opened.
//
// Where the chat packs close, on a short stage in its place, its panel holds whether the others
// are open (`open`), and gives them the log's room. A tall stage, and the chat read large, fold
// nothing in the panel's eyes, so there the chips keep it themselves, and close as the panel's
// do: on a press of an ask or of More asks, and on any ask the visitor makes from another
// control, once the session shows it (latestAsk).
//
// Every ask can be picked up too, and carried onto the room (AskChip).
export function AskChips({
  view,
  waits,
  compact,
  wide,
  said,
  open,
  onOpen,
  onCard,
}: AskChipsProps) {
  const labelId = useId();
  const restId = useId();
  // When More asks last took a press, by the clock.
  const toggledAt = useRef(-Infinity);
  // The others as the visitor left them where the panel holds no fold: open since their latest
  // ask of the agent in front of them was `since`, or closed. Where the panel holds it, a list
  // the panel closed is closed for the chips too, as after a risky ask from the row under them.
  const [own, setOwn] = useState<{ since: string | null } | null>(null);
  if (compact && !open && own !== null) setOwn(null);
  const latest = latestAsk(view);
  const cards = new Map(view.cards.map((card) => [card.id, card]));
  const ids = chipsFor(view, wide);
  // The ask that tests the latest piece, while it is still to try.
  const test = testedHere(view) ? null : testAskFor(view);
  // The chip that leads on a short stage: that test, whether or not it can be played now, or
  // the first of the chips, which begin with the asks not yet tried here (chipsFor).
  const lead = compact ? (test !== null && ids.includes(test) ? test : ids[0]) : undefined;
  // The chips in sight, and those More asks opens: the first four in sight, or read large the
  // first six, and on a short stage in its place, once something is said, the one that leads
  // alone.
  const front =
    compact && said ? ids.filter((id) => id === lead) : ids.slice(0, chipsInFront(wide));
  const rest = ids.filter((id) => !front.includes(id));
  const folds = rest.length > 0;
  // Whether the others show: as the panel says where the chat packs close, else as the visitor
  // left them, until they ask anything.
  const shows = folds && (compact ? open : own !== null && own.since === latest);

  // Opens the others, or closes them: for the panel, and for the chips' own count of it.
  const show = (to: boolean) => {
    onOpen(to);
    setOwn(to ? { since: latest } : null);
  };

  const chip = (id: CardId, { justIn = false } = {}) => (
    <AskChip
      key={id}
      id={id}
      card={cards.get(id)}
      waits={waits}
      test={waits === null && id === test}
      lead={id === lead}
      onPress={(pressed) => {
        if (pressed && justIn && Date.now() - toggledAt.current < STOP_ARMS_MS) return false;
        // A press closes the others at once. An ask let go on the room leaves them to close
        // as the session shows it, a moment later, as they do for an ask from any other
        // control: its chip is still there to be seen to land in the room.
        if (pressed) show(false);
        onCard(id);
        return true;
      }}
    />
  );

  const toggle = () => {
    const now = Date.now();
    if (now - toggledAt.current < STOP_ARMS_MS) return;
    toggledAt.current = now;
    show(!shows);
  };

  return (
    <div className="live-chat-try" role="group" aria-labelledby={labelId}>
      <div className="live-chat-try-head">
        <h3 id={labelId} className="live-chat-label">
          {takesAsks(view) ? 'Try asking' : 'Ask it'}
        </h3>
        {folds && (
          <button
            type="button"
            className="live-chat-more"
            aria-expanded={shows}
            aria-controls={shows ? restId : undefined}
            onClick={toggle}
          >
            More asks
            <span className="live-chat-more-chevron" aria-hidden="true">
              ›
            </span>
          </button>
        )}
      </div>
      {shows && (
        <div id={restId} className="live-chat-rest">
          {rest.map((id) => chip(id, { justIn: true }))}
        </div>
      )}
      {front.map((id) => chip(id))}
    </div>
  );
}

type AskChipProps = {
  id: CardId;
  // The ask's card, as the session offers it; a session that does not list it has none.
  card: Card | undefined;
  // Why the chip cannot be played now, or null when it can.
  waits: string | null;
  // Whether it is the lit one, which tests the latest piece, and the one that leads.
  test: boolean;
  lead: boolean;
  // Plays the ask, by a press (`pressed`) or let go on the room, and answers whether it was
  // played: a press that follows More asks too closely plays nothing.
  onPress: (pressed: boolean) => boolean;
};

// One ask's chip: the words it sends, after a small drawing of what it is about. A press plays
// it. It can be picked up too, and carried onto the room (dnd/carry.ts): the hand carries a
// chip with the ask's short name, and let go on the room the ask is played as by a press, once.
// Let go anywhere else it floats back, and nothing is asked. A chip that waits is none to pick
// up, and none is while the chat is read large over the room.
//
// The chips stand where a finger scrolls: the list behind More asks, and on a short stage the
// asks' own box. So a finger lifts one by a pull to the side, toward the room, and a move up or
// down scrolls (LiveChat.css, touch-action: pan-y): a scroll is never taken for a drag. A mouse,
// which scrolls by its wheel, lifts one as it lifts any card.
function AskChip({ id, card, waits, test, lead, onPress }: AskChipProps) {
  const words = card?.prompt || card?.label || id;
  const name = card?.label ?? id;
  const icon = <ChatIcon name={ICONS[id] ?? 'chat'} size={18} />;
  const play = (pressed: boolean) => waits === null && onPress(pressed);
  const { setNodeRef, held, grip } = useCarry(
    `ask:chip:${id}`,
    name,
    waits === null,
    {
      face: (
        <>
          {icon}
          {name}
        </>
      ),
      drop: () => play(false),
    },
    'sideways',
  );
  return (
    <button
      ref={setNodeRef}
      type="button"
      className="live-chat-chip"
      data-piece-test={test || undefined}
      data-lead={lead || undefined}
      data-held={held || undefined}
      {...grip}
      aria-disabled={waits !== null || undefined}
      title={waits ?? words}
      onClick={() => play(true)}
    >
      {icon}
      <span className="live-chat-chip-words">{words}</span>
    </button>
  );
}
