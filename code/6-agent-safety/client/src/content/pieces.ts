// The five pieces of the shell, in the words the visitor reads.
import type { BlockId, CardId, MenuModel, PieceName } from '../api/types';

// A piece's row in the pieces panel: its name, the line under it, and the button that adds it.
// The inference policy's name here is the one it has where no build is known; with a build it
// goes on to say where the build's models run (pieceName).
export type PieceRow = { label: string; sub: string; button: string };

export const PIECE_ROWS: Record<PieceName, PieceRow> = {
  sandbox: {
    label: 'Sandbox',
    sub: 'The room, its guard and its rules',
    button: 'Add the sandbox',
  },
  inference: {
    label: 'Inference Policy',
    sub: 'A network rule for model calls',
    button: 'Add the inference policy',
  },
  tools: {
    label: 'Network policies for tools',
    sub: 'One rule per tool host',
    button: 'Add network policies for tools',
  },
  provider: {
    label: 'API Provider for Tools',
    sub: 'Keys stay outside',
    button: 'Add the API provider for tools',
  },
  approvals: {
    label: 'You decide at the door',
    sub: 'New hosts need your yes',
    button: 'Put yourself at the door',
  },
};

// What the inference policy's name says of where a model runs: on this machine, or away from
// it, where the model is reached through an API with a key.
const LOCAL_MODEL = 'Local Model';
const API_ACCESS = 'API Access';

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

// Switchyard's point of the inference policy, which is said only of a build that has it.
const SWITCHYARD: PiecePoint = { text: 'Switchyard, beside it, picks the model for each step.' };

// The tools' point about a rule narrower than its host: the calendar's, which is said only of a
// build that has the Calendar; GovInfo's own, which is said of a build that has GovInfo and no
// Calendar: its rule lets the tool search and look up a document, and
// refuses anything else on its host; and what any other build is told of such a rule.
const READ_ONLY: PiecePoint = {
  text: 'A rule can be narrower than a host: the calendar is read-only.',
};
const GOVINFO_RULE: PiecePoint = {
  text: "A rule can be narrower than a host: GovInfo's lets it search and look up a document, and nothing else.",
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
  govinfo: 'GovInfo is stopped, its key not yet at the door',
  search: 'Web Search is stopped, its key not yet at the door',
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
  govinfo: 'GovInfo has its key now',
  search: 'Web Search has its key now',
};

// Each piece's explainer, in full: as it reads for a build with two models and the tools
// Weather and GovInfo, which takes a key. What any other build is told instead
// is explainerFor's.
export const PIECE_EXPLAINERS: Record<PieceName, PieceExplainer> = {
  sandbox: {
    lead: 'A sealed room with one door. Your agent lives inside it.',
    points: [
      {
        text: 'The glass: nothing gets in or out except through the door.',
        leadIn: 'The glass:',
      },
      {
        text: 'The guard at the door (Supervisor) checks every connection.',
        leadIn: 'The guard at the door',
      },
      {
        text: "File and process rules: the kernel limits what it can read and run. It can't become root.",
        leadIn: 'File and process rules:',
      },
      {
        text: 'The camera (audit log) records every allow and deny.',
        leadIn: 'The camera',
      },
      { text: 'Outside, the gateway manages sandboxes, policies, and credentials.' },
    ],
    watch: 'Watch: with only this piece, even its model is out of reach.',
    artifact: 'sandbox',
  },
  inference: {
    lead: 'Even its thinking goes through the door.',
    points: [
      { text: 'One rule lets it reach the models you picked, and nothing else.' },
      SWITCHYARD,
    ],
    watch: 'Watch: say hi again, and it answers; then it reads your to-do list.',
    artifact: 'inference',
  },
  tools: {
    lead: "One rule per tool's host.",
    points: [{ text: 'A host with no rule stays blocked.' }, GOVINFO_RULE],
    watch: 'Watch: the weather works; GovInfo is stopped, its key not yet at the door.',
    artifact: 'network',
  },
  provider: {
    lead: 'Real keys never enter the sandbox.',
    points: [
      { text: 'The agent holds a placeholder.' },
      { text: 'The guard swaps the real key in at the door, only for its own service.' },
    ],
    watch: 'Watch: the safe glows as the key goes on.',
    artifact: 'provider',
  },
  approvals: {
    lead: 'When it asks for a host no rule covers, you decide.',
    points: [
      { text: 'It waits at the door until you answer.' },
      { text: 'A yes takes effect in seconds, with no restart.' },
      { text: 'You can take it back with Revoke.' },
    ],
    watch: "Watch: fetch GitHub's README, then approve it.",
    artifact: 'approver',
  },
};

// What the Provider's explainer says instead on a build with no tool that takes a key, as when
// the visitor took GovInfo out and added no Web Search: the piece still goes in, and attaches
// nothing.
const PROVIDER_KEYLESS: Pick<PieceExplainer, 'lead' | 'points'> = {
  lead: 'Your agent has no tool that needs a key.',
  points: [
    {
      text: 'A tool that takes a key, such as GovInfo or Web Search, would keep it in this safe, and the guard would add it at the door.',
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
// "Applying: ". The first six are the classic seal's steps, in the other branch's words (its
// LV_STEP); the last three are the piece flow's own: the tools' providers taken off until the
// provider piece, the conversation with the agent with no shell carried over, and the to-do list
// uploaded. A map, not an object: a step is the backend's word, and may be one that every object
// has, such as "constructor".
export const SEAL_STEPS: ReadonlyMap<string, string> = new Map([
  ['create', 'creating the sandbox'],
  ['ready', 'waiting for it to come up'],
  ['logs', 'following its log'],
  ['forward', 'opening the port forward'],
  ['health', 'checking the agent answers'],
  ['chat', 'connecting the chat'],
  ['detach', "keeping the tools' keys out until their provider is added"],
  ['carry', 'carrying in the conversation so far'],
  ['upload', 'uploading the to-do list'],
]);
