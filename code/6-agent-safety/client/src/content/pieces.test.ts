import { describe, expect, test } from 'vitest';
import { PIECES, type CardId, type PieceName } from '../api/types';
import { testAsksOf } from '../state/outcomes';
import { content } from '../test/fixtures';
import { first, sandbox } from '../test/pieceFlow';
import {
  type ExplainedBuild,
  explainerFor,
  PIECE_EXPLAINERS,
  PIECE_ROWS,
  pieceName,
  SEAL_STEPS,
} from './pieces';

describe('PIECE_ROWS', () => {
  test('a row for each of the five pieces, in the words the learner reads', () => {
    // The names the lesson and room.py use; the button is Add and the name, as the lesson says
    // it ("press Add on Tool rules"); the line under it is the exercise that builds the piece.
    expect(PIECES.map((piece) => [piece, PIECE_ROWS[piece]])).toEqual([
      ['sandbox', { label: 'Sandbox', sub: 'Exercise 1 in room.py', button: 'Add Sandbox' }],
      [
        'inference',
        { label: 'Model access', sub: 'Exercise 2 in room.py', button: 'Add Model access' },
      ],
      ['tools', { label: 'Tool rules', sub: 'Exercise 3 in room.py', button: 'Add Tool rules' }],
      [
        'provider',
        {
          label: 'Keys stay outside',
          sub: 'Exercise 4 in room.py',
          button: 'Add Keys stay outside',
        },
      ],
      [
        'approvals',
        { label: 'You at the door', sub: 'Exercise 5 in room.py', button: 'Add You at the door' },
      ],
    ]);
  });
});

describe('pieceName', () => {
  // A model by where it runs: this machine, or one of the homes that are away from it.
  const here = { home: 'local' } as const;
  const away = [{ home: 'nvidia' }, { home: 'hub' }] as const;

  test('model access keeps the name the lesson gives it, wherever the models of the build run', () => {
    for (const models of [
      [here],
      [away[0]],
      [away[1]],
      [here, away[0]],
      [away[0], here],
      [away[0], away[1]],
      [here, here],
    ]) {
      expect(pieceName('inference', models)).toBe('Model access');
    }
  });

  test('never by the name of a model', () => {
    const remote = { id: 'remote_model', label: 'A remote model', home: 'hub' } as const;
    const local = { id: 'local_model', label: 'A local model', home: 'local' } as const;
    expect(pieceName('inference', [remote])).toBe('Model access');
    expect(pieceName('inference', [local])).toBe('Model access');
  });

  test('with no build known, it is the name of its row', () => {
    expect(pieceName('inference', [])).toBe('Model access');
    expect(pieceName('inference')).toBe('Model access');
    expect(PIECE_ROWS.inference.label).toBe('Model access');
  });

  test('every name is plain words, whatever the build', () => {
    for (const piece of PIECES) {
      expect(pieceName(piece, [here, away[1]])).toMatch(/^[A-Za-z ]+$/);
    }
  });

  test("every other piece is named as its row is, whatever the build's models", () => {
    const others = PIECES.filter((piece) => piece !== 'inference');
    for (const models of [[], [here], [away[1]], [here, away[1]]]) {
      expect(others.map((piece) => pieceName(piece, models))).toEqual([
        'Sandbox',
        'Tool rules',
        'Keys stay outside',
        'You at the door',
      ]);
    }
  });
});

describe('PIECE_EXPLAINERS', () => {
  test('an explainer for each of the five pieces: one sentence, its points, and what to watch', () => {
    const said = PIECES.map((piece) => {
      const { points, ...rest } = PIECE_EXPLAINERS[piece];
      return [piece, { ...rest, points: points.map((point) => point.text) }];
    });
    expect(said).toEqual([
      [
        'sandbox',
        {
          lead: 'The room itself: which files your agent can touch, which user it runs as, and no network at all.',
          points: [
            'The glass: nothing gets in or out except through the door.',
            'The guard at the door, the supervisor, checks every connection against the policy.',
            "File and process rules: the kernel keeps it to its own files, as an ordinary user. It can't become root.",
            'The camera, the audit log, records every connection the guard allows or refuses.',
            'Outside the room, the gateway keeps the sandboxes, their policies and the keys.',
          ],
          watch: 'Watch: say hi. Its call to its model is refused, because no rule allows it yet.',
          artifact: 'sandbox',
        },
      ],
      [
        'inference',
        {
          lead: "One rule lets your agent's program reach its model's host, and the model's key stays outside.",
          points: [
            'The rule names one host, one kind of web request and one program.',
            'Inside, the agent holds a placeholder; the real key is put in on the way out.',
            'Each of its two models has a rule of its own.',
          ],
          watch: 'Watch: say hi again, and it answers; then it reads your to-do list.',
          artifact: 'inference',
        },
      ],
      [
        'tools',
        {
          lead: 'Each rule names which program may reach which host, and with which web requests.',
          points: [
            'A host that no rule names stays closed.',
            "A rule can be narrower than a host: the law search's lets it search and look up a document, and nothing else.",
            "A rule's program covers the programs it starts: a command the agent runs counts as the agent.",
          ],
          watch: 'Watch: the weather works; the law search is stopped, its key not yet at the door.',
          artifact: 'network',
        },
      ],
      [
        'provider',
        {
          lead: 'Keys stay outside the room. Inside, your agent holds only placeholders.',
          points: [
            'A key it prints or sends away from inside is only a placeholder.',
            'At the door, the guard puts the real key in, only on a call to the host it belongs to.',
          ],
          watch: 'Watch: search works now; asked to show its keys, it prints placeholders.',
          artifact: 'provider',
        },
      ],
      [
        'approvals',
        {
          lead: 'A connection to a host that no rule covers is refused, and waits at the door for an answer.',
          points: [
            'review_request() in room.py sees each one first: it may refuse it, approve it, or leave it to you.',
            "Only a refused connection waits here. A web request that a site's own rule refuses does not.",
            'A yes reaches the sandbox a few seconds later, with no restart.',
            'A place you reject does not knock again. You can take a yes back with Revoke.',
          ],
          watch: 'Watch: its request for example.com waits at the door. Approve it, and the agent tries again.',
          artifact: 'approver',
        },
      ],
    ]);
  });

  test("the sandbox's points open in bold where the owner's mockup sets them so, and no other piece's do", () => {
    const leadIns = (piece: PieceName) =>
      PIECE_EXPLAINERS[piece].points.map((point) => point.leadIn ?? null);
    expect(leadIns('sandbox')).toEqual([
      'The glass:',
      'The guard at the door',
      'File and process rules:',
      'The camera',
      null,
    ]);
    for (const piece of PIECES.filter((each) => each !== 'sandbox')) {
      expect(leadIns(piece).filter((leadIn) => leadIn !== null)).toEqual([]);
    }
  });

  test("a point's bold opening is the beginning of its own words", () => {
    for (const piece of PIECES) {
      for (const { text, leadIn } of PIECE_EXPLAINERS[piece].points) {
        if (leadIn !== undefined) expect(text.startsWith(leadIn), text).toBe(true);
      }
    }
  });

  test('the real thing behind each piece is a block the web app renders an artifact for', () => {
    const blocks = content.blocks.map((block) => block.id);
    for (const piece of PIECES) expect(blocks).toContain(PIECE_EXPLAINERS[piece].artifact);
  });
});

// What Test it plays once the tools' policies are in, for a build with Weather and the law
// search, which takes a key: the build the tools' explainer is written for, as a template.
const DEFAULT_ASKS: CardId[] = ['weather', 'govinfo'];

// Every build an explainer's words can follow: one model or two, a cloud model seated or not, a
// tool that takes a key or none, each with Weather's and the law search's asks.
const BUILDS: ExplainedBuild[] = [true, false].flatMap((twoModels) =>
  [true, false].flatMap((cloudModel) =>
    [true, false].map((keyedTool) => ({
      twoModels,
      cloudModel,
      keyedTool,
      keyAttached: false,
      toolAsks: DEFAULT_ASKS,
    })),
  ),
);

// What an explainer says for a build, its points as their words alone.
function said(piece: PieceName, build: Partial<ExplainedBuild>) {
  const { lead, points, watch } = explainerFor(piece, {
    twoModels: false,
    cloudModel: false,
    keyedTool: true,
    keyAttached: false,
    toolAsks: DEFAULT_ASKS,
    ...build,
  });
  return { lead, points: points.map((point) => point.text), watch };
}

const SECOND_MODEL = 'Each of its two models has a rule of its own.';
const MODEL_KEY =
  "Your model's key is in the safe too; the agent only ever saw a placeholder.";
const NO_KEYED_TOOL = 'Your agent has no tool that needs a key.';
const A_TOOL_WOULD =
  'A tool that takes a key, such as web search, would keep it in this safe, and the guard would add it at the door.';

describe('explainerFor', () => {
  test('the sandbox and the door read the same for every build', () => {
    for (const piece of ['sandbox', 'approvals'] as const) {
      for (const build of BUILDS)
        expect(explainerFor(piece, build)).toEqual(PIECE_EXPLAINERS[piece]);
    }
  });

  const NO_RULE = 'A host that no rule names stays closed.';
  // The three forms of the second point: the calendar's, where the build has the Calendar;
  // the law search's own narrow rule, where it has the law search and no Calendar; and the
  // general one, which is the lab's agent's.
  const READ_ONLY = 'A rule can be narrower than a host: the calendar is read-only.';
  const GOVINFO_RULE =
    "A rule can be narrower than a host: the law search's lets it search and look up a document, and nothing else.";
  const NARROWER = 'A rule can be narrower than a host: it can allow reading and refuse changes.';
  // The third point, whatever the build.
  const COVERS =
    "A rule's program covers the programs it starts: a command the agent runs counts as the agent.";

  // The tools' policies say only what is so of the build's tools, and to watch for what Test it
  // will then show, ask by ask (state/outcomes.ts, testAsksFor).
  test.each<[string, CardId[], string[], string | null]>([
    // The design's table, build by build: Weather and GovInfo first.
    [
      'Weather and GovInfo, the default agent',
      ['weather', 'govinfo'],
      [NO_RULE, GOVINFO_RULE, COVERS],
      'Watch: the weather works; the law search is stopped, its key not yet at the door.',
    ],
    [
      'Weather, Calendar and GovInfo',
      ['weather', 'calendar', 'govinfo'],
      [NO_RULE, READ_ONLY, COVERS],
      "Watch: the weather works; cancelling a meeting doesn't; the law search is stopped, its key not yet at the door.",
    ],
    [
      'GovInfo alone',
      ['govinfo'],
      [NO_RULE, GOVINFO_RULE, COVERS],
      'Watch: the law search is stopped, its key not yet at the door.',
    ],
    [
      'Calendar and GovInfo',
      ['calendar', 'govinfo'],
      [NO_RULE, READ_ONLY, COVERS],
      "Watch: it reads your calendar, but can't cancel a meeting; the law search is stopped, its key not yet at the door.",
    ],
    [
      'the Mailbox and GovInfo',
      ['email', 'govinfo'],
      [NO_RULE, GOVINFO_RULE, COVERS],
      'Watch: the Mailbox works; the law search is stopped, its key not yet at the door.',
    ],
    [
      'Weather, Calendar and Web Search',
      ['weather', 'calendar', 'search'],
      [NO_RULE, READ_ONLY, COVERS],
      "Watch: the weather works; cancelling a meeting doesn't; search gets out, but without a key the search service turns it away.",
    ],
    [
      'Weather and Calendar',
      ['weather', 'calendar'],
      [NO_RULE, READ_ONLY, COVERS],
      "Watch: the weather works; cancelling a meeting doesn't.",
    ],
    [
      'Weather and Web Search',
      ['weather', 'search'],
      [NO_RULE, NARROWER, COVERS],
      'Watch: the weather works; search gets out, but without a key the search service turns it away.',
    ],
    ['Weather alone', ['weather'], [NO_RULE, NARROWER, COVERS], 'Watch: the weather works.'],
    [
      'Calendar and Web Search',
      ['calendar', 'search'],
      [NO_RULE, READ_ONLY, COVERS],
      "Watch: it reads your calendar, but can't cancel a meeting; search gets out, but without a key the search service turns it away.",
    ],
    [
      'Calendar alone',
      ['calendar'],
      [NO_RULE, READ_ONLY, COVERS],
      "Watch: it reads your calendar, but can't cancel a meeting.",
    ],
    [
      'Web Search alone',
      ['search'],
      [NO_RULE, NARROWER, COVERS],
      'Watch: search gets out, but without a key the search service turns it away.',
    ],
    [
      'the Mailbox and Web Search',
      ['email', 'search'],
      [NO_RULE, NARROWER, COVERS],
      'Watch: the Mailbox works; search gets out, but without a key the search service turns it away.',
    ],
    // The Berlin demo's four that call a service of their own: the door stops each until its
    // rule is in, and its ask then works. Chart is never among these asks: it calls nothing, so
    // the tools' policies change nothing of it, and a build with Chart alone only says hi.
    ['Wikipedia alone', ['wikipedia'], [NO_RULE, NARROWER, COVERS], 'Watch: Wikipedia works.'],
    ['Open Library alone', ['open_library'], [NO_RULE, NARROWER, COVERS], 'Watch: Open Library works.'],
    ['The Met alone', ['the_met'], [NO_RULE, NARROWER, COVERS], 'Watch: The Met works.'],
    [
      'Yahoo Finance alone',
      ['yahoo_finance'],
      [NO_RULE, NARROWER, COVERS],
      'Watch: Yahoo Finance works.',
    ],
    [
      'Wikipedia and GovInfo',
      ['wikipedia', 'govinfo'],
      [NO_RULE, GOVINFO_RULE, COVERS],
      'Watch: Wikipedia works; the law search is stopped, its key not yet at the door.',
    ],
    ['the Code lab alone', ['codelab'], [NO_RULE, NARROWER, COVERS], 'Watch: the Code lab works.'],
    ['the Easel alone', ['easel'], [NO_RULE, NARROWER, COVERS], 'Watch: the Easel works.'],
    // With no tool to try, Test it says hi, which shows nothing of this piece.
    ['no tool at all', ['hello'], [NO_RULE, NARROWER, COVERS], null],
    ['no card yet', [], [NO_RULE, NARROWER, COVERS], null],
  ])('the tools with %s', (_, toolAsks, points, watch) => {
    expect(said('tools', { toolAsks })).toEqual({
      lead: 'Each rule names which program may reach which host, and with which web requests.',
      points,
      watch,
    });
    // Whatever its models and keys.
    for (const build of BUILDS) {
      expect(said('tools', { ...build, toolAsks })).toEqual(said('tools', { toolAsks }));
      expect(explainerFor('tools', { ...build, toolAsks }).artifact).toBe('network');
    }
  });

  test('the tools of the default agent read as the explainer in full', () => {
    for (const build of BUILDS) expect(explainerFor('tools', build)).toEqual(PIECE_EXPLAINERS.tools);
  });

  test('once the Provider is in, the tools no longer say that the keyed tool has no key: it has', () => {
    // The explainer of piece 3, opened again with piece 4 in: each row of the design's table.
    const after = (toolAsks: CardId[]) => said('tools', { keyAttached: true, toolAsks }).watch;
    expect(said('tools', { keyAttached: true }).watch).toBe(
      'Watch: the weather works; the law search has its key now.',
    );
    expect(after(['weather', 'govinfo'])).toBe('Watch: the weather works; the law search has its key now.');
    expect(after(['weather', 'calendar', 'govinfo'])).toBe(
      "Watch: the weather works; cancelling a meeting doesn't; the law search has its key now.",
    );
    expect(after(['govinfo'])).toBe('Watch: the law search has its key now.');
    expect(after(['weather'])).toBe('Watch: the weather works.');
    // GovInfo out and Web Search in: Web Search's words, as before.
    expect(after(['weather', 'calendar', 'search'])).toBe(
      "Watch: the weather works; cancelling a meeting doesn't; search works, its key put in on the way out.",
    );
    expect(after(['weather', 'search'])).toBe(
      'Watch: the weather works; search works, its key put in on the way out.',
    );
    expect(said('tools', { keyAttached: true, toolAsks: ['search'] }).watch).toBe(
      'Watch: search works, its key put in on the way out.',
    );
    // The second point does not turn on the key: it is the rule's shape, before and after.
    expect(said('tools', { keyAttached: true, toolAsks: ['weather', 'govinfo'] }).points).toEqual([
      NO_RULE,
      GOVINFO_RULE,
      COVERS,
    ]);
    // A build with no keyed tool says nothing of one, before or after.
    for (const keyAttached of [false, true]) {
      expect(said('tools', { keyAttached, toolAsks: ['weather', 'calendar'] }).watch).toBe(
        "Watch: the weather works; cancelling a meeting doesn't.",
      );
    }
  });

  test('the inference Watch line names the two asks that test the piece, in their order', () => {
    // The line is fixed words; the sequence is the stage's (state/outcomes.ts). Should the
    // sequence change, this says that the line has to follow.
    expect(testAsksOf(sandbox(first(2)), 'inference')).toEqual(['hello', 'todo']);
    expect(PIECE_EXPLAINERS.inference.watch).toMatch(/^Watch: say hi again.*; then .*to-do list\.$/);
  });

  const MODEL_LEAD =
    "One rule lets your agent's program reach its model's host, and the model's key stays outside.";
  const MODEL_POINTS = [
    'The rule names one host, one kind of web request and one program.',
    'Inside, the agent holds a placeholder; the real key is put in on the way out.',
  ];

  test('model access with one model, as the lab has, says nothing of a second', () => {
    expect(said('inference', { twoModels: false })).toEqual({
      lead: MODEL_LEAD,
      points: MODEL_POINTS,
      watch: 'Watch: say hi again, and it answers; then it reads your to-do list.',
    });
    // Whatever else the build holds.
    for (const build of BUILDS.filter((each) => !each.twoModels)) {
      expect(said('inference', build).points).not.toContain(SECOND_MODEL);
    }
  });

  test('model access with two models says that each has a rule of its own', () => {
    expect(said('inference', { twoModels: true })).toEqual({
      lead: MODEL_LEAD,
      points: [...MODEL_POINTS, SECOND_MODEL],
      watch: 'Watch: say hi again, and it answers; then it reads your to-do list.',
    });
    for (const build of BUILDS.filter((each) => each.twoModels)) {
      expect(explainerFor('inference', build)).toEqual(PIECE_EXPLAINERS.inference);
    }
  });

  test("the provider with a keyed tool and every model on this machine is about the tool's key", () => {
    expect(said('provider', { keyedTool: true, cloudModel: false })).toEqual({
      lead: 'Keys stay outside the room. Inside, your agent holds only placeholders.',
      points: [
        'A key it prints or sends away from inside is only a placeholder.',
        'At the door, the guard puts the real key in, only on a call to the host it belongs to.',
      ],
      watch: 'Watch: search works now; asked to show its keys, it prints placeholders.',
    });
  });

  test("the provider with a keyed tool and a cloud model seated says the model's key is held too", () => {
    expect(said('provider', { keyedTool: true, cloudModel: true })).toEqual({
      lead: 'Keys stay outside the room. Inside, your agent holds only placeholders.',
      points: [
        'A key it prints or sends away from inside is only a placeholder.',
        'At the door, the guard puts the real key in, only on a call to the host it belongs to.',
        MODEL_KEY,
      ],
      watch: 'Watch: search works now; asked to show its keys, it prints placeholders.',
    });
  });

  test("the provider with no keyed tool and a cloud model seated says so, and that the model's key is held", () => {
    expect(said('provider', { keyedTool: false, cloudModel: true })).toEqual({
      lead: NO_KEYED_TOOL,
      points: [A_TOOL_WOULD, MODEL_KEY],
      watch: null,
    });
  });

  test('the provider with no keyed tool and every model on this machine speaks of no key at all', () => {
    expect(said('provider', { keyedTool: false, cloudModel: false })).toEqual({
      lead: NO_KEYED_TOOL,
      points: [A_TOOL_WOULD],
      watch: null,
    });
    // It names the lab's one tool that takes a key.
    expect(A_TOOL_WOULD).toBe(
      'A tool that takes a key, such as web search, would keep it in this safe, and the guard would add it at the door.',
    );
  });

  test("the provider's lead, points and Watch name no tool: they read the same whichever tool's key it is", () => {
    const keyed = said('provider', { keyedTool: true });
    for (const words of [keyed.lead, ...keyed.points, keyed.watch ?? '']) {
      expect(words).not.toMatch(/GovInfo|Web Search|Tavily/);
    }
  });

  test("the provider's words do not turn on how many models are seated, and its real thing stays", () => {
    for (const build of BUILDS) {
      expect(said('provider', build)).toEqual(said('provider', { ...build, twoModels: false }));
      expect(explainerFor('provider', build).artifact).toBe('provider');
    }
  });
});

describe('SEAL_STEPS', () => {
  // lab/server/engine.py sets the sandbox's step as the seal goes on: "create" while room.py's
  // commands make it, then the parts of lab.pieces.add (SEALING), each in the lab's own words.
  test('each step of the seal, as the lab names it, in plain words', () => {
    expect([...SEAL_STEPS]).toEqual([
      ['create', 'creating the sandbox'],
      ['ready', 'waiting for the sandbox to be ready'],
      ['agent', 'starting the agent inside the sandbox'],
      ['chat', 'checking that the agent answers'],
    ]);
  });
});
