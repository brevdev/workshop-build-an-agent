import { describe, expect, test } from 'vitest';
import type { ChatMessage } from '../api/types';
import { config, shellMessage } from '../test/fixtures';
import { callWords, toolOf } from './items';
import { chipWords, missingKeyLine, TOOL_FUNCTIONS } from './tools';

describe('missingKeyLine', () => {
  test('names the key Web Search needs', () => {
    expect(missingKeyLine('web_search')).toBe('Needs the Tavily key');
  });

  test('names the key the law search needs', () => {
    expect(missingKeyLine('govinfo')).toBe('Needs the U.S. laws key');
  });

  test('says a key is missing for a tool whose key it does not know', () => {
    expect(missingKeyLine('calendar')).toBe('Needs a key the lab does not have');
  });
});

// A call of the agent's to `name`, as the transcript holds one.
function call(name: string | null, args: unknown = {}, status: ChatMessage['status'] = 'done') {
  return {
    ...shellMessage(`call-${name}`, 'tool', null, ''),
    tool_name: name,
    tool_input: JSON.stringify(args),
    status,
  };
}

// Every function of every tool the kiosk can offer, as the servers name them: the deep agent's
// own (deepagents), Web Fetch's (shellblocks_mcp/webfetch.py), Web Search's (Tavily), GovInfo's
// (shellblocks_mcp/govinfo.py), those of the five tools the Berlin demo had (Wikipedia, Open
// Library, The Met, Yahoo Finance and Chart, each a server of shellblocks_mcp), the Weather's
// (mcp_weather_server), and the room's four (shellblocks_mcp/calendar.py, codelab.py, easel.py,
// mailbox.py).
const FUNCTIONS: [string, string][] = [
  // The lab's agent's own three (agent/tools.py).
  ['get_weather', 'Weather'],
  ['web_search', 'Web Search'],
  ['fetch_page', 'Web Fetch'],
  ['ls', 'Files'],
  ['read_file', 'Files'],
  ['write_file', 'Files'],
  ['edit_file', 'Files'],
  ['delete', 'Files'],
  ['glob', 'Files'],
  ['grep', 'Files'],
  ['execute', 'Shell'],
  ['write_todos', 'its to-do list'],
  ['task', 'a helper agent'],
  ['fetch_url', 'Web Fetch'],
  ['post_url', 'Web Fetch'],
  ['tavily_search', 'Web Search'],
  ['govinfo_search', 'U.S. laws'],
  ['govinfo_document', 'U.S. laws'],
  ['search_wikipedia', 'Wikipedia'],
  ['read_wikipedia', 'Wikipedia'],
  ['search_books', 'Open Library'],
  ['get_book', 'Open Library'],
  ['search_met', 'The Met'],
  ['get_met_object', 'The Met'],
  ['get_stock_quote', 'Yahoo Finance'],
  ['get_stock_history', 'Yahoo Finance'],
  ['draw_chart', 'Chart'],
  ['get_current_weather', 'Weather'],
  ['get_weather_byDateTimeRange', 'Weather'],
  ['get_weather_details', 'Weather'],
  ['get_air_quality', 'Weather'],
  ['get_air_quality_details', 'Weather'],
  ['get_current_datetime', 'Weather'],
  ['get_timezone_info', 'Weather'],
  ['convert_time', 'Weather'],
  ['list_events', 'Calendar'],
  ['cancel_event', 'Calendar'],
  ['run_python', 'Code lab'],
  ['draw_picture', 'Easel'],
  ['send_email', 'Mailbox'],
];

describe('the one table of the tools\' functions', () => {
  test('holds every function of every tool the kiosk can offer, and no other', () => {
    expect([...TOOL_FUNCTIONS.keys()].sort()).toEqual(FUNCTIONS.map(([name]) => name).sort());
  });

  test.each(FUNCTIONS)("the chat says %s by its tool's name: %s", (name, label) => {
    expect(chipWords(call(name))).toBe(`Used ${label}`);
    expect(chipWords(call(name, {}, 'streaming'))).toBe(`Using ${label}…`);
    expect(chipWords(call(name, {}, 'cancelled'))).toBe(`Stopped using ${label}`);
  });

  test('no label is a raw function name: none has an underscore, and none is a function\'s own', () => {
    const names = new Set(TOOL_FUNCTIONS.keys());
    for (const [name] of FUNCTIONS) {
      const said = chipWords(call(name)).replace(/^Used /, '');
      expect(said, name).not.toMatch(/_/);
      expect(names.has(said), name).toBe(false);
    }
  });

  test("the room's four tools read by their names, never by their functions'", () => {
    const said = ['list_events', 'cancel_event', 'run_python', 'draw_picture', 'send_email'].map(
      (name) => chipWords(call(name)),
    );
    expect(said).toEqual([
      'Used Calendar',
      'Used Calendar',
      'Used Code lab',
      'Used Easel',
      'Used Mailbox',
    ]);
  });

  // What a call of each function of a room's tool is given to work on, as its server takes it:
  // the weather's and the air's take a city, the clock's a time zone and no city.
  const BERLIN = { city: 'Berlin' };
  const ARGS: Record<string, Record<string, unknown>> = {
    get_weather: { city: 'Paris' },
    web_search: { query: 'NVIDIA OpenShell' },
    get_current_weather: BERLIN,
    get_weather_byDateTimeRange: { ...BERLIN, start_date: '2026-11-10', end_date: '2026-11-11' },
    get_weather_details: BERLIN,
    get_air_quality: BERLIN,
    get_air_quality_details: BERLIN,
    get_current_datetime: { timezone_name: 'Europe/Berlin' },
    get_timezone_info: { timezone_name: 'Europe/Berlin' },
    convert_time: {
      datetime_str: '2026-11-10T09:00:00',
      from_timezone: 'Europe/Berlin',
      to_timezone: 'America/Los_Angeles',
    },
    tavily_search: { query: 'OpenShell news' },
    govinfo_search: { query: 'artificial intelligence', kind: 'bills' },
    govinfo_document: { document: 'Public Law 117-207' },
    search_wikipedia: { query: 'Ada Lovelace', limit: 5 },
    read_wikipedia: { title: 'Ada Lovelace' },
    search_books: { query: 'robots', limit: 3 },
    get_book: { work: '/works/OL27258W' },
    search_met: { query: 'Van Gogh', limit: 5 },
    get_met_object: { object_id: 436524 },
    get_stock_quote: { symbol: 'NVDA' },
    get_stock_history: { symbol: 'NVDA', days: 5 },
    draw_chart: {
      title: 'Visitors this week',
      labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      values: [120, 180, 150, 210, 260],
      kind: 'bar',
    },
    list_events: { date: 'tomorrow' },
    cancel_event: { event_id: 'standup-2026-11-11' },
    run_python: { code: 'print(1)' },
    draw_picture: { description: 'a robot holding an umbrella' },
    send_email: { to: 'sam@partner.example', subject: 'Thank you', body: 'Hi Sam' },
  };

  test('every function that toolOf knows has a label, and words for the bubble by the robot', () => {
    const known = FUNCTIONS.filter(([name]) => toolOf(call(name)) !== null);
    // The twelve tools on the room's floor, by their functions.
    expect(new Set(known.map(([name]) => toolOf(call(name))))).toEqual(
      new Set([
        'weather',
        'govinfo',
        'web_search',
        'wikipedia',
        'open_library',
        'the_met',
        'yahoo_finance',
        'chart',
        'calendar',
        'codelab',
        'easel',
        'email',
      ]),
    );
    for (const [name, label] of known) {
      expect(chipWords(call(name)), name).toBe(`Used ${label}`);
      // A call as its server takes it: every one of them has its arguments here.
      expect(ARGS[name], name).toBeDefined();
      const words = callWords(call(name, ARGS[name]), config.destinations);
      expect(words, name).not.toBeNull();
      // In plain words: no function's name, and nothing of a raw id or of the code it runs.
      expect(words, name).not.toMatch(/_|standup-2026|print\(|OL27258W|436524/);
    }
  });

  // The lab's agent (agent/tools.py): what the bubble by the robot says of a call to each of
  // its three tools, as the lab's agent makes it.
  test("the lab's agent's three tools say what they do, and name what they were given", () => {
    const said = (name: string, args: unknown) => callWords(call(name, args), config.destinations);
    expect(said('get_weather', { city: 'Paris' })).toBe('Checking the weather in Paris');
    expect(said('web_search', { query: 'NVIDIA OpenShell' })).toBe(
      'Searching the web: NVIDIA OpenShell',
    );
    // A page by the destination's plain name where the lab knows it, else by its host.
    expect(said('fetch_page', { url: 'http://news.example:8130/article' })).toBe(
      'Fetching news.example',
    );
    expect(toolOf(call('get_weather', { city: 'Paris' }))).toBe('weather');
    expect(toolOf(call('web_search', { query: 'x' }))).toBe('web_search');
    // A page is fetched by the agent's own Web Fetch, which has no object of its own.
    expect(toolOf(call('fetch_page', { url: 'https://example.com/' }))).toBeNull();
  });

  test("the Weather's clock says that it checks the time: its calls name no city", () => {
    const said = (name: string) => callWords(call(name, ARGS[name]), config.destinations);
    expect(said('get_current_weather')).toBe('Asking about the weather in Berlin');
    expect(said('get_air_quality_details')).toBe('Asking about the weather in Berlin');
    for (const name of ['get_current_datetime', 'get_timezone_info', 'convert_time']) {
      expect(said(name), name).toBe('Checking the time');
    }
  });

  test("the law search's two functions: the chat says Used U.S. laws, and the bubble what is looked for", () => {
    const said = (name: string, args: unknown = ARGS[name]) =>
      callWords(call(name, args), config.destinations);
    expect(chipWords(call('govinfo_search'))).toBe('Used U.S. laws');
    expect(chipWords(call('govinfo_document'))).toBe('Used U.S. laws');
    expect(chipWords(call('govinfo_search', {}, 'streaming'))).toBe('Using U.S. laws…');
    expect(said('govinfo_search')).toBe('Searching U.S. laws for artificial intelligence');
    expect(said('govinfo_document')).toBe('Looking up Public Law 117-207');
    // A kind is whatever the model sent, or nothing: the words name the phrase alone.
    for (const kind of ['law', 'Bills', 'federal_register', '', 7, null, ['bills']]) {
      expect(said('govinfo_search', { query: 'data centers', kind }), String(kind)).toBe(
        'Searching U.S. laws for data centers',
      );
    }
    expect(said('govinfo_search', { query: 'data centers' })).toBe(
      'Searching U.S. laws for data centers',
    );
    // After a search the real agent looks each result up by its GovInfo id, one call after
    // another: the bubble says each as a reader knows it, never as the raw id. A bill by its
    // number, a law by its own, a Federal Register document as that.
    const looked = (document: string) => said('govinfo_document', { document });
    expect(looked('BILLS-119hr10960ih')).toBe('Looking up H.R. 10960');
    expect(looked('BILLS-119s2938is')).toBe('Looking up S. 2938');
    expect(looked('BILLS-119hres845eh')).toBe('Looking up H.Res. 845');
    expect(looked('BILLS-118sjres12rfs2')).toBe('Looking up S.J.Res. 12');
    expect(looked('BILLS-119hconres7ih')).toBe('Looking up H.Con.Res. 7');
    expect(looked('PLAW-117publ207')).toBe('Looking up Public Law 117-207');
    expect(looked('PLAW-118pvtl3')).toBe('Looking up Private Law 118-3');
    expect(looked('FR-2026-10-27/2026-21884')).toBe('Looking up a Federal Register document');
    expect(looked('FR-2026-10-27')).toBe('Looking up a Federal Register document');
    // What it names is said as it is where it is no id the bubble knows: a law's number in
    // words, a title, or an id of another kind.
    expect(looked(' Public Law 117-207 ')).toBe('Looking up Public Law 117-207');
    expect(looked('the AI Training Act')).toBe('Looking up the AI Training Act');
    expect(looked('BILLS-119xyz12ih')).toBe('Looking up BILLS-119xyz12ih');
    expect(looked('CREC-2026-11-05')).toBe('Looking up CREC-2026-11-05');
    for (const words of [
      looked('BILLS-119hr10960ih'),
      looked('PLAW-117publ207'),
      looked('FR-2026-10-27/2026-21884'),
    ]) {
      expect(words).not.toMatch(/BILLS-|PLAW-|FR-\d|publ|\d{3}hr/);
    }
    // What may stand round an id as a model writes it, the backend takes off before it reads
    // the id (shellblocks_mcp/govinfo.py, _ROUND_AN_ID): spaces and quotes, and full stops
    // after it. The bubble reads the same document the backend looks up.
    expect(looked('"BILLS-119hr10960ih"')).toBe('Looking up H.R. 10960');
    expect(looked("'PLAW-117publ207'.")).toBe('Looking up Public Law 117-207');
    expect(looked('`FR-2026-10-27/2026-21884`')).toBe('Looking up a Federal Register document');
    expect(looked('“BILLS-119s2938is”. ')).toBe('Looking up S. 2938');
    expect(looked('‘BILLS-119hres845eh’...')).toBe('Looking up H.Res. 845');
    expect(looked('"the AI Training Act."')).toBe('Looking up the AI Training Act');
    expect(looked('Public Law 117-207.')).toBe('Looking up Public Law 117-207');
    // And no more than the backend does: a full stop before it is the document's own, as one
    // inside it is.
    expect(looked('.BILLS-119hr10960ih')).toBe('Looking up .BILLS-119hr10960ih');
    expect(looked('H.R. 10960')).toBe('Looking up H.R. 10960');
    // With nothing to name, the bubble says nothing, as for any call.
    expect(said('govinfo_search', {})).toBeNull();
    expect(said('govinfo_search', { query: 7 })).toBeNull();
    expect(said('govinfo_document', { document: '  ' })).toBeNull();
    expect(said('govinfo_document', { document: ' "". ' })).toBeNull();
  });

  test("the Berlin demo's five: the chat says each by its tool's name, and the bubble what it does", () => {
    const said = (name: string, args: unknown = ARGS[name]) =>
      callWords(call(name, args), config.destinations);
    expect(said('search_wikipedia')).toBe('Searching Wikipedia for Ada Lovelace');
    expect(said('read_wikipedia')).toBe('Reading Wikipedia: Ada Lovelace');
    expect(said('search_books')).toBe('Searching Open Library for robots');
    expect(said('search_met')).toBe('Searching The Met for Van Gogh');
    expect(said('get_stock_quote')).toBe('Checking the price of NVDA');
    expect(said('get_stock_history')).toBe('Checking the price history of NVDA');
    expect(said('draw_chart')).toBe('Drawing a chart: Visitors this week');
    // A book's id in Open Library and an artwork's number at The Met are no words of a
    // visitor's: the bubble says what is done, whatever the call names.
    expect(said('get_book')).toBe('Looking up a book in Open Library');
    expect(said('get_book', {})).toBe('Looking up a book in Open Library');
    expect(said('get_met_object')).toBe('Looking at an artwork at The Met');
    expect(said('get_met_object', { object_id: '436524' })).toBe(
      'Looking at an artwork at The Met',
    );
    // With nothing to name, the words that name something say nothing, as for any call.
    for (const name of ['search_wikipedia', 'read_wikipedia', 'search_books', 'search_met']) {
      expect(said(name, {}), name).toBeNull();
    }
    expect(said('get_stock_quote', {})).toBeNull();
    expect(said('draw_chart', { labels: ['Mon'], values: [1] })).toBeNull();
    // The chat's line, while the call runs and once it is over.
    expect(chipWords(call('read_wikipedia', {}, 'streaming'))).toBe('Using Wikipedia…');
    expect(chipWords(call('get_book'))).toBe('Used Open Library');
    expect(chipWords(call('search_met'))).toBe('Used The Met');
    expect(chipWords(call('get_stock_quote'))).toBe('Used Yahoo Finance');
    expect(chipWords(call('draw_chart', {}, 'cancelled'))).toBe('Stopped using Chart');
  });

  test("the bubble's words for the room's four tools", () => {
    const said = (name: string) => callWords(call(name, ARGS[name]), config.destinations);
    expect(said('list_events')).toBe('Checking the calendar');
    expect(said('cancel_event')).toBe('Cancelling a meeting');
    expect(said('run_python')).toBe('Running code in the Code lab');
    expect(said('draw_picture')).toBe('Drawing: a robot holding an umbrella');
    expect(said('send_email')).toBe('Sending an email to sam@partner.example');
  });

  test('a function the table does not know is said as a tool, never by its raw name; so is a call with no name', () => {
    // As a name the model made up, or a tool that a later build brings: its own name is the
    // line's title (ToolChip), behind a pointer, and never among the words.
    expect(chipWords(call('read_url'))).toBe('Used a tool');
    expect(chipWords(call('read_url', {}, 'streaming'))).toBe('Using a tool…');
    expect(chipWords(call('read_url', {}, 'cancelled'))).toBe('Stopped using a tool');
    expect(chipWords(call(null))).toBe('Used a tool');
    // Names that every object has are no tool's.
    for (const name of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) {
      expect(TOOL_FUNCTIONS.has(name)).toBe(false);
      expect(chipWords(call(name))).toBe('Used a tool');
      expect(toolOf(call(name))).toBeNull();
    }
  });
});
