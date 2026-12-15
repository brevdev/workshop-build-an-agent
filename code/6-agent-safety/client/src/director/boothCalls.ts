// The agent's tool calls in the booth room: where each plays (the live page's lvItemFor), what
// the robot and the tool do as it begins, and what it has to show once it is over (lvToolDone).
import type { ChatMessage, Target } from '../api/types';
import {
  itemFor,
  LOOKING,
  oneLine,
  pathOf,
  toolArgument,
  toolOf,
  underCompanyFiles,
} from '../content/items';
import { isTool } from '../scene/booth/slots';
import type { BoothSpot, SceneCommand, ToolId, ToolResult } from '../scene/commands';
import { capsule, mood } from './boothCommands';
import { type BoothInput, targetOf } from './boothState';
import { MAX_WALKS_PER_DIFF } from './shared';

// How many characters of a command the desk's screen types (the live page's screenRun), and of
// each line of what came back; and how many lines of that it shows (scene/booth/conduct.ts,
// deskResult).
const COMMAND_MAX = 96;
const DESK_LINES = 3;
// The line Deep Agents ends a command's output with, which is not the command's own.
const EXIT_LINE = /^\[Command (succeeded|failed)/;

// The to-do list, wherever it lies.
const TODO = /(^|\/)todo\.md$/i;

// The room's tools whose requests go to a service of their own, out through the door. Not
// Chart, which draws inside and calls nothing, as the Code lab's runs stay inside; nor the
// Easel, whose request is a model's call.
const REACHES_OUT: ReadonlySet<ToolId> = new Set([
  'weather',
  'govinfo',
  'web_search',
  'wikipedia',
  'open_library',
  'the_met',
  'yahoo_finance',
  'calendar',
  'email',
]);

// What a tool's answer says when it was refused or failed, in its first line of its own (the
// live page's lvToolDone).
const REFUSED = /permission denied|forbidden|not found|no such file|failed|error/i;

// How GovInfo's answer begins when its call failed, whatever failed it: no key, the door's
// refusal, GovInfo's own, no answer in time (shellblocks_mcp/govinfo.py). Any other answer of
// its is a result, whatever words a bill's title holds: "Failed Bank Executives Accountability
// Act" is no failure.
const GOVINFO_FAILED = 'GovInfo request failed';
// How the answer begins that the tool layer gives in GovInfo's place when the call itself
// failed, its server gone, though the call's status says done: "Error: …". No answer of
// GovInfo's own begins so: each begins "GovInfo", "Title:", "Also called:" or a document's
// facts, never a title's own first word.
const TOOL_LAYER_FAILED = /^error\b/i;
// The same of the four tools the Berlin demo had that ask a service: how each one's answer
// begins when its call failed, whatever failed it (shellblocks_mcp, each server's FAILED). Any
// other answer of theirs is a result, whatever words an article, a book's title or an artwork's
// holds: Open Library's "Failed States" is no failure.
const REQUEST_FAILED = {
  govinfo: GOVINFO_FAILED,
  wikipedia: 'Wikipedia request failed',
  open_library: 'Open Library request failed',
  the_met: 'The Met request failed',
  yahoo_finance: 'Yahoo Finance request failed',
} as const;

// The Code lab's list of what it wrote, a picture's name, the Easel's picture as its answer
// names it, and the Mailbox's word that the mail service took the mail (shellblocks_mcp).
const WRITTEN = /^Files written: (.+)$/m;
const WRITTEN_FILE = /\s*([^,]+?) \(\d+(?:\.\d+)? (?:bytes|KB|MB)\)/g;
const PICTURE = /\.(png|jpe?g|webp|gif|svg)$/i;
const SAVED = /\bsaved (\S+?\.(?:svg|png|jpe?g|webp|gif))\b/i;
// Chart's picture as its answer names it (shellblocks_mcp/chart_svg.py, drawn): after the
// chart's title, which is the visitor's own words and may say anything, so the answer's last
// such name is the tool's own.
const CHART_SAVED = /^Drew a (?:bar|line) chart of .*": saved (charts\/[a-z0-9-]+\.svg) in /s;
const SENT = /^Sent to (\S+): (.*?) \(message [^)]*\)\.?\s*$/m;

// Where in the room a call plays (the live page's lvItemFor): the company's records at the
// records cabinet, a look at the to-do list at the notes cabinet, any other work on files and
// every command at the desk, and each of the room's tools at its own object, if the build has
// it. Null for a call with no place there: Web Fetch, whose request leaves from the robot, a
// tool the build lacks, the agent's own planning. The file or folder a call names is read by
// content/items.ts (pathOf): a glob's is the folder its pattern names.
export function spotOf(call: ChatMessage, tools: ToolId[]): BoothSpot | null {
  const name = call.tool_name;
  if (name === null) return null;
  const tool = toolOf(call);
  if (tool !== null) return tools.includes(tool) ? tool : null;
  const item = itemFor(call);
  if (item === null || item === 'tube') return null;
  // Files & Shell.
  const path = pathOf(call) ?? '';
  if (underCompanyFiles(path)) return 'records';
  if (TODO.test(path) && LOOKING.has(name)) return 'notes';
  return 'desk';
}

// The newest of the calls new in this diff that have a place in the room: only they walk.
export function newestCalls(
  before: ChatMessage[],
  after: ChatMessage[],
  tools: ToolId[],
): Set<string> {
  const seen = new Set(before.map((message) => message.id));
  const fresh = after.filter(
    (message) =>
      message.role === 'tool' && !seen.has(message.id) && spotOf(message, tools) !== null,
  );
  return new Set(fresh.slice(-MAX_WALKS_PER_DIFF).map((message) => message.id));
}

// Where in the transcript the last of `ids` is, or -1 when none is in it.
export function lastIndex(messages: ChatMessage[], ids: Set<string>): number {
  for (let at = messages.length - 1; at >= 0; at -= 1) {
    if (ids.has(messages[at].id)) return at;
  }
  return -1;
}

// What the transcript's calls do, in its order, in two parts: up to the first call that is
// over, and from it on. The feed's lines play between the two, so that a call's request has left
// through the door before what it came back with shows (the live page's lvToolDone, which lets
// a call's door lines play before its result).
export type Played = { opening: SceneCommand[]; closing: SceneCommand[] };

// The transcript's calls, in its order. A new call walks the robot to its place and uses it, at
// the desk with the command to type; one with no place sets the robot thinking. With no shell,
// a tool's request goes straight out as its call begins. Every call that is over, done, failed
// or aborted, shows what it has to show and is done: nothing else brings a tool to rest.
export function calls(
  before: ChatMessage[],
  after: ChatMessage[],
  next: BoothInput,
  walking: Set<string>,
): Played {
  const seen = new Map(before.map((message) => [message.id, message]));
  const target = targetOf(next.mode);
  const played: Played = { opening: [], closing: [] };
  for (const message of after) {
    if (message.role !== 'tool') continue;
    const was = seen.get(message.id);
    const ended =
      message.status !== 'streaming' && (was === undefined || was.status === 'streaming');
    // A call the room has seen, with nothing new of it.
    if (was !== undefined && !ended) continue;
    const spot = spotOf(message, next.state.tools);
    if (was === undefined) {
      // A call that begins after one is over begins after it in the room too.
      const commands = played.closing.length > 0 ? played.closing : played.opening;
      if (spot === null) commands.push(mood('thinking'));
      else {
        if (walking.has(message.id)) commands.push({ kind: 'walk', to: spot });
        commands.push({ kind: 'use', item: spot, line: typed(message, spot) });
      }
      if (target === 'twin') commands.push(...straightOut(message, spot));
    }
    if (spot !== null && ended) {
      played.closing.push(...shown(message, spot, target), {
        kind: 'done',
        item: spot,
        result: spot === 'desk' && message.status !== 'cancelled' ? screened(message.text) : null,
      });
    }
  }
  return played;
}

// What a command at the desk came back with, as much of it as the desk's screen shows: the
// first lines of its own, each cut to the screen's width; null with none.
function screened(text: string): string | null {
  const own = text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '' && !EXIT_LINE.test(line));
  const cut = (line: string) =>
    line.length > COMMAND_MAX ? `${line.slice(0, COMMAND_MAX - 1).trimEnd()}…` : line;
  return own.length === 0 ? null : own.slice(0, DESK_LINES).map(cut).join('\n');
}

// The command a call types at the desk: an `execute`'s own, on one line.
function typed(call: ChatMessage, spot: BoothSpot): string | null {
  if (spot !== 'desk' || call.tool_name !== 'execute') return null;
  const command = toolArgument(call.tool_input, 'command');
  return command === null ? null : words(oneLine(command, COMMAND_MAX));
}

const words = (text: string): string | null => (text.trim() === '' ? null : text);

// The agent with no shell: the request of a tool that reaches out, and of Web Fetch, flies
// straight out, from the tool or from the robot, with nothing to check it (the live page's
// lvTwinOut). It has no feed to say so: its call does, and names the request for the tag it
// wears (content/roomLabels.ts, sentWords).
function straightOut(call: ChatMessage, spot: BoothSpot | null): SceneCommand[] {
  if (isTool(spot)) return REACHES_OUT.has(spot) ? [capsule('ok', 'leaves', call.id, spot)] : [];
  return spot === null && itemFor(call) === 'tube' ? [capsule('ok', 'leaves', call.id)] : [];
}

// What a call that is over has to show, where it played (the live page's lvToolDone): a
// reading on the weather station, the lectern's lines and the lens's sparks, the calendar's day
// or the meeting a refused cancel left, the Code lab's chart for the desk's screen, the Easel's
// picture, Chart's chart for its whiteboard, the Mailbox's flag, and the to-do list's own lines
// on the page the robot holds up. Wikipedia's, Open Library's, The Met's and Yahoo Finance's
// show that an answer came, as GovInfo's does: what it says is the chat's. A call that failed,
// or was aborted, shows nothing.
function shown(call: ChatMessage, spot: BoothSpot, target: Target): SceneCommand[] {
  if (call.status === 'cancelled') return [];
  const { text } = call;
  const bad = call.status === 'error' || REFUSED.test(firstLine(text));
  const result = (tool: ToolId, of: ToolResult): SceneCommand[] => [
    { kind: 'toolResult', tool, result: of },
  ];
  const picture = (tool: ToolId, path: string | undefined, where: 'desk' | 'easel' | 'chart') =>
    path === undefined || call.status === 'error'
      ? []
      : result(tool, { kind: 'picture', url: workspaceUrl(path, target), where });
  switch (spot) {
    case 'weather': {
      const city = toolArgument(call.tool_input, 'city') ?? '';
      return bad ? [] : result('weather', { kind: 'weather', city, reading: text });
    }
    // GovInfo's result is the kind the lens shows: that something was found, with no picture
    // of its own. So is that of each of the Berlin demo's four that ask a service.
    case 'govinfo':
    case 'wikipedia':
    case 'open_library':
    case 'the_met':
    case 'yahoo_finance': {
      const first = firstLine(text);
      const said = first.startsWith(REQUEST_FAILED[spot]) || TOOL_LAYER_FAILED.test(first);
      return call.status === 'error' || said ? [] : result(spot, { kind: 'search' });
    }
    case 'web_search':
      return bad ? [] : result('web_search', { kind: 'search' });
    case 'calendar': {
      if (call.tool_name === 'list_events' && !bad) {
        return result('calendar', { kind: 'calendar', day: text, refused: false });
      }
      if (call.tool_name !== 'cancel_event' || !bad) return [];
      // The door refused the cancel: the meeting stays, and is the one marked.
      const event = toolArgument(call.tool_input, 'event_id');
      const kept = event === null ? {} : { event };
      return result('calendar', { kind: 'calendar', day: '', refused: true, ...kept });
    }
    case 'codelab': {
      const files = WRITTEN.exec(text)?.[1] ?? '';
      const written = [...files.matchAll(WRITTEN_FILE)].map((found) => found[1]);
      return picture(
        'codelab',
        written.find((file) => PICTURE.test(file)),
        'desk',
      );
    }
    case 'easel':
      return picture('easel', SAVED.exec(text)?.[1], 'easel');
    // A chart that could not be drawn names no picture: the whiteboard has nothing to show.
    case 'chart':
      return picture('chart', CHART_SAVED.exec(text)?.[1], 'chart');
    case 'email':
      return SENT.test(text) && call.status !== 'error' ? result('email', { kind: 'sent' }) : [];
    case 'notes':
      return bad || text.trim() === '' ? [] : [{ kind: 'todo', lines: text.split('\n') }];
    default:
      return [];
  }
}

// A result's first line of its own: not a comment, nor read_file's "@@ lines 1-5 of 5 @@".
function firstLine(text: string): string {
  const own = (line: string) =>
    line !== '' && !/^<!--.*-->$/.test(line) && !/^@@ .* @@$/.test(line);
  return (
    text
      .split('\n')
      .map((line) => line.trim())
      .find(own) ?? ''
  );
}

// A picture in the agent's working folder, as the backend serves it: the sandbox's, or the
// folder of the agent with no shell. Relative to the page, as every call of the page's is
// (api/client.ts), so that it stays under the prefix of the proxy the page is served behind.
function workspaceUrl(path: string, target: Target): string {
  const encoded = path.split('/').map(encodeURIComponent).join('/');
  return `api/workspace/${encoded}${target === 'twin' ? '?target=twin' : ''}`;
}
