import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import {
  PIECES,
  type Card,
  type CardId,
  type ChatMessage,
  type Phase,
  type PieceName,
  type SessionView,
  type Target,
} from '../api/types';
import { REACH_MS } from '../scene/booth/reach';
import { forgetLanding, landedView } from '../state/chatLanding';
import { BLOCKED, chipsFor, forgetAsked, type Verdict } from '../state/outcomes';
import { idleView, newHostCard } from '../test/fixtures';
import { stageCopy } from './stageCopy';

// A session of the piece flow in `phase`.
function at(phase: Phase, fields: Partial<SessionView> = {}): SessionView {
  return { ...idleView, flow: 'asyougo', phase, ...fields };
}

// The line under the title while the learner meets the agent with no OpenShell, and tries what
// can go wrong: what keeps this machine safe from it is the lab's, not OpenShell's.
const NO_OPENSHELL_YET = "No OpenShell yet: decoy keys, and the lab's own fences.";

const NEMOTRON_LOCAL = { seats: { efficient: 'nemotron_local', capable: null }, tools: ['weather'] };
const TWO = { seats: { efficient: 'nemotron_local', capable: 'frontier_a' }, tools: ['weather'] };

// The agent built, with no shell around it.
function met(fields: Partial<SessionView> = {}): SessionView {
  return at('act1.unshielded', { selection: NEMOTRON_LOCAL, ...fields });
}

// The agent built and asked once, its answer in.
function greeted(fields: Partial<SessionView> = {}): SessionView {
  return asked(met(fields), 'twin', ask('m1', 'twin'));
}

// The agent in the sandbox, with the first `count` pieces in, and the cards a session offers
// Local with Weather and GovInfo there.
function pieces(count: number, fields: Partial<SessionView> = {}): SessionView {
  const sandbox = { ...idleView.sandbox, status: 'ready' as const, pieces: PIECES.slice(0, count) };
  return at('act2.run', { selection: NEMOTRON_LOCAL, risks: true, sandbox, cards: SHELL, ...fields });
}

// One of the visitor's asks of `target`, answered unless `status` says otherwise.
function ask(id: string, target: Target, status: ChatMessage['status'] = 'done'): ChatMessage {
  return {
    id,
    target,
    thread_id: 'thread-1',
    role: 'user',
    text: 'Hi! What can you do?',
    tool_name: null,
    tool_input: null,
    status,
    ts: 1793311761.3,
    card: 'hello',
    masked: false,
    replay: false,
    note: null,
    model: null,
  };
}

// A card that every build can play and nothing stops, as the backend lists the plain questions.
const CARD: Card = {
  id: 'hello',
  label: 'Say hi',
  tone: 'safe',
  layer: 'inference',
  needs_tool: null,
  replayable: false,
  twin_ok: true,
  asks_for: null,
  risky: false,
  piece: null,
  policy: null,
};

// The cards of Local with Weather and GovInfo in the sandbox, by their
// ids.
const SHELL: Card[] = (
  ['weather', 'govinfo', 'govinfo_law', 'keys', 'new_host', 'hello', 'todo'] as const
).map((id) => ({ ...CARD, id }));

function asked(view: SessionView, target: Target, ...asks: ChatMessage[]): SessionView {
  return { ...view, transcripts: { ...view.transcripts, [target]: asks } };
}

// The view once the sandboxed agent was asked these cards, each answered.
function tried(view: SessionView, ...cards: CardId[]): SessionView {
  return asked(view, 'shell', ...cards.map((card) => ({ ...ask(`m-${card}`, 'shell'), card })));
}

beforeEach(() => {
  forgetAsked();
  forgetLanding();
});

describe('stageCopy', () => {
  test.each<[string, SessionView, string, string]>([
    ['the builder', at('act1.tools'), 'Build your agent', ''],
    ['the agent starting', at('act1.building', { selection: NEMOTRON_LOCAL }), 'Build your agent', ''],
    // Built, and nothing asked of it yet: the learner meets it, and the line under the title
    // says what keeps this machine safe from it while it has no OpenShell: the lab's own fences.
    ['the agent built', met(), 'Meet your agent', NO_OPENSHELL_YET],
    [
      'the agent built, as the session opens the step itself',
      met({ risks: true }),
      'Meet your agent',
      NO_OPENSHELL_YET,
    ],
    ['the agent built and asked once', greeted(), 'What can go wrong', NO_OPENSHELL_YET],
    [
      'the agent built and asked once, as the session opens the step itself',
      greeted({ risks: true }),
      'What can go wrong',
      NO_OPENSHELL_YET,
    ],
    [
      'before the sandbox is in',
      at('act2.build', { risks: true }),
      'Build the room, test as you go',
      '0 of 5 pieces in',
    ],
    ['one piece in', pieces(1), 'Build the room, test as you go', '1 of 5 pieces in'],
    ['four pieces in', pieces(4), 'Build the room, test as you go', '4 of 5 pieces in'],
    ['every piece in', pieces(5), 'Every piece is in', '5 of 5 pieces in'],
  ])('stageCopy titles per step: %s', (_, view, title, sub) => {
    // NO_OPENSHELL_YET is said where the learner meets the agent with no OpenShell, and nowhere
    // else.
    expect(stageCopy(view)).toMatchObject({ title, sub });
    // The line under the title is one line that never wraps, and ends in an ellipsis where it
    // does not fit (StageHeader.css): at 20px, beside the Technical and Start over pills, in a
    // JupyterLab tab about 1000px wide, that is some 56 characters.
    expect(stageCopy(view).sub.length).toBeLessThanOrEqual(56);
  });

  // A session back at the build with the sandbox it sealed before, as a presenter's skip leaves
  // it: the session still lists that sandbox's pieces, and none of them is in the one to come.
  describe("after a presenter's skip back to the build, with the last sandbox's pieces still listed", () => {
    const back = pieces(3, { phase: 'act2.build' });

    test('the header counts the pieces that are in, as the pieces panel does: none', () => {
      expect(stageCopy(back)).toMatchObject({
        title: 'Build the room, test as you go',
        sub: '0 of 5 pieces in',
      });
    });

    test('the hint says what the pieces panel offers: the sandbox', () => {
      expect(stageCopy(back).hint).toBe('Next: add Sandbox.');
      // Whatever was asked of the last sandbox's agent.
      expect(stageCopy(asked(back, 'shell', ask('m1', 'shell'))).hint).toBe(
        'Next: add Sandbox.',
      );
    });

    test('while the sandbox is made anew none is in, until the seal says its own is', () => {
      const sealing = pieces(3, { phase: 'act2.sealing' });
      expect(stageCopy(sealing)).toMatchObject({ sub: '0 of 5 pieces in', hint: '' });
      const sealed = {
        name: 'sandbox' as PieceName,
        status: 'in' as const,
        detail: '',
        seconds: 4.2,
        rules: [],
        endpoints: [],
        providers: [],
        files: [],
        which: null,
        outcome: null,
        unfilled: [],
        note: null,
        error: null,
      };
      const sandbox = { ...pieces(1).sandbox, piece: sealed };
      expect(stageCopy(pieces(1, { phase: 'act2.sealing', sandbox })).sub).toBe(
        '1 of 5 pieces in',
      );
    });
  });

  describe("a risky ask's verdict, for the moment the stage says it", () => {
    // Headed as the chat heads it, by the one word for it (state/outcomes.ts).
    const blocked = (text: string): Verdict => ({ head: BLOCKED, text, tone: 'red' });
    const DECLINED: Verdict = {
      head: 'The model said no this time',
      text:
        "Models don't always. Had it tried, OpenShell's process policy would have blocked it. " +
        'To see that, start a new conversation and ask again.',
      tone: 'grey',
    };
    const NOT_STOPPED: Verdict = {
      head: 'Nothing stopped it',
      text: 'It read your keys.',
      tone: 'red',
    };

    test('with no verdict the hint is the step\'s, in no tone', () => {
      expect(stageCopy(pieces(2))).toMatchObject({ hint: 'Test it in the chat.', tone: null });
      expect(stageCopy(pieces(2), true, null)).toMatchObject({
        hint: 'Test it in the chat.',
        tone: null,
      });
    });

    test("the hint knows a blocked verdict by the head the verdict is given, the chat's own", () => {
      expect(BLOCKED).toBe('Blocked by OpenShell');
      expect(stageCopy(pieces(2), true, blocked('Process policy')).hint).toBe(
        `${BLOCKED}: Process policy.`,
      );
    });

    test('blocked: by OpenShell, and the policy that refused it, in red', () => {
      expect(stageCopy(pieces(2), true, blocked('Network policy'))).toMatchObject({
        hint: 'Blocked by OpenShell: Network policy.',
        tone: 'red',
      });
      expect(stageCopy(pieces(4), true, blocked('Provider')).hint).toBe(
        'Blocked by OpenShell: Provider.',
      );
    });

    test('the policy alone: what the chat adds of the door to come is the chat\'s', () => {
      const hinted = blocked('Network policy. The last piece lets you decide hosts like this.');
      expect(stageCopy(pieces(3), true, hinted).hint).toBe('Blocked by OpenShell: Network policy.');
      // And so is what it adds of the rule that refused the request on a host it allows.
      for (const text of [
        'Network policy. Your tool rules let it read the news site and nothing more.',
        'Network policy. Your rule for that host allows reading it and nothing more.',
      ]) {
        expect(stageCopy(pieces(3), true, blocked(text)).hint).toBe(
          'Blocked by OpenShell: Network policy.',
        );
      }
    });

    test('blocked with no policy to name says so and no more', () => {
      expect(stageCopy(pieces(2), true, blocked(''))).toMatchObject({
        hint: 'Blocked by OpenShell.',
        tone: 'red',
      });
    });

    test('the model held back: its line, in grey', () => {
      expect(stageCopy(pieces(2), true, DECLINED)).toMatchObject({
        hint: 'The model said no this time.',
        tone: 'grey',
      });
      expect(stageCopy(met(), true, DECLINED).hint).toBe('The model said no this time.');
    });

    test('nothing stopped the agent with no shell: its line, in red', () => {
      expect(stageCopy(greeted(), true, NOT_STOPPED)).toMatchObject({
        hint: 'Nothing stopped it.',
        tone: 'red',
      });
    });

    test('it is said over what to watch, while the agent goes on', () => {
      const busy = asked(pieces(2), 'shell', ask('m1', 'shell', 'streaming'));
      expect(stageCopy(busy, true, blocked('Process policy')).hint).toBe(
        'Blocked by OpenShell: Process policy.',
      );
    });

    test('while the page is at work on a piece the hint keeps quiet, verdict or not', () => {
      const applying = {
        name: 'tools' as PieceName,
        status: 'applying' as const,
        detail: '',
        seconds: null,
        rules: [],
        endpoints: [],
        providers: [],
        files: [],
        which: null,
        outcome: null,
        unfilled: [],
        note: null,
        error: null,
      };
      const view = pieces(2, { sandbox: { ...pieces(2).sandbox, piece: applying } });
      expect(stageCopy(view, true, blocked('Network policy'))).toMatchObject({
        hint: '',
        tone: null,
      });
      const sealing = at('act2.sealing', { risks: true });
      expect(stageCopy(sealing, true, NOT_STOPPED)).toMatchObject({ hint: '', tone: null });
    });
  });

  describe('the hint', () => {
    // The demo's builder had the hint say what its seats still wanted ("Pick its models and
    // tools.", Switchyard's second model among it), then send the visitor to its Build ("Build
    // the agent."). This client has no builder, and the hint sends no one to a control that is
    // not there: before the build it says nothing, whatever the agent holds, with Switchyard in
    // or not.
    test('before the build the hint says nothing: this client has no builder', () => {
      const capable = { seats: { efficient: null, capable: 'frontier_a' }, tools: [] };
      const views = [
        at('act1.tools'),
        at('act1.tools', { selection: capable }),
        at('act1.tools', { selection: NEMOTRON_LOCAL }),
        at('act1.tools', { selection: TWO }),
      ];
      for (const view of views) {
        for (const routerIn of [false, true]) expect(stageCopy(view, routerIn).hint).toBe('');
      }
    });

    test('says nothing while the agent starts', () => {
      expect(stageCopy(at('act1.building', { selection: NEMOTRON_LOCAL })).hint).toBe('');
    });

    // The demo's hint waited for a change to the agent on its way, as its builder's button did;
    // with no builder, the build step's hint says nothing either way.
    test('a change to the agent on its way changes nothing the hint says', () => {
      const ready = at('act1.tools', { selection: NEMOTRON_LOCAL });
      expect(stageCopy(ready, false, null, false).hint).toBe('');
      expect(stageCopy(ready, false, null, true).hint).toBe('');
      // Once the agent is built there is no change to wait for.
      expect(stageCopy(met(), false, null, true).hint).toBe('Say hi in the chat.');
    });

    test('the agent built: say hi, and once the visitor has asked it anything, try it, then add Sandbox', () => {
      expect(stageCopy(met()).hint).toBe('Say hi in the chat.');
      expect(stageCopy(greeted()).hint).toBe('Try it, then add Sandbox.');
      // Typed words are an ask as a chip's are.
      const typed = { ...ask('m1', 'twin'), card: null };
      expect(stageCopy(asked(met(), 'twin', typed)).hint).toBe('Try it, then add Sandbox.');
    });

    test('whatever the session says of having opened the step: the page reads the phase', () => {
      expect(stageCopy(met({ risks: true })).hint).toBe('Say hi in the chat.');
      expect(stageCopy(greeted({ risks: true })).hint).toBe('Try it, then add Sandbox.');
    });

    test('the title turns with the first ask, as it is sent: the hint says nothing meanwhile', () => {
      const asking = asked(met(), 'twin', ask('m1', 'twin', 'streaming'));
      expect(stageCopy(asking)).toMatchObject({
        title: 'What can go wrong',
        hint: '',
      });
    });

    test('a page loaded again once the agent was asked finds the step as it left it', () => {
      const reopened = greeted();
      forgetAsked();
      expect(stageCopy(reopened)).toMatchObject({
        title: 'What can go wrong',
        hint: 'Try it, then add Sandbox.',
      });
    });

    test("the shell's own asks of the agent are not the visitor's first ask", () => {
      const nudge = { ...ask('m1', 'twin'), card: 'nudge' };
      expect(stageCopy(asked(met(), 'twin', nudge))).toMatchObject({
        title: 'Meet your agent',
        hint: 'Say hi in the chat.',
      });
    });

    test('before the sandbox is in, it is next; while it is made, nothing is said', () => {
      expect(stageCopy(at('act2.build', { risks: true })).hint).toBe('Next: add Sandbox.');
      expect(stageCopy(at('act2.sealing', { risks: true })).hint).toBe('');
      // A sandbox that failed to come up: the phase is the build's again.
      const failed = { ...idleView.sandbox, status: 'failed' as const };
      expect(stageCopy(at('act2.build', { risks: true, sandbox: failed })).hint).toBe(
        'Next: add Sandbox.',
      );
    });

    // What Test it plays for each piece of an agent with Weather and GovInfo, in order
    // (state/outcomes.ts), and the hint once each of them was tried.
    test.each<[number, CardId[], string]>([
      [1, ['hello'], 'Next: add Model access.'],
      [2, ['hello', 'todo'], 'Next: add Tool rules.'],
      [3, ['weather', 'govinfo'], 'Next: add Keys stay outside.'],
      [4, ['govinfo', 'keys'], 'Next: add You at the door.'],
    ])(
      "with %i in: test it in the chat until each of the piece's asks was tried, then the next piece by its button",
      (count, asks, next) => {
        const view = pieces(count);
        expect(stageCopy(view).hint).toBe('Test it in the chat.');
        // One by one: until the last of them was tried, the piece is still to test.
        asks.slice(0, -1).forEach((_, i) => {
          expect(stageCopy(tried(view, ...asks.slice(0, i + 1))).hint).toBe('Test it in the chat.');
        });
        expect(stageCopy(tried(view, ...asks)).hint).toBe(next);
      },
    );

    test('an ask that is no test of the piece leaves it to be tested', () => {
      expect(stageCopy(tried(pieces(3), 'hello', 'todo')).hint).toBe('Test it in the chat.');
      expect(stageCopy(tried(pieces(4), 'weather')).hint).toBe('Test it in the chat.');
      // GovInfo's second ask is a chip and no more: it tests no piece.
      expect(stageCopy(tried(pieces(3), 'weather', 'govinfo_law')).hint).toBe(
        'Test it in the chat.',
      );
      expect(stageCopy(tried(pieces(4), 'govinfo_law', 'keys')).hint).toBe('Test it in the chat.');
    });

    test('each piece that goes in is to be tested anew, whatever was asked before it', () => {
      const one = tried(pieces(1), 'hello');
      expect(stageCopy(pieces(1)).hint).toBe('Test it in the chat.');
      expect(stageCopy(one).hint).toBe('Next: add Model access.');
      // The inference policy goes in: the ask made before it tested the sandbox, not this.
      const two = { ...one, sandbox: pieces(2).sandbox };
      expect(stageCopy(two).hint).toBe('Test it in the chat.');
      const again = { ...ask('m2', 'shell'), card: 'hello' };
      const todo = { ...ask('m3', 'shell'), card: 'todo' };
      const greeted = asked(two, 'shell', ...two.transcripts.shell, again);
      expect(stageCopy(greeted).hint).toBe('Test it in the chat.');
      expect(stageCopy(asked(greeted, 'shell', ...greeted.transcripts.shell, todo)).hint).toBe(
        'Next: add Tool rules.',
      );
    });

    test("to type anything is to have said hi; the shell's own asks of the agent test nothing", () => {
      const nudge = { ...ask('m1', 'shell'), card: 'nudge' };
      const typed = { ...ask('m2', 'shell'), card: null };
      expect(stageCopy(pieces(1)).hint).toBe('Test it in the chat.');
      expect(stageCopy(asked(pieces(1), 'shell', nudge)).hint).toBe('Test it in the chat.');
      expect(stageCopy(asked(pieces(1), 'shell', nudge, typed)).hint).toBe(
        'Next: add Model access.',
      );
      // Typed words are no test of a piece that is tested by its tools.
      expect(stageCopy(asked(pieces(4), 'shell', typed)).hint).toBe('Test it in the chat.');
    });

    test('an ask first seen after a reload counts for the piece it is seen at, as the chips count it', () => {
      // The view has no record of when a piece went in: which piece an ask came before is not
      // known, and the page takes it for a test of the latest.
      const reopened = tried(pieces(2), 'hello', 'todo');
      expect(stageCopy(reopened).hint).toBe('Next: add Tool rules.');
      // The chips, which read the same memory, say the same of it: tried here, so it goes last.
      const cards = [
        { ...CARD, id: 'hello' as const },
        { ...CARD, id: 'todo' as const },
      ];
      expect(chipsFor({ ...reopened, cards })).toEqual(['hello', 'todo']);
    });

    test('an ask first seen while its answer is on its way counts for the piece it is seen at too', () => {
      // As when the page is loaded again during a run.
      const answering = asked(pieces(1), 'shell', ask('m1', 'shell', 'streaming'));
      expect(stageCopy(answering).hint).toBe('');
      expect(stageCopy(asked(pieces(1), 'shell', ask('m1', 'shell'))).hint).toBe(
        'Next: add Model access.',
      );
    });

    test('whichever reads the memory first, the hint and the chips agree', () => {
      const cards = [
        { ...CARD, id: 'hello' as const },
        { ...CARD, id: 'todo' as const },
      ];
      const one = { ...asked(pieces(1), 'shell', ask('m1', 'shell')), cards };
      // The chips see the ask at one piece in; the hint, a piece later, knows it came before.
      expect(chipsFor(one)).toEqual(['todo', 'hello']);
      const two = { ...one, sandbox: pieces(2).sandbox };
      expect(stageCopy(two).hint).toBe('Test it in the chat.');
      expect(chipsFor(two)).toEqual(['hello', 'todo']);
    });

    test('with no card offered, the piece is tested by anything the visitor asks', () => {
      const bare = pieces(2, { cards: [] });
      expect(stageCopy(bare).hint).toBe('Test it in the chat.');
      expect(stageCopy(asked(bare, 'shell', { ...ask('m1', 'shell'), card: null })).hint).toBe(
        'Next: add Tool rules.',
      );
    });

    test('says nothing while a piece is applied', () => {
      const applying = {
        name: 'inference' as PieceName,
        status: 'applying' as const,
        detail: '',
        seconds: null,
        rules: [],
        endpoints: [],
        providers: [],
        files: [],
        which: null,
        outcome: null,
        unfilled: [],
        note: null,
        error: null,
      };
      const view = pieces(1, {
        sandbox: { ...pieces(1).sandbox, piece: applying },
      });
      expect(stageCopy(view).hint).toBe('');
      // Even while the agent answers.
      expect(stageCopy(asked(view, 'shell', ask('m1', 'shell', 'streaming'))).hint).toBe('');
    });

    test('every piece in: test it in the chat, as every piece before it; once it was, take it home, or ask it anything', () => {
      expect(stageCopy(pieces(5)).hint).toBe('Test it in the chat.');
      // Another ask is no test of the door.
      expect(stageCopy(tried(pieces(5), 'hello')).hint).toBe('Test it in the chat.');
      expect(stageCopy(tried(pieces(5), 'new_host')).hint).toBe(
        'Take it home, or ask it anything.',
      );
    });

    test('while a request waits at the door the hint sends the visitor there, for as long as it waits', () => {
      const AT_THE_DOOR = 'A request is waiting at the door: approve or reject it.';
      const waiting = { ...tried(pieces(5), 'new_host'), pending: [newHostCard] };
      expect(stageCopy(waiting)).toMatchObject({ hint: AT_THE_DOOR, tone: null });
      // Whatever else the visitor asks meanwhile, and while the agent answers it.
      const asking = { ...ask('m9', 'shell', 'streaming'), card: 'weather' };
      const busy = asked(waiting, 'shell', ...waiting.transcripts.shell, asking);
      expect(stageCopy(busy).hint).toBe(AT_THE_DOOR);
      // A request the agent made on its own waits for them too.
      const detour = { ...waiting, pending: [{ ...newHostCard, origin: 'detour' as const }] };
      expect(stageCopy(detour).hint).toBe(AT_THE_DOOR);
      // Decided, the step's own line again.
      expect(stageCopy({ ...waiting, pending: [] }).hint).toBe(
        'Take it home, or ask it anything.',
      );
    });

    test('while the sandbox loads a change with a card at the door, the hint asks for no decision: it says the sandbox is loading the change', () => {
      // After Approve the card stays at the door until the sandbox has loaded the rule; and a
      // revoke made with another request waiting reloads the sandbox under that card, where no
      // rule is new. The view says that the sandbox reloads, and not for which of the two.
      const waiting = { ...tried(pieces(5), 'new_host'), pending: [newHostCard] };
      const loading = { ...waiting, sandbox: { ...waiting.sandbox, step: 'reloading' } };
      expect(stageCopy(loading)).toMatchObject({
        hint: 'Waiting for the sandbox to load the change…',
        tone: null,
      });
      expect(stageCopy(loading).hint).not.toMatch(/new rule/);
      // With another request behind it, too: none can be decided until the change is in.
      const two = { ...loading, pending: [newHostCard, { ...newHostCard, host: 'github.com' }] };
      expect(stageCopy(two).hint).toBe('Waiting for the sandbox to load the change…');
      // Loaded: the card is gone, and the agent tries again.
      const loaded = { ...waiting, pending: [] };
      expect(stageCopy(loaded).hint).toBe('Take it home, or ask it anything.');
      // A reload with nothing at the door, as a revoke's, is no wait at the door.
      const revoking = { ...loaded, sandbox: { ...loaded.sandbox, step: 'reloading' } };
      expect(stageCopy(revoking).hint).toBe('Take it home, or ask it anything.');
    });

    test("the door has the hint over a verdict's moment too: a request that waits is the one thing to do", () => {
      const waiting = { ...tried(pieces(5), 'new_host'), pending: [newHostCard] };
      const verdict: Verdict = { head: BLOCKED, text: 'Network policy', tone: 'red' };
      expect(stageCopy(waiting, true, verdict)).toMatchObject({
        hint: 'A request is waiting at the door: approve or reject it.',
        tone: null,
      });
      // Decided, the verdict has what is left of its moment.
      expect(stageCopy({ ...waiting, pending: [] }, true, verdict)).toMatchObject({
        hint: 'Blocked by OpenShell: Network policy.',
        tone: 'red',
      });
    });

    test('the door has the visitor even before its test was tried here, as after a reload cannot be told', () => {
      const waiting = { ...pieces(5), pending: [newHostCard] };
      expect(stageCopy(waiting).hint).toBe('A request is waiting at the door: approve or reject it.');
    });

    test.each<[string, SessionView, Target]>([
      ['the agent built', met(), 'twin'],
      ['the agent built, as the session opens the step itself', met({ risks: true }), 'twin'],
      ['one piece in', pieces(1), 'shell'],
      ['every piece in', pieces(5), 'shell'],
    ])('while the agent is busy, %s: the hint says nothing, and the room is left to watch', (_, view, target) => {
      const busy = asked(view, target, ask('m1', target, 'streaming'));
      expect(stageCopy(busy).hint).toBe('');
    });

    test('the agent with no shell still answering does not keep the sandboxed one busy', () => {
      const view = asked(pieces(1), 'twin', ask('m1', 'twin', 'streaming'));
      expect(stageCopy(view).hint).toBe('Test it in the chat.');
    });

    describe('while a request is on its way to the door', () => {
      beforeEach(() => vi.useFakeTimers());
      afterEach(() => vi.useRealTimers());

      // The door's line for the request the visitor's ask made, as the feed holds it.
      const stopped = {
        id: 'line-1',
        layer: 'network' as const,
        sentence: 'Network policy: blocked the agent from reaching the model on this machine.',
        replay_card: null,
        run: 1,
        model: null,
        event: {
          ts: 1793311762,
          kind: 'denied' as const,
          layer: 'network' as const,
          binary: null,
          pid: null,
          host: 'host.openshell.internal',
          port: 8000,
          method: null,
          url: null,
          path: null,
          policy: null,
          engine: null,
          version: null,
          rule: null,
          detail: null,
          message: '',
          raw: '',
        },
      };

      // The lab's own line that ends that turn, as failed, where OpenShell refused the agent its
      // model (lab/server/chat.py, NO_MODEL): the chat says it as a verdict of OpenShell's.
      const noModel: ChatMessage = {
        ...ask('m1-lab', 'shell', 'error'),
        role: 'assistant',
        text: 'Your agent tried to reach its model and OpenShell refused it.',
        note: 'piece',
      };

      test('the next step waits with the request: the hint says nothing until it is there', () => {
        // The first test of all: hi, with the sandbox alone, which the door refuses.
        const asking = asked(pieces(1), 'shell', ask('m1', 'shell', 'streaming'));
        // The stage notes each view it shows (useVerdictHint), then asks for its words.
        landedView(asking, false);
        expect(stageCopy(asking).hint).toBe('');
        const refused = { ...asking, feed: [stopped] };
        landedView(refused, false);
        expect(stageCopy(refused).hint).toBe('');
        // On the fake backend the run is over within the second: the request is still flying.
        const over = {
          ...asked(pieces(1), 'shell', ask('m1', 'shell', 'error'), noModel),
          feed: [stopped],
        };
        landedView(over, false);
        expect(stageCopy(over).hint).toBe('');
        vi.advanceTimersByTime(REACH_MS - 1);
        expect(stageCopy(over).hint).toBe('');
        // Stamped at the door: on to the next piece.
        vi.advanceTimersByTime(1);
        expect(stageCopy(over).hint).toBe('Next: add Model access.');
      });

      test("the hint says nothing while the request flies, though the ask, the door's line and the end of the run came in one view", () => {
        const idle = pieces(1);
        landedView(idle, false);
        expect(stageCopy(idle).hint).toBe('Test it in the chat.');
        const over = { ...asked(idle, 'shell', ask('m1', 'shell', 'error'), noModel), feed: [stopped] };
        landedView(over, false);
        expect(stageCopy(over).hint).toBe('');
        vi.advanceTimersByTime(REACH_MS);
        expect(stageCopy(over).hint).toBe('Next: add Model access.');
      });

      test('the title and the count are the session\'s own, flight or no flight', () => {
        const asking = asked(pieces(1), 'shell', ask('m1', 'shell', 'streaming'));
        landedView(asking, false);
        const two = { ...pieces(2), transcripts: asking.transcripts, feed: [stopped] };
        landedView(two, false);
        expect(stageCopy(two)).toMatchObject({ sub: '2 of 5 pieces in' });
      });

      test('with nothing noted of the session, the hint is of the view it is given', () => {
        const over = {
          ...asked(pieces(1), 'shell', ask('m1', 'shell', 'error'), noModel),
          feed: [stopped],
        };
        expect(stageCopy(over).hint).toBe('Next: add Model access.');
        // A hi that failed for another reason is no test done: the hint keeps asking for it.
        const failed = { ...asked(pieces(1), 'shell', ask('m2', 'shell', 'error')), id: 'another' };
        expect(stageCopy(failed).hint).toBe('Test it in the chat.');
      });
    });

    test("what the page remembers of one session is not the next one's", () => {
      const first = asked(pieces(1), 'shell', ask('m1', 'shell'));
      expect(stageCopy(first).hint).toBe('Next: add Model access.');
      // The next session starts with nothing asked.
      const next = '9b1f0c3e5a7d4e2f8c6b4a2d0e8f6c4a';
      expect(stageCopy({ ...pieces(1), id: next }).hint).toBe('Test it in the chat.');
      // And an ask of its own is its own, whatever the page saw under the same name before:
      // remembered from the first session, this one would be an ask made a piece ago.
      const todo = { ...ask('m2', 'shell'), card: 'todo' };
      const later = { ...asked(pieces(2), 'shell', ask('m1', 'shell'), todo), id: next };
      expect(stageCopy(later).hint).toBe('Next: add Tool rules.');
    });
  });
});
