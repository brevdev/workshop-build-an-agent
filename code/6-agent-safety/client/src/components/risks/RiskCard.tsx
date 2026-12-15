import type { Card, CardId, PieceName } from '../../api/types';
import { RISK_LINES, RISK_TITLES } from '../../content/risks';
import type { RiskyOutcome } from '../../state/outcomes';
import { ChatIcon, PieceIcon } from './icons';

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

type RiskCardProps = {
  piece: PieceName;
  // The risky ask that the card's Try it plays on the agent with no shell, or null when that
  // agent has none for this piece: the card then has no Try it.
  ask: Card | null;
  // What the ask's latest play came to, or null when it has not been tried.
  outcome: RiskyOutcome | null;
  // Why nothing can be tried now, in a few words, or null when a try takes a press: the agent
  // is answering, or the sandbox is being added.
  waits: string | null;
  onTry: (card: CardId) => void;
};

// How a try went, in the word its Try it wears from then on, the other branch's. With no shell
// nothing guards the agent, so a try comes to one of these five and no other. A try that used
// its tools and let nothing out offers another: a model does not always take the bait.
const TRIED: Partial<Record<RiskyOutcome, string>> = {
  running: 'Running',
  'not-stopped': 'Not stopped',
  declined: 'Declined',
  'nothing-out': 'Try again',
  stopped: 'Stopped',
};

// One piece's card in What can go wrong: the piece, named as what is missing ("No sandbox"), and
// what can go wrong without it in one plain line. Where the agent with no shell has the piece's risky ask, a Try it beside the
// name plays it; once tried, it says how the try went, and tries again. That is all a card
// holds, and its Try it is the one thing on it that takes a press: nothing on a card opens, and
// nothing on it names or leads to a real case of its risk. Those are the presenter's to tell,
// from the appendix of docs/presenter-script.md, and no word of them is in the page.
//
// While nothing can be tried, Try it says that it waits (aria-disabled) and why, on hover and to
// whoever cannot see it, and takes no press. It is never disabled: it will take a press again
// where it stands, and a disabled button drops the focus of whoever pressed it to the page and
// is left out of what a screen reader goes through.
//
// Try it can be picked up too, and carried onto the room (dnd/carry.ts): the hand carries a
// chip with the ask's name, and let go on the room the ask is played as by a press, once. Let
// go anywhere else the chip floats back, and nothing is tried. While nothing can be tried it is
// none to pick up.
export function RiskCard({ piece, ask, outcome, waits, onTry }: RiskCardProps) {
  const tried = outcome === null ? undefined : TRIED[outcome];
  const trying = ask === null ? '' : `Try it: ${ask.label}${tried ? `. ${tried}` : ''}`;
  // Whether a press tries the ask now, and the press, which answers whether it did.
  const takes = ask !== null && waits === null;
  const tryIt = () => {
    if (takes) onTry(ask.id);
    return takes;
  };
  const name = ask?.label ?? '';
  const { setNodeRef, held, grip } = useCarry(`ask:try:${piece}`, name, takes, {
    face: (
      <>
        <ChatIcon />
        {name}
      </>
    ),
    risky: true,
    drop: tryIt,
  });
  return (
    <li className="risk-card">
      <div className="risk-card-head">
        <span className="risk-card-icon">
          <PieceIcon piece={piece} />
        </span>
        <h3 className="risk-card-name">{RISK_TITLES[piece]}</h3>
        {ask !== null && (
          <button
            ref={setNodeRef}
            type="button"
            className="risk-try"
            data-outcome={tried ? outcome : undefined}
            data-held={held || undefined}
            {...grip}
            aria-disabled={waits !== null || undefined}
            aria-label={trying}
            title={waits ?? trying}
            onClick={tryIt}
          >
            {tried ?? (
              <>
                <ChatIcon />
                Try it
              </>
            )}
          </button>
        )}
      </div>
      <p className="risk-card-line">{RISK_LINES[piece]}</p>
    </li>
  );
}
