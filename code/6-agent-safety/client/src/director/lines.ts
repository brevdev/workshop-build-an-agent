// A sentence of the backend's, cut short to one line where there is room for no more: a piece's
// row in the pieces panel says the step under way with it (components/pieces/pieceState.ts).

// The part of the shell a feed sentence opens with, as "Network policy: " or "Provider: "
// (shellblocks/events.py): it stays at the head of the short line.
const OPENER = /^[A-Z][A-Za-z ]*: /;

// Where a clause ends: a full stop, a semicolon, a colon or a comma, with a space or the end after
// it. One inside a host, an address or a path, as in "raw.githubusercontent.com:443", ends none.
const CLAUSE_END = /[.;:,](?=\s|$)/;

// A feed sentence cut short: on one line, whole when it fits in `max` characters,
// else its first clause, cut with "…" between two words where it runs over. Characters, not
// UTF-16 units: an emoji is one.
export function shortLine(sentence: string, max: number): string {
  const line = sentence.replace(/\s+/g, ' ').trim();
  if (Array.from(line).length <= max) return line;
  const opener = OPENER.exec(line)?.[0] ?? '';
  const rest = line.slice(opener.length);
  const end = CLAUSE_END.exec(rest);
  const clause = `${opener}${end === null ? rest : rest.slice(0, end.index)}`.trimEnd();
  return cut(clause, max, opener.length);
}

// Words as one line of `max` characters at most, the last of them "…": as many whole words as fit
// before it, or as many characters when that would leave no more than the sentence's opener, the
// `kept` characters it begins with, or no word at all.
function cut(words: string, max: number, kept: number): string {
  const characters = Array.from(words);
  const room = Math.max(max - 1, 0);
  if (characters.length <= room) return `${words}…`;
  // The space the last whole word that fits ends at: the words before it fit.
  let end = room;
  while (end > 0 && characters[end] !== ' ') end -= 1;
  const atWord = end > (kept < room ? kept : 0);
  return `${characters.slice(0, atWord ? end : room).join('').trimEnd()}…`;
}
