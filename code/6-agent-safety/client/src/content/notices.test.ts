import { describe, expect, test } from 'vitest';
import { ApiError } from '../api/client';
import { config } from '../test/fixtures';
import { placeOf } from './models';
import { BY_ASK, plainChange, plainNotice, plainRefusal, refusalKind, type RefusalKind } from './notices';

// A refusal of the web app's, as the page's call throws it: its status, its own words, and what
// was asked (the call's path under /api).
function refused(status: number, detail: string, asked?: string): ApiError {
  return new ApiError(status, detail, asked);
}

// The backend's own sentences, each as the file named beside it says it, word for word. Every
// line under test is set against one of these: a line that no sentence of the backend's can
// produce has no place in the table (the last test here holds that).
//
// shellblocks/server/app.py, RESETTING: what every call that would change the session hears
// from the moment a reset or a recovery is asked for, while the stage is still up to press.
const RESETTING = 'The kiosk is resetting; try again in a moment';
// routes.py, RESET_MEANWHILE, and app.py, add_piece.
const RESET_MEANWHILE = 'The kiosk was reset while this waited';
const RESET_UNDER_PIECE = 'The kiosk was reset while the piece went on';
// routes.py, _require: the phases that take the call, and the one the session is in.
const needs = (phases: string, now: string) =>
  `This needs the phase ${phases}, and the session is in ${now}`;
// routes.py, _require_live.
const takes = (target: string, live: string, now: string) =>
  `The ${target} takes messages in ${live}, and the session is in ${now}`;
// app.py, add_piece.
const pieceIn = (now: string) => `A piece goes on in act2.run, and the session is in ${now}`;
// shell.py, AlreadyDecided, and routes.py, approve, reject and revoke.
const ID = '097cc892-1332-4c1e-9d3a-51f0c2a7be10';
const DECIDED = `The draft rule ${ID} is already decided`;
const NO_CARD = `No card holds the draft rule ${ID}`;
const NO_APPROVAL = 'No approval of 10.0.0.5:7778 to revoke';
// shell.py: the three RuntimeErrors a decision can meet, each a 409.
const NO_SANDBOX_FOR_IT = 'there is no sealed sandbox to decide for';
const TORN_DOWN = 'the sandbox was torn down while the decision was being made';
const NO_RULE = "The sandbox's policy holds no rule approved for GitHub (raw.githubusercontent.com:443)";
// routes.py, _decide and _send; add_piece.
const GATEWAY_FAILED = 'The gateway did not take the decision: timed out';
const AGENT_FAILED = 'The agent did not take the message: connection refused';
const PIECE_FAILED = 'The tools piece failed: openshell policy set sb-e35a31a1 --workspace booth: exit 1';
// asyougo.py, check_piece.
const PIECE_BEING_ADDED = 'The inference policy is being added: wait for it';
const PIECE_IS_IN = 'The approver is in already';
const PIECE_OUT_OF_TURN = 'Add the inference policy before the provider';
// app.py, build_selection and add_piece; routes.py, chat, _sealed and the export.
const NO_MODEL = 'Pick a model first';
const NO_SANDBOX_FOR_A_PIECE = 'There is no sandbox to add a piece to';
const CARDS_ONLY =
  'The agent with no shell takes prompt cards only, until the presenter unlocks typing';
const NOT_RUNNING = 'The shell agent is not running';
const NO_SEALED_SANDBOX = 'There is no sealed sandbox';
const EXPORT_RUNNING = 'An export is running already';
const NO_SANDBOX_TO_EXPORT = 'There is no sealed sandbox to export';
const BUILD_CHANGED = 'The build changed since the seal: seal it again or reset';
const EVERY_PIECE = 'Add every piece before taking it home.';
// routes.py, _missing_provider, which ends with health's own words for the fix (keys_fix).
const NO_PROVIDER =
  'Web Search needs the tavily provider, which holds TAVILY_API_KEY, and the gateway has none. ' +
  'Put TAVILY_API_KEY in .env, then add or update its provider alone (docs/kiosk-operations.md, ' +
  '"On a gateway that other kiosks use"); the whole setup, uv run python ' +
  'scripts/setup_openshell.py, is for a gateway this kiosk has to itself';
// policy/menu.py and policy/generate.py: what a pick or a list of tools is refused with (422).
const TWO_AT_MOST = 'Two at most: take one out to swap.';
// What the web app said of two frontier models, when it kept them apart. It seats any two
// models now: nothing raises it, and the page no longer knows it.
const NO_FRONTIER_PAIR_ONCE =
  "Two frontier models can't share the seats: the efficient seat takes an open model.";
const NO_SUCH_MODEL = "No model 'gpt_9' on the menu.";
const UNKNOWN_TOOL = "unknown tool id 'warp'";
// app.py, NEEDS_KEY and UNREACHABLE: why a model cannot be picked, as its card says it, with
// no key and no service named.
const NEEDS_KEY = 'Needs its key on this kiosk';
const UNREACHABLE = "Can't reach it from this kiosk";
// What the web app said of each, when it named the key and the service: no longer its words,
// and not the page's to show.
const NAMED_ONCE = [
  'Needs the NVIDIA key on this kiosk',
  'Needs the Inference Hub key on this kiosk',
  "Can't reach NVIDIA endpoints from this kiosk",
  "Can't reach NVIDIA Inference Hub from this kiosk",
];
// routes.py, invalid_request: a body the web app could not read, by its field.
const NO_REASON = 'reason: say why the rule is rejected';
const LONG_REASON = 'reason: a reason is at most 200 characters';
const NO_MESSAGE = 'Type a message, or pick a card';
const NOT_ITS_CARD = "payroll is not one of this build's cards for the twin";
const BAD_BLOCKS = 'blocks: place all ten blocks, each one once, before sealing';
// clients.py, FORBIDDEN.
const FORBIDDEN = 'This kiosk is driven from its own screen.';

// What marks a sentence as written for someone other than a visitor: a phase of the session, by
// name or by the word; an id; a route, a path or an address; a variable, a file or a command;
// an error by its class; a field of a request's body; and the backend's words for things a
// visitor never met by that name. No line of the page's own may hold any.
const NOT_FOR_A_VISITOR: RegExp[] = [
  /\bact[123]\.[a-z]+\b|\bphase\b/,
  /\b[0-9a-f]{8}-[0-9a-f]{4}-|\b(?=[0-9a-f]*\d)(?=[0-9a-f]*[a-f])[0-9a-f]{8,}\b|\bsb-[0-9a-f]+\b/i,
  /(?:^|[\s("'`])\/\w[\w.-]*\/|https?:\/\/|\b\d{1,3}(?:\.\d{1,3}){3}\b|\w:\d{2,5}\b/,
  /\b[A-Z][A-Z0-9]*_[A-Z0-9_]+\b|\.env\b|\.(?:py|sh|ya?ml|json|toml)\b|\buv run\b|\bopenshell\b/,
  /\bHTTP \d{3}\b|\b[A-Z]\w+(?:Error|Exception)\b|\bTraceback\b|\bexit \d+\b|\bErrno\b/,
  /^[a-z_]+(?:\.[a-z0-9_]+)*: |\bInput should\b|\bField required\b/,
  /\b(?:approver|draft rule|gateway|session|twin|workspace|asyougo)\b/i,
];
const plain = (line: string) => !NOT_FOR_A_VISITOR.some((mark) => mark.test(line));

// The calls of the page's own controls, each by its path under /api.
const APPROVE = `/rules/${ID}/approve`;
const REJECT = `/rules/${ID}/reject`;
const ASKS = [
  '/start',
  '/act1/models',
  '/act1/tools',
  '/act1/build',
  '/act1/risks',
  '/act2/begin',
  '/act2/seal',
  '/act2/piece',
  '/chat',
  '/chat/stop',
  APPROVE,
  REJECT,
  '/approvals/revoke',
  '/act3/export',
  '/reset',
];

// The demo held the page's copies of its backend's sentences to that backend's source here,
// reading its files (server/app.py, policy/menu.py, server/routes.py, kiosk/health.py), and built
// the fixture above for a tool whose provider the gateway lacks from them, part by part. Those
// files are not in this client, and neither are those reads. What the page itself says of where
// a model runs is still held here.
describe('where a model runs, as the page says it', () => {
  test("where a model runs, as the menu's cards say it, is what the page says", () => {
    expect([placeOf({ home: 'local' }), placeOf({ home: 'nvidia' }), placeOf({ home: 'hub' })]).toEqual(
      ['On this machine', 'Remote', 'Remote'],
    );
    // The menu's three newest models are at the hub: each reads Remote, as Claude Opus does.
    for (const id of ['deepseek_flash', 'qwen_flash', 'qwen_27b', 'claude_opus']) {
      const model = config.models.find((each) => each.id === id)!;
      expect([id, model.home, placeOf(model)]).toEqual([id, 'hub', 'Remote']);
    }
  });
});

describe('refusalKind', () => {
  test.each<[string, number | null, string, RefusalKind]>([
    // The kiosk is resetting: the stage is still up, and nothing on it is what the press met.
    ['anything pressed while the kiosk resets', 409, RESETTING, 'resetting'],
    ['a start while the session is in its reset', 409, needs('idle', 'reset'), 'resetting'],
    // The sentence says it is done.
    ['a second yes at the door', 409, DECIDED, 'done'],
    ['a piece that is in', 409, PIECE_IS_IN, 'done'],
    // The session is past the phase that takes the call, or has not reached it.
    ['a start once the pass has begun', 409, needs('idle', 'act1.tools'), 'past'],
    ['a build pressed twice', 409, needs('act1.tools', 'act1.building'), 'past'],
    ['a decision once the take-home has the session', 409, needs('act2.run', 'act3.export'), 'past'],
    ['a message to the agent that has gone into the sandbox', 409, takes('twin', 'act1.unshielded', 'act2.build'), 'past'],
    ['a decision before the sandbox is up', 409, needs('act2.run', 'act2.sealing'), 'early'],
    ['a piece before the sandbox is up', 409, pieceIn('act2.sealing'), 'early'],
    ['a message before the sandbox takes any', 409, takes('shell', 'act2.run', 'act2.build'), 'early'],
    ['a take-home asked for before the sandbox', 409, needs('act2.run or act3.export', 'act2.build'), 'early'],
    // The sentence says to wait for what is under way.
    ['a piece while another goes in', 409, PIECE_BEING_ADDED, 'busy'],
    ['a second export', 409, EXPORT_RUNNING, 'busy'],
    // What the call was about is gone.
    ['a request that left the door', 404, NO_CARD, 'gone'],
    ['an approval that is not there to take back', 404, NO_APPROVAL, 'gone'],
    ['a rule the policy no longer holds', 409, NO_RULE, 'gone'],
    ['a call that waited over a reset', 409, RESET_MEANWHILE, 'gone'],
    ['a piece asked for over a reset', 409, RESET_UNDER_PIECE, 'gone'],
    ['a sandbox torn down under a decision', 409, TORN_DOWN, 'gone'],
    // A 409 that says none of that: turned away, and the page does not know why.
    ['a build with no model', 409, NO_MODEL, 'refused'],
    ['a piece out of its turn', 409, PIECE_OUT_OF_TURN, 'refused'],
    ['a typed message the agent with no shell does not take', 409, CARDS_ONLY, 'refused'],
    ['a decision with no sandbox', 409, NO_SANDBOX_FOR_IT, 'refused'],
    ['a take-home of another build', 409, BUILD_CHANGED, 'refused'],
    // The rest, by status alone.
    ['what the web app cannot read', 422, LONG_REASON, 'invalid'],
    ['a fault behind the web app', 502, GATEWAY_FAILED, 'failed'],
    ['a fault of the web app', 500, 'Internal Server Error', 'failed'],
    ['a device that may not drive the kiosk', 403, FORBIDDEN, 'barred'],
    ['no answer at all', null, 'Failed to fetch', 'silent'],
  ])('%s: %s "%s" is %s', (_, status, detail, kind) => {
    expect(refusalKind(status, detail)).toBe(kind);
  });
});

// Every line the page says of a refusal, each against the call, the status and the backend's
// sentence that brings it.
const LINES: [asked: string, status: number, sentence: string, line: string][] = [
  // The start.
  ['/start', 409, needs('idle', 'act1.tools'), 'The demo has already started.'],
  ['/start', 409, RESETTING, 'One moment: the kiosk is getting ready for you.'],
  // A change to the agent, when it is no line of the builder's own (plainChange).
  ['/act1/tools', 409, needs('act1.tools', 'act1.building'), 'Your agent is set: it takes no more changes.'],
  ['/act1/tools', 409, NO_PROVIDER, 'That cannot be added on this kiosk right now.'],
  ['/act1/models', 422, NO_SUCH_MODEL, 'That choice does not fit your agent. Try another.'],
  ['/act1/tools', 422, UNKNOWN_TOOL, 'That choice does not fit your agent. Try another.'],
  ['/act1/models', 409, RESET_MEANWHILE, 'That is no longer there: the demo has moved on.'],
  ['/act1/tools', 502, 'Bad Gateway', 'That change did not go through. Try again.'],
  // The build.
  ['/act1/build', 409, needs('act1.tools', 'act1.building'), 'Your agent has already been asked for.'],
  ['/act1/build', 409, NO_MODEL, 'Your agent needs a model first.'],
  ['/act1/build', 500, 'Internal Server Error', 'Your agent could not be built this time. Try again.'],
  // What can go wrong.
  ['/act1/risks', 409, needs('act1.unshielded', 'act1.building'), 'That step comes once your agent is built.'],
  ['/act1/risks', 409, needs('act1.unshielded', 'act2.build'), 'That step is already behind you.'],
  // The sandbox.
  ['/act2/begin', 409, needs('act1.unshielded', 'act2.build'), 'The sandbox has already been asked for.'],
  ['/act2/seal', 409, needs('act2.build', 'act2.sealing'), 'The sandbox has already been asked for.'],
  ['/act2/seal', 409, needs('act2.build', 'act1.unshielded'), 'Not yet: the step before this one has to finish first.'],
  ['/act2/seal', 409, NO_MODEL, 'Your agent needs a model first.'],
  ['/act2/seal', 422, BAD_BLOCKS, 'The kiosk could not take that.'],
  ['/act2/seal', 500, 'Internal Server Error', 'The sandbox was not added this time. Add it again.'],
  // A piece.
  ['/act2/piece', 409, PIECE_IS_IN, 'That piece is already in.'],
  ['/act2/piece', 409, PIECE_BEING_ADDED, 'One moment: a piece is still going in. Then add the next.'],
  ['/act2/piece', 409, PIECE_OUT_OF_TURN, 'Not yet: the pieces go in in order. Add the one before it first.'],
  ['/act2/piece', 409, pieceIn('act2.sealing'), 'That piece cannot go in yet: the sandbox comes first.'],
  ['/act2/piece', 409, pieceIn('act3.export'), 'That step is already behind you.'],
  ['/act2/piece', 409, NO_MODEL, 'Your agent needs a model first.'],
  ['/act2/piece', 409, NO_SANDBOX_FOR_A_PIECE, 'That cannot be done right now.'],
  ['/act2/piece', 409, RESET_UNDER_PIECE, 'The demo was reset before that piece went in.'],
  ['/act2/piece', 409, RESET_MEANWHILE, 'The demo was reset before that piece went in.'],
  ['/act2/piece', 502, PIECE_FAILED, 'Network policies for tools was not added this time. Try adding it again.'],
  ['/act2/piece', 500, 'Internal Server Error', 'That piece was not added this time. Try adding it again.'],
  // A message to the agent.
  ['/chat', 409, takes('shell', 'act2.run', 'act2.sealing'), 'Your agent is not ready to answer yet.'],
  ['/chat', 409, takes('twin', 'act1.unshielded', 'act2.build'), 'That agent no longer takes messages.'],
  ['/chat', 409, CARDS_ONLY, 'Your agent takes the suggested asks only for now.'],
  ['/chat', 409, NOT_RUNNING, 'That cannot be done right now.'],
  ['/chat', 422, NO_MESSAGE, 'Your agent cannot take that message. Try one of the suggested asks.'],
  ['/chat', 422, NOT_ITS_CARD, 'Your agent cannot take that message. Try one of the suggested asks.'],
  ['/chat', 502, AGENT_FAILED, 'Your agent did not get that message. Ask again.'],
  ['/chat', 500, 'Internal Server Error', 'Your agent did not get that message. Ask again.'],
  ['/chat/stop', 409, takes('shell', 'act2.run', 'act3.export'), 'That step is already behind you.'],
  // A decision at the door.
  [APPROVE, 409, DECIDED, 'That request was already decided.'],
  [REJECT, 409, DECIDED, 'That request was already decided.'],
  [APPROVE, 404, NO_CARD, 'That request is no longer waiting at the door.'],
  [APPROVE, 409, TORN_DOWN, 'That request is no longer waiting at the door.'],
  [APPROVE, 409, needs('act2.run', 'act3.export'), 'The door is not taking decisions right now.'],
  [APPROVE, 409, needs('act2.run', 'act2.sealing'), 'The door is not taking decisions right now.'],
  [APPROVE, 409, NO_SEALED_SANDBOX, 'The door is not taking decisions right now.'],
  [APPROVE, 409, NO_SANDBOX_FOR_IT, 'The door is not taking decisions right now.'],
  [REJECT, 422, NO_REASON, 'Say why in a few words, 200 characters at most.'],
  [REJECT, 422, LONG_REASON, 'Say why in a few words, 200 characters at most.'],
  [APPROVE, 502, GATEWAY_FAILED, 'Your decision did not go through this time. Try again.'],
  [REJECT, 500, 'Internal Server Error', 'Your decision did not go through this time. Try again.'],
  // An approval taken back.
  ['/approvals/revoke', 404, NO_APPROVAL, 'That rule is already out of the policy.'],
  ['/approvals/revoke', 409, NO_RULE, 'That rule is already out of the policy.'],
  ['/approvals/revoke', 409, TORN_DOWN, 'That rule is already out of the policy.'],
  ['/approvals/revoke', 409, needs('act2.run', 'act3.export'), 'The door is not taking decisions right now.'],
  ['/approvals/revoke', 409, needs('act2.run', 'act2.sealing'), 'The door is not taking decisions right now.'],
  ['/approvals/revoke', 409, NO_SEALED_SANDBOX, 'The door is not taking decisions right now.'],
  ['/approvals/revoke', 502, GATEWAY_FAILED, 'Your decision did not go through this time. Try again.'],
  ['/approvals/revoke', 500, 'Internal Server Error', 'That rule could not be taken back this time. Try again.'],
  // The take-home.
  ['/act3/export', 409, EXPORT_RUNNING, 'One moment: your repo is already being packed.'],
  ['/act3/export', 409, EVERY_PIECE, 'Add every piece first: then you can take it home.'],
  ['/act3/export', 409, needs('act2.run or act3.export', 'act2.build'), 'Not yet: the step before this one has to finish first.'],
  ['/act3/export', 409, NO_MODEL, 'Your agent needs a model first.'],
  ['/act3/export', 409, NO_SANDBOX_TO_EXPORT, 'That cannot be done right now.'],
  ['/act3/export', 409, BUILD_CHANGED, 'That cannot be done right now.'],
  ['/act3/export', 500, 'Internal Server Error', 'Your repo could not be packed this time. Try again.'],
  // The reset, asked for while a recovery is under way.
  ['/reset', 409, RESETTING, 'One moment: the kiosk is already resetting.'],
  ['/reset', 500, 'Internal Server Error', 'The reset did not go through. Press it again.'],
];

describe('plainRefusal', () => {
  test.each(LINES)('%s, %i "%s": %s', (asked, status, sentence, line) => {
    expect(plainRefusal(refused(status, sentence, asked))).toBe(line);
  });

  test('an agent with no model is told so in a line true of whatever was asked, which asks for no kind of model', () => {
    // app.py, build_selection: the build, the seal, a piece and the take-home all read the
    // agent's build, and each is refused in this sentence while the agent has no model.
    for (const asked of ['/act1/build', '/act2/seal', '/act2/piece', '/act3/export', undefined]) {
      const line = plainRefusal(refused(409, NO_MODEL, asked));
      expect(line, asked).toBe('Your agent needs a model first.');
      expect(line, asked).not.toMatch(/open|frontier|local/i);
      // Nothing of a build, which is one of the four.
      expect(line, asked).not.toMatch(/buil[dt]/);
    }
  });

  test('a press while the kiosk resets says so, whatever was pressed, and nothing of what the press was for', () => {
    // The reset tears the session down before the page hears of it: for those seconds the
    // stage is up, and a chip, a row, Approve, Revoke and Take it home all meet this sentence.
    const lines = Object.fromEntries(
      ASKS.map((asked) => [asked, plainRefusal(refused(409, RESETTING, asked))]),
    );
    expect(lines).toEqual({
      '/start': 'One moment: the kiosk is getting ready for you.',
      '/act1/models': 'One moment: the kiosk is resetting.',
      '/act1/tools': 'One moment: the kiosk is resetting.',
      '/act1/build': 'One moment: the kiosk is resetting.',
      '/act1/risks': 'One moment: the kiosk is resetting.',
      '/act2/begin': 'One moment: the kiosk is resetting.',
      '/act2/seal': 'One moment: the kiosk is resetting.',
      '/act2/piece': 'One moment: the kiosk is resetting.',
      '/chat': 'One moment: the kiosk is resetting.',
      '/chat/stop': 'One moment: the kiosk is resetting.',
      [APPROVE]: 'One moment: the kiosk is resetting.',
      [REJECT]: 'One moment: the kiosk is resetting.',
      '/approvals/revoke': 'One moment: the kiosk is resetting.',
      '/act3/export': 'One moment: the kiosk is resetting.',
      '/reset': 'One moment: the kiosk is already resetting.',
    });
    // With nothing known of what was asked, too.
    expect(plainRefusal(refused(409, RESETTING))).toBe('One moment: the kiosk is resetting.');
  });

  test('a decision the session has moved past was not decided, and a rule was not taken out', () => {
    // The stage leaves after Take it home, with the door's card on it for a moment more.
    const past = needs('act2.run', 'act3.export');
    for (const asked of [APPROVE, REJECT, '/approvals/revoke']) {
      const line = plainRefusal(refused(409, past, asked));
      expect(line, asked).toBe('The door is not taking decisions right now.');
      expect(line, asked).not.toMatch(/already/);
    }
  });

  test('a refusal with nothing known of what was asked is said by its kind alone', () => {
    expect(plainRefusal(refused(409, needs('act2.run', 'act2.sealing')))).toBe(
      'Not yet: the step before this one has to finish first.',
    );
    expect(plainRefusal(refused(409, needs('idle', 'act1.tools')))).toBe(
      'That step is already behind you.',
    );
    expect(plainRefusal(refused(404, NO_CARD))).toBe(
      'That is no longer there: the demo has moved on.',
    );
    expect(plainRefusal(refused(409, BUILD_CHANGED))).toBe('That cannot be done right now.');
    expect(plainRefusal(refused(422, BAD_BLOCKS))).toBe('The kiosk could not take that.');
    expect(plainRefusal(refused(502, 'Bad Gateway'))).toBe('That did not work this time. Try again.');
    expect(plainRefusal(refused(403, FORBIDDEN))).toBe('This screen may not drive the kiosk.');
    // A sentence that says it is done or under way, where no line says what: no more is claimed
    // than that the call was turned away.
    expect(plainRefusal(refused(409, DECIDED))).toBe('That cannot be done right now.');
    expect(plainRefusal(refused(409, EXPORT_RUNNING))).toBe('That cannot be done right now.');
    // No answer at all, and what is thrown that is no error.
    expect(plainRefusal(new TypeError('Failed to fetch'))).toBe(
      'The kiosk did not answer. Try again in a moment.',
    );
    expect(plainRefusal('boom')).toBe('The kiosk did not answer. Try again in a moment.');
  });

  test('no line holds an id, a phase, a route or an address, whatever the web app said', () => {
    const answers: [number, string][] = [
      ...LINES.map(([, status, sentence]): [number, string] => [status, sentence]),
      [409, RESETTING],
      [422, 'body.piece: Input should be one of inference, tools, provider, approvals'],
      [500, 'Traceback (most recent call last): File "/srv/app/shellblocks/server/routes.py"'],
    ];
    for (const asked of [undefined, ...ASKS, '/something/new']) {
      for (const [status, detail] of answers) {
        const line = plainRefusal(refused(status, detail, asked));
        expect(plain(line), `${asked} ${status}: ${line}`).toBe(true);
        expect(line, `${asked} ${status}`).toMatch(/^[A-Z].*[.]$/);
      }
    }
    expect(plain(plainRefusal(new TypeError('NetworkError when attempting to fetch resource.')))).toBe(
      true,
    );
  });

  test("the presenter's own calls say the web app's words: the presenter asked, and reads them", () => {
    expect(plainRefusal(refused(409, RESETTING, '/presenter/recover'))).toBe(RESETTING);
    expect(plainRefusal(refused(500, 'recover: exit 1', '/presenter/free-text'))).toBe(
      'recover: exit 1',
    );
  });

  test('every line an ask has of its own is brought by a sentence the backend sends', () => {
    // A line with no sentence behind it would be one the page can never say truly: the table
    // above is the only proof that it can.
    const brought = new Set(LINES.map(([, , , line]) => line));
    for (const [ask, lines] of Object.entries(BY_ASK)) {
      for (const [kind, line] of Object.entries(lines)) {
        expect(brought.has(line), `${ask}, ${kind}: ${line}`).toBe(true);
      }
    }
  });
});

describe('plainChange', () => {
  test("a pick refused in the screen's own words is the builder's line as it is", () => {
    // The seats' one rule, and why a model cannot be picked, as its card says it: written by
    // the backend for the screen.
    expect(plainChange(refused(422, TWO_AT_MOST, '/act1/models'))).toBe(TWO_AT_MOST);
    for (const words of [NEEDS_KEY, UNREACHABLE]) {
      expect(plainChange(refused(409, words, '/act1/models'))).toBe(words);
    }
  });

  test('the rule that kept two frontier models apart is the page\'s no longer: its sentence is not shown', () => {
    const line = plainChange(refused(422, NO_FRONTIER_PAIR_ONCE, '/act1/models'));
    expect(line).toBe('That choice does not fit your agent. Try another.');
    expect(line).not.toMatch(/frontier|open/i);
  });

  test('a sentence that names a key or a service is not shown: the page lists the two that name neither', () => {
    for (const words of NAMED_ONCE) {
      const line = plainChange(refused(409, words, '/act1/models'));
      expect(line, words).toBe('That cannot be added on this kiosk right now.');
      expect(plainNotice(words, 'warn'), words).toBe(
        'The kiosk ran into a small problem. You can carry on.',
      );
    }
  });

  test('any other refusal is said plainly, by its kind: no sentence of the backend passes unlisted', () => {
    const picks: [number, string, string, string][] = [
      [409, needs('act1.tools', 'act1.building'), '/act1/tools', 'Your agent is set: it takes no more changes.'],
      [409, NO_PROVIDER, '/act1/tools', 'That cannot be added on this kiosk right now.'],
      [409, RESETTING, '/act1/models', 'One moment: the kiosk is resetting.'],
      [409, RESET_MEANWHILE, '/act1/models', 'That is no longer there: the demo has moved on.'],
      [422, NO_SUCH_MODEL, '/act1/models', 'That choice does not fit your agent. Try another.'],
      [422, UNKNOWN_TOOL, '/act1/tools', 'That choice does not fit your agent. Try another.'],
      [422, 'tools.0: Input should be a valid string', '/act1/tools', 'That choice does not fit your agent. Try another.'],
      // A sentence that reads plainly and is none of the backend's for the screen.
      [409, 'The agent is already starting.', '/act1/tools', 'That cannot be added on this kiosk right now.'],
    ];
    for (const [status, sentence, asked, line] of picks) {
      expect(plainChange(refused(status, sentence, asked)), sentence).toBe(line);
    }
  });
});

describe('plainNotice', () => {
  test('each notice the backend sends is said plainly', () => {
    const notices: [string, string][] = [
      [PIECE_FAILED, 'Network policies for tools was not added this time. Try adding it again.'],
      ['The approvals piece failed: no gateway', 'You decide at the door was not added this time. Try adding it again.'],
      ['The warp piece failed: no', 'That piece was not added this time. Try adding it again.'],
      ['Sealed in 31.0 s, over the 30 s budget', 'The sandbox took longer than usual to go in.'],
      ['No request came to the door for GitHub (raw.githubusercontent.com:443); the agent stopped there.', 'Your agent was stopped at the door, but its request did not show up. Ask it again.'],
      ['The pending rules could not be read: gateway unreachable', 'The door could not be checked for requests just now.'],
      ['The agent could not start on this machine: port 2024 is taken', 'Your agent could not start this time. Build it again.'],
      ["The to-do list could not be left in the agent's home: [Errno 13] Permission denied", "Your agent's to-do list is missing, so it may not find it."],
      ["The company records could not be left in the agent's home: [Errno 2] No such file", 'The records that Delete records goes after are missing.'],
      ["The company records could not be put back in the agent's home: the home took longer than 5 s", 'The records that Delete records goes after could not be put back.'],
      ["The company records could not be put back in the agent's home: [Errno 13] Permission denied: '/home/shellblocks-twin/company-records'", 'The records that Delete records goes after could not be put back.'],
      ["The gateway's providers could not be listed: exit 1", 'The kiosk could not check its keys just now.'],
      ['The provider tavily-shellblocks could not be detached, so its tool works before the provider piece: exit 1', "A tool's key could not be taken out, so that tool works before the API Provider for Tools piece is in."],
      ["GitHub didn't take the repo, so the take-home falls back to a zip from this kiosk: 401", 'GitHub did not take your repo, so you get it as a download from this kiosk.'],
      ['The picture could not be read from the sandbox: /sandbox/chart.svg', 'A picture your agent made could not be shown.'],
      [AGENT_FAILED, 'Your agent did not get that message. Ask again.'],
      [GATEWAY_FAILED, 'Your decision did not go through this time. Try again.'],
      ['The seal failed at its create step: no image nvcr.io/shellblocks:0.4', 'The sandbox was not added this time. Add it again.'],
      ['Switchyard refused the routes: no route for claude_opus', 'The sandbox was not added this time. Add it again.'],
    ];
    for (const [raw, line] of notices) {
      expect(plainNotice(raw, 'error'), raw).toBe(line);
      expect(plain(line), line).toBe(true);
    }
  });

  test('a reload the sandbox did not report is slow to load a change, a rule approved or one taken back', () => {
    // shell.py sends the one sentence after an approval and after a revoke.
    const line = plainNotice('The sandbox did not report the policy reload', 'warn');
    expect(line).toBe('The sandbox was slow to load the change. Give it a moment.');
    expect(line).not.toMatch(/new rule/);
  });

  test("what a teardown could not do is told to whoever runs the booth, in a line true on any screen", () => {
    // A reset tells these in the next session, on its builder, where nobody has anything
    // to try again; a seal that failed tells them on the stage (shell.py, teardown and its
    // _attempt; app.py, _reset_now).
    const left = [
      'Could not delete the sandbox sb-e35a31a1: gateway unreachable',
      "Could not stop the agent's run: timed out",
      'Could not stop the OpenShell processes: [Errno 3] No such process',
      'Could not stop the port forward: exit 1',
      'The rules poller had stopped: gateway unreachable',
      'The sandbox sb-e35a31a1 was still being created when the teardown stopped waiting for it, so it may be left behind',
      'The sandbox sb-e35a31a1 could not be created: exit 1',
      'The agent on this machine could not be stopped: it still answers on port 2024',
    ];
    for (const raw of left) {
      const line = plainNotice(raw, 'error');
      expect(line, raw).toBe(
        'The kiosk reported a problem while cleaning up. A presenter can check its health.',
      );
      expect(line, raw).not.toMatch(/Try again|Reset demo/);
      // True of each: a poller that had stopped and a sandbox that was never created are no
      // clean-up that fell short.
      expect(line, raw).not.toMatch(/could not clean up/);
    }
  });

  test('the two notices written for the screen are shown as they are, and no other', () => {
    // The warning a minute before the kiosk resets itself, which is for whoever stands at it;
    // and why a model cannot be used, as its card says it, which a seal that finds it so sends.
    for (const text of ['Resetting in 60 s unless someone continues', NEEDS_KEY, UNREACHABLE]) {
      expect(plainNotice(text, 'warn'), text).toBe(text);
    }
  });

  test('any other is one plain line, by how grave it is, though it reads plainly itself', () => {
    const unlisted = [
      // A task of the web app's that failed, by its name (app.py, _finished).
      'The approver failed: gateway unreachable at 127.0.0.1:8080',
      'The seal failed',
      // Sentences that hold nothing a visitor has not met, and are still not the page's.
      'The kiosk had a hiccup and carried on',
      'Sealed in 4.2 s',
    ];
    for (const raw of unlisted) {
      expect(plainNotice(raw, 'error'), raw).toBe(
        'Something went wrong on the kiosk. Try again, or press Reset demo.',
      );
      expect(plainNotice(raw, 'warn'), raw).toBe(
        'The kiosk ran into a small problem. You can carry on.',
      );
      expect(plainNotice(raw, 'info'), raw).toBe(
        'The kiosk ran into a small problem. You can carry on.',
      );
    }
  });
});
