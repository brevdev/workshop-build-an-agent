import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { ChatMessage, PieceName, SessionView, Target } from '../api/types';
import { REPLY_MS } from '../content/items';
import { THINKING_WORDS } from '../state/bubblePace';
import { config, idleView, shellMessage } from '../test/fixtures';
import {
  asleep,
  bubbleWords,
  FAILED_WORDS,
  NO_MODEL_WORDS,
  SPEECH_BUBBLE_ON,
  useBoothBubble,
} from './useBoothBubble';
import { endLine, type EndOfRun, useRobotWords } from './useRobotWords';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

// The shell's line where a run ends whose call to its model the door denied before the inference
// policy is in (shellblocks/server/asyougo.py), and an error in the words of the agent's server.
const NO_INFERENCE =
  'Denied at the door: the sandbox has no inference policy yet, so the agent could not reach ' +
  'its model.';
const ERROR = 'Error code: 500 - upstream connect error or disconnect/reset before headers';

// A message of a transcript, by its role and its status.
function msg(
  id: string,
  role: ChatMessage['role'],
  status: ChatMessage['status'],
  change: Partial<ChatMessage> = {},
): ChatMessage {
  return { ...shellMessage(id, role, 'hello', ''), status, ...change };
}

const asked = (status: ChatMessage['status']) =>
  msg('u1', 'user', status, { text: 'Hi! What can you do?' });

// The piece flow's session in the sandbox, with `pieces` in and the shell's transcript `messages`.
function inSandbox(
  messages: ChatMessage[],
  pieces: PieceName[] = ['sandbox'],
  change: Partial<SessionView> = {},
): SessionView {
  return {
    ...idleView,
    flow: 'asyougo',
    phase: 'act2.run',
    selection: { seats: { efficient: 'nemotron_local', capable: 'frontier_a' }, tools: ['weather'] },
    sandbox: { ...idleView.sandbox, name: 'booth-7f3a', status: 'ready', pieces },
    transcripts: { twin: [], shell: messages },
    ...change,
  };
}

function bubble(initial: SessionView, target: Target = 'shell') {
  return renderHook(({ view }: { view: SessionView }) => useBoothBubble(view, config, target), {
    initialProps: { view: initial },
  });
}

// The words the bubble says now.
const says = (result: { current: { words: string | null } }) => result.current.words;

describe('the booth bubble', () => {
  test('with the sandbox alone the agent sleeps, and the bubble says nothing over it', () => {
    // The line it would say, and said before the robot slept there: kept, and held back.
    expect(NO_MODEL_WORDS).toBe("I can't reach my model.");
    expect(asleep(inSandbox([]), 'shell')).toBe(true);
    // Nothing at rest, and not "Thinking…" while the run is in flight: its eyes are shut.
    const { result, rerender } = bubble(inSandbox([]));
    expect(says(result)).toBeNull();
    rerender({ view: inSandbox([asked('streaming')]) });
    expect(says(result)).toBeNull();
    // The door denied the run's call to its model, and the shell stopped the run with its line:
    // nor does it say that it can't reach its model, now or for as long as a reply stays up.
    const stopped = msg('a1', 'assistant', 'cancelled', { text: NO_INFERENCE, note: 'piece' });
    rerender({ view: inSandbox([asked('cancelled'), stopped]) });
    expect(says(result)).toBeNull();
    expect(result.current.model).toBeNull();
    expect(result.current.item).toBeNull();
    for (let passed = 0; passed <= REPLY_MS + 1000; passed += 500) {
      act(() => vi.advanceTimersByTime(500));
      expect(says(result)).toBeNull();
    }
  });

  test('a run that failed before the log named the door is not said either, while it sleeps', () => {
    const { result, rerender } = bubble(inSandbox([asked('streaming')]));
    // The agent's client gave up on the door's 403 before the sandbox's log said why.
    const failed = msg('a1', 'assistant', 'error', { text: ERROR });
    rerender({ view: inSandbox([asked('error'), failed]) });
    expect(says(result)).toBeNull();
    // The log's line comes, and what the run said is changed: still nothing.
    act(() => vi.advanceTimersByTime(REPLY_MS - 1000));
    const named: ChatMessage = { ...failed, text: NO_INFERENCE, note: 'piece' };
    rerender({ view: inSandbox([asked('error'), named]) });
    expect(says(result)).toBeNull();
    act(() => vi.advanceTimersByTime(1000));
    expect(says(result)).toBeNull();
  });

  test('woken while the line of a run it slept through would still be up, it does not say it', () => {
    const awake: PieceName[] = ['sandbox', 'inference'];
    const stopped = msg('a1', 'assistant', 'cancelled', { text: NO_INFERENCE, note: 'piece' });
    const { result, rerender } = bubble(inSandbox([asked('streaming')]));
    rerender({ view: inSandbox([asked('cancelled'), stopped]) });
    // The inference policy goes in two seconds on, well inside the time a reply stays up: the
    // robot wakes, and no bubble says over it that it can't reach its model.
    act(() => vi.advanceTimersByTime(2000));
    expect(asleep(inSandbox([asked('cancelled'), stopped], awake), 'shell')).toBe(false);
    rerender({ view: inSandbox([asked('cancelled'), stopped], awake) });
    for (let passed = 0; passed <= REPLY_MS; passed += 500) {
      expect(says(result)).toBeNull();
      act(() => vi.advanceTimersByTime(500));
    }
    // Its next run, awake, is said as ever.
    const next = msg('u2', 'user', 'streaming', { text: 'Hi! What can you do?' });
    rerender({ view: inSandbox([asked('cancelled'), stopped, next], awake) });
    expect(says(result)).toBe(THINKING_WORDS);
  });

  test('only the agent in the sandbox sleeps: the one with no shell is said as ever', () => {
    const twin = (messages: ChatMessage[]): SessionView => ({
      ...inSandbox([]),
      transcripts: { twin: messages.map((m) => ({ ...m, target: 'twin' as const })), shell: [] },
    });
    expect(asleep(twin([]), 'twin')).toBe(false);
    const { result, rerender } = bubble(twin([]), 'twin');
    rerender({ view: twin([asked('streaming')]) });
    expect(says(result)).toBe(THINKING_WORDS);
    // And the agent in the sandbox is awake before the sandbox and from the inference policy on.
    expect(asleep(inSandbox([], []), 'shell')).toBe(false);
    expect(asleep(inSandbox([], ['sandbox', 'inference']), 'shell')).toBe(false);
    expect(asleep(inSandbox([], ['sandbox', 'inference', 'tools', 'provider']), 'shell')).toBe(
      false,
    );
  });

  test('the bubble never quotes an error', () => {
    expect(FAILED_WORDS).toBe('Something went wrong, so I stopped.');
    const pieces: PieceName[] = ['sandbox', 'inference'];
    const said: (string | null)[] = [];
    const { result, rerender } = bubble(inSandbox([asked('streaming')], pieces));
    const step = (messages: ChatMessage[]) => {
      rerender({ view: inSandbox(messages, pieces) });
      said.push(says(result));
    };
    // The error streams in as the run's reply would, and the run ends with it.
    step([asked('streaming'), msg('a1', 'assistant', 'streaming', { text: 'Error code: 500' })]);
    step([asked('error'), msg('a1', 'assistant', 'error', { text: ERROR })]);
    expect(says(result)).toBe(FAILED_WORDS);
    act(() => vi.advanceTimersByTime(REPLY_MS));
    said.push(says(result));
    expect(says(result)).toBeNull();
    for (const words of said) expect(words ?? '').not.toMatch(/Error|500|upstream/);
  });

  test('the agent with no shell says the same of an error', () => {
    const view = (messages: ChatMessage[]): SessionView => ({
      ...idleView,
      flow: 'asyougo',
      phase: 'act1.unshielded',
      transcripts: { twin: messages.map((m) => ({ ...m, target: 'twin' as const })), shell: [] },
    });
    const { result, rerender } = bubble(view([asked('streaming')]), 'twin');
    expect(says(result)).toBe(THINKING_WORDS);
    rerender({ view: view([asked('error'), msg('a1', 'assistant', 'error', { text: ERROR })]) });
    expect(says(result)).toBe(FAILED_WORDS);
  });

  // The lab ends every failed turn with its own line of why (lab/server/chat.py, _end: note
  // "error"), after any words the agent wrote: that is the failure itself, not another line of
  // the shell's that says how the run ended.
  test("the lab's own line of why a turn failed does not silence the bubble's word for it", () => {
    const view = (messages: ChatMessage[]): SessionView => ({
      ...idleView,
      flow: 'asyougo',
      phase: 'act1.unshielded',
      transcripts: { twin: messages.map((m) => ({ ...m, target: 'twin' as const })), shell: [] },
    });
    const { result, rerender } = bubble(view([asked('streaming')]), 'twin');
    const why = 'The lab lost its connection to the agent. (Type: ConnectionError)';
    rerender({
      view: view([
        asked('error'),
        msg('a1', 'assistant', 'error', { text: 'Let me look' }),
        msg('a2', 'assistant', 'error', { text: why, note: 'error' }),
      ]),
    });
    expect(says(result)).toBe(FAILED_WORDS);
  });

  test('a run the shell ended with a line of its own leaves the line to the chat', () => {
    const pieces: PieceName[] = ['sandbox', 'inference', 'tools', 'provider'];
    const { result, rerender } = bubble(inSandbox([asked('streaming')], pieces));
    // The keys beat: the Supervisor's credential guard stopped the run, which ends in an error.
    const guard = msg('a1', 'assistant', 'error', {
      text: 'The Supervisor stopped the request: it carried a key placeholder.',
      note: 'guard',
    });
    rerender({ view: inSandbox([asked('error'), guard], pieces) });
    expect(says(result)).toBeNull();
  });

  test('a run that begins and ends within one view, while it sleeps, is not said', () => {
    // The fake, and a backend that publishes the denial and the stop together: the screen never
    // sees the run in flight, and it began after the bubble came up. With the sandbox alone
    // the agent sleeps through it. (An awake agent's such run is said: the next test.)
    const stopped = msg('a1', 'assistant', 'cancelled', { text: NO_INFERENCE, note: 'piece' });
    const { result, rerender } = bubble(inSandbox([]));
    expect(says(result)).toBeNull();
    rerender({ view: inSandbox([asked('cancelled'), stopped]) });
    expect(says(result)).toBeNull();
    act(() => void vi.advanceTimersByTime(REPLY_MS - 1));
    expect(says(result)).toBeNull();
    act(() => void vi.advanceTimersByTime(1));
    expect(says(result)).toBeNull();
    rerender({ view: inSandbox([asked('cancelled'), stopped], ['sandbox'], { seq: 9 }) });
    expect(says(result)).toBeNull();
  });

  test('a later run that is over in its first view says its end too; an earlier one stays unsaid', () => {
    // The screen came up with one run over: that one has nothing to say.
    const old = [asked('done'), msg('a0', 'assistant', 'done', { text: 'Hello there.' })];
    const all = ['sandbox', 'inference'] as PieceName[];
    const { result, rerender } = bubble(inSandbox(old, all));
    expect(says(result)).toBeNull();
    // The next run is over as the screen first sees it: how it ended is said.
    const next = msg('u2', 'user', 'error', { text: 'And the weather?' });
    const failed = msg('a2', 'assistant', 'error', { text: ERROR });
    rerender({ view: inSandbox([...old, next, failed], all) });
    expect(says(result)).toBe(FAILED_WORDS);
  });

  test('a run that was over before the screen came up says nothing', () => {
    const stopped = msg('a1', 'assistant', 'cancelled', { text: NO_INFERENCE, note: 'piece' });
    expect(says(bubble(inSandbox([asked('cancelled'), stopped])).result)).toBeNull();
    const failed = msg('a1', 'assistant', 'error', { text: ERROR });
    const view = inSandbox([asked('error'), failed], ['sandbox', 'inference']);
    expect(says(bubble(view).result)).toBeNull();
  });

  test('it says what a run is doing, and leaves the model, the reply and the door to the rest of the page', () => {
    const pieces: PieceName[] = ['sandbox', 'inference', 'tools'];
    const weather = (status: ChatMessage['status']) =>
      msg('t1', 'tool', status, {
        tool_name: 'get_current_weather',
        tool_input: JSON.stringify({ city: 'Berlin' }),
        model: 'nemotron_local',
      });
    const { result, rerender } = bubble(inSandbox([asked('streaming')], pieces));
    // Switchyard routed the turn: the thinking line names no model, whose own place lights.
    rerender({
      view: inSandbox([asked('streaming')], pieces, {
        routing: { shell: 'nemotron_local', twin: null },
      }),
    });
    expect(says(result)).toBe(THINKING_WORDS);
    rerender({ view: inSandbox([asked('streaming'), weather('streaming')], pieces) });
    expect(says(result)).toBe('Asking about the weather in Berlin');
    expect(result.current.item).toBe('weather');
    expect(result.current.model?.id).toBe('nemotron_local');
    // The run ends done: the chat shows its reply, and the bubble does not say it again. The
    // call's words have their time, and then it says nothing.
    const reply = msg('a1', 'assistant', 'done', { text: 'It is 14°C in Berlin. Light rain.' });
    rerender({ view: inSandbox([asked('done'), weather('done'), reply], pieces) });
    expect(says(result)).toBe('Asking about the weather in Berlin');
    act(() => vi.advanceTimersByTime(6000));
    expect(says(result)).toBeNull();
    // A run the shell holds at the door waits there: the door's card says so, not the bubble.
    const next = msg('u2', 'user', 'streaming', { text: 'Fetch the README.' });
    rerender({ view: inSandbox([asked('done'), weather('done'), reply, next], pieces) });
    const held = msg('a2', 'assistant', 'cancelled', { text: 'Waiting.', note: 'door' });
    rerender({
      view: inSandbox(
        [asked('done'), weather('done'), reply, { ...next, status: 'cancelled' }, held],
        pieces,
      ),
    });
    expect(says(result)).toBeNull();
  });

  test('says nothing once the run was cancelled: no reply sentence is quoted', () => {
    const pieces: PieceName[] = ['sandbox', 'inference'];
    const { result, rerender } = bubble(inSandbox([asked('streaming')], pieces));
    const answer = msg('a1', 'assistant', 'cancelled', { text: 'I was about to say' });
    rerender({ view: inSandbox([asked('cancelled'), answer], pieces) });
    expect(says(result)).toBeNull();
  });

  test('a run that ended done with no words of the agent has no reply to say', () => {
    const pieces: PieceName[] = ['sandbox', 'inference'];
    const { result, rerender } = bubble(inSandbox([asked('streaming')], pieces));
    rerender({ view: inSandbox([asked('done')], pieces) });
    expect(says(result)).toBeNull();
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe("the robot's words at the end of a run, and the door", () => {
  const ENDED = 'That run is over.';
  // A room that says the same of every run that is over: what holds its words back shows.
  const endOfRun: EndOfRun = (run) => endLine(run, 'ended', ENDED);

  // The robot's words for the run of `asked`, seen in flight and then over, as `ended`, with `after`.
  function robot(after: ChatMessage[], ended: ChatMessage['status'] = 'done') {
    const { result, rerender } = renderHook(
      ({ messages }: { messages: ChatMessage[] }) => useRobotWords(messages, config, null, endOfRun),
      { initialProps: { messages: [asked('streaming')] } },
    );
    rerender({ messages: [asked(ended), ...after] });
    return result;
  }

  test('a run the shell held at the door says nothing at its end: the card by the door says it', () => {
    const held = msg('a1', 'assistant', 'cancelled', { text: 'Waiting.', note: 'door' });
    expect(says(robot([held], 'cancelled'))).toBeNull();
  });

  test("a run whose line says that nothing will wait at the door is not held there: its end is said", () => {
    // OpenShell refused a link-local address in it, for which it drafts no rule, and the lab
    // said so (lab/server/chat.py, NOT_AT_THE_DOOR). The agent goes on to its reply.
    const noDoor = msg('a1', 'assistant', 'done', { text: 'Nothing will wait.', note: 'no_door' });
    const reply = msg('a2', 'assistant', 'done', { text: 'I could not reach that address.' });
    expect(says(robot([noDoor, reply]))).toBe(ENDED);
  });
});

describe('the switch for the bubble', () => {
  const said = { words: 'Thinking…', item: null, model: null };

  test('the bubble is on', () => {
    expect(SPEECH_BUBBLE_ON).toBe(true);
    expect(bubbleWords(said)).toBe(said);
    // And so the rooms are handed the robot's line, of an agent that is awake.
    const { result } = bubble(inSandbox([asked('streaming')], ['sandbox', 'inference']));
    expect(says(result)).toBe(THINKING_WORDS);
  });

  test('switched off, the robot says nothing over either room', () => {
    expect(bubbleWords(said, false)).toEqual({ words: null, item: null, model: null });
    // What it is doing is still told: the thing it uses, and the model it waits on.
    const model = config.models[0];
    expect(bubbleWords({ words: 'Asking', item: 'weather', model }, false)).toEqual({
      words: null,
      item: 'weather',
      model,
    });
  });
});
