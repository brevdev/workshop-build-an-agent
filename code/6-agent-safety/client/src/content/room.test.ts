import { describe, expect, test } from 'vitest';
import type { FeedItem, Kind, Layer } from '../api/types';
import { NO_KEY_YET, toneFor, unkeyed } from './room';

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
    expect(toneFor(item(kind, 'network'))).toBe(tone);
  });
});

describe('unkeyed', () => {
  // A keyed tool's connection, as the feed begins its line (shellblocks/events.py), before what
  // the provider has to say of it.
  const CONNECTION =
    'Network policy: allowed the agent to reach the GovInfo service (api.govinfo.gov:443).';

  // The room knows a connection with no key at the door by the sentence the backend gave its line
  // (ruling R106). The demo read those words from its backend's own source here (its
  // server/asyougo.py, NO_KEY_YET), so that a reword there failed here; that file is not in this
  // client, and neither is the read. What is left is the line as that backend made it.
  test('a connection with no key yet is known by the words the backend gives its line', () => {
    // The line as the backend makes it: the connection's sentence, a space, and those words
    // (asyougo.py, _sentence).
    expect(unkeyed(item('allowed', 'network', `${CONNECTION} ${NO_KEY_YET}`))).toBe(true);
  });

  test('a connection with its key, and the stop for want of one, are not such a connection', () => {
    // Once the provider is in, the same connection says that the key was added.
    const keyed = `${CONNECTION} Provider: the supervisor added the real key at the door; the agent only sent a placeholder.`;
    expect(unkeyed(item('allowed', 'network', keyed))).toBe(false);
    // The stop's own sentence holds "no key is attached for it yet" too, after "the door
    // stopped…": it is a denied line, and does not hold the words by either count.
    const stop =
      "Provider: the door stopped GovInfo's request to the GovInfo service (api.govinfo.gov:443): no key is attached for it yet, so the request never reached the service.";
    expect(stop).toContain('no key is attached for it yet');
    expect(unkeyed(item('denied', 'network', stop))).toBe(false);
    expect(stop.includes(NO_KEY_YET)).toBe(false);
    // And a denied line is never one, whatever it says.
    expect(unkeyed(item('denied', 'network', `${CONNECTION} ${NO_KEY_YET}`))).toBe(false);
  });
});
