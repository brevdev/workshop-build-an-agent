import { afterEach, describe, expect, test, vi } from 'vitest';

// The answer is kept once asked, so each test asks a module of its own.
async function hasWebGL2() {
  vi.resetModules();
  return (await import('./webgl')).hasWebGL2();
}

async function softwareOnly() {
  vi.resetModules();
  return (await import('./webgl')).softwareOnly();
}

// A browser whose WebGL2 is drawn by `renderer`, as WEBGL_debug_renderer_info names it, or, with
// `masked`, as the context itself does.
function drawnBy(renderer: string, masked = false) {
  const loseContext = vi.fn();
  const UNMASKED_RENDERER_WEBGL = 0x9246;
  const RENDERER = 0x1f01;
  const context = {
    RENDERER,
    getExtension: (name: string) =>
      name === 'WEBGL_lose_context'
        ? { loseContext }
        : name === 'WEBGL_debug_renderer_info' && !masked
          ? { UNMASKED_RENDERER_WEBGL }
          : null,
    getParameter: (which: number) =>
      which === (masked ? RENDERER : UNMASKED_RENDERER_WEBGL) ? renderer : 'WebKit WebGL',
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(((kind: string) =>
    kind === 'webgl2' ? context : null) as never);
  return loseContext;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('hasWebGL2', () => {
  test('jsdom has no WebGL2', async () => {
    expect(await hasWebGL2()).toBe(false);
  });

  test('a canvas that gives a webgl2 context has it', async () => {
    const loseContext = vi.fn();
    const getContext = vi
      .spyOn(HTMLCanvasElement.prototype, 'getContext')
      .mockImplementation(((kind: string) =>
        kind === 'webgl2' ? { getExtension: () => ({ loseContext }) } : null) as never);

    expect(await hasWebGL2()).toBe(true);
    expect(getContext).toHaveBeenCalledWith('webgl2');
    // The context it asked with is let go at once: a page holds only so many.
    expect(loseContext).toHaveBeenCalled();
  });

  test('a canvas that throws has none', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(() => {
      throw new Error('blocked');
    });

    expect(await hasWebGL2()).toBe(false);
  });
});

describe('softwareOnly', () => {
  const SWIFTSHADER =
    'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)';
  const GB10 = 'ANGLE (NVIDIA Corporation, NVIDIA GB10/PCIe, OpenGL ES 3.2)';

  test('a browser that draws WebGL2 in software alone says so', async () => {
    const loseContext = drawnBy(SWIFTSHADER);
    expect(await softwareOnly()).toBe(true);
    // It is asked of the same context as hasWebGL2 asks, which is let go once it has answered.
    expect(loseContext).toHaveBeenCalledTimes(1);
    for (const name of ['llvmpipe (LLVM 15.0.7, 256 bits)', 'Microsoft Basic Render Driver']) {
      drawnBy(name, true);
      expect(await softwareOnly(), name).toBe(true);
    }
  });

  test('a GPU is none, and neither is a renderer that will not say what it is', async () => {
    drawnBy(GB10);
    expect(await softwareOnly()).toBe(false);
    drawnBy('');
    expect(await softwareOnly()).toBe(false);
    // The fake context of the tests above names nothing at all.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(((kind: string) =>
      kind === 'webgl2' ? { getExtension: () => null } : null) as never);
    expect(await softwareOnly()).toBe(false);
  });

  test('with no WebGL2 at all nothing draws in software', async () => {
    expect(await softwareOnly()).toBe(false);
  });

  test('both answers come from one context: a page holds only so many', async () => {
    drawnBy(SWIFTSHADER);
    vi.resetModules();
    const webgl = await import('./webgl');
    expect(webgl.hasWebGL2()).toBe(true);
    expect(webgl.softwareOnly()).toBe(true);
    expect(webgl.hasWebGL2()).toBe(true);
    expect(HTMLCanvasElement.prototype.getContext).toHaveBeenCalledTimes(1);
  });

  // The demo's builder drew pictures of its tools by the same rule (booth/tools/thumbnails.ts);
  // that builder is not in this client, and the room's rule is what is left.
  test("the room reads a renderer's name: software, or a GPU", async () => {
    const webgl = await import('./webgl');
    expect(webgl.isSoftwareRenderer(SWIFTSHADER)).toBe(true);
    expect(webgl.isSoftwareRenderer(GB10)).toBe(false);
  });
});
