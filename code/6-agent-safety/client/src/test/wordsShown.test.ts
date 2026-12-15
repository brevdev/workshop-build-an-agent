// The words the page shows are the lab's, for a learner working alone on OpenShell 0.1.12. None
// of them names the teaching demo the page came from (its kiosk, booth, visitors, presenter), a
// service or a model the lab does not have, or a kind of tool its agent does not use.
//
// The test reads every module the page is built from, walked from main.tsx by its imports, the
// dynamic one that brings in the 3D room among them, and the plain JavaScript among them
// (technical/tui/tui.js). Test files and their helpers are never imported by the page, so they
// are not read; code that ships, whether or not the lab ever shows it, is. In each module it reads
// what can reach the screen: the text between JSX tags, and every string, but for the names of
// the modules it imports and string types. One word alone is read too, as a tag's text
// (<b>kiosk</b>) or half of a sentence cut in two may be. A banned word counts only as a whole
// word, so the ids `booth-label`, `boothSync`, `booth2d-plate`, `demo_site` and `reset-demo`, the
// file `booth.ts` and the path `scene/booth/` stay as they are. A full stop after a word ends a
// sentence, and does not join the word to anything. A string that is exactly a banned word and
// is only ever a name in code, such as the id 'govinfo', is let off in the modules listed below,
// with why.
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

// Strings that hold a banned word and are never shown, each by its exact text and the modules it
// is in, with why. Anything else that holds one fails, in those modules or any other.
const NEVER_SHOWN: { text: string; modules: string[]; why: string }[] = [
  {
    text: 'GovInfo request failed',
    modules: ['director/boothCalls.ts'],
    why: "how the demo's GovInfo tool began its answer when its call failed: the booth matches a tool's answer against it, and shows nothing of it",
  },
  {
    text: 'govinfo',
    modules: [
      'components/Room3D/BoothWords.tsx',
      'components/chat/AskChips.tsx',
      'content/pieces.ts',
      'content/roomLabels.ts',
      'content/tools.ts',
      'director/boothCalls.ts',
      'director/boothFeed.ts',
      'scene/booth/pieces/beats.ts',
      'scene/booth/slots.ts',
      'scene/booth/tools/index.ts',
      'state/outcomes.ts',
    ],
    why: "the id of the demo's law-search tool, which the code still sets a tool's or a card's id against: the lab's agent has the tools weather and web_search (lab/server/content.py), and an id is not shown",
  },
  {
    text: 'switchyard',
    modules: [
      'components/BoothRoom2D/BoothPicture.tsx',
      'components/BoothRoom2D/BoothRoom2D.tsx',
      'components/Room3D/BoothWords.tsx',
      'content/roomLabels.ts',
      'director/booth.ts',
      'hooks/useKeptSwitch.ts',
      'scene/booth/homes.ts',
      'scene/booth/index.ts',
      'scene/booth/pieces/index.ts',
      'screens/StageScreen.tsx',
    ],
    why: "the id of the demo's model switch, as a thing in the room and a setting the tab keeps: the lab's agent has one model, so the room draws no switch, and an id is not shown",
  },
  {
    text: 'booth',
    modules: ['director/booth.ts'],
    why: 'the kind of what the director hands the room to draw: a name in code, not shown',
  },
];

// The whole word, any case, alone or with a plural or a possessive: not joined to a letter, a
// digit, `_`, `-` or `/` on either side, nor by a full stop to a letter or a digit, as in a
// file's name (booth.ts) or a property's path (view.booth). A full stop that ends a sentence
// joins it to nothing.
const escape = (word: string) => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const PATTERNS = BANNED.map(
  (word) =>
    [
      word,
      new RegExp(`(?<![\\w\\-/]|\\w\\.)${escape(word)}(?:s|['’]s)?(?![\\w\\-/]|\\.\\w)`, 'i'),
    ] as const,
);

// The banned words a string holds.
function bannedIn(text: string): string[] {
  return PATTERNS.filter(([, pattern]) => pattern.test(text)).map(([word]) => word);
}

// The module a relative specifier names, as a path under src/; null for a package, a stylesheet
// or a picture.
function resolve(specifier: string, from: string): string | null {
  if (!specifier.startsWith('.')) return null;
  const base = path.resolve(SRC, path.dirname(from), specifier.replace(/\?.*$/, ''));
  for (const tail of ['', '.ts', '.tsx', '.js', '.jsx', '/index.ts', '/index.tsx', '/index.js']) {
    const file = base + tail;
    if (/\.[jt]sx?$/.test(file) && fs.existsSync(file) && fs.statSync(file).isFile()) {
      return path.relative(SRC, file);
    }
  }
  return null;
}

const KINDS: Record<string, ts.ScriptKind> = {
  '.ts': ts.ScriptKind.TS,
  '.tsx': ts.ScriptKind.TSX,
  '.js': ts.ScriptKind.JS,
  '.jsx': ts.ScriptKind.JSX,
};

const parse = (module: string) =>
  ts.createSourceFile(
    module,
    fs.readFileSync(path.join(SRC, module), 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    KINDS[path.extname(module)],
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
    expect(modules.filter((module) => /\.test\.[jt]sx?$|^test\//.test(module))).toEqual([]);
    expect(modules.length).toBeGreaterThan(200);
  });

  it('reads a banned word as a whole word, and not inside an id', () => {
    expect(bannedIn('Reset demo')).toEqual(['demo', 'Reset demo']);
    expect(bannedIn('One moment: the kiosk is resetting.')).toEqual(['kiosk']);
    expect(bannedIn("The demo's visitors")).toEqual(['visitor', 'demo']);
    expect(bannedIn('MCP tool: api.open-meteo.com')).toEqual(['MCP tool']);
    expect(bannedIn('SWITCHYARD')).toEqual(['Switchyard']);
    expect(bannedIn('GovInfo')).toEqual(['GovInfo']);
    for (const id of ['booth2d-plate', 'demo_site', 'reset-demo']) {
      expect(bannedIn(id)).toEqual([]);
    }
    // An id that is the word itself is read as the word: only NEVER_SHOWN lets it off.
    expect(bannedIn('govinfo')).toEqual(['GovInfo']);
    expect(bannedIn('switchyard')).toEqual(['Switchyard']);
    for (const identifier of ['booth-label booth-refusal', 'boothSync', 'see scene/booth/floor.ts']) {
      expect(bannedIn(identifier)).toEqual([]);
    }
  });

  it('reads a banned word that ends a sentence, and one that stands alone', () => {
    // Two lines of content/notices.ts before the words were rewritten (95b2bbd^, :141 and :391),
    // and a third whose banned word ends it (:306): the first matcher let all three words pass.
    expect(bannedIn('This screen may not drive the kiosk.')).toEqual(['kiosk']);
    expect(bannedIn('Something went wrong on the kiosk. Try again, or press Reset demo.')).toEqual([
      'kiosk',
      'demo',
      'Reset demo',
    ]);
    expect(
      bannedIn('GitHub did not take your repo, so you get it as a download from this kiosk.'),
    ).toEqual(['kiosk', 'GitHub']);
    expect(bannedIn('Ask the presenter.')).toEqual(['presenter']);
    expect(bannedIn('Press Reset demo!')).toEqual(['demo', 'Reset demo']);
    expect(bannedIn('“Lightning”…')).toEqual(['Lightning']);
    // One lowercase word, as the text of a tag (<b>kiosk</b>) or half of a sentence cut in two.
    expect(bannedIn('kiosk')).toEqual(['kiosk']);
    expect(bannedIn('visitors')).toEqual(['visitor']);
    // A file's name and a property's path are not words.
    for (const name of ['booth.ts', 'tui/booth.css', 'view.booth', 'config.demo.port']) {
      expect(bannedIn(name)).toEqual([]);
    }
  });

  it('reads the plain JavaScript the page ships, too', () => {
    expect(pageModules()).toContain('technical/tui/tui.js');
  });

  it("names nothing of the demo's world", () => {
    const allowed = (said: Said) =>
      NEVER_SHOWN.some(({ text, modules }) => text === said.text && modules.includes(said.module));
    const found = pageModules()
      .flatMap(wordsOf)
      .filter((said) => bannedIn(said.text).length > 0 && !allowed(said))
      .map(
        ({ module, line, text }) =>
          `${module}:${line} ${bannedIn(text).join(', ')} in ${JSON.stringify(text.trim())}`,
      );
    expect(found).toEqual([]);
  });

  it('lets off only strings that are still there, in modules the page is built from', () => {
    const modules = pageModules();
    for (const { text, modules: listed } of NEVER_SHOWN) {
      for (const module of listed) {
        expect(modules, module).toContain(module);
        expect(wordsOf(module).map((said) => said.text), `${module}: ${text}`).toContain(text);
      }
    }
  });
});
