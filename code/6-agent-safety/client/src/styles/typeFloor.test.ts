/// <reference types="node" />
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';

// jsdom applies no stylesheet, so the stylesheets themselves are read, as written: vitest hands a
// test an empty string for an imported one.
function read(path: string): string {
  return readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
}

// The page's rem, the base type, which index.css sets. (The demo's landing page kept a rem of its
// own, 18 px, and its stylesheets were held to it here; that page is not in this client.)
const REM = Number(/html\s*\{[^}]*font-size:\s*(\d+)px/.exec(read('../index.css'))![1]);

// The Kaizen type scale, in rem.
const SCALE = new Map(
  [...read('./kaizen.css').matchAll(/(--text-[a-z]+):\s*([\d.]+)rem/g)].map((m) => [
    m[1],
    Number(m[2]),
  ]),
);

// A font size in px, for the forms these stylesheets use, at the page's rem `rem`: a token of the
// scale, rem, or px. An em size is a share of the text it sits in, which is the page's rem or more
// (the floor this test holds): that share of the rem is the least it can be. A clamp is the least
// its first value.
function px(value: string, rem: number = REM): number {
  const clamp = /^clamp\(([^,]+),/.exec(value);
  if (clamp) return px(clamp[1].trim(), rem);
  const token = /^var\((--text-[a-z]+)\)$/.exec(value);
  if (token) return SCALE.get(token[1])! * rem;
  const rems = /^([\d.]+)rem$/.exec(value);
  if (rems) return Number(rems[1]) * rem;
  const em = /^([\d.]+)em$/.exec(value);
  if (em) return Number(em[1]) * rem;
  const pixels = /^([\d.]+)px$/.exec(value);
  if (pixels) return Number(pixels[1]);
  throw new Error(`a font size this test cannot read: ${value}`);
}

// The words of a value, split at the spaces that are in no brackets: `clamp(1rem, 2vw, 2rem)` is
// one word.
function words(value: string): string[] {
  const found: string[] = [];
  let depth = 0;
  let word = '';
  for (const char of value) {
    if (char === '(') depth += 1;
    if (char === ')') depth -= 1;
    if (/\s/.test(char) && depth === 0) {
      if (word !== '') found.push(word);
      word = '';
    } else {
      word += char;
    }
  }
  return word === '' ? found : [...found, word];
}

// A word before its slash, if it has one outside any brackets: a size without its line height.
function beforeSlash(word: string): string {
  let depth = 0;
  for (let i = 0; i < word.length; i += 1) {
    if (word[i] === '(') depth += 1;
    if (word[i] === ')') depth -= 1;
    if (word[i] === '/' && depth === 0) return word.slice(0, i);
  }
  return word;
}

// A `font` shorthand that sets no size of its own: the element takes its parent's, or the page's.
const NO_SIZE = new Set(['inherit', 'initial', 'unset', 'revert', 'revert-layer']);

// What a `font` shorthand may say before its size: its style, its variant, its weight and its
// stretch, in any order.
const BEFORE_SIZE =
  /^(normal|italic|oblique|-?[\d.]+deg|small-caps|bold|bolder|lighter|\d{1,4}|(ultra-|extra-|semi-)?(condensed|expanded))$/;

// The size a `font` shorthand sets, as written, or null when it sets none of its own, as
// `font: inherit`: the first of its words that is not its style, variant, weight or stretch,
// without the line height after its slash. Whether it can be read is px's to say, as for a
// font-size.
function shorthandSize(value: string): string | null {
  if (NO_SIZE.has(value)) return null;
  const size = words(value).find((word) => !BEFORE_SIZE.test(word));
  return size === undefined ? value : beforeSlash(size);
}

// Every font size a stylesheet sets, with the selector that sets it, at the page's rem `rem`:
// each `font-size`, and each size set with the `font` shorthand. A size it cannot read stops the
// test, whichever way it is set.
function fontSizes(css: string, rem: number = REM): { selector: string; size: number }[] {
  return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap((rule) => {
    const selector = rule[1].trim();
    const sizes = [...rule[2].matchAll(/font-size:\s*([^;]+);/g)].map((m) => m[1].trim());
    const shorthands = [...rule[2].matchAll(/(?:^|[;\s])font:\s*([^;]+);/g)]
      .map((m) => shorthandSize(m[1].trim()))
      .filter((size) => size !== null);
    return [...sizes, ...shorthands].map((size) => ({ selector, size: px(size, rem) }));
  });
}

// The chat's messages, as main draws them and the stage's chat shows them: the agent's markdown,
// its inline code and its tables among it. Its tool calls are below, with the step under the
// floor they take.
const CHAT = ['../components/ChatMessageView.css'];

// The real thing behind a piece, which the pieces panel folds away in its explainer.
const MORE = ['../components/RealThing.css'];

// What the frame draws over every screen: the reset at the end of the top bar, and its question.
const FRAME = ['../components/ResetButton.css'];

// The rules inside the stylesheet's first at-rule that starts with `atRule`.
function inside(css: string, atRule: string): string {
  const start = css.indexOf(atRule);
  if (start === -1) return '';
  const open = css.indexOf('{', start);
  let depth = 0;
  for (let i = open; i < css.length; i += 1) {
    if (css[i] === '{') depth += 1;
    if (css[i] === '}') depth -= 1;
    if (depth === 0) return css.slice(open + 1, i);
  }
  throw new Error(`${atRule} does not close`);
}

// The take-home's stylesheets, which have a step for a short window, such as 1366 x 768, where the
// screen packs closer to fit.
const TAKEHOME = [
  '../screens/TakeHomeScreen.css',
  '../components/RecapCard.css',
  '../components/FileList.css',
];

// What the 3D room's host draws over its canvas, the way back to the room's own view and the line
// that says it is being set up: over the scene, with the room's floor of 14 px. The room's words
// are the booth's (BOOTH_FILES).
const OVER_THE_ROOM = ['../components/Room3D/Room3D.css'];

// The approval card's stylesheet, whose card must fit at 1366 x 768. It has one rule under the
// floor, which it declares: the Policy Prover's finding, at --text-sm. Nothing else in it may go
// under the base type.
const APPROVAL_CARD = '../components/ApprovalCard.css';
const UNDER_THE_FLOOR = [{ selector: '.approval-card-facts', size: 'var(--text-sm)' }];

// A tool call's line in the chat, with what went in and what came back, open: one step under the
// floor, at --text-sm, the owner's call of 2026-11-04 ("tool call dropdowns to be smaller and more
// subtle"). Its chevron is a share of its line's type. Nothing else in it may go under the base
// type.
const TOOL_CHIP = '../components/ToolChip.css';
const TOOL_CALLS_UNDER_THE_FLOOR = [
  '.tool-chip-toggle',
  '.tool-chip-heading',
  '.tool-chip-code',
  '.tool-chip-count',
];

// A model's badge in the run, which says which model made a reply or a step: one step under the
// floor, at --text-sm, a quiet word over the reply it names, in the type of the tool calls beside
// it (the owner's call of 2026-11-04 for those, "smaller and more subtle"), its color saying which
// model at a glance. Nothing else in it may go under the base type.
const MODEL_BADGE = '../components/ModelBadge.css';
const BADGES_UNDER_THE_FLOOR = ['.model-badge'];

// The booth: the stage of the pass and everything on it, held to the base type. The stylesheets
// are found as the test runs, every one in these folders and the folders in them, so that one a
// later task adds is held as it lands; a folder not there yet has none.
const BOOTH_FOLDERS = [
  '../components/stage',
  '../components/risks',
  '../components/pieces',
  '../components/chat',
  '../components/door',
  '../components/BoothRoom2D',
  '../technical',
];

// And these two, which stand among stylesheets that other lists hold.
const BOOTH_FILES = ['../components/Room3D/BoothWords.css', '../screens/StageScreen.css'];

// A path from here that is there to read. The path is a variable: Vite rewrites `new URL` of a
// written-out path into the URL the page would load the file from, which is no file to read.
function there(path: string): boolean {
  return existsSync(new URL(path, import.meta.url));
}

function stylesheetsIn(folder: string): string[] {
  const path = `${folder}/`;
  if (!there(path)) return [];
  return readdirSync(new URL(path, import.meta.url), { recursive: true, encoding: 'utf8' })
    .filter((name) => name.endsWith('.css'))
    .map((name) => `${folder}/${name.replaceAll('\\', '/')}`)
    .sort();
}

const BOOTH = [...BOOTH_FOLDERS.flatMap(stylesheetsIn), ...BOOTH_FILES.filter(there)];

// Text the booth sets under the base type, declared beside the stylesheet that sets it, in the
// typeFloor.exceptions.ts of its folder: the rule's selector as written, the size as written, and
// why it is under the floor. Nothing, declared or not, goes under 12 px.
type Exception = { selector: string; size: string; why: string };
const LEAST = 12;

// Every typeFloor.exceptions.ts there is, by its path from here, found on disk and loaded as the
// test runs, as the stylesheets are. A glob written here would be worked out when this file is
// transformed, and the runner keeps that transform between runs for as long as this file's text
// is the same: an exceptions file added since would not be among its results, and the floor would
// say that nothing declares what the new file declares.
const SRC = '../';
const DECLARED: Record<string, { EXCEPTIONS: Exception[] }> = Object.fromEntries(
  await Promise.all(
    readdirSync(new URL(SRC, import.meta.url), { recursive: true, encoding: 'utf8' })
      .map((name) => `${SRC}${name.replaceAll('\\', '/')}`)
      .filter((path) => path.endsWith('/typeFloor.exceptions.ts'))
      .sort()
      .map(async (path) => {
        const url = new URL(path, import.meta.url).href;
        return [path, (await import(/* @vite-ignore */ url)) as { EXCEPTIONS: Exception[] }];
      }),
  ),
);

// The exceptions declared beside a stylesheet: those of its folder's typeFloor.exceptions.ts.
function exceptionsBeside(path: string): Exception[] {
  const folder = path.slice(0, path.lastIndexOf('/'));
  return DECLARED[`${folder}/typeFloor.exceptions.ts`]?.EXCEPTIONS ?? [];
}

// A rule's selectors as one line, however the stylesheet or an exception spaces and breaks them:
// `.a,\n.b` and `.a,.b` are both `.a, .b`.
function oneLine(selector: string): string {
  return selector
    .replace(/\s+/g, ' ')
    .replace(/ ?, ?/g, ', ')
    .trim();
}

// Whether an exception is for a rule's size: the same selectors, in the same order, at the same
// size.
function covers(exception: Exception, rule: { selector: string; size: number }): boolean {
  return oneLine(exception.selector) === oneLine(rule.selector) && px(exception.size) === rule.size;
}

// What is wrong with a stylesheet of the booth's, given the exceptions declared beside it, each
// in a sentence; nothing, when every size it sets is the base type or more, or is declared with
// its reason and is 12 px or more.
function boothProblems(css: string, exceptions: Exception[]): string[] {
  const problems: string[] = [];
  for (const rule of fontSizes(css)) {
    if (rule.size >= REM) continue;
    const sets = `${oneLine(rule.selector)} sets ${rule.size} px`;
    const declared = exceptions.find((exception) => covers(exception, rule));
    if (declared === undefined) {
      problems.push(
        `${sets}, under the ${REM} px base type, and no exception beside it says why`,
      );
    } else if (rule.size < LEAST) {
      problems.push(`${sets}: an exception under ${LEAST} px`);
    } else if (declared.why.trim() === '') {
      problems.push(`${sets}, and its exception does not say why`);
    }
  }
  return problems;
}

// The exceptions that no rule of the stylesheets beside them is under the floor for any more.
function unusedExceptions(sheets: string[], exceptions: Exception[]): Exception[] {
  const under = sheets.flatMap((css) => fontSizes(css)).filter(({ size }) => size < REM);
  return exceptions.filter((exception) => !under.some((rule) => covers(exception, rule)));
}

describe('the type floor', () => {
  test('reads the scale as index.css and kaizen.css set it', () => {
    expect(REM).toBe(16);
    expect(px('var(--text-md)')).toBe(16);
    expect(px('var(--text-xs)')).toBe(12);
    expect(px('1.3em')).toBeCloseTo(20.8);
    expect(px('clamp(var(--text-md), 5.25cqi, var(--text-ml))')).toBe(16);
    // At another rem, such as the 18 px the demo's landing page kept.
    expect(px('var(--text-md)', 18)).toBe(18);
  });

  test('ApprovalCard.css sets no text under the base type but its one declared exception', () => {
    const under = fontSizes(read(APPROVAL_CARD)).filter(({ size }) => size < REM);
    const declared = UNDER_THE_FLOOR.map(({ selector, size }) => ({ selector, size: px(size) }));
    expect(under).toEqual(declared);
  });

  test("ToolChip.css sets a tool call's line a step under the base type, the owner's call", () => {
    const under = fontSizes(read(TOOL_CHIP)).filter(({ size }) => size < REM);
    const step = px('var(--text-sm)');
    expect(step).toBeLessThan(REM);
    expect(under).toEqual(TOOL_CALLS_UNDER_THE_FLOOR.map((selector) => ({ selector, size: step })));
  });

  test("ModelBadge.css sets a model's badge a step under the base type, as the tool calls are", () => {
    const under = fontSizes(read(MODEL_BADGE)).filter(({ size }) => size < REM);
    const step = px('var(--text-sm)');
    expect(under).toEqual(BADGES_UNDER_THE_FLOOR.map((selector) => ({ selector, size: step })));
  });

  test.each([...TAKEHOME, ...CHAT, ...MORE, ...FRAME])(
    '%s sets no text under the base type',
    (path) => {
      const sizes = fontSizes(read(path));
      for (const { selector, size } of sizes) expect(size, selector).toBeGreaterThanOrEqual(REM);
    },
  );

  test.each(OVER_THE_ROOM)('%s sets no text under 14 px', (path) => {
    const sizes = fontSizes(read(path));
    expect(sizes).not.toEqual([]);
    for (const { selector, size } of sizes) expect(size, selector).toBeGreaterThanOrEqual(14);
  });

  test.each(TAKEHOME)('%s packs closer on a short window, its text still the base type', (path) => {
    const short = inside(read(path), '@media (max-height: 800px)');
    expect(short).not.toBe('');
    for (const { selector, size } of fontSizes(short)) {
      expect(size, selector).toBeGreaterThanOrEqual(REM);
    }
  });
});

describe("the booth's type floor", () => {
  test('the floor scans the booth folders and reads the exceptions beside the CSS', () => {
    // Found as the test runs: a stylesheet a later task adds to one of the folders is held too.
    expect(BOOTH).toContain('../components/stage/StageLayout.css');
    expect(BOOTH).toContain('../screens/StageScreen.css');
    expect(stylesheetsIn('../components/a-folder-not-there-yet')).toEqual([]);
    // The stage's own exceptions, from the file beside its stylesheets.
    expect(exceptionsBeside('../components/stage/StageLayout.css')).toContainEqual({
      selector: '.stage-eyebrow',
      size: '14px',
      why: expect.stringMatching(/\w/),
    });
    expect(exceptionsBeside('../screens/StageScreen.css')).toEqual([]);
    // A size under the floor is a problem until an exception beside it says why.
    const css = '.loud { font-size: 1rem; } .quiet { color: red; font-size: 14px; }';
    expect(boothProblems(css, [])).toEqual([expect.stringContaining('.quiet sets 14 px')]);
    const why = 'A secondary label, as the other branch sets it.';
    expect(boothProblems(css, [{ selector: '.quiet', size: '14px', why }])).toEqual([]);
    // An exception is for its own rule at its own size, and no other.
    expect(boothProblems(css, [{ selector: '.loud', size: '14px', why }])).toHaveLength(1);
    expect(boothProblems(css, [{ selector: '.quiet', size: '13px', why }])).toHaveLength(1);
  });

  test('an exception under 12 px fails', () => {
    const css = '.tiny { font-size: 11px; }';
    const exception = { selector: '.tiny', size: '11px', why: 'It is only a tag.' };
    expect(boothProblems(css, [exception])).toEqual([expect.stringContaining('under 12 px')]);
    // At 12 px it stands.
    expect(
      boothProblems('.tiny { font-size: 12px; }', [{ ...exception, size: '12px' }]),
    ).toEqual([]);
  });

  test('an exception that does not say why fails', () => {
    const css = '.quiet { font-size: 14px; }';
    expect(boothProblems(css, [{ selector: '.quiet', size: '14px', why: ' ' }])).toEqual([
      expect.stringContaining('does not say why'),
    ]);
  });

  test('a size set with the font shorthand is held as one set with font-size', () => {
    expect(fontSizes(".tag { font: 13px 'JetBrains Mono', monospace; }")).toEqual([
      { selector: '.tag', size: 13 },
    ]);
    expect(fontSizes('.chip { font: 600 13px/1 Arial, sans-serif; }')).toEqual([
      { selector: '.chip', size: 13 },
    ]);
    expect(fontSizes('.code { font: var(--text-sm)/1.4 var(--font-family-mono); }')).toEqual([
      { selector: '.code', size: 14 },
    ]);
    // Before its size, a shorthand may say its style, its variant, its weight and its stretch.
    expect(fontSizes('.note { font: italic small-caps 700 condensed 15px/1.2 serif; }')).toEqual([
      { selector: '.note', size: 15 },
    ]);
    // A clamp is the least its first value, as it is for font-size.
    expect(fontSizes('.fluid { font: 600 clamp(14px, 1.2vw, 18px)/1.3 Arial; }')).toEqual([
      { selector: '.fluid', size: 14 },
    ]);
  });

  test.each(['inherit', 'initial', 'unset', 'revert', 'revert-layer'])(
    'font: %s sets no size of its own',
    (keyword) => {
      expect(fontSizes(`button { font: ${keyword}; }`)).toEqual([]);
    },
  );

  test.each([
    ['12pt serif', '12pt'],
    ['small Arial, sans-serif', 'small'],
    ['bold calc(1rem - 3px)/1.2 Arial', 'calc(1rem - 3px)'],
    ['600 90% Arial', '90%'],
    // A system font, whose size is the system's to say.
    ['caption', 'caption'],
    ['var(--chip-font)', 'var(--chip-font)'],
  ])(
    'a font shorthand whose size cannot be read stops the test, as such a font-size does: %s',
    (value, size) => {
      const unreadable = `a font size this test cannot read: ${size}`;
      expect(() => fontSizes(`.chip { font: ${value}; }`)).toThrow(unreadable);
      // As a font-size of the same would.
      expect(() => fontSizes(`.chip { font-size: ${size}; }`)).toThrow(unreadable);
    },
  );

  test('an exception is for its rule however the rule lists its selectors', () => {
    const why = 'Secondary labels.';
    const css = `.quiet,
.still,   .hushed
{ font-size: 14px; }`;
    expect(boothProblems(css, [])).toHaveLength(1);
    const same = ['.quiet, .still, .hushed', '.quiet,.still,.hushed', css.split('{')[0]];
    for (const selector of same) {
      const exception = { selector, size: '14px', why };
      expect(boothProblems(css, [exception]), selector).toEqual([]);
      expect(unusedExceptions([css], [exception]), selector).toEqual([]);
    }
    // The same selectors and no others, in the same order.
    const others = ['.quiet, .still', '.still, .quiet, .hushed', '.quiet .still .hushed'];
    for (const selector of others) {
      expect(boothProblems(css, [{ selector, size: '14px', why }]), selector).toHaveLength(1);
    }
  });

  test('an exception that no rule of its folder uses is to be taken out', () => {
    const css = ['.quiet { font-size: 14px; }'];
    const why = 'A secondary label.';
    const used = { selector: '.quiet', size: '14px', why };
    const stale = { selector: '.gone', size: '14px', why };
    expect(unusedExceptions(css, [used])).toEqual([]);
    expect(unusedExceptions(css, [used, stale])).toEqual([stale]);
  });

  test.each(BOOTH)('%s sets no text under the base type but what is declared beside it', (path) => {
    expect(boothProblems(read(path), exceptionsBeside(path))).toEqual([]);
  });

  test.each(Object.keys(DECLARED))('every exception in %s is one a rule beside it uses', (path) => {
    const folder = path.slice(0, path.lastIndexOf('/'));
    const sheets = BOOTH.filter((sheet) => sheet.slice(0, sheet.lastIndexOf('/')) === folder);
    expect(unusedExceptions(sheets.map(read), DECLARED[path].EXCEPTIONS)).toEqual([]);
  });
});
