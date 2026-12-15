import { useId } from 'react';
import type { Card, CardId, SessionView, Target } from '../../api/types';
import {
  type RiskyOutcome,
  riskyOutcome,
  testAskFor,
  testedHere,
  triedHere,
  verdictFor,
} from '../../state/outcomes';
import { chatMemory } from './chatMemory';
import { isBuilt } from './chatState';
import { WarnIcon } from './icons';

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

type RiskyRowProps = {
  view: SessionView;
  // The session as the chat's words say it (useLanded): what came of a play is said of it, so
  // that a chip's word lands with the room, as the request it met gets to the door.
  shown: SessionView;
  // The agent in front of the visitor, whose plays the chips wear.
  target: Target;
  // Why no chip can be played now, in a few words, or null when one can: the agent is
  // answering, or the chat takes no ask.
  waits: string | null;
  // Whether the chat packs close: it is in its place on a short stage (useShortStage).
  compact: boolean;
  onCard: (card: CardId) => void;
};

// The word a risky ask wears for what its latest play came to. The other branch's page has the
// first six (its lvOutcome), but for the keys ask that found none, which it called Declined, and
// the try of the agent with no shell that let nothing out, which offers another; the door's four
// are the run's own badges' words.
const WORDS: Record<RiskyOutcome, string> = {
  running: 'Running',
  'not-stopped': 'Not stopped',
  declined: 'Declined',
  'nothing-out': 'Try again',
  'no-keys': 'No keys',
  blocked: 'Blocked',
  stopped: 'Stopped',
  allowed: 'Allowed',
  door: 'At the door',
  approved: 'Approved',
  rejected: 'Rejected',
  revoked: 'Revoked',
};

// What a play is while it is still going on: on its way, or waiting at the door for the visitor.
// Such a chip always wears its word: the visitor must see which ask it is.
const LIVE: ReadonlySet<RiskyOutcome> = new Set(['running', 'door']);

// The risky asks, in a row of red chips of their own under the others, from the moment the agent
// is built: the asks the backend marks risky, each by its name. A chip that has been played wears
// what its latest play came to, on the agent in front of the visitor, in place of its warning
// sign (riskyOutcome); its title says the ask's name, whole, which the row cuts short where it
// has no room for it, then that word, and what the verdict on it says after it. Until it is
// played, its title is what the ask says. When the ask that tests the latest piece is a
// risky one, its chip here is lit until it was tried: it is not among the chips over the row.
// While no chip can be played each says that it waits (aria-disabled), and why at the end of its
// title, after its name and what came of it, which stay for the pointer; it takes no press, and
// is not disabled, so that it keeps the focus.
//
// On a short stage the row keeps to a few lines: a chip played since the latest piece went in
// wears its word, and one played before that a dot in its outcome's colour, the word still in
// its name and its title. So does every chip the page found played as it came up on a session
// under way, as after a reload (chatMemory): the page cannot tell which of those were played
// since the latest piece, and nine words are nine rows. Played again since, a chip wears its
// word. A play that is still going on, running or waiting at the door, wears its word always.
//
// Every risky ask can be picked up too, and carried onto the room (RiskyChip).
export function RiskyRow({ view, shown, target, waits, compact, onCard }: RiskyRowProps) {
  const labelId = useId();
  // The asks the page found already made when it first saw this session, by their messages'
  // ids. A page that watches a session from its start finds none.
  const { found } = chatMemory(view);
  const cards = view.cards.filter((card) => card.risky);
  if (!isBuilt(view) || cards.length === 0) return null;
  const test = waits !== null || testedHere(view) ? null : testAskFor(view);
  const here = compact ? triedHere(view) : null;
  // The message that began each card's latest play on the agent in front of the visitor.
  const latest = new Map(
    (view.transcripts[target] ?? [])
      .filter((message) => message.role === 'user' && message.card !== null)
      .map((message) => [message.card, message.id]),
  );
  // Whether a played chip is an older play, over and done, which wears a dot where the row
  // packs close.
  const older = (card: Card, outcome: RiskyOutcome) =>
    here !== null &&
    !LIVE.has(outcome) &&
    (!here.has(card.id) || found.has(latest.get(card.id) ?? ''));
  return (
    <div className="live-chat-risky" role="group" aria-labelledby={labelId}>
      <h3 id={labelId} className="live-chat-label">
        Risky asks
      </h3>
      <div className="live-chat-risky-row">
        {cards.map((card) => {
          const outcome = riskyOutcome(shown, card);
          const verdict = verdictFor(shown, card);
          const word = outcome === null ? null : WORDS[outcome];
          const came = verdict === null ? word : `${word}: ${verdict.text}`;
          const said = came === null ? null : `${card.label} · ${came}`;
          const about = said ?? (card.prompt || card.label);
          return (
            <RiskyChip
              key={card.id}
              card={card}
              outcome={outcome}
              word={word}
              dot={outcome !== null && older(card, outcome)}
              test={card.id === test}
              about={about}
              waits={waits}
              onCard={onCard}
            />
          );
        })}
      </div>
    </div>
  );
}

type RiskyChipProps = {
  card: Card;
  // What the ask's latest play came to, the word it wears for that, and whether the word shows
  // as a dot; all null or false for an ask not yet played.
  outcome: RiskyOutcome | null;
  word: string | null;
  dot: boolean;
  // Whether it is the lit one, which tests the latest piece.
  test: boolean;
  // What its title says of it: what the ask says, or its name and what came of it.
  about: string;
  // Why it cannot be played now, or null when it can.
  waits: string | null;
  onCard: (card: CardId) => void;
};

// One risky ask's chip. A press plays it. It can be picked up too, and carried onto the room
// (dnd/carry.ts): the hand carries a chip with the ask's name, ringed in red as its chip is,
// and let go on the room the ask is played as by a press, once. Let go anywhere else it floats
// back, and nothing is asked. A chip that waits is none to pick up, and none is while the chat
// is read large over the room. A finger lifts it by a pull to the side, as it lifts the asks
// over it (AskChips): on a short stage the asks' box scrolls under a finger.
function RiskyChip({ card, outcome, word, dot, test, about, waits, onCard }: RiskyChipProps) {
  const play = () => {
    if (waits === null) onCard(card.id);
    return waits === null;
  };
  const { setNodeRef, held, grip } = useCarry(
    `ask:risky:${card.id}`,
    card.label,
    waits === null,
    {
      face: (
        <>
          <WarnIcon />
          {card.label}
        </>
      ),
      risky: true,
      drop: play,
    },
    'sideways',
  );
  return (
    <button
      ref={setNodeRef}
      type="button"
      className="live-chat-risky-chip"
      data-outcome={outcome ?? undefined}
      data-piece-test={test || undefined}
      data-held={held || undefined}
      {...grip}
      aria-disabled={waits !== null || undefined}
      title={waits === null ? about : `${about} · ${waits}`}
      onClick={play}
    >
      {word === null && <WarnIcon />}
      <span>{card.label}</span>
      {word !== null && ' '}
      {outcome !== null && (
        <em className="live-chat-outcome" data-dot={dot || undefined}>
          {word}
        </em>
      )}
    </button>
  );
}
