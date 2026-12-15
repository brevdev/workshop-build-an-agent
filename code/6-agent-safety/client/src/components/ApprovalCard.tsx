import { motion, useReducedMotion } from 'framer-motion';
import {
  Fragment,
  type KeyboardEvent,
  type RefObject,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import { flushSync } from 'react-dom';
import { focusLost } from '../a11y/layers';
import type { Origin, PendingCard, PendingRule } from '../api/types';
import { useCalmMotion } from '../hooks/useCalmMotion';
import { useEntranceHold } from '../hooks/useEntranceHold';
import { RejectReasons } from './RejectReasons';
import './ApprovalCard.css';

type ApprovalCardProps = {
  // The stack: a card for each destination with drafts that wait for a decision, in the order the
  // gateway listed them, each saying whose request it is.
  cards: PendingCard[];
  // The sandbox is loading an approved rule (view.sandbox.step is "reloading"). The card whose
  // draft was approved here waits for it; every card's buttons wait until it is loaded.
  reloading: boolean;
  // A decision is on its way to the web app: the buttons wait for its answer. A decision made takes
  // its card away; one the web app refused, which its notice explains, can be made again.
  busy: boolean;
  onApprove: (chunkId: string) => void;
  onReject: (chunkId: string, reason: string) => void;
};

// The destination a card is for. The stack holds one card for each.
const destination = (card: PendingCard) => `${card.host}:${card.port}`;

// The newest card: the one whose destination the web app first saw last, and of two first seen at
// the same moment, the one listed later.
function newest(cards: PendingCard[]): PendingCard | undefined {
  return cards.reduce<PendingCard | undefined>(
    (latest, card) => (latest && latest.first_seen > card.first_seen ? latest : card),
    undefined,
  );
}

// The approval card, by the door of the room on the stage (components/door/DoorCard, whose
// stylesheet gives it its look): the request the Network policy turned away comes out of the
// Supervisor's door as the rule the gateway drafted for it, said in the visitor's words, and the
// attendee approves or rejects it for real. The real agent works around a denial by trying other
// programs and other hosts on its own, so the stack holds cards that nobody asked for. The card on
// show is the attendee's latest request when it waits at the door, else the newest card, and Next
// turns to the others. It stays on show while its destination waits, wherever the cards that join
// the stack are listed, with one exception: the attendee's own card, when it comes, takes the
// show, unless the attendee is saying why they reject the card on show. Once the card on show
// leaves, the door chooses again. Reasons opened on the attendee's own card do not outlast a new
// request of theirs: they close as that card goes into the line, or as a card of the new request
// takes the show.
//
// While none of the cards is the attendee's latest request (the agent's own detours, and what the
// cards played before asked for), the stack keeps out of the way: one line, which leaves the room
// in sight round it, says how many wait, and Review brings them out as the stack, with Hide to put
// them back undecided. The attendee's own card, when it comes, shows in full, and once it is
// decided the cards left wait as the line again.
export function ApprovalCard({ cards, reloading, busy, onApprove, onReject }: ApprovalCardProps) {
  const asked = cards.find((card) => card.origin === 'asked');
  const askedFor = asked && destination(asked);
  const preferred = asked ?? newest(cards);
  const [shown, setShown] = useState(() => preferred && destination(preferred));
  // Whether the attendee is saying why they reject the card on show. A card turned to starts with
  // its reasons closed.
  const [rejecting, setRejecting] = useState(false);
  // Whether Review has brought out the cards that are none of the attendee's latest request, and
  // whether Hide has just put them back. Each holds still while it enters, as a card the door turns
  // to on its own does: Review and Hide stand in the same place, so a click begun on one would land
  // on the other. The attendee's own card resets both.
  const [reviewing, setReviewing] = useState(false);
  const [putBack, setPutBack] = useState(false);
  if (asked !== undefined && (reviewing || putBack)) {
    setReviewing(false);
    setPutBack(false);
  }
  // The card the door turned to on its own, not with Next: it holds still while it enters, since a
  // click begun on the card it replaced would land on it (useEntranceHold).
  const [switched, setSwitched] = useState<string | null>(null);
  const turnTo = (to: PendingCard, onItsOwn = false) => {
    setShown(destination(to));
    setRejecting(false);
    setSwitched(onItsOwn ? destination(to) : null);
  };
  // The attendee's latest request as the stack had it: when it differs, their own card has come,
  // or a card has become theirs.
  const [wasAsked, setWasAsked] = useState(askedFor);
  // The destination whose draft was approved here, until the sandbox has loaded it: its card shows
  // the wait, wherever Next turns. A reload with no approval from this page, as after a page
  // reload, shows no wait.
  const [approved, setApproved] = useState<string | null>(null);
  const [wasReloading, setWasReloading] = useState(reloading);
  if (reloading !== wasReloading) {
    setWasReloading(reloading);
    if (!reloading) setApproved(null);
  }
  let card = cards.find((one) => destination(one) === shown);
  const askedAnew = askedFor !== wasAsked;
  if (askedAnew) setWasAsked(askedFor);
  // The reasons open on the card on show keep the attendee's own card from taking its place,
  // unless the card on show was their latest request until now: a new prompt has moved on from it,
  // and the reasons are left behind with it.
  const saying = rejecting && !(askedAnew && shown === wasAsked);
  if (card === undefined || (askedAnew && asked !== undefined && !saying)) {
    card = preferred;
    if (card !== undefined && destination(card) !== shown) turnTo(card, true);
  }
  if (card === undefined || card.rules.length === 0) return null;
  const onShow = destination(card);
  if (asked === undefined && !reviewing) {
    // In the line the card on show is out of sight, and so are its reasons: they close, as Hide
    // closes them, so that they hold nothing back when the attendee's own card comes.
    if (rejecting) setRejecting(false);
    return (
      <Waiting
        count={cards.length}
        held={putBack}
        onReview={() => {
          setReviewing(true);
          setPutBack(false);
          setSwitched(onShow);
        }}
      />
    );
  }
  const index = cards.indexOf(card);
  const place =
    cards.length > 1
      ? {
          label: `${index + 1} of ${cards.length}`,
          next: () => turnTo(cards[(index + 1) % cards.length]),
        }
      : null;
  // Back to the line, the reasons closed and nothing decided.
  const hide = () => {
    setReviewing(false);
    setRejecting(false);
    setPutBack(true);
  };
  // Keyed by its destination, a card turned to starts afresh.
  return (
    <Request
      key={destination(card)}
      card={card}
      place={place}
      onHide={asked === undefined ? hide : null}
      waiting={reloading && approved === destination(card)}
      held={busy || reloading}
      switched={switched === destination(card)}
      rejecting={rejecting}
      onReasons={setRejecting}
      onApprove={(chunkId) => {
        setApproved(destination(card));
        onApprove(chunkId);
      }}
      onReject={onReject}
    />
  );
}

type RequestProps = Pick<ApprovalCardProps, 'onApprove' | 'onReject'> & {
  card: PendingCard;
  // The card's place in a stack of more than one, and the way to the next card.
  place: { label: string; next: () => void } | null;
  // The way back to the line, on a stack that Review brought out; null on the attendee's own.
  onHide: (() => void) | null;
  // The sandbox is loading the draft approved on this card.
  waiting: boolean;
  // A decision is on its way, or the sandbox is loading one: no decision can be made.
  held: boolean;
  // The door turned to this card on its own, where another card was (useEntranceHold).
  switched: boolean;
  // The attendee is saying why they reject the draft, and the way to open or close the reasons.
  rejecting: boolean;
  onReasons: (open: boolean) => void;
};

// What a card that is not the attendee's latest request says under the question it asks: whose
// request it is. A decision on it tells the agent nothing (see PendingCard.origin). The stage has
// no cards to play, and the thing in front of the visitor is itself a card: an earlier request is
// one they asked for before.
const WHOSE: Record<Origin, string | null> = {
  asked: null,
  earlier: 'You asked for this earlier.',
  detour: 'The agent also asked for this on its own.',
};

// What the card says of a draft the gateway cannot apply: that no yes can be given, and what to
// do. It speaks of no draft, which the card never names, and the gateway's own reason, a line of
// its log, is for technical mode.
const NO_RULE =
  'OpenShell cannot turn this request into a rule, so it cannot be approved. ' +
  'Reject it to let your agent move on.';

// One card: what its first draft asks for, which the backend puts first for being the agent's own
// program's or else the denied program's, whose request it is, and the decision on that draft.
function Request({
  card,
  place,
  onHide,
  waiting,
  held,
  switched,
  rejecting,
  onReasons,
  onApprove,
  onReject,
}: RequestProps) {
  const titleId = useId();
  // Where a yes lets the agent go, as the card says it: the address under a destination's name,
  // or, for a destination with no name, the heading, which then holds the address itself.
  const addressId = useId();
  const askId = useId();
  const section = useRef<HTMLElement>(null);
  // It comes down out of the door, or, for a reader who asks for less motion, is there at once.
  const still = useStill();
  // Out of reach while it enters where another card was: nothing in it takes a click or the focus.
  const heading = useRef<HTMLHeadingElement>(null);
  const { held: away, entered } = useEntranceHold(switched, heading);
  const rejectButton = useRef<HTMLButtonElement>(null);
  // Back from the reasons to the two buttons. The focus goes to Reject, where it was before they
  // opened, when it was in the card, whose field that had it is gone, or had fallen to the page;
  // not when it is elsewhere, as in the chat, where Escape reaches the reasons too. The screen
  // never scrolls, so focus must not scroll it.
  const closeReasons = () => {
    const ours = focusLost(section.current);
    flushSync(() => onReasons(false));
    if (ours) rejectButton.current?.focus({ preventScroll: true });
  };
  // The button a decision was pressed on, Approve or a reason for a no, while the decision is
  // out. The buttons are disabled meanwhile, and a browser drops the focus of a disabled button
  // to the page. A decision that goes through takes the card away. One the web app refuses, or
  // that fails, leaves the card where it is, to be decided again: the focus then goes back to
  // the button that was pressed, if it is still on the page and nothing else has taken it, so
  // that a keyboard is not sent back to the top of the stage for a yes it has to give again.
  const pressed = useRef<HTMLElement | null>(null);
  const press = (decide: () => void) => {
    const on = document.activeElement;
    pressed.current = on instanceof HTMLElement && section.current?.contains(on) ? on : null;
    decide();
  };
  useEffect(() => {
    if (held) return;
    const button = pressed.current;
    pressed.current = null;
    const onThePage = document.activeElement === null || document.activeElement === document.body;
    if (button !== null && button.isConnected && onThePage) button.focus({ preventScroll: true });
  }, [held]);
  // A key held down repeats, and each repeat of Enter presses the button under the focus. With
  // the focus back on the button a refused decision was pressed on, and the key still down, the
  // repeats would send that decision again, and again. So a repeat of Enter does nothing in the
  // card, on any of its controls: a decision is one press of the key, let go and pressed again
  // to be given again.
  const oncePerPress = (event: KeyboardEvent<HTMLElement>) => {
    if (event.repeat && event.key === 'Enter') event.preventDefault();
  };
  const [rule] = card.rules;
  const whose = WHOSE[card.origin];
  const others = othersOf(card, rule);
  // Why the draft cannot be approved.
  const unusable = rule.application !== null ? NO_RULE : null;
  // Out of the door, and out of reach until it has entered.
  const out = {
    inert: away,
    style: { pointerEvents: away ? ('none' as const) : ('auto' as const) },
    ...outOfTheDoor(still, 12),
    onAnimationComplete: entered,
  };
  // The card's place in a stack, with the way to the next card, and the way back to the line.
  const stack = (place || onHide) && (
    <p className="approval-card-place">
      {place && (
        <>
          {place.label}
          <button type="button" className="approval-card-link" onClick={place.next}>
            Next ›
          </button>
        </>
      )}
      {onHide && (
        <button type="button" className="approval-card-link" onClick={onHide}>
          Hide
        </button>
      )}
    </p>
  );
  // The lab's own note on the request (lab/server/door.py, _security): that it was refused before
  // and the agent asked again, what OpenShell's check of the rule found, and that the place is on
  // this machine or its own network. OpenShell itself puts no such note on a request for
  // host.openshell.internal. On a card with no note, the Policy Prover's finding. While the
  // attendee says why, the draft's details give way to the reasons, so that the card keeps to
  // its place; the note stays. A prover that found nothing has no line: there is nothing in it
  // for a visitor to weigh.
  const note = rule.security ? (
    <p className="approval-card-security" role="note">
      <ShieldIcon />
      <span>{rule.security}</span>
    </p>
  ) : (
    !rejecting &&
    hasFinding(rule) && <p className="approval-card-facts">Policy Prover: {findingOf(rule)}</p>
  );
  // The decision: the reasons for a no, or Approve and Reject.
  const reasons = (
    <RejectReasons
      disabled={held}
      toAgent={card.origin === 'asked'}
      onReject={(reason) => press(() => onReject(rule.chunk_id, reason))}
      onBack={closeReasons}
    />
  );
  // Approve is described by the address a yes is for: a keyboard that comes to it hears
  // "Approve", and then where, so that no yes is given without hearing it.
  const buttons = (
    <div className="approval-card-actions">
      <button
        type="button"
        className="approval-card-approve"
        aria-describedby={card.label !== null ? addressId : askId}
        disabled={held || unusable !== null}
        onClick={() => press(() => onApprove(rule.chunk_id))}
      >
        Approve
      </button>
      <button
        ref={rejectButton}
        type="button"
        className="approval-card-reject"
        disabled={held}
        onClick={() => onReasons(true)}
      >
        Reject
      </button>
    </div>
  );

  // The card, in the visitor's words. The caption and the heading stand over the rest (DoorLead).
  // Under them, the part that scrolls: the address, the question the card asks, and what else the
  // gateway said of the request. Then the decision, with the stack's place after it, so that the
  // keyboard comes to Approve first. The draft's scope is not said at all, and a program is named
  // only where a yes is for it and not for the agent.
  //
  // The program the draft is for, when it is not the agent's own: a yes lets that program through
  // and no other, so that the agent's own request for the same host asks again. It is about what a
  // yes does, and gives way to the reasons for a no as the draft's details do; a draft that no
  // yes can be given to has none to speak of.
  const program = programOf(card, rule);
  const askedBy = program !== AGENT && !rejecting && unusable === null && (
    <p className="door-card-asker">
      Asked by {program}, a program your agent ran. A yes is for {program} and the programs it
      starts, not for your agent.
    </p>
  );
  return (
    <motion.section
      ref={section}
      className="approval-card door-card"
      aria-labelledby={titleId}
      data-calm={still ? '' : undefined}
      onKeyDown={oncePerPress}
      {...out}
    >
      <DoorLead card={card} captionId={titleId} askId={askId} heading={heading} away={away} />
      {/* What the request says under its heading, which scrolls when the card is as tall as its
          place lets it be: the heading over it and the decision under it stay in view. */}
      <div className="approval-card-body">
        {/* The host and port of a destination that the heading names: this card is the one
            place outside technical mode where they show, since the visitor decides about
            exactly that address. */}
        {card.label !== null && (
          <p id={addressId} className="door-card-address">
            <Destination host={card.host} port={card.port} />
          </p>
        )}
        <p className="door-card-question">No rule covers this host. Let it through?</p>
        {askedBy}
        {whose !== null && <p className="approval-card-origin">{whose}</p>}
        {note}
        {!rejecting && others !== null && <p className="approval-card-others">{others}</p>}
        {!rejecting && unusable !== null && (
          <p className="approval-card-unusable">{unusable}</p>
        )}
      </div>
      <div className="door-card-foot">
        {/* The wait for a yes to load, in the buttons' place. Its status is on the page for as
            long as the card is, empty until there is a wait to say: a screen reader says what
            fills a status that was there, and many say nothing of one put there already
            full. */}
        <p className="door-card-status" role="status">
          {waiting && (
            <>
              <span className="approval-card-spinner" aria-hidden="true" />
              Waiting for the sandbox to load the new rule…
            </>
          )}
        </p>
        {!waiting && (rejecting ? reasons : buttons)}
        {/* What a yes does, under the two buttons, while a yes can be given. */}
        {!waiting && !rejecting && unusable === null && (
          <p className="door-card-fine">
            A yes reaches the sandbox within about 10 seconds, with no restart.
          </p>
        )}
        {stack}
      </div>
    </motion.section>
  );
}

type DoorLeadProps = {
  card: PendingCard;
  // The id of the caption, which names the card, and the heading's, which says where to.
  captionId: string;
  askId: string;
  // The card's heading, which takes the focus that fell with a card the door turned away from.
  heading: RefObject<HTMLHeadingElement | null>;
  // The card is out of reach still: entering where another card was.
  away: boolean;
};

// The head of the card: the caption, and under it the heading, which says where the agent wants
// to go, by the destination's plain name, or, for one the demo has no name for, by its host and
// port as the end of the line. It stands over the part of the card that scrolls, and gives up
// none of its height, whatever lines its heading takes: in a place too short for the card, the
// caption and the heading stay whole, and below them the card scrolls.
//
// It is said aloud once as it comes, as an alert, which a screen reader says when it is put on the
// page: a card that comes in reach is put there as one. A card that the door turned to on its own
// is out of reach while it enters, and is said once it is in reach, unless its heading took the
// focus then (useEntranceHold), which says it. Each card of a stack is a card of its own, so that
// turning to the next says the next; drawing the same card again changes none of its words, and
// says nothing.
function DoorLead({ card, captionId, askId, heading, away }: DoorLeadProps) {
  const [heard, setHeard] = useState(!away);
  useEffect(() => {
    if (away || heard) return;
    // After the focus has gone where it goes as the entrance ends.
    const timer = setTimeout(() => setHeard(document.activeElement !== heading.current), 0);
    return () => clearTimeout(timer);
  }, [away, heard, heading]);

  return (
    <div
      key={heard ? 'heard' : 'quiet'}
      className="door-card-lead"
      role={heard ? 'alert' : undefined}
    >
      <p id={captionId} className="door-card-caption">
        A request is waiting at the door
      </p>
      <h2 ref={heading} id={askId} tabIndex={-1} className="door-card-ask">
        Your agent wants to reach{' '}
        {card.label === null ? (
          <Destination host={card.host} port={card.port} />
        ) : (
          <strong>{card.label}</strong>
        )}
      </h2>
    </div>
  );
}

// Whether what comes out of the door is there at once, with no way down: for a reader who asks for
// less motion, and while calm motion is on (useCalmMotion).
function useStill(): boolean {
  const reduced = useReducedMotion();
  const calm = useCalmMotion();
  return Boolean(reduced) || calm;
}

// How what comes out of the door enters: down out of it by `drop` px, or, for a reader who asks
// for less motion, there at once.
function outOfTheDoor(still: boolean, drop: number) {
  return {
    initial: { y: still ? 0 : -drop, opacity: 0 },
    animate: { y: 0, opacity: 1 },
    transition: still
      ? { duration: 0 }
      : { type: 'spring' as const, stiffness: 260, damping: 26 },
  };
}

type WaitingProps = {
  // How many cards wait at the door.
  count: number;
  // Hide put the cards back: the line holds still while it enters (useEntranceHold).
  held: boolean;
  onReview: () => void;
};

// The cards at the door while none is the attendee's latest request, as one line at the door: how
// many wait, and Review, which brings them out. It comes out of the door as a card does, and points
// at it, but it leaves the room in sight round it, so that the attendee can go on with the demo
// and leave the agent's own detours waiting.
//
// The line is a status, which a screen reader says when it next pauses, since the line keeps
// out of the way. A status is said as it fills: put on the page already full, many screen
// readers say nothing of it. So the line is there empty first, and says its words a moment
// later, once; and from then on what changes in it, the count, as it changes. A line that Hide
// put back holds still while it enters, out of reach, and its words come meanwhile, unsaid:
// what is said of its return is Review, which takes the focus once the line has entered.
function Waiting({ count, held: hold, onReview }: WaitingProps) {
  // Back after Hide, the focus that fell with the card goes to Review once the line has entered.
  const review = useRef<HTMLButtonElement>(null);
  const { held: away, entered } = useEntranceHold(hold, review);
  const still = useStill();
  const [said, setSaid] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSaid(true), 0);
    return () => clearTimeout(timer);
  }, []);
  return (
    <motion.div
      className="approval-card-bar door-card-bar"
      inert={away}
      style={{ pointerEvents: away ? 'none' : 'auto' }}
      {...outOfTheDoor(still, 8)}
      onAnimationComplete={entered}
    >
      <p role="status">
        {said && `${count} more ${count === 1 ? 'request' : 'requests'} waiting at the door`}
      </p>
      <button ref={review} type="button" className="approval-card-link" onClick={onReview}>
        Review
      </button>
    </motion.div>
  );
}

// The host and port, in pieces that do not break: each label of the host with the dot after it, and
// the last label with the port. Where it is too long for a line, the line breaks between them alone,
// after a dot, and the port never leaves its host.
function Destination({ host, port }: { host: string; port: number }) {
  const labels = host.split(/(?<=\.)(?=.)/);
  return (
    <span className="approval-card-host">
      {labels.map((label, i) => (
        <Fragment key={i}>
          {i > 0 && <wbr />}
          <span className="approval-card-label">
            {i === labels.length - 1 ? `${label}:${port}` : label}
          </span>
        </Fragment>
      ))}
    </span>
  );
}

// The label the backend gives the agent's own program (shellblocks.policy.generate.binary_labels):
// Python, which runs the agent and its Python MCP servers alike.
const AGENT = 'the agent';

// A draft's program as the feed's sentences name it: its label, else its file. A draft that names
// no program is the agent's.
function programOf(card: PendingCard, rule: PendingRule): string {
  const file = rule.binary?.split('/').pop();
  if (rule.binary === null || !file) return AGENT;
  return card.labels[rule.binary] || file;
}

const NAMES = new Intl.ListFormat('en', { type: 'conjunction' });

// What the card says of the other programs that asked for its destination, or null when none did.
// The gateway drafts a rule for each program, and Approve decides the first draft alone. The
// backend puts the agent's own first when it is on the card (shellblocks.server.shell,
// _show_pending), and approving it lets through the commands the agent runs as well, since
// OpenShell matches a rule's programs against the ancestors of the program that connects: such a
// card names the others. A card that another program leads approves that program alone, as it
// says.
function othersOf(card: PendingCard, lead: PendingRule): string | null {
  const own = programOf(card, lead);
  const names = [...new Set(card.rules.map((rule) => programOf(card, rule)))].filter(
    (name) => name !== own,
  );
  if (names.length === 0) return null;
  const n = names.length;
  const asked = `${n} other ${n === 1 ? 'program' : 'programs'} asked for the same host`;
  if (own === AGENT) {
    return (
      `${asked} (${NAMES.format(names)}). Approving the agent also lets the commands it runs ` +
      'through.'
    );
  }
  // The card has said, in a line of its own, which program a yes is for (Request's askedBy): the
  // others are counted after it.
  return `${asked}.`;
}

// The Policy Prover's finding. The CLI prints it after a label of its own: `prover: no new
// findings`.
function findingOf(rule: PendingRule): string {
  return rule.prover?.replace(/^prover:\s*/i, '') || 'no findings';
}

// Whether the Policy Prover found something to weigh: it says `no new findings` when it did not,
// and a draft with no line of its own has none.
function hasFinding(rule: PendingRule): boolean {
  return !/^no (new )?findings\.?$/i.test(findingOf(rule));
}

function ShieldIcon() {
  return (
    <svg className="approval-card-shield" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2.5 4.5 5.5v5.8c0 4.6 3.1 8.6 7.5 10.2 4.4-1.6 7.5-5.6 7.5-10.2V5.5z" />
      <path d="M12 8v5.2M12 16.4v.1" />
    </svg>
  );
}
