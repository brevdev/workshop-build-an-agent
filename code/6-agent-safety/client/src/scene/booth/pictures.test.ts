import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { loadPicture, PICTURE_MAX, PICTURE_UNSIZED } from './pictures';

// jsdom decodes no picture and draws on no canvas, so the browser's share is played here: the
// server's answer, the blob's address, the picture as it decodes, and a 2D context that keeps what
// was drawn on it. As Chromium does, a canvas that drew an SVG holding a <foreignObject> is
// tainted, and reading it back throws.

const CLEAN = '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect/></svg>';
const FOREIGN =
  '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360">' +
  '<foreignObject width="640" height="360"><p xmlns="http://www.w3.org/1999/xhtml">hi</p>' +
  '</foreignObject></svg>';

// What each blob address the page made stands for, and those it let go of.
let texts: Map<string, string>;
let revoked: string[];
// How the next picture decodes: its own size, or not at all.
let decodes: { width: number; height: number } | null;
let drawn: { canvas: HTMLCanvasElement; src: string; box: number[] }[];

class FakeImage {
  src = '';
  naturalWidth = 0;
  naturalHeight = 0;

  async decode(): Promise<void> {
    if (decodes === null) throw new DOMException('The source image cannot be decoded.');
    this.naturalWidth = decodes.width;
    this.naturalHeight = decodes.height;
  }
}

function serve(body: string | null): void {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => {
      if (body === null) return { ok: false, status: 404, blob: async () => new Blob([]) };
      const blob = new Blob([body], { type: 'image/svg+xml' });
      Object.defineProperty(blob, 'said', { value: body });
      return { ok: true, status: 200, blob: async () => blob };
    }),
  );
}

beforeEach(() => {
  texts = new Map();
  revoked = [];
  decodes = { width: 640, height: 360 };
  drawn = [];
  vi.stubGlobal('Image', FakeImage);
  URL.createObjectURL = vi.fn((blob: Blob) => {
    const address = `blob:picture-${texts.size + 1}`;
    texts.set(address, (blob as Blob & { said: string }).said);
    return address;
  });
  URL.revokeObjectURL = vi.fn((address: string) => {
    revoked.push(address);
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(function (
    this: HTMLCanvasElement,
  ) {
    return contextOf(this);
  });
});

// A canvas's 2D context: it keeps what is drawn on it, and is tainted by a <foreignObject>.
function contextOf(canvas: HTMLCanvasElement): RenderingContext {
  let tainted = false;
  return {
    drawImage(image: FakeImage, ...box: number[]) {
      drawn.push({ canvas, src: image.src, box });
      if (texts.get(image.src)?.includes('<foreignObject')) tainted = true;
    },
    getImageData() {
      if (tainted) throw new DOMException('The canvas has been tainted.', 'SecurityError');
      return { data: new Uint8ClampedArray(4) };
    },
  } as unknown as RenderingContext;
}

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  Reflect.deleteProperty(URL, 'createObjectURL');
  Reflect.deleteProperty(URL, 'revokeObjectURL');
});

describe('a picture from the agent’s folder', () => {
  test('comes back as a copy of the room’s own, at its own size, and its blob is let go', async () => {
    serve(CLEAN);
    const copy = await loadPicture('/api/workspace/chart.svg');
    expect(fetch).toHaveBeenCalledExactlyOnceWith('/api/workspace/chart.svg');
    expect(copy).toBeInstanceOf(HTMLCanvasElement);
    expect([copy!.width, copy!.height]).toEqual([640, 360]);
    // The whole picture, drawn once onto the copy from the blob's address.
    expect(drawn).toEqual([{ canvas: copy, src: 'blob:picture-1', box: [0, 0, 640, 360] }]);
    expect(revoked).toEqual(['blob:picture-1']);
  });

  test('a picture with a foreignObject is refused', async () => {
    serve(FOREIGN);
    expect(await loadPicture('/api/workspace/chart.svg')).toBeNull();
    // Its blob goes all the same.
    expect(revoked).toEqual(['blob:picture-1']);
  });

  test('a picture that does not decode gives none, and its blob is let go', async () => {
    serve(CLEAN);
    decodes = null;
    expect(await loadPicture('/api/workspace/broken.png')).toBeNull();
    expect(drawn).toEqual([]);
    expect(revoked).toEqual(['blob:picture-1']);
  });

  test('a picture the server does not have, or cannot be asked for, gives none', async () => {
    serve(null);
    expect(await loadPicture('/api/workspace/missing.png')).toBeNull();
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    expect(await loadPicture('/api/workspace/missing.png')).toBeNull();
    expect(URL.createObjectURL).not.toHaveBeenCalled();
  });

  test('a large picture is copied smaller, in its own shape', async () => {
    serve(CLEAN);
    decodes = { width: 4000, height: 3000 };
    const copy = await loadPicture('/api/workspace/big.png');
    expect([copy!.width, copy!.height]).toEqual([PICTURE_MAX, (PICTURE_MAX * 3) / 4]);
  });

  test('a picture that names no size of its own is copied at the size the room gives it', async () => {
    serve(CLEAN);
    decodes = { width: 0, height: 0 };
    const copy = await loadPicture('/api/workspace/unsized.svg');
    expect([copy!.width, copy!.height]).toEqual([PICTURE_UNSIZED.w, PICTURE_UNSIZED.h]);
  });

  test('where the browser has no 2D canvas there is no copy, and the blob still goes', async () => {
    serve(CLEAN);
    vi.mocked(HTMLCanvasElement.prototype.getContext).mockReturnValue(null);
    expect(await loadPicture('/api/workspace/chart.svg')).toBeNull();
    expect(revoked).toEqual(['blob:picture-1']);
  });

  test('two who ask for the same picture at once share one fetch, and one copy', async () => {
    // The Code lab's chart: the desk's screen asks for it, and the bench, whose orb carries it.
    serve(CLEAN);
    const [desk, bench, other] = await Promise.all([
      loadPicture('/api/workspace/plot.png?v=1'),
      loadPicture('/api/workspace/plot.png?v=1'),
      loadPicture('/api/workspace/art.png'),
    ]);
    // One fetch for the two, and one for the other picture.
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(desk).not.toBeNull();
    expect(bench).toBe(desk);
    expect(other).not.toBe(desk);
    // The room keeps none of them once it has them: asked for again, a picture is fetched
    // again, as the same file written anew would have to be.
    const again = await loadPicture('/api/workspace/plot.png?v=1');
    expect(fetch).toHaveBeenCalledTimes(3);
    expect(again).not.toBe(desk);
  });

  test('a picture that did not come is asked for again the next time', async () => {
    serve(null);
    const [one, two] = await Promise.all([
      loadPicture('/api/workspace/late.png'),
      loadPicture('/api/workspace/late.png'),
    ]);
    expect([one, two]).toEqual([null, null]);
    expect(fetch).toHaveBeenCalledTimes(1);
    serve(CLEAN);
    expect(await loadPicture('/api/workspace/late.png')).not.toBeNull();
  });
});
