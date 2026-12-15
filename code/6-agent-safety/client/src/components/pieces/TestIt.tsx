import type { Card } from '../../api/types';
import { ChatIcon } from './pieceIcons';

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

type TestItProps = {
  // The ask that shows what the latest piece changed, as the card the session offers the
  // agent in the sandbox, with the words it sends.
  ask: Card;
  // Whether the test is still to try: it is then the panel's lit action.
  lit: boolean;
  // Whether it takes no press now: the agent is answering, an ask is on its way, or the
  // sandbox loads a decision made at the door.
  waits: boolean;
  // Plays the ask on the agent in the sandbox.
  onTest: () => void;
};

// Test it, in the pieces panel: the ask that shows what the latest piece changed, with the
// words it sends. A press plays it. It can be picked up too, and carried onto the room
// (dnd/carry.ts): the hand carries a chip with the ask's short name, and let go on the room
// the ask is played as by a press, once. While it waits it says so (aria-disabled), takes no
// press, and is none to pick up.
export function TestIt({ ask, lit, waits, onTest }: TestItProps) {
  const test = () => {
    if (!waits) onTest();
    return !waits;
  };
  const { setNodeRef, held, grip } = useCarry('ask:test', ask.label, !waits, {
    face: (
      <>
        <ChatIcon />
        {ask.label}
      </>
    ),
    risky: ask.risky,
    drop: test,
  });
  return (
    <button
      ref={setNodeRef}
      type="button"
      className="pieces-test"
      data-lit={lit || undefined}
      data-held={held || undefined}
      // The whole ask, where the row shows three lines of a long one.
      title={`Test it: "${ask.prompt}"`}
      {...grip}
      aria-disabled={waits || undefined}
      onClick={test}
    >
      <ChatIcon />
      <span className="pieces-test-words">Test it: &quot;{ask.prompt}&quot;</span>
    </button>
  );
}
