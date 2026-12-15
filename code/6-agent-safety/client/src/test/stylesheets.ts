/// <reference types="node" />
import { readFileSync } from 'node:fs';

// A stylesheet's rules as written, each its selector and its declarations, its comments left out:
// the stylesheet at `path` from `base`, the test's own `import.meta.url`, so that a test names it
// as it imports it ('./PaletteCard.css'). A rule under an at-rule is listed as one at the top level
// is, without its at-rule. The path is passed in, not written into `new URL`, which Vite would make
// an asset's.
export function stylesheetRules(path: string, base: string): { selector: string; body: string }[] {
  const css = readFileSync(new URL(path, base), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((rule) => ({
    selector: rule[1].trim(),
    body: rule[2],
  }));
}

// A stylesheet's rules by where they stand: `top`, those under no @media, and `steps`, its @media
// blocks in the order they are written, each its query and the rules under it. The stylesheet is
// named as for stylesheetRules. A later step outranks an earlier one where both hold, so a test of
// a size that steps down with the window reads the steps in this order.
export function stylesheetSteps(
  path: string,
  base: string,
): {
  top: { selector: string; body: string }[];
  steps: { query: string; rules: { selector: string; body: string }[] }[];
} {
  const css = readFileSync(new URL(path, base), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const media = /@media\s*([^{]+)\{((?:[^{}]*\{[^{}]*\})*)[^{}]*\}/g;
  const rules = (text: string) =>
    [...text.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((rule) => ({
      selector: rule[1].trim(),
      body: rule[2],
    }));
  return {
    top: rules(css.replace(media, '')),
    steps: [...css.matchAll(media)].map((step) => ({ query: step[1].trim(), rules: rules(step[2]) })),
  };
}

// The value a rule's declarations give `property`, or undefined, its spaces and line breaks each
// one space: `box-shadow`'s shadows, written on lines of their own, read as one line.
export function declared(body: string, property: string): string | undefined {
  const value = new RegExp(`(?:^|;)\\s*${property}\\s*:\\s*([^;]+)`).exec(body)?.[1];
  return value?.trim().replace(/\s+/g, ' ');
}
