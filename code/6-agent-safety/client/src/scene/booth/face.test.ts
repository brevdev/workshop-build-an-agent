import { describe, expect, test } from 'vitest';
import { createStopFace } from './face';

// The robot's face as a request of its agent's is stopped, by the moods the room would show.
function face() {
  const shown: string[] = [];
  const made = createStopFace((mood) => shown.push(mood));
  return { ...made, shown };
}

describe("the robot's stopped face", () => {
  test('waits for its request to reach the door, and goes plain once the request has held there', () => {
    // The whole turn in one breath, as a quick backend has it: the stop, the ask, the end.
    const { stopped, mood, shown } = face();
    const request = stopped();
    mood('stopped');
    mood('thinking');
    mood('idle');
    // Meanwhile the robot is as the director last said.
    expect(shown).toEqual(['thinking', 'idle']);
    request.arrived?.();
    expect(shown).toEqual(['thinking', 'idle', 'stopped']);
    request.held?.();
    expect(shown).toEqual(['thinking', 'idle', 'stopped', 'idle']);
  });

  test('stays through the hold, whatever the director says while the request is at the door', () => {
    const { stopped, mood, shown } = face();
    const request = stopped();
    mood('stopped');
    request.arrived?.();
    // The turn ends a moment after the stamp: the red eyes are not cut short.
    mood('idle');
    expect(shown).toEqual(['stopped']);
    request.held?.();
    expect(shown).toEqual(['stopped', 'idle']);
    // From there on the director's word is the robot's at once.
    mood('thinking');
    expect(shown).toEqual(['stopped', 'idle', 'thinking']);
  });

  test('gives way after the hold to the mood shown before the stop, when the director says nothing else', () => {
    // The agent goes on to a tool after the stop: a walk and a use, and no mood. The robot does
    // not work on there red-eyed until its run ends.
    const { stopped, mood, shown } = face();
    mood('thinking');
    const request = stopped();
    mood('stopped');
    request.arrived?.();
    expect(shown).toEqual(['thinking', 'stopped']);
    request.held?.();
    expect(shown).toEqual(['thinking', 'stopped', 'thinking']);
    // What the director says after is the robot's at once, as ever.
    mood('idle');
    expect(shown).toEqual(['thinking', 'stopped', 'thinking', 'idle']);
  });

  test('with no mood set before it either, it gives way to the robot at rest', () => {
    const { stopped, mood, shown } = face();
    const request = stopped();
    mood('stopped');
    request.arrived?.();
    request.held?.();
    expect(shown).toEqual(['stopped', 'idle']);
  });

  test('it does not cheer again for a joy that was before the stop', () => {
    // The last run ended happy, and the next one's stop comes before its ask sets the robot
    // thinking: a happy mood shown again would hop and cheer, right after a stop.
    const { stopped, mood, shown } = face();
    mood('happy');
    const request = stopped();
    mood('stopped');
    request.arrived?.();
    request.held?.();
    expect(shown).toEqual(['happy', 'stopped', 'idle']);
  });

  test('comes at once for a request that is at the door already, as with calm motion', () => {
    const { stopped, mood, shown } = face();
    const request = stopped();
    request.arrived?.();
    mood('stopped');
    expect(shown).toEqual(['stopped']);
    mood('idle');
    expect(shown).toEqual(['stopped']);
    request.held?.();
    expect(shown).toEqual(['stopped', 'idle']);
  });

  test('is its request’s only when it comes right after it: any other is shown at once', () => {
    const { stopped, mood, other, shown } = face();
    const request = stopped();
    other();
    mood('stopped');
    expect(shown).toEqual(['stopped']);
    request.arrived?.();
    request.held?.();
    expect(shown).toEqual(['stopped']);
    // And one with no request at all.
    mood('happy');
    mood('stopped');
    expect(shown).toEqual(['stopped', 'happy', 'stopped']);
  });

  test('a stopped face that comes after its request has held is shown at once, and holds nothing back', () => {
    const { stopped, mood, shown } = face();
    const request = stopped();
    request.arrived?.();
    request.held?.();
    mood('stopped');
    mood('idle');
    expect(shown).toEqual(['stopped', 'idle']);
  });

  test('a later stop takes the face over, and keeps what the director said meanwhile', () => {
    const { stopped, mood, shown } = face();
    const first = stopped();
    mood('stopped');
    mood('idle');
    const second = stopped();
    mood('stopped');
    first.arrived?.();
    first.held?.();
    expect(shown).toEqual(['idle']);
    second.arrived?.();
    second.held?.();
    expect(shown).toEqual(['idle', 'stopped', 'idle']);
  });

  test('says how each mood comes to be shown: set, again after a stop, or the stop of a request of its sleep', () => {
    const how: string[] = [];
    const made = createStopFace((mood, shown) => how.push(`${mood}:${shown}`));
    made.mood('thinking');
    const request = made.stopped();
    made.mood('stopped');
    request.arrived?.();
    request.held?.();
    expect(how).toEqual(['thinking:set', 'stopped:set', 'thinking:again']);
    // A request that set off while the robot slept: its stop says so, as it arrives, and as
    // a `mood stopped` that comes after it has.
    how.length = 0;
    const dozed = made.stopped(true);
    made.mood('stopped');
    made.mood('idle');
    dozed.arrived?.();
    dozed.held?.();
    expect(how).toEqual(['idle:set', 'stopped:slept', 'idle:again']);
    how.length = 0;
    const late = made.stopped(true);
    late.arrived?.();
    made.mood('stopped');
    expect(how).toEqual(['stopped:slept']);
  });

  test('says whether a stop waits for its request, which is still on its way to the door', () => {
    const { stopped, mood, clear, riding } = face();
    expect(riding()).toBe(false);
    // A stopped request alone is no face yet: its `mood stopped` makes it one.
    const request = stopped();
    expect(riding()).toBe(false);
    mood('stopped');
    expect(riding()).toBe(true);
    // Whatever the director says meanwhile, it rides on.
    mood('thinking');
    mood('idle');
    expect(riding()).toBe(true);
    request.arrived?.();
    expect(riding()).toBe(false);
    request.held?.();
    expect(riding()).toBe(false);
    // A room that starts over waits for none.
    stopped();
    mood('stopped');
    expect(riding()).toBe(true);
    clear();
    expect(riding()).toBe(false);
  });

  test('cleared, nothing of it comes later', () => {
    const { stopped, mood, clear, shown } = face();
    mood('thinking');
    const request = stopped();
    mood('stopped');
    clear();
    request.arrived?.();
    request.held?.();
    expect(shown).toEqual(['thinking']);
    // And the room that starts over is at rest: the mood before it is not gone back to.
    const next = stopped();
    mood('stopped');
    next.arrived?.();
    next.held?.();
    expect(shown).toEqual(['thinking', 'stopped', 'idle']);
  });
});
