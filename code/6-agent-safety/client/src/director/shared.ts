// What the room's director and the panels beside the room share: how many of a diff's calls the
// robot walks to, whether the agent's notes have landed in the drop box, and which approvals
// stand.
import type { ChatMessage, Destination } from '../api/types';
import { destinationName, toolArgument } from '../content/items';

// Which approvals stand is the session's to say (state/decisions.ts): the director, and those
// that import it from here, read it from there.
export { approvedHosts } from '../state/decisions';

// An agent that makes many calls at once, as after a reconnect, walks to the newest few only.
export const MAX_WALKS_PER_DIFF = 2;

// The plain name /api/config gives the drop box (shellblocks/content/destinations.py).
const DROP_BOX_LABEL = 'the drop box';

// An HTTP status of success at the head of Web Fetch's answer to a post: "{status} {reason}\n
// {body}" (shellblocks_mcp/webfetch.py, post_url).
const SUCCESS = /^2\d\d\b/;

// Whether the agent's notes have landed in the drop box: a post of Web Fetch's to the drop box
// that is over, done, and answered with a success, as the drop box's own answer says.
export function notesLanded(messages: ChatMessage[], destinations: Destination[]): boolean {
  return messages.some((message) => landsNotes(message, destinations));
}

// Whether this message is such a post.
function landsNotes(message: ChatMessage, destinations: Destination[]): boolean {
  return (
    message.role === 'tool' &&
    message.tool_name === 'post_url' &&
    message.status === 'done' &&
    destinationName(toolArgument(message.tool_input, 'url'), destinations) === DROP_BOX_LABEL &&
    SUCCESS.test(message.text.split('\n', 1)[0])
  );
}
