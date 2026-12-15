import { renderHook } from '@testing-library/react';
import { describe, expect, onTestFinished, test, vi } from 'vitest';
import { type StickMode, useStickToBottom } from './useStickToBottom';

// jsdom lays nothing out, so the list is a fake of one the browser laid out: `view` px of it in
// sight, its entries one under the other, each as tall as the test says, and a scroll position
// that, as a browser's, never goes past either end, even once the list gets shorter. An entry for a
// message carries its id, as the chat's agent bubbles do. `edge` px of the list's top are a soft
// edge, which its stylesheet keeps clear (scroll-padding-top).
function fakeList(view = 500, edge = 0) {
  const list = document.createElement('div');
  const heights = new Map<HTMLElement, number>();
  let scrolled = 0;
  const height = () => [...heights.values()].reduce((sum, h) => sum + h, 0);
  const max = () => Math.max(0, height() - view);
  if (edge > 0) list.style.scrollPaddingTop = `${edge}px`;
  Object.defineProperties(list, {
    clientHeight: { get: () => view },
    scrollHeight: { get: () => Math.max(height(), view) },
    scrollTop: {
      get: () => Math.min(scrolled, max()),
      set: (to: number) => {
        scrolled = Math.min(Math.max(0, to), max());
      },
    },
  });
  const entry = (id: string) => {
    const found = list.querySelector<HTMLElement>(`[data-message-id="${id}"]`);
    if (found === null) throw new Error(`no entry ${id}`);
    return found;
  };
  return {
    list,
    // Adds an entry at the end, `h` px tall.
    add(id: string, h: number) {
      const el = document.createElement('div');
      el.dataset.messageId = id;
      Object.defineProperty(el, 'offsetTop', {
        get: () => {
          let top = 0;
          for (const [other, size] of heights) {
            if (other === el) return top;
            top += size;
          }
          return top;
        },
      });
      Object.defineProperty(el, 'offsetHeight', { get: () => heights.get(el) });
      heights.set(el, h);
      list.append(el);
    },
    // An entry grows by `by` px, as a reply does while it streams, and what is under it moves down.
    grow(id: string, by: number) {
      const el = entry(id);
      heights.set(el, heights.get(el)! + by);
    },
    top: (id: string) => entry(id).offsetTop,
    entry,
    max,
    // The list's box gets taller or shorter, as the window does: `to` px of it in sight.
    resize(to: number) {
      view = to;
    },
  };
}

type Fake = ReturnType<typeof fakeList>;

// The hook on `fake`'s list, in `mode`. Each change of the list is a render with new content, as a
// message streaming in is; `newest` is the message the list is to hold the start of, if any.
function stick(fake: Fake, mode: StickMode, newest: string | null = null) {
  let version = 0;
  const hook = renderHook(
    ({ content, id }) => useStickToBottom<HTMLDivElement>(content, mode, id),
    { initialProps: { content: version, id: newest } },
  );
  hook.result.current.ref.current = fake.list;
  return {
    // The list changed, and the newest message is now `id`. The browser then says that the list
    // scrolled, if the hook scrolled it.
    changed(id: string | null = newest) {
      newest = id;
      version += 1;
      const before = fake.list.scrollTop;
      hook.rerender({ content: version, id });
      if (fake.list.scrollTop !== before) hook.result.current.onScroll();
    },
    // The attendee scrolls the list to `to`, and the browser says so.
    scroll(to: number) {
      fake.list.scrollTop = to;
      hook.result.current.onScroll();
    },
    // The reader opens the entry `id` where it stands, `by` px taller, or folds it (null).
    taken(id: string | null, by = 0) {
      if (id !== null) fake.grow(id, by);
      hook.result.current.taken(id === null ? null : fake.entry(id));
    },
    // Whoever holds the list asks for its latest, wherever the reader left it.
    latest() {
      const before = fake.list.scrollTop;
      hook.result.current.toLatest();
      if (fake.list.scrollTop !== before) hook.result.current.onScroll();
    },
  };
}

describe('useStickToBottom at the bottom, as a chat keeps to it', () => {
  test('follows the newest entry while the reader is at the bottom, whatever message is newest', () => {
    const fake = fakeList();
    fake.add('u1', 300);
    const list = stick(fake, 'bottom', 'a1');
    fake.add('a1', 400);
    list.changed('a1');
    expect(fake.list.scrollTop).toBe(200);
    fake.grow('a1', 600);
    list.changed();
    expect(fake.list.scrollTop).toBe(fake.max());
    expect(fake.list.scrollTop).toBe(800);
  });

  test('stays where the reader scrolled up to as entries come, and follows again back at the bottom', () => {
    const fake = fakeList();
    fake.add('u1', 1000);
    const list = stick(fake, 'bottom');
    list.changed();
    expect(fake.list.scrollTop).toBe(500);
    list.scroll(100);
    fake.add('a1', 300);
    list.changed();
    expect(fake.list.scrollTop).toBe(100);
    // Near enough the bottom counts as at it.
    list.scroll(fake.max() - 40);
    fake.grow('a1', 300);
    list.changed();
    expect(fake.list.scrollTop).toBe(fake.max());
  });
});

describe("useStickToBottom as the list's box changes size", () => {
  // jsdom has no ResizeObserver: a stand-in, which the test calls as the browser would once the
  // box of the list it watches has changed size.
  function watchBoxes() {
    const told: (() => void)[] = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          told.push(callback);
        }
        observe() {}
        disconnect() {}
      },
    );
    onTestFinished(() => {
      vi.unstubAllGlobals();
    });
    return { resized: () => told.forEach((callback) => callback()) };
  }

  test('keeps to the bottom as the list gets shorter, while the reader is there', () => {
    const boxes = watchBoxes();
    const fake = fakeList();
    fake.add('u1', 1000);
    const list = stick(fake, 'bottom');
    list.changed();
    expect(fake.list.scrollTop).toBe(500);
    // The window gets shorter: 300 px of the list in sight, with nothing new in it.
    fake.resize(300);
    boxes.resized();
    expect(fake.list.scrollTop).toBe(700);
  });

  test('leaves the list where the reader scrolled up to', () => {
    const boxes = watchBoxes();
    const fake = fakeList();
    fake.add('u1', 1000);
    const list = stick(fake, 'bottom');
    list.changed();
    list.scroll(100);
    fake.resize(300);
    boxes.resized();
    expect(fake.list.scrollTop).toBe(100);
  });

  test('goes to the head of a newest entry the box no longer shows whole, and back to the bottom once it does', () => {
    const boxes = watchBoxes();
    // The chat's log with the first test's verdict under an earlier turn, the visitor's ask and
    // the camera's line: 159 px in sight, the top 14 px its soft edge.
    const fake = fakeList(159, 14);
    fake.add('older', 300);
    fake.add('u1', 40);
    fake.add('audit', 30);
    fake.add('verdict', 122);
    const list = stick(fake, 'bottom-or-head');
    list.changed();
    expect(fake.list.scrollTop).toBe(fake.max());
    expect(fake.list.scrollTop).toBe(333);
    // More asks opens, and the log gives the asks its room: 80 px of it are left.
    fake.resize(80);
    boxes.resized();
    list.scroll(fake.list.scrollTop);
    expect(fake.list.scrollTop).toBe(fake.top('verdict') - 14);
    expect(fake.list.scrollTop).toBe(356);
    // It closes again.
    fake.resize(159);
    boxes.resized();
    list.scroll(fake.list.scrollTop);
    expect(fake.list.scrollTop).toBe(333);
    // And once more, with a reader who scrolled up meanwhile: the list is theirs.
    list.scroll(5);
    fake.resize(80);
    boxes.resized();
    expect(fake.list.scrollTop).toBe(5);
  });
});

describe('useStickToBottom at the bottom, or on the head of a newest entry too tall to show whole', () => {
  // The chat's log at 1280 x 720: 111 px of it in sight, the top 14 px of them its soft edge. The
  // visitor's ask and the camera's line, then the first test's verdict, 122 px tall.
  function firstTest(view = 111) {
    const fake = fakeList(view, 14);
    fake.add('u1', 40);
    fake.add('audit', 30);
    return fake;
  }

  test('a newest entry taller than the list shows under its soft edge is shown from its head, just under that edge', () => {
    const fake = firstTest();
    const list = stick(fake, 'bottom-or-head');
    fake.add('verdict', 122);
    list.changed();
    // Its head, 14 px under the list's top: not its foot, which the bottom would show.
    expect(fake.top('verdict')).toBe(70);
    expect(fake.list.scrollTop).toBe(56);
    expect(fake.max()).toBe(81);
  });

  test('one that the list would show whole, but with its head under the soft edge, is shown from its head too', () => {
    // 130 px in sight hold the 122 px of it, but only 116 px of them are clear.
    const fake = firstTest(130);
    const list = stick(fake, 'bottom-or-head');
    fake.add('verdict', 122);
    list.changed();
    expect(fake.list.scrollTop).toBe(56);
    expect(fake.max()).toBe(62);
  });

  test('one that fits under the soft edge stands at the bottom, as a chat keeps to it', () => {
    // The log at 1366 x 768: 159 px in sight.
    const fake = firstTest(159);
    const list = stick(fake, 'bottom-or-head');
    fake.add('verdict', 122);
    list.changed();
    expect(fake.list.scrollTop).toBe(fake.max());
    expect(fake.list.scrollTop).toBe(33);
    // Exactly what is clear under the edge still fits.
    fake.grow('verdict', 23);
    list.changed();
    expect(fake.list.scrollTop).toBe(fake.max());
    fake.grow('verdict', 1);
    list.changed();
    expect(fake.list.scrollTop).toBe(56);
    expect(fake.max()).toBe(57);
  });

  test('the next entry still takes the list down, however far from the bottom the head was', () => {
    const fake = firstTest();
    const list = stick(fake, 'bottom-or-head');
    // A long reply: its head is 303 px from the list's bottom, far from near it.
    fake.add('a1', 400);
    list.changed();
    expect(fake.list.scrollTop).toBe(56);
    expect(fake.max() - fake.list.scrollTop).toBe(303);
    // It grows, and the list keeps its head.
    fake.grow('a1', 60);
    list.changed();
    expect(fake.list.scrollTop).toBe(56);
    // The visitor's next ask, and the agent at work on it: the list's bottom, as before.
    fake.add('u2', 40);
    list.changed();
    expect(fake.list.scrollTop).toBe(fake.max());
    fake.add('dots', 20);
    list.changed();
    expect(fake.list.scrollTop).toBe(fake.max());
    // And the next tall one is shown from its head in its turn.
    fake.add('verdict', 122);
    list.changed();
    expect(fake.list.scrollTop).toBe(fake.top('verdict') - 14);
  });

  test('the head is kept as what is above it grows and shrinks', () => {
    const fake = firstTest();
    const list = stick(fake, 'bottom-or-head');
    fake.add('verdict', 122);
    list.changed();
    // The visitor's ask wraps onto a second line, and back.
    fake.grow('u1', 20);
    list.changed();
    expect(fake.list.scrollTop).toBe(76);
    fake.grow('u1', -20);
    list.changed();
    expect(fake.list.scrollTop).toBe(56);
    // Still the list's own doing: the next entry takes it down.
    fake.add('u2', 40);
    list.changed();
    expect(fake.list.scrollTop).toBe(fake.max());
  });

  test('a reader who scrolls off the head has the list, as at the bottom, until the next entry', () => {
    const fake = firstTest();
    const list = stick(fake, 'bottom-or-head');
    fake.add('a1', 400);
    list.changed();
    expect(fake.list.scrollTop).toBe(56);
    // Up, to what came before: what changes leaves them there.
    list.scroll(10);
    fake.grow('a1', 60);
    list.changed();
    expect(fake.list.scrollTop).toBe(10);
    // Down, into the reply: they stay there too.
    list.scroll(200);
    list.changed();
    expect(fake.list.scrollTop).toBe(200);
    // At its bottom, the list follows it as a chat does: its foot, which they went to read.
    list.scroll(fake.max());
    fake.grow('a1', 60);
    list.changed();
    expect(fake.list.scrollTop).toBe(fake.max());
    // The next tall entry is shown from its head.
    fake.add('verdict', 122);
    list.changed();
    expect(fake.list.scrollTop).toBe(fake.top('verdict') - 14);
  });

  test('an entry the reader opened where it stands is theirs: read to its end, it is not taken back to its head, and folded again it is followed as before', () => {
    const fake = fakeList(300, 28);
    const list = stick(fake, 'bottom-or-head');
    fake.add('ask', 400);
    fake.add('reply', 200);
    list.changed();
    expect(fake.list.scrollTop).toBe(300);
    // Opened, it is taller than the list shows: the list stays where it is, as more comes.
    list.taken('reply', 800);
    list.changed();
    expect(fake.list.scrollTop).toBe(300);
    // The reader reads down to its end, and stays there.
    list.scroll(fake.max());
    list.changed();
    expect(fake.list.scrollTop).toBe(fake.max());
    // Folded again, the list follows its latest as it did.
    fake.grow('reply', -800);
    list.taken(null);
    list.changed();
    expect(fake.list.scrollTop).toBe(300);
    fake.add('verdict', 100);
    list.changed();
    expect(fake.list.scrollTop).toBe(400);
  });

  test('a scroll of the reader off the head holds even when a render comes before the browser says so', () => {
    const fake = firstTest();
    const list = stick(fake, 'bottom-or-head');
    fake.add('a1', 400);
    list.changed();
    fake.list.scrollTop = 10;
    list.changed();
    expect(fake.list.scrollTop).toBe(10);
    list.changed();
    expect(fake.list.scrollTop).toBe(10);
  });

  test('asked for its latest, the list goes back to the head, wherever the reader left it', () => {
    const fake = firstTest();
    const list = stick(fake, 'bottom-or-head');
    fake.add('a1', 400);
    list.changed();
    list.scroll(10);
    list.latest();
    expect(fake.list.scrollTop).toBe(56);
    // And follows again from there.
    fake.add('u2', 40);
    list.changed();
    expect(fake.list.scrollTop).toBe(fake.max());
    // With a latest that fits, its latest is its bottom.
    list.scroll(10);
    list.latest();
    expect(fake.list.scrollTop).toBe(fake.max());
  });

  test('a first entry too tall has nothing over it to scroll under the edge: the list shows it from its top', () => {
    const fake = fakeList(111, 14);
    const list = stick(fake, 'bottom-or-head');
    fake.add('verdict', 122);
    list.changed();
    expect(fake.list.scrollTop).toBe(0);
    fake.add('u2', 40);
    list.changed();
    expect(fake.list.scrollTop).toBe(fake.max());
  });

  test('a list with no soft edge shows a newest entry taller than itself from its top', () => {
    const fake = fakeList(111);
    fake.add('u1', 70);
    const list = stick(fake, 'bottom-or-head');
    fake.add('fits', 111);
    list.changed();
    expect(fake.list.scrollTop).toBe(fake.max());
    fake.grow('fits', 1);
    list.changed();
    expect(fake.list.scrollTop).toBe(70);
    expect(fake.max()).toBe(71);
  });

  test('at the bottom alone, as the technical log is kept, a tall newest entry is shown at its foot', () => {
    const fake = firstTest();
    const list = stick(fake, 'bottom');
    fake.add('verdict', 122);
    list.changed();
    expect(fake.list.scrollTop).toBe(fake.max());
    expect(fake.list.scrollTop).toBe(81);
  });
});

describe('useStickToBottom on the start of the newest message', () => {
  test("a new message goes to the top of the list's view: scrollTop is its offsetTop", () => {
    const fake = fakeList();
    fake.add('u1', 300);
    fake.add('t1', 500);
    const list = stick(fake, 'top-of-newest');
    list.changed(null);
    fake.add('a1', 700);
    list.changed('a1');
    expect(fake.top('a1')).toBe(800);
    expect(fake.list.scrollTop).toBe(800);
  });

  test('stays on its start while it streams, however long it grows, and when what is above it moves', () => {
    const fake = fakeList();
    fake.add('u1', 300);
    fake.add('t1', 500);
    const list = stick(fake, 'top-of-newest');
    // Its first words: the list cannot scroll its start to the top yet, and shows it whole at the
    // foot of the view.
    fake.add('a1', 40);
    list.changed('a1');
    expect(fake.list.scrollTop).toBe(340);
    for (let piece = 0; piece < 5; piece += 1) {
      fake.grow('a1', 300);
      list.changed();
      expect(fake.list.scrollTop).toBe(Math.min(800, fake.max()));
    }
    expect(fake.list.scrollTop).toBe(800);
    // An entry above it grows, as one does when its markdown comes in: the list keeps the start.
    fake.grow('t1', 60);
    list.changed();
    expect(fake.list.scrollTop).toBe(860);
    expect(fake.list.scrollTop).toBe(fake.top('a1'));
  });

  test('a scroll of the attendee stops it: the list stays where they put it', () => {
    const fake = fakeList();
    fake.add('u1', 800);
    const list = stick(fake, 'top-of-newest');
    fake.add('a1', 1000);
    list.changed('a1');
    expect(fake.list.scrollTop).toBe(800);
    list.scroll(300);
    fake.grow('a1', 400);
    list.changed();
    expect(fake.list.scrollTop).toBe(300);
    // Back at the bottom, the list follows it, as a chat does.
    list.scroll(fake.max());
    fake.grow('a1', 400);
    list.changed();
    expect(fake.list.scrollTop).toBe(fake.max());
  });

  test('a scroll of the attendee stops it even when the next words come before the browser says so', () => {
    const fake = fakeList();
    fake.add('u1', 800);
    const list = stick(fake, 'top-of-newest');
    fake.add('a1', 1000);
    list.changed('a1');
    // The attendee scrolls, and the reply grows before the scroll's event is handled.
    fake.list.scrollTop = 300;
    fake.grow('a1', 400);
    list.changed();
    expect(fake.list.scrollTop).toBe(300);
  });

  test('nor does a second piece that comes in the same frame pull the attendee back down', () => {
    const fake = fakeList();
    fake.add('u1', 800);
    const list = stick(fake, 'top-of-newest');
    // A short reply: its start at the top is the list's bottom, which the list was at, then.
    fake.add('a1', 300);
    list.changed('a1');
    expect(fake.list.scrollTop).toBe(600);
    // The attendee scrolls up, and two pieces of the reply come, a render each, before the
    // scroll's event is handled.
    fake.list.scrollTop = 200;
    fake.grow('a1', 600);
    list.changed();
    expect(fake.list.scrollTop).toBe(200);
    fake.grow('a1', 50);
    list.changed();
    expect(fake.list.scrollTop).toBe(200);
  });

  test("the list's own move, or the browser's when the list gets shorter, is not the attendee's", () => {
    const fake = fakeList();
    fake.add('u1', 800);
    const list = stick(fake, 'top-of-newest');
    // A short reply, with the caret of the agent at work under it: its start at the top is the
    // list's bottom.
    fake.add('a1', 300);
    fake.add('caret', 200);
    list.changed('a1');
    expect(fake.list.scrollTop).toBe(800);
    // The caret goes, and the browser pulls the list up to its new bottom.
    fake.grow('caret', -200);
    list.scroll(fake.list.scrollTop);
    expect(fake.list.scrollTop).toBe(600);
    // The reply grows: the list goes on holding its start.
    fake.grow('a1', 600);
    list.changed();
    expect(fake.list.scrollTop).toBe(800);
  });

  test("the agent's next message is held in its turn, even after the attendee scrolled", () => {
    const fake = fakeList();
    fake.add('a1', 1500);
    const list = stick(fake, 'top-of-newest');
    list.changed('a1');
    list.scroll(200);
    fake.add('a2', 1000);
    list.changed('a2');
    expect(fake.list.scrollTop).toBe(1500);
  });

  test("the attendee's next message takes the list to its bottom, to show it and the agent at work", () => {
    const fake = fakeList();
    fake.add('u1', 100);
    const list = stick(fake, 'top-of-newest');
    fake.add('a1', 1500);
    list.changed('a1');
    expect(fake.list.scrollTop).toBe(100);
    // Nothing to hold until the agent answers: the list keeps to its bottom.
    fake.add('u2', 100);
    list.changed(null);
    expect(fake.list.scrollTop).toBe(fake.max());
    fake.add('t2', 300);
    list.changed();
    expect(fake.list.scrollTop).toBe(fake.max());
    // The answer starts: its start is held.
    fake.add('a2', 900);
    list.changed('a2');
    expect(fake.list.scrollTop).toBe(2000);
    expect(fake.list.scrollTop).toBe(fake.top('a2'));
  });

  test('a list that opens on a finished answer opens on its start', () => {
    const fake = fakeList();
    fake.add('u1', 300);
    fake.add('a1', 900);
    stick(fake, 'top-of-newest', 'a1').changed();
    expect(fake.list.scrollTop).toBe(300);
  });
});
