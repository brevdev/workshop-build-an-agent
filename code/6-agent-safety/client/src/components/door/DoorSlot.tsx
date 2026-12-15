import type { SessionView } from '../../api/types';
import { DoorCard } from './DoorCard';
import type { DoorDecision } from './useDoorDecision';

export type DoorSlotProps = {
  view: SessionView;
  // The visitor's decision, which whoever mounts the room holds (useDoorDecision).
  decision: DoorDecision;
};

// What the stage hands its room to place by the door: the card of a request that waits there for
// the visitor's yes or no, and nothing when none waits. The card's layer on the stage is
// --stage-layer-door (StageLayout.css): over the technical dock, under the chat read large. If it
// is drawn through a portal, the portal carries .stage-portal (StageScreen.css).
//
// The requests are the session's (`pending`), and the visitor's decision goes to the web app: a
// yes for the draft on show, or a no with its reason. While a decision is on its way no other can
// be made, and while the sandbox loads an approved rule (its step is "reloading") the card
// approved here waits for it. A decision the web app refuses says why in a notice, and can be
// made again. The decision is the stage's, not the slot's: the room may draw the slot anew, as
// when it falls back from 3D to flat, and the card it then draws is held as the last one was.
//
// While nothing waits it draws nothing at all, no element of its own either: the room reads from
// the page whether a card is there.
export function DoorSlot({ view, decision }: DoorSlotProps) {
  if (view.pending.length === 0) return null;
  return (
    <DoorCard
      cards={view.pending}
      reloading={view.sandbox.step === 'reloading'}
      busy={decision.busy}
      onApprove={decision.approve}
      onReject={decision.reject}
    />
  );
}
