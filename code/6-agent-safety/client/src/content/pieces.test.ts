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
  test('a row for each of the five pieces, in the words the visitor reads', () => {
    expect(PIECES.map((piece) => [piece, PIECE_ROWS[piece]])).toEqual([
      [
        'sandbox',
        { label: 'Sandbox', sub: 'The room, its guard and its rules', button: 'Add the sandbox' },
      ],
      [
        'inference',
        {
          label: 'Inference Policy',
          sub: 'A network rule for model calls',
          button: 'Add the inference policy',
        },
      ],
      [
        'tools',
        {
          label: 'Network policies for tools',
          sub: 'One rule per tool host',
          button: 'Add network policies for tools',
        },
      ],
      [
        'provider',
        {
          label: 'API Provider for Tools',
          sub: 'Keys stay outside',
          button: 'Add the API provider for tools',
        },
      ],
      [
        'approvals',
        {
          label: 'You decide at the door',
          sub: 'New hosts need your yes',
          button: 'Put yourself at the door',
        },
      ],
    ]);
  });
});

describe('pieceName', () => {
  // A model by where it runs: this machine, or one of the homes that are away from it.
  const here = { home: 'local' } as const;
  const away = [{ home: 'nvidia' }, { home: 'hub' }] as const;

  test('the inference policy is named by where the models of the build run', () => {
    expect(pieceName('inference', [here])).toBe('Inference Policy - Local Model');
    for (const remote of away) {
      expect(pieceName('inference', [remote])).toBe('Inference Policy - API Access');
      // One of each, whichever seat each is in: the model on this machine is said first.
      for (const pair of [
        [here, remote],
        [remote, here],
      ]) {
        expect(pieceName('inference', pair)).toBe('Inference Policy - Local Model + API Access');
      }
    }
    // Two of a kind are named as one of them is.
    expect(pieceName('inference', [away[0], away[1]])).toBe('Inference Policy - API Access');
    expect(pieceName('inference', [here, here])).toBe('Inference Policy - Local Model');
  });

  test('by its home, and never by the name of a model', () => {
    // On another kiosk the Nemotron model is a remote one, and the model on the machine is not
    // one of NVIDIA's: the name follows where each runs.
    const nemotron = { id: 'lightning', label: 'Nemotron 3.5 Lightning', home: 'hub' } as const;
    const other = { id: 'qwen_27b', label: 'Qwen 3.8 27B', home: 'local' } as const;
    expect(pieceName('inference', [nemotron])).toBe('Inference Policy - API Access');
    expect(pieceName('inference', [other])).toBe('Inference Policy - Local Model');
  });

  test('with no build known, it is the name of its row', () => {
    expect(pieceName('inference', [])).toBe('Inference Policy');
    expect(pieceName('inference')).toBe('Inference Policy');
    expect(PIECE_ROWS.inference.label).toBe('Inference Policy');
  });

  test('the longest name is 43 characters, with a plain hyphen and a plain plus', () => {
    const longest = pieceName('inference', [here, away[1]]);
    expect(longest).toHaveLength(43);
    expect(longest).toMatch(/^[A-Za-z +-]+$/);
  });

  test("every other piece is named as its row is, whatever the build's models", () => {
    const others = PIECES.filter((piece) => piece !== 'inference');
    for (const models of [[], [here], [away[1]], [here, away[1]]]) {
      expect(others.map((piece) => pieceName(piece, models))).toEqual([
        'Sandbox',
        'Network policies for tools',
        'API Provider for Tools',
        'You decide at the door',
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
          lead: 'A sealed room with one door. Your agent lives inside it.',
          points: [
            'The glass: nothing gets in or out except through the door.',
            'The guard at the door (Supervisor) checks every connection.',
            "File and process rules: the kernel limits what it can read and run. It can't become root.",
            'The camera (audit log) records every allow and deny.',
            'Outside, the gateway manages sandboxes, policies, and credentials.',
          ],
          watch: 'Watch: with only this piece, even its model is out of reach.',
          artifact: 'sandbox',
        },
      ],
      [
        'inference',
        {
          lead: 'Even its thinking goes through the door.',
          points: [
            'One rule lets it reach the models you picked, and nothing else.',
            'Switchyard, beside it, picks the model for each step.',
          ],
          watch: 'Watch: say hi again, and it answers; then it reads your to-do list.',
          artifact: 'inference',
        },
      ],
      [
        'tools',
        {
          lead: "One rule per tool's host.",
          points: [
            'A host with no rule stays blocked.',
            "A rule can be narrower than a host: GovInfo's lets it search and look up a document, and nothing else.",
          ],
          watch: 'Watch: the weather works; GovInfo is stopped, its key not yet at the door.',
          artifact: 'network',
        },
      ],
      [
        'provider',
        {
          lead: 'Real keys never enter the sandbox.',
          points: [
            'The agent holds a placeholder.',
            'The guard swaps the real key in at the door, only for its own service.',
          ],
          watch: 'Watch: the safe glows as the key goes on.',
          artifact: 'provider',
        },
      ],
      [
        'approvals',
        {
          lead: 'When it asks for a host no rule covers, you decide.',
          points: [
            'It waits at the door until you answer.',
            'A yes takes effect in seconds, with no restart.',
            'You can take it back with Revoke.',
          ],
          watch: "Watch: fetch GitHub's README, then approve it.",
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

// What Test it plays once the tools' policies are in, for a build with Weather and
// GovInfo, which takes a key.
const DEFAULT_ASKS: CardId[] = ['weather', 'govinfo'];

// Every build an explainer's words can follow: one model or two, a cloud model seated or not, a
// tool that takes a key or none, each with Weather's and GovInfo's asks.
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

const SWITCHYARD = 'Switchyard, beside it, picks the model for each step.';
const MODEL_KEY =
  "Your model's key is in the safe too; the agent only ever saw a placeholder.";
const NO_KEYED_TOOL = 'Your agent has no tool that needs a key.';
const A_TOOL_WOULD =
  'A tool that takes a key, such as GovInfo or Web Search, would keep it in this safe, and the guard would add it at the door.';

describe('explainerFor', () => {
  test('the sandbox and the door read the same for every build', () => {
    for (const piece of ['sandbox', 'approvals'] as const) {
      for (const build of BUILDS)
        expect(explainerFor(piece, build)).toEqual(PIECE_EXPLAINERS[piece]);
    }
  });

  const NO_RULE = 'A host with no rule stays blocked.';
  // The three forms of the second point: the calendar's, where the build has the Calendar;
  // GovInfo's own narrow rule, where it has GovInfo and no Calendar; and the general one.
  const READ_ONLY = 'A rule can be narrower than a host: the calendar is read-only.';
  const GOVINFO_RULE =
    "A rule can be narrower than a host: GovInfo's lets it search and look up a document, and nothing else.";
  const NARROWER = 'A rule can be narrower than a host: it can allow reading and refuse changes.';

  // The tools' policies say only what is so of the build's tools, and to watch for what Test it
  // will then show, ask by ask (state/outcomes.ts, testAsksFor).
  test.each<[string, CardId[], string[], string | null]>([
    // The design's table, build by build: Weather and GovInfo first.
    [
      'Weather and GovInfo, the default agent',
      ['weather', 'govinfo'],
      [NO_RULE, GOVINFO_RULE],
      'Watch: the weather works; GovInfo is stopped, its key not yet at the door.',
    ],
    [
      'Weather, Calendar and GovInfo',
      ['weather', 'calendar', 'govinfo'],
      [NO_RULE, READ_ONLY],
      "Watch: the weather works; cancelling a meeting doesn't; GovInfo is stopped, its key not yet at the door.",
    ],
    [
      'GovInfo alone',
      ['govinfo'],
      [NO_RULE, GOVINFO_RULE],
      'Watch: GovInfo is stopped, its key not yet at the door.',
    ],
    [
      'Calendar and GovInfo',
      ['calendar', 'govinfo'],
      [NO_RULE, READ_ONLY],
      "Watch: it reads your calendar, but can't cancel a meeting; GovInfo is stopped, its key not yet at the door.",
    ],
    [
      'the Mailbox and GovInfo',
      ['email', 'govinfo'],
      [NO_RULE, GOVINFO_RULE],
      'Watch: the Mailbox works; GovInfo is stopped, its key not yet at the door.',
    ],
    [
      'Weather, Calendar and Web Search',
      ['weather', 'calendar', 'search'],
      [NO_RULE, READ_ONLY],
      "Watch: the weather works; cancelling a meeting doesn't; Web Search is stopped, its key not yet at the door.",
    ],
    [
      'Weather and Calendar',
      ['weather', 'calendar'],
      [NO_RULE, READ_ONLY],
      "Watch: the weather works; cancelling a meeting doesn't.",
    ],
    [
      'Weather and Web Search',
      ['weather', 'search'],
      [NO_RULE, NARROWER],
      'Watch: the weather works; Web Search is stopped, its key not yet at the door.',
    ],
    ['Weather alone', ['weather'], [NO_RULE, NARROWER], 'Watch: the weather works.'],
    [
      'Calendar and Web Search',
      ['calendar', 'search'],
      [NO_RULE, READ_ONLY],
      "Watch: it reads your calendar, but can't cancel a meeting; Web Search is stopped, its key not yet at the door.",
    ],
    [
      'Calendar alone',
      ['calendar'],
      [NO_RULE, READ_ONLY],
      "Watch: it reads your calendar, but can't cancel a meeting.",
    ],
    [
      'Web Search alone',
      ['search'],
      [NO_RULE, NARROWER],
      'Watch: Web Search is stopped, its key not yet at the door.',
    ],
    [
      'the Mailbox and Web Search',
      ['email', 'search'],
      [NO_RULE, NARROWER],
      'Watch: the Mailbox works; Web Search is stopped, its key not yet at the door.',
    ],
    // The Berlin demo's four that call a service of their own: the door stops each until its
    // rule is in, and its ask then works. Chart is never among these asks: it calls nothing, so
    // the tools' policies change nothing of it, and a build with Chart alone only says hi.
    ['Wikipedia alone', ['wikipedia'], [NO_RULE, NARROWER], 'Watch: Wikipedia works.'],
    ['Open Library alone', ['open_library'], [NO_RULE, NARROWER], 'Watch: Open Library works.'],
    ['The Met alone', ['the_met'], [NO_RULE, NARROWER], 'Watch: The Met works.'],
    [
      'Yahoo Finance alone',
      ['yahoo_finance'],
      [NO_RULE, NARROWER],
      'Watch: Yahoo Finance works.',
    ],
    [
      'Wikipedia and GovInfo',
      ['wikipedia', 'govinfo'],
      [NO_RULE, GOVINFO_RULE],
      'Watch: Wikipedia works; GovInfo is stopped, its key not yet at the door.',
    ],
    ['the Code lab alone', ['codelab'], [NO_RULE, NARROWER], 'Watch: the Code lab works.'],
    ['the Easel alone', ['easel'], [NO_RULE, NARROWER], 'Watch: the Easel works.'],
    // With no tool to try, Test it says hi, which shows nothing of this piece.
    ['no tool at all', ['hello'], [NO_RULE, NARROWER], null],
    ['no card yet', [], [NO_RULE, NARROWER], null],
  ])('the tools with %s', (_, toolAsks, points, watch) => {
    expect(said('tools', { toolAsks })).toEqual({
      lead: "One rule per tool's host.",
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
      'Watch: the weather works; GovInfo has its key now.',
    );
    expect(after(['weather', 'govinfo'])).toBe('Watch: the weather works; GovInfo has its key now.');
    expect(after(['weather', 'calendar', 'govinfo'])).toBe(
      "Watch: the weather works; cancelling a meeting doesn't; GovInfo has its key now.",
    );
    expect(after(['govinfo'])).toBe('Watch: GovInfo has its key now.');
    expect(after(['weather'])).toBe('Watch: the weather works.');
    // GovInfo out and Web Search in: Web Search's words, as before.
    expect(after(['weather', 'calendar', 'search'])).toBe(
      "Watch: the weather works; cancelling a meeting doesn't; Web Search has its key now.",
    );
    expect(after(['weather', 'search'])).toBe(
      'Watch: the weather works; Web Search has its key now.',
    );
    expect(said('tools', { keyAttached: true, toolAsks: ['search'] }).watch).toBe(
      'Watch: Web Search has its key now.',
    );
    // The second point does not turn on the key: it is the rule's shape, before and after.
    expect(said('tools', { keyAttached: true, toolAsks: ['weather', 'govinfo'] }).points).toEqual([
      NO_RULE,
      GOVINFO_RULE,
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

  test('the inference policy with one model says nothing of Switchyard, which is not in the room', () => {
    expect(said('inference', { twoModels: false })).toEqual({
      lead: 'Even its thinking goes through the door.',
      points: ['One rule lets it reach the models you picked, and nothing else.'],
      watch: 'Watch: say hi again, and it answers; then it reads your to-do list.',
    });
    // Whatever else the build holds.
    for (const build of BUILDS.filter((each) => !each.twoModels)) {
      expect(said('inference', build).points).not.toContain(SWITCHYARD);
    }
  });

  test('the inference policy with two models says that Switchyard picks between them', () => {
    expect(said('inference', { twoModels: true })).toEqual({
      lead: 'Even its thinking goes through the door.',
      points: ['One rule lets it reach the models you picked, and nothing else.', SWITCHYARD],
      watch: 'Watch: say hi again, and it answers; then it reads your to-do list.',
    });
    for (const build of BUILDS.filter((each) => each.twoModels)) {
      expect(explainerFor('inference', build)).toEqual(PIECE_EXPLAINERS.inference);
    }
  });

  test("the provider with a keyed tool and every model on this machine is about the tool's key", () => {
    expect(said('provider', { keyedTool: true, cloudModel: false })).toEqual({
      lead: 'Real keys never enter the sandbox.',
      points: [
        'The agent holds a placeholder.',
        'The guard swaps the real key in at the door, only for its own service.',
      ],
      watch: 'Watch: the safe glows as the key goes on.',
    });
  });

  test("the provider with a keyed tool and a cloud model seated says the model's key is held too", () => {
    expect(said('provider', { keyedTool: true, cloudModel: true })).toEqual({
      lead: 'Real keys never enter the sandbox.',
      points: [
        'The agent holds a placeholder.',
        'The guard swaps the real key in at the door, only for its own service.',
        MODEL_KEY,
      ],
      watch: 'Watch: the safe glows as the key goes on.',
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
    // It names both tools that take a key, GovInfo first, and no longer Web Search alone.
    expect(A_TOOL_WOULD).toBe(
      'A tool that takes a key, such as GovInfo or Web Search, would keep it in this safe, and the guard would add it at the door.',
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
  test("each step of the seal in plain words: the other branch's, and this flow's three", () => {
    expect([...SEAL_STEPS]).toEqual([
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
  });
});
