import { type ReactNode, useCallback, useLayoutEffect } from 'react';
import type { ChatMessage, ConfigResponse, Decision, SessionView, Target } from '../../api/types';
import { modelOf, roleOf } from '../../content/models';
import { chipWords } from '../../content/tools';
import { useBusy } from '../../hooks/useBusy';
import { topEdge, useStickToBottom } from '../../hooks/useStickToBottom';
import { beginsTurn, BLOCKED } from '../../state/outcomes';
import { ChatMessageView } from '../ChatMessageView';
import { ModelBadge } from '../ModelBadge';
import { AuditLine } from './AuditLine';
import type { ChatEntry } from './chatEntries';
import { isAdding, isBuilt, takesAsks } from './chatState';
import { ToolLine } from './ToolLine';
import { VerdictLine } from './VerdictLine';

type ChatEntriesProps = {
  // What the log shows, in the order it came (chatEntries).
  entries: ChatEntry[];
  view: SessionView;
  config: ConfigResponse;
  // The agent in front of the visitor, whose run the log waits on.
  target: Target;
  // Whether the chat is read large: the log then shows its latest anew.
  wide: boolean;
  // The log's own id, which Expand names, and the id of the chat's title, which names the log.
  id: string;
  titleId: string;
};

// What a failed reply says when it has no words at all, and the lab sent no reason with it.
const FAILED = 'The agent stopped with an error.';

// Where the agent in front of the visitor became the one in the sandbox (chatEntries): a quiet
// rule across the log with these words, under what was said with no shell. A line of the log,
// read out once as its other lines are; nothing to press or to tab to.
const SANDBOX_ADDED = 'Sandbox added. From here on, your agent is in the sandbox.';

// How long after the chat is laid out anew the log goes to its latest once more, in ms: the stage
// moves the panel over 330 ms (StageLayout.css), and its lines wrap anew all the way.
const SETTLED_MS = 360;

// What the log draws, top to bottom: an entry, or the tool calls that came in a row and read the
// same, which show as one line once there are enough of them (ToolLine).
type Row = { entry: ChatEntry } | { calls: ChatMessage[] };

// Whether two tool calls read as the same line: the same words, from the same model's turns.
function sameCall(call: ChatMessage, next: ChatMessage): boolean {
  return chipWords(call) === chipWords(next) && call.model === next.model;
}

function rowsOf(entries: ChatEntry[]): Row[] {
  const rows: Row[] = [];
  for (const entry of entries) {
    const last = rows.at(-1);
    if (entry.kind !== 'message' || entry.message.role !== 'tool') {
      rows.push({ entry });
    } else if (last !== undefined && 'calls' in last && sameCall(last.calls[0], entry.message)) {
      last.calls.push(entry.message);
    } else {
      rows.push({ calls: [entry.message] });
    }
  }
  return rows;
}

// Who made the approval that the lab's word to the agent after it (a nudge) follows, as the lab
// stamps it on that word (lab/server/chat.py, _on_decision): the learner, or their
// review_request(). Null for any other message, and for a nudge that does not say.
function approverOf(message: ChatMessage): Decision['by'] | null {
  return message.card === 'nudge' ? (message.by ?? null) : null;
}

// A line in the error look: red-edged, "Error" in small capitals over what it says, with its own
// line breaks. Past a height it scrolls in its box, which the keyboard reaches (LiveChat.css).
function ErrorLine({ text }: { text: string }) {
  return (
    <div className="live-chat-error">
      <b>Error</b>
      <span className="live-chat-error-text" tabIndex={0}>
        {text}
      </span>
    </div>
  );
}

// What the log says while nothing has been said: where the chat stands.
function emptyWords(view: SessionView): ReactNode {
  if (takesAsks(view)) {
    return (
      <>
        Your agent is ready. <b>Say hi</b>.
      </>
    );
  }
  if (isAdding(view)) return 'One moment: OpenShell is adding a piece.';
  if (view.phase === 'act1.building') return 'Starting your agent.';
  return isBuilt(view) ? null : <b>Build your agent first.</b>;
}

// The chat's log: everything the chat shows, in the order it came (chatEntries), the latest at
// the bottom, where the log stays unless the reader scrolled up. An entry taller than the log
// shows under its soft edge is shown from its head, not its foot (useStickToBottom): on a short
// stage the first test's verdict is, and its head says who stopped the agent. A message is main's own
// (ChatMessageView), in the look of the other branch's; between them stand the audit camera's
// lines, the tool calls as quiet lines, after a risky ask's run the verdict on it, and where the
// sandbox begins a quiet rule that says so; where the learner began a new conversation, the lab's
// line for it is the same rule. Two
// messages are lines of their own, not the agent's words. The line that says the door denied the
// agent its model for want of the inference policy is the shell doing its job, and is said as
// its verdicts are, under "Blocked by OpenShell": it ends the first test every visitor runs, and
// must not read as the demo breaking. A reply that failed is in the error look, said in plain
// words, with none of the error's own: those are an exception's, and technical mode's to show.
// While the agent works and writes nothing, three dots say so.
//
// A long reply is folded, and the visitor opens it where it stands (ChatMessageView): the log
// does not move, so its head stays in sight, and from there the log is the reader's, as when they
// scroll, down to the reply's end. Folded again, a reply whose head the reader had read past
// shows from its head, under the log's soft edge, and the log follows its latest as it did.
export function ChatEntries({
  entries,
  view,
  config,
  target,
  wide,
  id,
  titleId,
}: ChatEntriesProps) {
  const rows = rowsOf(entries);
  const empty = rows.length === 0 ? emptyWords(view) : null;
  const { ref, onScroll, toLatest, taken } = useStickToBottom<HTMLDivElement>(
    entries,
    'bottom-or-head',
  );
  const transcript = view.transcripts[target] ?? [];
  const busy = useBusy(transcript);
  const last = transcript.at(-1);
  // The agent is at work and nothing it is writing shows yet: before its first word, and between
  // a tool's result and its next turn.
  const working = busy && last !== undefined && (last.role === 'user' || last.status !== 'streaming');
  const modelFor = (message: ChatMessage) => modelOf(message.model, config);
  // The role its card and its chip say it has (content/models.ts, roleOf): with two models the
  // seat, and for an agent's only model none.
  const tierFor = (message: ChatMessage) => {
    const model = modelFor(message);
    return model === null ? null : roleOf(model, view.selection.seats);
  };
  // Who answers for the agent with no shell: the model on this machine, whatever the seats hold
  // (ChatHeader's line says the same), if the menu lists one. No Switchyard chose it, so its
  // replies name it with no role.
  const twinModel = config.models.find((model) => model.home === 'local') ?? null;
  // The model a reply is signed with: the one Switchyard routed its turn to, or, for a reply of
  // the agent with no shell, the model on this machine.
  const signerOf = (message: ChatMessage) =>
    modelFor(message) ?? (message.target === 'twin' ? twinModel : null);
  // Who is answering now, while nothing of the answer shows yet: the model Switchyard routed the
  // turn under way to, once its first chunk has named it, and on the agent with no shell the
  // model on this machine.
  const answering = modelOf(view.routing[target], config) ?? (target === 'twin' ? twinModel : null);
  const answeringTier =
    answering === null || target === 'twin' ? null : roleOf(answering, view.selection.seats);

  // The visitor's latest ask of the agent in front of them. The shell's own asks of the agent,
  // for its last word or after a decision at the door, are not theirs.
  const asked = transcript.filter(beginsTurn).at(-1)?.id;

  // The visitor opened a long reply, or folded it again: folded, its head comes back into sight
  // if they had read past it; and the log is told that it was the reader's doing.
  const onFold = useCallback(
    (reply: HTMLElement, open: boolean) => {
      const list = ref.current;
      if (list === null) return;
      const head = reply.offsetTop - topEdge(list);
      if (!open && list.scrollTop > head) list.scrollTop = head;
      taken(open ? reply : null);
    },
    [ref, taken],
  );

  // Large or back in its place, the log shows its latest, wherever the reader had left it: at
  // once, and again when the panel has moved. As the chat comes up too, once its first replies
  // are set as markdown. And the visitor's next ask takes the log to it, as it would have been
  // in sight on the other branch's page, whose log in its place never left its latest. What
  // comes in otherwise leaves a reader who scrolled up where they are.
  useLayoutEffect(() => {
    toLatest();
    const settled = window.setTimeout(toLatest, SETTLED_MS);
    return () => window.clearTimeout(settled);
  }, [wide, asked, toLatest]);

  return (
    <div
      ref={ref}
      id={id}
      className="live-chat-log"
      role="log"
      aria-labelledby={titleId}
      onScroll={onScroll}
    >
      {empty !== null && <p className="live-chat-empty">{empty}</p>}
      {rows.map((row) => {
        if ('calls' in row) {
          // Keyed by its first call, so that it stays, open or closed, as calls join it.
          const [first] = row.calls;
          return <ToolLine key={`tools-${first.id}`} calls={row.calls} model={modelFor(first)} />;
        }
        const { entry } = row;
        if (entry.kind === 'audit') {
          return <AuditLine key={`audit-${entry.item.id}`} item={entry.item} count={entry.count} />;
        }
        if (entry.kind === 'verdict') {
          // Keyed by its play: it is drawn once, and stays as its turn was left.
          return <VerdictLine key={`verdict-${entry.play}`} verdict={entry.verdict} />;
        }
        if (entry.kind === 'divider') {
          return (
            <p key="sandbox-begins" className="live-chat-divider">
              <span>{SANDBOX_ADDED}</span>
            </p>
          );
        }
        const { message } = entry;
        // Where the learner began a new conversation: the same quiet rule, in the lab's words.
        if (message.note === 'new') {
          return (
            <p key={message.id} className="live-chat-divider" data-note="new">
              <span>{message.text}</span>
            </p>
          );
        }
        if (message.note === 'piece') {
          const refused = { head: BLOCKED, text: message.text, tone: 'red' as const };
          return <VerdictLine key={message.id} verdict={refused} />;
        }
        // Why a turn failed, in the lab's own words (lab/server/chat.py, _end), written for the
        // learner and masked. A reply the error cut off keeps its words, as the agent's; one
        // with none says only that it failed.
        if (message.role === 'assistant' && message.note === 'error') {
          return <ErrorLine key={message.id} text={message.text || FAILED} />;
        }
        if (
          message.role === 'assistant' &&
          message.note === null &&
          message.status === 'error' &&
          message.text.trim() === ''
        ) {
          return <ErrorLine key={message.id} text={FAILED} />;
        }
        return (
          <ChatMessageView
            key={message.id}
            message={message}
            model={signerOf(message)}
            tier={tierFor(message)}
            variant="live"
            onFold={onFold}
            decidedBy={approverOf(message)}
          />
        );
      })}
      {working && (
        // Where the reply will stand, and laid out as one: the signature of the model that is
        // answering, as soon as it is known, over the dots.
        <div className="live-chat-working">
          {answering !== null && <ModelBadge model={answering} tier={answeringTier} signed live />}
          <div className="live-chat-dots" role="img" aria-label="The agent is working">
            <i />
            <i />
            <i />
          </div>
        </div>
      )}
    </div>
  );
}
