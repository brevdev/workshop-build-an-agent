import { useEffect, useRef } from 'react';
import boldUrl from './tui/fonts/JetBrainsMono-Bold.woff2?url';
import regularUrl from './tui/fonts/JetBrainsMono-Regular.woff2?url';
import { mount } from './tui/tui.js';

// What the screen says of itself to whoever cannot see it, after tui.js's own words for it, which
// name the keys the TUI takes: the way out of it, in the dock and in its large view.
const WAY_OUT = 'press backtick to leave the terminal';
const WAY_OUT_LARGE = 'press Esc to leave the large view';

// The real `openshell term` in the dock, read only, as the backend streams it: the other branch's
// own client (tui/tui.js) draws the screen and its row of keys into this box, sends the thirteen
// navigation keys and no other, and where the backend has no TUI, as on its fake world, says why
// in the server's words. It is mounted as the dock comes and unmounted as it goes, which closes
// its stream and takes everything it added to the page with it.
//
// Expand, or a click on the screen, opens the same screen large over the room. It opens on a
// layer of the stage's own, over the panels and the chat (TechnicalDock.css, .tech-tui-large),
// which carries the stage's type as every portal of the stage's does; Esc, Close or a click
// outside puts the screen back, and the keyboard with Expand.
//
// The backtick is the keyboard's way out of the TUI. A backtick pressed anywhere on the stage
// switches technical mode (TechnicalPill), and the TUI's screen takes keys on a plain element,
// which that switch does not know to leave alone: so a backtick pressed in the TUI, in its box or
// in its large view, goes no further, and does not close the dock under the hands that are on
// the TUI. In the dock, on the screen, where Tab, Shift-Tab and Esc are the TUI's own and would
// keep a keyboard there for good, or on a key of the row under it, it moves the focus to the
// Technical pill, from where Tab goes on through the stage. In the large view the pill is under
// the view, and the way out is Esc, which closes it. The screen's label says which of the two
// it is, where the screen stands.
//
// Tab passes the screen (tabindex -1): a keyboard on its way through the stage, from the pill to
// the room and the chat, would otherwise stop on it, where Tab goes to the TUI. A click on the
// screen, a key of the row and Expand still put the focus there, as tui.js has them do.
export function TuiView() {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = box.current;
    if (element === null) return;
    const stage = element.closest('.stage-layout') ?? document.body;
    const large = document.createElement('div');
    large.className = 'stage-portal tech-tui-large';
    stage.append(large);

    const keep = (event: KeyboardEvent) => {
      if (event.key !== '`') return;
      event.stopPropagation();
      const held = event.ctrlKey || event.metaKey || event.altKey;
      // In the dock: the screen, or a key of the row under it. Not in the large view.
      const { target } = event;
      if (held || !(target instanceof HTMLElement) || !element.contains(target)) return;
      event.preventDefault();
      const pill = stage.querySelector<HTMLElement>('.technical-pill');
      if (pill !== null) pill.focus();
      else target.blur();
    };
    element.addEventListener('keydown', keep);
    large.addEventListener('keydown', keep);

    // The TUI is asked for relative to the page (./api/tui), as every call of the page's is:
    // JupyterLab serves the page under its proxy's prefix and passes on only what is under it.
    const tui = mount(element, {
      baseUrl: '.',
      overlay: large,
      fontUrls: { regular: regularUrl, bold: boldUrl },
    });

    // tui.js draws in a panel of its own, which it puts in the box at once and moves to the large
    // view and back, and puts its screen in that panel once the server has said the TUI is
    // there. As the screen comes it leaves the order Tab goes round in, and its label takes the
    // way out of where it stands, in tui.js's own words for it and then these.
    const panel = element.querySelector('.ost');
    let own: string | null = null;
    const label = () => {
      const screen = panel?.querySelector<HTMLElement>('.ost-screen');
      if (!screen) return;
      own ??= screen.getAttribute('aria-label') ?? '';
      const said = `${own}; ${large.contains(screen) ? WAY_OUT_LARGE : WAY_OUT}`;
      if (screen.getAttribute('aria-label') !== said) screen.setAttribute('aria-label', said);
      if (screen.tabIndex !== -1) screen.tabIndex = -1;
    };
    // Watched for no more than that: what stands in the box, in the panel and on the large
    // view's layer, each one's own children. The lines the screen draws with every frame are
    // none of them.
    const watch = new MutationObserver(label);
    for (const place of [element, panel, large]) {
      if (place !== null) watch.observe(place, { childList: true });
    }

    return () => {
      watch.disconnect();
      tui.unmount();
      element.removeEventListener('keydown', keep);
      large.remove();
    };
  }, []);

  return <div className="tech-tui" ref={box} />;
}
