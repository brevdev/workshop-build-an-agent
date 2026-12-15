import { useEffect, useId, useRef } from 'react';
import {
  PIECES,
  type Card,
  type ConfigResponse,
  type ContentResponse,
  type PieceName,
  type SessionView,
} from '../../api/types';
import { PIECE_ROWS } from '../../content/pieces';
import { TRY_IT } from '../../content/risks';
import { answeringIn } from '../../hooks/useBusy';
import { riskyOutcome } from '../../state/outcomes';
import { useAsk } from '../chat/useAsk';
import { ArrowIcon, PieceIcon } from './icons';
import { RiskCard } from './RiskCard';
import { SandboxWhy } from './SandboxWhy';
import { useAddSandbox } from './useAddSandbox';
import './RisksPanel.css';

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

export type RisksPanelProps = {
  view: SessionView;
  config: ConfigResponse;
  content: ContentResponse;
};

// Why a Try it and Add the sandbox take no press, as each says it while it waits: the agent
// answers a try, or an ask is on its way to it; or the sandbox was asked for, and is being made.
const ANSWERING = 'Your agent is answering';
const BEING_ADDED = 'The sandbox is being added';

// How long Add the sandbox takes no press once the panel has come.
const SEEN_MS = 1000;

// The ask that a piece's Try it plays: the piece's own (TRY_IT), where it is among the cards the
// agent with no shell can play.
function askOf(view: SessionView, piece: PieceName): Card | null {
  const id = TRY_IT[piece];
  return view.cards.find((card) => card.id === id && card.twin_ok) ?? null;
}

// The stage's left panel at What can go wrong, the step between meeting the agent and adding the
// sandbox: one card per piece of the shell to come, in the pieces' order, each with what can go
// wrong without the piece and, where the agent with no shell has the piece's risky ask, a Try it
// that plays the ask on the visitor's own agent. What the try does shows in the chat and in the
// room; the card says how it went, read from the session each time. A card holds no more than
// that: no real case of its risk is on the page (RiskCard). Then Add the sandbox, which begins
// the shell and asks for the sandbox to be made (useAddSandbox, which the technical dock's step
// chip stands on too).
//
// Nothing can be tried, and the sandbox cannot be added, while the agent answers or an ask is on
// its way, a try of the panel's own or one sent from the chat: the stage sends one ask at a time
// (useAsk). A control that waits says so, and why (aria-disabled, with its reason for its
// description and on hover), and takes no press; none is disabled, so each keeps the focus it
// was pressed with and is still said to whoever cannot see it. The stage draws the panel round
// all this (StageLayout.css, .stage-left) and scrolls it on a short screen; Add the sandbox
// stays in view at its foot.
//
// The panel comes as the agent is built, with no press, and on a screen 768 px tall or less Add
// the sandbox stands on the very spot where Build the agent was pressed a moment before. A
// second click there, meant for the build, would add the sandbox before the visitor had seen a
// card. So the button takes no press for the panel's first second (SEEN_MS), and never the
// second click of a double click. It looks as it does all the while: nothing is said to be
// waiting, and nothing dims. Only the button is held so: the technical dock's chip and the
// presenter's skip press through useAddSandbox themselves, at once.
//
// Add the sandbox can be picked up too, and carried onto the room, as each Try it can
// (dnd/carry.ts): the hand carries a chip with the piece's name, and let go on the room the
// sandbox is added as by a press, once, under the same hold of the panel's first second. Let go
// anywhere else the chip floats back, and nothing is added. While it waits it is none to pick up.
export function RisksPanel({ view, content }: RisksPanelProps) {
  const heading = useId();
  const asking = useAsk(view, 'twin');
  // Add the sandbox: the press, whether it takes one now, and why the sandbox was not added, the
  // last time it was asked for, as the line by the button says it: in a visitor's words. The
  // web app's own are technical mode's, and in technical mode the dock stands in this panel's
  // place.
  const sandbox = useAddSandbox(view, content);
  const { plainly } = sandbox;
  // Nothing is tried and the sandbox is not added while the agent answers, the sandbox is asked
  // for, or an ask is on its way, from here or from the chat; and why, for the controls to say.
  const busy = !sandbox.ready || asking.out;
  const answering = asking.out || answeringIn(view.transcripts.twin ?? []);
  const waits = !busy ? null : answering ? ANSWERING : BEING_ADDED;
  // Whether the panel has been up for its first second: Add the sandbox takes a press from then.
  const seen = useRef(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      seen.current = true;
    }, SEEN_MS);
    return () => clearTimeout(timer);
  }, []);

  // The press of Add the sandbox, which answers whether the sandbox was asked for.
  const addIt = () => {
    const takes = waits === null && seen.current;
    if (takes) sandbox.add();
    return takes;
  };
  const piece = PIECE_ROWS.sandbox.label;
  const { setNodeRef, held, grip } = useCarry('piece:sandbox', piece, waits === null, {
    face: (
      <>
        <PieceIcon piece="sandbox" />
        {piece}
      </>
    ),
    drop: addIt,
  });

  return (
    <section className="risks-panel" aria-labelledby={heading}>
      <h2 id={heading} className="risks-kicker">
        Before the sandbox
      </h2>
      <ul className="risks-cards">
        {PIECES.map((piece) => {
          const ask = askOf(view, piece);
          return (
            <RiskCard
              key={piece}
              piece={piece}
              ask={ask}
              outcome={ask && riskyOutcome(view, ask)}
              waits={waits}
              onTry={(card) => void asking.send({ card })}
            />
          );
        })}
      </ul>
      <div className="risks-foot">
        {plainly !== null && <SandboxWhy failure={plainly} className="risks-why" />}
        <button
          ref={setNodeRef}
          type="button"
          className="risks-add"
          data-held={held || undefined}
          {...grip}
          aria-disabled={waits !== null || undefined}
          title={waits ?? undefined}
          onClick={(event) => {
            if (event.detail <= 1) addIt();
          }}
        >
          <PieceIcon piece="sandbox" />
          Add the sandbox
          <ArrowIcon />
        </button>
      </div>
    </section>
  );
}
