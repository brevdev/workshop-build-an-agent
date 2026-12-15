// Where the chat stands, read from the session's view alone: whether there is an agent to chat
// with, whether the room is at work on the sandbox or on a piece, and whether an ask can go to the
// agent now, as a chip's or as typed words. The rules are the other branch's live page's (its
// lvBuilt, st.adding, lvChatOpen and lvTyping).
import type { ChatMessage, Phase, SessionView } from '../../api/types';

// The phases before there is an agent: the builder, and the agent starting.
const NOT_BUILT: ReadonlySet<Phase> = new Set(['idle', 'reset', 'act1.tools', 'act1.building']);

// Whether the agent is built: from the moment it answers with no shell, to the end.
export function isBuilt(view: SessionView): boolean {
  return !NOT_BUILT.has(view.phase);
}

// Whether the agent is on its way into the sandbox: the sandbox is being made. Where the
// sandbox is asked for and not being made, nothing is on its way, and the pieces panel offers to
// add it: between the step's beginning and the seal, for good should the seal's call fail, and
// once a sandbox failed to come up. One that failed while it was made is on no way either, as
// it is torn down.
export function isMovingIn(view: SessionView): boolean {
  const failed = view.sandbox.status === 'failed' || view.sandbox.piece?.status === 'failed';
  return view.phase === 'act2.sealing' && !failed;
}

// Whether the room is at work on what the visitor asked for: the sandbox, or a piece of it.
export function isAdding(view: SessionView): boolean {
  return isMovingIn(view) || view.sandbox.piece?.status === 'applying';
}

// Whether the sandbox is loading something, which the chat waits a moment for: a piece, or its
// policy with a decision made at the door.
export function isSettling(view: SessionView): boolean {
  return isAdding(view) || view.sandbox.step === 'reloading';
}

// Whether an ask can go to the agent in front of the visitor now: it answers with no shell, or in
// the sandbox, and the sandbox is loading nothing. The word to the agent after a decision at the
// door would cancel a run started while the sandbox loads it.
export function takesAsks(view: SessionView): boolean {
  const answers = view.phase === 'act1.unshielded' || view.phase === 'act2.run';
  return answers && !isSettling(view);
}

// Why no ask can go to the agent in front of the visitor now, as the session alone says it, in a
// few words, for a control that waits to say; null when one can (takesAsks). The room at work
// and the agent not built yet are said as the log says them while it is empty (ChatEntries).
export function whyNoAsk(view: SessionView): string | null {
  if (takesAsks(view)) return null;
  if (isAdding(view)) return 'OpenShell is adding a piece';
  if (view.sandbox.step === 'reloading') return 'The sandbox is loading your decision';
  if (view.phase === 'act1.building') return 'Your agent is starting';
  if (!isBuilt(view)) return 'Build your agent first';
  // The sandbox was asked for and is not being made: the pieces panel offers to add it.
  if (view.phase === 'act2.build') return 'Add Sandbox first';
  return 'The chat takes no ask right now';
}

// Whether a conversation with an agent has begun, by its transcript: something was said to it
// since the lab's line for the last new conversation (note 'new'), or at all when there is none.
// Until then a new conversation has nothing to begin again: the lab would change nothing.
export function conversationBegun(messages: ChatMessage[]): boolean {
  let begun = false;
  for (const message of messages) {
    if (message.note === 'new') begun = false;
    else if (message.role === 'user') begun = true;
  }
  return begun;
}

// Whether the agent in front of the visitor takes typed words: in the sandbox always, and with
// no shell from the moment it is built, as every session starts (free_text_unlocked), until the
// presenter locks typing there. Locked, the agent with no shell takes the chips alone.
export function takesTyping(view: SessionView): boolean {
  if (!takesAsks(view)) return false;
  return view.phase === 'act2.run' || view.free_text_unlocked;
}
