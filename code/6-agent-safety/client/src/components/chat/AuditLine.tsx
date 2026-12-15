import type { FeedItem } from '../../api/types';
import { plainly } from '../../content/feedWords';
import { PIECE_ROWS } from '../../content/pieces';
import { toneFor } from '../../content/room';
import { policyOf } from '../../state/outcomes';
import { ChatIcon } from './icons';

// The demo's feed's word for whoever puts a request to the visitor (shellblocks/events.py). The
// visitor never met it: they know the piece as "You at the door", and its lines are headed by
// that name. The lab's own line for the door already is (lab/server/feed.py, AT_THE_DOOR).
const APPROVER = 'Approver';

// A line of the audit log in the chat, between the messages: the camera, then what it recorded,
// in the feed's own plain sentence, its destinations by their names (plainly), never the log's
// line. Whoever spoke leads the sentence, the policy it names first, or the piece's own name for
// the visitor's decisions at the door, in green for what was let through and in red for what
// was refused, and a line that came several times in a row says how many.
export function AuditLine({ item, count }: { item: FeedItem; count: number }) {
  const policy = policyOf(item);
  const head = policy === APPROVER ? PIECE_ROWS.approvals.label : policy;
  // Read plainly whole, then without whoever spoke: the head is theirs, as the feed has it.
  const plain = plainly(item.sentence);
  const said = policy === '' ? plain : plain.slice(policy.length + 1);
  return (
    <div
      className="live-chat-audit"
      data-tone={toneFor(item)}
      title="The audit log: what the camera recorded"
    >
      <ChatIcon name="camera" size={15} />
      <span className="live-chat-audit-words">
        {policy !== '' && <span className="live-chat-audit-head">{head}:</span>}
        {policy !== '' && ' '}
        {said.trim()}
        {count > 1 && <span className="live-chat-audit-count">×{count}</span>}
      </span>
    </div>
  );
}
