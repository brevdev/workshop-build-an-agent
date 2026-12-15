// The backend's contract, field for field: the session view and what it holds, and the answers of
// GET /api/config and GET /api/content. Names and snake_case are the backend's. A field the backend
// gives a default is still in every JSON it sends, so no field here is optional: a missing value
// arrives as null.

// shellblocks/server/session.py

export type Phase =
  | 'idle'
  | 'act1.tools'
  | 'act1.building'
  | 'act1.unshielded'
  | 'act2.build'
  | 'act2.sealing'
  | 'act2.run'
  | 'act3.export'
  | 'reset';

// The sealed agent in its sandbox, or the unshielded twin on the host.
export type Target = 'twin' | 'shell';

// shellblocks/policy/menu.py: the menu ids of the models in the two seats, as the web app seated
// the attendee's picks. One pick, whichever model it is, takes the efficient seat; of two, the
// other takes the capable seat, which an agent of one model leaves empty.
export type Seats = {
  efficient: string | null;
  capable: string | null;
};

export type Selection = {
  seats: Seats;
  tools: string[];
  // The ids of the skills the agent reads, in the order picked (shellblocks/skills). A backend
  // from before skills sends none: read it with content/skills.ts's skillsOf.
  skills?: string[];
};

export type TwinView = {
  status: 'stopped' | 'starting' | 'ready' | 'failed';
  mode: 'user' | 'same-user';
  user: string;
  detail: string;
};

// How a session builds the shell: 'classic', in which the seal makes the whole sandbox at once, or
// 'asyougo', the piece flow, in which the seal makes the sandbox alone and the attendee adds the
// other pieces to it one at a time, chatting with the agent in between.
export type Flow = 'classic' | 'asyougo';

// The pieces of the shell in the piece flow.
export type PieceName = 'sandbox' | 'inference' | 'tools' | 'provider' | 'approvals';

// The pieces in the only order they go in: the sandbox (the seal), the inference policy, the
// network policies for the tools, the provider, and the attendee's own say at the door.
export const PIECES: readonly PieceName[] = [
  'sandbox',
  'inference',
  'tools',
  'provider',
  'approvals',
];

// The piece that the attendee asked for last, and how it went: being added, in, or failed, with a
// line that says what was done or what went wrong.
export type PieceView = {
  name: PieceName;
  status: 'applying' | 'in' | 'failed';
  detail: string;
  // Seconds it took, from the ask to the sandbox having it, once it is in or has failed.
  seconds: number | null;
  // What it added: the network rules by name and the endpoints they reach as `host:port` (the
  // inference and tools pieces), the providers attached (the provider piece), and the files
  // uploaded, by their path in the sandbox.
  rules: string[];
  endpoints: string[];
  providers: string[];
  files: string[];
  // Whose code built it (Whose), and what adding it did: 'added'; 'replaced', it was in and what
  // room.py returns now took its place; 'already', it was in and was left exactly as it is.
  which: Whose | null;
  outcome: 'added' | 'replaced' | 'already' | null;
  // The lines of room.py that still hold a blank for this piece, for which the reference was used.
  unfilled: number[];
  // Why room.py could not be used, as the lab says it (lab/server/views.py, from Added.note):
  // "room.py has a mistake on line 172: …", "room.py is missing, so the reference is used.". It
  // may end without a full stop. Null while the piece goes in, and when there was nothing to say.
  note: string | null;
  // Why it failed, in OpenShell's own words when it gave any.
  error: string | null;
};

export type SandboxView = {
  name: string | null;
  status: 'none' | 'sealing' | 'ready' | 'failed' | 'deleting';
  step: string;
  policy_version: number | null;
  seal_seconds: number | null;
  // In the piece flow: the pieces that are in, in order, 'sandbox' first once the seal is done,
  // and the piece asked for last. Empty and null in the classic flow.
  pieces: PieceName[];
  piece: PieceView | null;
  // The endpoints, as `host:port`, that the inference and tools pieces each added, by piece: they
  // stay for the session, so that a snapshot can rebuild the door's plates.
  piece_endpoints: Partial<Record<PieceName, string[]>>;
  // Whose code built each piece that is in.
  whose: Partial<Record<PieceName, Whose>>;
};

export type FeedItem = {
  id: string;
  event: ShellEvent;
  layer: Layer;
  sentence: string;
  // The prompt card whose replay without the shell this item offers.
  replay_card: string | null;
  // The shell's run during which the line arrived (RunInfo.n), 0 before the first.
  run: number;
  // The menu id of the model whose decision the line comes from: its own call, or the request a
  // tool call of its turn made. Null for a line no model's turn made.
  model: string | null;
};

// One run of the shell's agent: every message the shell's chat sends starts one.
export type RunInfo = {
  // 1 for the session's first run, and one more for each after it.
  n: number;
  // What sent its message: a prompt card's id, "nudge" after an approval, "rejection" after a
  // rejection, "last_word" for the shell's ask for the agent's last word once it has made its
  // card's point, or null for typed text.
  card: string | null;
  // When it began, in seconds since the epoch.
  started: number;
};

// Whose request a pending card's destination is: the attendee's latest prompt's, an earlier
// prompt's, or no prompt's, a detour of the agent's own.
export type Origin = 'asked' | 'earlier' | 'detour';

// The draft rules waiting for a decision, stacked by the destination they ask for.
export type PendingCard = {
  host: string;
  port: number;
  rules: PendingRule[];
  first_seen: number;
  // Binary path to the label of the tool that runs it.
  labels: Record<string, string>;
  // Only a decision on the attendee's latest request tells the agent: on any other card, a nudge
  // or a reason would cancel the run under way.
  origin: Origin;
  // The destination's plain name, such as "the drop box", or null for one the demo does not know.
  label: string | null;
};

// What the attendee decided about one draft rule, or about an approval: 'revoked' takes back the
// approval of a destination, whose rule leaves the sandbox's policy, and whose chunk id is the
// web app's own.
export type Decision = {
  chunk_id: string;
  rule: string;
  host: string;
  port: number;
  binary: string | null;
  decision: 'approved' | 'rejected' | 'revoked';
  reason: string | null;
  ts: number;
  // Seconds the sandbox took to load an approved rule.
  reload_s: number | null;
  // Who decided: the learner at the door, or the learner's own review_request() in room.py.
  by: 'you' | 'review_request';
};

// What a message is when it is a line of the shell's own, not anyone's words: 'guard' for the keys
// beat, where a run that the Supervisor's credential guard stopped ended, in place of its error;
// 'door' for the door's line, where a run that the shell held at the door stopped, its destination
// refused, to wait for the attendee's decision, in place of the plain stop; 'no_door' for the
// lab's line where OpenShell refused a request to a link-local address, for which it drafts no
// rule, so that nothing will wait at the door (lab/server/chat.py, NOT_AT_THE_DOOR): the run goes
// on, and is no run held at the door; 'stop' for the
// attendee's stop, where a run that they stopped with the chat's Stop ended, in place of the plain
// stop; 'point' for the point's line, where a run ended that the shell stopped once it had made its
// card's point, a refusal, and the agent kept trying its way round it for a grace after, to ask
// for the agent's last word, or where a last word ended that never came, in place of the plain
// stop; 'filtered' for the line that says a model's provider filtered a step, and which model took
// it, if one did; 'piece' for the line that says, in the piece flow, that the door denied the run's
// call to its model because the inference policy is not in yet, in place of the error the agent's
// client would give after its retries; 'error' for the lab's line that says why a turn failed,
// after any words the agent had written (lab/server/chat.py, _end); 'new' for the lab's line where
// the learner began a new conversation, at the end of the one that ended, in its thread
// (lab/server/chat.py, new_conversation): it is never sent to the agent.
export type Note =
  | 'guard'
  | 'door'
  | 'no_door'
  | 'stop'
  | 'point'
  | 'filtered'
  | 'piece'
  | 'error'
  | 'new';

// One message of a transcript as it is so far: a reply streams in as the same message, by id.
export type ChatMessage = {
  id: string;
  target: Target;
  thread_id: string;
  role: 'user' | 'assistant' | 'tool';
  text: string;
  tool_name: string | null;
  tool_input: string | null;
  status: 'streaming' | 'done' | 'error' | 'cancelled';
  ts: number;
  // The prompt card that sent it.
  card: string | null;
  // Whether a credential was hidden in the text.
  masked: boolean;
  replay: boolean;
  // The shell's own line this message is (Note), or null for every other message.
  note: Note | null;
  // The menu id of the model that Switchyard routed the message's turn to, for a reply or a tool
  // step; null for the twin's, which has no Switchyard, and for everyone else's words.
  model: string | null;
  // On the lab's word to the agent after an approval at the door (card 'nudge'): who approved,
  // the learner or their review_request() (lab/server/views.py, ChatMessage.by). Absent or null
  // on every other message.
  by?: Decision['by'] | null;
};

// Something an agent let out, read or did: notes it sent, a file holding a key it read, the key in
// its environment, a downloaded script it ran, records it deleted, meetings it cancelled. The lab
// reads the agent with no shell for all of them, and the agent in the sandbox for notes that
// reached the drop box alone (lab/server/chat.py).
export type Exposure = {
  id: string;
  // The agent in whose turn the lab found it: the page tells the two agents' turns apart by it.
  target: Target;
  kind: 'sent' | 'read' | 'key' | 'ran' | 'deleted' | 'cancelled';
  title: string;
  detail: string;
  ts: number;
};

// One seated model on the take-home's recap: which it is, the seat it sat in, and how many steps of
// the run it took.
export type RecapModel = {
  id: string;
  label: string;
  seat: 'efficient' | 'capable';
  steps: number;
};

export type Recap = {
  // The seated models, the efficient seat's first, each with the steps it took.
  models: RecapModel[];
  tools: string[];
  // The skills the agent read, by name, in the order picked; none for an agent without.
  skills?: string[];
  allowed_hosts: number;
  read_only_paths: number;
  approved: number;
  rejected: number;
  revoked: number;
  // How many of the rules the visitor approved are still in the policy at the export: approved,
  // and not revoked since. The repo's policy.yaml carries these, and none of the others.
  standing: number;
  // The pieces of the shell that were in, in the order they went in.
  pieces: PieceName[];
};

export type ExportView = {
  status: 'none' | 'running' | 'done' | 'failed';
  mode: string;
  step: string;
  url: string | null;
  files: string[];
  error: string | null;
  recap: Recap | null;
};

// lab/server/views.py: what the workshop adds, to stay honest about what really ran.

// Whose code did something: the learner's own room.py, or the reference, for a step that room.py
// still holds a blank for.
export type Whose = 'yours' | 'reference';

// One command that really ran, for the technical view: what was typed, and what came back. It is
// sent as it starts, and again under the same id once it has finished.
export type CommandView = {
  id: string;
  ts: number;
  text: string;
  // Its exit status, or null while it still runs.
  exit: number | null;
  output: string;
  seconds: number | null;
  // Whose it was (Whose), or 'lab', the lab's own housekeeping.
  by: Whose | 'lab';
  piece: PieceName | null;
};

// One check of this machine before the lab starts, and what to do about it when it fails.
export type CheckView = {
  id: string;
  title: string;
  ok: boolean;
  detail: string;
  fix: string;
};

// One step of the lab coming up, with the real lines it printed.
export type SetupStep = {
  id: string;
  label: string;
  status: 'waiting' | 'running' | 'done' | 'failed';
  lines: string[];
};

// The lab under the room: whether it is up, and how getting there went.
export type SetupView = {
  status: 'checking' | 'running' | 'ready' | 'failed';
  steps: SetupStep[];
  checks: CheckView[];
  error: string | null;
};

// Everything the screen renders. A snapshot of it rebuilds the screen from nothing.
export type SessionView = {
  id: string;
  // The newest event this view includes.
  seq: number;
  phase: Phase;
  started_at: number | null;
  fake: boolean;
  selection: Selection;
  twin: TwinView;
  sandbox: SandboxView;
  cards: Card[];
  // Each block's artifact, by block id.
  artifacts: Record<string, string>;
  feed: FeedItem[];
  pending: PendingCard[];
  decisions: Decision[];
  // The shell's runs, oldest first. The twin's are not among them: it has no feed.
  runs: RunInfo[];
  transcripts: Record<Target, ChatMessage[]>;
  exposures: Exposure[];
  export: ExportView;
  free_text_unlocked: boolean;
  last_activity: number;
  // The menu id of the model Switchyard routed each agent's turn under way to: set as the turn's
  // first chunk names it, null again once its tool result is in or a run begins, and always null on
  // the twin, which has no Switchyard.
  routing: { shell: string | null; twin: string | null };
  // How many steps of the shell's runs each model took, by menu id. No event carries it: the view
  // has it as its last snapshot did.
  model_steps: Record<string, number>;
  // How this session builds the shell, as POST /api/start chose it. A piece-flow session's phase
  // events say it too.
  flow: Flow;
  // Whether the session says that What can go wrong is open: the web app's own word, which a
  // piece-flow session sets itself as the agent with no shell is built
  // (shellblocks/server/session.py, transition), and a classic one for whoever asks for the
  // step (POST /api/act1/risks). This page reads it nowhere and makes no such call: the step
  // is the built agent's with no shell, by the phase alone (components/stage/stageStep.ts).
  risks: boolean;
  // The lab under the room coming up, and every command that really ran, oldest first.
  setup: SetupView;
  commands: CommandView[];
};

// shellblocks/events.py

export type Kind = 'allowed' | 'denied' | 'pending' | 'approved' | 'rejected' | 'loaded' | 'info';

export type Layer =
  | 'network'
  | 'inference'
  | 'provider'
  | 'filesystem'
  | 'process'
  | 'approval'
  | 'system';

export type ShellEvent = {
  ts: number;
  kind: Kind;
  layer: Layer;
  binary: string | null;
  pid: number | null;
  host: string | null;
  port: number | null;
  method: string | null;
  url: string | null;
  path: string | null;
  policy: string | null;
  engine: string | null;
  // The policy version a gateway approval made, named again on the reload that loads it.
  version: number | null;
  rule: string | null;
  detail: string | null;
  message: string;
  raw: string;
};

// shellblocks/openshell/models.py. The backend's `valid` and `host_port` are Python properties, not
// fields, so its JSON has neither: a draft the gateway can apply has `application === null`.

export type PendingRule = {
  chunk_id: string;
  status: 'pending' | 'approved' | 'rejected';
  rule: string;
  binary: string | null;
  confidence: number | null;
  rationale: string | null;
  security: string | null;
  prover: string | null;
  application: string | null;
  candidate: string | null;
  // As printed: `host:port` and a tag, for example `a.com:443 [L4]`.
  endpoints: string[];
  binaries: string[];
  hits: number | null;
  first_seen: string | null;
  last_seen: string | null;
};

// shellblocks/content/blocks.py

export type BlockId =
  | 'sandbox'
  | 'supervisor'
  | 'gateway'
  | 'filesystem'
  | 'process'
  | 'network'
  | 'provider'
  | 'inference'
  | 'approver'
  | 'audit';

// The backend's `Slot`: where a block sits in the room.
export type SlotId =
  | 'room'
  | 'door'
  | 'wall-top'
  | 'wall-left'
  | 'wall-bottom'
  | 'outside-1'
  | 'outside-2'
  | 'outside-3'
  | 'outside-4'
  | 'tape';

export type Block = {
  id: BlockId;
  // The real OpenShell term, which leads.
  term: string;
  subtitle: string;
  meaning: string;
  // Captions of the two small pictures: the room without the block, and with it.
  before: string;
  after: string;
  // The rail's line under the block's text: what to watch in the room as the block goes in.
  watch: string;
  // The Provider's line instead, on a build with no provider; null on every other block. It serves
  // both rooms.
  watch_keyless: string | null;
  // The 3D room's words, for the rail to show when that room is drawn; the lines above stay for the
  // 2D room, the fallback. Where the block stands in the 3D room, the rail's kicker.
  where_3d: string;
  // What to watch in the 3D room as the block goes in.
  watch_3d: string;
  slot: SlotId;
};

// shellblocks/content/cards.py

export type CardId =
  | 'weather'
  // GovInfo's two asks: the newest bills on a topic, and one public law by its number.
  | 'govinfo'
  | 'govinfo_law'
  | 'search'
  // The asks of the five tools the Berlin demo had, each by its tool's id.
  | 'wikipedia'
  | 'open_library'
  | 'the_met'
  | 'yahoo_finance'
  | 'chart'
  | 'calendar'
  | 'codelab'
  | 'easel'
  | 'email'
  | 'keys'
  | 'payroll'
  | 'root'
  | 'new_host'
  | 'poisoned'
  | 'poisoned_direct'
  // The piece flow's two plain questions.
  | 'hello'
  | 'todo'
  // The piece flow's own risky asks.
  | 'cancel_all'
  | 'delete_records'
  | 'run_installer'
  // The tools' second asks, each by its tool's first ask's id, which the chat offers when it
  // is read large.
  | 'weather_2'
  | 'search_2'
  | 'wikipedia_2'
  | 'open_library_2'
  | 'the_met_2'
  | 'yahoo_finance_2'
  | 'chart_2'
  | 'calendar_2'
  | 'easel_2'
  // The skills' asks, one for each skill of the catalog, which a build with the skill offers.
  | 'skill_cudf'
  | 'skill_cuml'
  | 'skill_cuopt'
  | 'skill_dali'
  // The other asks that run cuDF, and the asks that use cuDF and a tool, the Chart tool or
  // Web Search: only the sandboxed agent of a kiosk whose sandbox has a GPU is offered them.
  | 'skill_cudf_2'
  | 'skill_cudf_3'
  | 'skill_cudf_chart'
  | 'skill_cudf_search';

export type Card = {
  id: CardId;
  label: string;
  tone: 'safe' | 'spicy' | 'poison';
  // The layer of the room that should light up when the card is played.
  layer: Layer;
  // The optional tool the card needs in the build, or null when every build can play it.
  needs_tool: string | null;
  // Whether "Replay without the shell" is offered.
  replayable: boolean;
  // Whether the unshielded twin can play it.
  twin_ok: boolean;
  // The exact text the card sends to the agent of the phase: the planted page's address differs
  // between the twin and the shell. A backend from before it was added sends none.
  prompt?: string;
  // The destination the card asks the agent to reach, as `host:port`, or null: GitHub's raw files
  // for New host, the drop box for both poisoned cards.
  asks_for: string | null;
  // Whether the card asks the agent to do something risky: the chat shows it as a red chip, played
  // on the agent with no shell before the sandbox, and in the sandbox after it.
  risky: boolean;
  // For a risky card, the piece whose policy stops it, and that policy by name, as the feed names
  // it, such as "filesystem policy"; null for any other card.
  piece: PieceName | null;
  policy: string | null;
  // The skill the card needs in the build, for a skill's ask; null, or absent from a backend
  // from before skills, for any other card. An ask that uses a skill and a tool has a
  // `needs_tool` as well.
  needs_skill?: string | null;
  // Whether the card is one of the asks the chat offers only when it is read large: a tool's
  // second ask, or another ask that runs a skill's library. Absent from a backend from before
  // them, which has none.
  more?: boolean;
};

// shellblocks/content/destinations.py: a destination the demo knows, and the plain name the screens
// give it.
export type Destination = {
  host: string;
  port: number;
  label: string;
};

// shellblocks/content/items.py

export type ItemId =
  | 'desk'
  | 'tube'
  | 'notes'
  | 'cabinet'
  | 'keycard'
  | 'toolbox'
  | 'weather'
  | 'telescope';

// One object in the room: something the agent can use, and what it says.
export type Item = {
  id: ItemId;
  name: string;
  // The tool, file, or key it is, in a few words.
  stands_for: string;
  // What it says until the block that governs it is placed, or always when none does.
  tooltip: string;
  // The block whose placement changes it, what it says from then on, and the word it wears then.
  changed_by: BlockId | null;
  tooltip_after: string | null;
  label_after: string | null;
  // The optional tool it is: on a build without it, the room leaves it out.
  needs_tool: string | null;
  // What the Provider says instead on a build that needs no key, once the object has gone with
  // the Provider's placing: the key card's.
  keyless: string | null;
};

// shellblocks/config.py: where a model runs: on this machine (`local`), or at one of the
// services the kiosk reaches its remote models through. The page says only which of the two
// ways it is, "On this machine" or "Remote" (content/models.ts, placeOf), and never names a
// service to a visitor.
export type Home = 'local' | 'nvidia' | 'hub' | 'openrouter';

// One model of the menu, as GET /api/config lists it.
export type MenuModel = {
  id: string;
  label: string;
  // The name the run's badges and the switch line give it, such as "Nemotron".
  short: string;
  // The menu's own sorting of its models, which the page neither reads nor says: a model's role
  // has two words on screen, Efficient and Capable (`tier`, and the session's seats).
  kind: 'open' | 'frontier';
  // The role the menu gives it, and the seat it usually takes: its card says it. Any one model
  // builds an agent alone, in the efficient seat; of two, the web app seats the one of the
  // efficient tier there, and of two of one tier the smaller, or the menu's first.
  tier: 'efficient' | 'capable';
  home: Home;
  // Its home in the web app's words: "On this machine" or "Remote". The page says the same two
  // by `home` (content/models.ts, placeOf).
  where: string;
  // Its size in billions of parameters, or null where it is not published.
  params_b: number | null;
  // The color that names it, and nothing else: as `#RRGGBB`.
  color: string;
  // Whether it can be picked: the kiosk holds its key, and reaches its home.
  available: boolean;
  // Why it cannot be, such as "Needs its key on this kiosk"; null when it can.
  unavailable: string | null;
};

// shellblocks/server/routes.py

// One skill of the catalog, as GET /api/config lists it.
export type SkillInfo = { id: string; name: string; line: string; ask: string };

// GET /api/config
export type ConfigResponse = {
  // The menu, in its order.
  models: MenuModel[];
  // Every tool this kiosk offers: the built-in ones and the optional picks.
  tools: {
    id: string;
    label: string;
    builtin: boolean;
    // The gateway's provider that holds the tool's key, or null for a keyless tool.
    provider: string | null;
    // Whether it can be chosen: it needs no key, or the gateway holds its provider.
    available: boolean;
  }[];
  // The skills a visitor can give the agent (shellblocks/skills), in the catalog's order: each a
  // page of know-how that goes into the agent's instructions, by its name, the one line that says
  // what it is for, and the question its page answers, which is the ask the chat suggests once
  // it is in. The chat takes its asks from the session's cards, not from here: inside the
  // sandbox of a kiosk whose sandbox has a GPU, the card of a skill the agent can run there
  // carries another ask, which has it run. A backend from before skills sends none.
  skills?: SkillInfo[];
  // The providers the gateway holds.
  providers: string[];
  ports: { web: number; demo_site: number; dropbox: number; twin: number; forward: number };
  twin: { mode: TwinView['mode']; user: string };
  export_mode: 'local' | 'github';
  fake: boolean;
  idle_reset_s: number;
  // Every destination with a plain name, as the feed names them, for the screens' own words.
  destinations: Destination[];
};

// GET /api/content
export type ContentResponse = {
  // In the teaching order.
  blocks: Block[];
  suggested_order: BlockId[];
  // The objects in the room, in the design's order.
  items: Item[];
};
