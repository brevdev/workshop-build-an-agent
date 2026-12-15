import { act, renderHook } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import type { FeedItem, SessionView, ShellEvent } from '../../api/types';
import type { Anchors } from '../../scene';
import { FAKE_ANCHORS } from '../../test/fakeWorld';
import { idleView } from '../../test/fixtures';
import { PILL_AFTER_MS, PILL_LANDED_MS, PILL_PASSED_MS, useDoorNews } from './useDoorNews';

const MODEL = 'inference.example.com:443';
const WEATHER = 'api.open-meteo.com:443';

// A line of the shell's feed about a request to `host`, on port 443.
function line(id: string, kind: ShellEvent['kind'], host: string | null): FeedItem {
  return {
    id,
    layer: 'network',
    sentence: '',
    replay_card: null,
    run: 1,
    model: null,
    event: {
      ts: 1793311800,
      kind,
      layer: 'network',
      binary: '/usr/bin/python3.13',
      pid: 41,
      host,
      port: host === null ? null : 443,
      method: null,
      url: null,
      path: null,
      policy: null,
      engine: 'opa',
      version: null,
      rule: null,
      detail: null,
      message: '',
      raw: '',
    },
  };
}

type Door = { feed?: FeedItem[]; plates?: string[]; onDoor?: string[]; session?: string };

// The door as the room has it: the session's feed and plates, and the plates the scene has put
// on the door, each in sight.
function door({ feed = [], plates = [MODEL], onDoor = plates, session = 's1' }: Door = {}) {
  const view: SessionView = { ...idleView, id: session, feed };
  const anchors: Anchors = {
    ...FAKE_ANCHORS,
    plates: Object.fromEntries(onDoor.map((key) => [key, { x: 905, y: 430, visible: true }])),
  };
  return { view, plates: plates.map((key) => ({ key })), anchors };
}

function news(initial: Door = {}, reach?: number) {
  const show = vi.fn();
  const hook = renderHook(
    (at: ReturnType<typeof door>) => useDoorNews(at.view, at.plates, at.anchors, show, reach),
    { initialProps: door(initial) },
  );
  const now = (next: Door) => act(() => hook.rerender(door(next)));
  return { show, now };
}

describe('useDoorNews', () => {
  test('the room as it comes up is no news', () => {
    const { show } = news({ feed: [line('l1', 'allowed', 'inference.example.com')] });
    expect(show).not.toHaveBeenCalled();
  });

  test("a plate that lands on the door shows its rule's pill, a moment after", () => {
    expect([PILL_AFTER_MS, PILL_LANDED_MS]).toEqual([250, 3400]);
    const { show, now } = news();
    // The session has the rule at once; the scene drops its plate a little later.
    now({ plates: [MODEL, WEATHER], onDoor: [MODEL] });
    expect(show).not.toHaveBeenCalled();
    now({ plates: [MODEL, WEATHER] });
    expect(show.mock.calls).toEqual([[`pill:${WEATHER}`, 250, 3400]]);
    // Once, however often the door is looked at after.
    now({ plates: [MODEL, WEATHER], feed: [line('l1', 'denied', 'example.com')] });
    expect(show).toHaveBeenCalledTimes(1);
  });

  test('a plate taken back before it landed shows nothing', () => {
    const { show, now } = news();
    now({ plates: [MODEL, WEATHER], onDoor: [MODEL] });
    now({ plates: [MODEL], onDoor: [MODEL] });
    now({ plates: [MODEL], onDoor: [MODEL, WEATHER] });
    expect(show).not.toHaveBeenCalled();
  });

  test("a request the door lets out shows its rule's pill", () => {
    // Routine words live shorter than teaching words: a refusal keeps its 4 s (useRefusal.ts).
    expect(PILL_PASSED_MS).toBe(1200);
    const plates = [MODEL, WEATHER];
    const { show, now } = news({ plates });
    const passed = line('l1', 'allowed', 'api.open-meteo.com');
    now({ plates, feed: [passed] });
    expect(show.mock.calls).toEqual([[`pill:${WEATHER}`, 0, 1200]]);
    // Each new line once: a denial, a request to a host with no plate, and a line that names no
    // host show nothing.
    show.mockClear();
    now({
      plates,
      feed: [
        passed,
        line('l2', 'denied', 'api.open-meteo.com'),
        line('l3', 'allowed', 'example.com'),
        line('l4', 'allowed', null),
        line('l5', 'allowed', 'inference.example.com'),
      ],
    });
    expect(show.mock.calls).toEqual([[`pill:${MODEL}`, 0, 1200]]);
  });

  test("a request that rides to the door shows its rule's pill as it gets there, not as it sets off", () => {
    const plates = [MODEL, WEATHER];
    // The room says how long a request is on its way: 2 s, or no time at all with calm motion.
    const { show, now } = news({ plates }, 2000);
    now({ plates, feed: [line('l1', 'allowed', 'api.open-meteo.com')] });
    expect(show.mock.calls).toEqual([[`pill:${WEATHER}`, 2000, 1200]]);
    // A model's call rides nothing: the way to the model glows, and its pill shows at once.
    show.mockClear();
    const call = { ...line('l2', 'allowed', 'inference.example.com'), layer: 'inference' as const };
    now({ plates, feed: [line('l1', 'allowed', 'api.open-meteo.com'), call] });
    expect(show.mock.calls).toEqual([[`pill:${MODEL}`, 0, 1200]]);
    const calm = news({ plates }, 0);
    calm.now({ plates, feed: [line('l1', 'allowed', 'api.open-meteo.com')] });
    expect(calm.show.mock.calls).toEqual([[`pill:${WEATHER}`, 0, 1200]]);
  });

  test("a connection its rule allowed while the door has no key for it shows no pill: nothing passed under the rule's plate", () => {
    // Between the tools' policies and the provider (ruling R106): the feed's line for a keyed
    // tool's connection is allowed, and says that no key is attached for it yet; the door
    // stops the request. With calm motion, and in a room with no flight, the same.
    const GOVINFO = 'api.govinfo.gov:443';
    const plates = [MODEL, GOVINFO];
    const unkeyed = {
      ...line('l1', 'allowed', 'api.govinfo.gov'),
      sentence:
        'Network policy: allowed the agent to reach the GovInfo service (api.govinfo.gov:443). Provider: no key is attached for it yet, so the door has none to put on its request.',
    };
    for (const reach of [2000, 0]) {
      const { show, now } = news({ plates }, reach);
      now({ plates, feed: [unkeyed] });
      expect(show, `reach ${reach}`).not.toHaveBeenCalled();
      // Once its key is at the door the same connection is a request let out, and its pill shows.
      const keyed = {
        ...line('l2', 'allowed', 'api.govinfo.gov'),
        sentence:
          'Network policy: allowed the agent to reach the GovInfo service (api.govinfo.gov:443). Provider: the supervisor added the real key at the door; the agent only sent a placeholder.',
      };
      now({ plates, feed: [unkeyed, keyed] });
      expect(show.mock.calls, `reach ${reach}`).toEqual([[`pill:${GOVINFO}`, reach, 1200]]);
    }
  });

  test('a feed that starts over is taken as it is', () => {
    const plates = [MODEL, WEATHER];
    const { show, now } = news({ plates, feed: [line('l1', 'allowed', 'api.open-meteo.com')] });
    // A snapshot whose feed no longer holds the last line seen: nothing in it is new.
    now({ plates, feed: [line('l8', 'allowed', 'api.open-meteo.com')] });
    expect(show).not.toHaveBeenCalled();
    now({
      plates,
      feed: [
        line('l8', 'allowed', 'api.open-meteo.com'),
        line('l9', 'allowed', 'api.open-meteo.com'),
      ],
    });
    expect(show).toHaveBeenCalledTimes(1);
  });

  test('a new session is no news either', () => {
    const { show, now } = news();
    now({
      session: 's2',
      plates: [MODEL, WEATHER],
      feed: [line('l1', 'allowed', 'api.open-meteo.com')],
    });
    expect(show).not.toHaveBeenCalled();
  });
});
