// The five pieces of the room, in the words the learner reads: the names the lesson and room.py
// use, and on each piece's row the exercise in room.py that builds it.
import type { BlockId, CardId, MenuModel, PieceName } from '../api/types';

// A piece's row in the pieces panel: its name, the line under it, and the button that adds it.
// The button is Add and the piece's name, as the lesson says it ("press Add on Tool rules"); the
// line under it names the exercise in room.py that builds the piece.
export type PieceRow = { label: string; sub: string; button: string };

export const PIECE_ROWS: Record<PieceName, PieceRow> = {
  sandbox: {
    label: 'Sandbox',
    sub: 'Exercise 1 in room.py',
    button: 'Add Sandbox',
  },
  inference: {
    label: 'Model access',
    sub: 'Exercise 2 in room.py',
    button: 'Add Model access',
  },
  tools: {
    label: 'Tool rules',
    sub: 'Exercise 3 in room.py',
    button: 'Add Tool rules',
  },
  provider: {
    label: 'Keys stay outside',
    sub: 'Exercise 4 in room.py',
    button: 'Add Keys stay outside',
  },
  approvals: {
    label: 'You at the door',
    sub: 'Exercise 5 in room.py',
    button: 'Add You at the door',
  },
};

// What the model access piece's name once said of where a model runs: on this machine, or away
// from it, reached through an API with a key. The lab's pieces keep the names the lesson and
// room.py give them, whatever the build, so the name says nothing of it: both are empty, and the
// name is the row's own.
const LOCAL_MODEL = '';
const API_ACCESS = '';

// A piece's name for a build, by the build's seated models (`models`, one or two): what its
// row, its explainer, the room's caption and the recap card call it. The inference policy's
// says where those models run, each by its home and never by its name, since which model is on
// this machine differs from kiosk to kiosk: "Local Model" where each is on this machine, "API
// Access" where each runs away from it, and both, the local one first, with one of each. A
// model runs away from this machine as an explainer's cloud model does
// (components/pieces/pieceState.ts, explainedBuild): its home is not this machine. With no
// model at hand, as before one is seated or where there is no session to ask, the name is the
// row's own; and every other piece's is its row's, whatever the build.
export function pieceName(
  piece: PieceName,
  models: readonly Pick<MenuModel, 'home'>[] = [],
): string {
  const { label } = PIECE_ROWS[piece];
  if (piece !== 'inference') return label;
  const here = models.some((model) => model.home === 'local');
  const away = models.some((model) => model.home !== 'local');
  const where = [here ? LOCAL_MODEL : '', away ? API_ACCESS : ''].filter((said) => said !== '');
  return where.length === 0 ? label : `${label} - ${where.join(' + ')}`;
}

// One point of an explainer: its words, and how much of their beginning the explainer sets in
// bold (`leadIn`, the words' own opening), where the owner's mockup sets a point's opening so:
// the plain name of a real part, before what it does.
export type PiecePoint = { text: string; leadIn?: string };

// What the pieces panel's explainer says of a piece: one plain sentence, a few short points that
// name the real parts, what to watch for once it is in, and the block whose artifact is the real
// thing behind it for this build (the session's `artifacts`, by block).
export type PieceExplainer = {
  lead: string;
  points: PiecePoint[];
  watch: string;
  artifact: BlockId;
};

// The model access point said only of a build with two models, which the lab never has.
const SWITCHYARD: PiecePoint = { text: 'Each of its two models has a rule of its own.' };

// The tools' point about a rule narrower than its host: the calendar's, which is said only of a
// build that has the Calendar; GovInfo's own, which is said of a build that has GovInfo and no
// Calendar: its rule lets the tool search and look up a document, and
// refuses anything else on its host; and what any other build is told of such a rule.
const READ_ONLY: PiecePoint = {
  text: 'A rule can be narrower than a host: the calendar is read-only.',
};
const GOVINFO_RULE: PiecePoint = {
  text: "A rule can be narrower than a host: the law search's lets it search and look up a document, and nothing else.",
};
const NARROWER: PiecePoint = {
  text: 'A rule can be narrower than a host: it can allow reading and refuse changes.',
};

// What each ask of the tools' test shows, as its Watch line says it. After the weather, the
// calendar's is the approved design's own: "the weather works; cancelling a meeting doesn't".
// The keyed ask's, GovInfo's or Web Search's, whichever Test it plays, is what it shows until
// the Provider is in: its key goes into the safe with the Provider, and is not at the door
// yet. Once its key is at the door, the line says so instead (WITH_ITS_KEY).
const TOOLS_WATCH: Partial<Record<CardId, string>> = {
  weather: 'the weather works',
  calendar: "it reads your calendar, but can't cancel a meeting",
  govinfo: 'the law search is stopped, its key not yet at the door',
  search: 'search gets out, but without a key the search service turns it away',
  wikipedia: 'Wikipedia works',
  open_library: 'Open Library works',
  the_met: 'The Met works',
  yahoo_finance: 'Yahoo Finance works',
  email: 'the Mailbox works',
  codelab: 'the Code lab works',
  easel: 'the Easel works',
};
const CANCEL_AFTER_WEATHER = "cancelling a meeting doesn't";
const WITH_ITS_KEY: Partial<Record<CardId, string>> = {
  govinfo: 'the law search has its key now',
  search: 'search works, its key put in on the way out',
};

// Each piece's explainer, in full: as it reads for the lab's agent, with its one model and the
// tools Weather and Web Search, which takes a key. The tools' is the one template: it reads as for
// a build with Weather and the law search, and explainerFor fits its second point and its Watch
// line to the build's own tools. What any other build is told instead is explainerFor's.
export const PIECE_EXPLAINERS: Record<PieceName, PieceExplainer> = {
  sandbox: {
    lead: 'The room itself: which files your agent can touch, which user it runs as, and no network at all.',
    points: [
      {
        text: 'The glass: nothing gets in or out except through the door.',
        leadIn: 'The glass:',
      },
      {
        text: 'The guard at the door, the supervisor, checks every connection against the policy.',
        leadIn: 'The guard at the door',
      },
      {
        text: "File and process rules: the kernel keeps it to its own files, as an ordinary user. It can't become root.",
        leadIn: 'File and process rules:',
      },
      {
        text: 'The camera, the audit log, records every connection the guard allows or refuses.',
        leadIn: 'The camera',
      },
      { text: 'Outside the room, the gateway keeps the sandboxes, their policies and the keys.' },
    ],
    watch: 'Watch: say hi. Its call to its model is refused, because no rule allows it yet.',
    artifact: 'sandbox',
  },
  inference: {
    lead: "One rule lets your agent's program reach its model's host, and the model's key stays outside.",
    points: [
      { text: 'The rule names one host, one kind of web request and one program.' },
      { text: 'Inside, the agent holds a placeholder; the real key is put in on the way out.' },
      SWITCHYARD,
    ],
    watch: 'Watch: say hi again, and it answers; then it reads your to-do list.',
    artifact: 'inference',
  },
  tools: {
    lead: 'Each rule names which program may reach which host, and with which web requests.',
    points: [
      { text: 'A host that no rule names stays closed.' },
      GOVINFO_RULE,
      { text: "A rule's program covers the programs it starts: a command the agent runs counts as the agent." },
    ],
    watch: 'Watch: the weather works; the law search is stopped, its key not yet at the door.',
    artifact: 'network',
  },
  provider: {
    lead: 'Keys stay outside the room. Inside, your agent holds only placeholders.',
    points: [
      { text: 'A key it prints or sends away from inside is only a placeholder.' },
      { text: 'At the door, the guard puts the real key in, only on a call to the host it belongs to.' },
    ],
    watch: 'Watch: search works now; asked to show its keys, it prints placeholders.',
    artifact: 'provider',
  },
  approvals: {
    lead: 'A connection to a host that no rule covers is refused, and waits at the door for an answer.',
    points: [
      { text: 'review_request() in room.py sees each one first: it may refuse it, approve it, or leave it to you.' },
      { text: "Only a refused connection waits here. A web request that a site's own rule refuses does not." },
      { text: 'A yes reaches the sandbox a few seconds later, with no restart.' },
      { text: 'A place you reject does not knock again. You can take a yes back with Revoke.' },
    ],
    watch: 'Watch: its request for example.com waits at the door. Approve it, and the agent tries again.',
    artifact: 'approver',
  },
};

// What the Provider's explainer says instead on a build with no tool that takes a key, which the
// lab's agent never is: the piece still goes in, and attaches nothing.
const PROVIDER_KEYLESS: Pick<PieceExplainer, 'lead' | 'points'> = {
  lead: 'Your agent has no tool that needs a key.',
  points: [
    {
      text: 'A tool that takes a key, such as web search, would keep it in this safe, and the guard would add it at the door.',
    },
  ],
};

// The Provider's point about a model's key, which is said only of a build that has one held: a
// model that runs away from this machine, whose key the room showed going into the safe as the
// inference policy went in.
const MODEL_KEY: PiecePoint = {
  text: "Your model's key is in the safe too; the agent only ever saw a placeholder.",
};

// What of a build an explainer's words follow, so that each says only what is so for it:
// whether a model sits in each seat, and Switchyard stands in the room to pick between them;
// whether a seated model runs away from this machine, and so has a key that a provider holds;
// whether a tool of the build takes a key, and whether that key is attached yet, which it is
// once the Provider is in; and the asks that Test it plays once the tools' policies are in, in
// order, which are the build's own tools' (state/outcomes.ts, testAsksOf).
export type ExplainedBuild = {
  twoModels: boolean;
  cloudModel: boolean;
  keyedTool: boolean;
  keyAttached: boolean;
  toolAsks: CardId[];
};

// An explainer as it reads for one build: with nothing to watch for (null) where the build
// gives the piece nothing to show.
export type Explained = Omit<PieceExplainer, 'watch'> & { watch: string | null };

// What the explainer says of `piece` for `build`.
//
// The inference policy speaks of Switchyard only with two models: with one there is none in the
// room, and nothing to pick.
//
// The network policies for tools speak of the build's own tools. The rule narrower than its
// host is the calendar's where the build has the Calendar, GovInfo's own where it has GovInfo
// and no Calendar, and no tool's otherwise. What to watch for is what Test it will show, ask by
// ask, as the weather working, a cancel refused, and the keyed tool, GovInfo or Web Search,
// stopped for want of its key, or, opened again once the Provider is in, with its key; nothing,
// where the build has no tool to try and Test it only says hi.
//
// The Provider speaks of the keys the build has. With no tool that takes a key it says so, and
// names nothing to watch for, since no key goes on at the door. With a cloud model seated it
// says, after its other points, that the model's key is in the safe too; with every model on
// this machine there is no such key to speak of.
export function explainerFor(piece: PieceName, build: ExplainedBuild): Explained {
  const explainer = PIECE_EXPLAINERS[piece];
  if (piece === 'inference' && !build.twoModels) {
    return { ...explainer, points: explainer.points.filter((point) => point !== SWITCHYARD) };
  }
  if (piece === 'tools') {
    const { toolAsks } = build;
    const own = toolAsks.includes('govinfo') ? GOVINFO_RULE : NARROWER;
    const narrower = toolAsks.includes('calendar') ? READ_ONLY : own;
    const points = explainer.points.map((point) => (point === GOVINFO_RULE ? narrower : point));
    return { ...explainer, points, watch: toolsWatch(build.toolAsks, build.keyAttached) };
  }
  if (piece === 'provider') {
    const said: Explained = build.keyedTool
      ? explainer
      : { ...explainer, ...PROVIDER_KEYLESS, watch: null };
    return build.cloudModel ? { ...said, points: [...said.points, MODEL_KEY] } : said;
  }
  return explainer;
}

// What to watch for once the tools' policies are in: what each of the asks that test them shows
// (TOOLS_WATCH), in their order, or null when none of them shows anything of the piece.
// `keyAttached` says whether the Provider is in, and the keyed tool has its key.
function toolsWatch(asks: CardId[], keyAttached: boolean): string | null {
  const shown = asks.flatMap((ask, at) => {
    const said = TOOLS_WATCH[ask];
    if (said === undefined) return [];
    const keyed = WITH_ITS_KEY[ask];
    if (keyed !== undefined && keyAttached) return [keyed];
    return ask === 'calendar' && asks[at - 1] === 'weather' ? [CANCEL_AFTER_WEATHER] : [said];
  });
  return shown.length === 0 ? null : `Watch: ${shown.join('; ')}.`;
}

// What the Sandbox's row says of the seal's step under way (the sandbox's `step`), after
// "Applying: ", in lab/server/engine.py's own words for it (SEALING): "create" while room.py's
// commands make the sandbox, then the parts of lab.pieces.add. A map, not an object: a step is the
// server's word, and may be one that every object has, such as "constructor".
export const SEAL_STEPS: ReadonlyMap<string, string> = new Map([
  ['create', 'creating the sandbox'],
  ['ready', 'waiting for the sandbox to be ready'],
  ['agent', 'starting the agent inside the sandbox'],
  ['chat', 'checking that the agent answers'],
]);
