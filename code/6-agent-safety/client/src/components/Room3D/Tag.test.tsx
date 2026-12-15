import { render } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { Tag } from './Tag';

// A browser's ResizeObserver, which jsdom lacks: it reports what the test says of each element it
// is given, as the browser would once the element is laid out, and counts those still observed.
type Said = Partial<Pick<ResizeObserverEntry, 'borderBoxSize' | 'contentRect'>>;
let observed = 0;

function laysOut(said: Said) {
  observed = 0;
  class LaidOut {
    report: ResizeObserverCallback;
    constructor(report: ResizeObserverCallback) {
      this.report = report;
    }
    observe(target: Element) {
      observed += 1;
      const entry = { target, ...said } as ResizeObserverEntry;
      this.report([entry], this as unknown as ResizeObserver);
    }
    disconnect() {
      observed -= 1;
    }
  }
  vi.stubGlobal('ResizeObserver', LaidOut);
}

const border = (w: number, h: number) =>
  [{ inlineSize: w, blockSize: h }] as unknown as ResizeObserverEntry['borderBoxSize'];
const content = (w: number, h: number) => ({ width: w, height: h }) as DOMRectReadOnly;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Tag', () => {
  test('is a box over the room, with what it is given', () => {
    const { container } = render(
      <Tag id="pill:a:443" onSize={() => {}} className="booth-pill" data-plate="a:443">
        a:443
      </Tag>,
    );
    const tag = container.firstElementChild!;
    expect(tag).toHaveClass('booth-pill');
    expect(tag).toHaveAttribute('data-plate', 'a:443');
    expect(tag).toHaveTextContent('a:443');
    // Its name among the sizes is no id of the page's.
    expect(tag).not.toHaveAttribute('id');
  });

  test('says how large the browser lays it out, its padding and border included', () => {
    laysOut({ borderBoxSize: border(246, 38), contentRect: content(220, 26) });
    const onSize = vi.fn();
    render(<Tag id="badge:nemotron_local" onSize={onSize} />);
    expect(onSize.mock.calls).toEqual([['badge:nemotron_local', { w: 246, h: 38 }]]);
  });

  test('where the browser gives no border box, says its content’s', () => {
    laysOut({ contentRect: content(332, 230) });
    const onSize = vi.fn();
    render(<Tag id="card" onSize={onSize} />);
    expect(onSize.mock.calls).toEqual([['card', { w: 332, h: 230 }]]);
  });

  test('keeps its size as it goes, unless it is to be forgotten', () => {
    laysOut({ borderBoxSize: border(220, 30) });
    const onSize = vi.fn();
    const kept = render(<Tag id="bubble" onSize={onSize} />);
    kept.unmount();
    // The next bubble starts from this one's size.
    expect(onSize.mock.calls).toEqual([['bubble', { w: 220, h: 30 }]]);
    expect(observed).toBe(0);

    onSize.mockClear();
    const gone = render(<Tag id="request:l1" onSize={onSize} forget />);
    gone.unmount();
    expect(onSize.mock.calls).toEqual([
      ['request:l1', { w: 220, h: 30 }],
      ['request:l1', null],
    ]);
    expect(observed).toBe(0);
  });

  test('where nothing is laid out it says no size, and still that it is gone', () => {
    // jsdom, as it is.
    const onSize = vi.fn();
    render(<Tag id="bubble" onSize={onSize} forget />).unmount();
    expect(onSize.mock.calls).toEqual([['bubble', null]]);
  });
});
