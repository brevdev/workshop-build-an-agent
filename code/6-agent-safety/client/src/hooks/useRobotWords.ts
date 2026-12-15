import { useEffect, useEffectEvent, useState } from 'react';
import type { ChatMessage, ConfigResponse, ItemId, MenuModel } from '../api/types';
import { callWords, currentCall, currentRun, itemFor } from '../content/items';
import { modelOf } from '../content/models';
import {
  IDLE_PACE,
  type Line,
  litOf,
  nextChange,
  type Pace,
  pace,
  taggedOf,
  thinkingLine,
  wordsOf,
} from '../state/bubblePace';

// What the robot says, the object it is using as it says it, and the model whose line it is.
export type RobotWords = { words: string | null; item: ItemId | null; model: MenuModel | null };

// A run that is over, as the transcript has it: the message that began it, and those after it.
export type EndedRun = { messages: ChatMessage[]; opener: ChatMessage; after: ChatMessage[] };

// What a bubble says of a run that is over: a line, which stays up as its kind does, or nothing.
// It is asked only of a run the screen saw in flight.
export type EndOfRun = (run: EndedRun) => Line | null;

// What the bubble by the robot says, for a transcript, at a pace a visitor can read
// (state/bubblePace.ts): what each call does, held up for a moment after the call, which the real
// agent finishes in some 50 ms; "Thinking…" while the agent waits on its model; and once the run
// is over, what `endOfRun` says of it, which is each room's own: how it ended, where it ended in
// a stop. A new run clears the bubble at once. A run this screen never saw in flight, as one over
// before the screen came up, has nothing to say: when it ended is not known here. The object in
// use lights while its call's words show, and the model of a call, from the menu, is the line's.
//
// The bubble is the room's one piece of routine words (components/Room3D/routine.ts), and it
// does not say again what the page says elsewhere at that moment:
// - not the model Switchyard routed the turn to (`routed`, the view's routing, which the bubble
//   is still handed and no longer reads): the model's own place in the room lights for it;
// - nothing of a run that the shell held at the door, for as long as it waits there: the door's
//   card says that a request waits, and the request wears the door's stamp;
// - not the agent's reply, which the chat shows whole as it comes (replyLine).
export function useRobotWords(
  messages: ChatMessage[],
  config: ConfigResponse,
  _routed: string | null,
  endOfRun: EndOfRun,
): RobotWords {
  const opener = currentRun(messages)?.opener ?? null;
  // The run this screen saw in flight, whose end it may say.
  const [sawInFlight, setSawInFlight] = useState<string | null>(null);
  if (opener?.status === 'streaming' && sawInFlight !== opener.id) setSawInFlight(opener.id);

  const run = opener?.id ?? null;
  const line = lineNow(messages, config, opener, sawInFlight, endOfRun);
  const lineKey = line?.key ?? null;
  // The line's model, which its message may name only after its words came in.
  const lineModel = line?.model ?? null;
  const thinking =
    opener?.status === 'streaming' && currentCall(messages) === null ? thinkingLine() : null;
  const thinkingKey = thinking?.key ?? null;

  // The pace, stepped to the clock at each news from the transcript and as a line's time runs out,
  // with the transcript as the screen last drew it.
  const [kept, setKept] = useState<Pace>(IDLE_PACE);
  const step = useEffectEvent(() => {
    setKept((p) => pace(p, { run, line, thinking }, Date.now()));
  });
  useEffect(() => step(), [run, lineKey, lineModel, thinkingKey]);
  useEffect(() => {
    const due = nextChange(kept);
    if (due === null) return;
    const timer = setTimeout(step, Math.max(0, due - Date.now()));
    return () => clearTimeout(timer);
  }, [kept]);

  return { words: wordsOf(kept), item: litOf(kept), model: modelOf(taggedOf(kept), config) };
}

// The line the transcript has for the bubble now: the call under way, if its words say anything;
// and of a run that is over, which the screen saw in flight, what `endOfRun` says; else none. A
// run that the shell has held at the door, which its door's line says, has none for as long as
// it waits there. A call carries its message's model.
function lineNow(
  messages: ChatMessage[],
  config: ConfigResponse,
  opener: ChatMessage | null,
  sawInFlight: string | null,
  endOfRun: EndOfRun,
): Line | null {
  if (opener === null) return null;
  if (opener.status === 'streaming') {
    const call = currentCall(messages);
    const words = call === null ? null : callWords(call, config.destinations);
    if (call === null || words === null) return null;
    return { key: call.id, words, kind: 'call', item: itemFor(call), model: call.model };
  }
  const after = currentRun(messages)?.after ?? [];
  if (after.some((message) => message.note === 'door')) return null;
  if (sawInFlight !== opener.id) return null;
  return endOfRun({ messages, opener, after });
}

// A line said of a run that is over, in the place of its reply, and for as long: `words`, under
// `key`, which says it once.
export function endLine(run: EndedRun, key: string, words: string): Line {
  return { key: `${run.opener.id}:${key}`, words, kind: 'reply', item: null, model: null };
}

// What every bubble says of a run that ended done, or any other way with nothing of its own to
// say: nothing. It said the first sentence of the agent's reply, for eight seconds, over the
// robot; the chat shows the reply whole as it comes, and the room does not repeat it.
export const replyLine: EndOfRun = () => null;
