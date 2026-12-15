/// <reference types="node" />
// The page as the lab serves it: opened from JupyterLab's launcher, at <base>/proxy/<port>/, where
// the proxy passes on only what is under its prefix, on a machine that may be offline. So what
// the page loads it asks for relative to itself, and nothing from another host: not its fonts.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

// A path in a variable: Vite turns new URL() of a literal into an asset's address.
const here = (path: string) => new URL(path, import.meta.url);
const read = (path: string) => readFileSync(here(path), 'utf8');

// Where JupyterLab serves the page.
const PAGE = 'http://127.0.0.1:8888/proxy/8070/';

// The font's two files, as the TUI's client has them (technical/tui/fonts).
const FONTS = './technical/tui/fonts/JetBrainsMono';

describe('the page, as JupyterLab serves it', () => {
  const html = new DOMParser().parseFromString(read('../index.html'), 'text/html');

  test('every address in it is under the page, behind the proxy: none on another host', () => {
    const addresses = [...html.querySelectorAll('[href], [src]')].map(
      (element) => element.getAttribute('href') ?? element.getAttribute('src') ?? '',
    );
    // Its icon and its script, which the build names anew beside it.
    expect(addresses).toEqual(['./nvidia-icon.svg', './src/main.tsx']);
    for (const address of addresses) {
      expect(new URL(address, PAGE).href.startsWith(PAGE), address).toBe(true);
    }
  });

  test("is the lab's", () => {
    expect(html.title).toBe('OpenShell Lab');
  });

  test('says what the learner builds in it', () => {
    expect(html.querySelector('meta[name="description"]')?.getAttribute('content')).toBe(
      'Build an OpenShell sandbox around your agent in five pieces, and test each one as you go.',
    );
  });

  test('is built to ask for its own files relative to itself, wherever it is served', () => {
    expect(read('../vite.config.ts')).toMatch(/^ {2}base: '\.\/',$/m);
  });

  test('has its monospace font from the two files bundled with the TUI, regular and bold', () => {
    const css = read('./index.css');
    const faces = [...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map(([, body]) => ({
      family: /font-family:\s*([^;]+);/.exec(body)?.[1],
      weight: /font-weight:\s*([^;]+);/.exec(body)?.[1],
      url: /src:\s*url\('([^']+)'\)\s*format\('woff2'\);/.exec(body)?.[1] ?? '',
    }));
    expect(faces).toEqual([
      { family: "'JetBrains Mono'", weight: '400', url: `${FONTS}-Regular.woff2` },
      { family: "'JetBrains Mono'", weight: '700', url: `${FONTS}-Bold.woff2` },
    ]);
    for (const { url } of faces) expect(existsSync(here(url)), url).toBe(true);
  });
});
