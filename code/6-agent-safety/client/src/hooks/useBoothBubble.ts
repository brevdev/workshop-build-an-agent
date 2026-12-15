import { useState } from 'react';
import type { ChatMessage, ConfigResponse, SessionView, Target } from '../api/types';
import { piecesIn } from '../state/pieces';
import { currentRun } from '../content/items';
import type { Line } from '../state/bubblePace';
import { type EndedRun, endLine, replyLine, type RobotWords, useRobotWords } from './useRobotWords';

// Whether the robot's speech bubble shows at all, over the 3D room and over the flat one: the one
// switch for it. Set it to false and the robot says nothing over either room (bubbleWords), while
// the chat beside the room still shows every word of the agent's. It is on, and the bubble is
// see-through, so that a visitor watches the robot and the tool it stands at through its own
// words (the look is in components/Room3D/BoothWords.css and components/BoothRoom2D/
// BoothRoom2D.css, and bubbleLook.test.ts holds the two alike).
export const SPEECH_BUBBLE_ON = true;

// The robot's words as the rooms are handed them: none with the bubble switched off. The thing
// the robot uses and the model it waits on are told as they were.
export function bubbleWords(said: RobotWords, on: boolean = SPEECH_BUBBLE_ON): RobotWords {
  return on ? said : { ...said, words: null };
}

// What the bubble says of a run that ended with no reply of the agent's: that its model is out of
// reach, where the door denied its call to its model, and of any other failure, that it stopped.
// The other branch's words (live-adapter.js, LV_NO_MODEL and LV_FAILED_BUBBLE).
export const NO_MODEL_WORDS = "I can't reach my model.";
export const FAILED_WORDS = 'Something went wrong, so I stopped.';

// What the bubble by the booth room's robot says, for the agent of `target`: the agent with no
// shell, then the one in the sandbox. It is the 3D room's bubble, at its pace (useRobotWords):
// what each call does, and that the agent is thinking, with no model named, no word of a wait at
// the door and none of its reply. What it says of a run that ended any other way is the booth's
// own. A run of the shell's that ended with the piece's line, the door having denied its call to
// its model before the inference policy is in, says NO_MODEL_WORDS. A run that ended in an error
// says FAILED_WORDS, or NO_MODEL_WORDS in the sandbox while the inference policy is not in, where
// the run may fail before the sandbox's log has said why. The bubble never says an error's own
// words, which are an exception's: the chat shows the shell's line. Each stays up as long as a
// reply does, for a run this screen saw: in flight, or begun after the bubble came up, as a run
// that begins and ends within one view is (seenFrom). With the bubble switched off
// (SPEECH_BUBBLE_ON) it says nothing.
//
// And it says nothing while the agent sleeps: with the sandbox alone round it the agent cannot
// reach its model, and the robot lies asleep in the room (scene/booth/conduct.ts), where a
// bubble that said "Thinking…", or NO_MODEL_WORDS, stood over a robot with its eyes shut. Nor
// does it say anything, later, of a run the agent slept through: a line holds for some seconds,
// and the inference policy may wake the robot within them. In the piece flow that is every
// time NO_MODEL_WORDS would be said, which holds only until the inference policy is in: the
// robot's label says why it sleeps, the chat shows the shell's line, and the request wears the
// door's stamp.
export function useBoothBubble(
  view: SessionView,
  config: ConfigResponse,
  target: Target,
): RobotWords {
  const outOfReach = noModelYet(view, target);
  const messages = useSeenFrom(view.transcripts[target], view.transcripts);
  const said = useRobotWords(messages, config, view.routing[target], (run) =>
    endOfRun(run, outOfReach),
  );
  // The run the agent slept through, by the message that began it: the latest one seen while
  // it slept.
  const [slept, setSlept] = useState<string | null>(null);
  const dozing = asleep(view, target);
  const opener = currentRun(view.transcripts[target])?.opener.id ?? null;
  if (dozing && opener !== null && slept !== opener) setSlept(opener);
  const quiet = dozing || (opener !== null && opener === slept);
  return bubbleWords(said, SPEECH_BUBBLE_ON && !quiet);
}

// Whether the agent of `target` sleeps in the room: the one in the sandbox, while the sandbox
// is in and the inference policy is not, as the room has it (director/boothState.ts, by
// piecesIn).
export function asleep(view: SessionView, target: Target): boolean {
  if (target !== 'shell') return false;
  const pieces = piecesIn(view);
  return pieces.includes('sandbox') && !pieces.includes('inference');
}

// The transcript as the bubble is to read it. The bubble says a run's end only for a run it saw
// in flight (useRobotWords). A run whose message was not there as the bubble came up began
// while the screen watched, though it may be over in the first view that shows it: the bubble
// is shown it in flight once, and then as it is, so that it says its end as of any run it saw.
function useSeenFrom(
  messages: ChatMessage[],
  transcripts: Record<Target, ChatMessage[]>,
): ChatMessage[] {
  // The runs that were there as the bubble came up, of either agent, by their messages.
  const [there] = useState(
    () => new Set(Object.values(transcripts).flatMap((each) => each.map(({ id }) => id))),
  );
  // The run last shown to the bubble in flight.
  const [shown, setShown] = useState<string | null>(null);
  const opener = currentRun(messages)?.opener ?? null;
  if (opener === null || shown === opener.id) return messages;
  const over = opener.status !== 'streaming';
  if (over && there.has(opener.id)) return messages;
  setShown(opener.id);
  if (!over) return messages;
  return messages.map((message) =>
    message === opener ? { ...message, status: 'streaming' as const } : message,
  );
}

// Whether the shell's agent cannot reach its model yet: in the sandbox of the piece flow, before
// the inference policy is in, as the pieces panel and the room have it (piecesIn).
function noModelYet(view: SessionView, target: Target): boolean {
  return (
    target === 'shell' &&
    view.flow === 'asyougo' &&
    view.phase === 'act2.run' &&
    !piecesIn(view).includes('inference')
  );
}

// How a run that is over ended, as the booth's bubble says it: with the piece's line, that the
// agent's model is out of reach; in an error, with no line of the shell's own in its place, that
// it stopped, or that its model is out of reach where it is (`outOfReach`), under the key of the
// piece's line, which may still come and is then said already; done, nothing. A run that the
// shell ended with another line of its own, as the keys beat, or that was cancelled, says nothing.
function endOfRun(run: EndedRun, outOfReach: boolean): Line | null {
  const { opener, after } = run;
  if (after.some((message) => message.note === 'piece')) {
    return endLine(run, 'model', NO_MODEL_WORDS);
  }
  if (opener.status === 'error') {
    // The lab's line of why it failed (note 'error') is the failure itself, not another line.
    if (after.some((message) => message.note !== null && message.note !== 'error')) return null;
    return outOfReach
      ? endLine(run, 'model', NO_MODEL_WORDS)
      : endLine(run, 'failed', FAILED_WORDS);
  }
  return replyLine(run);
}
