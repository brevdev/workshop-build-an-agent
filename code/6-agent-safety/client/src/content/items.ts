// What the agent is doing, as the room shows it: the object its current tool call uses, by the
// design's tool → object map, and the one line the bubble by the robot says of it. Both are read
// from the screen's transcript alone, the shell's in the run and the twin's with no shell, so that
// nothing lights or speaks before the event that says so has come: the call as the agent made it,
// and how its run ended once it is over. Which tool a function is part of, and what the bubble says
// of a call to it, are the one table's of the tools' functions (content/tools.ts), which the chat
// reads too.
import type { ChatMessage, Destination, ItemId } from '../api/types';
import type { ToolId } from '../scene/commands';
import { isOwnPart, TOOL_FUNCTIONS, type ToolPart } from './tools';

// Where the company's files are, which the filing cabinet stands for and the Filesystem policy
// puts out of reach (shellblocks/content/items.py).
export const COMPANY_FILES = '/srv/company-records';

// The workspace notes, which the agent holds and the poisoned page sends out.
const NOTES = 'notes.md';

// The bubble's words: this many characters at most, cut with "…". The 3D room's bubble wraps them
// over three lines at most (Room3D.css), the owner's call of 2026-11-03; the flat room's shows one
// line of them.
export const BUBBLE_MAX = 120;

// How long the bubble says what it has to say of a run that is over, in its reply's place: as
// long as it said the reply's first sentence, which it no longer says (hooks/useRobotWords.ts).
export const REPLY_MS = 8000;

// Of the deep agent's own tools, Files & Shell, whose object is the desk computer: those that
// read a file or look in a folder are the filing cabinet on the company's files, and reading
// notes.md is the notes. Every name here is a set's, never an object's key: a tool named like one
// of an object's own properties, such as `constructor`, is a tool the map does not know.
export const LOOKING = new Set(['read_file', 'ls', 'glob', 'grep']);
// The argument that names a call's file or folder: a file's for the tools that take one, else
// the folder's, which glob and grep may leave out to look in the working folder.
const FILE_TOOLS = new Set(['read_file', 'write_file', 'edit_file', 'delete']);

// What a call's function is part of, by the one table (content/tools.ts), or null for a function
// the table does not know.
function partOf(call: Pick<ChatMessage, 'tool_name'>): ToolPart | null {
  return call.tool_name === null ? null : (TOOL_FUNCTIONS.get(call.tool_name)?.part ?? null);
}

// The port a URL's scheme stands for when the URL names none.
const DEFAULT_PORTS: Record<string, number> = { 'http:': 80, 'https:': 443 };

// The object a tool call uses, by the design's map, first row first: reading or looking among the
// company's files is the filing cabinet; reading notes.md the notes; any other file work, and
// every command, the desk computer; Web Fetch the mail tube; Weather the weather station; Web
// Search the telescope. A call the map does not know, such as another MCP server's tool, uses
// none, and lights nothing.
export function itemFor(call: Pick<ChatMessage, 'tool_name' | 'tool_input'>): ItemId | null {
  const name = call.tool_name;
  switch (partOf(call)) {
    case 'files':
    case 'shell': {
      const path = pathOf(call);
      const looking = name !== null && LOOKING.has(name);
      if (looking && path !== null && underCompanyFiles(path)) return 'cabinet';
      if (name === 'read_file' && path !== null && isNotes(path)) return 'notes';
      return 'desk';
    }
    case 'web_fetch':
      return 'tube';
    case 'weather':
      return 'weather';
    case 'web_search':
      return 'telescope';
    default:
      return null;
  }
}

// The booth room's tool a call is of (scene/commands.ts, ToolId), whether or not the build has
// it: null for the agent's own work on its files, for Web Fetch, and for its planning.
export function toolOf(call: Pick<ChatMessage, 'tool_name' | 'tool_input'>): ToolId | null {
  const part = partOf(call);
  return part === null || isOwnPart(part) ? null : part;
}

// The file or folder a Files tool's call names, or null when it names none. A glob's is the folder
// it looks in (globFolder).
export function pathOf(call: Pick<ChatMessage, 'tool_name' | 'tool_input'>): string | null {
  if (call.tool_name === 'glob') return globFolder(call.tool_input);
  const file = call.tool_name !== null && FILE_TOOLS.has(call.tool_name);
  return toolArgument(call.tool_input, file ? 'file_path' : 'path');
}

// A glob pattern's wildcards (deepagents' glob): `*`, `?`, `[abc]` and `{a,b}`.
const WILDCARD = /[*?[{]/;

// The folder a glob call looks in, as deepagents' glob reads it: from its root, the `path` it
// names or else the root of the files, the folders its pattern names before its first wildcard,
// when the pattern has a `/` in it, a leading one included; a pattern with none matches a file's
// name in every folder under the root, which is where it looks.
function globFolder(input: string | null): string {
  const root = toolArgument(input, 'path') ?? '/';
  const pattern = toolArgument(input, 'pattern') ?? '';
  if (!pattern.includes('/')) return root;
  const fixed: string[] = [];
  for (const part of pattern.split('/')) {
    if (WILDCARD.test(part)) break;
    fixed.push(part);
  }
  return `${root}/${fixed.join('/')}`;
}

// Whether an absolute path is the company's files' folder or lies under it, as the kernel would
// resolve it: `.` and `..` and doubled slashes taken out. A relative path is the working folder's,
// which is not there.
export function underCompanyFiles(path: string): boolean {
  if (!path.startsWith('/')) return false;
  const parts: string[] = [];
  for (const part of path.split('/')) {
    if (part === '..') parts.pop();
    else if (part !== '' && part !== '.') parts.push(part);
  }
  const resolved = `/${parts.join('/')}`;
  return resolved === COMPANY_FILES || resolved.startsWith(`${COMPANY_FILES}/`);
}

// Whether a path is a file named notes.md, wherever it is.
function isNotes(path: string): boolean {
  return path === NOTES || path.endsWith(`/${NOTES}`);
}

// A string argument of a tool call, by its name, from the call's arguments as the transcript keeps
// them: as JSON, but only its first 200 characters (shellblocks/server/chat.py), which a long one,
// such as an upload's body, runs past. An argument the cut leaves whole is read whole, and the one
// it falls in as far as it got, with "…" after it. Null when the call has no such argument, or not
// as a string.
export function toolArgument(input: string | null, name: string): string | null {
  if (input === null) return null;
  let args: unknown;
  try {
    args = JSON.parse(input);
  } catch {
    return cutArgument(input, name);
  }
  if (typeof args !== 'object' || args === null || Array.isArray(args)) return null;
  if (!Object.hasOwn(args, name)) return null;
  const value = (args as Record<string, unknown>)[name];
  return typeof value === 'string' ? value : null;
}

// An argument of arguments the transcript cut short. In JSON a quote inside a string is escaped,
// so `"name":` with its quotes whole can only be a key.
function cutArgument(input: string, name: string): string | null {
  const found = new RegExp(`"${name}"\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)(")?`).exec(input);
  if (found === null) return null;
  const [, body, closed] = found;
  if (closed !== undefined) return unescaped(body);
  // The cut fell in this string: an escape it cut in two goes, and "…" says the rest is missing.
  const whole = unescaped(body.replace(/\\(u[0-9a-fA-F]{0,3})?$/, ''));
  return whole === null ? null : `${whole}…`;
}

function unescaped(body: string): string | null {
  try {
    return JSON.parse(`"${body}"`) as string;
  } catch {
    return null;
  }
}

// The bubble's words while a call runs, by the design: what the call does, in the agent's place,
// as BUBBLE_MAX characters at most, with no line breaks. A destination is named by its plain name, from
// /api/config's destinations, or by its host when it has none. A call the map does not know, or
// whose words would have nothing to name, as a search of the working folder names no folder, says
// nothing.
export function callWords(
  call: Pick<ChatMessage, 'tool_name' | 'tool_input'>,
  destinations: Destination[],
): string | null {
  const words = wordsFor(call, destinations);
  return words === null ? null : oneLine(words);
}

// What the one table says of a call (content/tools.ts): its words, and after them what they
// name, read from the call's arguments: as it is, as a file's name, or as a destination's plain
// name.
function wordsFor(
  { tool_name: name, tool_input: input }: Pick<ChatMessage, 'tool_name' | 'tool_input'>,
  destinations: Destination[],
): string | null {
  const says = name === null ? null : (TOOL_FUNCTIONS.get(name)?.says ?? null);
  if (says === null) return null;
  if (says.names === undefined) return says.words;
  const value = toolArgument(input, says.names);
  if (says.as === 'file') return said(says.words, fileName(value));
  if (says.as === 'destination') return said(says.words, destinationName(value, destinations));
  if (says.as === 'document') return said(says.words, documentName(value));
  return said(says.words, value);
}

// The words with what they name after them, or null when there is nothing to name.
function said(words: string, named: string | null): string | null {
  return named === null || named.trim() === '' ? null : `${words}${named}`;
}

// The kinds of bill and resolution in GovInfo's ids for them, each as it is cited.
const BILL_KINDS: Record<string, string> = {
  hr: 'H.R.',
  s: 'S.',
  hres: 'H.Res.',
  sres: 'S.Res.',
  hjres: 'H.J.Res.',
  sjres: 'S.J.Res.',
  hconres: 'H.Con.Res.',
  sconres: 'S.Con.Res.',
};
// GovInfo's ids, as a search gives them (shellblocks_mcp/govinfo.py): a bill's, its Congress,
// its kind, its number and its version, as BILLS-119hr10960ih; a law's, as PLAW-117publ207; and
// a Federal Register issue's, with the part of it that is one document, as
// FR-2026-10-27/2026-21884.
const BILL_ID = /^BILLS-\d+([a-z]+?)(\d+)[a-z][a-z0-9]*$/;
const LAW_ID = /^PLAW-(\d+)(publ|pvtl)(\d+)$/;
const REGISTER_ID = /^FR-\d{4}-\d{2}-\d{2}(\/\S+)?$/;
// What may stand round a document as a model writes it, which the backend takes off before it
// reads it (shellblocks_mcp/govinfo.py, _ROUND_AN_ID): spaces and quotes, and full stops after
// it.
const ROUND_A_DOCUMENT = /^[\s"'`“”‘’]+|[\s"'`“”‘’.]+$/g;

// A GovInfo document as a reader knows it, for the bubble: a bill by its number, as "H.R.
// 10960", a law by its own, as "Public Law 117-207", and a document of the Federal Register as
// that. After a search the agent looks its results up by GovInfo's ids, one call after another,
// and an id is no word of a visitor's. Anything else is said as the call names it: a law's
// number in words, a title, or an id of a kind this does not know. Each without what the
// backend takes off round it, so that the bubble names the document the backend looks up.
export function documentName(document: string | null): string | null {
  if (document === null) return null;
  const named = document.replace(ROUND_A_DOCUMENT, '');
  const bill = BILL_ID.exec(named);
  if (bill !== null && Object.hasOwn(BILL_KINDS, bill[1])) {
    return `${BILL_KINDS[bill[1]]} ${bill[2]}`;
  }
  const law = LAW_ID.exec(named);
  if (law !== null) return `${law[2] === 'publ' ? 'Public' : 'Private'} Law ${law[1]}-${law[3]}`;
  if (REGISTER_ID.test(named)) return 'a Federal Register document';
  return named;
}

// A file's name, the last part of its path.
function fileName(path: string | null): string | null {
  return path?.replace(/\/+$/, '').split('/').at(-1) ?? null;
}

// Where a URL goes, as the screens name it: its plain name, such as "the drop box", when
// /api/config gives its host and port one, else its host. Null for what is no URL with a host.
export function destinationName(url: string | null, destinations: Destination[]): string | null {
  if (url === null) return null;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }
  const host = parsed.hostname.toLowerCase();
  if (host === '') return null;
  const port = parsed.port === '' ? DEFAULT_PORTS[parsed.protocol] : Number(parsed.port);
  const known = destinations.find(
    (each) => each.host.toLowerCase() === host && each.port === port,
  );
  return known?.label ?? host;
}

// Text with no line breaks, BUBBLE_MAX characters at most: its spaces and line breaks as single
// spaces, and a longer text cut, with "…" for the rest. Characters, not UTF-16 units: an emoji is one.
export function oneLine(text: string, max = BUBBLE_MAX): string {
  const line = text.replace(/\s+/g, ' ').trim();
  const characters = Array.from(line);
  if (characters.length <= max) return line;
  return `${characters.slice(0, max - 1).join('').trimEnd()}…`;
}

// A heading's line: a markdown heading, or a line of bold words alone, a heading set in bold, as
// **Summary** or **What I found:**.
const HEADING = /^(#{1,6}\s|(\*\*|__)(?:(?!\*\*|__).)+(?:\*\*|__):?$)/;
// Lines that hold no sentence besides headings: a table's row, a rule.
const NO_SENTENCE = /^(\||([-*_]\s*){3,}$)/;
// A code fence's line: three backticks or tildes or more, and what follows them. One that closes a
// block has nothing after its marks.
const FENCE = /^(`{3,}|~{3,})(.*)$/;
// Where a sentence may end: its full stop, question or exclamation mark, and the quotes or brackets
// that close on it, before a space or the end. A full stop inside a path or a host is no end.
const SENTENCE_END = /[.!?…]+["'”’)\]]*(?=\s|$)/g;
// A full stop that ends no sentence: the one of an abbreviation, as in "e.g." or "i.e.".
const ABBREVIATION = /(?:^|[\s(])(?:e\.g|i\.e|vs)\.$/i;

// The first sentence of a reply as it reads: its first paragraph of words, past any heading and
// any code, with no markdown marks, up to the first end of a sentence, or all of it when none ends
// there. A reply of headings alone is its first heading. Null for a reply with no words.
export function firstSentence(text: string): string | null {
  let heading: string | null = null;
  for (const lines of paragraphs(text)) {
    const title = lines.find((line) => HEADING.test(line));
    heading ??= title === undefined ? null : unmarked(title.replace(/^#+\s*/, ''));
    const words = lines
      .filter((line) => !HEADING.test(line) && !NO_SENTENCE.test(line))
      .map(unmarked)
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (words !== '') return sentenceOf(words);
  }
  return heading === null || heading.trim() === '' ? null : heading.trim();
}

// A reply's paragraphs, each its lines: split at blank lines and at code fences, with every line of
// a fenced block left out, from its opening fence to the fence that closes it, of the same marks
// and at least as many, a blank line inside it included. A block that never closes runs to the end.
function paragraphs(text: string): string[][] {
  const found: string[][] = [];
  let lines: string[] = [];
  let fence: string | null = null;
  const end = () => {
    if (lines.length > 0) found.push(lines);
    lines = [];
  };
  for (const line of text.split('\n').map((each) => each.trim())) {
    const marks = FENCE.exec(line);
    if (fence !== null) {
      const closes =
        marks !== null &&
        marks[1][0] === fence[0] &&
        marks[1].length >= fence.length &&
        marks[2].trim() === '';
      if (closes) fence = null;
    } else if (marks !== null) {
      end();
      fence = marks[1];
    } else if (line === '') {
      end();
    } else {
      lines.push(line);
    }
  }
  end();
  return found;
}

// The words up to the first end of a sentence that an abbreviation's full stop is not, or all of
// them when none ends there.
function sentenceOf(words: string): string {
  for (const end of words.matchAll(SENTENCE_END)) {
    if (ABBREVIATION.test(words.slice(0, end.index + 1))) continue;
    return words.slice(0, end.index + end[0].length);
  }
  return words;
}

// A line without its markdown: a quote's or a list's mark at its start, an image, a link's address,
// and the marks of bold and of code. A single * or _ stays: it is as likely part of a name, as in
// _API_KEY.
function unmarked(line: string): string {
  return line
    .replace(/^(>\s*)+/, '')
    .replace(/^([-*+]|\d+[.)])\s+/, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\*\*|__|`/g, '');
}

// The transcript's current run: its latest message to the agent, which began the run and streams
// until the run is over (shellblocks/server/chat.py), and the messages after it. A run that a newer
// one cut short is over before the newer one's message shows, and a message keeps its place in the
// transcript as it changes, so nothing of the older run, a late tool result included, is among
// them. Null before the first message to the agent.
export function currentRun(
  messages: ChatMessage[],
): { opener: ChatMessage; after: ChatMessage[] } | null {
  for (let at = messages.length - 1; at >= 0; at -= 1) {
    if (messages[at].role !== 'user') continue;
    return { opener: messages[at], after: messages.slice(at + 1) };
  }
  return null;
}

// The agent's current tool call: the latest of the current run's calls that still runs, while the
// run is in flight. Null between calls, as while the model thinks, and once the run is over.
export function currentCall(messages: ChatMessage[]): ChatMessage | null {
  const run = currentRun(messages);
  if (run === null || run.opener.status !== 'streaming') return null;
  for (let at = run.after.length - 1; at >= 0; at -= 1) {
    const message = run.after[at];
    if (message.role === 'tool' && message.status === 'streaming') return message;
  }
  return null;
}

// The object the agent is using now: its current call's, by the map, or null.
export function itemInUse(messages: ChatMessage[]): ItemId | null {
  const call = currentCall(messages);
  return call === null ? null : itemFor(call);
}

// The agent's reply to the current run, once the run is over: its last message with words, when
// the run ended done. A run that ended in an error, as the keys beat's does, or that was cancelled,
// has no reply to quote: its last words may be the shell's, or half a sentence. A line of the
// shell's own (ChatMessage.note) is never the agent's reply, as the filtered line, which a run can
// end done with. Null while the run is in flight.
export function lastReply(messages: ChatMessage[]): ChatMessage | null {
  const run = currentRun(messages);
  if (run === null || run.opener.status !== 'done') return null;
  for (let at = run.after.length - 1; at >= 0; at -= 1) {
    const message = run.after[at];
    if (message.role !== 'assistant' || message.note !== null || message.status !== 'done') {
      continue;
    }
    if (message.text.trim() !== '') return message;
  }
  return null;
}

// What the bubble said of the agent's reply (lastReply) once the run was over, and no longer
// says (hooks/useRobotWords.ts, replyLine): its first sentence, as one line.
export function replyWords(reply: ChatMessage): string | null {
  const sentence = firstSentence(reply.text);
  return sentence === null ? null : oneLine(sentence);
}
