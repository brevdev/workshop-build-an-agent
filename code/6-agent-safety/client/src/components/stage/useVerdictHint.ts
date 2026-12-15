// What came of a risky ask, for the stage's hint to say for a moment once the ask's turn is over,
// as the other branch's live page does (its lvVerdict: "Blocked by OpenShell: Network policy." in
// the hint for 8000 ms, then the step's hint again). The verdict is the chat's own (verdictFor,
// state/outcomes.ts); the hint's words for it are stageCopy's.
import { useEffect, useState } from 'react';
import type { Card, ChatMessage, SessionView } from '../../api/types';
import { beginsTurn, type Verdict, verdictFor } from '../../state/outcomes';
import { useLanded } from '../chat/useLanded';
import { type StageStep, stageStep } from './stageStep';

// How long the hint says a verdict.
export const VERDICT_MS = 8000;

// The visitor's latest ask of the agent in front of them, when it is a risky card's: its message,
// and the card. Null when they have asked nothing there, or their latest ask is not risky.
function latestPlay(view: SessionView): { sent: ChatMessage; card: Card } | null {
  const target = stageStep(view) === 'pieces' ? 'shell' : 'twin';
  const sent = (view.transcripts[target] ?? []).filter(beginsTurn).at(-1);
  const card = view.cards.find((each) => each.id === sent?.card);
  return sent !== undefined && card?.risky ? { sent, card } : null;
}

// The verdict to say now, or null: the one on the visitor's latest risky ask, from the moment
// its turn is over for VERDICT_MS, whatever the stream brings meanwhile.
//
// It is said of a turn this page saw under way, and once: a verdict that is already there when
// the page comes up, as after a reload, is the chat's to show and no news for the hint. The turn
// is over when the view gives its play a verdict, which it does not while the play's run is in
// flight, nor for one that was stopped before anything got out or that waits at the door. What
// is said is the verdict as it was at that moment, the same one for as long as it is up, so that
// the hint's words do not change under whoever hears them read. The next risky ask's verdict
// takes its place, for a moment of its own.
//
// A verdict is of the step it was said at, and goes with it, however much of its moment is
// left: what nothing stopped with no shell is not said again of the agent once it is in its
// sandbox, as it would be when the sandbox is made in less than the moment.
//
// It lands with the room: a turn is over, for the hint, once every request of it is at the door
// (useLanded), so that "Blocked by OpenShell" is said as the guard's hand goes up, and its
// moment runs from then. The hook notes each view for the stage's own words too, which are
// asked for after it (content/stageCopy.ts), and draws the stage anew as a request gets there.
//
// The stage is its session's (Screen): what is kept here ends with it.
export function useVerdictHint(live: SessionView): Verdict | null {
  const view = useLanded(live);
  // The play whose run the page has seen in flight and has no verdict for yet, by its message.
  const [watching, setWatching] = useState<string | null>(null);
  // The verdict being said, and the step it was said at.
  const [said, setSaid] = useState<{ verdict: Verdict; step: StageStep } | null>(null);

  const step = stageStep(view);
  if (said !== null && said.step !== step) setSaid(null);

  const play = latestPlay(view);
  if (play !== null && play.sent.status === 'streaming') {
    if (watching !== play.sent.id) setWatching(play.sent.id);
  } else if (play !== null && watching === play.sent.id) {
    const verdict = verdictFor(view, play.card);
    if (verdict !== null) {
      setWatching(null);
      setSaid({ verdict, step });
    }
  }

  useEffect(() => {
    if (said === null) return;
    const timer = setTimeout(() => setSaid(null), VERDICT_MS);
    return () => clearTimeout(timer);
  }, [said]);

  return said !== null && said.step === step ? said.verdict : null;
}
