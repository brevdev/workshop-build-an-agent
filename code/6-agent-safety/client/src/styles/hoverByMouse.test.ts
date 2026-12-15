import { describe, expect, test } from 'vitest';
import { byMouse, hoverByMouse } from './hoverByMouse';

// A rule as PostCSS hands one to a plugin: its selectors, and the stylesheet it is written in.
function rule(selectors: string[], file = '/app/src/components/builder/BuilderPanel.css') {
  return { selectors, source: { input: { file } } };
}

describe('hoverByMouse', () => {
  test('a hover look holds only while the page is not marked touched, at the specificity it had', () => {
    expect(byMouse('.build-card:hover')).toBe(':where(html:not([data-touch])) .build-card:hover');
    expect(byMouse('.piece-row[data-state="done"]:hover .tick')).toBe(
      ':where(html:not([data-touch])) .piece-row[data-state="done"]:hover .tick',
    );
  });

  test('a selector with no hover in it is left as written', () => {
    expect(byMouse('.build-card:focus-visible')).toBe('.build-card:focus-visible');
  });

  test("the plugin rewrites each of a rule's selectors that hovers, and no other", () => {
    const written = rule(['.a:hover', '.a:focus-visible', '.b:hover > i']);
    hoverByMouse().Rule(written);
    expect(written.selectors).toEqual([
      ':where(html:not([data-touch])) .a:hover',
      '.a:focus-visible',
      ':where(html:not([data-touch])) .b:hover > i',
    ]);
  });

  test('a rule with no hover is not written to at all', () => {
    const written = Object.freeze(rule(['.a', '.b:active']));
    expect(() => hoverByMouse().Rule(written)).not.toThrow();
  });

  test("the landing page's stylesheets are left as written, and the flat room's, where a tap's hover is what shows a thing's name", () => {
    for (const file of [
      '/app/src/screens/IdleScreen.css',
      '/app/src/components/Greeter/Greeter.css',
      '/app/src/components/BoothRoom2D/BoothRoom2D.css',
    ]) {
      const written = rule(['.idle-start:hover'], file);
      hoverByMouse().Rule(written);
      expect(written.selectors).toEqual(['.idle-start:hover']);
    }
  });
});
