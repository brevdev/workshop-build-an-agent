// A hover look is a mouse's. A finger has no hover, yet the browser leaves :hover on whatever it
// last tapped, until the next tap elsewhere: a card just added would keep its lit edge, a row its
// lighter ground. So every rule that hovers is rewritten as the stylesheets are built, on the dev
// server too (vite.config.ts), to hold only while the page is not marked touched (a11y/touch.ts,
// which marks <html> at a finger's press and unmarks it as a mouse moves). The stylesheets are
// written as ever, `.card:hover`, and one written later is rewritten with the rest.
//
// The condition stands in :where(), which adds nothing to a selector's specificity: under a mouse
// every rule ranks as it did, and the page looks as it did.
//
// Left as written: the landing page's stylesheets; and the flat room's (BoothRoom2D.css), where
// the hover a tap leaves is what shows a finger the name of a thing that is no button.
const BY_MOUSE = ':where(html:not([data-touch]))';
const AS_WRITTEN = /[\\/](?:IdleScreen\.css|Greeter[\\/]|BoothRoom2D\.css)/;

// The selector, holding only under a mouse if it hovers.
export function byMouse(selector: string): string {
  return selector.includes(':hover') ? `${BY_MOUSE} ${selector}` : selector;
}

// What PostCSS hands the plugin of a rule: its selectors, and the stylesheet it is written in.
type HoverRule = { selectors: string[]; source?: { input: { file?: string } } };

// The PostCSS plugin.
export function hoverByMouse() {
  return {
    postcssPlugin: 'hover-by-mouse',
    Rule(rule: HoverRule) {
      if (!rule.selectors.some((selector) => selector.includes(':hover'))) return;
      if (AS_WRITTEN.test(rule.source?.input.file ?? '')) return;
      rule.selectors = rule.selectors.map(byMouse);
    },
  };
}
