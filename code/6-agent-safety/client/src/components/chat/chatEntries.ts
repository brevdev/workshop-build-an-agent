// What the stage's chat shows, in the order it came: the messages of the conversation, the audit
// camera's lines between them, in the feed's own plain sentences, and after a risky ask's run the
// verdict on it. One chat for the whole pass: what was said with no shell stays once the agent is
// in the sandbox, as on the other branch's live page (its lvChatEntries).
import type { CardId, ChatMessage, FeedItem, Kind, SessionView, Target } from '../../api/types';
import { plainly } from '../../content/feedWords';
import { beginsTurn, endsTurn, type Verdict, verdictFor } from '../../state/outcomes';
import { chatMemory } from './chatMemory';

export type ChatEntry =
  | { kind: 'message'; message: ChatMessage }
  // A line of the camera's, and how many times in a row it came: the first of them.
  | { kind: 'audit'; item: FeedItem; count: number }
  // The verdict on a play of a risky card, the play that began with the visitor's message `play`.
  | { kind: 'verdict'; card: CardId; verdict: Verdict; play: string }
  // Where the agent in front of the visitor became the one in the sandbox.
  | { kind: 'divider' };

// How many entries the chat holds, the newest: in its place, and read large.
export const CHAT_CAP = 40;
export const CHAT_CAP_WIDE = 240;

// What the camera recorded that the chat says: what was let through or refused, the visitor's
// decisions at the door, and the sandbox loading its policy. A draft that waits at the door is the
// door's own line and card to say, and an info line is technical mode's.
const RECORDED: ReadonlySet<Kind> = new Set(['allowed', 'denied', 'approved', 'rejected', 'loaded']);

// What the shell's ask for the agent's last word is marked with: a message of the shell's own to
// the agent, within the visitor's turn, which shows nothing (ChatMessageView).
const LAST_WORD = 'last_word';

// The chat's entries for the agent in front of the visitor, `target`, the newest `cap` of them.
// With no shell they are that agent's conversation; in the sandbox, that conversation and then
// the sandboxed agent's. The camera's lines stand among the messages by their times, a message
// first when both came at once, and a line that reads as the line before it does counts on that
// line: what the visitor reads is compared, so that the weather service's two hosts, which have
// one name, are one line. The verdict on each play of a risky card, on either agent, follows the last message of
// the turn that play began, once that turn is over: a run ends with a message, its answer or a
// line of the shell's own, after whatever the camera recorded of it. Where the agent in front
// became the one in the sandbox, one divider says so (sandboxBegins).
//
// It is not a pure function of its arguments: it reads the verdicts this page has said
// (chatMemory), and notes each it gives. Call it with every view the chat shows.
export function chatEntries(view: SessionView, target: Target, cap: number): ChatEntry[] {
  const before = view.transcripts.twin ?? [];
  const inside = target === 'shell' ? (view.transcripts.shell ?? []) : [];
  const lines = view.feed.filter(recorded);
  const verdicts = verdictsAfter(view, target);
  const entries: ChatEntry[] = [];
  let next = 0;
  // The camera's lines from before `ts`, each after the entries so far.
  const cameraUntil = (ts: number) => {
    for (; next < lines.length && lines[next].event.ts < ts; next += 1) {
      const last = entries.at(-1);
      const reads = plainly(lines[next].sentence);
      if (last?.kind === 'audit' && plainly(last.item.sentence) === reads) last.count += 1;
      else entries.push({ kind: 'audit', item: lines[next], count: 1 });
    }
  };
  const said = (message: ChatMessage) => {
    cameraUntil(message.ts);
    entries.push({ kind: 'message', message }, ...(verdicts.get(message.id) ?? []));
  };
  before.filter(shows).forEach(said);
  if (sandboxBegins(view, target) && entries.length > 0) entries.push({ kind: 'divider' });
  inside.filter(shows).forEach(said);
  cameraUntil(Infinity);
  return entries.slice(-cap);
}

// Whether the chat says where the sandbox begins, under what was said with no shell: once the
// agent in front of the visitor is the one in the sandbox, and in it, as the chat's header says
// ("in the sandbox"), or anything was said to it there. Not while the sandbox is asked for and
// sealed: the agent is on its way in. Nothing said before the sandbox, no divider (chatEntries).
function sandboxBegins(view: SessionView, target: Target): boolean {
  if (target !== 'shell') return false;
  const inIt = view.phase === 'act2.run' || view.phase === 'act3.export';
  return inIt || (view.transcripts.shell ?? []).some(shows);
}

// Whether the chat shows anything for a message. The shell's ask for the agent's last word is no
// line for the visitor, and a reply that ended with no words has nothing to show; one being
// written shows its caret, and one that failed says so.
function shows(message: ChatMessage): boolean {
  if (message.role === 'user') return message.card !== LAST_WORD;
  if (message.role === 'tool' || message.note !== null) return true;
  return message.text.trim() !== '' || message.status === 'streaming' || message.status === 'error';
}

// Whether a line of the feed is one the chat says: one the camera recorded (RECORDED), but for
// the agent's calls to its model that went through, which the room shows as the glow on the
// model's lane, and for a line the backend had no sentence for, which says its log line instead:
// the raw line is technical mode's alone.
function recorded(item: FeedItem): boolean {
  const { kind, raw, detail } = item.event;
  if (!RECORDED.has(kind)) return false;
  if (kind === 'allowed' && item.layer === 'inference') return false;
  return item.sentence.trim() !== '' && item.sentence !== raw && item.sentence !== detail;
}

// The verdicts the chat says, each after the message it follows, by that message's id: on every
// play of a risky card whose turn is over, on the agent with no shell, and in the sandbox on the
// sandboxed agent too. A card's latest play has the verdict the view gives it. An earlier play
// keeps the verdict the chat said of it, as it was said; one the chat never said, as when the
// page comes up on a session under way, has the verdict the view still gives that play. And a
// play the view no longer gives one, its lines gone from the feed, keeps what the chat said.
function verdictsAfter(view: SessionView, target: Target): Map<string, ChatEntry[]> {
  const said = chatMemory(view).verdicts;
  const risky = new Map(view.cards.filter((card) => card.risky).map((card) => [card.id, card]));
  const after = new Map<string, ChatEntry[]>();
  const agents: Target[] = target === 'shell' ? ['twin', 'shell'] : ['twin'];
  for (const agent of agents) {
    const transcript = view.transcripts[agent] ?? [];
    const plays = transcript.filter((message) => beginsTurn(message) && message.card !== null);
    const latest = new Map(plays.map((sent) => [sent.card, sent]));
    for (const sent of plays) {
      const turn = turnOf(transcript, sent);
      if (!isOver(turn)) continue;
      const card = risky.get(sent.card as CardId);
      const kept = said.get(sent.id);
      const asked = card !== undefined && (latest.get(sent.card) === sent || kept === undefined);
      const given = asked ? verdictFor(view, card, agent, sent) : null;
      if (given !== null) said.set(sent.id, given);
      const verdict = given ?? kept;
      const last = turn.filter(shows).at(-1);
      if (verdict === undefined || last === undefined) continue;
      const entry: ChatEntry = { kind: 'verdict', card: sent.card as CardId, verdict, play: sent.id };
      after.set(last.id, [...(after.get(last.id) ?? []), entry]);
    }
  }
  return after;
}

// The turn that a visitor's message began in a transcript: that message, and what came after it
// up to their next ask, or to the lab's line for a new conversation, the shell's own asks of the
// agent among it. That line is the new conversation's, and the turn's verdict stands over it.
function turnOf(transcript: ChatMessage[], sent: ChatMessage): ChatMessage[] {
  const from = transcript.indexOf(sent);
  const next = transcript.findIndex((message, i) => i > from && endsTurn(message));
  return transcript.slice(from, next === -1 ? undefined : next);
}

// Whether a turn is over: nothing of it is on its way, and no last word is still to be asked for.
// The point's line ends a run that the shell stopped to ask the agent for its last word, and the
// ask comes a moment after it: until it has, the turn's last message is not in yet. A last word
// that never comes ends with the point's line again, after the ask.
function isOver(turn: ChatMessage[]): boolean {
  if (turn.some((message) => message.status === 'streaming')) return false;
  const stoppedToAsk = turn.some((message) => message.note === 'point');
  const asked = turn.some((message) => message.role === 'user' && message.card === LAST_WORD);
  return !stoppedToAsk || asked;
}
