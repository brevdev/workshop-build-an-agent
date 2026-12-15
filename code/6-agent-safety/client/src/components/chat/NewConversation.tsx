import { useState } from 'react';

// What the button says while its own press is on its way.
const ONE_MOMENT = 'One moment';

type NewConversationProps = {
  // Why it takes no press now, said on hover, or null when it takes one.
  waits: string | null;
  // Begin a new conversation with the agent in front of the learner, and answer whether the lab
  // took it.
  onNew: () => Promise<boolean>;
};

// "New conversation", in the chat's head, under Expand: the agent in front of the learner forgets
// what was said to it (POST api/chat/new), and the lab puts its line into the chat where the old
// conversation ended (ChatEntries). Nothing is lost that the page cannot still show, as what was
// said stays over that line: a press asks no question first.
//
// It waits, and says why (`waits`), while no conversation has begun since the last new one,
// while the agent answers, and while the chat takes no ask; and while its own press is on its
// way. As the chat's other controls do, it says so (aria-disabled, with the reason on hover) and
// is not disabled: it keeps the focus it was pressed with, and is still said to whoever cannot
// see it. A button that its own handler runs: the lab's frame submits no form.
export function NewConversation({ waits, onNew }: NewConversationProps) {
  const [out, setOut] = useState(false);
  const why = out ? ONE_MOMENT : waits;
  const press = async () => {
    if (why !== null) return;
    setOut(true);
    try {
      await onNew();
    } finally {
      setOut(false);
    }
  };
  return (
    <button
      type="button"
      className="live-chat-new"
      aria-disabled={why !== null || undefined}
      title={why ?? undefined}
      onClick={() => void press()}
    >
      New conversation
    </button>
  );
}
