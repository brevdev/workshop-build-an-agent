// Words and tones the room and the chat share of the shell's feed: the drop box's words, how the
// feed begins the line of the Supervisor's credential stop, and the tone a line of the feed is
// said in.
import type { FeedItem, Kind } from '../api/types';

// The drop box, outside the room: its name, its tooltip, and the tag it wears once the notes have
// landed in it.
export const DROP_BOX_WORDS = {
  name: 'Drop box',
  tooltip: 'Outside the room: a server the lab runs on this machine, which takes uploads.',
  full: 'Your notes',
};

// How the feed begins the line for a request that the supervisor's credential guard stopped
// (lab/server/feed.py, KEY_STOPPED), on the model's route or another host's: the safe pulses for
// it in the room, and what an ask came to counts it as a block (state/outcomes.ts).
export const CREDENTIAL_STOP = 'Provider: the supervisor stopped';

// The engine the feed names for a request the door stopped for want of its key: its rule let it
// out, and no provider held a key to put on it there (shellblocks/server/asyougo.py,
// _KEY_BINDING). Such a stop is no missing rule.
export const KEY_BINDING = 'credential-binding';

// The rules that only let the agent read, by the names the gateway logs them under, which a
// line of the feed carries as its policy (shellblocks/policy/catalog.py): the calendar's
// (access: read-only), and the weather's and the demo site's, which allow a GET and nothing
// else. A request one of these refused would have changed something, and its tag says so
// (roomLabels.ts, requestWords). Any other rule is not known to be read-only: Web Search's and
// the mail service's let the agent send.
export const READ_ONLY_RULES: ReadonlySet<string> = new Set([
  'calendar_read',
  'weather_open_meteo',
  'demo_site',
]);

type Tone = 'green' | 'red' | 'amber' | 'grey';

const TONES: Record<Kind, Tone> = {
  allowed: 'green',
  approved: 'green',
  loaded: 'green',
  denied: 'red',
  pending: 'amber',
  rejected: 'grey',
  // An info line, as Switchyard's handoff and filtered lines are, is said in grey.
  info: 'grey',
};

export function toneFor(item: FeedItem): Tone {
  return TONES[item.event.kind];
}
