// The app's static import graph, as the bundler sees it, for the tests that keep one part of
// the app out of another's reach (entryGraph.test.ts, content/roomLabels.test.ts).
//
// The project compiles with verbatimModuleSyntax, so an import is erased exactly when it is
// written `import type` (or `export type … from`): those are skipped, and so is every dynamic
// import(). Any other import or re-export counts, one with inline `type` names among its names
// included, as it stays in the built module.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// The app's source folder, which every module's name here is relative to.
const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const THREE = 'three';

// A module's source with its comments taken out, and its strings left as they are. A string
// may hold what looks like a comment's start, as a pattern ('src/**/*.ts') or an address
// ('http://…') does: read as one, it would take the code after it, imports included, out of the
// walk. So the source is read through once, by what each character is in: code, a string of
// either quote or a template, with its escapes, or a comment. What this misreads: a regular
// expression, which is read as code, where it holds a quote or a comment's start; and words in
// JSX with an apostrophe, which is taken for a string's start. Each loses track only to the
// next quote, or the comment's end. A comment's start with no end after it is no comment:
// valid code has none, so it is one of those misreadings, and is kept as code, where read as a
// comment it would take every import to the file's end out of the walk.
export function withoutComments(source: string): string {
  let code = '';
  let quote: string | null = null;
  for (let at = 0; at < source.length; at += 1) {
    const [char, next] = [source[at], source[at + 1]];
    if (quote !== null) {
      code += char;
      if (char === '\\') code += source[(at += 1)] ?? '';
      else if (char === quote) quote = null;
    } else if (char === '/' && next === '/') {
      while (at < source.length && source[at] !== '\n') at += 1;
      code += '\n';
    } else if (char === '/' && next === '*' && source.indexOf('*/', at + 2) !== -1) {
      at = source.indexOf('*/', at + 2) + 1;
      code += ' ';
    } else {
      if (char === "'" || char === '"' || char === '`') quote = char;
      code += char;
    }
  }
  return code;
}

// What a module imports for its values: the specifiers of its imports and re-exports that are
// not type-only, and not dynamic.
export function valueImports(source: string): string[] {
  // Comments quote imports too (import('../../scene')): none of them is one.
  const code = withoutComments(source);
  const found: string[] = [];
  const from = /\b(import|export)\s+(type\s+)?(?:[\w$*\s,{}]+?)\s*from\s*['"]([^'"]+)['"]/g;
  for (const [, , typeOnly, specifier] of code.matchAll(from)) {
    if (typeOnly === undefined) found.push(specifier);
  }
  // An import for its effect alone: import './styles.css'.
  for (const [, specifier] of code.matchAll(/\bimport\s*['"]([^'"]+)['"]/g)) found.push(specifier);
  return found;
}

// What a module of the app's code is written in: TypeScript, or JavaScript, which the bundler
// takes into a chunk the same way.
const CODE = ['.ts', '.tsx', '.js', '.jsx', '.mjs'];

// The module a specifier names, as a path under src/, or `three`; null for any other package
// and for what is no module of the app's code (a stylesheet, a picture).
function resolve(specifier: string, from: string): string | null {
  if (specifier === THREE || specifier.startsWith(`${THREE}/`)) return THREE;
  if (!specifier.startsWith('.')) return null;
  const base = path.resolve(SRC, path.dirname(from), specifier.replace(/\?.*$/, ''));
  const tails = ['', ...CODE, ...CODE.map((ending) => `/index${ending}`)];
  for (const tail of tails) {
    const file = base + tail;
    const code = CODE.some((ending) => file.endsWith(ending));
    if (code && fs.existsSync(file) && fs.statSync(file).isFile()) {
      return path.relative(SRC, file);
    }
  }
  return null;
}

// Every module reached from `root` by value imports, each with the module that led to it.
export function reachedFrom(root: string): Map<string, string | null> {
  const via = new Map<string, string | null>([[root, null]]);
  const queue = [root];
  for (let at = 0; at < queue.length; at += 1) {
    const module = queue[at];
    if (module === THREE) continue;
    const source = fs.readFileSync(path.join(SRC, module), 'utf8');
    for (const specifier of valueImports(source)) {
      const next = resolve(specifier, module);
      if (next === null || via.has(next)) continue;
      via.set(next, module);
      queue.push(next);
    }
  }
  return via;
}

// The chain of imports that leads to `module`, from the root.
export function chainTo(module: string, via: Map<string, string | null>): string {
  const chain: string[] = [];
  for (let at: string | null = module; at !== null; at = via.get(at) ?? null) chain.unshift(at);
  return chain.join(' → ');
}
