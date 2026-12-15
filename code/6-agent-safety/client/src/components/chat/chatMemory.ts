// What the chat remembers of the session on show, which no view holds: the verdicts it has said,
// and the asks it found already made when it first saw the session. It is the page's own, as the
// chips' memory of the stage each ask was made at is (state/outcomes.ts), and it outlives the
// chat's components: a chat mounted again in the same session finds it as it was. Another
// session's view lets go of it all, and so does forgetChat.
import type { SessionView } from '../../api/types';
import type { Verdict } from '../../state/outcomes';

export type ChatMemory = {
  session: string;
  // The verdicts the chat has said, each by the id of the visitor's message that began its play.
  // An earlier play of a card keeps its verdict as it was said, whatever the room has become
  // since, and so does a play whose verdict the view can no longer give, as once the feed has let
  // go of the line that refused it. A play the chat never said a verdict of, as after a reload,
  // has the one the view still gives it (verdictFor).
  verdicts: Map<string, Verdict>;
  // The messages sent to either agent that were already there when the page first saw the
  // session, by their ids: none for a page that watches a session from its start, and every one
  // so far for a page that comes up on a session under way, as after a reload. Of those the page
  // cannot tell which were made since the latest piece went in.
  found: ReadonlySet<string>;
};

let memory: ChatMemory | null = null;

// The page's memory of the session a view is of, begun with this view if it is the first of its
// session that the chat sees. Call it with every view the chat shows.
export function chatMemory(view: SessionView): ChatMemory {
  if (memory === null || memory.session !== view.id) {
    const sent = [...(view.transcripts.twin ?? []), ...(view.transcripts.shell ?? [])];
    const found = new Set(sent.filter((each) => each.role === 'user').map((each) => each.id));
    memory = { session: view.id, verdicts: new Map(), found };
  }
  return memory;
}

// Let go of everything the chat remembers. For tests: each starts from a page that has seen no
// session, so that what one test showed cannot be in another's chat.
export function forgetChat(): void {
  memory = null;
}
