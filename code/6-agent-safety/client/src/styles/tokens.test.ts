/// <reference types="node" />
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

// jsdom applies no stylesheet, so the stylesheets themselves are read, as written: vitest hands a
// test an empty string for an imported one.
function read(path: string): string {
  return readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
}

// The rules of a stylesheet, those inside an @container or @media included.
function rules(css: string): { selector: string; body: string }[] {
  return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
    selector: m[1].trim(),
    body: m[2],
  }));
}

describe('the code the pieces panel and the take-home show', () => {
  // A monospace face such as JetBrains Mono or Fira Code joins -> or != into one glyph: the real
  // thing behind a piece, a URL, or a file name must read as it is typed.
  test.each([
    '../components/RealThing.css',
    '../screens/TakeHomeScreen.css',
    '../components/FileList.css',
  ])('%s draws its monospace text without ligatures', (path) => {
    const mono = rules(read(path)).filter(({ body }) => body.includes('--font-family-mono'));
    expect(mono.length).toBeGreaterThan(0);
    for (const { selector, body } of mono) {
      expect(body, selector).toMatch(/font-variant-ligatures:\s*none/);
    }
  });
});

describe('the busy spinner', () => {
  // The reset turns this one ring while its press waits. (The demo's presenter's menu and its
  // landing page's Start turned it too; neither is in this client.)
  test('is one rule of kaizen.css, which turns', () => {
    const css = read('./kaizen.css');
    const spinner = rules(css).find(({ selector }) => selector === '.spinner');
    expect(spinner).toBeDefined();
    const turn = /animation:\s*([\w-]+)/.exec(spinner!.body);
    expect(turn, 'its animation').not.toBeNull();
    expect(css).toMatch(new RegExp(`@keyframes ${turn![1]}\\s*\\{[^@]*rotate\\(360deg\\)`));
  });

  // The demo checked its landing page's stylesheet here, which is not in this client: the reset's,
  // whose press turns the ring, stands in its place.
  test.each(['../components/ResetButton.css'])('%s draws no spinner of its own', (path) => {
    const css = read(path);
    expect(rules(css).filter(({ selector }) => selector.includes('spinner'))).toEqual([]);
    expect(css).not.toMatch(/rotate\(360deg\)/);
  });
});
