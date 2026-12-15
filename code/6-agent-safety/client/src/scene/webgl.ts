// Whether this browser can draw the 3D room, which needs WebGL2 and a GPU to draw it with; where it
// cannot, the app draws the 2D room. Nothing here imports three: the host asks before the scene's
// chunk loads.

// What draws WebGL with no GPU, by a word of its name: Chromium's SwiftShader, Mesa's llvmpipe
// and softpipe, Windows' Basic Render Driver, and whatever calls itself software.
const SOFTWARE = /swiftshader|llvmpipe|softpipe|software|microsoft basic render/i;

// Whether a renderer of this name draws in software alone. A name that says nothing is not one:
// what is not known is taken for a GPU.
export function isSoftwareRenderer(name: string): boolean {
  return SOFTWARE.test(name);
}

// The name of what draws a context: the GPU's own where the browser tells it
// (WEBGL_debug_renderer_info), else what the context names as its renderer, as the room's
// renderer reads it for the Health panel (engine/renderer.ts). Empty where the browser tells
// neither, or will not be asked.
export function rendererName(context: WebGL2RenderingContext): string {
  try {
    const info = context.getExtension('WEBGL_debug_renderer_info');
    const name: unknown = context.getParameter(
      info ? info.UNMASKED_RENDERER_WEBGL : context.RENDERER,
    );
    return typeof name === 'string' ? name : '';
  } catch {
    return '';
  }
}

// What the browser answered, once asked: whether it has WebGL2, and whether what draws it draws
// in software alone.
let known: { webgl2: boolean; software: boolean } | null = null;

// Asked once, of a canvas of its own, whose context is let go at once: a page may hold only so many
// contexts, and the room's own canvas makes the one it draws with.
function ask(): { webgl2: boolean; software: boolean } {
  if (known !== null) return known;
  known = { webgl2: false, software: false };
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (gl) {
      known = { webgl2: true, software: isSoftwareRenderer(rendererName(gl)) };
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch {
    // A canvas that throws gives no context: what was learned before it threw stands.
  }
  return known;
}

export function hasWebGL2(): boolean {
  return ask().webgl2;
}

// Whether this browser draws WebGL2 in software alone, with no GPU: a room drawn so is a frame
// or two a second, which the 3D room would take most of a minute to give up on. The builder's
// pictures of the tools go by the same name (booth/tools/thumbnails.ts).
export function softwareOnly(): boolean {
  return ask().software;
}
