// The page's first chunk holds nothing of the 3D room's renderer: three.js and the scene come in
// their own chunks, loaded by import() as the room is drawn (components/Room3D/worldFactory.ts).
// One value import from a module that the page loads at once to a module that imports three
// undoes that silently: the build still passes, and the entry grows by the whole renderer.
//
// This walks the static import graph from main.tsx as the bundler sees it (importGraph.ts):
// value imports only, no `import type`, no import().
import { describe, expect, test } from 'vitest';
import { chainTo, reachedFrom, THREE, valueImports } from './importGraph';

// The modules of the scene that the first chunk may hold: small ones that import nothing of
// three. Anything else under scene/ is loaded lazily, and stays so.
const SCENE_AT_ONCE = [
  'scene/booth/layout.ts',
  'scene/booth/reach.ts',
  'scene/booth/slots.ts',
  'scene/engine/quality.ts',
  'scene/webgl.ts',
];

describe("the page's first chunk", () => {
  const atOnce = reachedFrom('main.tsx');

  test('the walk sees the app, and sees three where it is', () => {
    expect(atOnce.size).toBeGreaterThan(150);
    expect(atOnce.has('director/boothFeed.ts')).toBe(true);
    expect(atOnce.has('components/Room3D/Room3D.tsx')).toBe(true);
    // The scene is not in it but by import(): walked from its own door, it holds three. (The
    // demo checked its tools' thumbnails too, which only its builder drew; they are not in this
    // client.)
    expect(reachedFrom('scene/index.ts').has(THREE)).toBe(true);
    // What the parser takes for an import, and what it does not.
    expect(
      valueImports(`
        import type { A } from './a';
        import { type B, c } from './b';
        import d, * as e from './d';
        import {
          f,
          g,
        } from './f';
        export { h } from './h';
        export * from './i';
        export type { J } from './j';
        import './k.css';
        // import { no } from './comment';
        const lazy = () => import('./lazy');
      `),
    ).toEqual(['./b', './d', './f', './h', './i', './k.css']);
  });

  test('a string that holds a comment’s start hides no import after it', () => {
    // A pattern, an address and a template are code: what follows them is read. A comment is
    // not, whatever it quotes.
    expect(
      valueImports(`
        const every = 'src/**/*.ts';
        import { a } from './after-a-pattern';
        const open = "/*"; import { b } from './after-a-quoted-star';
        const address = 'http://127.0.0.1:8008/api'; import { c } from './after-an-address';
        const words = \`/* \${every} is not a comment\`;
        import { d } from './after-a-template';
        const said = 'it\\'s /* still a string';
        import { e } from './after-an-escape';
        /* import { no } from './in-a-block';
           import { nor } from './this'; */
        import { f } from './after-a-block'; // import { never } from './in-a-line';
        const shut = '*/';
        import { g } from './after-a-quoted-end';
      `),
    ).toEqual([
      './after-a-pattern',
      './after-a-quoted-star',
      './after-an-address',
      './after-a-template',
      './after-an-escape',
      './after-a-block',
      './after-a-quoted-end',
    ]);
  });

  test('a comment’s start that is never closed is code: it hides no import after it', () => {
    // Valid code has no unclosed comment, so one that looks unclosed is code misread, as a
    // regular expression that holds one is. Read as a comment it would run to the file's end,
    // and take every import after it out of the walk: the one misreading that could hide three.
    expect(
      valueImports(`
        const starts = /[/*]/;
        import { a } from './after-a-pattern-with-a-star';
        import { b } from './and-the-next';
      `),
    ).toEqual(['./after-a-pattern-with-a-star', './and-the-next']);
    // One that is closed is a comment still, whatever follows it.
    expect(
      valueImports(`
        /* import { no } from './in-a-block'; */
        import { c } from './after-a-block';
        const open = 1 /* unclosed, to the end
        import { d } from './read-as-code';
      `),
    ).toEqual(['./after-a-block', './read-as-code']);
  });

  test('the walk follows a module written in JavaScript as it follows TypeScript', () => {
    // The technical view's terminal is a plain .js module: what it imports is the entry's too.
    const terminal = reachedFrom('technical/TuiView.tsx');
    expect(terminal.has('technical/tui/tui.js')).toBe(true);
    expect(chainTo('technical/tui/tui.js', terminal)).toBe(
      'technical/TuiView.tsx → technical/tui/tui.js',
    );
    // And it is in the page's first chunk, walked with the rest.
    expect(atOnce.has('technical/tui/tui.js')).toBe(true);
  });

  test("the stage's words read which request flies from the room's director, and no renderer by it", () => {
    // One rule for the room and for the words (director/boothFeed.ts, flown): the words import
    // it, and what it imports is the entry's.
    const words = reachedFrom('state/chatLanding.ts');
    expect(chainTo('director/boothFeed.ts', words)).toBe(
      'state/chatLanding.ts → director/boothFeed.ts',
    );
    expect(words.has(THREE)).toBe(false);
  });

  test('reaches nothing of three.js', () => {
    const chain = atOnce.has(THREE) ? chainTo(THREE, atOnce) : null;
    expect(chain, 'main.tsx imports three by this chain, so the renderer is in the entry').toBe(
      null,
    );
  });

  test('holds no module of the scene but the few small ones it has today', () => {
    const scene = [...atOnce.keys()].filter((module) => module.startsWith('scene/')).sort();
    const strays = scene.filter((module) => !SCENE_AT_ONCE.includes(module));
    expect(
      strays.map((module) => chainTo(module, atOnce)),
      'modules of the scene that are loaded lazily today, now imported at once',
    ).toEqual([]);
    // And each of those few imports nothing that reaches three.
    for (const module of SCENE_AT_ONCE) {
      expect(reachedFrom(module).has(THREE), module).toBe(false);
    }
  });
});
