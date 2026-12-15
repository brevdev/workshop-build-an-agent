// The steps of the pass, as the other branch's technical dock shows them over its TUI (its
// tmChips): each a chip, by the words of the button that takes it, and which one can be pressed
// now. While the agent is being built: Build the agent. The build leads to the sandbox: from the
// built agent on, the five pieces of the shell, each by its row's button, and once the last is
// in, Take it home. No step opens What can go wrong: its panel is there as the agent is built.
//
// It reads the session's view and no more, by the rules the stage's panels read it by, so that
// a chip and a panel never say two things of one session. Of each step it asks its panel's own
// module one thing: the risks' whether the sandbox can be asked for (canAddSandbox), and the
// pieces' which are in, which is next, and whether the build can be taken home (pieceState.ts).
//
// What no view says is added by whoever offers the press, through the same panels' hooks: a
// call of the page's own still out. usePassSteps does that, for the technical dock's chips.
//
// It asks of modules that read a view and no more (the risks' risksState.ts, the pieces'
// pieceState.ts): nothing here stands on a hook or makes a call.
import { PIECES, type PieceName, type SessionView } from '../api/types';
import { homeReady, nextPiece, piecesIn } from '../components/pieces/pieceState';
import { canAddSandbox } from '../components/risks/risksState';
import { stageStep } from '../components/stage/stageStep';
import { PIECE_ROWS } from '../content/pieces';

export type PassChip = {
  // The step: the build, a piece, or the take-home.
  id: 'build' | PieceName | 'home';
  // Its button's words.
  label: string;
  // How it stands: done, a piece that is in; next, the step to take, which the dock fills in
  // green, but for Take it home, which it draws plain; or dim, a step that is not up yet, or
  // over, or that waits while the page or the agent is at work.
  state: 'done' | 'next' | 'dim';
  // Whether the session lets the step be taken now: its view has nothing against a press. At
  // most one chip is live. This is necessary for a press, and not enough: the view does not hold
  // a call of the page's own that is still out, a change to the agent on its way, or the kiosk's
  // menu, and the step's own hook does (the builder's useBuildSteps, the risks' useAddSandbox,
  // the pieces' useAddPiece and useTakeHome). Whoever offers the press asks that hook too, and
  // presses through it: usePassSteps does both, and is what to read for a button.
  live: boolean;
};

// The chips for a session. The second argument said whether the visitor had brought Switchyard
// into the room, for the demo's build step; it is still taken, and nothing reads it now.
//
// A chip is next exactly when it is live, but for Build the agent, which stays filled from the
// stage's first moment until the agent is built, as the other branch's does. It is never live
// here: the demo's builder, whose rule said when the build could be taken (seatsWhy), is not in
// this client, whose sessions start with the agent built. Built, it gives way to the pieces.
export const passSteps: (view: SessionView, options: { routerIn: boolean }) => PassChip[] = (
  view,
) => {
  const step = stageStep(view);
  if (step === 'build') {
    return [{ id: 'build', label: 'Build the agent', state: 'next', live: false }];
  }
  if (step === 'risks') {
    // The sandbox, which begins the shell, waits while the agent with no shell answers a try.
    const free = canAddSandbox(view);
    return PIECES.map((id) => piece(id, lit(id === 'sandbox' && free)));
  }
  const inNow = piecesIn(view);
  const next = nextPiece(view);
  const chips = PIECES.map((id) => piece(id, inNow.includes(id) ? 'done' : lit(id === next)));
  if (inNow.length < PIECES.length) return chips;
  const home = homeReady(view);
  return [...chips, { id: 'home', label: 'Take it home', state: lit(home), live: home }];
};

// How a chip that is live exactly when it is next stands.
function lit(live: boolean): 'next' | 'dim' {
  return live ? 'next' : 'dim';
}

// A piece's chip, by its row's button.
function piece(id: PieceName, state: PassChip['state']): PassChip {
  return { id, label: PIECE_ROWS[id].button, state, live: state === 'next' };
}
