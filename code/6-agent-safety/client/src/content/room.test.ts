/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import type { FeedItem, Kind, Layer } from '../api/types';
import { KEY_ADDED } from './feedWords';
import * as room from './room';

// A line of the shell feed as the backend sends it: the event, the layer it lights, its sentence.
function item(kind: Kind, layer: Layer, sentence = ''): FeedItem {
  return {
    id: 'a1b2c3',
    event: {
      ts: 1793311761.3,
      kind,
      layer,
      binary: null,
      pid: null,
      host: null,
      port: null,
      method: null,
      url: null,
      path: null,
      policy: null,
      engine: null,
      version: null,
      rule: null,
      detail: null,
      message: sentence,
      raw: '',
    },
    layer,
    sentence,
    replay_card: null,
    run: 1,
    model: null,
  };
}

describe('toneFor', () => {
  test.each<[Kind, string]>([
    ['allowed', 'green'],
    ['approved', 'green'],
    ['loaded', 'green'],
    ['denied', 'red'],
    ['pending', 'amber'],
    ['rejected', 'grey'],
  ])('a %s item is said in %s', (kind, tone) => {
    expect(room.toneFor(item(kind, 'network'))).toBe(tone);
  });
});

// The lab's feed as its server writes it, word for word (lab/server/feed.py). The path is passed
// in, not written into `new URL`, which Vite would make an asset's (test/stylesheets.ts).
const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const FEED = read('../../../lab/server/feed.py');

describe("the feed's words the page looks for", () => {
  // Each sentence of the provider's that the page reads a line of the feed by is one the lab's
  // feed writes. A sentence the lab never sends would leave what the page does for it dead.
  test("are the lab's own", () => {
    const looked: string[] = [KEY_ADDED];
    for (const value of Object.values(room) as unknown[]) {
      if (typeof value === 'string' && value.startsWith('Provider:')) looked.push(value);
    }
    expect(looked).toContain(room.CREDENTIAL_STOP);
    for (const words of looked) expect(FEED, words).toContain(words);
  });
});
