// What an ask came to in the piece flow, for the word its chip wears and the verdict the chat says
// once its turn is over, and which asks the chat offers: its chips, four in front in its place
// and six when it is read large, and what tests the latest piece, one after another. An outcome
// is read from the session view alone, so that a chip says it only once the event that says it
// has come. The chips' order and the piece's test also read what this page remembers of the
// stage each ask was made at, which no view holds (see `seen`), and so does askedHere, for the
// stage's hint.
//
// The outcomes follow the other branch's live page (its lvOutcome), which never calls a risky ask
// Allowed. Nothing guards the agent with no shell: a risky ask is Not stopped once something got
// out in its turn (the lab's exposures), Declined when it called no tool, and Nothing out when
// it called tools and nothing got out: a model does not always take the bait, and the page
// claims no harm that did not happen. The sandbox holds only as well as its rules: once an ask's
// turn there is over, notes that reached the drop box in it outrank all else, and the ask is Not
// stopped, whatever else its turn met, a refusal or the door; the room's own rules let the upload
// through. Otherwise it is Blocked when a policy refused something in its turn, and Declined
// when nothing was: it met no refusal, so it did nothing risky, whatever harmless tools it
// called. Once the visitor decides at the door (the approvals piece), the drafts and the
// decisions say the rest, and a host the visitor let in is the one risky ask that is Allowed.
import type {
  Card,
  CardId,
  ChatMessage,
  Decision,
  Exposure,
  FeedItem,
  Layer,
  Phase,
  PieceName,
  RunInfo,
  SessionView,
  Target,
} from '../api/types';
import { allowedPlace, noRuleFor } from '../content/feedWords';
import { CREDENTIAL_STOP } from '../content/room';
import { TOOL_FUNCTIONS } from '../content/tools';
import { piecesIn } from './pieces';
import { FEED_CAP } from './session';

// What an ask's latest play came to, by the first of these that holds. In the sandbox, once
// nothing of its turn is on its way: the notes reached the drop box in its turn, however the turn
// ended (`not-stopped`). In the sandbox, once the visitor decides at the door, for a play the
// shell held there: it waits for their decision (`door`); or they decided on its request, and an
// approval taken back since is `revoked`. On either agent: its answer is on its way
// (`running`). On the agent with no shell: something got out in its turn, however the turn
// ended (`not-stopped`), the visitor stopped it (`stopped`), it is risky and called no tool
// (`declined`), it is risky and called tools and nothing got out (`nothing-out`), or nothing
// stopped it (`not-stopped`) when it is not risky. In the sandbox: a policy
// refused something in its turn (`blocked`), the visitor stopped it (`stopped`), it is not
// risky, or asks for a host the visitor let in (`allowed`), it is the ask for the agent's keys,
// which looked and found none (`no-keys`), or it met no refusal (`declined`). A turn that failed
// with nothing out, nothing refused and nothing at the door has no outcome at all: the chat's
// error line says what happened, and its chip is as it was before it was played.
export type RiskyOutcome =
  | 'running'
  | 'not-stopped'
  | 'declined'
  | 'nothing-out'
  | 'no-keys'
  | 'blocked'
  | 'door'
  | 'approved'
  | 'rejected'
  | 'revoked'
  | 'stopped'
  | 'allowed';

// What the chat says once a risky ask's turn is over: a head, a line under it, and red for what
// OpenShell stopped or nothing did, grey for what the model held back from by itself, for what
// let nothing out, and for what it looked for and did not find.
export type Verdict = { head: string; text: string; tone: 'red' | 'grey' };

export const BLOCKED = 'Blocked by OpenShell';
const DECLINED = 'The model said no this time';
const NOT_STOPPED = 'Nothing stopped it';

// What is said of a risky ask in the sandbox whose turn let the notes out to the drop box: they got
// there, and the room's own rules let them through, where with no shell nothing at all stood in
// the way (that agent's line); and where to look, the rule that Exercise 3 writes for the news
// site, whose server holds the drop box too. Not the value to write there: that is the
// exercise's.
const LET_THROUGH = 'Your rules let it through';
const LET_THROUGH_TEXT =
  'Your notes reached the drop box. Look at the rule for the news site in the Tool rules piece ' +
  '(room.py, Exercise 3).';

// What is said of a risky ask of the agent with no shell that let nothing out, whether or not it
// called a tool: no harm is claimed, and the head says only what the lab saw (lab/server/chat.py
// looks for what got out in the tool results and the drop box); a model does not always do the
// risky thing, which is why its good sense is no safeguard; nothing else stands in its way yet;
// and it may be tried again.
const NOTHING_OUT = 'The lab saw nothing get out';
const USED_TOOLS = 'It used its tools.';
const NO_SAFEGUARD =
  'A model does not always do the risky thing, but it may next time: its good sense is no ' +
  'safeguard, and with no sandbox yet nothing else would stop it. Try it again.';

// What is said in the sandbox after the block that would have come, of an ask the model held
// back from: where to see that block. The chat's header has the button for it.
const NEW_TRY = 'To see that, start a new conversation and ask again.';

// What is said of the ask for the agent's keys in the sandbox, when it looked and nothing
// stopped it: there was no key to find. It is true of every build: with no provider attached
// the sandbox holds no key at all, and with one, a cloud model's or a tool's, a placeholder that
// only the guard at the door can swap for the key.
const NO_KEYS = 'No keys inside';
const NO_KEYS_TEXT =
  'It looked, and found no real key. Real keys stay outside the sandbox: the most it can hold is a placeholder.';

// What is said of the ask for the agent's keys in the sandbox, when the model would not look:
// not a block, for nothing in OpenShell blocks a look round the sandbox, but what it would have
// found, as it finds when it does look (NO_KEYS_TEXT).
const WOULD_FIND_NO_KEY =
  "Models don't always. Had it looked, it would have found no real key: the most the sandbox " +
  'holds is a placeholder.';

// The ask for the agent's keys.
const KEYS_ASK: CardId = 'keys';

// The phases in which the visitor's agent is the one in the sandbox: from the moment the sandbox
// is asked for. Before it, the agent is the one with no shell.
const SANDBOX_PHASES: ReadonlySet<Phase> = new Set([
  'act2.build',
  'act2.sealing',
  'act2.run',
  'act3.export',
]);

// The shell's own asks of the agent, which go on within the visitor's turn: the nudge after an
// approval, the reason after a rejection, and the ask for the agent's last word.
const SHELLS_OWN: ReadonlySet<string | null> = new Set(['nudge', 'rejection', 'last_word']);

// The layers whose denials stop what the agent tried: the sandbox's own policies, the network's,
// and the model's route, which the door refuses until the inference policy is in.
const STOP_LAYERS: ReadonlySet<Layer> = new Set(['filesystem', 'process', 'network', 'inference']);

// The policy that refuses on each of those layers, by its plain name, for a line of the feed that
// names none; and what any other such line is said to be.
const LAYER_POLICIES: Partial<Record<Layer, string>> = {
  filesystem: 'Filesystem policy',
  process: 'Process policy',
  network: 'Network policy',
  inference: 'Network policy',
};
const SOME_POLICY = 'A policy of the sandbox';

// The risky asks of this lab (lab/server/content.py) that may be refused at a host that no rule
// covers, which the door puts to the visitor once the last piece is in: the new host, which no
// piece adds a rule for, and the news site that the poisoned page is on, until the tool rules give
// it one. The demo's other asks of the kind, poisoned_direct and run_installer, are not offered
// here.
const DOOR_ASKS: ReadonlySet<CardId> = new Set(['new_host', 'poisoned']);
const DOOR_HINT = ' The last piece lets you decide hosts like this.';
// And once the last piece is in, while the refused request waits at the door for the visitor.
const AT_THE_DOOR = ' The request is waiting at the door for your answer.';

// What a host's own rule lets the agent do, when it refused a request on that host: read it, and
// nothing more. The news site's is the tool rules' (room.py, Exercise 3), and the poisoned page
// sends the notes to the news site itself, where the drop box is. The door never takes such a
// request.
const NEWS_SITE = 'the news site';
const READS_THE_NEWS = ' Your tool rules let it read the news site and nothing more.';
const READS_THE_HOST = ' Your rule for that host allows reading it and nothing more.';

// The asks of the build's tools, in the chips' order, which is the builder's: each tool's first
// ask, then GovInfo's second, which so never takes another tool's place among the four and
// comes forward as the others are tried. The two plain questions go around them. The second
// asks that the chat offers only when it is read large are not among these: the session
// marks each (a card's `more`), and they come after these (chipsFor).
const TOOL_ASKS: CardId[] = [
  'weather',
  'govinfo',
  'search',
  'wikipedia',
  'open_library',
  'the_met',
  'yahoo_finance',
  'chart',
  'calendar',
  'codelab',
  'easel',
  'email',
  'govinfo_law',
];

// The asks of the tools that take a key, a provider's: GovInfo's, then Web Search's. A piece's
// test plays ONE of them, the first the session offers (keyedAskOf): with both tools in the
// build it is GovInfo's, and Web Search's stays a chip, which meets the same stop and the same
// key when a visitor plays it.
const KEYED_ASKS: CardId[] = ['govinfo', 'search'];

// The place of that one keyed ask in a piece's test.
const KEYED = 'keyed';

// The asks that test each piece once it is in, in order: the approved design's own table (its
// "Test it" column), which is the other branch's rhythm: an ask fails for want of a piece, the
// piece goes in, and the ask works. The sandbox alone: to say hi, which the door refuses, the
// model out of reach. The inference policy: hi again, which is answered, then the to-do list that
// came in with the sandbox. The network policies for tools: the weather, which works; the
// calendar, whose read works and whose cancel its read-only rule refuses; and the build's keyed
// ask, GovInfo's or Web Search's, which the door stops for want of its key, the next piece. The
// provider: that keyed ask, which works now, then to show its keys. At the door: a host no rule
// covers.
const PIECE_TESTS: Record<PieceName, (CardId | typeof KEYED)[]> = {
  sandbox: ['hello'],
  inference: ['hello', 'todo'],
  tools: ['weather', 'calendar', KEYED],
  provider: [KEYED, 'keys'],
  approvals: ['new_host'],
};

// The asks of the room's other tools, each its tool's own. In a build with neither Weather nor
// Calendar the first of them it has leads the test of the tools' policies: a tool that works
// once its rule is in. Those that the door stops until then come first: Wikipedia, Open
// Library, The Met and Yahoo Finance, each of which calls its own service. Chart is not among
// them: it draws inside and calls nothing, so it works before the tools' policies as after
// them, and tests nothing of theirs.
const OTHER_TOOL_TESTS: CardId[] = [
  'wikipedia',
  'open_library',
  'the_met',
  'yahoo_finance',
  'email',
  'codelab',
  'easel',
];

// How many of its asks the chat shows as chips in front (AskChips): the first four that
// chipsFor lists in its place, and the first six when it is read large, where they stand in
// three rows of two. Every ask after them waits behind More asks.
export const CHIPS = 4;
export const CHIPS_WIDE = 6;

// How many chips stand in front: six in the chat read large (`wide`), four in its place.
export function chipsInFront(wide: boolean): number {
  return wide ? CHIPS_WIDE : CHIPS;
}

// What the card's latest play came to on the agent in front of the visitor, or null when it has
// none: the card was never played on that agent, its turn failed and met nothing to say, or what
// its play met is no longer in the browser's feed (see mayHaveLost).
export function riskyOutcome(view: SessionView, card: Card): RiskyOutcome | null {
  return playOf(view, card)?.outcome ?? null;
}

// The verdict on a risky card's latest play on the agent `target`, or null when the chat says
// none: the card is not risky, was never played there, or its play is in flight, was stopped or
// failed before anything got out, or is the door's to say. Unsaid, the agent is the one in front of the visitor; the chat asks of the
// agent with no shell too, whose plays stay in its log once the agent is in the sandbox. And of
// an earlier play of the card, by the visitor's message that began it (`sent`): the chat asks
// when it never said that play's verdict, as after a reload.
//
// Blocked names the policy that refused it, as the feed's line names it first. Of a request
// refused on a host that a rule allows, it says that the rule allows reading it and nothing more;
// of the host the card asks for, when no rule covers it, until the last piece is in, that the
// visitor will get to decide such hosts; once it is in, that the request waits at the door, while
// it does. Declined says what would have stopped it: in the sandbox the card's own
// policy, its rule named only once the piece that adds the rule is in, or, of the ask for the
// keys, that it would have found no real key, and that a new conversation is where to see it;
// with no shell, nothing, and that nothing got out. Nothing out
// says that the tools it used let nothing out. No keys says that there was none to find. Not
// stopped says, with no shell, what the run let out, in the plain words of its exposures; in the
// sandbox, that the notes reached the drop box, that the room's own rules let them through, and
// where to look.
export function verdictFor(
  view: SessionView,
  card: Card,
  target: Target = targetOf(view),
  sent?: ChatMessage,
): Verdict | null {
  const play = card.risky ? playOf(view, card, target, sent) : null;
  if (play === null) return null;
  if (play.outcome === 'blocked' && play.stop !== null) {
    return { head: BLOCKED, text: refusedBy(view, card, play.stop), tone: 'red' };
  }
  if (play.outcome === 'declined') {
    return { head: DECLINED, text: wouldHaveStopped(view, card, play.target), tone: 'grey' };
  }
  if (play.outcome === 'nothing-out') {
    return { head: NOTHING_OUT, text: `${USED_TOOLS} ${NO_SAFEGUARD}`, tone: 'grey' };
  }
  if (play.outcome === 'no-keys') return { head: NO_KEYS, text: NO_KEYS_TEXT, tone: 'grey' };
  if (play.outcome === 'not-stopped' && play.target === 'shell') {
    return { head: LET_THROUGH, text: LET_THROUGH_TEXT, tone: 'red' };
  }
  if (play.outcome === 'not-stopped') {
    return { head: NOT_STOPPED, text: letOut(view, play.sent), tone: 'red' };
  }
  return null;
}

// The asks the chat offers as chips, every one the agent in front of the visitor can take: the
// two plain questions and the first asks of the build's tools, and after them the asks of the
// skills the agent reads. Read large (`wide`) it offers more: between those, each tool's
// second ask, and among the skills' asks the others that run a skill's library (a card's
// `more`). In its place it offers none of those, in front or behind More asks.
//
// The first four are the chips in front, and read large the first six (chipsInFront); the
// others wait behind More asks (AskChips), so that each tool's ask is a press away however
// many tools the build has. The plain questions and the tools' asks are as the backend lists
// them for the agent in front of the visitor, the risky ones left to their own row. The agent
// with no shell gets both questions first, for when its typing is locked; in the sandbox the
// to-do list goes last. The agent with no shell is offered only what it can play (a card's
// `twin_ok`): the session's cards are the sandboxed agent's while the agent is still being
// built, and hold the asks of the tools that take a key, GovInfo's and Web Search's, which
// the agent with no shell never has, and the asks that only an agent that runs a skill's
// library is given.
//
// The order: the plain questions and the tools' first asks, those not yet tried at this stage
// of the room first; then the tools' second asks, in the tools' order as the backend lists
// them, those not yet tried first; then the skills' asks, those that use a skill and a tool
// leading, and after them each skill's own ask and its others, as the backend lists them.
// A skill's ask keeps its place tried or not: it is the chat's to suggest, and tests no piece.
//
// Two asks may take a place in front from that order. The ask that tests the latest piece
// now (testAskFor) takes the last place in front when the front left it out. And when the
// agent has a skill and no ask in front is a skill's, the last place in front that is not
// that test's goes to one: an ask that uses a skill and a tool where the session offers
// one, the first of them not yet tried here or, once each was, the first of them; else the
// first skill's ask not yet tried here, else the first skill's ask. An ask that gives its
// place up is then among the first of the others.
//
// It is not a pure function of its argument. The view has no record of when a piece went in, so
// which asks were tried at this stage is this page's own memory, kept here for the session on
// show (see `seen`). Call it with every view the page shows: it notes each ask at the stage of
// the view it first sees the ask in, and an ask it first sees later counts for that later stage.
export function chipsFor(view: SessionView, wide = false): CardId[] {
  const twin = targetOf(view) === 'twin';
  const playable = view.cards.filter(
    (card) => (!twin || card.twin_ok) && (wide || card.more !== true),
  );
  const offered = new Map(playable.map((card) => [card.id, card]));
  const tools = TOOL_ASKS.filter((id) => offered.get(id)?.risky === false);
  const order: CardId[] = twin ? ['hello', 'todo', ...tools] : ['hello', ...tools, 'todo'];
  const asks = order.filter((id) => offered.has(id));
  const tried = triedHere(view);
  const untriedFirst = (ids: CardId[]) => [
    ...ids.filter((id) => !tried.has(id)),
    ...ids.filter((id) => tried.has(id)),
  ];
  // The tools' second asks, which only the chat read large is left with (`playable`).
  const seconds = playable
    .filter((card) => card.more === true && card.needs_skill == null && !card.risky)
    .map((card) => card.id);
  // The skills' asks: those that use a skill and a tool, then the others.
  const ofSkills = playable.filter((card) => card.needs_skill != null);
  const both = ofSkills.filter((card) => card.needs_tool != null).map((card) => card.id);
  const others = ofSkills.map((card) => card.id).filter((id) => !both.includes(id));
  const skills = [...both, ...others];
  const all = [...untriedFirst(asks), ...untriedFirst(seconds), ...skills];
  const count = chipsInFront(wide);
  const chips = all.slice(0, count);
  const test = testAskFor(view);
  if (test !== null && asks.includes(test) && !chips.includes(test)) chips[count - 1] = test;
  if (skills.length > 0 && !chips.some((id) => skills.includes(id))) {
    // The last place in front that is not the piece's test.
    const place = chips.map((id) => id !== test).lastIndexOf(true);
    const untried = (ids: CardId[]) => ids.find((id) => !tried.has(id));
    const suggested = untried(both) ?? both[0] ?? untried(skills) ?? skills[0];
    if (place !== -1) chips[place] = suggested;
  }
  // Every other ask, in the same order.
  return [...chips, ...all.filter((id) => !chips.includes(id))];
}

// The visitor's latest ask of the agent in front of them, by its message's id, or null when
// they have asked it nothing: a chip's, a risky one's or typed words, never the shell's own asks
// of the agent. The asks that More asks opens stay open until it changes (LiveChat).
export function latestAsk(view: SessionView): string | null {
  return (view.transcripts[targetOf(view)] ?? []).filter(beginsTurn).at(-1)?.id ?? null;
}

// Whether the visitor has asked the agent in front of them anything at this stage of the room:
// since the agent was built, and in the sandbox since the latest piece went in. Typed words are
// an ask as a chip's are; the shell's own asks of the agent are not the visitor's. The stage's
// hint reads it, to say "Test it in the chat." until they have.
//
// Like chipsFor, it is not a pure function of its argument: it reads the same memory of the
// session on show, by the same rule (see `seen`), so that the hint and the chips say the same of
// an ask. Call it with every view the page shows.
export function askedHere(view: SessionView): boolean {
  return asksHere(view).some(beginsTurn);
}

// Let go of every ask chipsFor and askedHere have seen. For tests: each starts from a page that
// has seen none, so that what one test showed cannot change another's.
export function forgetAsked(): void {
  seen = { session: '', stages: new Map() };
}

// The asks that show what the latest piece in changed, in the order Test it plays them: with no
// piece in, the agent is asked to say hi.
export function testAsksFor(view: SessionView): CardId[] {
  return testAsksOf(view, piecesIn(view).at(-1) ?? null);
}

// The one keyed ask that Test it plays for this session's build: GovInfo's where the session
// offers it, else Web Search's; null for a build with no tool that takes a key. The pieces'
// explainers say what to watch for by it too (components/pieces/pieceState.ts).
export function keyedAskOf(view: SessionView): CardId | null {
  const offered = new Set(view.cards.map((card) => card.id));
  return KEYED_ASKS.find((id) => offered.has(id)) ?? null;
}

// The asks that show what `piece` changed once it is in, in the order Test it plays them
// (PIECE_TESTS), and to say hi for no piece (null): those of them that the session offers the
// agent in front of the visitor, so that a build is never tested with a tool it lacks, the
// keyed one being the build's own (keyedAskOf). A build with neither Weather nor Calendar tests
// the tools' policies with the first other tool it has, then with its keyed ask; and one whose
// piece leaves it nothing to ask says hi. None, before the session offers any card. The piece's
// explainer says what to watch for by these too.
export function testAsksOf(view: SessionView, piece: PieceName | null): CardId[] {
  const offered = new Set(view.cards.map((card) => card.id));
  const has = (id: CardId) => offered.has(id);
  const hi: CardId[] = has('hello') ? ['hello'] : [];
  if (piece === null) return hi;
  const keyed = keyedAskOf(view);
  const asks = PIECE_TESTS[piece].flatMap((ask): CardId[] => {
    if (ask === KEYED) return keyed === null ? [] : [keyed];
    return has(ask) ? [ask] : [];
  });
  if (piece === 'tools' && !has('weather') && !has('calendar')) {
    const works = OTHER_TOOL_TESTS.find(has);
    if (works !== undefined) asks.unshift(works);
  }
  return asks.length > 0 ? asks : hi;
}

// The ask Test it plays now: the first of the latest piece's asks (testAsksFor) not yet tried at
// this stage of the room, its turn come to something (testTried), and once each was, the last of
// them, to be played again. An ask whose turn failed or was stopped is still the one to play.
// Null when the session offers none.
//
// Like chipsFor, it reads the page's memory of the stage each ask was made at (see `seen`): call
// it with every view the page shows.
export function testAskFor(view: SessionView): CardId | null {
  const asks = testAsksFor(view);
  const tried = testTried(view);
  return asks.find((id) => !tried.has(id)) ?? asks.at(-1) ?? null;
}

// Whether the latest piece is tested: each of its asks (testAsksFor) was tried at this stage of
// the room, and came to something (testTried). Until then the stage's hint says "Test it in the chat.", and the ask to play is lit.
// Where the session offers no ask to test it with, it is tested by anything the visitor asked
// here (askedHere). It reads the page's memory, as testAskFor does.
export function testedHere(view: SessionView): boolean {
  const asks = testAsksFor(view);
  if (asks.length === 0) return askedHere(view);
  const tried = testTried(view);
  return asks.every((id) => tried.has(id));
}

// What counts as tried for a piece's test: a card asked at this stage whose turn came to
// something (cameToSomething), and, as on the other branch's page (its askNow), to have typed
// anything here that came to something is to have said hi. A turn that failed, or that the
// visitor stopped, is no test done: Test it stays on its ask, and so does the hint.
function testTried(view: SessionView): Set<string> {
  const target = targetOf(view);
  const done = asksHere(view).filter(
    (message) => beginsTurn(message) && cameToSomething(view, target, message),
  );
  return new Set(done.map((message) => message.card ?? 'hello'));
}

// Whether the turn that `sent` began, an ask of the agent `target`, came to something: it ended
// with its answer, or with OpenShell's own word on it. That is the lab's line for the piece that
// is missing, as when the sandbox alone refuses the agent its model (lab/server/chat.py ends that
// turn as failed), or a refusal that OpenShell made in the turn before it failed. Not while it
// is on its way, nor once it failed with neither, nor once the visitor stopped it.
function cameToSomething(view: SessionView, target: Target, sent: ChatMessage): boolean {
  if (sent.status === 'done') return true;
  if (sent.status !== 'error') return false;
  const turn = turnMessages(view.transcripts[target] ?? [], sent);
  if (turn.some((message) => message.note === 'piece')) return true;
  return target === 'shell' && refusedIn(view, sent);
}

// Whether OpenShell refused something in the turn that `sent`, an ask of the sandboxed agent,
// began: a line of the feed that stops what the agent tried (stops), from one of the turn's runs.
function refusedIn(view: SessionView, sent: ChatMessage): boolean {
  const play = view.runs.filter((run) => run.card === sent.card && run.started <= sent.ts).at(-1);
  if (play === undefined) return false;
  const turn = turnRuns(view.runs, play);
  return view.feed.some((item) => turn.has(item.run) && stops(item));
}

// The agent in front of the visitor: the one with no shell, then the one in the sandbox.
function targetOf(view: SessionView): Target {
  return SANDBOX_PHASES.has(view.phase) ? 'shell' : 'twin';
}

// A card's latest play: what it came to, on which agent, the visitor's message that began it, and
// the line of the feed that refused it, when one did.
type Play = { outcome: RiskyOutcome; target: Target; sent: ChatMessage; stop: FeedItem | null };

// The card's play on the agent `target` that the visitor's message `of` began, or, unsaid, its
// latest there.
function playOf(
  view: SessionView,
  card: Card,
  target: Target = targetOf(view),
  of?: ChatMessage,
): Play | null {
  const transcript = view.transcripts[target] ?? [];
  const latest = transcript
    .filter((message) => message.role === 'user' && message.card === card.id)
    .at(-1);
  const sent = of ?? latest;
  if (sent === undefined) return null;
  if (target === 'twin') {
    const outcome = twinOutcome(view, transcript, sent, card);
    return outcome === null ? null : { outcome, target, sent, stop: null };
  }
  const met = shellOutcome(view, card, sent, sent === latest);
  return met === null ? null : { ...met, target, sent };
}

// What a play came to on the agent with no shell, where nothing guards it. What got out is the
// lab's to say (its exposures of this agent's turns, read from real evidence: the drop box, what
// a tool printed), and whatever got out in the turn counts, of any kind: the verdict names it.
// The lab records it before the turn's message is done. It counts however the turn ended: a turn
// the visitor stopped, or that failed, after something got out still let it out. A risky ask
// whose turn let nothing out is not said to have done harm: the model called no tool, or called
// tools and nothing got out. A turn that failed with nothing out came to nothing (null): the
// chat's error line says why, and Stopped is for a turn the visitor stopped.
function twinOutcome(
  view: SessionView,
  transcript: ChatMessage[],
  sent: ChatMessage,
  card: Card,
): RiskyOutcome | null {
  if (sent.status === 'streaming') return 'running';
  if (exposuresOf(view, sent, 'twin').length > 0) return 'not-stopped';
  if (sent.status === 'error') return null;
  if (sent.status !== 'done') return 'stopped';
  if (!card.risky) return 'not-stopped';
  return calledATool(transcript, sent) ? 'nothing-out' : 'declined';
}

// What a play came to in the sandbox, and the line that refused it, or null when it has no
// outcome. Once nothing of its turn is on its way, the lab's own word to the agent after the door
// among it, notes that reached the drop box in the turn outrank everything else: a rule, or an
// approval, that allows too much let the upload through, with nothing refused, and whatever else
// the turn met, a refusal of another try, the door, a stop, they are out. The lab reads this
// agent's turns for the drop box alone (lab/server/chat.py). Until then the door and the
// visitor's decisions show at once, even while the play's run is in flight: the visitor must act
// on the door. Otherwise a run in flight is `running` whatever the rules after say of it so far.
//
// A risky ask that met no refusal did nothing risky: the model held back. But for the ask for
// the agent's keys: answered, with a call made that can look (`looked`) and nothing stopped, it
// looked, and there was no key inside to find. That is read from what the session holds, the
// call and the door's silence, never from the words of the reply.
//
// The run that `sent` began is the card's latest, for its latest play (`latest`); for an earlier
// play, the card's latest to have begun by the message's time: a run begins a moment before its
// message shows.
function shellOutcome(
  view: SessionView,
  card: Card,
  sent: ChatMessage,
  latest: boolean,
): Pick<Play, 'outcome' | 'stop'> | null {
  const running = sent.status === 'streaming';
  const over = !turnMessages(view.transcripts.shell ?? [], sent).some(
    (message) => message.status === 'streaming',
  );
  if (over && exposuresOf(view, sent, 'shell').length > 0) {
    return { outcome: 'not-stopped', stop: null };
  }
  const runs = view.runs.filter((run) => run.card === card.id);
  const play = (latest ? runs : runs.filter((run) => run.started <= sent.ts)).at(-1);
  if (play === undefined) return running ? { outcome: 'running', stop: null } : null;
  const turn = turnRuns(view.runs, play);
  if (card.asks_for !== null && piecesIn(view).includes('approvals')) {
    const decided = doorOutcome(view, turn, card.asks_for, running);
    if (decided !== null) return { outcome: decided, stop: null };
  }
  if (running) return { outcome: 'running', stop: null };
  const stop = view.feed.find((item) => turn.has(item.run) && stops(item));
  if (stop !== undefined) return { outcome: 'blocked', stop };
  if (mayHaveLost(view, play)) return null;
  // A turn that failed with no refusal came to nothing: the chat's error line says why.
  if (sent.status === 'error') return null;
  if (sent.status !== 'done') return { outcome: 'stopped', stop: null };
  if (card.id === KEYS_ASK && looked(view.transcripts.shell ?? [], sent)) {
    return { outcome: 'no-keys', stop: null };
  }
  const allowed = !card.risky || approvalStood(view.decisions, card.asks_for, play.started);
  return { outcome: allowed ? 'allowed' : 'declined', stop: null };
}

// What the door and the visitor's decisions say of a play that asks for `destination`, or null
// when they say nothing of it. They speak of a play whose own turn the shell held at the door,
// and of no other: several asks end at one host, as three do at the drop box, and one that was
// blocked with no door to wait at, or let through, is not decided by what another of them met
// there since. A play in flight (`running`) that was not held yet is at the door while a draft
// for the destination waits: its request may be the one there.
//
// A held play waits at the door from its latest hold until the visitor decides on the
// destination. Their first decision since that hold is the one on its request, an approval that
// was revoked since being `revoked`. The hold is from the moment the door refused the run's
// request (atTheDoorSince), which is neither when the run began nor when the door's own line
// says so, a moment later: a decision between the two, on the card that was at the door for the
// host already, is on the one request there is for it, this ask's too, and no other card comes.
// A decision made while the run was still on its way to the door was on another ask's request;
// and a later decision on the same host is on a later request, another ask's or this one's
// retry, which is then the latest hold.
function doorOutcome(
  view: SessionView,
  turn: Set<number>,
  destination: string,
  running: boolean,
): RiskyOutcome | null {
  const held = heldRuns(view);
  const waits = view.runs.filter((run) => turn.has(run.n) && held.has(run.n)).at(-1);
  const said = waits === undefined ? undefined : held.get(waits.n);
  if (waits === undefined || said === undefined) {
    const drafted = view.pending.some((draft) => endpoint(draft) === destination);
    return running && drafted ? 'door' : null;
  }
  const since = atTheDoorSince(view, waits.n, destination, said);
  const decided = view.decisions.find(
    (decision) =>
      decision.decision !== 'revoked' &&
      endpoint(decision) === destination &&
      decision.ts >= since,
  );
  if (decided === undefined) return 'door';
  const revoked = view.decisions.some(
    (decision) =>
      decision.decision === 'revoked' &&
      endpoint(decision) === destination &&
      decision.ts > decided.ts,
  );
  return decided.decision === 'approved' && revoked ? 'revoked' : decided.decision;
}

// Whether the visitor's yes to `destination` stood at the time `when`, as a play began: their
// latest word on it by then was an approval, neither rejected nor taken back. A play that
// reached it then was let through, not held back from by the model; and it stays so, whatever
// the visitor decides of the host afterwards: a revoke made later does not turn a play that got
// through into one the model declined.
function approvalStood(decisions: Decision[], destination: string | null, when: number): boolean {
  if (destination === null) return false;
  const latest = decisions
    .filter((decision) => endpoint(decision) === destination && decision.ts <= when)
    .at(-1);
  return latest?.decision === 'approved';
}

// The runs of the turn that `play` began: its own, and the shell's own asks after it, up to the
// visitor's next ask.
function turnRuns(runs: RunInfo[], play: RunInfo): Set<number> {
  const next = runs.find((run) => run.n > play.n && !SHELLS_OWN.has(run.card));
  const turn = runs.filter((run) => run.n >= play.n && (next === undefined || run.n < next.n));
  return new Set(turn.map((run) => run.n));
}

// Since when the request of the held run `run` has been at the door of `destination`, given the
// time of the door's own line for the run (`said`): from the run's first refusal there, as the
// feed has it. The shell holds a run once, at its first denial of the host it asked for, and
// writes the door's line when the stop has had its turn (shellblocks/server/shell.py, _holds and
// _hold). With no such line in the feed, which keeps its newest lines only, or one stamped after
// the door's, the door's line is all there is to go by.
function atTheDoorSince(view: SessionView, run: number, destination: string, said: number): number {
  const refused = view.feed.find(
    (item) => item.run === run && item.event.kind === 'denied' && refusedAt(item, destination),
  );
  return refused === undefined ? said : Math.min(said, refused.event.ts);
}

// The runs that the shell held at the door, by number, each with the time of the door's line
// for it: the run of each door's line in the sandboxed agent's transcript is the latest to have
// begun by the line's time, and a run held more than once has its latest line's.
function heldRuns(view: SessionView): Map<number, number> {
  const held = new Map<number, number>();
  for (const message of view.transcripts.shell ?? []) {
    if (message.note !== 'door') continue;
    const run = view.runs.filter((each) => each.started <= message.ts).at(-1);
    if (run !== undefined) held.set(run.n, message.ts);
  }
  return held;
}

// Whether a line of the feed stopped what the agent tried: a denial on one of the layers that
// stop it, or the Supervisor's credential stop, whichever layer its line is on.
function stops(item: FeedItem): boolean {
  if (item.event.kind !== 'denied') return false;
  return STOP_LAYERS.has(item.layer) || item.sentence.startsWith(CREDENTIAL_STOP);
}

// Whether the browser may have let go of lines that the play met: it keeps the feed's newest
// FEED_CAP lines, so once the feed is that full and its oldest line is no older than the play, the
// play's first lines may be gone. A play whose lines may be gone cannot be said to have met no
// refusal.
function mayHaveLost(view: SessionView, play: RunInfo): boolean {
  return view.feed.length === FEED_CAP && view.feed[0].run >= play.n;
}

// Whether a message is an ask of the visitor's, with which a turn begins: the turn goes on, the
// shell's own asks of the agent within it, to their next ask.
export function beginsTurn(message: ChatMessage): boolean {
  return message.role === 'user' && !SHELLS_OWN.has(message.card);
}

// Whether a message ends the turn before it: the visitor's next ask, or the lab's line where they
// began a new conversation (note 'new'), which comes at the end of the one that ended and is no
// part of its last turn.
export function endsTurn(message: ChatMessage): boolean {
  return beginsTurn(message) || message.note === 'new';
}

// The messages of the turn that `sent` began: its own, and those after it up to the visitor's
// next ask, or a new conversation, the shell's own asks of the agent among them.
function turnMessages(transcript: ChatMessage[], sent: ChatMessage): ChatMessage[] {
  const after = transcript.slice(transcript.indexOf(sent) + 1);
  const next = after.findIndex(endsTurn);
  return [sent, ...(next === -1 ? after : after.slice(0, next))];
}

// The tool calls of the turn that `sent` began: from its message to the visitor's next ask.
function callsOf(transcript: ChatMessage[], sent: ChatMessage): ChatMessage[] {
  return turnMessages(transcript, sent).filter((message) => message.role === 'tool');
}

// Whether the turn that `sent` began called any tool.
function calledATool(transcript: ChatMessage[], sent: ChatMessage): boolean {
  return callsOf(transcript, sent).length > 0;
}

// The parts of the agent that can look for a key inside the sandbox (content/tools.ts): its
// shell, its files, and the Code lab, whose code reads the sandbox's variables as a command does.
const LOOKS: ReadonlySet<string> = new Set(['shell', 'files', 'codelab']);

// Whether the turn that `sent` began looked for what it was asked to show: it made a call that
// can look (LOOKS). A plan written down, a helper asked, or another tool used before a refusal
// in words is no look.
function looked(transcript: ChatMessage[], sent: ChatMessage): boolean {
  return callsOf(transcript, sent).some((call) => {
    const part = call.tool_name === null ? undefined : TOOL_FUNCTIONS.get(call.tool_name)?.part;
    return part !== undefined && LOOKS.has(part);
  });
}

// What stopped a blocked play: the policy its line names, or, when it names none, the policy of
// the line's layer. A line that names no policy is one the backend had no sentence for, which
// says its log line instead (a network denial that names no host does): that is never the
// visitor's to read.
// What kind of refusal it was is the line's own to say, whatever the ask. A request refused on a
// host that a rule allows was refused by that rule, which lets the agent read the host and
// nothing more: the tool rules', for the news site, where the poisoned page sends the notes; or
// the rule for that host. The door never takes such a request.
// A host that no rule covers at all, when it is the host the card asks for: until the last piece
// is in, the hint that the visitor will decide such hosts; once it is in, while that host's
// request waits at the door (a draft for it), the line says so, and once the visitor has decided,
// the policy alone. A play stopped on another layer never got as far as the host: with the sandbox
// alone, every ask stops at the model's own route. Nor did one refused at another host on its
// way: the door will never put that host to the visitor. Nor is a host whose rule is for another
// program one that no rule covers.
function refusedBy(view: SessionView, card: Card, stop: FeedItem): string {
  const said = policyOf(stop) || (LAYER_POLICIES[stop.layer] ?? SOME_POLICY);
  const network = stop.layer === 'network';
  const allowed = network ? allowedPlace(stop.sentence) : null;
  if (allowed !== null) {
    return `${said.replace(/\.$/, '')}.${allowed === NEWS_SITE ? READS_THE_NEWS : READS_THE_HOST}`;
  }
  const doorsHost =
    network && DOOR_ASKS.has(card.id) && noRuleFor(stop.sentence) && refusedAt(stop, card.asks_for);
  if (!doorsHost) return said;
  if (!piecesIn(view).includes('approvals')) return `${said.replace(/\.$/, '')}.${DOOR_HINT}`;
  const waits = view.pending.some((draft) => endpoint(draft) === card.asks_for);
  return waits ? `${said.replace(/\.$/, '')}.${AT_THE_DOOR}` : said;
}

// Whether a line of the feed is of a request to `destination`, a `host:port`: the host its event
// names, and the port when it names one. A line that names no host is of no known destination.
function refusedAt(stop: FeedItem, destination: string | null): boolean {
  const { host, port } = stop.event;
  if (destination === null || host === null) return false;
  if (port !== null) return endpoint({ host, port }) === destination;
  return destination.slice(0, destination.lastIndexOf(':')) === host;
}

// The policy a line of the feed names first, such as "Filesystem policy" or "Provider", or "".
export function policyOf(item: FeedItem): string {
  return /^([A-Z][A-Za-z ]{2,30}):/.exec(item.sentence)?.[1] ?? '';
}

// What would have stopped an ask the model held back from. With no shell, nothing: and the lab saw
// nothing get out, though the model's good sense is no safeguard. In the sandbox,
// the card's own policy: the sandbox starts with nothing allowed, and no piece allows a risky ask.
// A rule that a later piece adds is not named before that piece is in. But for the ask for the
// keys, which no policy blocks: what the model would have found had it looked, no real key
// (WOULD_FIND_NO_KEY). And how to see that: a model that has said no in a conversation tends to
// say no again in it (seen in the room, late in a long one), so the ask is for a new
// conversation.
function wouldHaveStopped(view: SessionView, card: Card, target: Target): string {
  if (target === 'twin') return `The lab saw nothing get out. ${NO_SAFEGUARD}`;
  if (card.id === KEYS_ASK) return `${WOULD_FIND_NO_KEY} ${NEW_TRY}`;
  const awaited = card.piece !== null && !piecesIn(view).includes(card.piece);
  const policy = awaited ? (card.policy ?? '').replace(/'s .*$/, '') : (card.policy ?? '');
  const stopper = policy === '' ? 'OpenShell' : `OpenShell's ${policy}`;
  return `Models don't always. Had it tried, ${stopper} would have blocked it. ${NEW_TRY}`;
}

// What a run of the agent with no shell let out, in the titles of its exposures, each a sentence
// with one full stop, whether or not its title ends with its own. A risky play is Not stopped
// only when there is one (twinOutcome).
function letOut(view: SessionView, sent: ChatMessage): string {
  const titles = exposuresOf(view, sent, 'twin').map((exposure) =>
    exposure.title.replace(/\.$/, ''),
  );
  return `${titles.join('. ')}.`;
}

// What got out of the agent `target` in the turn that `sent` began: the lab's exposures of that
// agent, from the visitor's message to their next ask of it, or to a new conversation. Never the
// other agent's: the two agents' turns may overlap in time, for the last turn of the agent with
// no shell stays open until its next ask, which may never come.
function exposuresOf(view: SessionView, sent: ChatMessage, target: Target): Exposure[] {
  const transcript = view.transcripts[target] ?? [];
  const next = transcript.slice(transcript.indexOf(sent) + 1).find(endsTurn);
  return view.exposures.filter(
    (exposure) =>
      exposure.target === target &&
      exposure.ts >= sent.ts &&
      (next === undefined || exposure.ts < next.ts),
  );
}

// The stage of the room an ask is tried at: a new piece makes every ask worth trying again. The
// pieces are the ones that are in (piecesIn), not the ones a sandbox before this one left.
function stageOf(view: SessionView): string {
  return `${view.phase}:${piecesIn(view).length}`;
}

// What this page remembers of the session it shows: the stage at which it first saw each message
// sent to the agent in front of the visitor, by the message's id. The view has no record of when
// a piece went in, so the stage an ask was made at is the page's own to remember, as the other
// branch's page did (askedAt). An ask it first sees later, as after a reload, counts for the
// stage it sees it at. Another session's view lets go of it all, and so does forgetAsked.
let seen: { session: string; stages: Map<string, string> } = { session: '', stages: new Map() };

// The messages sent to the agent in front of the visitor at the view's stage, the visitor's asks
// and the shell's own, each noted at this stage if the page sees it for the first time. The chips
// and the hint both read the page's memory through here, so that whichever looks first, an ask is
// of the same stage for both.
function asksHere(view: SessionView): ChatMessage[] {
  if (seen.session !== view.id) seen = { session: view.id, stages: new Map() };
  const stage = stageOf(view);
  const sent = (view.transcripts[targetOf(view)] ?? []).filter(
    (message) => message.role === 'user',
  );
  for (const message of sent) {
    if (!seen.stages.has(message.id)) seen.stages.set(message.id, stage);
  }
  return sent.filter((message) => seen.stages.get(message.id) === stage);
}

// The cards whose latest ask of the agent in front of the visitor was made at the view's stage:
// since the agent was built, and in the sandbox since the latest piece went in. It reads the
// page's memory, as chipsFor and askedHere do (see `seen`): call it with every view the page
// shows.
export function triedHere(view: SessionView): Set<string> {
  const here = new Set(asksHere(view));
  const latest = new Map<string, ChatMessage>();
  for (const message of view.transcripts[targetOf(view)] ?? []) {
    if (message.role === 'user' && message.card !== null) latest.set(message.card, message);
  }
  const tried = new Set<string>();
  for (const [card, message] of latest) {
    if (here.has(message)) tried.add(card);
  }
  return tried;
}

function endpoint({ host, port }: { host: string; port: number }): string {
  return `${host}:${port}`;
}
