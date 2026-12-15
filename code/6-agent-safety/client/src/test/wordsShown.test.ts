// The words the page shows are the lab's, for a learner working alone on OpenShell 0.1.12. None
// of them names the teaching demo the page came from (its kiosk, booth, visitors, presenter), a
// service or a model the lab does not have, or a kind of tool its agent does not use.
//
// The test reads every module the page is built from, walked from main.tsx by its imports, the
// dynamic one that brings in the 3D room among them. Test files and their helpers are never
// imported by the page, so they are not read; code that ships, whether or not the lab ever shows
// it, is. In each module it reads what can reach the screen: the text between JSX tags, and every
// string, but for the names of the modules it imports and string types. A string is read as words
// when it holds a space or a capital letter: a lone lowercase token, such as 'govinfo',
// 'booth2d-plate' or 'demo_site', is an id, a key or a class name, which no one reads. A banned
// word counts only as a whole word, so the identifiers `booth-label`, `boothSync`, `scene/booth/`
// and `reset-demo` stay as they are.
//
// It reads what the strings say, wherever they are kept: renaming the constant that holds one
// hides nothing.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';

const SRC = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ENTRY = 'main.tsx';

const BANNED = [
  'kiosk',
  'booth',
  'visitor',
  'presenter',
  'demo',
  'Switchyard',
  'Lightning',
  'GovInfo',
  'GitHub',
  'Reset demo',
  'MCP tool',
];

// Strings that hold a banned word and are never shown, each by its module and its exact text, with
// why. Anything else that holds one fails, in that module or any other.
const NEVER_SHOWN: { module: string; text: string; why: string }[] = [
  {
    module: 'director/boothCalls.ts',
    text: 'GovInfo request failed',
    why: "how the demo's GovInfo tool began its answer when its call failed: the booth matches a tool's answer against it, and shows nothing of it",
  },
];

// The whole word, any case, alone or with a plural or a possessive: not joined to a letter, a
// digit, `_`, `-`, `/` or `.` on either side.
const escape = (word: string) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const PATTERNS = BANNED.map(
  (word) => [word, new RegExp(`(?<![\\w\\-/.])${escape(word)}(?:s|['’]s)?(?![\\w\\-/.])`, 'i')] as const,
);

// The banned words a string holds, read as words or not at all (see the head of this file).
function bannedIn(text: string): string[] {
  if (!/\s|[A-Z]/.test(text)) return [];
  return PATTERNS.filter(([, pattern]) => pattern.test(text)).map(([word]) => word);
}

// The module a relative specifier names, as a path under src/; null for a package, a stylesheet
// or a picture.
function resolve(specifier: string, from: string): string | null {
  if (!specifier.startsWith('.')) return null;
  const base = path.resolve(SRC, path.dirname(from), specifier.replace(/\?.*$/, ''));
  for (const tail of ['', '.ts', '.tsx', '/index.ts', '/index.tsx']) {
    const file = base + tail;
    if (/\.tsx?$/.test(file) && fs.existsSync(file) && fs.statSync(file).isFile()) {
      return path.relative(SRC, file);
    }
  }
  return null;
}

const parse = (module: string) =>
  ts.createSourceFile(
    module,
    fs.readFileSync(path.join(SRC, module), 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    module.endsWith('.tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );

// Whether a string node names a module: an import's, an export's or a dynamic import()'s.
function namesAModule(node: ts.Node): boolean {
  const { parent } = node;
  if (ts.isImportDeclaration(parent) || ts.isExportDeclaration(parent)) return true;
  return ts.isCallExpression(parent) && parent.expression.kind === ts.SyntaxKind.ImportKeyword;
}

// Every module the page is built from, by its imports and re-exports, dynamic ones included.
function pageModules(): string[] {
  const reached = [ENTRY];
  for (let at = 0; at < reached.length; at += 1) {
    const visit = (node: ts.Node) => {
      if (ts.isStringLiteralLike(node) && namesAModule(node)) {
        const next = resolve(node.text, reached[at]);
        if (next !== null && !reached.includes(next)) reached.push(next);
      }
      ts.forEachChild(node, visit);
    };
    visit(parse(reached[at]));
  }
  return reached;
}

type Said = { module: string; line: number; text: string };

// What can reach the screen from one module: its JSX text and its strings, as Said.
function wordsOf(module: string): Said[] {
  const source = parse(module);
  const found: Said[] = [];
  const keep = (node: ts.Node, text: string) => {
    const line = source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
    found.push({ module, line, text });
  };
  const visit = (node: ts.Node) => {
    if (ts.isJsxText(node)) {
      keep(node, node.text);
    } else if (
      ts.isStringLiteral(node) ||
      ts.isNoSubstitutionTemplateLiteral(node) ||
      ts.isTemplateHead(node) ||
      ts.isTemplateMiddle(node) ||
      ts.isTemplateTail(node)
    ) {
      if (!namesAModule(node) && !ts.isLiteralTypeNode(node.parent)) keep(node, node.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

describe('the words the page shows', () => {
  it('reads every module the page is built from, and no test', () => {
    const modules = pageModules();
    // The 3D room comes in through a dynamic import (components/Room3D/worldFactory.ts).
    for (const module of [
      'App.tsx',
      'content/notices.ts',
      'components/ResetButton.tsx',
      'scene/booth/floor.ts',
    ]) {
      expect(modules).toContain(module);
    }
    expect(modules.filter((module) => /\.test\.tsx?$|^test\//.test(module))).toEqual([]);
    expect(modules.length).toBeGreaterThan(200);
  });

  it('reads a banned word as a whole word, in words and not in ids', () => {
    expect(bannedIn('Reset demo')).toEqual(['demo', 'Reset demo']);
    expect(bannedIn('One moment: the kiosk is resetting.')).toEqual(['kiosk']);
    expect(bannedIn("The demo's visitors")).toEqual(['visitor', 'demo']);
    expect(bannedIn('MCP tool: api.open-meteo.com')).toEqual(['MCP tool']);
    expect(bannedIn('SWITCHYARD')).toEqual(['Switchyard']);
    expect(bannedIn('GovInfo')).toEqual(['GovInfo']);
    for (const id of ['govinfo', 'booth2d-plate', 'demo_site', 'reset-demo', 'switchyard']) {
      expect(bannedIn(id)).toEqual([]);
    }
    for (const identifier of ['booth-label booth-refusal', 'boothSync', 'see scene/booth/floor.ts']) {
      expect(bannedIn(identifier)).toEqual([]);
    }
  });

  it("names nothing of the demo's world", () => {
    const allowed = (said: Said) =>
      NEVER_SHOWN.some(({ module, text }) => module === said.module && text === said.text);
    const found = pageModules()
      .flatMap(wordsOf)
      .filter((said) => bannedIn(said.text).length > 0 && !allowed(said))
      .map(
        ({ module, line, text }) =>
          `${module}:${line} ${bannedIn(text).join(', ')} in ${JSON.stringify(text.trim())}`,
      );
    expect(found).toEqual([]);
  });

  it('lets off only strings that are still there', () => {
    for (const { module, text } of NEVER_SHOWN) {
      expect(wordsOf(module).map((said) => said.text)).toContain(text);
    }
  });
});
