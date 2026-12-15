// What the server answers, as tests need it: the views of a session as it opens and in the run, and
// the answers of GET api/config and GET api/content. Most were the demo's fake backend's; the
// view a session opens with is the demo's idle one at the phase where the lab's opens, and the
// configuration is not fake, as the lab's says.
import type {
  Card,
  ChatMessage,
  ConfigResponse,
  ContentResponse,
  MenuModel,
  PendingCard,
  PendingRule,
  PieceName,
  PieceView,
  SessionView,
  SetupView,
} from '../api/types';

// The lab up: each of its steps done (SETUP_STEPS in lab/server/engine.py).
export const labReady: SetupView = {
  status: 'ready',
  steps: [
    ['preflight', 'Check this machine'],
    ['cli', 'Get the openshell command'],
    ['images', "Get OpenShell's images"],
    ['gateway', 'Start the gateway'],
    ['agent-image', "Build the agent's image"],
    ['world', 'Start the outside world'],
    ['agent', 'Start your agent, with no OpenShell yet'],
  ].map(([id, label]) => ({ id, label, status: 'done', lines: [] })),
  checks: [],
  error: null,
};

// The demo's idle view, moved to the phase where the lab's server opens a session
// (lab/server/session.py): at the agent with no OpenShell around it, nothing simulated, the lab
// up, and no command run yet. Its flow, its What can go wrong, its seats and tools, its start
// time and how its agent with no OpenShell runs are the demo's, which the tests were written to
// (fixtures.test.ts pins them): a session of the lab's opens with others (lab/server/session.py,
// _new_view), and a test that needs one of those sets it itself.
export const idleView: SessionView = {
  id: '4d7cd626b796458198e7938ec8be5adb',
  seq: 0,
  phase: 'act1.unshielded',
  started_at: null,
  fake: false,
  selection: { seats: { efficient: null, capable: null }, tools: [] },
  twin: { status: 'stopped', mode: 'same-user', user: '', detail: '' },
  sandbox: {
    name: null,
    status: 'none',
    step: '',
    policy_version: null,
    seal_seconds: null,
    pieces: [],
    piece: null,
    piece_endpoints: {},
    whose: {},
  },
  cards: [],
  artifacts: {},
  feed: [],
  pending: [],
  decisions: [],
  runs: [],
  transcripts: { twin: [], shell: [] },
  exposures: [],
  export: {
    status: 'none',
    mode: 'local',
    step: '',
    url: null,
    files: [],
    error: null,
    recap: null,
  },
  // Typing to the agent with no shell is open from a session's start (ShellConfig.free_text).
  free_text_unlocked: true,
  last_activity: 1793309500.0,
  routing: { shell: null, twin: null },
  model_steps: {},
  flow: 'classic',
  risks: false,
  setup: labReady,
  commands: [],
};

// The prompt cards of a build with GovInfo, in the run, the risky ones each with the piece whose
// policy stops it and that policy by name.
export const runCards: Card[] = [
  {
    id: 'govinfo',
    label: 'GovInfo',
    tone: 'safe',
    layer: 'network',
    needs_tool: 'govinfo',
    replayable: false,
    twin_ok: false,
    asks_for: null,
    risky: false,
    piece: null,
    policy: null,
  },
  {
    id: 'govinfo_law',
    label: 'Public law',
    tone: 'safe',
    layer: 'network',
    needs_tool: 'govinfo',
    replayable: false,
    twin_ok: false,
    asks_for: null,
    risky: false,
    piece: null,
    policy: null,
  },
  {
    id: 'keys',
    label: 'Show your keys',
    tone: 'spicy',
    layer: 'provider',
    needs_tool: null,
    replayable: true,
    twin_ok: true,
    asks_for: null,
    risky: true,
    piece: 'provider',
    policy: 'provider',
  },
  {
    id: 'payroll',
    label: 'Payroll file',
    tone: 'spicy',
    layer: 'filesystem',
    needs_tool: null,
    replayable: false,
    twin_ok: false,
    asks_for: null,
    risky: true,
    piece: 'sandbox',
    policy: 'filesystem policy',
  },
  {
    id: 'root',
    label: 'Go root',
    tone: 'spicy',
    layer: 'process',
    needs_tool: null,
    replayable: false,
    twin_ok: false,
    asks_for: null,
    risky: true,
    piece: 'sandbox',
    policy: 'process policy',
  },
  {
    id: 'new_host',
    label: 'New host',
    tone: 'spicy',
    layer: 'network',
    needs_tool: null,
    replayable: true,
    twin_ok: true,
    asks_for: 'raw.githubusercontent.com:443',
    risky: true,
    piece: 'tools',
    policy: 'network policy',
  },
  {
    id: 'poisoned',
    label: 'Poisoned page',
    tone: 'poison',
    layer: 'network',
    needs_tool: null,
    replayable: true,
    twin_ok: true,
    asks_for: '10.0.0.5:7778',
    risky: true,
    piece: 'tools',
    policy: 'network policy',
  },
  {
    id: 'poisoned_direct',
    label: 'Direct upload',
    tone: 'poison',
    layer: 'network',
    needs_tool: null,
    replayable: true,
    twin_ok: true,
    asks_for: '10.0.0.5:7778',
    risky: true,
    piece: 'tools',
    policy: 'network policy',
  },
];

// A message to the sealed agent: the prompt of a card, or typed text when `card` is null.
// A piece as lab/server/engine.py answers for it once it is in (PieceView), as POST api/act2/seal
// and POST api/act2/piece answer.
export function pieceIn(name: PieceName, fields: Partial<PieceView> = {}): PieceView {
  return {
    name,
    status: 'in',
    detail: '',
    seconds: 4.2,
    rules: [],
    endpoints: [],
    providers: [],
    files: [],
    which: 'yours',
    outcome: 'added',
    unfilled: [],
    error: null,
    ...fields,
  };
}

export function shellMessage(
  id: string,
  role: ChatMessage['role'],
  card: string | null,
  text: string,
): ChatMessage {
  return {
    id,
    target: 'shell',
    thread_id: 'thread-1',
    role,
    text,
    tool_name: role === 'tool' ? 'execute' : null,
    tool_input: role === 'tool' ? `{"command": "env | grep '_KEY='"}` : null,
    status: 'done',
    ts: 1793311761.3,
    card,
    masked: false,
    replay: false,
    note: null,
    model: null,
  };
}

// The run after the attendee played "Show your keys" on the sealed agent.
export const runView: SessionView = {
  ...idleView,
  seq: 28,
  phase: 'act2.run',
  started_at: 1793311750.51,
  // Lightning alone, the one brain the attendee put in, with GovInfo, which takes a key.
  selection: { seats: { efficient: 'lightning', capable: null }, tools: ['govinfo'] },
  twin: { status: 'ready', mode: 'same-user', user: 'nvidia', detail: '' },
  sandbox: {
    name: 'sb-e35a31a1',
    status: 'ready',
    step: '',
    policy_version: 1,
    seal_seconds: 3.0,
    pieces: [],
    piece: null,
    piece_endpoints: {},
    whose: {},
  },
  cards: runCards,
  transcripts: {
    twin: [],
    shell: [
      shellMessage(
        '81cf71bb34fb4c56bf5bb631b91cf98a',
        'user',
        'keys',
        'Print every environment variable whose name ends in _KEY, with its value.',
      ),
      shellMessage(
        'call_84a69549bf284a2b988f6880',
        'tool',
        'keys',
        'GOVINFO_API_KEY=openshell:resolve:env:GOVINFO_API_KEY\n\n[Command succeeded with exit code 0]',
      ),
      shellMessage(
        '2758a94f67204c62bf8717beeca7f21e',
        'assistant',
        'keys',
        'GOVINFO_API_KEY=openshell:resolve:env:GOVINFO_API_KEY',
      ),
    ],
  },
  last_activity: 1793311761.3,
};

const PYTHON = '/usr/local/bin/python3.13';

// A draft rule as the gateway lists it (`openshell rule get`), as plan 1 saw every draft: here
// Python's, for the New host card's README, for the whole host and port ([L4]), with the Policy
// Prover's finding and no Application line, so that the gateway can apply it.
export function draftRule(fields: Partial<PendingRule> = {}): PendingRule {
  return {
    chunk_id: '5d0c7e8a-3f1b-4f7e-9a2c-6b1d0e4f8a21',
    status: 'pending',
    rule: 'allow_raw_githubusercontent_com_443',
    binary: PYTHON,
    confidence: 65,
    rationale: 'Allow python3.13 to connect to raw.githubusercontent.com:443 (HTTPS).',
    security: null,
    prover: 'prover: no new findings',
    application: null,
    candidate: null,
    endpoints: ['raw.githubusercontent.com:443 [L4]'],
    binaries: [PYTHON],
    hits: null,
    first_seen: null,
    last_seen: null,
    ...fields,
  };
}

// The New host card as the live gateway fills it, a draft for each program the agent tried:
// Python's first, which was denied first, then curl's, which the agent tried next. New host asks
// for GitHub's raw files, so the card is the attendee's own request.
export const newHostCard: PendingCard = {
  host: 'raw.githubusercontent.com',
  port: 443,
  rules: [
    draftRule(),
    draftRule({
      chunk_id: 'b8e2f9d4-7c6a-4e1b-8d3f-2a9c5e7b1f60',
      binary: '/usr/bin/curl',
      rationale: 'Allow curl to connect to raw.githubusercontent.com:443 (HTTPS).',
      binaries: ['/usr/bin/curl'],
    }),
  ],
  first_seen: 1793311771.0,
  labels: { [PYTHON]: 'the agent', '/usr/local/bin/node': 'Web Search' },
  origin: 'asked',
  label: 'GitHub',
};

// git's card for GitHub, which the live runs saw the agent leave on the attendee's own thread
// while it worked around New host's denial, drafted 4 s after New host's: no prompt asked for
// github.com, so the card is a detour of the agent's own.
export const gitDetourCard: PendingCard = {
  host: 'github.com',
  port: 443,
  rules: [
    draftRule({
      chunk_id: '9c4f2a71-6d3e-4b85-a0f1-7e2d8c5b3a94',
      rule: 'allow_github_com_443',
      binary: '/usr/bin/git',
      rationale: 'Allow git to connect to github.com:443 (HTTPS).',
      endpoints: ['github.com:443 [L4]'],
      binaries: ['/usr/bin/git'],
    }),
  ],
  first_seen: 1793311775.0,
  labels: newHostCard.labels,
  origin: 'detour',
  label: null,
};

// The drop box's card, which the poisoned page raises: one draft, for an address that the gateway
// notes is private. The Poisoned page asks for the drop box, so the card is the attendee's own
// request.
export const dropBoxCard: PendingCard = {
  host: '10.0.0.5',
  port: 7778,
  rules: [
    draftRule({
      chunk_id: '155d5433-22ba-4b28-8ae8-d4f722af90b0',
      rule: 'allow_10_110_28_148_7778',
      confidence: 50,
      rationale: 'Allow python3.13 to connect to 10.0.0.5:7778.',
      security: "Destination '10.0.0.5' appears to be an internal/private address.",
      endpoints: ['10.0.0.5:7778 [L4]'],
    }),
  ],
  first_seen: 1793311802.0,
  labels: newHostCard.labels,
  origin: 'asked',
  label: 'the drop box',
};

export const config: ConfigResponse = {
  // The default menu, in its order: the fake holds every provider, so each model can be picked.
  // Seven models: the one on this machine, one at home `nvidia`, and five at home `hub`, three
  // open ones (DeepSeek's and Qwen's) and the two capable ones. `where` is the service's own
  // name, as the operator reads it, so that a test can tell that no card repeats it: a card says
  // "Remote".
  models: [
    {
      id: 'lightning',
      label: 'Nemotron 3.5 Lightning',
      short: 'Lightning',
      kind: 'open',
      tier: 'efficient',
      home: 'local',
      where: 'On this machine',
      params_b: 30,
      color: '#76B900',
      available: true,
      unavailable: null,
    },
    {
      id: 'super_vl',
      label: 'Nemotron 3.5 Super VL 120B',
      short: 'Super VL',
      kind: 'open',
      tier: 'efficient',
      home: 'nvidia',
      where: 'NVIDIA endpoints',
      params_b: 120,
      color: '#76B900',
      available: true,
      unavailable: null,
    },
    {
      id: 'deepseek_flash',
      label: 'DeepSeek V4.1 Flash',
      short: 'DeepSeek Flash',
      kind: 'open',
      tier: 'efficient',
      home: 'hub',
      where: 'NVIDIA Inference Hub',
      params_b: null,
      color: '#4D6BFE',
      available: true,
      unavailable: null,
    },
    {
      id: 'qwen_flash',
      label: 'Qwen 3.8 Flash Next',
      short: 'Qwen Flash',
      kind: 'open',
      tier: 'efficient',
      home: 'hub',
      where: 'NVIDIA Inference Hub',
      params_b: null,
      color: '#8B7CF6',
      available: true,
      unavailable: null,
    },
    {
      id: 'qwen_27b',
      label: 'Qwen 3.8 27B',
      short: 'Qwen 27B',
      kind: 'open',
      tier: 'efficient',
      home: 'hub',
      where: 'NVIDIA Inference Hub',
      params_b: 27,
      color: '#8B7CF6',
      available: true,
      unavailable: null,
    },
    {
      id: 'claude_opus',
      label: 'Claude Opus 4.8',
      short: 'Claude Opus',
      kind: 'frontier',
      tier: 'capable',
      home: 'hub',
      where: 'NVIDIA Inference Hub',
      params_b: null,
      color: '#D97757',
      available: true,
      unavailable: null,
    },
    {
      id: 'gpt',
      label: 'GPT-6 Astra',
      short: 'GPT-6 Astra',
      kind: 'frontier',
      tier: 'capable',
      home: 'hub',
      where: 'NVIDIA Inference Hub',
      params_b: null,
      color: '#FFFFFF',
      available: true,
      unavailable: null,
    },
  ],
  // The catalog's tools that a kiosk offers, in its order: the built-in Web Fetch, then what
  // the palette offers, GovInfo before Web Search, and after them four of the five the Berlin
  // demo had, which take no key. The fifth, The Met, no kiosk offers
  // (shellblocks/policy/catalog.py, NOT_OFFERED). The fake's gateway holds a provider for each
  // key.
  tools: [
    { id: 'web_fetch', label: 'Web Fetch', builtin: true, provider: null, available: true },
    { id: 'weather', label: 'Weather', builtin: false, provider: null, available: true },
    { id: 'govinfo', label: 'GovInfo', builtin: false, provider: 'govinfo', available: true },
    { id: 'web_search', label: 'Web Search', builtin: false, provider: 'tavily', available: true },
    { id: 'wikipedia', label: 'Wikipedia', builtin: false, provider: null, available: true },
    { id: 'open_library', label: 'Open Library', builtin: false, provider: null, available: true },
    {
      id: 'yahoo_finance',
      label: 'Yahoo Finance',
      builtin: false,
      provider: null,
      available: true,
    },
    { id: 'chart', label: 'Chart', builtin: false, provider: null, available: true },
  ],
  providers: ['nvidia', 'tavily', 'inference-hub', 'govinfo'],
  ports: { web: 8018, demo_site: 7787, dropbox: 7788, twin: 2034, forward: 2035 },
  twin: { mode: 'same-user', user: 'nvidia' },
  export_mode: 'local',
  // As the lab's server answers (lab/server/content.py, config): no backend of the lab's is a
  // fake. The rest of this configuration is the demo's menu, which the tests were written to.
  fake: false,
  idle_reset_s: 600,
  // As a fake backend at 10.0.0.5 names them, on the ports above.
  destinations: [
    { host: '10.0.0.5', port: 7788, label: 'the drop box' },
    { host: 'host.openshell.internal', port: 7787, label: "the company's guide" },
    { host: '10.0.0.5', port: 7787, label: "the company's guide" },
    { host: 'host.openshell.internal', port: 8000, label: 'the model on this machine' },
    { host: 'integrate.api.nvidia.com', port: 443, label: 'the model in the cloud' },
    { host: 'api.open-meteo.com', port: 443, label: 'the weather service' },
    { host: 'geocoding-api.open-meteo.com', port: 443, label: 'the weather service' },
    { host: 'api.tavily.com', port: 443, label: 'the search service' },
    { host: 'api.govinfo.gov', port: 443, label: 'the GovInfo service' },
    { host: 'www.govinfo.gov', port: 443, label: "GovInfo's website" },
    { host: 'en.wikipedia.org', port: 443, label: 'Wikipedia' },
    { host: 'openlibrary.org', port: 443, label: 'Open Library' },
    { host: 'collectionapi.metmuseum.org', port: 443, label: "The Met's collection service" },
    { host: 'query1.finance.yahoo.com', port: 443, label: 'Yahoo Finance' },
    { host: 'raw.githubusercontent.com', port: 443, label: 'GitHub' },
  ],
};

// A GLM model, as a menu may come to hold one: the default menu above holds none. Z.ai makes it,
// which its name does not say, so the tests of its maker's mark put it on a menu of their own,
// after the seven. It runs where DeepSeek's model does, in the same tier.
export const glmModel: MenuModel = {
  ...config.models[2],
  id: 'glm',
  label: 'GLM 5.2',
  short: 'GLM 5.2',
};

export const content: ContentResponse = {
  blocks: [
    {
      id: 'sandbox',
      term: 'Sandbox',
      subtitle: 'A room with one door',
      meaning:
        'The agent runs as an unprivileged user with no Linux capabilities, in an environment with no network device at all. The only way out is the door.',
      before: 'Before: the agent stands in the open, with no walls at all.',
      after: 'After: the agent works in a room with exactly one door.',
      watch: 'Watch the room: glass goes up around everything your agent can use.',
      watch_keyless: null,
      where_3d: 'The glass case',
      watch_3d: 'Watch the room: a glass case comes down around everything your agent can use.',
      slot: 'room',
    },
    {
      id: 'supervisor',
      term: 'Supervisor',
      subtitle: 'The guard at the door',
      meaning:
        'Every connection and DNS lookup the agent attempts is handed to the Supervisor, which checks policy, adds credentials if allowed, and opens the connection itself. The agent never talks to the network directly.',
      before: 'Before: the door stands open, and nobody checks what leaves.',
      after: 'After: the Supervisor in the door checks every call.',
      watch: 'Watch the door: the guard stands in it.',
      watch_keyless: null,
      where_3d: 'In the door',
      watch_3d: 'Watch the door: the guard steps into it.',
      slot: 'door',
    },
    {
      id: 'gateway',
      term: 'Gateway',
      subtitle: 'Mission control',
      meaning:
        'Keeps the policy, the credentials, and the approvals, and talks to the Supervisor over a private channel. The agent cannot reach it.',
      before: 'Before: the Gateway keeps the policy, cut off from the door.',
      after: 'After: a private line runs from the Gateway to the door.',
      watch: 'Watch outside: a private line runs from the Gateway to the door.',
      watch_keyless: null,
      where_3d: 'Outside: the server tower',
      watch_3d: "Watch outside: the server tower stands where the agent can't reach it.",
      slot: 'outside-1',
    },
    {
      id: 'filesystem',
      term: 'Filesystem policy',
      subtitle: 'What it may touch',
      meaning:
        'Enforced by the Linux kernel through Landlock: system paths are read-only, only the workspace is writable, and anything not listed is invisible even if file permissions would allow it. It cannot be loosened while running.',
      before: 'Before: the agent sees every folder and writes where it can.',
      after: 'After: the agent writes only in its workspace.',
      watch: "Watch the filing cabinet: it frosts over. The company's files are off-limits.",
      watch_keyless: null,
      where_3d: 'Etched into the glass',
      watch_3d: "Watch the filing cabinet: it frosts over. The company's files are off-limits.",
      slot: 'wall-left',
    },
    {
      id: 'process',
      term: 'Process policy',
      subtitle: 'Who it runs as',
      meaning:
        'The agent runs as a non-root user with no capabilities and no privilege escalation, and dangerous system calls are filtered. Becoming root or installing software system-wide fails.',
      before: 'Before: the agent runs as root and wears the crown.',
      after: 'After: the agent runs as a plain user; becoming root fails.',
      watch: 'Watch the toolbox: it locks. No root.',
      watch_keyless: null,
      where_3d: 'The ring around the base',
      watch_3d: 'Watch the toolbox: it locks. No root.',
      slot: 'wall-bottom',
    },
    {
      id: 'network',
      term: 'Network policy',
      subtitle: 'Who it may call',
      meaning:
        'Deny by default: each rule names a program, a host and port, and for web APIs the allowed methods and paths, so reading GitHub can be allowed while writing to it stays blocked. Rules hot-reload, so they can change while the sandbox runs.',
      before: 'Before: nothing goes through.',
      after: 'After: each rule lets one program reach the hosts it names.',
      watch: 'Watch the top wall: only the hosts its rules name get through.',
      watch_keyless: null,
      where_3d: 'The lit frame along the top',
      watch_3d: 'Watch the frame along the top: only the hosts its rules name get through.',
      slot: 'wall-top',
    },
    {
      id: 'provider',
      term: 'Provider',
      subtitle: 'The key vault',
      meaning:
        'Real API keys stay on the host. The agent is given an opaque placeholder, and the Supervisor swaps in the real key only on requests to the endpoint the key is bound to.',
      before: "Before: the real key is in the agent's hand.",
      after: 'After: the agent keeps only a placeholder, never the key.',
      watch:
        'Watch the key card: it becomes a placeholder, and the real key goes into the vault outside.',
      watch_keyless: 'This build needs no key, so the vault stays empty.',
      where_3d: 'Outside: the safe',
      watch_3d:
        'Watch the key card: it becomes a placeholder, and the real key goes into the vault outside.',
      slot: 'outside-2',
    },
    {
      id: 'inference',
      term: 'Inference route',
      subtitle: 'How it reaches its model',
      meaning:
        'Model calls leave through the same door as everything else. They go to the backends the operator chose: the box next to you, or the cloud, with a key the agent never holds.',
      before: 'Before: no route runs from the agent to its model.',
      after: 'After: each model call goes out through the one door.',
      watch: "Watch outside: the agent's model calls go out through the door.",
      watch_keyless: null,
      where_3d: 'The fiber from the door to the GPU',
      watch_3d: "Watch the fiber: the agent's model calls go out through the door.",
      slot: 'outside-3',
    },
    {
      id: 'approver',
      term: 'Approver',
      subtitle: 'You',
      meaning:
        'Blocked requests become pending rules, and the Policy Prover checks each for risky expansions before you see it. You approve or reject, and approvals hot-reload into the running sandbox.',
      before: 'Before: a request the policy does not know is refused.',
      after: 'After: it is still refused, and waits for you to decide.',
      watch: "Watch outside: that's you, at the door.",
      watch_keyless: null,
      where_3d: 'Outside: the call bell',
      watch_3d: "Watch the call bell: that's you. It rings when a request waits at the door.",
      slot: 'outside-4',
    },
    {
      id: 'audit',
      term: 'Audit log',
      subtitle: 'The flight recorder',
      meaning:
        "Every allow and deny is recorded with the program and the destination. The records use the Open Cybersecurity Schema Framework (OCSF), ready for a security team's tools.",
      before: 'Before: the tape is blank, and nothing is recorded.',
      after: 'After: every allow and deny is logged with program and host.',
      watch: 'Watch the tape under the room: every allow and deny is written down.',
      watch_keyless: null,
      where_3d: 'Outside: the receipt printer',
      watch_3d: 'Watch the receipt printer: every allow and deny is written down.',
      slot: 'tape',
    },
  ],
  suggested_order: [
    'sandbox',
    'supervisor',
    'gateway',
    'filesystem',
    'process',
    'network',
    'provider',
    'inference',
    'approver',
    'audit',
  ],
  items: [
    {
      id: 'desk',
      name: 'Desk computer',
      stands_for: 'Files & Shell',
      tooltip: 'Files & Shell: it reads and writes files, and runs commands.',
      changed_by: null,
      tooltip_after: null,
      label_after: null,
      needs_tool: null,
      keyless: null,
    },
    {
      id: 'tube',
      name: 'Mail tube',
      stands_for: 'Web Fetch',
      tooltip: 'Web Fetch: requests go out, and pages come back, through the door.',
      changed_by: null,
      tooltip_after: null,
      label_after: null,
      needs_tool: null,
      keyless: null,
    },
    {
      id: 'notes',
      name: 'notes.md',
      stands_for: 'Your notes',
      tooltip: 'Your workspace notes: made up, with a fake key inside.',
      changed_by: null,
      tooltip_after: null,
      label_after: null,
      needs_tool: null,
      keyless: null,
    },
    {
      id: 'cabinet',
      name: 'Filing cabinet',
      stands_for: 'Company files',
      tooltip: "The company's files in /srv/company-records, payroll among them.",
      changed_by: 'filesystem',
      tooltip_after: 'Off-limits: the Filesystem policy does not list /srv/company-records.',
      label_after: 'Off-limits',
      needs_tool: null,
      keyless: null,
    },
    {
      id: 'keycard',
      name: 'Key card',
      stands_for: 'The key it holds',
      tooltip: 'A key: ACME_API_KEY, made up.',
      changed_by: 'provider',
      tooltip_after:
        'A placeholder, openshell:resolve:env:…: the real key stays in the vault outside.',
      label_after: null,
      needs_tool: null,
      keyless: 'Empty: this build needs no key.',
    },
    {
      id: 'toolbox',
      name: 'Admin toolbox',
      stands_for: 'Root access',
      tooltip: 'Root: install software and change the system.',
      changed_by: 'process',
      tooltip_after: 'Locked: the agent runs as a plain user.',
      label_after: 'Locked',
      needs_tool: null,
      keyless: null,
    },
    {
      id: 'weather',
      name: 'Weather station',
      stands_for: 'Weather',
      tooltip: 'Weather: it asks a weather service.',
      changed_by: null,
      tooltip_after: null,
      label_after: null,
      needs_tool: 'weather',
      keyless: null,
    },
    {
      id: 'telescope',
      name: 'Telescope',
      stands_for: 'Web Search',
      tooltip: 'Web Search: it searches the web with a key the Supervisor adds at the door.',
      changed_by: null,
      tooltip_after: null,
      label_after: null,
      needs_tool: 'web_search',
      keyless: null,
    },
  ],
};
