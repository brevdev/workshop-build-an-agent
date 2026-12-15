// The way a control of the stage asks the agent: the chat's chips and typed words, Test it in the
// pieces panel, and a Try it at What can go wrong all send through here, so that the stage sends
// one ask at a time whichever of them is pressed (state/chatAsks.ts).
//
// And the asks wait with the words: while a request is on its way to the door, the stage's words
// are held until it gets there (useLanded), the log saying that the agent is at work; no control
// asks meanwhile, so that none is live beside those words, and no second ask is answered, and
// judged, before the first one's words are said. With calm motion, and in the flat room, nothing
// is held, and nothing waits.
import { api } from '../../api/client';
import type { CardId, SessionView, Target } from '../../api/types';
import { useApiAction } from '../../hooks/useApiAction';
import { beginAsk, endAsk, useAskOut } from '../../state/chatAsks';
import { useLanded } from './useLanded';

export type Ask = {
  // Whether this control takes no press for an ask now: an ask is on its way, sent here or by
  // any other control of the stage, from the press until the session shows its turn, its call
  // fails, or it has been waited for long enough (state/chatAsks.ts, ASK_BOUND_MS); or the
  // words of a request on its way to the door are held; or the call this control itself sent
  // is still out, though the stage waits for its ask no longer.
  out: boolean;
  // Send a card's ask, or typed words, to the agent `target`, unless none is to be sent now. It
  // answers whether the web app took it: a refusal is a notice, as any call's (useApiAction).
  send: (ask: { card: CardId } | { text: string }) => Promise<boolean>;
};

// A call that never answers is waited for a time, and then the stage's other controls ask again
// (ASK_BOUND_MS). Not the one that sent it: its calls go one at a time (useApiAction), so while
// that call is out a press on it would send nothing. It goes on saying that it waits, until its
// call is answered or fails, rather than look live and swallow the press.
export function useAsk(view: SessionView, target: Target): Ask {
  const { run, busy } = useApiAction();
  const asked = useAskOut(view);
  // The hook draws this control anew as the request lands, and its press is live again.
  const held = useLanded(view) !== view;
  const send: Ask['send'] = async (ask) => {
    if (held) return false;
    const mine = beginAsk(view, target);
    if (mine === null) return false;
    const taken = await run(() => api.chat({ target, ...ask }));
    if (!taken) endAsk(mine);
    return taken;
  };
  return { out: asked || held || busy, send };
}
