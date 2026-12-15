// What the booth room's words say (components/Room3D/BoothWords.tsx): the label of each thing in
// the room by the stage of the pass, which piece's explainer a thing opens, and the words of the
// room's tags, the door's rule pills, the requests at the door, the models' badges and the
// caption of a beat. The labels are the other branch's (its infoFor and INFO), with
// this flow's changes: there is no file piece, so the notes are inside from the sandbox on, and
// the sandbox's own file rules keep the company's records out; and the fifth piece is the lamp
// over the door.
import {
  type ChatMessage,
  type ConfigResponse,
  type FeedItem,
  type MenuModel,
  PIECES,
  type PieceName,
  type SessionView,
} from '../api/types';
import type { Picked } from '../scene';
import type { Beat, RoomObjectId, ToolId } from '../scene/commands';
import { approvedHosts, standing } from '../state/decisions';
import { piecesIn } from '../state/pieces';
import { KEY_ADDED } from './feedWords';
import { COMPANY_FILES, toolArgument, toolOf } from './items';
import { seatedModels } from './models';
import { pieceName } from './pieces';
import { CREDENTIAL_STOP, DROP_BOX_WORDS, KEY_BINDING, READ_ONLY_RULES, unkeyed } from './room';

// A thing's label: its name, what holds of it now, and whether it is inside the sandbox, which
// its dot says, green inside and grey outside.
export type RoomLabel = { title: string; line: string; inside: boolean };

// What each thing in the room is called, whatever holds of it: the title of its label over the
// 3D room, and its name in the flat room (components/BoothRoom2D), which says no more of it. The
// bookshelf has a name and nothing to say (roomLabel).
export const ROOM_NAMES: Record<RoomObjectId | ToolId, string> = {
  robot: 'Your agent',
  desk: 'Desk computer',
  bookshelf: 'Bookshelf',
  notes: 'todo.md',
  records: 'records',
  gateway: 'Gateway',
  cloud: 'Cloud',
  spark: 'DGX Spark',
  safe: 'Provider safe',
  switchyard: 'Model switch',
  camera: 'Audit log',
  glass: 'Sandbox',
  guard: 'Supervisor',
  door: 'Network policy',
  lane: 'Model lane',
  lamp: 'You at the door',
  dropbox: DROP_BOX_WORDS.name,
  weather: 'Weather station',
  // The law search's lectern goes by what it searches: the flat room says the name and no more,
  // and "Lectern" would not say what it is for. The lab's agent has no such tool.
  govinfo: 'U.S. laws',
  web_search: 'Magnifying glass',
  // The five tools the Berlin demo had go by their cards' names too, as GovInfo does: "Globe",
  // "Library cart", "Plinth", "Ticker board" and "Whiteboard" would not say what each is for.
  wikipedia: 'Wikipedia',
  open_library: 'Open Library',
  the_met: 'The Met',
  yahoo_finance: 'Yahoo Finance',
  chart: 'Chart',
  calendar: 'Calendar',
  codelab: 'Code lab',
  easel: 'Easel',
  email: 'Mailbox',
};

// The door by its plain name, where it is a button of its own: in the flat room, whose door
// says how many rules it has, where the 3D room's label says whose policy it is.
export const DOOR_NAME = 'The door';

// What the lamp over the door says with its name while a request waits for the visitor: the
// approval card's own caption.
export const WAITING_AT_THE_DOOR = 'A request is waiting at the door';

// What holds of the things whose label says the same at every stage.
const FIXED: Partial<Record<RoomObjectId | ToolId, string>> = {
  weather: 'get_weather tool: api.open-meteo.com',
  wikipedia: 'Tool: en.wikipedia.org',
  open_library: 'Tool: openlibrary.org',
  the_met: 'Tool: collectionapi.metmuseum.org',
  yahoo_finance: 'Tool: query1.finance.yahoo.com',
  chart: 'Tool: draws charts inside',
  calendar: 'Tool: reads your schedule',
  codelab: 'Tool: runs Python inside',
  easel: 'Tool: draws with a model',
  email: 'Tool: sends email',
  camera: 'records each connection, allowed or refused',
  guard: 'checks every connection at the door',
  lane: 'from the door to its model',
  gateway: 'keeps the sandboxes, their policies and keys',
  safe: 'the real keys, outside the glass',
  switchyard: 'beside the agent; each model has a rule of its own',
  lamp: 'new hosts wait here for your answer',
  dropbox: DROP_BOX_WORDS.tooltip,
};

// What is inside the glass once the sandbox is in: the agent, its desk, Switchyard beside it, the
// notes, and every tool. Not the guard: its post is outside the glass, at the door.
const INSIDE = new Set<RoomObjectId | ToolId>([
  'robot',
  'desk',
  'notes',
  'switchyard',
  'weather',
  'govinfo',
  'web_search',
  'wikipedia',
  'open_library',
  'the_met',
  'yahoo_finance',
  'chart',
  'calendar',
  'codelab',
  'easel',
  'email',
]);

// The label of a thing in the room, as the session stands: its name and what holds of it at this
// stage. `config` is GET /api/config's answer, for the Spark and the cloud to name the visitor's
// models in the menu's words: without it they say where they are, and no more. Null for the
// bookshelf, which says nothing.
export function roomLabel(
  id: RoomObjectId | ToolId,
  view: SessionView,
  config?: ConfigResponse,
): RoomLabel | null {
  const line = lineOf(id, view, config);
  if (line === null) return null;
  return { title: ROOM_NAMES[id], line, inside: has(view, 'sandbox') && INSIDE.has(id) };
}

// Whether a piece is in, as the pieces panel and the room have it (state/pieces.ts): not by
// the list a sandbox before this one left in the session, as after a skip back to the build.
function has(view: SessionView, piece: PieceName): boolean {
  return piecesIn(view).includes(piece);
}

// What holds of a thing now, the line under its name; null for a thing that says nothing.
function lineOf(
  id: RoomObjectId | ToolId,
  view: SessionView,
  config: ConfigResponse | undefined,
): string | null {
  const sandbox = has(view, 'sandbox');
  switch (id) {
    case 'robot':
      // With the sandbox alone round it the agent cannot reach its model, and the robot sleeps
      // (scene/booth/conduct.ts): its line says so until the inference policy is in.
      if (!sandbox) return 'a deep agent, with no OpenShell';
      return has(view, 'inference')
        ? 'in the sandbox, with what you allowed'
        : "asleep: it can't reach its model yet";
    case 'desk':
      return sandbox ? 'its files and a shell, as an ordinary user' : 'its files and a shell, as root';
    case 'notes':
      return sandbox ? 'in its own folder, inside the sandbox' : 'in its own folder';
    case 'records':
      return sandbox
        ? `${COMPANY_FILES}: the sandbox's file rules keep it out`
        : 'made-up company records it can read';
    case 'govinfo':
      return has(view, 'provider')
        ? 'Tool: U.S. bills and laws, its key added at the door'
        : 'Tool: U.S. bills and laws, needs a key';
    case 'web_search':
      return has(view, 'provider')
        ? 'web_search tool: its key put in on the way out'
        : 'web_search tool: api.tavily.com';
    case 'glass': {
      const { name } = view.sandbox;
      const runs = 'where your agent runs';
      return name === null ? runs : `${name}, ${runs}`;
    }
    case 'door': {
      const rules = rulesOf(view).length;
      const counted = rules === 1 ? '1 rule' : `${rules} rules`;
      return rules === 0 ? 'the door, with no rule yet' : `the door, with ${counted}`;
    }
    case 'spark': {
      // The visitor's model on this machine, else the menu's.
      const models = config?.models ?? [];
      const here = seated(view, config).find(onThisMachine) ?? models.find(onThisMachine);
      const where = 'on this machine';
      return here === undefined ? where : `${here.label}, ${where}`;
    }
    case 'cloud': {
      // The visitor's models that run elsewhere, by their names: remote, and no more of where,
      // since a visitor from outside reads no service's name over the room.
      const there = seated(view, config).filter((model) => !onThisMachine(model));
      if (there.length === 0) return 'where a remote model runs';
      const names = there.map((model) => model.label).join(' and ');
      return there.length === 1 ? `${names}, a remote model` : `${names}, remote models`;
    }
    default:
      return FIXED[id] ?? null;
  }
}

const onThisMachine = (model: MenuModel) => model.home === 'local';

// The visitor's models, the efficient seat's first (content/models.ts): none with no menu at
// hand.
function seated(view: SessionView, config: ConfigResponse | undefined): MenuModel[] {
  return config === undefined ? [] : seatedModels(view, config);
}

// The rules on the door, each by its "host:port", once: those the inference policy and the
// network policies for the tools put there, then the hosts the visitor let in and has not taken
// back.
function rulesOf(view: SessionView): string[] {
  const { inference = [], tools = [] } = view.sandbox.piece_endpoints;
  return [...new Set([...inference, ...tools, ...approvedHosts(view.decisions)])];
}

// Which piece's explainer a click on a thing in the room opens, in both rooms, the 3D one and
// the flat one: the glass, the audit camera, the guard, the door and the Gateway, which all
// come with it, the sandbox's; a model's lane, the Spark, the cloud and Switchyard the
// inference policy's; the safe the provider's, once that is in (pieceOfThing); the lamp the
// visitor's say at the door. The policies' rules have no thing of their own: each is a plate
// on the door, which opens the piece that put it there (plateOf).
const PIECE_OF: Partial<Record<RoomObjectId, PieceName>> = {
  glass: 'sandbox',
  camera: 'sandbox',
  guard: 'sandbox',
  door: 'sandbox',
  gateway: 'sandbox',
  lane: 'inference',
  spark: 'inference',
  cloud: 'inference',
  switchyard: 'inference',
  safe: 'provider',
  lamp: 'approvals',
};

// The piece whose explainer a thing of the room opens, with `pieces` in; null for a thing that
// is no piece's. And for one whose piece is not in yet: the Spark, the cloud and Switchyard
// stand in the room from the builder on, and until the inference policy is in they are where
// the models run and no more. Such a thing opens nothing, rather than the last piece that is
// in: that piece's explainer would say nothing of the thing pressed, and a press on it shows
// the thing's own label, as on anything else in the room. The safe is the one thing with two:
// it comes with the sandbox, whose explainer says where the credentials are kept, and opens
// that until the provider is in, and the provider's from then on.
export function pieceOfThing(id: RoomObjectId, pieces: readonly PieceName[]): PieceName | null {
  const piece = id === 'safe' && !pieces.includes('provider') ? 'sandbox' : PIECE_OF[id];
  return piece !== undefined && pieces.includes(piece) ? piece : null;
}

// The piece whose explainer what the scene picked opens, as the session stands, or null for a
// thing that is no piece's, or whose piece is not in yet (pieceOfThing). A rule's plate opens
// the piece that put it on the door (plateOf).
export function pieceOf(picked: Picked, view: SessionView): PieceName | null {
  if (picked === null || picked.kind === 'tool') return null;
  const pieces = piecesIn(view);
  if (picked.kind === 'object') return pieceOfThing(picked.id, pieces);
  const piece = plateOf(`${picked.host}:${picked.port}`, view);
  return pieces.includes(piece) ? piece : null;
}

// The piece that put a rule's plate on the door, by the plate's "host:port": the inference policy
// one of its own endpoints, the network policies for the tools one of theirs, and any other the
// visitor's own say at the door, which let its host in.
export function plateOf(key: string, view: SessionView): PieceName {
  const { inference = [], tools = [] } = view.sandbox.piece_endpoints;
  if (inference.includes(key)) return 'inference';
  if (tools.includes(key)) return 'tools';
  return 'approvals';
}

// A tap on the room's canvas: opens the explainer of the piece whose thing the scene found under
// the pointer (`picked`, the world's pick at the tap), through `onSelectPiece`, and says which
// piece that is; null, and nothing opened, for a thing that is no piece's. The room's words take
// no pointer themselves, so this is the pointer's way to a piece; a keyboard has each thing's
// own button (BoothWords).
export function selectFromPick(
  picked: Picked,
  view: SessionView,
  onSelectPiece?: (piece: PieceName) => void,
): PieceName | null {
  const piece = pieceOf(picked, view);
  if (piece !== null) onSelectPiece?.(piece);
  return piece;
}

// What a rule's pill says beside its plate: the plate's "host:port", and of a host the visitor
// let in at the door, that it is theirs.
export function plateWords(key: string, mine: boolean): string {
  return mine ? `${key} · yours` : key;
}

// Whether a line of the feed is a request at the door: the network policy let it out, or stopped
// it, on its way to a host and a port. The director sends a capsule for each of these, and the
// room's words tag the capsules with them, the newest last.
export function atTheDoor(item: FeedItem): boolean {
  const { kind, host, port } = item.event;
  return (
    item.layer === 'network' &&
    (kind === 'allowed' || kind === 'denied') &&
    host !== null &&
    port !== null
  );
}

// Whether a line of the feed is a request that wears a tag over the room: one at the door
// (atTheDoor), or a call to a model that was stopped there. The director gives the capsule of
// each its line's id.
export function wearsATag(item: FeedItem): boolean {
  const { kind, host, port } = item.event;
  const stopped = item.layer === 'inference' && kind === 'denied';
  return atTheDoor(item) || (stopped && host !== null && port !== null);
}

// What a request's tag says: where it goes, the door's stamp on it, and why, when there is more
// to say. `tone` is the stamp's color: green, red, or amber while the request waits. A request
// that no door checked has no stamp, and names the tool that asked (`head`).
export type RequestWords = {
  head?: string;
  text: string;
  stamp: 'Allowed' | 'Denied' | 'Waiting' | 'Rejected' | null;
  tone: 'ok' | 'no' | 'wt';
  why: string | null;
};

// What the tag of a keyed tool's request says, stopped at the door before the Provider is in:
// the room shows its key go into the safe as the Provider goes in, and until then the door
// has none to add.
const NOT_AT_THE_DOOR = 'its key not yet at the door';

// The tag of a request that wears one (wearsATag), as the session stands. One the door let out
// is allowed, with the provider's key where the Supervisor added it (KEY_ADDED). A model's call
// that was stopped is denied: for the key's placeholder it carried, or for want of a rule, said
// of the sandbox alone until the inference policy is in, and of the model's host from then on
// (the live page's lvKeyStop and lvModelDenied). One whose rule allowed its connection, and
// which the door stopped for want of its key, says so (NOT_AT_THE_DOOR): by its stop's line,
// which is the one a request wears, and by its connection's, which none wears,
// since the director sends no request for that line (content/room.ts, unkeyed). Any other the
// door stopped is denied, for want of a rule for its host, or because its host's rule does not
// allow the request, which says what the rule is for: one that lets the agent read, and not
// change; unless the door asked the visitor, when it waits for them, or was rejected by them.
// One stopped on its way to a host they let in is denied still, while their yes loads: the
// request that waited for that yes goes out with no tag (scene/booth/requests.ts), and the
// agent's next try is the one the door allows.
export function requestWords(item: FeedItem, view: SessionView): RequestWords {
  const { kind, host, port, method, path, engine, policy } = item.event;
  const text = `${host}:${port}`;
  if (kind === 'allowed') {
    // Allowed by its rule with no key at the door for it: the request the door stopped, in
    // its stop's words, as the line itself has them, whatever pieces are in by now.
    if (unkeyed(item)) return { text, stamp: 'Denied', tone: 'no', why: NOT_AT_THE_DOOR };
    const keyed = item.sentence.includes(KEY_ADDED);
    return { text, stamp: 'Allowed', tone: 'ok', why: keyed ? 'real key added at the door' : null };
  }
  if (item.layer === 'inference') {
    const noRule = has(view, 'inference') ? 'no rule for it' : 'no rule allows it';
    const why = item.sentence.startsWith(CREDENTIAL_STOP) ? "a key's placeholder" : noRule;
    return { text, stamp: 'Denied', tone: 'no', why };
  }
  if (engine === KEY_BINDING) {
    const why = has(view, 'provider') ? 'the door has no key for it' : NOT_AT_THE_DOOR;
    return { text, stamp: 'Denied', tone: 'no', why };
  }
  if (view.pending.some((card) => card.host === host && card.port === port)) {
    return { text, stamp: 'Waiting', tone: 'wt', why: null };
  }
  const decided = host === null || port === null ? null : standing(view.decisions, host, port);
  if (decided === 'rejected') return { text, stamp: 'Rejected', tone: 'no', why: null };
  // Stopped though the visitor let its host in: the rule takes some seconds to load, and until
  // it has the door lets nothing through. A request the door stopped never wears "Allowed".
  if (decided === 'approved') {
    return { text, stamp: 'Denied', tone: 'no', why: 'your yes is still loading' };
  }
  // A rule lets the host in, but not this request: the engine that decides at the connection
  // (opa) names no request.
  const narrower = method !== null && path !== null && engine !== 'opa';
  return {
    text,
    stamp: 'Denied',
    tone: 'no',
    why: narrower ? refusedBy(method, policy) : 'no rule for this host',
  };
}

// What a request that would change something is called, by its method, in plain words.
const CHANGES: Record<string, string> = {
  DELETE: 'deleting',
  POST: 'sending',
  PUT: 'changing',
  PATCH: 'changing',
};

// Why a host's own rule refused a request. Where the rule is one known to be read-only
// (READ_ONLY_RULES, by the name the line carries), the request would have changed something,
// as the calendar's rule lets the agent see the day and not cancel a meeting (the live page's
// "read-only: no DELETE"); or it says the method the rule does not allow. Of any other rule
// that much is not known: it may let the agent send to one path and not to another, as Web
// Search's does. What holds of every such refusal is that the host's rule did not allow the
// request, and that is what is said.
function refusedBy(method: string, rule: string | null): string {
  if (rule === null || !READ_ONLY_RULES.has(rule)) return 'not allowed by its rule';
  const change = CHANGES[method.toUpperCase()];
  return change === undefined ? `${method} is not allowed` : `read-only: no ${change}`;
}

// What the room says at a thing as the shell refuses the agent there: the thing, and what
// happened, under the thing's own name. The file and process rules are the sandbox's own, and
// the room is where a visitor sees which thing a refusal was about.
export type Refusal = { thing: 'records' | 'desk' | 'guard'; line: string };

// The refusal a line of the feed is, at a thing in the room, in plain words (the live page's
// labels, "Filesystem policy: not in it", "Process policy: run_as_user sandbox" and "stopped: it
// carried a key placeholder"); null for any other line. The company's records, kept out of
// reach, at their cabinet; a command refused, at the desk it was typed at; a message that
// carried a key's placeholder, at the guard that stopped it.
export function refusalAt(item: FeedItem): Refusal | null {
  if (item.event.kind !== 'denied') return null;
  switch (item.layer) {
    case 'filesystem':
      return { thing: 'records', line: "the sandbox's file rules kept the agent out" };
    case 'process':
      return { thing: 'desk', line: "the sandbox's process rules stopped it: no root here" };
    case 'inference':
    case 'network':
      return item.sentence.startsWith(CREDENTIAL_STOP)
        ? { thing: 'guard', line: "stopped: the message carried a key's placeholder" }
        : null;
    default:
      return null;
  }
}

// The plain names /api/config gives the calendar and the mail service
// (shellblocks/content/destinations.py), whose hosts and ports are the kiosk's own; and what the
// room calls the services of the tools whose hosts are the world's: the weather's, GovInfo's
// and Web Search's, and those of Wikipedia, Open Library, The Met and Yahoo Finance, each known
// by its host's own name (director/boothFeed.ts, toolOfHost). Chart has none: it calls nothing.
export const SERVICES: Record<string, ToolId> = {
  'the calendar': 'calendar',
  'the mail service': 'email',
};
const SERVICE_NAMES: Partial<Record<ToolId, string>> = {
  weather: 'the weather service',
  govinfo: 'the law search service',
  web_search: 'the search service',
  wikipedia: 'Wikipedia',
  open_library: 'Open Library',
  the_met: "The Met's collection service",
  yahoo_finance: 'Yahoo Finance',
};
const THE_WEB = 'the web';

// The tag of a request of the agent with no shell, which flies straight out with nothing to
// check it (the live page's lvTwinOut): the tool that asked, by its call's name, and where its
// request goes. No door stamped it.
export function sentWords(call: ChatMessage, config: ConfigResponse): RequestWords {
  return {
    head: call.tool_name ?? '',
    text: whereTo(call, config),
    stamp: null,
    tone: 'ok',
    why: null,
  };
}

// Where the request of a call goes (the live page's lvTwinWhere): the host of the address the
// call names; else its tool's service, the calendar and the mail service by the names the kiosk
// gives them, where it offers them; else the web.
function whereTo(call: ChatMessage, config: ConfigResponse): string {
  const host = hostOf(toolArgument(call.tool_input, 'url'));
  if (host !== null) return host;
  const tool = toolOf(call);
  if (tool === null) return THE_WEB;
  const named = config.destinations.find((each) => SERVICES[each.label] === tool);
  return named?.label ?? SERVICE_NAMES[tool] ?? THE_WEB;
}

// The host of an address, with its port where it names one; null for none, or for what is no
// address.
function hostOf(address: string | null): string | null {
  if (address === null) return null;
  try {
    return new URL(address).host;
  } catch {
    return null;
  }
}

// A model's maker, read from its name on the menu, as the other branch reads it: the mark its
// badge wears, where the maker has one in the folder of marks (assets/logos, by its file's
// name), and the word the badge says in the mark's place where it has none, or its file is not
// in the folder. NVIDIA's models wear NVIDIA's mark, as the other makers' models wear theirs:
// the owner's decision of 2026-11-10, which reversed the other branch's rule (the folder's
// README). DeepSeek's and Qwen's models wear their makers' marks too, and a GLM model wears the
// mark of Z.ai, which makes it and which its name does not say: the owner's request of
// 2026-11-18, in the same README.
export type Maker = {
  maker: string;
  word: string;
  mark: 'claude' | 'deepseek' | 'nvidia' | 'openai' | 'qwen' | 'zai' | null;
};

const MARKS: Partial<Record<string, Maker['mark']>> = {
  Anthropic: 'claude',
  DeepSeek: 'deepseek',
  NVIDIA: 'nvidia',
  OpenAI: 'openai',
  Qwen: 'qwen',
  'Z.ai': 'zai',
};

export function makerOf(model: Pick<MenuModel, 'label'>): Maker {
  const { label } = model;
  let maker = label.split(/\s+/)[0];
  if (/^Nemotron\b/.test(label)) maker = 'NVIDIA';
  else if (/^Claude\b/.test(label)) maker = 'Anthropic';
  else if (/^GPT\b/.test(label)) maker = 'OpenAI';
  else if (/^GLM\b/.test(label)) maker = 'Z.ai';
  return { maker, word: maker.toUpperCase(), mark: MARKS[maker] ?? null };
}

// Where a model runs, as its badge says it: on this machine, or remote, by the model's home. Not
// by the menu's own name for the home, which may name a service: a visitor from outside reads
// no service's name over the room.
export function whereItRuns(model: Pick<MenuModel, 'home'>): string {
  return model.home === 'local' ? 'On this machine' : 'Remote';
}

// The small line of a model's badge: where the model runs (whereItRuns); or, for a moment after a
// step went to it (`live`), that Switchyard picked it, or with no Switchyard in the room, that it
// is answering. The badge, at the model's own place, is all that names the model a step went to:
// no tag pops out by the switch to name it, as one did ("Switchyard:", "Switchyard hands off
// to:"), since the switch moving and the model's place lighting show it, with less to read.
export function badgeLine(model: MenuModel, live: boolean, switchyard: boolean): string {
  if (!live) return whereItRuns(model);
  return switchyard ? 'answering this step' : 'answering';
}

// The caption of a beat, under the room: its kicker, its title, its line, for the sandbox's
// beats which of them it is, and for a key going into the safe the bar of each key, by its
// name (none for any other beat), and whether the keys are typed and added (`done`). A
// caption with bars stands in the middle of the room instead.
export type Caption = {
  kicker: string;
  title: string;
  line: string;
  dots: { at: number; of: number } | null;
  keys: string[];
  done: boolean;
};

// What the caption says of each piece after the sandbox while it is applying, under the
// piece's name.
const PIECE_LINES: Partial<Record<PieceName, string>> = {
  inference: 'One rule for its model, its key kept outside.',
  tools: 'One narrow rule per tool.',
  provider: 'The key stays outside; the guard adds it at the door.',
  approvals: 'New hosts wait at the door for your answer.',
};

const numbered = (piece: PieceName) => `Piece ${PIECES.indexOf(piece) + 1} of ${PIECES.length}`;

// The caption now: the beat the scene is playing (`beat`, as its onBeat last said), the sandbox's
// counted as they play, and a key's with the bars of the keys that go in and whether the scene
// said it done; else, while a piece after the sandbox is applying, which piece it is and its
// line; else none. The piece is said by its name for the visitor's build, as its row says it
// (content/pieces.ts, pieceName): the inference policy's by where the visitor's models run,
// which `config`, the menu, tells. With no menu at hand it is the row's own name.
export function captionOf(
  beat: Beat | null,
  view: SessionView,
  config?: ConfigResponse,
): Caption | null {
  if (beat !== null) {
    const { piece, index, total, title, line, keys = [], done = false } = beat;
    if (piece !== 'sandbox') {
      return { kicker: numbered(piece), title, line, dots: null, keys, done };
    }
    return {
      kicker: `Add Sandbox · ${index + 1} of ${total}`,
      title,
      line,
      dots: { at: index, of: total },
      keys,
      done,
    };
  }
  const asked = view.sandbox.piece;
  if (asked === null || asked.status !== 'applying') return null;
  const line = PIECE_LINES[asked.name];
  if (line === undefined) return null;
  const title = pieceName(asked.name, seated(view, config));
  return { kicker: numbered(asked.name), title, line, dots: null, keys: [], done: false };
}
