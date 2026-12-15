import { type RefObject, useCallback, useEffect, useLayoutEffect, useRef } from 'react';

// How near the bottom, in pixels, still counts as at the bottom.
const NEAR_PX = 48;

// What a list keeps in view as it changes: its newest entry, at the bottom, as a chat does; the
// start of its newest message, so that a long one is read from its first line; or the bottom, but
// the head of a newest entry too tall to show whole.
export type StickMode = 'bottom' | 'top-of-newest' | 'bottom-or-head';

// The entry whose head a list holds, and where the list was left then.
type Head = { entry: Element; at: number };

// A list that scrolls inside its panel and keeps its newest entry in view, as a chat does: while
// the reader is at the bottom, each change to `content` scrolls it down; once they have scrolled up
// to read, it stays where they are until they come back down. Give the list `ref` and `onScroll`.
//
// In `top-of-newest` mode it holds the start of a message instead, the one `newest` names by the
// data-message-id its entry carries. When a new one is named, the list scrolls its first line to
// the top of the view, and keeps it there as the message grows, until the reader scrolls; then the
// list is theirs, as at the bottom, until the next one. With none named, as between the attendee's
// message and the agent's answer, the list goes to its bottom, to show what comes in there.
//
// In `bottom-or-head` mode it keeps to its bottom as in `bottom`, but for a newest entry it cannot
// show whole. When its last entry is taller than what the list shows under its soft top edge (what
// its stylesheet keeps clear there, scroll-padding-top), the list shows that entry from its head,
// just under the edge, not its foot: an entry is read from its first line, and a verdict's is the
// one that says who decided. The list follows still: the next entry takes it down, as before. A
// reader who scrolls off the head has the list, as at the bottom, until the next entry comes.
// `toLatest` takes the list to its latest so, wherever the reader left it. `taken` says that the
// reader took the list with no scroll, by opening an entry where it stands, which makes it taller:
// the list is theirs from where it is, and that entry is not taken back to its head, so that its
// end can be read. With no entry, as once it is folded again, the list is followed as it was.
//
// The list keeps its place as its own box changes size too, as it does when the window or what
// stands around it does: at its bottom, or at the start of the message it holds, unless the reader
// took it away. Only the reader does: the browser moves no list for what changes in it, as each
// list's stylesheet says (overflow-anchor: none), where a move of its own would read as theirs.
export function useStickToBottom<T extends HTMLElement>(
  content: unknown,
  mode: StickMode = 'bottom',
  newest: string | null = null,
): {
  ref: RefObject<T | null>;
  onScroll: () => void;
  toLatest: () => void;
  taken: (entry: Element | null) => void;
} {
  const ref = useRef<T>(null);
  const atBottom = useRef(true);
  // Whether a newest entry too tall is shown from its head, the entry whose head the list holds,
  // and the one whose head the reader left, which is not held again.
  const headFirst = useRef(false);
  const head = useRef<Head | null>(null);
  const left = useRef<Element | null>(null);
  // The message named last, whether the list holds its start, and where the list was left then.
  const named = useRef<string | null>(null);
  const holding = useRef(false);
  const heldAt = useRef(0);
  // What watches the list's box, and the list it watches: the list comes and goes with what it
  // lists, as the feed's does.
  const watcher = useRef<ResizeObserver | null>(null);
  const watched = useRef<T | null>(null);

  // Takes a list that follows its latest there: to its bottom, or to the head of a last entry too
  // tall to show whole.
  const follow = useCallback((list: T) => {
    const last = headFirst.current ? list.lastElementChild : null;
    if (last !== left.current) left.current = null;
    if (last instanceof HTMLElement && left.current === null) {
      const edge = topEdge(list);
      if (last.offsetHeight > list.clientHeight - edge) {
        list.scrollTop = last.offsetTop - edge;
        head.current = { entry: last, at: list.scrollTop };
        return;
      }
    }
    head.current = null;
    list.scrollTop = list.scrollHeight;
  }, []);

  const toLatest = useCallback(() => {
    const list = ref.current;
    if (list === null) return;
    atBottom.current = true;
    left.current = null;
    follow(list);
  }, [follow]);

  const taken = useCallback((entry: Element | null) => {
    const list = ref.current;
    if (list === null) return;
    head.current = null;
    left.current = entry;
    atBottom.current = nearBottom(list);
  }, []);

  const onScroll = useCallback(() => {
    const list = ref.current;
    if (list === null) return;
    if (head.current !== null) {
      // The list's own move to an entry's head, or the browser's once the list got shorter, is
      // not the reader's: the list follows still, however far from its bottom the head is.
      if (kept(list, head.current.at)) {
        head.current.at = list.scrollTop;
        return;
      }
      left.current = head.current.entry;
      head.current = null;
    }
    atBottom.current = nearBottom(list);
    if (!holding.current) return;
    if (kept(list, heldAt.current)) heldAt.current = list.scrollTop;
    else holding.current = false;
  }, []);

  useLayoutEffect(() => {
    headFirst.current = mode === 'bottom-or-head';
    const list = ref.current;
    if (list === null) return;
    if (mode === 'top-of-newest') {
      if (newest !== named.current) {
        named.current = newest;
        holding.current = newest !== null;
        if (newest === null) atBottom.current = true;
      } else if (holding.current && !kept(list, heldAt.current)) {
        // The reader scrolled, and the browser has not said so yet. Where they are says whether
        // they are at the bottom now: not where the list was held, which a second render before
        // the browser says so would otherwise scroll them back to.
        holding.current = false;
        atBottom.current = nearBottom(list);
        return;
      }
      const start = holding.current && newest !== null ? entry(list, newest) : null;
      if (start !== null) {
        list.scrollTop = start.offsetTop;
        heldAt.current = list.scrollTop;
        return;
      }
    }
    if (head.current !== null && !kept(list, head.current.at)) {
      // The reader scrolled off the head, and the browser has not said so yet.
      left.current = head.current.entry;
      head.current = null;
      atBottom.current = nearBottom(list);
    }
    if (atBottom.current) follow(list);
  }, [content, mode, newest, follow]);

  // As the list's box changes size, the list goes back where it is kept: to the start of the
  // message it holds, or to its latest while the reader is there.
  useLayoutEffect(() => {
    const list = ref.current;
    if (list === watched.current) return;
    watcher.current?.disconnect();
    watcher.current = null;
    watched.current = list;
    if (list === null || typeof ResizeObserver === 'undefined') return;
    watcher.current = new ResizeObserver(() => {
      const start = holding.current && named.current !== null ? entry(list, named.current) : null;
      if (start !== null) {
        list.scrollTop = start.offsetTop;
        heldAt.current = list.scrollTop;
      } else if (atBottom.current) {
        follow(list);
      }
    });
    watcher.current.observe(list);
  });

  useEffect(
    () => () => {
      watcher.current?.disconnect();
      watcher.current = null;
      watched.current = null;
    },
    [],
  );

  return { ref, onScroll, toLatest, taken };
}

// How much of the list's top is a soft edge, in px: what its stylesheet keeps clear there
// (scroll-padding-top), or nothing.
export function topEdge(list: HTMLElement): number {
  const edge = Number.parseFloat(getComputedStyle(list).scrollPaddingTop);
  return Number.isFinite(edge) ? edge : 0;
}

// Whether the list is at its bottom, or near enough to it.
function nearBottom(list: HTMLElement): boolean {
  return list.scrollHeight - list.scrollTop - list.clientHeight <= NEAR_PX;
}

// Whether the list is where it was left, at `at`, or where the browser moved it to once it was too
// short to stay there: anything else is the reader's doing.
function kept(list: HTMLElement, at: number): boolean {
  const end = Math.max(0, list.scrollHeight - list.clientHeight);
  return Math.abs(list.scrollTop - Math.min(at, end)) <= 1;
}

// The list's entry for the message `id`.
function entry(list: HTMLElement, id: string): HTMLElement | null {
  return list.querySelector<HTMLElement>(`[data-message-id="${CSS.escape(id)}"]`);
}
