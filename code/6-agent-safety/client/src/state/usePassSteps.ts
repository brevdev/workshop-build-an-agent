// The steps of the pass, each with the press that takes it now, for whoever offers them: the
// technical dock's chips (technical/StepChips.tsx). The demo's presenter's menu offered them
// too, through state/stagePass.ts, where StagePass still leaves them; that menu is not in this
// client.
//
// Where it is called: in one place, StagePass (components/stage/StagePass.tsx), which the stage
// mounts once round everything it draws. Nowhere else. And it is to be called once: each
// call keeps its own word on the calls it has out, so two of them would not know of each other's
// presses, and a step pressed through one would still take a press through the other. Whoever
// offers the steps is handed that one answer: the dock by the stage, as its `pass`. While no
// stage is up there are no steps to take.
//
// Which steps there are, how each stands, and which one the session lets be taken is passSteps's,
// read from the view. Whether a press is taken now, and what it does, is the panels' own: each
// step stands on the hook its panel's button stands on (the risks' useAddSandbox, the pieces'
// useAddPiece and useTakeHome), so that a step takes a press here exactly when that button would,
// and does what it would do. A step takes a press only when both say so, and that is written
// here, once.
//
// Build the agent takes no press here: the demo's builder, which held the build, its one change
// at a time and Switchyard, is not in this client, whose sessions start with the agent built.
//
// It is up across the steps, for as long as the stage is, where each panel leaves as its step
// ends. So Add the sandbox, pressed here at What can go wrong, holds the sandbox's step until its
// two calls are answered, through the moment in which the session is already the pieces' and
// their own Add the sandbox would ask for the seal a second time. And what a hook keeps of a step
// once taken, it keeps for as long as the session is at that step: back at it, the step takes a
// press again.
//
// The panels' own buttons stand on hooks of their own, beside this one: a panel and this do not
// know of each other's calls. A step asked for twice so, as from two tabs, is the web app's to
// refuse, and the session shows where it is.
import {
  PIECES,
  type ConfigResponse,
  type ContentResponse,
  type PieceName,
  type SessionView,
} from '../api/types';
import { useAddPiece, useTakeHome } from '../components/pieces/pieceActions';
import { answering, piecesIn, rowState } from '../components/pieces/pieceState';
import { useAddSandbox } from '../components/risks/useAddSandbox';
import { stageStep } from '../components/stage/stageStep';
import { PIECE_ROWS } from '../content/pieces';
import { useBusy } from '../hooks/useBusy';
import { type PassChip, passSteps } from './passSteps';

export type PassStep = {
  // The step as the session's view has it: which it is, its button's words, how it stands, and
  // whether the session lets it be taken (passSteps).
  chip: PassChip;
  // The press that takes the step now, or null when it takes none. This is what to ask before
  // offering a press, and what to call for one: `chip.live` alone is not enough.
  press: (() => void) | null;
  // What there is to say of the step beside its words, in plain words: for one that takes no
  // press, why; for the one that does, why its last press came to nothing, when it did; else ''.
  says: string;
};

export type PassSteps = {
  // The steps, in the pass's order. At most one takes a press.
  steps: PassStep[];
  // Why the sandbox was not added, the last time it was asked for here at What can go wrong, in
  // the risks panel's words, for as long as that stands (useAddSandbox); null otherwise.
  failure: string | null;
};

const ANSWERING = 'Your agent is answering';

// A step that takes no press, and why.
function waits(says: string): Pick<PassStep, 'press' | 'says'> {
  return { press: null, says };
}

// The steps for a session. The kiosk's setup and content as the page loaded them are still
// handed in, and read by nothing now: the demo's build step read the one, and its seal the
// blocks of the other, where the lab makes the sandbox from room.py.
export function usePassSteps(
  view: SessionView,
  _config: ConfigResponse,
  _content: ContentResponse,
): PassSteps {
  // Switchyard is never brought in: that was the demo's builder's.
  const routerIn = false;
  const sandbox = useAddSandbox(view);
  const adding = useAddPiece(view);
  const home = useTakeHome(view);
  // For the words alone: whether a step is taken is the hooks' to say.
  const twinAnswers = useBusy(view.transcripts.twin ?? []);

  const step = stageStep(view);
  const inNow = piecesIn(view);
  // The piece whose turn it is: the first that is not in.
  const turn = PIECES.find((each) => !inNow.includes(each));

  const pieceStep = (piece: PieceName, live: boolean) => {
    if (step === 'risks') {
      if (piece !== 'sandbox') return waits(`${PIECE_ROWS.sandbox.button} first`);
      // Taking a press, it says why the last one came to nothing, when it did.
      if (live && sandbox.ready) return { press: sandbox.add, says: sandbox.failure ?? '' };
      return waits(twinAnswers ? ANSWERING : 'Being added');
    }
    if (inNow.includes(piece)) return waits('Already in');
    if (turn !== undefined && piece !== turn) return waits(`${PIECE_ROWS[turn].button} first`);
    // The sandbox asked for from What can go wrong, here, with its two calls still out.
    const asked = piece === 'sandbox' && sandbox.calling;
    if (live && adding.pressable === piece && !asked) {
      return { press: () => adding.add(piece), says: '' };
    }
    const row = rowState(view, piece).kind;
    if (row === 'waiting') return waits('Waiting for the sandbox');
    return waits(row !== 'applying' && answering(view) ? ANSWERING : 'Being added');
  };

  const stepOf = ({ id, live }: PassChip) => {
    switch (id) {
      case 'build':
        // The demo's builder took this step; this client has none, so it takes no press. While
        // the session says the agent is starting, the chip says so, as the demo's did.
        if (view.phase === 'act1.building') return waits('Your agent is starting');
        return waits('');
      case 'home':
        if (live && home.ready) return { press: home.take, says: '' };
        return waits(answering(view) ? ANSWERING : 'Taking it home');
      default:
        return pieceStep(id, live);
    }
  };

  const steps = passSteps(view, { routerIn }).map((chip) => ({ chip, ...stepOf(chip) }));
  return { steps, failure: sandbox.failure };
}
