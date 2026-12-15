import { describe, expect, test } from 'vitest';
import { budget, rank, ROUTINE_WORDS, type Routine, sameCount } from './routine';

const shown = (count: Routine[]) => count.filter((each) => !each.out).map((each) => each.name);

describe('budget', () => {
  test('one routine word shows at a time, and no more', () => {
    expect(ROUTINE_WORDS).toBe(1);
    expect(shown(budget([], ['a']))).toEqual(['a']);
    expect(shown(budget([], ['a', 'b']))).toEqual(['b']);
    expect(shown(budget([], ['a', 'b', 'c', 'd']))).toEqual(['d']);
  });

  test('a newer one retires the oldest', () => {
    const two = budget(budget([], ['a']), ['a', 'b']);
    expect(shown(two)).toEqual(['b']);
    const three = budget(two, ['a', 'b', 'c']);
    expect(shown(three)).toEqual(['c']);
    // Whatever order they are named in now, the one that came first is the oldest.
    expect(shown(budget(budget([], ['a']), ['b', 'a']))).toEqual(['b']);
  });

  test('a budget of more than one keeps the newest that many', () => {
    const two = budget(budget([], ['a'], 2), ['a', 'b'], 2);
    expect(shown(two)).toEqual(['a', 'b']);
    expect(shown(budget(two, ['c', 'b', 'a'], 2))).toEqual(['b', 'c']);
  });

  test('one retired stays out as a newer one goes, and is new once its time is over', () => {
    const two = budget(budget([], ['a']), ['a', 'b']);
    const bGone = budget(two, ['a']);
    expect(shown(bGone)).toEqual([]);
    // Its time over, it is forgotten: shown again, it is the newest.
    const again = budget(budget(bGone, []), ['a']);
    expect(shown(again)).toEqual(['a']);
  });

  test('a budget of none retires every routine word, for the rest of its time', () => {
    const none = budget([], ['a', 'b'], 0);
    expect(shown(none)).toEqual([]);
    expect(shown(budget(none, ['a', 'b']))).toEqual([]);
  });

  test('counted again with nothing changed, the count is the same', () => {
    const count = budget(budget([], ['a', 'b']), ['a', 'b', 'c']);
    expect(sameCount(budget(count, ['a', 'b', 'c']), count)).toBe(true);
    expect(sameCount(count, budget(count, ['b', 'c']))).toBe(false);
    expect(sameCount(count, budget([], ['b', 'c', 'a']))).toBe(false);
    expect(sameCount([], [])).toBe(true);
  });
});

describe('which routine word has the one place', () => {
  test("a piece's caption comes before the robot's bubble, and the bubble before a tag or a pill", () => {
    expect(rank('caption:Piece 2 of 5: Inference Policy - Local Model')).toBeGreaterThan(rank('bubble:Hi!'));
    expect(rank('bubble:Hi!')).toBeGreaterThan(rank('request:f1'));
    expect(rank('request:f1')).toBe(rank('pill:api.open-meteo.com:443'));
  });

  test("the robot's bubble keeps its place when a request's tag or a rule's pill comes after it", () => {
    const speaking = budget([], ['bubble:Asking about the weather in Berlin']);
    const flying = budget(speaking, [
      'bubble:Asking about the weather in Berlin',
      'request:f1',
      'pill:host.openshell.internal:8000',
    ]);
    expect(shown(flying)).toEqual(['bubble:Asking about the weather in Berlin']);
  });

  test("the robot's bubble takes the place of a tag that was up before it", () => {
    const flying = budget([], ['request:f1']);
    const speaking = budget(flying, ['request:f1', 'bubble:Thinking…']);
    expect(shown(speaking)).toEqual(['bubble:Thinking…']);
    // And the tag stays out once the robot has said its line.
    expect(shown(budget(speaking, ['request:f1']))).toEqual([]);
  });

  test("a piece's caption takes the bubble's place, and the line it took it from stays out", () => {
    const speaking = budget([], ["bubble:I can't reach my model."]);
    const piece = budget(speaking, ["bubble:I can't reach my model.", 'caption:Piece 2 of 5']);
    expect(shown(piece)).toEqual(['caption:Piece 2 of 5']);
    expect(shown(budget(piece, ["bubble:I can't reach my model."]))).toEqual([]);
    // The robot's next line does not take the caption's place, and is new once it is gone.
    expect(shown(budget(piece, ['caption:Piece 2 of 5', 'bubble:Thinking…']))).toEqual([
      'caption:Piece 2 of 5',
    ]);
    expect(shown(budget(budget(piece, []), ['bubble:Hi!']))).toEqual(['bubble:Hi!']);
  });

  test('of two of one kind the newer has the place', () => {
    const one = budget([], ['pill:a:443']);
    expect(shown(budget(one, ['pill:a:443', 'pill:b:443']))).toEqual(['pill:b:443']);
    const beat = budget([], ['caption:1 of 4']);
    expect(shown(budget(beat, ['caption:1 of 4', 'caption:2 of 4']))).toEqual(['caption:2 of 4']);
  });
});
