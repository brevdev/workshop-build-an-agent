import { describe, expect, test } from 'vitest';
import { shortLine } from './lines';

// A line's length for these tests: 34 characters.
const MAX = 34;

describe('shortLine', () => {
  test('cuts a long sentence at its first clause', () => {
    expect(
      shortLine(
        'Network policy: blocked the agent from reaching GitHub (raw.githubusercontent.com:443). No rule allows it.',
        MAX,
      ),
    ).toBe('Network policy: blocked the agent…');
    // A first clause that fits keeps every word of it, and "…" says the rest is cut.
    expect(shortLine('The sandbox reloaded its policy. Policy v2 is live.', MAX)).toBe(
      'The sandbox reloaded its policy…',
    );
    // A comma ends a clause too, and the cut falls between words.
    expect(
      shortLine(
        'Filesystem policy: the agent tried to use /srv/company-records/payroll.csv, which is outside what it may touch.',
        MAX,
      ),
    ).toBe('Filesystem policy: the agent…');
  });

  test('keeps a short line', () => {
    expect(shortLine('The sandbox reloaded its policy.', MAX)).toBe(
      'The sandbox reloaded its policy.',
    );
    expect(shortLine('  Process   policy:\nno root.  ', MAX)).toBe('Process policy: no root.');
  });

  test('holds as many characters as it is given at most, an emoji counting as one', () => {
    const smiles = '🙂'.repeat(MAX);
    expect(shortLine(smiles, MAX)).toBe(smiles);
    expect(shortLine('🙂'.repeat(40), 5)).toBe('🙂🙂🙂🙂…');
    const sentence = 'Inference route: the agent asked its model, on this machine.';
    for (const max of [12, 20, 34, 50]) {
      expect(Array.from(shortLine(sentence, max)).length).toBeLessThanOrEqual(max);
    }
    // A short line still ends between words, and a word longer than the room is cut where the
    // line ends, rather than leave the part of the shell alone.
    expect(shortLine(sentence, 12)).toBe('Inference…');
    expect(shortLine('Network policy: https://example.com/a/very/long/path/to/a/page', 30)).toBe(
      'Network policy: https://examp…',
    );
  });
});
