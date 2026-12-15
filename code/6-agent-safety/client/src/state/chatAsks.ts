// One ask at a time, whoever sends it. The stage has three ways of asking the agent: the chat's
// chips and typed words, Test it in the pieces panel, and a Try it at What can go wrong. The web
// app takes a second ask while the first runs and cancels the first, with no reason shown, so the
// stage sends none while one is on its way: from the press until the session shows the turn it
// began, or its call fails. From then on the turn itself keeps every control waiting, the agent
// answering (useBusy).
//
// The place is the stage's, not a component's: a control that is drawn anew, or another one,
// finds the ask still out. It is its session's: the next session waits for none. And it is let
// go with the last control that waits on it: a page with no control left to ask from, as the
// take-home's, holds no place.
//
// An ask is waited for a time, and no longer (ASK_BOUND_MS): a call that never answers, or a
// turn that the stream never shows, must not keep every control of the stage waiting for good.
// The control whose own call is still out goes on waiting for that call, and says so
// (components/chat/useAsk.ts); the others take a press again.
import { useSyncExternalStore } from 'react';
import type { SessionView, Target } from '../api/types';
import { beginsTurn } from './outcomes';

// An ask on its way: the session it was sent in, the agent it was sent to, and the visitor's
// asks of that agent that the session showed already, by their messages' ids.
export type AskOut = { session: string; target: Target; had: ReadonlySet<string> };

// How long an ask is waited for at most, in ms. The web app shows the visitor's message before
// it answers the call that sent it, once it has stopped a run in flight and made a thread
// (shellblocks/server/chat.py, send): well under a second on the booth's machine, a few on a
// slow one. Ten seconds is several times that. An ask still out by then may yet come, from a
// backend that is slow: the place is free all the same, and an ask sent then stops the first
// one's run, as the web app does with any ask that finds a run in flight. Where the stream is
// down as well, the page has said so 5 s in, over every control (components/ConnectionLost.tsx);
// where the call alone hangs, nothing has told the visitor why: the control that sent it still
// says that it waits, and the others come back.
export const ASK_BOUND_MS = 10_000;

let out: AskOut | null = null;
// The clock on the ask that is out, which frees its place at the bound.
let bound: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();

function set(next: AskOut | null): void {
  out = next;
  if (bound !== null) clearTimeout(bound);
  bound = next === null ? null : setTimeout(() => endAsk(next), ASK_BOUND_MS);
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && out !== null) set(null);
  };
}

// Whether `ask` is still on its way in the session `view` shows: it is that session's, and the
// session shows no ask of the visitor's to its agent that was not there when it was sent.
function waits(view: SessionView, ask: AskOut | null): boolean {
  if (ask === null || ask.session !== view.id) return false;
  const sent = (view.transcripts[ask.target] ?? []).filter(beginsTurn);
  return sent.every((message) => ask.had.has(message.id));
}

// Take the one place for an ask of `target`, as it is sent: the ask, to end should its call fail
// (endAsk), or null when an ask is on its way already, and this one is not to be sent.
export function beginAsk(view: SessionView, target: Target): AskOut | null {
  if (waits(view, out)) return null;
  const sent = (view.transcripts[target] ?? []).filter(beginsTurn);
  const ask: AskOut = { session: view.id, target, had: new Set(sent.map((each) => each.id)) };
  set(ask);
  return ask;
}

// The call of `ask` failed, or the ask was waited for long enough: no turn of it is waited for
// any more, and the place is free. An ask that is no longer the one out, as one sent before a
// reset, ends nothing.
export function endAsk(ask: AskOut): void {
  if (out === ask) set(null);
}

// Whether an ask is on its way in the session `view` shows, sent by any control: for a
// component, which is drawn anew as an ask is sent, as it fails, and at its bound.
export function useAskOut(view: SessionView): boolean {
  return waits(view, useSyncExternalStore(subscribe, () => out));
}

// Let go of any ask on its way. For tests: each starts from a page that has sent none.
export function forgetAsks(): void {
  set(null);
}
