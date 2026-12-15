import { describe, expect, test } from 'vitest';
import { REPLY_MS } from '../content/items';
import {
  HOLD_MAX_MS,
  HOLD_MIN_MS,
  holdOf,
  IDLE_PACE,
  type Line,
  litOf,
  nextChange,
  type Pace,
  pace,
  taggedOf,
  THINKING_WORDS,
  thinkingLine,
  type Wanted,
  wordsOf,
} from './bubblePace';

// A call's line, and one said of a run that is over, with the model its message's turn was routed
// to: none unless said.
const call = (key: string, words = 'Reading payroll.csv', model: string | null = null): Line => ({
  key,
  words,
  kind: 'call',
  item: 'cabinet',
  model,
});
const reply = (
  run: string,
  words = 'It is 14°C in Berlin.',
  model: string | null = null,
): Line => ({
  key: `${run}:reply`,
  words,
  kind: 'reply',
  item: null,
  model,
});
// What the transcript wants now: the line, and the run's id; with no line, while the run is in
// flight, the agent is thinking.
function want(line: Line | null, inFlight = true, run = 'r1'): Wanted {
  return { run, line, thinking: inFlight && line === null ? thinkingLine() : null };
}

// The pace after each wanted moment, in order: [what it wants, at ms].
function play(moments: [Wanted, number][], from: Pace = IDLE_PACE): Pace {
  return moments.reduce((p, [wanted, at]) => pace(p, wanted, at), from);
}

const HOLD = holdOf(call('c1'));

describe('the bubble’s pace', () => {
  test('holds a call’s words after the call ends, then says the agent is thinking while it runs on', () => {
    // The real agent's calls take some 50 ms; its model then thinks for about 2 s.
    const shown = play([
      [want(call('c1')), 0],
      [want(null), 50],
    ]);
    expect(wordsOf(shown)).toBe('Reading payroll.csv');
    expect(wordsOf(pace(shown, want(null), HOLD - 1))).toBe('Reading payroll.csv');
    expect(wordsOf(pace(shown, want(null), HOLD))).toBe(THINKING_WORDS);
  });

  test('a call still running past its hold stays up for as long as it runs', () => {
    const long = play([
      [want(call('c1')), 0],
      [want(call('c1')), HOLD + 5000],
    ]);
    expect(wordsOf(long)).toBe('Reading payroll.csv');
    expect(wordsOf(pace(long, want(null), HOLD + 5001))).toBe(THINKING_WORDS);
  });

  test('a newer call waits for the hold, and of several only the newest, which comes up as the hold ends', () => {
    const busy = play([
      [want(call('c1')), 0],
      [want(null), 50],
      [want(call('c2', 'Listing the working folder')), 1900],
      [want(null), 1950],
      [want(call('c3', 'Running a command: id')), 2200],
      [want(null), 2250],
    ]);
    // Still the first, for its hold: the newest waits, the one between is dropped.
    expect(wordsOf(busy)).toBe('Reading payroll.csv');
    expect(busy.waiting?.key).toBe('c3');
    const next = pace(busy, want(null), HOLD);
    expect(wordsOf(next)).toBe('Running a command: id');
    expect(next.waiting).toBeNull();
    // It keeps its own hold from when it came up.
    expect(wordsOf(pace(next, want(null), HOLD + holdOf(call('c3', 'Running a command: id')) - 1))).toBe(
      'Running a command: id',
    );
  });

  test('Thinking… gives way at once to the next call', () => {
    const thinking = play([
      [want(call('c1')), 0],
      [want(null), 50],
      [want(null), HOLD],
    ]);
    expect(wordsOf(thinking)).toBe(THINKING_WORDS);
    expect(wordsOf(pace(thinking, want(call('c2', 'Fetching the company’s guide')), HOLD + 10))).toBe(
      'Fetching the company’s guide',
    );
  });

  test('a run says it is thinking before its first call', () => {
    expect(wordsOf(pace(IDLE_PACE, want(null), 0))).toBe(THINKING_WORDS);
  });

  test('what is said of a run that is over waits for the last call’s hold, then stays its 8 s from when it came up, then nothing', () => {
    expect(REPLY_MS).toBe(8000);
    const ended = play([
      [want(call('c1')), 0],
      [want(null), 50],
      [want(reply('r1'), false), 400],
    ]);
    expect(wordsOf(ended)).toBe('Reading payroll.csv');
    const replying = pace(ended, want(reply('r1'), false), HOLD);
    expect(wordsOf(replying)).toBe('It is 14°C in Berlin.');
    expect(wordsOf(pace(replying, want(reply('r1'), false), HOLD + REPLY_MS - 1))).toBe(
      'It is 14°C in Berlin.',
    );
    const over = pace(replying, want(reply('r1'), false), HOLD + REPLY_MS);
    expect(wordsOf(over)).toBeNull();
    // Said once: the reply the transcript still has does not come back.
    expect(wordsOf(pace(over, want(reply('r1'), false), HOLD + REPLY_MS + 60_000))).toBeNull();
  });

  test('a run that ends with no reply to quote: the last line holds its time, then nothing', () => {
    const stopped = play([
      [want(call('c1')), 0],
      [want(null, false), 300],
    ]);
    expect(wordsOf(stopped)).toBe('Reading payroll.csv');
    expect(wordsOf(pace(stopped, want(null, false), HOLD))).toBeNull();
  });

  test('a new run starts afresh at once, whatever the last one held', () => {
    const replying = play([
      [want(call('c1')), 0],
      [want(reply('r1'), false), HOLD],
    ]);
    const next = pace(replying, want(call('c9', 'Asking about the weather in Berlin'), true, 'r2'), HOLD + 100);
    expect(wordsOf(next)).toBe('Asking about the weather in Berlin');
    expect(next.waiting).toBeNull();
  });

  test('the hold grows with the words, between 2.5 s and 6 s', () => {
    expect(HOLD_MIN_MS).toBe(2500);
    expect(HOLD_MAX_MS).toBe(6000);
    expect(holdOf(call('a', 'Reading'))).toBe(HOLD_MIN_MS);
    const sixty = call('b', 'x'.repeat(60));
    expect(holdOf(sixty)).toBeGreaterThan(HOLD_MIN_MS);
    expect(holdOf(sixty)).toBeLessThan(HOLD_MAX_MS);
    expect(holdOf(call('c', 'x'.repeat(120)))).toBe(HOLD_MAX_MS);
    expect(holdOf(reply('r1'))).toBe(REPLY_MS);
  });

  test('says when it next changes by itself: as the shown line’s hold ends, and never while it waits on the agent', () => {
    const shown = pace(IDLE_PACE, want(call('c1')), 1000);
    expect(nextChange(shown)).toBe(1000 + HOLD);
    const thinking = pace(pace(shown, want(null), 1050), want(null), 1000 + HOLD);
    expect(nextChange(thinking)).toBeNull();
    expect(nextChange(IDLE_PACE)).toBeNull();
  });

  test('the object lit is the shown call’s, and none while thinking or replying', () => {
    const shown = play([
      [want(call('c1')), 0],
      [want(null), 50],
    ]);
    expect(litOf(shown)).toBe('cabinet');
    expect(litOf(pace(shown, want(null), HOLD))).toBeNull();
    expect(litOf(pace(shown, want(reply('r1'), false), HOLD))).toBeNull();
  });

  test('a call it has no words for says nothing: the agent is busy, not thinking', () => {
    const shown = play([
      [want(call('c1')), 0],
      [{ run: 'r1', line: null, thinking: null }, 50],
    ]);
    expect(wordsOf(pace(shown, { run: 'r1', line: null, thinking: null }, HOLD))).toBeNull();
  });

  test('the same moment twice changes nothing more, as a render run twice does', () => {
    const once = pace(IDLE_PACE, want(call('c1')), 0);
    expect(pace(once, want(call('c1')), 0)).toEqual(once);
  });

  test('a run held at the door says nothing of the wait: its last call’s words have their time, then nothing, for as long as it waits', () => {
    // The transcript has no line for a run that waits at the door: the door's card says it.
    const held = play([
      [want(call('c1', 'Fetching GitHub')), 0],
      [want(null, false), 300],
    ]);
    expect(wordsOf(held)).toBe('Fetching GitHub');
    const fetching = holdOf(call('c1', 'Fetching GitHub'));
    const waiting = pace(held, want(null, false), fetching);
    expect(wordsOf(waiting)).toBeNull();
    expect(litOf(waiting)).toBeNull();
    // Nothing comes however long the attendee takes to decide, and there is nothing to time.
    expect(nextChange(waiting)).toBeNull();
    expect(wordsOf(pace(waiting, want(null, false), fetching + 600_000))).toBeNull();
  });

  test('the decision’s run starts afresh at once after the wait at the door, as any new run does', () => {
    const waiting = pace(IDLE_PACE, want(null, false), 0);
    expect(wordsOf(waiting)).toBeNull();
    expect(wordsOf(pace(waiting, want(null, true, 'r2'), 10))).toBe(THINKING_WORDS);
  });
});

describe('the bubble’s model', () => {
  // The agent waits on its model, whichever one Switchyard routed its turn to.
  const thinking: Wanted = { run: 'r1', line: null, thinking: thinkingLine() };

  test('the thinking line names no model: the model’s own place in the room says which', () => {
    expect(THINKING_WORDS).toBe('Thinking…');
    expect(thinkingLine().words).toBe(THINKING_WORDS);
    expect(wordsOf(pace(IDLE_PACE, thinking, 0))).toBe(THINKING_WORDS);
    // Nor does it carry one.
    expect(taggedOf(pace(IDLE_PACE, thinking, 0))).toBeNull();
  });

  test('a call line carries its message’s model, and so does a line said of a run that is over', () => {
    const shown = pace(IDLE_PACE, want(call('c1', 'Reading payroll.csv', 'frontier_a')), 0);
    expect(taggedOf(shown)).toBe('frontier_a');
    // Once its hold is over, the agent thinks: the model goes with the call's words.
    expect(taggedOf(pace(shown, want(null), HOLD))).toBeNull();
    const replying = pace(IDLE_PACE, want(reply('r1', 'Done.', 'nemotron_local'), false), 0);
    expect(taggedOf(replying)).toBe('nemotron_local');
    // A call of the twin's, which has no Switchyard, carries none.
    expect(taggedOf(pace(IDLE_PACE, want(call('c1')), 0))).toBeNull();
    expect(taggedOf(IDLE_PACE)).toBeNull();
  });

  test('a step handed to another model while thinking is no new line: the bubble says what it said', () => {
    const first = play([
      [thinking, 0],
      [thinking, 400],
    ]);
    expect(wordsOf(first)).toBe(THINKING_WORDS);
    // Switchyard hands the next step to the other model: the thinking line is the same one.
    const handed = pace(first, { run: 'r1', line: null, thinking: thinkingLine() }, 410);
    expect(handed).toBe(first);
    expect(nextChange(handed)).toBeNull();
  });

  test('a model named after its line came up is the line’s at once, and the line keeps its time', () => {
    // The server may learn a message's model after its first chunk: the same line, with its model.
    const shown = pace(IDLE_PACE, want(call('c1')), 0);
    expect(taggedOf(shown)).toBeNull();
    const named = pace(shown, want(call('c1', 'Reading payroll.csv', 'nemotron_local')), 500);
    expect(taggedOf(named)).toBe('nemotron_local');
    expect(wordsOf(named)).toBe('Reading payroll.csv');
    expect(nextChange(named)).toBe(nextChange(shown));
    // A line that waits its turn takes its model too, and comes up with it.
    const listing = (model: string | null) => call('c2', 'Listing the working folder', model);
    const waiting = pace(named, want(listing(null)), 600);
    expect(waiting.waiting?.key).toBe('c2');
    const both = pace(waiting, want(listing('frontier_a')), 700);
    expect(wordsOf(both)).toBe('Reading payroll.csv');
    expect(taggedOf(both)).toBe('nemotron_local');
    expect(taggedOf(pace(both, want(null), HOLD))).toBe('frontier_a');
  });

  test('a call’s words still have their hold before the thinking line', () => {
    const shown = play([
      [want(call('c1', 'Reading payroll.csv', 'nemotron_local')), 0],
      [thinking, 50],
    ]);
    expect(wordsOf(shown)).toBe('Reading payroll.csv');
    expect(wordsOf(pace(shown, thinking, HOLD))).toBe(THINKING_WORDS);
  });
});
