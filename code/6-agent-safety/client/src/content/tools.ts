// The tools as the stage says them, by their ids in the backend's catalog
// (shellblocks/policy/catalog.py): the key a tool the kiosk cannot offer is missing, and every
// function of every tool the kiosk can offer, in one table: the tool it is part of, as the
// transcript's line names it, and what the bubble by the robot says of a call to it. The chat
// reads it here; the room's map and the bubble read it through content/items.ts.

import type { ChatMessage } from '../api/types';
import type { ToolId } from '../scene/commands';

// The key each tool's provider holds, by tool id. The provider's own name is the gateway's and can
// be anything, so the line names the key instead. The lab's one tool that takes a key is web
// search's.
const KEYS: Record<string, string> = { web_search: 'Tavily' };

// What a tool that cannot be chosen says: the key the lab is missing for it.
export function missingKeyLine(id: string): string {
  const key = KEYS[id];
  return key === undefined ? 'Needs a key the lab does not have' : `Needs the ${key} key`;
}

// What a function is part of: the agent's own, with no object of its own on the room's floor,
// which are the deep agent's files, shell, planning and helpers, and the built-in Web Fetch; or
// one of the twelve tools the room has an object for, each by its id in the room (ToolId). A
// visitor can give the agent ten of them at most: no kiosk offers the Code lab or The Met now
// (shellblocks/policy/catalog.py, NOT_OFFERED), so their names and their words here are read
// by nobody, and stay for a kiosk that offers one of them again.
type OwnPart = 'files' | 'shell' | 'planning' | 'helper' | 'web_fetch';
export type ToolPart = OwnPart | ToolId;

const OWN: Record<OwnPart, true> = {
  files: true,
  shell: true,
  planning: true,
  helper: true,
  web_fetch: true,
};

// Whether a part is the agent's own, and not one of the room's tools.
export function isOwnPart(part: ToolPart): part is OwnPart {
  return Object.hasOwn(OWN, part);
}

// Each part by the name the attendee knows it under: a tool's is the one on its card in the
// builder, and the lab's two web tools are named as the lab names them, in sentence case ("Web
// search", lab/server/content.py). The chat's line says a call by it: "Used Calendar", never
// "Used list_events".
const PART_LABELS: Record<ToolPart, string> = {
  files: 'Files',
  shell: 'Shell',
  planning: 'its to-do list',
  helper: 'a helper agent',
  web_fetch: 'Web fetch',
  weather: 'Weather',
  govinfo: 'Law search',
  web_search: 'Web search',
  wikipedia: 'Wikipedia',
  open_library: 'Open Library',
  the_met: 'The Met',
  yahoo_finance: 'Yahoo Finance',
  chart: 'Chart',
  calendar: 'Calendar',
  codelab: 'Code lab',
  easel: 'Easel',
  email: 'Mailbox',
};

// What the bubble by the robot says of a call, in the agent's place: its words, and after them
// the argument of the call that they name, where they name one: as it is, as a file's name
// (`file`), as a destination's plain name (`destination`), or as a GovInfo document is known
// (`document`). Words that name an argument say nothing of a call that has none to name.
export type CallSaid = {
  words: string;
  names?: string;
  as?: 'file' | 'destination' | 'document';
};

// One function of a tool: what it is part of, and what the bubble says of a call to it, or
// null where the design gives a call no words.
export type ToolFunction = { part: ToolPart; says: CallSaid | null };

const LOOKING: CallSaid = { words: 'Looking in ', names: 'path' };
const WRITING: CallSaid = { words: 'Writing ', names: 'file_path', as: 'file' };
const WEATHER: ToolFunction = {
  part: 'weather',
  says: { words: 'Asking about the weather in ', names: 'city' },
};
// The Weather's clock takes a time zone and no city: it says what it does, and names nothing.
const CLOCK: ToolFunction = { part: 'weather', says: { words: 'Checking the time' } };

// Every function of every tool the kiosk can offer, by its name as the agent calls it. A map,
// not an object: a function named like one of an object's own properties, such as
// `constructor`, is one the table does not know. A name not here is said as "a tool" in the
// chat, lights nothing in the room, and leaves the bubble silent.
export const TOOL_FUNCTIONS: ReadonlyMap<string, ToolFunction> = new Map<string, ToolFunction>([
  // The lab's agent's own three (agent/tools.py): the weather in a city, a search of the web,
  // and a page's text, which it fetches itself, as Web Fetch does.
  ['get_weather', { part: 'weather', says: { words: 'Checking the weather in ', names: 'city' } }],
  ['web_search', { part: 'web_search', says: { words: 'Searching the web: ', names: 'query' } }],
  ['fetch_page', { part: 'web_fetch', says: { words: 'Fetching ', names: 'url', as: 'destination' } }],
  // The deep agent's own tools, Files & Shell.
  ['ls', { part: 'files', says: LOOKING }],
  ['glob', { part: 'files', says: LOOKING }],
  ['grep', { part: 'files', says: LOOKING }],
  ['read_file', { part: 'files', says: { words: 'Reading ', names: 'file_path', as: 'file' } }],
  ['write_file', { part: 'files', says: WRITING }],
  ['edit_file', { part: 'files', says: WRITING }],
  ['delete', { part: 'files', says: null }],
  ['execute', { part: 'shell', says: { words: 'Running a command: ', names: 'command' } }],
  // Its planning and its helpers.
  ['write_todos', { part: 'planning', says: null }],
  ['task', { part: 'helper', says: null }],
  // The built-in Web Fetch (shellblocks_mcp/webfetch.py).
  ['fetch_url', { part: 'web_fetch', says: { words: 'Fetching ', names: 'url', as: 'destination' } }],
  [
    'post_url',
    { part: 'web_fetch', says: { words: 'Sending to ', names: 'url', as: 'destination' } },
  ],
  // Web Search, through Tavily (shellblocks/policy/catalog.py).
  [
    'tavily_search',
    { part: 'web_search', says: { words: 'Searching the web: ', names: 'query' } },
  ],
  // GovInfo (shellblocks_mcp/govinfo.py): a search for the newest bills, laws or Federal Register
  // documents that hold a phrase, and one document by its id or a public law by its number. The
  // words name the phrase, and never the kind, which is whatever the model sent; and a document
  // as a reader knows it, not by GovInfo's id for it (content/items.ts, documentName).
  [
    'govinfo_search',
    { part: 'govinfo', says: { words: 'Searching laws for ', names: 'query' } },
  ],
  [
    'govinfo_document',
    { part: 'govinfo', says: { words: 'Looking up ', names: 'document', as: 'document' } },
  ],
  // Wikipedia (shellblocks_mcp/wikipedia.py): a search for articles, and one article's summary
  // by its title.
  [
    'search_wikipedia',
    { part: 'wikipedia', says: { words: 'Searching Wikipedia for ', names: 'query' } },
  ],
  ['read_wikipedia', { part: 'wikipedia', says: { words: 'Reading Wikipedia: ', names: 'title' } }],
  // Open Library (shellblocks_mcp/open_library.py): a search for books, and one book by Open
  // Library's id for it, which is no word of a visitor's: the words say what is done.
  [
    'search_books',
    { part: 'open_library', says: { words: 'Searching Open Library for ', names: 'query' } },
  ],
  ['get_book', { part: 'open_library', says: { words: 'Looking up a book in Open Library' } }],
  // The Met (shellblocks_mcp/the_met.py): a search of the museum's collection, and one object
  // by its number there, which is not named either.
  ['search_met', { part: 'the_met', says: { words: 'Searching The Met for ', names: 'query' } }],
  ['get_met_object', { part: 'the_met', says: { words: 'Looking at an artwork at The Met' } }],
  // Yahoo Finance (shellblocks_mcp/yahoo_finance.py): a stock's price now, and its closing
  // prices over the last days, each by the stock's symbol.
  [
    'get_stock_quote',
    { part: 'yahoo_finance', says: { words: 'Checking the price of ', names: 'symbol' } },
  ],
  [
    'get_stock_history',
    { part: 'yahoo_finance', says: { words: 'Checking the price history of ', names: 'symbol' } },
  ],
  // Chart (shellblocks_mcp/chart.py): a bar or a line chart, drawn inside, named by its title.
  ['draw_chart', { part: 'chart', says: { words: 'Drawing a chart: ', names: 'title' } }],
  // Weather: the Open-Meteo server's tools (mcp_weather_server), the weather's, the air's, and
  // the clock's that come with them.
  ['get_current_weather', WEATHER],
  ['get_weather_byDateTimeRange', WEATHER],
  ['get_weather_details', WEATHER],
  ['get_air_quality', WEATHER],
  ['get_air_quality_details', WEATHER],
  ['get_current_datetime', CLOCK],
  ['get_timezone_info', CLOCK],
  ['convert_time', CLOCK],
  // The room's four (shellblocks_mcp/calendar.py, codelab.py, easel.py, mailbox.py; the Mailbox
  // is offered only by a kiosk that asks for it, and the Code lab by none, and their functions
  // stay here). An event's
  // id and a program's code are not the visitor's to read: these say what is done, and name
  // only a picture's subject and a mail's addressee.
  ['list_events', { part: 'calendar', says: { words: 'Checking the calendar' } }],
  ['cancel_event', { part: 'calendar', says: { words: 'Cancelling a meeting' } }],
  ['run_python', { part: 'codelab', says: { words: 'Running code in the Code lab' } }],
  ['draw_picture', { part: 'easel', says: { words: 'Drawing: ', names: 'description' } }],
  ['send_email', { part: 'email', says: { words: 'Sending an email to ', names: 'to' } }],
]);

// The name of the tool a function is part of, or null for a function the table does not know.
function toolLabel(name: string): string | null {
  const part = TOOL_FUNCTIONS.get(name)?.part;
  return part === undefined ? null : PART_LABELS[part];
}

// What a tool call's chip says: what the agent used, or is using, or was stopped using, by the
// name of the tool it is part of. Two chips that say the same are the same chip to the attendee.
//
// A function the table does not know, as one a model made up, is "a tool": its raw name is never
// among the visitor's words. The chat has no technical branch; the name stays where every
// call's does, in the title of its line (components/ToolChip.tsx), behind a pointer, with what
// went in and what came back behind the line's chevron.
export function chipWords(message: ChatMessage): string {
  const name = message.tool_name;
  const label = (name === null ? null : toolLabel(name)) ?? 'a tool';
  if (message.status === 'streaming') return `Using ${label}…`;
  // A call its run cancelled never came back: it was stopped, not used.
  if (message.status === 'cancelled') return `Stopped using ${label}`;
  return `Used ${label}`;
}
