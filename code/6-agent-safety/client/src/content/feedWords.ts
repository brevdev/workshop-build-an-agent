// The words of the shell's feed that the screens look for in its lines (shellblocks/events.py),
// each said once, here, for whoever reads the feed: the director, for what the room does, the
// room's words, for what a request's tag says, and the chat, for how a sentence of the feed's
// reads to a visitor (plainly).

// How the feed begins the sentence it adds to a request the door let out with a key on it: "the
// Supervisor added the key at the door; the agent never saw it." No other sentence of the
// provider's on such a line begins so: while a tool's provider is detached, between the tools'
// policies and the provider, the feed says there that no key is attached yet
// (shellblocks/server/asyougo.py, NO_KEY_YET), and that is no key added.
export const KEY_ADDED = 'Provider: the Supervisor added';

// An address as the feed writes one, a host and its port: a name with dots in it, an IPv4
// address or localhost, then a colon and the port. In brackets after a destination's name, with
// the space before them, as in "GitHub (raw.githubusercontent.com:443)"; and on its own, for a
// destination the demo has no name for.
const HOST = '(?:(?:[A-Za-z0-9-]+\\.)+[A-Za-z0-9-]+|localhost)';
const NAMED = new RegExp(` \\(${HOST}:\\d{1,5}\\)`, 'g');
const BARE = new RegExp(`\\b(${HOST}):\\d{1,5}\\b`, 'g');

// How the feed says a run of the Code lab (shellblocks/toolresults.py, codelab_event): "Code
// lab: ran python3.13 inside the sandbox as sandbox, a plain user; the tool keeps its own network
// off, so nothing went through the door." The program it ran and the user it ran as are the
// log's words: a visitor reads that it ran its code inside.
const CODE_LAB_RAN = /^(Code lab: ran) \S+ (inside the sandbox) as [^;]+;/;

// How the feed says the calendar's cancel that its read-only rule refused, once its address is
// gone (shellblocks/events.py: a request denied on a host that a rule allows; the calendar's
// name is shellblocks/content/destinations.py's, and DELETE /events/{id} is its cancel,
// shellblocks/demo_site/calendar_app.py): "Network policy: the calendar is allowed, but DELETE
// /events/standup-2026-11-11 is not." The method and the path are the log's words: a visitor
// reads what the rule is, and what the agent could not do.
const CANCEL_REFUSED = /^(Network policy: the calendar) is allowed, but DELETE \/events\/\S+ is not\.$/;

// How the feed says a request to GovInfo that its own rule refused, once its address is gone
// (shellblocks/events.py, as the calendar's; the service's name is
// shellblocks/content/destinations.py's): "Network policy: the GovInfo service is allowed, but
// GET /collections is not." Its rule allows a search, a document's summary and the summary of a
// part of one, and nothing else (shellblocks/policy/catalog.py, govinfo_api): so whatever
// request the rule refused was neither a search nor a document's summary, a request for a
// document's text among them. The method and the path are the log's words.
const GOVINFO_REFUSED = /^(Network policy: the GovInfo service) is allowed, but \S+ \/\S* is not\.$/;

// A sentence of the feed's as a visitor reads it: its destinations by their names, not their
// addresses. The address after a destination's name goes, and a destination with no name is its
// host, without its port. The programs it names stay: they are who asked; but the Code lab's own,
// which is what it ran, not who asked. And the calendar's refused cancel is said as what it is,
// without the request's method and path, and so is a request to GovInfo that its rule refused,
// as what the rule is for. The whole of it, the address and the request included, is technical
// mode's. The chat draws a camera's line so (AuditLine), and counts two lines as one when they
// read the same so (chatEntries); the door's own line in the chat is said so too
// (ChatMessageView).
export function plainly(sentence: string): string {
  return sentence
    .replace(CODE_LAB_RAN, '$1 its code $2;')
    .replace(NAMED, '')
    .replace(BARE, '$1')
    .replace(CANCEL_REFUSED, '$1 is read-only, so the agent could not cancel the meeting.')
    .replace(
      GOVINFO_REFUSED,
      "$1 is allowed for a search or a document's summary only; this request was neither.",
    );
}
