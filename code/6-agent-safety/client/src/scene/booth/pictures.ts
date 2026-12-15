// A picture from the agent's working folder, as the backend serves it, for the room to show: on
// the desk's screen, or on the easel. The room draws only a copy of its own, and only a clean one.
// In Chromium a canvas that draws an SVG holding a <foreignObject> is tainted for good, and a
// texture made from it could never be sent to the GPU again; the Code lab's pictures are whatever
// the agent's Python wrote, so such a picture is refused (the live page's lvPicture).

// The longest side of a copy, in px: twice the room's largest face, the easel's canvas, so that
// a picture stays sharp there and a huge one costs no more.
export const PICTURE_MAX = 1024;

// The size of a copy of a picture that names none of its own, as an SVG may not.
export const PICTURE_UNSIZED = { w: 960, h: 540 };

// The pictures on their way, by their address: two who ask for one at once, as the desk's
// screen and the Code lab's bench ask for a chart, share the one fetch and the one copy. None is
// kept once it has come: asked for again, a picture is fetched again.
const coming = new Map<string, Promise<HTMLCanvasElement | null>>();

// A taint-free copy of the picture at `url`, at its own size and PICTURE_MAX at most, or null:
// when no picture came back, when it does not decode, or when drawing it would taint the copy.
// The picture is held by a blob URL only while it is copied: the URL is revoked once the copy is
// made or fails, so that a kiosk's tab, open all day, keeps none of the pictures it showed.
export function loadPicture(url: string): Promise<HTMLCanvasElement | null> {
  const asked = coming.get(url);
  if (asked !== undefined) return asked;
  const copy = copyOf(url).finally(() => coming.delete(url));
  coming.set(url, copy);
  return copy;
}

async function copyOf(url: string): Promise<HTMLCanvasElement | null> {
  let blob: Blob;
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    blob = await response.blob();
  } catch {
    return null;
  }
  const address = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.src = address;
    await image.decode();
    const width = image.naturalWidth || PICTURE_UNSIZED.w;
    const height = image.naturalHeight || PICTURE_UNSIZED.h;
    const scale = Math.min(1, PICTURE_MAX / Math.max(width, height));
    const copy = document.createElement('canvas');
    copy.width = Math.max(1, Math.round(width * scale));
    copy.height = Math.max(1, Math.round(height * scale));
    const g = copy.getContext('2d');
    if (g === null) return null;
    g.drawImage(image, 0, 0, copy.width, copy.height);
    // A tainted canvas refuses to be read back.
    g.getImageData(0, 0, 1, 1);
    return copy;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(address);
  }
}
