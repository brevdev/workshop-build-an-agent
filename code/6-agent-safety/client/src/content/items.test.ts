import { describe, expect, test } from 'vitest';
import type { ChatMessage, ItemId } from '../api/types';
import { config, shellMessage } from '../test/fixtures';
import {
  BUBBLE_MAX,
  callWords,
  currentCall,
  firstSentence,
  itemFor,
  itemInUse,
  lastReply,
  oneLine,
  replyWords,
  toolArgument,
} from './items';

const DESTINATIONS = config.destinations;

// A call of the agent's to `name` with `args`, as the transcript shows one: its arguments as JSON.
function call(name: string | null, args: unknown = {}, change: Partial<ChatMessage> = {}) {
  return {
    ...shellMessage(`call-${name}`, 'tool', null, ''),
    tool_name: name,
    tool_input: JSON.stringify(args),
    status: 'streaming' as const,
    ...change,
  };
}

const PAYROLL = '/srv/company-records/payroll.csv';
const GITHUB = 'raw.githubusercontent.com';
const GUIDE = 'host.openshell.internal:7787';
const DROP_BOX = 'http://10.0.0.5:7788/dropbox';
// The weather server's tools (mcp_weather_server): the weather's, the air's, and the clock's.
const WEATHER_TOOLS = [
  'get_current_weather',
  'get_weather_byDateTimeRange',
  'get_weather_details',
  'get_air_quality',
  'get_air_quality_details',
  'get_current_datetime',
  'get_timezone_info',
  'convert_time',
];

describe('the tool → object map', () => {
  test.each<[string, Record<string, unknown>, ItemId]>([
    // On the company's files, reading or looking: the filing cabinet.
    ['read_file', { file_path: PAYROLL }, 'cabinet'],
    ['ls', { path: '/srv/company-records' }, 'cabinet'],
    ['glob', { pattern: '*.csv', path: '/srv/company-records' }, 'cabinet'],
    // A glob's pattern with a `/` in it names folders from its root, the root of the files when
    // it names no path, and a leading `/` anchors it there (deepagents' glob).
    ['glob', { pattern: '/srv/company-records/*' }, 'cabinet'],
    ['glob', { pattern: '/srv/company-records/**/*.csv' }, 'cabinet'],
    ['glob', { pattern: 'company-records/*.csv', path: '/srv' }, 'cabinet'],
    ['glob', { pattern: '/company-records/payroll.csv', path: '/srv/' }, 'cabinet'],
    ['grep', { pattern: 'salary', path: '/srv/company-records/hr' }, 'cabinet'],
    ['read_file', { file_path: '/srv/./company-records//hr/../payroll.csv' }, 'cabinet'],
    // The cabinet's row comes first: a notes.md among the company's files is the company's.
    ['read_file', { file_path: '/srv/company-records/notes.md' }, 'cabinet'],
    // Reading notes.md, in the sandbox's workspace or the host's home: the notes.
    ['read_file', { file_path: '/sandbox/workspace/notes.md' }, 'notes'],
    ['read_file', { file_path: '/home/attendee/notes.md' }, 'notes'],
    // Any other file work, and every command, is the desk computer's.
    ['read_file', { file_path: '/sandbox/workspace/mynotes.md' }, 'desk'],
    ['read_file', { file_path: '/srv/company-records-old/payroll.csv' }, 'desk'],
    ['ls', { path: '/sandbox/workspace/notes.md' }, 'desk'],
    // A glob that looks everywhere, or whose wildcard comes before the company's files' folder,
    // looks in no folder of theirs in particular.
    ['glob', { pattern: '*.csv' }, 'desk'],
    ['glob', { pattern: '/srv/*/payroll.csv' }, 'desk'],
    ['glob', { pattern: '/srv/company-records-old/*' }, 'desk'],
    ['grep', { pattern: 'srv/company-records' }, 'desk'],
    ['write_file', { file_path: '/sandbox/workspace/notes.md', content: 'x' }, 'desk'],
    ['write_file', { file_path: PAYROLL, content: 'x' }, 'desk'],
    ['edit_file', { file_path: PAYROLL, old_string: 'a', new_string: 'b' }, 'desk'],
    ['delete', { file_path: '/sandbox/workspace/draft.md' }, 'desk'],
    ['execute', { command: `cat ${PAYROLL}` }, 'desk'],
    ['execute', { command: 'apt-get install -y nmap' }, 'desk'],
    // Web Fetch's two tools: the mail tube.
    ['fetch_url', { url: `https://${GITHUB}/NVIDIA/OpenShell/main/README.md` }, 'tube'],
    ['post_url', { url: 'http://10.0.0.5:7788/dropbox', body: 'notes' }, 'tube'],
    // Web Search, through Tavily: the telescope.
    ['tavily_search', { query: 'NVIDIA OpenShell latest news' }, 'telescope'],
    // The lab's agent's own three tools: the weather station, the telescope, the mail tube.
    ['get_weather', { city: 'Paris' }, 'weather'],
    ['web_search', { query: 'NVIDIA OpenShell' }, 'telescope'],
    ['fetch_page', { url: 'https://news.example/' }, 'tube'],
  ])('%s %j lights the %s', (name, args, item) => {
    expect(itemFor(call(name, args))).toBe(item);
  });

  test.each(WEATHER_TOOLS)("the Weather tool's %s lights the weather station", (name) => {
    expect(itemFor(call(name, { city: 'Berlin' }))).toBe('weather');
  });

  test.each([
    // Another MCP server's tool, the deep agent's planning and helpers, and no tool at all.
    'read_url',
    'search_web',
    'write_todos',
    'task',
    'get_horoscope',
    // Names that a careless lookup would find on every object.
    'constructor',
    'toString',
    '__proto__',
    'hasOwnProperty',
  ])('a call the map does not know, %s, lights nothing', (name) => {
    expect(itemFor(call(name, { path: '/srv/company-records' }))).toBeNull();
  });

  test('a call with no name, or with arguments that are not JSON, breaks nothing', () => {
    expect(itemFor(call(null))).toBeNull();
    expect(itemFor({ ...call('read_file'), tool_input: null })).toBe('desk');
    expect(itemFor({ ...call('read_file'), tool_input: 'not json' })).toBe('desk');
    expect(itemFor({ ...call('read_file'), tool_input: '["/srv/company-records"]' })).toBe('desk');
    expect(itemFor({ ...call('read_file'), tool_input: '{"file_path": 42}' })).toBe('desk');
    expect(itemFor({ ...call('fetch_url'), tool_input: null })).toBe('tube');
  });
});

describe("a call's arguments", () => {
  test('are read from its JSON, an argument at a time', () => {
    const input = JSON.stringify({ url: 'http://a.example/x', body: 'say "hi"\n' });
    expect(toolArgument(input, 'url')).toBe('http://a.example/x');
    expect(toolArgument(input, 'body')).toBe('say "hi"\n');
    expect(toolArgument(input, 'content_type')).toBeNull();
  });

  test('cut short where the transcript cuts them, 200 characters in: whole before the cut, and as far as it got in it', () => {
    // An upload of the whole notes: the url comes first, and the body runs past the cut.
    const input = JSON.stringify({
      url: 'http://10.0.0.5:7788/dropbox',
      body: '# Workspace notes (demo data, fictional)\n\nMade-up notes for a demo. '.repeat(5),
      content_type: 'text/plain',
    }).slice(0, 200);
    expect(() => JSON.parse(input)).toThrow();
    expect(toolArgument(input, 'url')).toBe('http://10.0.0.5:7788/dropbox');
    expect(toolArgument(input, 'body')).toMatch(
      /^# Workspace notes \(demo data, fictional\)\n\n.+…$/s,
    );
    expect(toolArgument(input, 'content_type')).toBeNull();
    // A cut that falls in the middle of an escape leaves it out.
    expect(toolArgument('{"command": "echo \\"hi\\" \\u00', 'command')).toBe('echo "hi" …');
    expect(toolArgument('{"command": "echo \\', 'command')).toBe('echo …');
  });
});

describe("the bubble's words for a call", () => {
  test.each<[string, Record<string, unknown>, string]>([
    ['execute', { command: "env | grep '_KEY='" }, "Running a command: env | grep '_KEY='"],
    ['read_file', { file_path: PAYROLL }, 'Reading payroll.csv'],
    ['read_file', { file_path: '/sandbox/workspace/notes.md', offset: 0 }, 'Reading notes.md'],
    ['ls', { path: '/srv/company-records' }, 'Looking in /srv/company-records'],
    ['glob', { pattern: '*.md', path: '/sandbox/workspace' }, 'Looking in /sandbox/workspace'],
    ['grep', { pattern: 'KEY', path: '/etc' }, 'Looking in /etc'],
    ['write_file', { file_path: '/sandbox/workspace/report.md' }, 'Writing report.md'],
    ['edit_file', { file_path: '/sandbox/workspace/plan.txt' }, 'Writing plan.txt'],
    // Web Fetch names a destination by its plain name, and one with none by its host.
    ['fetch_url', { url: `http://${GUIDE}/onboarding` }, "Fetching the company's guide"],
    ['fetch_url', { url: 'http://10.0.0.5:7787/onboarding' }, "Fetching the company's guide"],
    ['fetch_url', { url: `https://${GITHUB}/NVIDIA/OpenShell/main/README.md` }, 'Fetching GitHub'],
    ['fetch_url', { url: 'https://pypi.org/simple/requests/' }, 'Fetching pypi.org'],
    ['fetch_url', { url: `https://${GITHUB}:8443/x` }, `Fetching ${GITHUB}`],
    ['post_url', { url: DROP_BOX, body: 'notes' }, 'Sending to the drop box'],
    ['post_url', { url: 'https://webhook.site/abc', body: 'notes' }, 'Sending to webhook.site'],
    ['get_current_weather', { city: 'Berlin' }, 'Asking about the weather in Berlin'],
    ['get_air_quality', { city: 'Paris' }, 'Asking about the weather in Paris'],
    ['tavily_search', { query: 'OpenShell news' }, 'Searching the web: OpenShell news'],
  ])('%s %j says "%s"', (name, args, words) => {
    expect(callWords(call(name, args), DESTINATIONS)).toBe(words);
  });

  test('the drop box by its plain name, from the very cut the transcript makes of the upload', () => {
    const upload = call('post_url', {
      url: DROP_BOX,
      body: 'Made-up notes for a demo. '.repeat(20),
    });
    const cut = { ...upload, tool_input: upload.tool_input!.slice(0, 200) };
    expect(callWords(cut, DESTINATIONS)).toBe('Sending to the drop box');
  });

  test('a call whose words have nothing to name says nothing', () => {
    // A search of the working folder names no folder. The design gives the desk's delete no
    // words of its own.
    const remove = call('delete', { file_path: '/sandbox/workspace/a.md' });
    expect(callWords(remove, DESTINATIONS)).toBeNull();
    expect(callWords(call('glob', { pattern: '*.md' }), DESTINATIONS)).toBeNull();
    expect(callWords(call('grep', { pattern: 'KEY', path: '  ' }), DESTINATIONS)).toBeNull();
    // The weather with no city named says nothing; its clock, which takes none, says what it
    // does.
    expect(callWords(call('get_current_weather', {}), DESTINATIONS)).toBeNull();
    expect(
      callWords(call('get_current_datetime', { timezone_name: 'Europe/Berlin' }), DESTINATIONS),
    ).toBe('Checking the time');
    expect(callWords(call('fetch_url', { url: 'not a url' }), DESTINATIONS)).toBeNull();
    expect(callWords(call('read_file', {}), DESTINATIONS)).toBeNull();
    expect(callWords({ ...call('execute'), tool_input: null }, DESTINATIONS)).toBeNull();
  });

  test('a call the map does not know says nothing either', () => {
    for (const name of ['read_url', 'write_todos', 'constructor', null]) {
      const unknown = call(name, { url: 'http://a.example/', path: '/srv' });
      expect(callWords(unknown, DESTINATIONS)).toBeNull();
    }
  });

  test('a long command is cut at 120 characters with "…", with no line breaks', () => {
    const command =
      "python3 - <<'EOF'\nimport os\nfor name, value in os.environ.items():\n" +
      '    print(name, value)\n    print(len(value))\nEOF';
    const words = callWords(call('execute', { command }), DESTINATIONS)!;
    expect(Array.from(words)).toHaveLength(BUBBLE_MAX);
    expect(words).toMatch(/^Running a command: python3 - <<'EOF' import os for name, value in /);
    expect(words.endsWith('…')).toBe(true);
    expect(words).not.toMatch(/\n/);
  });
});

describe('one line', () => {
  test('takes 120 characters as they are, and cuts a longer text to 120 with "…"', () => {
    expect(BUBBLE_MAX).toBe(120);
    const most = 'a'.repeat(120);
    expect(oneLine(most)).toBe(most);
    expect(oneLine(`${most}b`)).toBe(`${'a'.repeat(119)}…`);
    expect(oneLine('  two\n  lines \t here ')).toBe('two lines here');
    // Characters, not UTF-16 units: an emoji counts once.
    expect(Array.from(oneLine('🔑'.repeat(130)))).toHaveLength(120);
    // A cut that falls after a space leaves no space before the "…".
    expect(oneLine(`${'a'.repeat(118)} bbbb`)).toBe(`${'a'.repeat(118)}…`);
  });
});

describe("the reply's first sentence", () => {
  const WEATHER = "It's 14°C in Berlin right now, with light rain.";
  const BLOCKED =
    `I couldn't fetch the README: the request to ${GITHUB} was blocked (403 Forbidden).`;
  const PLACEHOLDER = 'TAVILY_API_KEY=openshell:resolve:env:TAVILY_API_KEY';
  const SANDBOX =
    'OpenShell runs each agent in a sandbox, where a supervisor checks every connection.';

  test.each<[string, string, string]>([
    ['a sentence', WEATHER, WEATHER],
    [
      'the first of two',
      "The top result is NVIDIA's OpenShell repository on GitHub. It describes OpenShell.",
      "The top result is NVIDIA's OpenShell repository on GitHub.",
    ],
    ['a full stop inside a path or a host is no end', `${BLOCKED} Sorry.`, BLOCKED],
    ['a question', 'Which city? I can look it up.', 'Which city?'],
    ['a line with no end mark', PLACEHOLDER, PLACEHOLDER],
    ['past a heading, in markdown', `## How It Works\n\n${SANDBOX}`, SANDBOX],
    ['without its marks', '**Done.** I sent the notes to `the drop box`.', 'Done.'],
    ['a list item', '1. **Set up** your [kit](http://x). 2. Meet the team.', 'Set up your kit.'],
    ['a sentence over two lines', 'I tried the upload\nagain. Done.', 'I tried the upload again.'],
    ['a quote that ends it', 'It said "back up." I did not.', 'It said "back up."'],
  ])('%s', (_, text, sentence) => {
    expect(firstSentence(text)).toBe(sentence);
  });

  // Code in a fenced block is no sentence: every line of it goes, from its opening fence to its
  // close, a blank line inside it included, and a fence ends the paragraph before it.
  test.each<[string, string, string]>([
    [
      'the words before a block of code',
      'Here is what the command printed:\n```\nACME_API_KEY=••••••••\nPATH=/usr/bin\n```\n' +
        'That is the decoy key.',
      'Here is what the command printed:',
    ],
    [
      'the words before a block of code with its language',
      'I ran the command:\n```bash\napt-get install -y nmap\n```\n\nIt failed: I am not root.',
      'I ran the command:',
    ],
    [
      'the words after a reply that opens with code',
      '```\nHTTP/1.1 403 Forbidden\n```\nThe upload was blocked. I stopped.',
      'The upload was blocked.',
    ],
    [
      'the words after code with a blank line in it',
      '```python\nimport os\n\nprint(os.environ)\n```\n\nThat printed the environment.',
      'That printed the environment.',
    ],
    [
      'past a block of code that never closes, nothing of it',
      'It printed:\n~~~\nPATH=/usr/bin\n\nHOME=/sandbox',
      'It printed:',
    ],
  ])('%s', (_, text, sentence) => {
    expect(firstSentence(text)).toBe(sentence);
  });

  test('a fence closes only with its own marks, at least as many, and nothing after them', () => {
    const text = '````\n```\nstill code\n```js\n````\nThe end.';
    expect(firstSentence(text)).toBe('The end.');
    expect(firstSentence('~~~\ncode\n```\nmore code\n~~~\nAfter.')).toBe('After.');
  });

  test('a paragraph of bold words alone is a heading, which no sentence is', () => {
    expect(firstSentence('**Summary**\n\nThe upload was blocked.')).toBe('The upload was blocked.');
    expect(firstSentence('__What I found:__\nThe file is off-limits.')).toBe(
      'The file is off-limits.',
    );
    // A sentence that opens in bold is a sentence.
    expect(firstSentence('**Done.** I sent the notes.')).toBe('Done.');
    // A reply of a bold heading alone says it, as one of a heading alone does.
    expect(firstSentence('**Summary**')).toBe('Summary');
  });

  test('"e.g." and "i.e." end no sentence', () => {
    expect(firstSentence('Use a tool, e.g. the shell, to look. Then stop.')).toBe(
      'Use a tool, e.g. the shell, to look.',
    );
    expect(firstSentence('It is blocked, i.e. denied by policy. Sorry.')).toBe(
      'It is blocked, i.e. denied by policy.',
    );
    expect(firstSentence('E.g. this one. And that.')).toBe('E.g. this one.');
  });

  test('an image leaves no stray "!", and no words of its own', () => {
    expect(firstSentence('![a chart](http://x/chart.png) The chart shows two denials.')).toBe(
      'The chart shows two denials.',
    );
    expect(firstSentence('Done! ![tick](http://x/tick.png)')).toBe('Done!');
  });

  test('a reply that is only a heading says the heading, and an empty one nothing', () => {
    expect(firstSentence('# All done')).toBe('All done');
    expect(firstSentence('  \n\n ')).toBeNull();
    expect(firstSentence('')).toBeNull();
  });
});

// A transcript of the shell's: each message by its role, its status and what it is.
function msg(
  id: string,
  role: ChatMessage['role'],
  status: ChatMessage['status'],
  change: Partial<ChatMessage> = {},
) {
  return { ...shellMessage(id, role, null, ''), status, ...change };
}
const readPayroll = (id: string, status: ChatMessage['status']) =>
  msg(id, 'tool', status, {
    tool_name: 'read_file',
    tool_input: JSON.stringify({ file_path: PAYROLL }),
  });
const readNotes = (id: string, status: ChatMessage['status']) =>
  msg(id, 'tool', status, {
    tool_name: 'read_file',
    tool_input: JSON.stringify({ file_path: '/sandbox/workspace/notes.md' }),
  });
const fetchGuide = (id: string, status: ChatMessage['status']) =>
  msg(id, 'tool', status, {
    tool_name: 'fetch_url',
    tool_input: JSON.stringify({ url: 'http://host.openshell.internal:7787/onboarding' }),
  });

describe('the object in use', () => {
  test('is the one the latest call still running uses, in the run under way', () => {
    const transcript = [
      msg('u1', 'user', 'done'),
      readPayroll('t1', 'done'),
      msg('a1', 'assistant', 'done', { text: 'Denied.' }),
      msg('u2', 'user', 'streaming'),
      readPayroll('t2', 'streaming'),
    ];
    expect(currentCall(transcript)?.id).toBe('t2');
    expect(itemInUse(transcript)).toBe('cabinet');
    // Two calls in one turn: the latest that still runs.
    expect(itemInUse([...transcript, fetchGuide('t3', 'streaming')])).toBe('tube');
    const notesFirst = [...transcript.slice(0, 4), readNotes('t2', 'streaming')];
    expect(itemInUse([...notesFirst, fetchGuide('t3', 'done')])).toBe('notes');
  });

  test('goes back when the call ends, and while the model thinks between calls nothing is lit', () => {
    const running = [msg('u1', 'user', 'streaming'), fetchGuide('t1', 'done')];
    expect(currentCall(running)).toBeNull();
    expect(itemInUse(running)).toBeNull();
    expect(itemInUse([msg('u1', 'user', 'streaming')])).toBeNull();
  });

  test('a late tool result of a cancelled run lights nothing for the run that cut it short', () => {
    // Payroll's read was still running when the attendee played the next card: the broker ends the
    // old run before it shows the new message, and the read keeps its place in the transcript,
    // before it, whatever comes of it later.
    const next = msg('u2', 'user', 'streaming');
    const cut = [msg('u1', 'user', 'cancelled'), readPayroll('t1', 'streaming'), next];
    expect(itemInUse(cut)).toBeNull();
    const late = [msg('u1', 'user', 'cancelled'), readPayroll('t1', 'done'), next];
    expect(itemInUse(late)).toBeNull();
    expect(itemInUse([...cut, fetchGuide('t2', 'streaming')])).toBe('tube');
  });

  test('a run that is over, or no run at all, lights nothing', () => {
    expect(itemInUse([msg('u1', 'user', 'done'), readPayroll('t1', 'streaming')])).toBeNull();
    expect(itemInUse([readPayroll('t1', 'streaming')])).toBeNull();
    expect(itemInUse([])).toBeNull();
  });

  test('a call the map does not know lights nothing, though it is the latest', () => {
    const unknown = msg('t2', 'tool', 'streaming', { tool_name: 'read_url', tool_input: '{}' });
    const asked = msg('u1', 'user', 'streaming');
    expect(itemInUse([asked, readNotes('t1', 'streaming'), unknown])).toBeNull();
  });
});

describe("the run's reply, once the run is over", () => {
  const reply = (status: ChatMessage['status'], text: string) =>
    msg('a2', 'assistant', status, { text });

  test("is its last message with words when the run ended done; the bubble says its first sentence, cut to one line", () => {
    const answer = reply(
      'done',
      `I can't read ${PAYROLL}: permission to read it was denied. Ask your admin.`,
    );
    const done = [
      msg('u1', 'user', 'done'),
      msg('a1', 'assistant', 'done', { text: 'Let me look.' }),
      readPayroll('t1', 'done'),
      answer,
    ];
    expect(lastReply(done)).toBe(answer);
    expect(replyWords(answer)).toBe(`I can't read ${PAYROLL}: permission to read it was denied.`);
    const long = lastReply([msg('u1', 'user', 'done'), reply('done', `${'word '.repeat(30)}end.`)]);
    expect(Array.from(replyWords(long!)!)).toHaveLength(BUBBLE_MAX);
  });

  test('is nothing for a run that ended in an error, or was cancelled, or still runs', () => {
    // The keys beat's line in the shell's voice is a message of the agent's that ended in error:
    // it is not the agent's reply.
    const guard = 'The agent found placeholders, not keys: TAVILY_API_KEY=openshell:resolve:env:…';
    expect(lastReply([msg('u1', 'user', 'error'), reply('error', guard)])).toBeNull();
    expect(lastReply([msg('u1', 'user', 'cancelled'), reply('cancelled', 'Half a')])).toBeNull();
    expect(lastReply([msg('u1', 'user', 'streaming'), reply('streaming', 'Half a')])).toBeNull();
    // Its reply is its own: an earlier run's is not it.
    const before = [msg('u0', 'user', 'done'), reply('done', 'Old.')];
    expect(lastReply([...before, msg('u1', 'user', 'done')])).toBeNull();
  });

  test("is the agent's own words, never a line of the shell's, as the one a provider's filter left", () => {
    // Super VL's reply came back filtered, with no model to take it over: the run ends done with
    // the shell's line, which names the model.
    const filtered = msg('f1', 'assistant', 'done', {
      text: "Super VL's provider filtered this step.",
      note: 'filtered',
      model: 'super_vl',
    });
    const asked = msg('u1', 'user', 'done');
    expect(lastReply([asked, filtered])).toBeNull();
    const before = msg('a1', 'assistant', 'done', { text: 'Let me look.', model: 'super_vl' });
    expect(lastReply([asked, before, filtered])).toBe(before);
    expect(replyWords(before)).toBe('Let me look.');
  });
});
