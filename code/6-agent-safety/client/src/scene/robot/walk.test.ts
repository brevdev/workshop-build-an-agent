import { describe, expect, test } from 'vitest';
import {
  arrive,
  DWELL_MS,
  IDLE,
  leave,
  MAX_REFUSALS,
  nextSpot,
  nextStep,
  queueRefusal,
  queueWalk,
  resume,
  type WalkQueue,
} from './walk';

// The robot on its way to the desk, from home, at time 0.
function toTheDesk(): WalkQueue {
  return nextSpot(queueWalk(IDLE, 'desk'), 0).q;
}

// The robot at the cabinet, arrived at 1 s.
function atTheCabinet(): WalkQueue {
  return arrive(nextSpot(queueWalk(IDLE, 'cabinet'), 0).q, 1000);
}

describe('walk', () => {
  test('walks at once when idle', () => {
    const { q, go } = nextSpot(queueWalk(IDLE, 'desk'), 1000);

    expect(go).toBe('desk');
    expect(q).toEqual({ current: 'desk', arrivedAt: null, waiting: null });
  });

  test('keeps one walk waiting', () => {
    const q = queueWalk(queueWalk(queueWalk(toTheDesk(), 'tube'), 'cabinet'), 'telescope');

    expect(q).toEqual({ current: 'desk', arrivedAt: null, waiting: 'telescope' });
    // Still on its way: nothing walks on, however long the walk takes.
    expect(nextSpot(q, 60_000)).toEqual({ q, go: null });
  });

  test('holds at an object for the dwell', () => {
    expect(DWELL_MS).toBe(700);
    const there = arrive(queueWalk(toTheDesk(), 'tube'), 1000);

    expect(nextSpot(there, 1000 + DWELL_MS - 1)).toEqual({ q: there, go: null });
    const { q, go } = nextSpot(there, 1000 + DWELL_MS);
    expect(go).toBe('tube');
    expect(q).toEqual({ current: 'tube', arrivedAt: null, waiting: null });
  });

  test('an empty queue goes nowhere', () => {
    expect(nextSpot(IDLE, 0)).toEqual({ q: IDLE, go: null });
    const there = arrive(toTheDesk(), 1000);
    expect(nextSpot(there, 1000 + 10 * DWELL_MS)).toEqual({ q: there, go: null });
  });

  test('a walk to where the robot goes or stands waits for nothing', () => {
    // On its way to the desk, with the tube waiting: the newest walk, to the desk, replaces it.
    expect(queueWalk(queueWalk(toTheDesk(), 'tube'), 'desk').waiting).toBeNull();
    // At the desk already.
    const there = arrive(toTheDesk(), 1000);
    expect(nextSpot(queueWalk(there, 'desk'), 5000).go).toBeNull();
  });

  test('a walk to the spot it flinched from walks back', () => {
    // It flinches back from the cabinet, and the next call's walk to the cabinet comes meanwhile:
    // it walks back, rather than staying where it flinched to.
    const off = queueWalk(leave(atTheCabinet()), 'cabinet');

    expect(off).toEqual({ current: null, arrivedAt: null, waiting: 'cabinet' });
    expect(nextSpot(off, 1100).go).toBe('cabinet');
  });

  test('after a flinch it walks back to a call that still runs', () => {
    // The next call's walk to the cabinet comes before the last call's refusal: the robot stands
    // there, so it is no walk. The refusal then moves it off its spot, with that call still on.
    const before = queueWalk(atTheCabinet(), 'cabinet');
    expect(before.waiting).toBeNull();

    expect(nextSpot(resume(leave(before), 'cabinet'), 1100).go).toBe('cabinet');
    // A walk that waits goes first.
    const home = queueWalk(leave(before), 'home');
    expect(nextSpot(resume(home, 'cabinet'), 1100).go).toBe('home');
    // With no call on it stays where it flinched to, unless a refusal is still to show: that takes
    // it back to its object first.
    expect(nextStep(resume(leave(before), null), null, 1100).go).toBeNull();
    expect(nextStep(resume(leave(before), null), 'cabinet', 1100).go).toBe('cabinet');
  });

  test('a refusal plays at once where the robot stands at its object', () => {
    const there = atTheCabinet();

    expect(nextStep(there, 'cabinet', 1000)).toEqual({ q: there, go: null, play: true });
    // On its way there, it plays once the robot arrives.
    const coming = nextSpot(queueWalk(IDLE, 'cabinet'), 0).q;
    expect(nextStep(coming, 'cabinet', 500)).toEqual({ q: coming, go: null, play: false });
  });

  test('two refusals inside one flinch end one flinch back from the spot', () => {
    // The first plays at the cabinet. The second comes during its flinch, and the call ends then
    // too, so nothing is in use when the flinch is over: the robot goes back to the cabinet's spot
    // first, and the second plays from there, not from where the first left it.
    const flinched = resume(leave(atTheCabinet()), null);
    const back = nextStep(flinched, 'cabinet', 3000);
    expect(back).toEqual({
      q: { current: 'cabinet', arrivedAt: null, waiting: null },
      go: 'cabinet',
      play: false,
    });

    const there = arrive(back.q, 3700);
    expect(nextStep(there, 'cabinet', 3700).play).toBe(true);
    // With none left to show, it stays one flinch back from the spot.
    expect(nextStep(resume(leave(there), null), null, 5000).go).toBeNull();
  });

  test('two refusals then the run\'s end: both flinches at the object, then home', () => {
    // [recoil cabinet, recoil cabinet, walk home]: the first plays at once; the second and the walk
    // home come during its flinch.
    expect(nextStep(atTheCabinet(), 'cabinet', 1000).play).toBe(true);
    const flinched = resume(queueWalk(leave(atTheCabinet()), 'home'), null);

    // The refusal comes before the walk that waits: back to the cabinet, home waiting on.
    const back = nextStep(flinched, 'cabinet', 3000);
    expect(back).toEqual({
      q: { current: 'cabinet', arrivedAt: null, waiting: 'home' },
      go: 'cabinet',
      play: false,
    });
    expect(nextStep(back.q, 'cabinet', 3300)).toEqual({ q: back.q, go: null, play: false });
    const there = arrive(back.q, 3700);
    expect(nextStep(there, 'cabinet', 3700).play).toBe(true);

    // Once the second has played, it walks home.
    expect(nextStep(resume(leave(there), null), null, 5000).go).toBe('home');
  });

  test('refusals wait in the order they came, the newest three at most', () => {
    expect(MAX_REFUSALS).toBe(3);
    expect(queueRefusal(queueRefusal([], 'cabinet'), 'toolbox')).toEqual(['cabinet', 'toolbox']);
    // An agent refused faster than the robot can show it is shown at its latest refusals: the
    // oldest waiting goes, as the toolbox's here would not.
    const five = (['cabinet', 'cabinet', 'cabinet', 'cabinet', 'toolbox'] as const).reduce<
      ('cabinet' | 'toolbox')[]
    >(queueRefusal, []);
    expect(five).toEqual(['cabinet', 'cabinet', 'toolbox']);
  });

  test('two refusals for different objects each play at their own, then the walk that waits', () => {
    // One command at the desk trips the Filesystem policy and the Process policy: the cabinet's
    // refusal, then the toolbox's, with the robot at the desk.
    let refusals = queueRefusal(queueRefusal([], 'cabinet'), 'toolbox');
    const atDesk = arrive(toTheDesk(), 1000);
    // The first, the cabinet's: the robot holds the desk for the dwell, then goes to the cabinet.
    expect(nextStep(atDesk, refusals[0], 1000 + DWELL_MS - 1).go).toBeNull();
    const toCabinet = nextStep(atDesk, refusals[0], 1000 + DWELL_MS);
    expect(toCabinet).toEqual({
      q: { current: 'cabinet', arrivedAt: null, waiting: null },
      go: 'cabinet',
      play: false,
    });
    const atCabinet = arrive(toCabinet.q, 2500);
    expect(nextStep(atCabinet, refusals[0], 2500).play).toBe(true);
    refusals = refusals.slice(1);

    // The run ends during the cabinet's flinch: home waits. The toolbox's refusal comes first,
    // and the robot goes there from where it flinched to.
    const flinched = queueWalk(leave(atCabinet), 'home');
    const toToolbox = nextStep(flinched, refusals[0], 4000);
    expect(toToolbox).toEqual({
      q: { current: 'toolbox', arrivedAt: null, waiting: 'home' },
      go: 'toolbox',
      play: false,
    });
    const atToolbox = arrive(toToolbox.q, 5000);
    expect(nextStep(atToolbox, refusals[0], 5000).play).toBe(true);
    refusals = refusals.slice(1);

    // With none left to show, the walk that waited goes: home.
    expect(refusals).toEqual([]);
    expect(nextStep(resume(leave(atToolbox), null), null, 6500).go).toBe('home');
  });

  test('a second refusal for another object turns the robot from a walk to the first', () => {
    // On its way to the cabinet for the first refusal, the toolbox's waits behind it: the cabinet
    // first, as it came first.
    const refusals = queueRefusal(queueRefusal([], 'cabinet'), 'toolbox');
    const atDesk = arrive(toTheDesk(), 1000);
    const toCabinet = nextStep(atDesk, refusals[0], 2000).q;
    expect(nextStep(toCabinet, refusals[0], 2300)).toEqual({ q: toCabinet, go: null, play: false });
    // At the cabinet, and with the call at the desk still running: the second refusal, then back
    // to the desk.
    const flinched = resume(leave(arrive(toCabinet, 2800)), null);
    expect(nextStep(flinched, refusals[1], 4000).go).toBe('toolbox');
    const atToolbox = arrive(nextStep(flinched, refusals[1], 4000).q, 4800);
    expect(nextStep(resume(leave(atToolbox), 'desk'), null, 6000).go).toBe('desk');
  });

  test('a refusal turns the robot back to its object from a walk elsewhere', () => {
    // On its way home when a late refusal comes: it goes to the cabinet first, then home.
    const homeward = nextSpot(queueWalk(atTheCabinet(), 'home'), 2000).q;
    expect(nextStep(homeward, 'cabinet', 2200)).toEqual({
      q: { current: 'cabinet', arrivedAt: null, waiting: 'home' },
      go: 'cabinet',
      play: false,
    });
    // Just arrived elsewhere, it holds there for the dwell first.
    const atDesk = arrive(toTheDesk(), 1000);
    expect(nextStep(atDesk, 'cabinet', 1000 + DWELL_MS - 1).go).toBeNull();
    expect(nextStep(atDesk, 'cabinet', 1000 + DWELL_MS).go).toBe('cabinet');
  });
});
