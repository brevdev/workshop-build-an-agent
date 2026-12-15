// For this folder's tests: a line of the feed as the backend makes one from a line of the
// sandbox's log.
import type { FeedItem, ShellEvent } from '../api/types';

// The line of the feed for `raw`, a line of `openshell logs`: its event, at the time `raw` begins
// with, and the item round it, with `fields` over them. Its id is its time's, so that two lines
// of one time need ids of their own.
export function feedLine(raw: string, fields: Partial<FeedItem> = {}): FeedItem {
  const ts = Number(/^\[([\d.]+)\]/.exec(raw)?.[1] ?? 0);
  const event: ShellEvent = {
    ts,
    kind: 'allowed',
    layer: 'network',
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
    message: '',
    raw,
  };
  return {
    id: `feed-${ts}`,
    event,
    layer: 'network',
    sentence: 'The agent reached its model.',
    replay_card: null,
    run: 1,
    model: null,
    ...fields,
  };
}
