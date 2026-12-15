import type { ComponentProps } from 'react';
import { ApprovalCard } from '../ApprovalCard';
import './DoorCard.css';

export type DoorCardProps = ComponentProps<typeof ApprovalCard>;

// The card by the door of the booth's room: a request from the agent to a host no rule covers
// waits there, and the visitor approves or rejects it. It is the approval card, with all it does:
// the stack of the requests that wait, each said in turn with Next, the line of those the visitor
// did not ask for with Review, the reasons for a no, the wait while the sandbox loads a yes, the
// gateway's note or what the Policy Prover found, and the other programs that asked. Its look is
// the door's, in the other branch's type and colours (DoorCard.css), with the words that go with
// it: "Your agent wants to reach GitHub", the address under it, "No rule covers this host. Let it
// through?", and under the two buttons what a yes does. Where a program other than the agent's
// own asked, it says which, and that a yes is for it alone.
//
// With no request to show it draws nothing at all.
export function DoorCard(props: DoorCardProps) {
  return <ApprovalCard {...props} />;
}
