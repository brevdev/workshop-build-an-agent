import { describe, expect, test } from 'vitest';
import { declared, stylesheetRules, stylesheetSteps } from '../test/stylesheets';

const SHEET = stylesheetSteps('./touch.css', import.meta.url);
const RULES = SHEET.steps[0]?.rules ?? [];

// The declarations the stylesheet gives one selector of a rule's list, all its rules together.
function said(selector: string): string {
  const found = RULES.filter((each) =>
    each.selector.split(',').some((one) => one.trim() === selector),
  );
  expect(found.length, selector).toBeGreaterThan(0);
  return found.map((each) => each.body).join(';');
}

// A length in px, as a number.
const px = (value: string | undefined) => Number.parseFloat(value ?? 'NaN');

// The reach of a control's ::after (or ::before) over and under it: the first and third of its
// inset's values, each as far out as it is negative.
function reach(selector: string): { over: number; under: number } {
  const inset = (declared(said(selector), 'inset') ?? '').split(/\s+/).map((each) => -px(each));
  const [over, , under = over] = inset;
  return { over, under };
}

// A component's own stylesheet, for what it draws under a mouse.
const drawn = (path: string, selector: string, property: string) => {
  const rule = stylesheetRules(path, import.meta.url).find((each) => each.selector === selector);
  expect(rule, `${selector} in ${path}`).toBeDefined();
  return declared(rule!.body, property);
};

describe('a finger alone', () => {
  test('every rule holds on a screen that can be touched, and none under a mouse alone', () => {
    expect(SHEET.top).toEqual([]);
    expect(SHEET.steps.map((step) => step.query)).toEqual(['(any-pointer: coarse)']);
    expect(RULES.length).toBeGreaterThan(10);
  });

  test('it sizes and reaches, and draws nothing: no colour, no type, no motion', () => {
    const properties = new Set(
      RULES.flatMap((each) =>
        each.body
          .split(';')
          .map((one) => one.split(':')[0].trim())
          .filter(Boolean),
      ),
    );
    expect([...properties].sort()).toEqual([
      'content',
      'inset',
      'margin-top',
      'min-height',
      'padding-top',
      'position',
      'row-gap',
      'z-index',
    ]);
  });
});

describe('with room to grow', () => {
  test.each([
    ".piece-row[data-state='done']",
    '.pieces-test',
    '.live-chat-chip',
    '.live-chat-box',
    '.live-chat-send',
    '.room3d-reset-view',
    '.revoke-list-button',
    '.reset-demo-yes',
    '.reset-demo-no',
  ])('%s is 44 px tall or more', (control) => {
    expect(declared(said(`:root ${control}`), 'min-height')).toBe('44px');
  });

  test('the reset, its question and the Technical pill are a hairline taller', () => {
    for (const control of ['.reset-demo-pill', '.reset-demo-confirm', '.technical-pill']) {
      expect(declared(said(`:root ${control}`), 'min-height')).toBe('max(46px, calc(48rem / 18))');
    }
  });
});

describe('in rows, one over another', () => {
  // Each is drawn with a hairline, and its reach is measured from inside it.
  const HAIRLINE = 1;

  test.each(['.live-chat-risky-chip', '.tool-chip-toggle', '.tech-chip'])(
    '%s grows to 36 px and reaches 4 px past its hairline, over and under',
    (control) => {
      expect(declared(said(`:root ${control}`), 'min-height')).toBe('36px');
      const { over, under } = reach(`${control}::after`);
      expect(over - HAIRLINE).toBe(4);
      expect(under - HAIRLINE).toBe(4);
      expect(36 + over + under - 2 * HAIRLINE).toBe(44);
    },
  );

  test('two rows are 44 px apart, so that no reach lies over a neighbour', () => {
    // 36 px and 8 px between: each reach has half of that air.
    expect(declared(said(':root .live-chat-risky-row'), 'row-gap')).toBe('8px');
    expect(declared(said(':root .tech-chips'), 'row-gap')).toBe('8px');
    // The chat's tool lines stand 8 px apart as every entry of the log does, no closer.
    expect(drawn('../components/chat/LiveChat.css', '.live-chat-log', 'gap')).toBe('8px');
    const next = ':root .live-chat-log > .tool-chip + .tool-chip';
    expect(declared(said(next), 'margin-top')).toBe('0');
  });

  test('the risky asks keep their rows apart on a short stage too', () => {
    // The short stage's own rule for the row, which this outranks by naming it after :root.
    const short = '.live-chat[data-short]:not([data-wide]) .live-chat-risky-row';
    expect(drawn('../components/chat/LiveChat.css', short, 'gap')).toBe('3px');
    expect(declared(said(`:root ${short}`), 'row-gap')).toBe('8px');
  });

  test('a risky ask is as tall on a stage of any height', () => {
    const rules = RULES.filter((each) => /live-chat-risky-chip(?!:)/.test(each.selector));
    expect(rules.map((each) => declared(each.body, 'min-height')).filter(Boolean)).toEqual([
      '36px',
    ]);
  });
});

describe('the press reaches over the air round the control', () => {
  // Each control with what its own stylesheet draws: where, how tall, and its hairline.
  const REACHED: [control: string, path: string, tall: number, hairline: number][] = [
    ['.risk-try', '../components/risks/RisksPanel.css', 24, 0],
    ['.piece-explainer-close', '../components/pieces/PiecesPanel.css', 28, 0],
    ['.live-chat-expand', '../components/chat/LiveChat.css', 32, 1],
    ['.live-chat-new', '../components/chat/LiveChat.css', 28, 1],
  ];

  test.each(REACHED)('%s takes 44 px with its reach', (control, path, tall, hairline) => {
    const height = drawn(path, control, 'height');
    const least = drawn(path, control, 'min-height');
    expect(px(height === '100%' || height === undefined ? least : height)).toBe(tall);
    const { over, under } = reach(`${control}::after`);
    expect(tall + over + under - 2 * hairline).toBeGreaterThanOrEqual(44);
  });

  test('More asks grows to 36 px, reaches 4 px past its hairline, and has room for it', () => {
    expect(declared(said(':root .live-chat-more'), 'min-height')).toBe('36px');
    expect(reach('.live-chat-more::after')).toEqual({ over: 5, under: 5 });
    // The asks' box cuts what leaves it: it begins as much higher, and pads as much.
    expect(drawn('../components/chat/LiveChat.css', '.live-chat-asks', 'overflow-y')).toBe('auto');
    expect(declared(said(':root .live-chat-asks'), 'margin-top')).toBe('-4px');
    expect(declared(said(':root .live-chat-asks'), 'padding-top')).toBe('4px');
    // Its reach lies over the list it opens, which comes after it in the page.
    expect(declared(said(':root .live-chat-more'), 'z-index')).toBe('1');
  });

  test('every reach shows nothing, and stands on a control that is positioned', () => {
    const reaches = RULES.filter((each) => /::after/.test(each.selector)).flatMap((each) =>
      each.selector.split(',').map((one) => one.trim()),
    );
    const controls = [...new Set(reaches)].map((each) => each.replace('::after', ''));
    expect(controls.length).toBeGreaterThanOrEqual(10);
    // Positioned by its own stylesheet: Expand in the chat's corner.
    const POSITIONED: Record<string, [string, string]> = {
      '.live-chat-expand': ['../components/chat/LiveChat.css', 'absolute'],
    };
    for (const control of controls) {
      const after = said(`${control}::after`);
      expect(declared(after, 'content'), control).toBe("''");
      expect(declared(after, 'position'), control).toBe('absolute');
      expect(declared(after, 'inset'), control).toMatch(/^-\d+px/);
      const own = POSITIONED[control];
      if (own === undefined) expect(declared(said(control), 'position'), control).toBe('relative');
      else expect(drawn(own[0], control, 'position'), control).toBe(own[1]);
    }
  });
});
