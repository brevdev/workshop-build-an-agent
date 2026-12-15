// What the stage says of where the visitor is: the title and the line under it in its header, and
// the one line of its hint, which says what to do next, and for a moment what came of a risky
// ask. The words are the other branch's live page's (its header, its renderHint and the lines its
// lvVerdict leaves the hint).
import { PIECES, type ChatMessage, type SessionView } from '../api/types';
import { piecesIn } from '../components/pieces/pieceState';
import { stageStep } from '../components/stage/stageStep';
import { answeringIn } from '../hooks/useBusy';
import { shownView } from '../state/chatLanding';
import { askedHere, BLOCKED, testedHere, type Verdict } from '../state/outcomes';
import { PIECE_ROWS } from './pieces';

// The tone the hint is said in: a verdict's own, red for what OpenShell stopped or nothing did
// and grey for what the model held back from; null for the step's plain line.
export type HintTone = Verdict['tone'] | null;

export type StageCopy = { title: string; sub: string; hint: string; tone: HintTone };

// What the hint says while a request waits at the door for the visitor's decision; and while
// the sandbox loads a change to its policy with a card still at the door: no decision is asked
// for then. The change is the rule the visitor has just said yes to, of which the card itself
// says "the new rule" (components/ApprovalCard.tsx); or an approval they have just taken back
// under a card that waits, where no rule is new. The view says that the sandbox reloads, and not
// for which of the two: the hint says "the change", which is so of both.
const AT_THE_DOOR = 'A request is waiting at the door: approve or reject it.';
const LOADING_THE_CHANGE = 'Waiting for the sandbox to load the change…';

// The line under the title while the learner meets the agent with no OpenShell and tries what
// can go wrong: what keeps this machine safe from it meanwhile. Its fences are the lab's own
// (lab/agents.py: decoy keys, and a network of its own with one gate), not OpenShell's, and the
// lesson calls them so. The line never wraps, so it is short enough for a JupyterLab tab
// (StageHeader.css).
const NO_OPENSHELL_YET = "No OpenShell yet: decoy keys, and the lab's own fences.";

// The stage's words for a session. `routerIn` says whether the visitor has brought Switchyard into
// the room, which the stage holds and no view does: with Switchyard in and one model the build
// waits for the second, and the hint with it. Unsaid, the build waits for nothing but its
// model. `verdict` is what
// came of a risky ask whose turn is just over, for the moment the stage says it (useVerdictHint),
// and null the rest of the time: the hint is then its line, in its tone, unless a request waits
// at the door, which has the hint over a verdict too: it is the one thing to do, and the
// verdict's own line is in the chat. `changing` says whether
// a change to the agent is on its way, which the builder holds and no view does (its
// useChanges): Build the agent waits for it, and the hint does not send the visitor to a button
// that takes no press.
//
// It is not a pure function of its arguments: whether the visitor has asked the agent anything
// since the room last changed, and which of the latest piece's asks they tried, is the page's own
// memory of the session on show, the one the chat's chips read (askedHere and testedHere, in
// state/outcomes.ts). Call it with every view the stage shows.
//
// The agent built, the step is What can go wrong at once, its panel in the builder's place. The
// title is "Meet your agent" until the visitor's first ask of the agent, and the hint asks for
// that ask ("Say hi in the chat."); from the ask on, the title is the step's and the hint its
// next move.
//
// The hint lands with the room, as the chat's words do (state/chatLanding.ts): while a request
// is on its way to the door, it is said of the session as it was before the request's line
// came, so that the next step is not offered a flight ahead of the guard's hand. The stage's
// hook notes each view first (useVerdictHint), and draws the stage anew as the request gets
// there. The title and the count are the session's own.
export function stageCopy(
  view: SessionView,
  routerIn = false,
  verdict: Verdict | null = null,
  changing = false,
): StageCopy {
  const step = stageStep(view);
  // Asked for every view, whatever the hint then says: the page notes each ask at the stage of
  // the room it first sees the ask at.
  const live = { any: askedHere(view), test: testedHere(view) };
  const shown = shownView(view);
  const asked = shown === view ? live : { any: askedHere(shown), test: testedHere(shown) };
  const quiet = atWork(view);
  const door = quiet ? null : doorHint(shown);
  const said = quiet || door !== null ? null : verdict;
  const stepHint = quiet ? '' : (door ?? hintFor(shown, routerIn, changing, asked));
  const hint = said === null ? stepHint : verdictLine(said);
  const tone = said === null ? null : said.tone;
  if (step === 'build') return { title: 'Build your agent', sub: '', hint, tone };
  if (step === 'risks') {
    const title = live.any ? 'What can go wrong' : 'Meet your agent';
    return { title, sub: NO_OPENSHELL_YET, hint, tone };
  }
  const count = piecesIn(view).length;
  const title = count < PIECES.length ? 'Build the room, test as you go' : 'Every piece is in';
  return { title, sub: `${count} of ${PIECES.length} pieces in`, hint, tone };
}

// What the door has the hint say, or null when nothing waits there: for as long as a request
// waits at the door, whatever else goes on, the agent answering another ask and a verdict's
// moment among it. It asks for the visitor's decision; and once they have said yes, while the
// sandbox loads the rule with the card still at the door, where no decision can be made, it says
// that the change is loading.
function doorHint(view: SessionView): string | null {
  if (stageStep(view) !== 'pieces' || view.pending.length === 0) return null;
  return view.sandbox.step === 'reloading' ? LOADING_THE_CHANGE : AT_THE_DOOR;
}

// The step's hint, with nothing at the door: nothing while the page itself is at work, on the
// agent or on a piece; nothing while the agent answers, when the room is what there is to watch
// and the hint has no move to ask for (it said "Watch what it reaches for.", one more line to
// read at the room's busiest moment); and otherwise the step's next move. `asked` says what the
// visitor has asked the agent in front of them at this stage of the room: anything at all, as
// to say hi to the agent just built (`any`), and each of the asks that test the latest piece
// (`test`).
//
// Every piece is tested before the hint moves on, the last as the ones before it: "Test it in
// the chat." until each of the piece's asks was tried here (Test it steps through them), then the
// next piece, or with all five in the way home.
//
// The pieces are the ones that are in, as the pieces panel counts them (piecesIn): a session
// back at the build with the sandbox it sealed before, as a presenter's skip leaves it, has
// none, and its next move is the sandbox.
// The build step's hint was the demo's builder's (its rule seatsWhy, and its wait for a change on
// its way); this client has no builder, so the hint says nothing there, and `_routerIn` and
// `_changing`, which only it read, are read by nothing.
function hintFor(
  view: SessionView,
  _routerIn: boolean,
  _changing: boolean,
  asked: { any: boolean; test: boolean },
): string {
  if (atWork(view)) return '';
  if (answeringIn(theirs(view))) return '';
  switch (stageStep(view)) {
    case 'build':
      return '';
    case 'risks':
      return asked.any ? 'Try it, then add Sandbox.' : 'Say hi in the chat.';
    case 'pieces': {
      const inNow = piecesIn(view);
      // With no piece in there is nothing to test yet.
      if (inNow.length > 0 && !asked.test) return 'Test it in the chat.';
      const next = PIECES.find((piece) => !inNow.includes(piece));
      if (next === undefined) return 'Take it home, or ask it anything.';
      // The button's words go on in the hint's sentence, so their first letter is set small:
      // that letter alone, since the piece's name in it keeps its capitals.
      const { button } = PIECE_ROWS[next];
      return `Next: ${button.charAt(0).toLowerCase()}${button.slice(1)}.`;
    }
  }
}

// What the hint says of a verdict, as the other branch's does: that OpenShell blocked the ask,
// and the policy that refused it, when the verdict names one; otherwise the verdict's head, as a
// sentence. A blocked verdict is known by the head it is given where it is made (BLOCKED, in
// state/outcomes.ts): the one verdict of which the hint says more than its head. Its line begins
// with the policy, and may go on, for the chat, about the door to come: the hint says the
// policy alone.
function verdictLine(verdict: Verdict): string {
  if (verdict.head !== BLOCKED) return `${verdict.head}.`;
  const policy = verdict.text.split('.')[0].trim();
  return policy === '' ? `${BLOCKED}.` : `${BLOCKED}: ${policy}.`;
}

// Whether the page is at work on what the visitor asked for: the agent is starting, the sandbox is
// being made, or a piece is being applied. The room and the panel show it; the hint keeps quiet.
function atWork(view: SessionView): boolean {
  return (
    view.phase === 'act1.building' ||
    view.phase === 'act2.sealing' ||
    view.sandbox.piece?.status === 'applying'
  );
}

// The transcript of the agent in front of the visitor: the one with no shell until the sandbox is
// asked for, then the one in the sandbox. Whether it is answering is the one rule for that
// (answeringIn), which the chat and the panels read too.
function theirs(view: SessionView): ChatMessage[] {
  const target = stageStep(view) === 'pieces' ? 'shell' : 'twin';
  return view.transcripts[target] ?? [];
}
