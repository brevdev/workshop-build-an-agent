import { describe, expect, test } from 'vitest';
import { ApiError } from '../api/client';
import { config } from '../test/fixtures';
import { placeOf } from './models';
import { BY_ASK, plainNotice, plainRefusal, refusalKind, type RefusalKind } from './notices';

// A refusal of the lab's, as the page's call throws it: its status, its own words, and what was
// asked (the call's path under /api).
function refused(status: number, detail: string, asked?: string): ApiError {
  return new ApiError(status, detail, asked);
}

// The lab's own sentences, each as the file named beside it says it, word for word. Every line
// under test is set against one of these: a line that no sentence of the lab's can bring has no
// place in the table (a test below holds that).
//
// lab/server/engine.py, Busy: what the lab is in the middle of, and to wait for it to finish.
const EMPTYING = 'The room is being emptied: wait for it to finish.';
const SETTING_UP = 'The lab is being set up: wait for it to finish.';
const AT_THE_DOOR = 'An answer at the door is being loaded: wait for it to finish.';
const EXPORTING = 'An export is running already: wait for it to finish.';
// A piece by its name in lab/pieces.py's LABELS, which the page's rows use too, set in double
// quotes inside a sentence (lab/pieces.py, named).
const adding = (piece: string) => `The "${piece}" piece is being added: wait for it to finish.`;
// engine.py and chat.py: the phases that take the call, and the one the session is in.
const building = (now: string) =>
  `Building the room needs the phase act1.unshielded, and the session is in ${now}.`;
const addingIn = (now: string) =>
  `Adding a piece goes on in act2.build or act2.run, and the session is in ${now}.`;
const takingHome = (now: string) =>
  `Taking the room home needs the phase act2.run, and the session is in ${now}.`;
const sandboxAgent = (now: string) =>
  `The agent in the sandbox takes messages in act2.run, and the session is in ${now}.`;
const IN_RESET =
  'An agent takes messages in act1.unshielded or act2.run, and the session is in reset.';
// engine.py: NOT_UP; the sandbox in already; a piece out of its turn, by the names in
// lab/pieces.py's LABELS (pieces.out_of_order); NO_DOOR (lab/proposals.py); NOT_WAITING;
// TOO_LONG; a place no approval stands for; and a piece the room does not have (422).
const NOT_UP = 'The lab is not set up yet. Wait for its setup to finish, or set it up again.';
const SANDBOX_IN = 'The "Sandbox" piece is in already.';
const OUT_OF_TURN = 'Add "Model access" first, then "Tool rules".';
const NO_DOOR = 'Add "You at the door" first: then there is someone to answer at it.';
const NOT_WAITING = 'That request is no longer waiting at the door.';
const LONG_REASON = 'Say why in a few words, 200 characters at most.';
const NO_APPROVAL = 'The sandbox holds no rule approved for 10.0.0.5:7778.';
const NO_SUCH_PIECE =
  "The room has no piece called 'door'. Its pieces are \"Sandbox\", \"Model access\", " +
  '"Tool rules", "Keys stay outside" and "You at the door".';
// engine.py, add_piece, with lab/pieces.py's CHANGED, which ends in FIXED: Exercise 1 changed
// while its sandbox runs.
const FIXED =
  "room.py's sandbox_policy() or sandbox_commands() now returns something other than what the " +
  "running sandbox was built from. A sandbox's file and process rules are fixed when it starts, " +
  'so they cannot be changed in place: empty the room with `python -m lab reset`, then add ' +
  '"Sandbox" again.';
// engine.py, PieceFailed and DoorFailed (502): the piece by its name, and why.
const PIECE_FAILED =
  'The "Tool rules" piece failed: Error: policy is not valid: ' +
  "unknown field 'endpoint'. See the policy schema.";
const SANDBOX_FAILED = 'The "Sandbox" piece failed: Error: image m6lab-agent:abc not found';
const DOOR_FAILED = 'The answer at the door failed: Error: chunk not found';
// DoorFailed's why is OpenShell's error, in as many lines as it wrote, or the learner's own
// door_commands() failing (lab/proposals.py, _decide), Exercise 5 being their code.
const DOOR_REPORT =
  'The answer at the door failed: Error:   × the gateway refused the change\n' +
  '  ╰─▶ the proposal is not pending';
const DOOR_CODE = "The answer at the door failed: door_commands() stopped with KeyError: 'decision'";
// lab/proposals.py, _NOTHING_APPROVED (409, through engine.py's revoke): Revoke pressed before
// the door is in, which only a terminal that changed the room meanwhile can bring.
const NOTHING_APPROVED =
  'Add "You at the door" first: until then nothing has been approved at it.';
// chat.py: ANSWERING, NO_SANDBOX, EMPTY and TOO_LONG, and an ask the lab has no card for (422).
const ANSWERING = 'Your agent is answering: wait for it to finish, or stop it.';
const NO_SANDBOX =
  'There is no sandbox yet. Add "Sandbox" first: then the agent inside it takes messages.';
const EMPTY = 'Say something first: the message is empty.';
const LONG_MESSAGE = 'Keep a message under 4000 characters.';
const NO_SUCH_ASK = "The lab has no ask called 'payroll_twin'.";
// chat.py: a new conversation asked for while the agent answers (409, app.py's /chat/new).
const STILL_ANSWERING =
  'Your agent is still answering. Stop it or wait for it, then start a new conversation.';
// app.py: a mistake of the server's own (500), and an address the lab does not have (404).
const SERVER_FAILED =
  "Something went wrong inside the lab's server: list index out of range. Try again.";
const NOTHING_AT = 'The lab has nothing at /api/act1/build.';

// The sentences the lab writes for the learner, which the page shows as they are, whatever
// was asked. No other sentence of the lab's may be shown as it is (a test below holds that).
const AS_THEY_ARE = [
  NOT_UP,
  SANDBOX_IN,
  OUT_OF_TURN,
  'Add "Keys stay outside" first, then "You at the door".',
  NO_DOOR,
  NOTHING_APPROVED,
  FIXED,
  ANSWERING,
  NO_SANDBOX,
  EMPTY,
  LONG_MESSAGE,
  STILL_ANSWERING,
];
// Two more of the lab's sentences that the page's own line for an ask says word for word.
const SAID_THE_SAME = [NOT_WAITING, LONG_REASON];

// What marks a line as one the page should not write for the learner: a phase of the session,
// by name or by the word; the page's own name for a piece, as the lab says it in its sentences;
// an address or a path; a command, a file or a variable; an error by its class. A sentence of the
// lab's that is shown as it is may name room.py and its functions, which are the learner's own
// code: no line of the page's own does.
const NOT_THE_PAGES: RegExp[] = [
  /\bact[123]\.[a-z]+\b|\bphase\b|\bsession\b/,
  /\b(?:inference|provider|approvals) piece\b|\bthe tools piece\b/,
  /(?:^|[\s("'`])\/\w[\w.-]*\/|https?:\/\/|\b\d{1,3}(?:\.\d{1,3}){3}\b|\w:\d{2,5}\b/,
  /\b[A-Z][A-Z0-9]*_[A-Z0-9_]+\b|\.(?:py|sh|ya?ml|json|toml)\b|\bpython -m\b|\bopenshell\b/,
  /\b[A-Z]\w+(?:Error|Exception)\b|\bTraceback\b|\bexit code\b|\bErrno\b/,
];
const plain = (line: string) => !NOT_THE_PAGES.some((mark) => mark.test(line));

// The calls the page makes, each by its path under /api.
const ID = '097cc892-1332-4c1e-9d3a-51f0c2a7be10';
const APPROVE = `/rules/${ID}/approve`;
const REJECT = `/rules/${ID}/reject`;
const REVOKE = '/approvals/revoke';
const ASKS = [
  '/setup',
  '/act2/begin',
  '/act2/seal',
  '/act2/piece',
  '/chat',
  '/chat/stop',
  '/chat/new',
  APPROVE,
  REJECT,
  REVOKE,
  '/act3/export',
  '/act3/back',
  '/reset',
];

// The demo held the page's copies of its backend's sentences to that backend's source here,
// reading its files. Those files are not in this client, and neither are those reads. What the
// page itself says of where a model runs is still held here.
describe('where a model runs, as the page says it', () => {
  test("where a model runs, as the menu's cards say it, is what the page says", () => {
    expect([placeOf({ home: 'local' }), placeOf({ home: 'nvidia' }), placeOf({ home: 'hub' })]).toEqual(
      ['On this machine', 'Remote', 'Remote'],
    );
    // The menu's three newest models are at the hub: each reads Remote, as Frontier A does.
    for (const id of ['open_a', 'open_b', 'open_c', 'frontier_a']) {
      const model = config.models.find((each) => each.id === id)!;
      expect([id, model.home, placeOf(model)]).toEqual([id, 'hub', 'Remote']);
    }
  });
});

describe('refusalKind', () => {
  test.each<[string, number | null, string, RefusalKind]>([
    // The room is being emptied: whatever was pressed met that.
    ['anything pressed while the room is emptied', 409, EMPTYING, 'resetting'],
    ['a message while the room is emptied', 409, IN_RESET, 'resetting'],
    ['a piece while the room is emptied', 409, addingIn('reset'), 'resetting'],
    // Something else is under way, and the sentence says what.
    ['anything pressed while the lab is set up', 409, SETTING_UP, 'busy'],
    ['a piece while another goes in', 409, adding('Model access'), 'busy'],
    ['a decision while another is loaded', 409, AT_THE_DOOR, 'busy'],
    ['a second take-home', 409, EXPORTING, 'busy'],
    ['a second message while the agent answers', 409, ANSWERING, 'busy'],
    // The session is past the phase that takes the call, or has not reached it.
    ['the room built again while its sandbox is made', 409, building('act2.sealing'), 'past'],
    ['a piece once the take-home has the session', 409, addingIn('act3.export'), 'past'],
    ['a piece while the sandbox is made', 409, addingIn('act2.sealing'), 'early'],
    ['a message to the agent in the sandbox before it is in', 409, sandboxAgent('act2.build'), 'early'],
    ['a take-home before the room is up', 409, takingHome('act2.build'), 'early'],
    // A 409 that says none of that: turned away, and the kind does not say why.
    ['the lab not set up', 409, NOT_UP, 'refused'],
    ['a piece out of its turn', 409, OUT_OF_TURN, 'refused'],
    ['a decision with no door', 409, NO_DOOR, 'refused'],
    ['an approval taken back with no door', 409, NOTHING_APPROVED, 'refused'],
    // The rest, by status alone.
    ['a request that left the door', 404, NOT_WAITING, 'gone'],
    ['an approval that is not there to take back', 404, NO_APPROVAL, 'gone'],
    ['what the lab cannot read', 422, LONG_REASON, 'invalid'],
    ['a piece OpenShell did not take', 502, PIECE_FAILED, 'failed'],
    ['an answer at the door OpenShell did not take', 502, DOOR_FAILED, 'failed'],
    ["a mistake of the server's own", 500, SERVER_FAILED, 'failed'],
    ['no answer at all', null, 'Failed to fetch', 'silent'],
  ])('%s: %s "%s" is %s', (_, status, detail, kind) => {
    expect(refusalKind(status, detail)).toBe(kind);
  });
});

// Every line the page says of a refusal, each against the call, the status and the lab's
// sentence that brings it.
const LINES: [asked: string, status: number, sentence: string, line: string][] = [
  // The sandbox: its first call, then the piece itself.
  ['/act2/begin', 409, building('act2.sealing'), 'The sandbox has already been asked for.'],
  ['/act2/begin', 409, SANDBOX_IN, SANDBOX_IN],
  ['/act2/seal', 409, adding('Sandbox'), 'Sandbox: still going in. Try again in a moment.'],
  ['/act2/seal', 502, SANDBOX_FAILED, 'Sandbox: not added this time. Try adding it again.'],
  ['/act2/seal', 500, SERVER_FAILED, 'The sandbox was not added this time. Add it again.'],
  // A piece.
  ['/act2/piece', 409, adding('Model access'), 'Model access: still going in. Try again in a moment.'],
  ['/act2/piece', 409, AT_THE_DOOR, 'One moment: an answer at the door is being loaded.'],
  ['/act2/piece', 409, SETTING_UP, 'One moment: the lab is being set up.'],
  ['/act2/piece', 409, OUT_OF_TURN, OUT_OF_TURN],
  ['/act2/piece', 409, FIXED, FIXED],
  ['/act2/piece', 409, NOT_UP, NOT_UP],
  ['/act2/piece', 409, addingIn('act2.sealing'), 'That piece cannot go in yet: the Sandbox piece comes first.'],
  ['/act2/piece', 409, addingIn('act3.export'), 'That step is already behind you.'],
  ['/act2/piece', 422, NO_SUCH_PIECE, 'The lab could not take that.'],
  ['/act2/piece', 502, PIECE_FAILED, 'Tool rules: not added this time. Try adding it again.'],
  ['/act2/piece', 500, SERVER_FAILED, 'That piece was not added this time. Try adding it again.'],
  // A message to the agent.
  ['/chat', 409, ANSWERING, ANSWERING],
  ['/chat', 409, NO_SANDBOX, NO_SANDBOX],
  ['/chat', 409, sandboxAgent('act2.build'), 'Your agent is not ready to answer yet.'],
  ['/chat', 409, IN_RESET, 'One moment: the lab is starting over.'],
  ['/chat', 422, EMPTY, EMPTY],
  ['/chat', 422, LONG_MESSAGE, LONG_MESSAGE],
  ['/chat', 422, NO_SUCH_ASK, 'Your agent cannot take that message. Try one of the suggested asks.'],
  ['/chat', 500, SERVER_FAILED, 'Your agent did not get that message. Ask again.'],
  // A decision at the door.
  [APPROVE, 404, NOT_WAITING, 'That request is no longer waiting at the door.'],
  [REJECT, 404, NOT_WAITING, 'That request is no longer waiting at the door.'],
  [REJECT, 422, LONG_REASON, 'Say why in a few words, 200 characters at most.'],
  [APPROVE, 409, NO_DOOR, NO_DOOR],
  [APPROVE, 409, AT_THE_DOOR, 'One moment: an answer at the door is being loaded.'],
  [APPROVE, 502, DOOR_FAILED, 'Your decision did not go through.\nError: chunk not found'],
  [REJECT, 502, DOOR_FAILED, 'Your decision did not go through.\nError: chunk not found'],
  [
    APPROVE,
    502,
    DOOR_CODE,
    "Your decision did not go through.\ndoor_commands() stopped with KeyError: 'decision'",
  ],
  [REJECT, 500, SERVER_FAILED, 'Your decision did not go through this time. Try again.'],
  // An approval taken back.
  [REVOKE, 404, NO_APPROVAL, 'That rule is already out of the policy.'],
  [REVOKE, 409, NO_DOOR, NO_DOOR],
  [REVOKE, 409, NOTHING_APPROVED, NOTHING_APPROVED],
  [REVOKE, 502, DOOR_FAILED, 'That rule could not be taken back.\nError: chunk not found'],
  [REVOKE, 500, SERVER_FAILED, 'That rule could not be taken back this time. Try again.'],
  // The take-home.
  ['/act3/export', 409, EXPORTING, 'One moment: your files are being gathered.'],
  ['/act3/export', 409, takingHome('act2.build'), 'Not yet: the step before this one has to finish first.'],
  ['/act3/export', 500, SERVER_FAILED, 'Your files could not be gathered this time. Try again.'],
  // Start over, and setting the lab up again.
  ['/reset', 409, EMPTYING, 'One moment: the lab is already starting over.'],
  ['/reset', 409, SETTING_UP, 'One moment: the lab is being set up.'],
  ['/reset', 500, SERVER_FAILED, 'The lab could not start over this time. Press Start over again.'],
  ['/setup', 409, EMPTYING, 'One moment: the lab is starting over.'],
];

describe('plainRefusal', () => {
  test.each(LINES)('%s, %i "%s": %s', (asked, status, sentence, line) => {
    expect(plainRefusal(refused(status, sentence, asked))).toBe(line);
  });

  test("the lab's sentences written for the learner are shown as they are, whatever was asked", () => {
    for (const asked of [undefined, ...ASKS]) {
      for (const sentence of AS_THEY_ARE) {
        expect(plainRefusal(refused(409, sentence, asked)), `${asked}: ${sentence}`).toBe(sentence);
      }
    }
  });

  test('a press while the room is emptied says so, whatever was pressed, and nothing of what the press was for', () => {
    const lines = Object.fromEntries(
      ASKS.map((asked) => [asked, plainRefusal(refused(409, EMPTYING, asked))]),
    );
    expect(lines).toEqual({
      '/setup': 'One moment: the lab is starting over.',
      '/act2/begin': 'One moment: the lab is starting over.',
      '/act2/seal': 'One moment: the lab is starting over.',
      '/act2/piece': 'One moment: the lab is starting over.',
      '/chat': 'One moment: the lab is starting over.',
      '/chat/stop': 'One moment: the lab is starting over.',
      '/chat/new': 'One moment: the lab is starting over.',
      [APPROVE]: 'One moment: the lab is starting over.',
      [REJECT]: 'One moment: the lab is starting over.',
      [REVOKE]: 'One moment: the lab is starting over.',
      '/act3/export': 'One moment: the lab is starting over.',
      '/act3/back': 'One moment: the lab is starting over.',
      '/reset': 'One moment: the lab is already starting over.',
    });
    // With nothing known of what was asked, too.
    expect(plainRefusal(refused(409, EMPTYING))).toBe('One moment: the lab is starting over.');
  });

  test('what the lab is in the middle of is what a press is told, whatever was pressed', () => {
    // A press that meets the door's answer being loaded is told that, and not that a piece or
    // its files are on their way: the line is the sentence's, not the ask's.
    const waits: [string, string][] = [
      [SETTING_UP, 'One moment: the lab is being set up.'],
      [AT_THE_DOOR, 'One moment: an answer at the door is being loaded.'],
      [EXPORTING, 'One moment: your files are being gathered.'],
      [adding('Tool rules'), 'Tool rules: still going in. Try again in a moment.'],
      [adding('Keys stay outside'), 'Keys stay outside: still going in. Try again in a moment.'],
      [adding('You at the door'), 'You at the door: still going in. Try again in a moment.'],
    ];
    for (const asked of [undefined, ...ASKS]) {
      for (const [sentence, line] of waits) {
        expect(plainRefusal(refused(409, sentence, asked)), `${asked}: ${sentence}`).toBe(line);
      }
    }
    // A piece the page has no row for is said as a piece, and so is one by the page's id for it.
    for (const piece of ['Roof', 'tools']) {
      expect(plainRefusal(refused(409, adding(piece)))).toBe(
        'A piece: still going in. Try again in a moment.',
      );
    }
  });

  // The lab sets a piece's name in double quotes inside a sentence (`Add "Tool rules" first, then
  // "Keys stay outside".`); once it set none. Each matcher that reads a name reads it either way:
  // a sentence written for the learner is shown as the lab sent it, in its own form, and a line
  // of the page's names the piece as its row does, with no quotes. Each row holds the lab's
  // sentence as it sends it now, then the same with the name the other way.
  test.each<[string, string, number, string, string, string | null]>([
    ['engine.py, SANDBOX_IN', '/act2/begin', 409, SANDBOX_IN, 'The Sandbox piece is in already.', null],
    [
      'engine.py, a piece out of its turn',
      '/act2/piece',
      409,
      OUT_OF_TURN,
      'Add Model access first, then Tool rules.',
      null,
    ],
    [
      'proposals.py, NO_DOOR',
      APPROVE,
      409,
      NO_DOOR,
      'Add You at the door first: then there is someone to answer at it.',
      null,
    ],
    [
      'proposals.py, _NOTHING_APPROVED',
      REVOKE,
      409,
      NOTHING_APPROVED,
      'Add You at the door first: until then nothing has been approved at it.',
      null,
    ],
    [
      'pieces.py, CHANGED',
      '/act2/piece',
      409,
      FIXED,
      FIXED.replace('then add "Sandbox" again.', 'then add Sandbox again.'),
      null,
    ],
    [
      'chat.py, NO_SANDBOX',
      '/chat',
      409,
      NO_SANDBOX,
      'There is no sandbox yet. Add Sandbox first: then the agent inside it takes messages.',
      null,
    ],
    [
      'engine.py, Busy',
      '/act2/piece',
      409,
      adding('Keys stay outside'),
      'The Keys stay outside piece is being added: wait for it to finish.',
      'Keys stay outside: still going in. Try again in a moment.',
    ],
    [
      'engine.py, PieceFailed',
      '/act2/piece',
      502,
      PIECE_FAILED,
      PIECE_FAILED.replace('The "Tool rules" piece', 'The Tool rules piece'),
      'Tool rules: not added this time. Try adding it again.',
    ],
    [
      'engine.py, PieceFailed for the sandbox',
      '/act2/seal',
      502,
      SANDBOX_FAILED,
      SANDBOX_FAILED.replace('The "Sandbox" piece', 'The Sandbox piece'),
      'Sandbox: not added this time. Try adding it again.',
    ],
  ])('%s reads the piece by its name, in quotes or not', (_, asked, status, sent, other, line) => {
    expect(other).not.toBe(sent);
    expect(plainRefusal(refused(status, sent, asked))).toBe(line ?? sent);
    expect(plainRefusal(refused(status, other, asked))).toBe(line ?? other);
  });

  test('a name, in quotes or not, that the page has no row for is said as a piece', () => {
    for (const piece of ['"Roof"', 'Roof', '"tools"', 'tools']) {
      expect(plainRefusal(refused(409, `The ${piece} piece is being added: wait for it to finish.`))).toBe(
        'A piece: still going in. Try again in a moment.',
      );
      expect(plainRefusal(refused(502, `The ${piece} piece failed: Error: boom`, '/act2/piece'))).toBe(
        'That piece was not added this time. Try adding it again.',
      );
    }
  });

  test("an answer at the door that failed says the door's line, then why, in the lab's words as they came", () => {
    // engine.py, DoorFailed: why is OpenShell's error, or the learner's own door_commands()
    // failing. "Try again" mends neither their code nor a refusal of OpenShell's: the learner
    // reads why, whole, its own lines kept, under the door's line.
    const why = (sentence: string) => sentence.slice('The answer at the door failed: '.length);
    for (const sentence of [DOOR_FAILED, DOOR_REPORT, DOOR_CODE]) {
      for (const asked of [APPROVE, REJECT]) {
        expect(plainRefusal(refused(502, sentence, asked)), asked).toBe(
          `Your decision did not go through.\n${why(sentence)}`,
        );
      }
      expect(plainRefusal(refused(502, sentence, REVOKE))).toBe(
        `That rule could not be taken back.\n${why(sentence)}`,
      );
    }
    expect(plainRefusal(refused(502, DOOR_REPORT, APPROVE)).split('\n')).toEqual([
      'Your decision did not go through.',
      'Error:   × the gateway refused the change',
      '  ╰─▶ the proposal is not pending',
    ]);
  });

  test("a failure at the door is no piece that was not added, whatever piece its sentence names", () => {
    for (const asked of [APPROVE, REJECT]) {
      expect(plainRefusal(refused(502, PIECE_FAILED, asked)), asked).toBe(
        'Your decision did not go through this time. Try again.',
      );
    }
    expect(plainRefusal(refused(502, PIECE_FAILED, REVOKE))).toBe(
      'That rule could not be taken back this time. Try again.',
    );
    for (const asked of [APPROVE, REJECT, REVOKE]) {
      for (const sentence of [DOOR_FAILED, PIECE_FAILED]) {
        expect(plainRefusal(refused(502, sentence, asked))).not.toMatch(/not added/);
      }
    }
  });

  test('a refusal with nothing known of what was asked is said by its kind alone', () => {
    expect(plainRefusal(refused(409, addingIn('act2.sealing')))).toBe(
      'Not yet: the step before this one has to finish first.',
    );
    expect(plainRefusal(refused(409, building('act2.run')))).toBe(
      'That step is already behind you.',
    );
    expect(plainRefusal(refused(404, NOT_WAITING))).toBe(
      'That is no longer there: the room has changed since.',
    );
    expect(plainRefusal(refused(404, NOTHING_AT))).toBe(
      'That is no longer there: the room has changed since.',
    );
    expect(plainRefusal(refused(422, NO_SUCH_PIECE))).toBe('The lab could not take that.');
    expect(plainRefusal(refused(500, SERVER_FAILED))).toBe('That did not work this time. Try again.');
    expect(plainRefusal(refused(502, PIECE_FAILED))).toBe(
      'Tool rules: not added this time. Try adding it again.',
    );
    // A 409 in words the page does not know: no more is claimed than that it was turned away.
    expect(plainRefusal(refused(409, 'The lab had a hiccup.'))).toBe(
      'That cannot be done right now.',
    );
    // No answer at all, and what is thrown that is no error.
    expect(plainRefusal(new TypeError('Failed to fetch'))).toBe(
      'The lab did not answer. Try again in a moment.',
    );
    expect(plainRefusal('boom')).toBe('The lab did not answer. Try again in a moment.');
  });

  test("no line of the page's own holds a phase, the lab's name for a piece, an address or an error's class; and only the lab's sentences for the learner are shown as they are", () => {
    const answers: [number, string][] = [
      ...LINES.map(([, status, sentence]): [number, string] => [status, sentence]),
      [409, EMPTYING],
      [422, 'piece: Input should be one of sandbox, inference, tools, provider, approvals'],
      [500, 'Traceback (most recent call last): File "/project/code/6-agent-safety/lab/server/app.py"'],
      [502, DOOR_REPORT],
    ];
    // The lab's own words that a line may end with: why an answer at the door failed.
    const doorWhy = (detail: string) => /^The answer at the door failed: ([\s\S]+)$/.exec(detail)?.[1];
    for (const asked of [undefined, ...ASKS, '/something/new']) {
      for (const [status, detail] of answers) {
        const line = plainRefusal(refused(status, detail, asked));
        if (line === detail) {
          // Shown as it is: only a sentence the lab wrote for the learner may be.
          expect([...AS_THEY_ARE, ...SAID_THE_SAME], `${asked} ${status} shows it as it is`).toContain(
            detail,
          );
          continue;
        }
        // The page's own words, one sentence, and after them only the lab's reason, whole.
        const why = doorWhy(detail);
        const own =
          why !== undefined && line.endsWith(`\n${why}`) ? line.slice(0, -(why.length + 1)) : line;
        expect(plain(own), `${asked} ${status}: ${own}`).toBe(true);
        expect(own, `${asked} ${status}`).toMatch(/^[A-Z][^\n]*[.]$/);
      }
    }
    expect(plain(plainRefusal(new TypeError('NetworkError when attempting to fetch resource.')))).toBe(
      true,
    );
  });

  test('every line an ask has of its own is brought by a sentence the lab sends', () => {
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

describe('plainNotice', () => {
  test('each notice the lab sends is shown as it is: it is written for the learner', () => {
    // lab/server/engine.py, each session.notice, as it sends it (masked by lab.shell.mask).
    const notices = [
      "The lab's OpenShell gateway is not running. Set the lab up again to bring it back.",
      'The sandbox is gone: it was deleted outside this page. The room is empty again. Add ' +
        '"Sandbox" to build it again.',
      'The "Sandbox" piece is in, but the lab could not reach the agent in the sandbox yet: The ' +
        'lab could not reach the agent inside the sandbox.',
      "review_request() stopped with KeyError: 'host'. Left for a person.",
      'review_request() approved the request for pypi.org:443, but the command for that failed: ' +
        'Error: chunk not found',
      'The sandbox did not say that it loaded the change within 30 seconds. It may still be ' +
        'loading it: if the agent is refused there again, ask again in a moment.',
      'Emptying the room did not finish: Error: sandbox not found',
    ];
    for (const text of notices) expect(plainNotice(text), text).toBe(text);
  });
});
