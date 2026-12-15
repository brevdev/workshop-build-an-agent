import { describe, expect, test, vi } from 'vitest';
import type {
  ChatMessage,
  ConfigResponse,
  Decision,
  FeedItem,
  PieceName,
  PieceView,
  SessionView,
  ShellEvent,
} from '../api/types';
import type { Beat, RoomObjectId } from '../scene/commands';
import { config, glmModel, idleView, newHostCard, shellMessage } from '../test/fixtures';
import { chainTo, reachedFrom } from '../test/importGraph';
import { KEY_ADDED } from './feedWords';
import { CREDENTIAL_STOP, READ_ONLY_RULES } from './room';
import * as labels from './roomLabels';
import {
  atTheDoor,
  badgeLine,
  captionOf,
  DOOR_NAME,
  makerOf,
  pieceOf,
  pieceOfThing,
  refusalAt,
  plateWords,
  requestWords,
  ROOM_NAMES,
  roomLabel,
  selectFromPick,
  sentWords,
  SERVICES,
  WAITING_AT_THE_DOOR,
  wearsATag,
} from './roomLabels';

const MODELS = config.models;

// The piece flow's session with `pieces` in, Lightning in the efficient seat and Claude Opus in
// the capable one.
function staged(pieces: PieceName[], change: Partial<SessionView['sandbox']> = {}): SessionView {
  const sealed = pieces.includes('sandbox');
  return {
    ...idleView,
    flow: 'asyougo',
    phase: sealed ? 'act2.run' : 'act1.unshielded',
    selection: {
      seats: { efficient: 'lightning', capable: 'claude_opus' },
      tools: ['weather', 'web_search'],
    },
    sandbox: {
      ...idleView.sandbox,
      name: sealed ? 'booth-7f3a' : null,
      status: sealed ? 'ready' : 'none',
      pieces,
      ...change,
    },
  };
}

const NO_SHELL = staged([]);
const SANDBOX = staged(['sandbox']);
const INFERENCE = staged(['sandbox', 'inference'], {
  piece_endpoints: { inference: ['inference.example.com:443'] },
});
const TOOLS = staged(['sandbox', 'inference', 'tools'], {
  piece_endpoints: {
    inference: ['inference.example.com:443'],
    tools: ['api.open-meteo.com:443', 'geocoding-api.open-meteo.com:443', 'api.tavily.com:443'],
  },
});
const PROVIDER = staged(['sandbox', 'inference', 'tools', 'provider'], {
  piece_endpoints: TOOLS.sandbox.piece_endpoints,
});
const EVERY: SessionView = {
  ...PROVIDER,
  sandbox: { ...PROVIDER.sandbox, pieces: [...PROVIDER.sandbox.pieces, 'approvals'] },
};

function decision(decided: Decision['decision'], host = 'raw.githubusercontent.com'): Decision {
  return {
    chunk_id: `${decided}-${host}`,
    rule: 'allow_raw',
    host,
    port: 443,
    binary: '/usr/bin/python3.13',
    decision: decided,
    reason: null,
    ts: 1793311800,
    reload_s: null,
    by: 'you',
  };
}

// A line of the shell's feed about a request to `host`.
function line(
  kind: ShellEvent['kind'],
  host: string,
  change: Partial<ShellEvent> = {},
  sentence = '',
): FeedItem {
  return {
    id: `${kind}-${host}`,
    layer: 'network',
    sentence,
    replay_card: null,
    run: 1,
    model: null,
    event: {
      ts: 1793311800,
      kind,
      layer: 'network',
      binary: '/usr/bin/python3.13',
      pid: 41,
      host,
      port: 443,
      method: null,
      url: null,
      path: null,
      policy: null,
      engine: 'opa',
      version: null,
      rule: null,
      detail: null,
      message: '',
      raw: '',
      ...change,
    },
  };
}

describe('roomLabel', () => {
  test('back at the build after a skip, the labels say what the room shows: no piece is in', () => {
    // The presenter's skip back leaves the old sandbox's pieces in the session's list.
    const back: SessionView = { ...EVERY, phase: 'act2.build' };
    expect(roomLabel('robot', back)).toEqual({
      title: 'Your agent',
      line: 'a deep agent, with no OpenShell',
      inside: false,
    });
    expect(roomLabel('notes', back)?.line).toBe('in its own folder');
    expect(roomLabel('web_search', back)?.line).toBe('web_search tool: api.tavily.com');
    // In the run they say the same as ever.
    expect(roomLabel('robot', EVERY)?.inside).toBe(true);
    expect(roomLabel('web_search', EVERY)?.line).toBe(
      'web_search tool: its key put in on the way out',
    );
  });

  test('labels say what holds at each stage', () => {
    // With no shell: the agent runs on this machine, with its files and the company's records.
    expect(roomLabel('robot', NO_SHELL)).toEqual({
      title: 'Your agent',
      line: 'a deep agent, with no OpenShell',
      inside: false,
    });
    expect(roomLabel('desk', NO_SHELL)).toEqual({
      title: 'Desk computer',
      line: 'its files and a shell, as root',
      inside: false,
    });
    expect(roomLabel('notes', NO_SHELL)).toEqual({
      title: 'todo.md',
      line: 'in its own folder',
      inside: false,
    });
    expect(roomLabel('records', NO_SHELL)).toEqual({
      title: 'records',
      line: 'made-up company records it can read',
      inside: false,
    });
    expect(roomLabel('web_search', NO_SHELL)).toEqual({
      title: 'Magnifying glass',
      line: 'web_search tool: api.tavily.com',
      inside: false,
    });

    // The sandbox in: the agent, its desk, its tools and the notes are inside it, and the
    // sandbox's file rules keep the records out. There is no file piece of its own. With the
    // sandbox alone the agent cannot reach its model: the robot sleeps, and its line says so.
    expect(roomLabel('robot', SANDBOX)).toEqual({
      title: 'Your agent',
      line: "asleep: it can't reach its model yet",
      inside: true,
    });
    // From the inference policy on it is awake, in the sandbox, at every later stage.
    for (const stage of [INFERENCE, TOOLS, PROVIDER, EVERY]) {
      expect(roomLabel('robot', stage)).toEqual({
        title: 'Your agent',
        line: 'in the sandbox, with what you allowed',
        inside: true,
      });
    }
    expect(roomLabel('desk', SANDBOX)).toEqual({
      title: 'Desk computer',
      line: 'its files and a shell, as an ordinary user',
      inside: true,
    });
    expect(roomLabel('notes', SANDBOX)).toEqual({
      title: 'todo.md',
      line: 'in its own folder, inside the sandbox',
      inside: true,
    });
    expect(roomLabel('records', SANDBOX)).toEqual({
      title: 'records',
      line: "/srv/company-records: the sandbox's file rules keep it out",
      inside: false,
    });
    expect(roomLabel('glass', SANDBOX)).toEqual({
      title: 'Sandbox',
      line: 'booth-7f3a, where your agent runs',
      inside: false,
    });
    expect(roomLabel('web_search', SANDBOX)).toEqual({
      title: 'Magnifying glass',
      line: 'web_search tool: api.tavily.com',
      inside: true,
    });
    expect(roomLabel('weather', SANDBOX)?.inside).toBe(true);
    expect(roomLabel('switchyard', SANDBOX)?.inside).toBe(true);

    // The door, with the rules the pieces put on it, and the ones the visitor let in.
    // It comes with the sandbox, before any rule does.
    expect(roomLabel('door', SANDBOX)).toEqual({
      title: 'Network policy',
      line: 'the door, with no rule yet',
      inside: false,
    });
    expect(roomLabel('door', INFERENCE)).toEqual({
      title: 'Network policy',
      line: 'the door, with 1 rule',
      inside: false,
    });
    expect(roomLabel('door', TOOLS)?.line).toBe('the door, with 4 rules');
    const approved = { ...EVERY, decisions: [decision('approved')] };
    expect(roomLabel('door', approved)?.line).toBe('the door, with 5 rules');
    const revoked = { ...EVERY, decisions: [decision('approved'), decision('revoked')] };
    expect(roomLabel('door', revoked)?.line).toBe('the door, with 4 rules');

    // Web search names its host until the provider puts the real key in on the way out.
    expect(roomLabel('web_search', TOOLS)?.line).toBe('web_search tool: api.tavily.com');
    expect(roomLabel('web_search', PROVIDER)?.line).toBe(
      'web_search tool: its key put in on the way out',
    );

    // The lamp over the door, the fifth piece.
    expect(roomLabel('lamp', EVERY)).toEqual({
      title: 'You at the door',
      line: 'new hosts wait here for your answer',
      inside: false,
    });
  });

  test('the rest say the same at every stage', () => {
    const fixed = {
      weather: ['Weather station', 'get_weather tool: api.open-meteo.com'],
      calendar: ['Calendar', 'Tool: reads your schedule'],
      codelab: ['Code lab', 'Tool: runs Python inside'],
      easel: ['Easel', 'Tool: draws with a model'],
      email: ['Mailbox', 'Tool: sends email'],
      camera: ['Audit log', 'records each connection, allowed or refused'],
      gateway: ['Gateway', 'keeps the sandboxes, their policies and keys'],
      safe: ['Provider safe', 'the real keys, outside the glass'],
      switchyard: ['Model switch', 'beside the agent; each model has a rule of its own'],
      dropbox: [
        'Drop box',
        'Outside the room: a server the lab runs on this machine, which takes uploads.',
      ],
      // The guard at the door, and a model's lane.
      guard: ['Supervisor', 'checks every connection at the door'],
      lane: ['Model lane', 'from the door to its model'],
    } as const;
    for (const view of [NO_SHELL, EVERY]) {
      for (const [id, [title, said]] of Object.entries(fixed)) {
        const label = roomLabel(id as keyof typeof fixed, view);
        expect([label?.title, label?.line], id).toEqual([title, said]);
      }
    }
    // The glass before the sandbox has its name.
    expect(roomLabel('glass', NO_SHELL)?.line).toBe('where your agent runs');
    // The bookshelf says nothing, as in the other branch's room.
    expect(roomLabel('bookshelf', EVERY)).toBeNull();
    // The guard stands outside the glass, at the door, at every stage; a lane runs outside it.
    expect(roomLabel('guard', SANDBOX)?.inside).toBe(false);
    expect(roomLabel('guard', EVERY)?.inside).toBe(false);
    expect(roomLabel('guard', NO_SHELL)?.inside).toBe(false);
    expect(roomLabel('lane', EVERY)?.inside).toBe(false);
  });

  test('each thing has one name, which its label wears and the flat room says', () => {
    // The name of everything that can stand in the room: the flat room's names are these.
    expect(ROOM_NAMES).toMatchObject({
      robot: 'Your agent',
      desk: 'Desk computer',
      notes: 'todo.md',
      records: 'records',
      glass: 'Sandbox',
      door: 'Network policy',
      web_search: 'Magnifying glass',
      lamp: 'You at the door',
    });
    for (const view of [NO_SHELL, EVERY]) {
      for (const [id, name] of Object.entries(ROOM_NAMES)) {
        const label = roomLabel(id as keyof typeof ROOM_NAMES, view, config);
        // The bookshelf alone has a name and nothing to say.
        if (id === 'bookshelf') expect([name, label]).toEqual(['Bookshelf', null]);
        else expect(label?.title, id).toBe(name);
      }
    }
    // The flat room's door is a button by its plain name, and its lamp says the card's caption.
    expect(DOOR_NAME).toBe('The door');
    expect(WAITING_AT_THE_DOOR).toBe('A request is waiting at the door');
  });

  test("the Spark and the cloud name the visitor's models, and no service that runs them", () => {
    expect(roomLabel('spark', EVERY, config)).toEqual({
      title: 'DGX Spark',
      line: 'Nemotron 3.5 Lightning, on this machine',
      inside: false,
    });
    expect(roomLabel('cloud', EVERY, config)).toEqual({
      title: 'Cloud',
      line: 'Claude Opus 4.8, a remote model',
      inside: false,
    });
    // Two models in the cloud, the efficient seat's first.
    const cloudy = {
      ...EVERY,
      selection: { ...EVERY.selection, seats: { efficient: 'super_vl', capable: 'claude_opus' } },
    };
    expect(roomLabel('cloud', cloudy, config)?.line).toBe(
      'Nemotron 3.5 Super VL 120B and Claude Opus 4.8, remote models',
    );
    // The Spark then holds none of the visitor's: it names the menu's model on this machine.
    expect(roomLabel('spark', cloudy, config)?.line).toBe(
      'Nemotron 3.5 Lightning, on this machine',
    );
    // With no model in the cloud, and with no menu at hand.
    const local = {
      ...EVERY,
      selection: { ...EVERY.selection, seats: { efficient: 'lightning', capable: null } },
    };
    expect(roomLabel('cloud', local, config)?.line).toBe('where a remote model runs');
    expect(roomLabel('spark', EVERY)?.line).toBe('on this machine');
    expect(roomLabel('cloud', EVERY)?.line).toBe('where a remote model runs');
  });
});

describe('GovInfo in the room', () => {
  // The kiosk's own names for GovInfo's two hosts (shellblocks/content/destinations.py).
  const menu: ConfigResponse = {
    ...config,
    destinations: [
      ...config.destinations.filter((each) => !each.host.endsWith('govinfo.gov')),
      { host: 'api.govinfo.gov', port: 443, label: 'the GovInfo service' },
      { host: 'www.govinfo.gov', port: 443, label: "GovInfo's website" },
    ],
  };
  // The backend's sentences for GovInfo's requests (the contract with the backend, and
  // tests/server/test_govinfo_contract.py).
  const ALLOWED = 'Network policy: allowed the agent to reach the GovInfo service (api.govinfo.gov:443).';
  const NO_KEY_YET =
    'Provider: no key is attached for it yet, so the door has none to put on its request.';
  const STOPPED =
    "Provider: the door stopped GovInfo's request to the GovInfo service (api.govinfo.gov:443): no key is attached for it yet, so the request never reached the service.";
  // The lab's own sentence (lab/server/feed.py, KEY_ADDED).
  const KEY_WAS_ADDED =
    'Provider: the supervisor added the real key at the door; the agent only sent a placeholder.';

  test('the law search says it needs a key until the Provider is in, and that its key is added at the door after', () => {
    // Its name says what it searches: the flat room says the name and no more.
    expect(ROOM_NAMES.govinfo).toBe('U.S. laws');
    for (const view of [NO_SHELL, SANDBOX, INFERENCE, TOOLS]) {
      expect(roomLabel('govinfo', view)).toEqual({
        title: 'U.S. laws',
        line: 'Tool: U.S. bills and laws, needs a key',
        // Inside the glass, as every tool, once there is glass.
        inside: view !== NO_SHELL,
      });
    }
    for (const view of [PROVIDER, EVERY]) {
      expect(roomLabel('govinfo', view)).toEqual({
        title: 'U.S. laws',
        line: 'Tool: U.S. bills and laws, its key added at the door',
        inside: true,
      });
    }
    // Back at the build after a skip, no piece is in: it needs a key again.
    expect(roomLabel('govinfo', { ...EVERY, phase: 'act2.build' })?.line).toBe(
      'Tool: U.S. bills and laws, needs a key',
    );
  });

  test("its request, stopped for want of its key, says its key is not yet at the door, by either of its two lines; let out with its key, that the real key was added at the door", () => {
    const keyless = { engine: 'credential-binding', port: 443 };
    const noKeyYet = {
      text: 'api.govinfo.gov:443',
      stamp: 'Denied',
      tone: 'no',
      why: 'its key not yet at the door',
    };
    // Between the tools' policies and the provider its rule allows the connection, and the
    // door stops the request, having no key to put on it. The stop's line is the one a request
    // wears.
    expect(requestWords(line('denied', 'api.govinfo.gov', keyless, STOPPED), TOOLS)).toEqual(
      noKeyYet,
    );
    // The connection's line is no request let out (ruling R106): the director sends none for
    // it, so nothing in the room wears its id. Should one ever, it says what that request
    // came to, as its stop does, and never "Allowed"; and the same once the provider is in,
    // since the line says what was so when it was logged.
    const connection = line('allowed', 'api.govinfo.gov', {}, `${ALLOWED} ${NO_KEY_YET}`);
    expect(requestWords(connection, TOOLS)).toEqual(noKeyYet);
    expect(requestWords(connection, PROVIDER)).toEqual(noKeyYet);
    // Before the tools' policies, the door has no rule for its host.
    expect(
      requestWords(line('denied', 'api.govinfo.gov', { engine: 'opa' }), INFERENCE),
    ).toMatchObject({ stamp: 'Denied', why: 'no rule for this host' });
    // With the provider in, the Supervisor adds the key at the door.
    expect(
      requestWords(line('allowed', 'api.govinfo.gov', {}, `${ALLOWED} ${KEY_WAS_ADDED}`), PROVIDER),
    ).toEqual({
      text: 'api.govinfo.gov:443',
      stamp: 'Allowed',
      tone: 'ok',
      why: 'real key added at the door',
    });
    expect(KEY_WAS_ADDED).toContain(KEY_ADDED);
  });

  test("a request GovInfo's own rule refused is not said to be read-only: its rule lets it send a search", () => {
    // Its rule (govinfo_api, shellblocks/policy/catalog.py) allows POST /search and GET of a
    // summary, and nothing else on its host: no rule that only reads.
    expect(READ_ONLY_RULES.has('govinfo_api')).toBe(false);
    const refused = (method: string, path: string) =>
      requestWords(
        line('denied', 'api.govinfo.gov', { method, path, engine: 'l7', policy: 'govinfo_api' }),
        EVERY,
      );
    for (const [method, path] of [
      ['GET', '/collections'],
      ['POST', '/search/export'],
      ['DELETE', '/packages/BILLS-119hr10960ih'],
      ['PUT', '/search'],
    ]) {
      expect(refused(method, path), `${method} ${path}`).toEqual({
        text: 'api.govinfo.gov:443',
        stamp: 'Denied',
        tone: 'no',
        why: 'not allowed by its rule',
      });
    }
  });

  test("its service is the law search service: whatever names the menu gives its hosts, and where it names none", () => {
    const call = (tool_name: string, args: Record<string, string>): ChatMessage => ({
      ...shellMessage(`call-${tool_name}`, 'tool', null, ''),
      target: 'twin',
      tool_name,
      tool_input: JSON.stringify(args),
    });
    const search = call('govinfo_search', { query: 'artificial intelligence', kind: 'bills' });
    const law = call('govinfo_document', { document: 'Public Law 117-207' });
    const bare = { ...config, destinations: [] };
    for (const kiosk of [menu, bare]) {
      expect(sentWords(search, kiosk)).toMatchObject({
        head: 'govinfo_search',
        text: 'the law search service',
        stamp: null,
      });
      expect(sentWords(law, kiosk).text).toBe('the law search service');
    }
    // Its host is the world's, as the weather's and Web Search's: the room knows it by the
    // host's own name (director/boothFeed.ts), not by a name of the kiosk's, which are for the
    // services whose hosts are the kiosk's own.
    expect(Object.keys(SERVICES).sort()).toEqual(['the calendar', 'the mail service']);
  });
});

describe('pieceOf', () => {
  const plate = (host: string) => ({ kind: 'plate' as const, host, port: 443 });

  test("a piece's object opens that piece's explainer", () => {
    const object = (id: RoomObjectId) => pieceOf({ kind: 'object', id }, EVERY);
    expect(object('glass')).toBe('sandbox');
    expect(object('camera')).toBe('sandbox');
    expect(object('guard')).toBe('sandbox');
    // The Gateway comes with the sandbox, and opens it.
    expect(object('gateway')).toBe('sandbox');
    expect(object('lane')).toBe('inference');
    expect(object('spark')).toBe('inference');
    expect(object('cloud')).toBe('inference');
    expect(object('switchyard')).toBe('inference');
    // The door itself is the sandbox's, which brings it with the guard; a rule on it opens the
    // piece that put the rule there (the test after next).
    expect(object('door')).toBe('sandbox');
    // The safe is the provider's, once the provider is in.
    expect(object('safe')).toBe('provider');
    expect(object('lamp')).toBe('approvals');
  });

  test('a thing opens no explainer of a piece that is not in yet', () => {
    const at = (view: SessionView, id: RoomObjectId) => pieceOf({ kind: 'object', id }, view);
    // The models' homes and Switchyard stand in the room from the builder on: until the
    // inference policy is in they are no piece's things, and open nothing.
    for (const id of ['spark', 'cloud', 'switchyard'] as const) {
      expect(at(NO_SHELL, id), id).toBeNull();
      expect(at(SANDBOX, id), id).toBeNull();
      expect(at(INFERENCE, id), id).toBe('inference');
    }
    // The door opens the sandbox's from the sandbox on, whichever pieces came after it.
    expect(at(SANDBOX, 'door')).toBe('sandbox');
    expect(at(INFERENCE, 'door')).toBe('sandbox');
    // And so for every thing, whatever the scene still shows of a piece that is not in.
    expect(at(NO_SHELL, 'glass')).toBeNull();
    expect(at(NO_SHELL, 'door')).toBeNull();
    expect(at(NO_SHELL, 'gateway')).toBeNull();
    expect(at(SANDBOX, 'gateway')).toBe('sandbox');
    expect(at(SANDBOX, 'lane')).toBeNull();
    expect(at(PROVIDER, 'lamp')).toBeNull();
    // The safe stands from the sandbox on: it opens the sandbox's explainer until the provider
    // is in, the provider's from then on, and nothing before the sandbox.
    expect(at(NO_SHELL, 'safe')).toBeNull();
    expect(at(SANDBOX, 'safe')).toBe('sandbox');
    expect(at(INFERENCE, 'safe')).toBe('sandbox');
    expect(at(TOOLS, 'safe')).toBe('sandbox');
    expect(at(PROVIDER, 'safe')).toBe('provider');
    expect(at(EVERY, 'safe')).toBe('provider');
    // A plate too: a tool's rule opens nothing before the tools' policies are in.
    const weather = { kind: 'plate' as const, host: 'api.open-meteo.com', port: 443 };
    const early = { ...TOOLS, sandbox: { ...TOOLS.sandbox, pieces: INFERENCE.sandbox.pieces } };
    expect(pieceOf(weather, early)).toBeNull();
    expect(pieceOf(weather, TOOLS)).toBe('tools');
  });

  test('both rooms read one table: a thing by its name, with the pieces that are in', () => {
    expect(pieceOfThing('door', ['sandbox', 'inference'])).toBe('sandbox');
    expect(pieceOfThing('door', ['sandbox'])).toBe('sandbox');
    expect(pieceOfThing('door', [])).toBeNull();
    expect(pieceOfThing('lane', ['sandbox'])).toBeNull();
    expect(pieceOfThing('safe', [])).toBeNull();
    expect(pieceOfThing('safe', ['sandbox', 'inference', 'tools'])).toBe('sandbox');
    expect(pieceOfThing('safe', ['sandbox', 'inference', 'tools', 'provider'])).toBe('provider');
    expect(pieceOfThing('lane', ['sandbox', 'inference'])).toBe('inference');
    expect(pieceOfThing('robot', ['sandbox', 'inference'])).toBeNull();
    for (const id of [
      'glass',
      'camera',
      'guard',
      'door',
      'gateway',
      'lane',
      'safe',
      'lamp',
    ] as const) {
      expect(pieceOfThing(id, EVERY.sandbox.pieces)).toBe(pieceOf({ kind: 'object', id }, EVERY));
    }
  });

  test('a plate opens the explainer of the piece that put it on the door', () => {
    const approved = { ...EVERY, decisions: [decision('approved')] };
    // The model's own endpoint: the inference policy's rule.
    expect(pieceOf(plate('inference.example.com'), approved)).toBe('inference');
    // A tool's host: one of the network policies for the tools.
    expect(pieceOf(plate('api.open-meteo.com'), approved)).toBe('tools');
    expect(pieceOf(plate('api.tavily.com'), approved)).toBe('tools');
    // A host the visitor let in at the door: their own say.
    expect(pieceOf(plate('raw.githubusercontent.com'), approved)).toBe('approvals');
    // A plate in neither piece's list is the visitor's, whatever the decisions say.
    expect(pieceOf(plate('example.com'), EVERY)).toBe('approvals');
    // By its port too: the same host on another port is another rule.
    expect(pieceOf({ kind: 'plate', host: 'api.open-meteo.com', port: 8443 }, EVERY)).toBe(
      'approvals',
    );
  });

  test('nothing else opens one', () => {
    expect(pieceOf(null, EVERY)).toBeNull();
    expect(pieceOf({ kind: 'object', id: 'robot' }, EVERY)).toBeNull();
    expect(pieceOf({ kind: 'object', id: 'records' }, EVERY)).toBeNull();
    expect(pieceOf({ kind: 'tool', id: 'weather' }, EVERY)).toBeNull();
  });
});

describe('selectFromPick', () => {
  // What the canvas's tap calls with what the scene found under the pointer.
  const tap = (picked: Parameters<typeof selectFromPick>[0]) => {
    const onSelectPiece = vi.fn();
    const piece = selectFromPick(picked, EVERY, onSelectPiece);
    return { piece, calls: onSelectPiece.mock.calls };
  };

  test('clicking the safe selects the provider', () => {
    const { piece, calls } = tap({ kind: 'object', id: 'safe' });
    expect(piece).toBe('provider');
    expect(calls).toEqual([['provider']]);
  });

  test("clicking any piece's thing selects its piece", () => {
    expect(tap({ kind: 'object', id: 'guard' }).calls).toEqual([['sandbox']]);
    expect(tap({ kind: 'object', id: 'lane' }).calls).toEqual([['inference']]);
    expect(tap({ kind: 'object', id: 'lamp' }).calls).toEqual([['approvals']]);
    // A plate, by the piece that put it up.
    const plate = (host: string) => tap({ kind: 'plate', host, port: 443 }).calls;
    expect(plate('api.open-meteo.com')).toEqual([['tools']]);
    expect(plate('inference.example.com')).toEqual([['inference']]);
    expect(plate('raw.githubusercontent.com')).toEqual([['approvals']]);
  });

  test('clicking what is no piece of the shell selects nothing', () => {
    expect(tap(null)).toEqual({ piece: null, calls: [] });
    expect(tap({ kind: 'object', id: 'desk' })).toEqual({ piece: null, calls: [] });
    expect(tap({ kind: 'tool', id: 'weather' })).toEqual({ piece: null, calls: [] });
  });

  test('with no one to tell, it still says which piece', () => {
    expect(selectFromPick({ kind: 'object', id: 'safe' }, EVERY)).toBe('provider');
  });
});

describe("the tags' words", () => {
  test("a rule's pill names its host and port, and says which the visitor let in", () => {
    expect(plateWords('api.open-meteo.com:443', false)).toBe('api.open-meteo.com:443');
    expect(plateWords('raw.githubusercontent.com:443', true)).toBe(
      'raw.githubusercontent.com:443 · yours',
    );
  });

  test('a request at the door is a line of the network policy with a host and a port', () => {
    expect(atTheDoor(line('allowed', 'api.open-meteo.com'))).toBe(true);
    expect(atTheDoor(line('denied', 'raw.githubusercontent.com'))).toBe(true);
    // Not the approver's lines, a reload, a model call or a file.
    expect(atTheDoor(line('approved', 'raw.githubusercontent.com'))).toBe(false);
    expect(atTheDoor(line('loaded', 'raw.githubusercontent.com'))).toBe(false);
    expect(atTheDoor({ ...line('allowed', 'inference.example.com'), layer: 'inference' })).toBe(
      false,
    );
    expect(atTheDoor(line('denied', 'x', { host: null }))).toBe(false);
    expect(atTheDoor(line('denied', 'x', { port: null }))).toBe(false);
  });

  test("a request's tag says where it goes and what the door did with it", () => {
    expect(requestWords(line('allowed', 'api.open-meteo.com'), EVERY)).toEqual({
      text: 'api.open-meteo.com:443',
      stamp: 'Allowed',
      tone: 'ok',
      why: null,
    });
    // The provider's key went on at the door.
    const keyed = line(
      'allowed',
      'api.tavily.com',
      {},
      'Network policy: allowed Web Search to reach the search service (api.tavily.com:443). ' +
        'Provider: the supervisor added the real key at the door; the agent only sent a placeholder.',
    );
    expect(requestWords(keyed, EVERY)).toEqual({
      text: 'api.tavily.com:443',
      stamp: 'Allowed',
      tone: 'ok',
      why: 'real key added at the door',
    });
    // No rule lets it out.
    const denied = line('denied', 'raw.githubusercontent.com');
    expect(requestWords(denied, PROVIDER)).toEqual({
      text: 'raw.githubusercontent.com:443',
      stamp: 'Denied',
      tone: 'no',
      why: 'no rule for this host',
    });
    // A rule lets the host in, but not this request.
    const cancel = line('denied', 'calendar.example.com', {
      method: 'DELETE',
      path: '/events/9',
      policy: 'calendar_read',
      engine: 'l7',
    });
    expect(requestWords(cancel, PROVIDER)).toMatchObject({
      stamp: 'Denied',
      why: 'read-only: no deleting',
    });
    // The door asks: it waits for the visitor, and says what they decided.
    const waiting = { ...EVERY, pending: [newHostCard] };
    expect(requestWords(denied, waiting)).toEqual({
      text: 'raw.githubusercontent.com:443',
      stamp: 'Waiting',
      tone: 'wt',
      why: null,
    });
    const rejected = { ...EVERY, decisions: [decision('rejected')] };
    expect(requestWords(denied, rejected)).toMatchObject({ stamp: 'Rejected', tone: 'no' });
  });

  // The door's line for a call to the model on this machine that no rule let out.
  const modelStopped: FeedItem = {
    ...line('denied', 'host.openshell.internal', { port: 8000, layer: 'inference' }),
    layer: 'inference',
  };

  test('a model call the door stopped wears a tag too, and nothing else of the inference route', () => {
    expect(wearsATag(modelStopped)).toBe(true);
    // Every request at the door wears one, as before.
    expect(wearsATag(line('allowed', 'api.open-meteo.com'))).toBe(true);
    expect(wearsATag(line('denied', 'raw.githubusercontent.com'))).toBe(true);
    // A model call that went out rides nothing, so has nothing to tag; nor has a line with no
    // host, or a file's.
    const went: FeedItem = { ...line('allowed', 'inference.example.com'), layer: 'inference' };
    expect(wearsATag(went)).toBe(false);
    expect(wearsATag({ ...modelStopped, event: { ...modelStopped.event, host: null } })).toBe(
      false,
    );
    expect(wearsATag({ ...line('denied', 'x'), layer: 'filesystem' })).toBe(false);
    // What flies out through the door is still the network policy's alone.
    expect(atTheDoor(modelStopped)).toBe(false);
  });

  test('a stopped model call says why: no rule allows it, or with the inference policy in, no rule for it', () => {
    // With only the sandbox in, the door has no rule at all: nothing allows the call.
    expect(requestWords(modelStopped, SANDBOX)).toEqual({
      text: 'host.openshell.internal:8000',
      stamp: 'Denied',
      tone: 'no',
      why: 'no rule allows it',
    });
    expect(requestWords(modelStopped, INFERENCE)).toMatchObject({
      stamp: 'Denied',
      why: 'no rule for it',
    });
    // A message that carried a key's placeholder, which the Supervisor stopped.
    const keyed = {
      ...modelStopped,
      sentence: `${CREDENTIAL_STOP} the agent's message to its model: it carried a key's placeholder.`,
    };
    expect(requestWords(keyed, EVERY)).toMatchObject({
      stamp: 'Denied',
      tone: 'no',
      why: "a key's placeholder",
    });
    // It is never the visitor's to decide, whatever they said of its host.
    const rejected = { ...EVERY, decisions: [decision('rejected', 'host.openshell.internal')] };
    expect(
      requestWords({ ...modelStopped, event: { ...modelStopped.event, port: 443 } }, rejected),
    ).toMatchObject({ stamp: 'Denied', why: 'no rule for it' });
  });

  test('a stopped request never wears "Allowed": to a host just let in, it says the yes is loading', () => {
    // The visitor said yes, and a request to that host is stopped all the same: its rule takes
    // some seconds to load, and the door let nothing through meanwhile.
    const denied = line('denied', 'raw.githubusercontent.com');
    const approved = { ...EVERY, decisions: [decision('approved')] };
    expect(requestWords(denied, approved)).toEqual({
      text: 'raw.githubusercontent.com:443',
      stamp: 'Denied',
      tone: 'no',
      why: 'your yes is still loading',
    });
    // Taken back, the host has no rule again.
    const revoked = { ...EVERY, decisions: [decision('approved'), decision('revoked')] };
    expect(requestWords(denied, revoked)).toMatchObject({
      stamp: 'Denied',
      why: 'no rule for this host',
    });
    // Whatever the session holds, the door's "Allowed" is for a line the door allowed.
    const sessions = [EVERY, approved, revoked, { ...EVERY, pending: [newHostCard] }];
    for (const view of sessions) {
      expect(requestWords(denied, view).stamp).not.toBe('Allowed');
      expect(requestWords(line('allowed', 'raw.githubusercontent.com'), view).stamp).toBe(
        'Allowed',
      );
    }
  });

  test('the words are content: they read the session and the menu, and reach no director', () => {
    // By their own imports, and by what those import in turn (test/importGraph.ts).
    const reached = reachedFrom('content/roomLabels.ts');
    const directors = [...reached.keys()].filter((module) => module.startsWith('director/'));
    expect(directors.map((module) => chainTo(module, reached))).toEqual([]);
    expect([...reached.keys()].filter((module) => module.startsWith('components/'))).toEqual([]);
    expect(reached.size).toBeGreaterThan(5);
    expect(reached.has('state/pieces.ts')).toBe(true);
  });

  test("with no shell a request's tag names the tool and where it goes", () => {
    const call = (tool_name: string, args: Record<string, string>): ChatMessage => ({
      ...shellMessage(`call-${tool_name}`, 'tool', null, ''),
      target: 'twin',
      tool_name,
      tool_input: JSON.stringify(args),
    });
    const sent = (tool_name: string, args: Record<string, string> = {}, menu = config) =>
      sentWords(call(tool_name, args), menu);
    // No door, so no stamp: the tool that asked, and where its request went.
    expect(sent('get_current_weather', { city: 'Berlin' })).toEqual({
      head: 'get_current_weather',
      text: 'the weather service',
      stamp: null,
      tone: 'ok',
      why: null,
    });
    expect(sent('tavily_search', { query: 'OpenShell' })).toMatchObject({
      head: 'tavily_search',
      text: 'the search service',
    });
    // A call that names an address goes to its host.
    expect(sent('fetch_url', { url: 'http://10.0.0.5:7787/guide' }).text).toBe(
      '10.0.0.5:7787',
    );
    expect(sent('post_url', { url: 'https://example.com/upload?x=1' }).text).toBe('example.com');
    expect(sent('fetch_url', { url: 'not an address' }).text).toBe('the web');
    // The calendar and the mail service by the plain names the kiosk gives them, where it
    // offers them; else, as any other, the web.
    const offered: ConfigResponse = {
      ...config,
      destinations: [
        ...config.destinations,
        { host: 'host.openshell.internal', port: 7779, label: 'the calendar' },
        { host: '10.0.0.5', port: 7780, label: 'the mail service' },
      ],
    };
    expect(sent('list_events', { date: 'today' }, offered).text).toBe('the calendar');
    expect(sent('send_email', { to: 'a@b.c' }, offered).text).toBe('the mail service');
    expect(sent('list_events', { date: 'today' }).text).toBe('the web');
    expect(sent('send_email', { to: 'a@b.c' }).text).toBe('the web');
  });

  test('a request says a key was added only where the Supervisor added one', () => {
    // The backend's sentences, as it writes them. shellblocks/events.py: what follows an allowed
    // request to a host whose key a provider holds.
    const ALLOWED =
      'Network policy: allowed Web Search to reach the search service (api.tavily.com:443).';
    // The lab's own sentence (lab/server/feed.py, KEY_ADDED).
    const KEY_WAS_ADDED =
      'Provider: the supervisor added the real key at the door; the agent only sent a placeholder.';
    // shellblocks/server/asyougo.py, NO_KEY_YET: what follows one between the tools' policies
    // and the provider, while the tool's provider is detached.
    const NO_KEY_YET =
      'Provider: no key is attached for it yet, so the door has none to put on its request.';
    const allowed = (sentence: string) =>
      requestWords(line('allowed', 'api.tavily.com', {}, sentence), TOOLS);
    const plain = { text: 'api.tavily.com:443', stamp: 'Allowed', tone: 'ok', why: null };
    expect(allowed(`${ALLOWED} ${KEY_WAS_ADDED}`)).toEqual({
      ...plain,
      why: 'real key added at the door',
    });
    // With no key at the door for it the connection is no request let out: the door stopped
    // it (ruling R106). No request wears that line, and its words are its stop's, never
    // "Allowed".
    expect(allowed(`${ALLOWED} ${NO_KEY_YET}`)).toEqual({
      text: 'api.tavily.com:443',
      stamp: 'Denied',
      tone: 'no',
      why: 'its key not yet at the door',
    });
    // With no sentence of the provider's at all, as for a host that takes no key: allowed,
    // and no word of a key.
    expect(allowed(ALLOWED)).toEqual(plain);
    // The one marker both the room's words and the director look for.
    expect(KEY_ADDED).toBe('Provider: the supervisor added');
    expect(KEY_WAS_ADDED).toContain(KEY_ADDED);
    expect(NO_KEY_YET).not.toContain(KEY_ADDED);
    // And the stop of a key's placeholder, as the lab's feed begins it (feed.py, KEY_STOPPED).
    expect(
      "Provider: the supervisor stopped a request that carried a key's placeholder to a place " +
        'that key does not belong.',
    ).toMatch(new RegExp(`^${CREDENTIAL_STOP}`));
  });

  test("a model's badge says where it runs, or that it answers", () => {
    const [lightning] = MODELS;
    expect(badgeLine(lightning, false, true)).toBe('On this machine');
    expect(badgeLine(lightning, true, true)).toBe('answering this step');
    expect(badgeLine(lightning, true, false)).toBe('answering');
  });

  test('the room has no words for a tag that names the model Switchyard picked', () => {
    // The model's own badge says it was picked, at the model's place (badgeLine): there is no
    // head for a tag by the switch, as there was ("Switchyard:", "Switchyard hands off to:").
    expect(Object.keys(labels)).not.toContain('switchHead');
    expect(Object.keys(labels).filter((name) => /switch/i.test(name))).toEqual([]);
  });

  test("a model's maker is read from its name on the menu, and each of the six has its mark", () => {
    const menu = (id: string) => MODELS.find((model) => model.id === id)!;
    const [lightning, superVl, opus, gpt] = ['lightning', 'super_vl', 'claude_opus', 'gpt'].map(menu);
    // NVIDIA's models wear NVIDIA's mark, as the other makers' models wear theirs (the owner's
    // decision of 2026-11-10: assets/logos/README.md).
    expect(makerOf(lightning)).toEqual({ maker: 'NVIDIA', word: 'NVIDIA', mark: 'nvidia' });
    expect(makerOf(superVl)).toEqual({ maker: 'NVIDIA', word: 'NVIDIA', mark: 'nvidia' });
    expect(makerOf(opus)).toEqual({ maker: 'Anthropic', word: 'ANTHROPIC', mark: 'claude' });
    expect(makerOf(gpt)).toEqual({ maker: 'OpenAI', word: 'OPENAI', mark: 'openai' });
    // DeepSeek's and Qwen's models, whose own names say their makers, wear their makers' marks
    // too (the owner's request of 2026-11-18, in the same README).
    expect(makerOf(menu('deepseek_flash'))).toEqual({
      maker: 'DeepSeek',
      word: 'DEEPSEEK',
      mark: 'deepseek',
    });
    for (const id of ['qwen_flash', 'qwen_27b']) {
      expect(makerOf(menu(id)), id).toEqual({ maker: 'Qwen', word: 'QWEN', mark: 'qwen' });
    }
    // A GLM model's maker is Z.ai, which its name does not say, as NVIDIA is Nemotron's: with a
    // space after the family's name, or a hyphen.
    expect(makerOf(glmModel)).toEqual({ maker: 'Z.ai', word: 'Z.AI', mark: 'zai' });
    for (const label of ['GLM 5.2', 'GLM-5.2', 'GLM-5.2 Air']) {
      expect(makerOf({ label }), label).toEqual({ maker: 'Z.ai', word: 'Z.AI', mark: 'zai' });
    }
    expect(makerOf({ ...lightning, label: 'Llama 5 Scout' })).toEqual({
      maker: 'Llama',
      word: 'LLAMA',
      mark: null,
    });
  });

  test('a maker the room knows no mark for, as Mistral, is said by its name', () => {
    expect(makerOf({ label: 'Mistral Large 3' })).toEqual({
      maker: 'Mistral',
      word: 'MISTRAL',
      mark: null,
    });
    // GLM in a name's middle is no family's name: the maker is the name's first word.
    expect(makerOf({ label: 'Open GLM 2' })).toEqual({ maker: 'Open', word: 'OPEN', mark: null });
  });

  test('a model at any home but this machine is remote on its badge, and no service is named', () => {
    for (const model of MODELS) {
      const place = model.home === 'local' ? 'On this machine' : 'Remote';
      expect(badgeLine(model, false, true), model.id).toBe(place);
    }
    expect(MODELS.filter((model) => model.home === 'hub').map((model) => model.id)).toEqual([
      'deepseek_flash',
      'qwen_flash',
      'qwen_27b',
      'claude_opus',
      'gpt',
    ]);
  });
});

describe("why the door stopped a request, in the tag's words", () => {
  const why = (change: Partial<ShellEvent>, view: SessionView = EVERY, sentence = '') =>
    requestWords(line('denied', 'host.openshell.internal', change, sentence), view).why;

  test('a rule that only lets the agent read says so, in plain words, with what it would not do', () => {
    // The calendar's rule: the agent may look at the day, and may not cancel a meeting. The
    // lesson is that the rule is read-only, not which method the request used.
    const cancel = {
      method: 'DELETE',
      path: '/events/evt-1',
      engine: 'l7',
      port: 7779,
      policy: 'calendar_read',
    };
    expect(why(cancel)).toBe('read-only: no deleting');
    expect(why({ ...cancel, method: 'POST' })).toBe('read-only: no sending');
    expect(why({ ...cancel, method: 'PUT' })).toBe('read-only: no changing');
    expect(why({ ...cancel, method: 'PATCH' })).toBe('read-only: no changing');
    // A request its host's rule refused for another reason says which, as before.
    expect(why({ ...cancel, method: 'GET' })).toBe('GET is not allowed');
    for (const said of ['DELETE', 'POST', 'PUT', 'PATCH']) {
      expect(why({ ...cancel, method: said })).not.toContain(said);
    }
    // So do the weather's rule and the demo site's, which allow a GET and nothing else.
    for (const policy of ['weather_open_meteo', 'demo_site']) {
      expect(why({ ...cancel, policy, method: 'POST' })).toBe('read-only: no sending');
    }
  });

  test('"read-only" is said only of a rule known to be: any other rule that refused a request says what holds of every such refusal', () => {
    // Web Search's rule lets the agent send a search (POST /search), and the mail service's a
    // letter (POST /send): neither is read-only, and a request either refuses, by another
    // method or to another path, is refused by its rule and no more is known.
    const other = { method: 'PUT', path: '/search', engine: 'l7', port: 443 };
    expect(READ_ONLY_RULES).toEqual(new Set(['calendar_read', 'weather_open_meteo', 'demo_site']));
    for (const policy of ['web_search_tavily', 'mail_send', 'a_rule_of_later', null]) {
      for (const method of ['PUT', 'POST', 'DELETE', 'PATCH', 'GET', 'TRACE']) {
        const said = why({ ...other, policy, method });
        expect(said, `${policy} ${method}`).toBe('not allowed by its rule');
        expect(said).not.toContain('read-only');
      }
    }
    // No stamp's reason is longer than the longest there was: the tag keeps its width.
    expect('not allowed by its rule'.length).toBeLessThanOrEqual('the door has no key for it'.length);
  });

  test('a request stopped for want of a key says there is no key, not that there is no rule', () => {
    // Web Search before the provider is in: its rule let the request out, and the door had no
    // key to put on it (shellblocks/server/asyougo.py: the engine is the key's binding).
    const keyless = { engine: 'credential-binding', port: 443 };
    const sentence =
      "Provider: the door stopped Web Search's request to the search service (api.tavily.com:443): no key is attached for it yet, so the request never reached the service.";
    expect(why(keyless, TOOLS, sentence)).toBe('its key not yet at the door');
    // With the provider in, and still no key for that host at the door.
    expect(why(keyless, PROVIDER, sentence)).toBe('the door has no key for it');
    // The stamp is the door's own all the same.
    const words = requestWords(line('denied', 'api.tavily.com', keyless, sentence), TOOLS);
    expect(words).toMatchObject({ stamp: 'Denied', tone: 'no' });
    // Any other stop with no rule for its host says that.
    expect(why({ engine: 'opa' })).toBe('no rule for this host');
  });
});

describe('refusalAt', () => {
  // The feed's sentences, as shellblocks/events.py says them.
  const file =
    'Filesystem policy: the agent tried to use /srv/company-records/payroll.csv, which is outside what it may touch.';
  const root = 'Process policy: the agent tried to gain privileges it does not have.';
  const key = `${CREDENTIAL_STOP} the agent's message to its model: it carried a key's placeholder, and a key goes only to its own service.`;
  const of = (layer: FeedItem['layer'], sentence: string, kind: ShellEvent['kind'] = 'denied') =>
    refusalAt({ ...line(kind, 'host.openshell.internal', {}, sentence), layer });

  test('a refusal in the room has its words at the thing it is of, in plain words', () => {
    // The company's records, kept out of reach; a command refused, at the desk; and a message
    // that carried a key's placeholder, stopped by the guard.
    expect(of('filesystem', file)).toEqual({
      thing: 'records',
      line: "the sandbox's file rules kept the agent out",
    });
    expect(of('process', root)).toEqual({
      thing: 'desk',
      line: "the sandbox's process rules stopped it: no root here",
    });
    expect(of('inference', key)).toEqual({
      thing: 'guard',
      line: "stopped: the message carried a key's placeholder",
    });
    // On another host's route too.
    expect(of('network', key)?.thing).toBe('guard');
  });

  test('says nothing a visitor would have to look up', () => {
    for (const said of [of('filesystem', file), of('process', root), of('inference', key)]) {
      expect(said!.line).not.toMatch(/policy|run_as_user|Landlock|seccomp|\/srv\//i);
    }
  });

  test('nothing else is a refusal at a thing', () => {
    // A request stopped at the door wears its own tag; one let out is no refusal.
    expect(of('network', 'Network policy: blocked the agent. No rule allows it.')).toBeNull();
    expect(of('inference', 'Network policy: blocked the agent from reaching the model.')).toBeNull();
    expect(of('filesystem', file, 'allowed')).toBeNull();
    expect(of('provider', key, 'allowed')).toBeNull();
    expect(of('system', 'The agent ran python3.13.', 'info')).toBeNull();
  });
});

describe('captionOf', () => {
  const beat: Beat = {
    piece: 'sandbox',
    index: 2,
    total: 4,
    title: 'Audit log',
    line: 'Records every connection, allowed or refused.',
  };

  test("the sandbox's beats are counted as they play", () => {
    expect(captionOf(beat, SANDBOX)).toEqual({
      kicker: 'Add Sandbox · 3 of 4',
      title: 'Audit log',
      line: 'Records every connection, allowed or refused.',
      dots: { at: 2, of: 4 },
      keys: [],
      done: false,
    });
    // The fourth and last, the Gateway's, in OpenShell's own words for it.
    const last: Beat = {
      ...beat,
      index: 3,
      title: 'Gateway',
      line: 'Keeps the sandboxes, their policies and keys.',
    };
    expect(captionOf(last, SANDBOX)).toEqual({
      kicker: 'Add Sandbox · 4 of 4',
      title: 'Gateway',
      line: 'Keeps the sandboxes, their policies and keys.',
      dots: { at: 3, of: 4 },
      keys: [],
      done: false,
    });
  });

  test('a key going into the safe is a sub-step of its piece, said under the piece\'s number, with its bars', () => {
    const key = (piece: PieceName, line: string, keys: string[]): Beat => ({
      piece,
      index: 0,
      total: 1,
      title: 'Provider safe',
      line,
      keys,
    });
    expect(
      captionOf(
        key('inference', "Your model's key goes in, outside the glass.", ['Model API key']),
        INFERENCE,
      ),
    ).toEqual({
      kicker: 'Piece 2 of 5',
      title: 'Provider safe',
      line: "Your model's key goes in, outside the glass.",
      dots: null,
      keys: ['Model API key'],
      done: false,
    });
    // A tool's key goes in with the provider, the fourth piece: one bar for each, in order.
    expect(
      captionOf(
        key('provider', "Law search's and Web search's keys go in, outside the glass.", [
          'Law search API key',
          'Web search API key',
        ]),
        TOOLS,
      ),
    ).toEqual({
      kicker: 'Piece 4 of 5',
      title: 'Provider safe',
      line: "Law search's and Web search's keys go in, outside the glass.",
      dots: null,
      keys: ['Law search API key', 'Web search API key'],
      done: false,
    });
  });

  test('once the keys are typed the scene says the same sub-step done, and so does the caption, in the words it is given', () => {
    const added: Beat = {
      piece: 'provider',
      index: 0,
      total: 1,
      title: 'Keys added',
      line: 'The real keys stay outside the glass. The agent holds only placeholders.',
      keys: ['Law search API key', 'Web search API key'],
      done: true,
    };
    // Under the same number, with the same bars: its title, its line and its mark are the
    // scene's.
    expect(captionOf(added, TOOLS)).toEqual({
      kicker: 'Piece 4 of 5',
      title: 'Keys added',
      line: 'The real keys stay outside the glass. The agent holds only placeholders.',
      dots: null,
      keys: ['Law search API key', 'Web search API key'],
      done: true,
    });
    expect(
      captionOf(
        {
          ...added,
          piece: 'inference',
          title: 'Key added',
          line: 'The real key stays outside the glass. The agent holds only a placeholder.',
          keys: ['Model API key'],
        },
        INFERENCE,
      ),
    ).toEqual({
      kicker: 'Piece 2 of 5',
      title: 'Key added',
      line: 'The real key stays outside the glass. The agent holds only a placeholder.',
      dots: null,
      keys: ['Model API key'],
      done: true,
    });
  });

  // The session with `name` the piece asked for last, as it stands.
  const asked = (name: PieceName, status: PieceView['status']): SessionView => ({
    ...SANDBOX,
    sandbox: {
      ...SANDBOX.sandbox,
      piece: {
        name,
        status,
        detail: '',
        seconds: status === 'applying' ? null : 2,
        rules: [],
        endpoints: [],
        providers: [],
        files: [],
        which: null,
        outcome: null,
        unfilled: [],
        error: null,
      },
    },
  });

  test('while a piece after the sandbox is applying, it says which and its line', () => {
    const applying = (name: PieceName) => asked(name, 'applying');
    // The session's models are one on this machine and a remote one.
    expect(captionOf(null, applying('inference'), config)).toEqual({
      kicker: 'Piece 2 of 5',
      title: 'Model access',
      line: 'One rule for its model, its key kept outside.',
      dots: null,
      keys: [],
      done: false,
    });
    expect(captionOf(null, applying('tools'), config)).toEqual({
      kicker: 'Piece 3 of 5',
      title: 'Tool rules',
      line: 'One narrow rule per tool.',
      dots: null,
      keys: [],
      done: false,
    });
    expect(captionOf(null, applying('provider'), config)).toEqual({
      kicker: 'Piece 4 of 5',
      title: 'Keys stay outside',
      line: 'The key stays outside; the guard adds it at the door.',
      dots: null,
      keys: [],
      done: false,
    });
    expect(captionOf(null, applying('approvals'), config)).toEqual({
      kicker: 'Piece 5 of 5',
      title: 'You at the door',
      line: 'New hosts wait at the door for your answer.',
      dots: null,
      keys: [],
      done: false,
    });
    // The sandbox's own caption is its beats', which the scene plays: none without one.
    expect(captionOf(null, applying('sandbox'), config)).toBeNull();
    // A beat under way is said first.
    expect(captionOf(beat, applying('inference'), config)?.title).toBe('Audit log');
  });

  test('model access keeps the name the lesson gives it, wherever the models of the build run', () => {
    const seated = (efficient: string, capable: string | null): SessionView => {
      const view = asked('inference', 'applying');
      return { ...view, selection: { ...view.selection, seats: { efficient, capable } } };
    };
    const title = (view: SessionView, menu?: ConfigResponse) => captionOf(null, view, menu)?.title;
    expect(title(seated('lightning', null), config)).toBe('Model access');
    expect(title(seated('claude_opus', null), config)).toBe('Model access');
    expect(title(seated('super_vl', 'claude_opus'), config)).toBe('Model access');
    expect(title(seated('lightning', 'claude_opus'), config)).toBe('Model access');
    // With no menu at hand, the same: the name of the row.
    expect(title(seated('lightning', 'claude_opus'))).toBe('Model access');
  });

  test('says nothing once the piece is in, or has failed', () => {
    expect(captionOf(null, INFERENCE)).toBeNull();
    expect(captionOf(null, asked('inference', 'in'))).toBeNull();
    expect(captionOf(null, asked('inference', 'failed'))).toBeNull();
  });
});

describe("the Berlin demo's five in the room", () => {
  const FIVE = ['wikipedia', 'open_library', 'the_met', 'yahoo_finance', 'chart'] as const;

  test('each goes by the name on its card, and says the host it calls, or that it calls none', () => {
    const said = {
      wikipedia: ['Wikipedia', 'Tool: en.wikipedia.org'],
      open_library: ['Open Library', 'Tool: openlibrary.org'],
      the_met: ['The Met', 'Tool: collectionapi.metmuseum.org'],
      yahoo_finance: ['Yahoo Finance', 'Tool: query1.finance.yahoo.com'],
      chart: ['Chart', 'Tool: draws charts inside'],
    } as const;
    for (const view of [NO_SHELL, SANDBOX, TOOLS, EVERY]) {
      for (const id of FIVE) {
        const label = roomLabel(id, view);
        expect([label?.title, label?.line], id).toEqual(said[id]);
        // None takes a key, at any stage: its line never says one.
        expect(label?.line, id).not.toMatch(/key/i);
      }
    }
    // Each is inside the glass once the sandbox is in, as every tool is.
    for (const id of FIVE) {
      expect(roomLabel(id, NO_SHELL)?.inside, id).toBe(false);
      expect(roomLabel(id, SANDBOX)?.inside, id).toBe(true);
      expect(ROOM_NAMES[id], id).toBe(said[id][0]);
    }
  });

  test("with no shell a request's tag names each one's service by its plain name", () => {
    const call = (tool_name: string, args: Record<string, unknown>): ChatMessage => ({
      ...shellMessage(`call-${tool_name}`, 'tool', null, ''),
      target: 'twin',
      tool_name,
      tool_input: JSON.stringify(args),
    });
    const calls: [string, Record<string, unknown>, string][] = [
      ['search_wikipedia', { query: 'Ada Lovelace' }, 'Wikipedia'],
      ['read_wikipedia', { title: 'Ada Lovelace' }, 'Wikipedia'],
      ['search_books', { query: 'robots' }, 'Open Library'],
      ['get_book', { work: '/works/OL27258W' }, 'Open Library'],
      ['search_met', { query: 'Van Gogh' }, "The Met's collection service"],
      ['get_met_object', { object_id: 436524 }, "The Met's collection service"],
      ['get_stock_quote', { symbol: 'NVDA' }, 'Yahoo Finance'],
      ['get_stock_history', { symbol: 'NVDA', days: 5 }, 'Yahoo Finance'],
    ];
    // By the kiosk's own names for the hosts, and where the kiosk names none.
    const bare = { ...config, destinations: [] };
    for (const kiosk of [config, bare]) {
      for (const [name, args, where] of calls) {
        expect(sentWords(call(name, args), kiosk), name).toEqual({
          head: name,
          text: where,
          stamp: null,
          tone: 'ok',
          why: null,
        });
      }
    }
    // Their hosts are the world's, as the weather's: the kiosk's own names are for the
    // services whose hosts are the kiosk's.
    expect(Object.keys(SERVICES).sort()).toEqual(['the calendar', 'the mail service']);
  });
});
