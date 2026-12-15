/*
 * The real OpenShell TUI, `openshell term`, in a panel of the page, read only.
 *
 * The server runs one `openshell term` for every viewer, on its own gateway and workspace, and
 * streams its screen (shellblocks/server/tui.py). This file draws that screen and sends keys.
 *
 *   import { mount } from './tui/tui.js';
 *   var tui = mount(element, {fontUrls: {regular: regularUrl, bold: boldUrl}});
 *   ...
 *   tui.unmount();
 *
 * It is a module, which exports mount and parseScreen; the same two are the page-wide
 * OpenShellTui (window.OpenShellTui), as they were when this file was a script of the page's.
 *
 * mount(element, options) fills `element` with the screen and a row of keys, and returns
 * {unmount, focus, expand, collapse, expanded}. unmount takes away all that mount brought: the
 * stream, the timers, the large view, what is in `element`, and, with the last TUI of the page to
 * go, the stylesheet and the font's two faces in it. The screen's font is scaled to the element's
 * size: the stage's dock, 544 px wide at 1600x900, holds the TUI's 116 columns at 7.5 px. Expand
 * (the last key of the row, or a click on the screen) moves the same screen, with its keys, into
 * a large view over the page, about 1200 x 780 at 1600x900, where its rows are about 16 px; Esc,
 * Close or a click outside it puts it back, and the keyboard with Expand. Options:
 *   baseUrl  where the backend is: '' (the default) for this page's own origin.
 *   keys     false leaves the row of keys out; the keyboard still works while the screen has the
 *            focus.
 *   overlay  the element the large view covers (the default: the whole page); the technical dock
 *            passes a layer of the stage's, so that the view is the stage's own (TuiView.tsx).
 *   expand   false leaves the large view out.
 *   fontUrls {regular, bold}: where the font's two files are, as the page's bundler names them
 *            (with Vite, the `?url` imports of fonts/JetBrainsMono-Regular.woff2 and -Bold.woff2).
 *            Without it they are looked for in fonts/ beside the page.
 *
 * Only the navigation keys that the server lists (GET /api/tui) are sent, from the keyboard while
 * the screen has the focus or from the row of keys, and the server refuses any other. Sandbox
 * takes the TUI to the session's sandbox (POST /api/tui/home). In the large view, Esc closes it
 * and is not sent; Back sends it. Where the backend has no TUI, in its fake world or on a machine
 * without tmux, the panel says why, in the server's words, and shows no screen.
 *
 * The screen's font is JetBrains Mono 2.304 (SIL Open Font License 1.1, fonts/OFL.txt), whose two
 * files stand in fonts/ beside this file, so that every browser draws the TUI with the same
 * glyphs.
 */
(function (root) {
  'use strict';

  // The keyboard's keys that stand for the server's key names. Shift-Tab is Tab with Shift.
  var KEYBOARD = {
    ArrowUp: 'up', ArrowDown: 'down', PageUp: 'pageup', PageDown: 'pagedown', Tab: 'tab',
    Escape: 'esc', p: 'policy', r: 'rules', l: 'logs', g: 'top', G: 'bottom', f: 'follow'
  };
  // The row of keys: [server key name, label, what it does]. 'home' is the Sandbox key.
  var BUTTONS = [
    ['policy', 'Policy', 'The sandbox\'s policy (p)'],
    ['rules', 'Rules', 'The sandbox\'s network rules (r)'],
    ['logs', 'Logs', 'The sandbox\'s logs (l)'],
    ['up', '\u2191', 'Up'],
    ['down', '\u2193', 'Down'],
    ['pageup', 'PgUp', 'Page up'],
    ['pagedown', 'PgDn', 'Page down'],
    ['tab', 'Tab', 'The next panel of the dashboard (Tab)'],
    ['esc', 'Back', 'Back (Esc)'],
    ['home', 'Sandbox', 'The session\'s sandbox, or the dashboard when there is none']
  ];
  // The terminal's sixteen colors, in the NVIDIA palette: red only for errors, amber only for
  // what waits, green for the accent, neutrals for the rest. The TUI's own RGB colors (its
  // NVIDIA green, its dark green borders and title bar) are drawn as they are.
  var PALETTE = [
    '#000000', '#f44336', '#76b900', '#ffb300', '#888888', '#aaaaaa', '#b3b3b3', '#cccccc',
    '#444444', '#f44336', '#8dc63f', '#ffb300', '#aaaaaa', '#cccccc', '#e6e6e6', '#ffffff'
  ].map(hexRgb);
  var DEFAULT_FG = hexRgb('#e6e6e6');
  var DEFAULT_BG = hexRgb('#0d0d0d');
  // The screen's line height, in ems. A row is a whole number of pixels, and never taller than
  // the font's own glyphs (ascent and descent, measured): JetBrains Mono's box-drawing glyphs reach
  // 0.1 em past them, a fallback's reach them, so the TUI's borders join either way.
  var LINE = 1.2;
  // The font, from where the page says its files are; then fonts the machine may have.
  var FACE = 'OpenShell TUI Mono';
  var FONT = "'" + FACE + "', 'JetBrains Mono', 'SF Mono', Menlo, 'DejaVu Sans Mono', monospace";
  // Where the font's files are looked for when the page does not say: fonts/ beside the script
  // that this file is, or, for a module, which has no script of its own to name, beside the page.
  var HERE = (function () {
    var script = document.currentScript;
    try {
      return new URL('.', script && script.src ? script.src : location.href).href;
    } catch (error) {
      return '';
    }
  })();
  // The font's two faces, from `urls` ({regular, bold}), or else from HERE.
  function faces(urls) {
    return [['Regular', 400, urls && urls.regular], ['Bold', 700, urls && urls.bold]].map(
      function (face) {
        var url = face[2] || HERE + 'fonts/JetBrainsMono-' + face[0] + '.woff2';
        return '@font-face{font-family:\'' + FACE + '\';font-style:normal;font-weight:' +
          face[1] + ';font-display:block;src:url("' + url + '") format("woff2")}';
      }
    ).join('');
  }
  var EXPAND_ICON = '<svg viewBox="0 0 16 16" width="12" height="12" fill="none" ' +
    'stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" ' +
    'aria-hidden="true"><path d="M9.5 2.5h4v4M6.5 13.5h-4v-4M13.5 2.5l-4.5 4.5M2.5 13.5l4.5-4.5"/>' +
    '</svg>';

  var CSS = [
    '.ost{display:flex;flex-direction:column;box-sizing:border-box;width:100%;height:100%;',
    'min-height:0;background:#0d0d0d;color:#e6e6e6;font-family:' + FONT + ';',
    'border:1px solid #2a2a2a;border-radius:6px;overflow:hidden}',
    '.ost-screen{position:relative;flex:1;min-height:0;outline:none;cursor:default;',
    'overflow:hidden}',
    '.ost-screen.ost-zoom{cursor:zoom-in}',
    '.ost-screen:focus-visible,.ost-screen.ost-focus{box-shadow:inset 0 0 0 1px #76b900}',
    '.ost-pre{position:absolute;top:6px;left:50%;transform:translateX(-50%);margin:0;',
    'white-space:pre;line-height:' + LINE + ';font-family:' + FONT + ';',
    'font-variant-ligatures:none;font-feature-settings:"liga" 0,"calt" 0;letter-spacing:0;',
    'font-kerning:none;color:#e6e6e6}',
    '.ost-ln{height:var(--ost-row,' + LINE + 'em);overflow:hidden}',
    '.ost-bar{display:flex;gap:4px;padding:5px 6px;border-top:1px solid #2a2a2a;',
    'background:#111111;flex-wrap:nowrap}',
    '.ost-k{flex:1 1 auto;min-width:0;padding:4px 5px;font:600 11px ' + FONT + ';color:#e6e6e6;',
    'background:#1a1a1a;border:1px solid #333333;border-radius:4px;cursor:pointer;',
    'white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.ost-k:hover{border-color:#76b900}',
    '.ost-k[aria-pressed=true]{border-color:#76b900;color:#76b900}',
    '.ost-k:disabled{opacity:.4;cursor:default;border-color:#333333}',
    '.ost-k.ost-x{flex:none;display:inline-flex;align-items:center;gap:5px;color:#76b900;',
    'border-color:#76b900}',
    '.ost-k.ost-x:hover{background:rgba(118,185,0,.16)}',
    '.ost-k.ost-x[hidden]{display:none}',
    '.ost-note{min-height:14px;padding:2px 8px 4px;font-size:11px;color:#aaaaaa;',
    'white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.ost-note.ost-error{color:#f44336}',
    '.ost-off{flex:1;display:flex;align-items:center;justify-content:center;padding:24px;',
    'text-align:center;font-size:13px;line-height:1.5;color:#aaaaaa}',
    // The large view: a veil over the page or the stage, and the screen in a box in its middle.
    '.ost-veil{position:absolute;inset:0;z-index:60;background:rgba(0,0,0,.72);',
    'pointer-events:auto}',
    '.ost-big{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);',
    'width:min(1200px,calc(100% - 48px));height:min(780px,calc(100% - 48px));',
    'display:flex;flex-direction:column;box-sizing:border-box;background:#0d0d0d;',
    'border:1px solid #76b900;border-radius:10px;overflow:hidden;',
    'box-shadow:0 24px 80px rgba(0,0,0,.6)}',
    '.ost-head{flex:none;display:flex;align-items:center;gap:10px;height:30px;',
    'padding:0 6px 0 12px;border-bottom:1px solid #2a2a2a;background:#111111;',
    'font:13px ' + FONT + ';color:#aaaaaa;white-space:nowrap}',
    '.ost-head b{color:#76b900;font-weight:700}',
    '.ost-head span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}',
    '.ost-close{flex:none;height:24px;padding:0 10px;font:600 12px ' + FONT + ';',
    'color:#e6e6e6;background:#1a1a1a;border:1px solid #333333;border-radius:4px;',
    'cursor:pointer}',
    '.ost-close:hover{border-color:#76b900}',
    '.ost-big .ost{flex:1;height:auto;min-height:0;border:0;border-radius:0}',
    '.ost-big .ost-bar{justify-content:center;gap:6px;padding:6px 10px}',
    '.ost-big .ost-k{flex:0 0 auto;min-width:68px;padding:4px 12px;font-size:12px}',
    '.ost-big .ost-note{font-size:12px;padding:2px 12px 3px}'
  ].join('');

  function hexRgb(hex) {
    var n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  // One of the 256 colors of `38;5;n`: the sixteen above, the 6x6x6 cube, and the grays.
  function color256(n) {
    if (n < 16) return PALETTE[n];
    if (n < 232) {
      n -= 16;
      var step = [0, 95, 135, 175, 215, 255];
      return [step[Math.floor(n / 36)], step[Math.floor(n / 6) % 6], step[n % 6]];
    }
    var gray = 8 + (n - 232) * 10;
    return [gray, gray, gray];
  }

  function blank() {
    return {fg: null, bg: null, bold: false, dim: false, italic: false, under: false, rev: false};
  }

  // Apply one SGR sequence's parameters to the drawing state `st`.
  function applySgr(st, params) {
    var p = params === '' ? [0] : params.split(';').map(function (s) {
      return s === '' ? 0 : parseInt(s, 10);
    });
    for (var i = 0; i < p.length; i++) {
      var c = p[i];
      if (c === 0) {
        var fresh = blank();
        for (var k in fresh) st[k] = fresh[k];
      } else if (c === 1) st.bold = true;
      else if (c === 2) st.dim = true;
      else if (c === 3) st.italic = true;
      else if (c === 4) st.under = true;
      else if (c === 7) st.rev = true;
      else if (c === 22) { st.bold = false; st.dim = false; }
      else if (c === 23) st.italic = false;
      else if (c === 24) st.under = false;
      else if (c === 27) st.rev = false;
      else if (c >= 30 && c <= 37) st.fg = PALETTE[c - 30];
      else if (c >= 90 && c <= 97) st.fg = PALETTE[c - 90 + 8];
      else if (c >= 40 && c <= 47) st.bg = PALETTE[c - 40];
      else if (c >= 100 && c <= 107) st.bg = PALETTE[c - 100 + 8];
      else if (c === 39) st.fg = null;
      else if (c === 49) st.bg = null;
      else if (c === 38 || c === 48) {
        var value = null;
        if (p[i + 1] === 5) { value = color256(p[i + 2] || 0); i += 2; }
        else if (p[i + 1] === 2) {
          value = [p[i + 2] || 0, p[i + 3] || 0, p[i + 4] || 0];
          i += 4;
        }
        if (value) { if (c === 38) st.fg = value; else st.bg = value; }
      }
    }
  }

  function css(rgb) { return 'rgb(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ')'; }

  // The inline style of text drawn in state `st`, '' for the screen's own colors.
  function styleOf(st) {
    var fg = st.fg, bg = st.bg;
    if (st.rev) { var swap = fg || DEFAULT_FG; fg = bg || DEFAULT_BG; bg = swap; }
    if (st.dim) {
      var base = fg || DEFAULT_FG, under = bg || DEFAULT_BG;
      fg = [0, 1, 2].map(function (j) { return Math.round(base[j] * 0.55 + under[j] * 0.45); });
    }
    var out = '';
    if (fg) out += 'color:' + css(fg) + ';';
    if (bg) out += 'background:' + css(bg) + ';';
    if (st.bold) out += 'font-weight:700;';
    if (st.italic) out += 'font-style:italic;';
    if (st.under) out += 'text-decoration:underline;';
    return out;
  }

  // The screen's lines as runs of [style, text]. tmux carries a line's last colors on into the
  // next, so the state runs through the whole screen. Escape codes other than colors are dropped.
  function parseScreen(lines) {
    var st = blank();
    var codes = /\x1b\[([0-9;:?]*)([@-~])|\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)|\x1b[@-_]?/g;
    return lines.map(function (line) {
      var runs = [];
      var at = 0;
      var push = function (text) {
        if (!text) return;
        var style = styleOf(st);
        var last = runs[runs.length - 1];
        if (last && last[0] === style) last[1] += text; else runs.push([style, text]);
      };
      codes.lastIndex = 0;
      var m;
      while ((m = codes.exec(line)) !== null) {
        push(line.slice(at, m.index));
        if (m[2] === 'm') applySgr(st, m[1] || '');
        at = codes.lastIndex;
      }
      push(line.slice(at));
      return runs;
    });
  }

  // The stylesheet, with the font's two faces, is in the page for as long as a TUI is mounted:
  // the first to mount adds it, with the faces from where that one says, and the last to unmount
  // takes it away, so that a page that has shown the TUI and shows it no more keeps nothing of it.
  var mounted = 0;
  function addStyle(fontUrls) {
    mounted += 1;
    if (document.getElementById('ost-style')) return;
    var tag = document.createElement('style');
    tag.id = 'ost-style';
    tag.textContent = faces(fontUrls) + CSS;
    document.head.appendChild(tag);
  }

  function dropStyle() {
    mounted -= 1;
    if (mounted > 0) return;
    var tag = document.getElementById('ost-style');
    if (tag) tag.remove();
    // The faces went with it: the next TUI to mount loads them again.
    fontsLoading = null;
  }

  // The font's two weights, once for the stylesheet that names them: a promise that settles when
  // both have loaded, or failed.
  var fontsLoading = null;
  function loadFonts() {
    if (!fontsLoading) {
      fontsLoading = document.fonts && document.fonts.load ? Promise.all([
        document.fonts.load('400 16px "' + FACE + '"'),
        document.fonts.load('700 16px "' + FACE + '"')
      ]).catch(function () {}) : Promise.resolve();
    }
    return fontsLoading;
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  function mount(element, options) {
    options = options || {};
    var base = (options.baseUrl || '').replace(/\/$/, '');
    var canExpand = options.expand !== false;
    addStyle(options.fontUrls);
    element.textContent = '';
    var panel = el('div', 'ost');
    element.appendChild(panel);

    var screen = el('div', 'ost-screen');
    screen.tabIndex = 0;
    screen.setAttribute('role', 'application');
    screen.setAttribute('aria-label', 'The OpenShell TUI, read only: arrows, Page Up and Down, ' +
      'Tab, Esc, p for the policy, r for the rules, l for the logs');
    var pre = el('pre', 'ost-pre');
    screen.appendChild(pre);
    var bar = el('div', 'ost-bar');
    var note = el('div', 'ost-note');
    var buttons = {};
    BUTTONS.forEach(function (b) {
      var button = el('button', 'ost-k', b[1]);
      button.type = 'button';
      button.title = b[2];
      button.disabled = true;
      button.addEventListener('click', function () {
        if (b[0] === 'home') home(); else send(b[0]);
        screen.focus();
      });
      buttons[b[0]] = button;
      bar.appendChild(button);
    });
    var grow = el('button', 'ost-k ost-x');
    grow.type = 'button';
    grow.title = 'The same screen, large, over the page (Esc closes it)';
    grow.innerHTML = EXPAND_ICON + '<span>Expand</span>';
    grow.hidden = !canExpand;
    grow.addEventListener('click', function () { expand(); });
    bar.appendChild(grow);

    var allowed = [];
    var cols = 80, rows = 48;
    var drawn = [];        // each line's node and what it shows
    var stream = null;
    var retry = null;
    var gone = false;
    var noteTimer = null;
    var frameNote = '';
    var fitter = null;
    var big = null;        // the large view while it is open: its veil and box
    var shown = false;     // whether the screen is in the panel (the TUI is available)

    function say(text, error) {
      note.textContent = text || '';
      note.className = 'ost-note' + (error ? ' ost-error' : '');
    }

    function flash(text) {
      // A key's refusal that comes once the TUI is gone has no note to show in, and starts no
      // timer.
      if (gone) return;
      say(text, true);
      clearTimeout(noteTimer);
      noteTimer = setTimeout(function () { noteTimer = null; say(frameNote); }, 4000);
    }

    function unavailable(reason) {
      collapse();
      shown = false;
      panel.textContent = '';
      panel.appendChild(el('div', 'ost-off', reason));
    }

    // The font's advance and the height of its glyphs, in ems, measured on the font in use.
    var advance = 0, glyphs = LINE;
    function measure() {
      var probe = el('span', null, new Array(101).join('M'));
      probe.style.cssText = 'position:absolute;visibility:hidden;white-space:pre;font:100px ' +
        FONT + ';font-variant-ligatures:none;line-height:normal';
      document.body.appendChild(probe);
      var box = probe.getBoundingClientRect();
      advance = box.width / 100 / 100 || 0.6;
      glyphs = box.height / 100 || LINE;
      probe.remove();
    }

    // The font size at which `cols` x `rows` characters fill the screen's box, and the height of
    // a row, a whole number of pixels. In an element whose height is its content's, the box has
    // none of its own: the width alone sets the size, and the box is made as tall as the screen.
    function fit() {
      if (!advance) measure();
      screen.style.height = screen.style.flex = '';
      var width = screen.clientWidth - 12, height = screen.clientHeight - 12;
      if (width <= 0) return;
      var tall = height > 40;
      // The tallest whole row the box's height leaves; a font no larger than that row allows
      // (1.12 ems a row), so that no line's letters are clipped by the next.
      var most = tall ? Math.floor(height / rows) : Infinity;
      var size = width / (cols * advance);
      if (tall) size = Math.min(size, height / (rows * LINE), most / 1.12);
      size = Math.max(5, Math.floor(size * 4) / 4);
      var px = Math.min(Math.round(size * LINE), Math.floor(size * glyphs), most);
      px = Math.max(5, px);
      pre.style.fontSize = size + 'px';
      pre.style.lineHeight = px + 'px';
      pre.style.setProperty('--ost-row', px + 'px');
      pre.style.width = cols + 'ch';
      screen.dataset.font = String(size);
      screen.dataset.row = String(px);
      if (!tall) {
        screen.style.flex = 'none';
        screen.style.height = rows * px + 12 + 'px';
      }
    }

    function draw(frame) {
      if (frame.cols !== cols || frame.rows !== rows) {
        cols = frame.cols; rows = frame.rows;
        fit();
      }
      var parsed = parseScreen(frame.lines);
      for (var i = 0; i < parsed.length; i++) {
        var sig = JSON.stringify(parsed[i]);
        if (drawn[i] && drawn[i].sig === sig) continue;
        var line = el('div', 'ost-ln');
        parsed[i].forEach(function (run) {
          var span = el('span', null, run[1]);
          if (run[0]) span.setAttribute('style', run[0]);
          line.appendChild(span);
        });
        if (!line.firstChild) line.appendChild(document.createTextNode(' '));
        if (drawn[i]) pre.replaceChild(line, drawn[i].node); else pre.appendChild(line);
        drawn[i] = {node: line, sig: sig};
      }
      while (drawn.length > parsed.length) pre.removeChild(drawn.pop().node);
      ['policy', 'rules', 'logs'].forEach(function (name) {
        var here = frame.view === 'sandbox' && frame.place === name;
        buttons[name].setAttribute('aria-pressed', here ? 'true' : 'false');
      });
      frameNote = frame.note || (frame.state === 'starting' ? 'Starting openshell term' : '');
      if (!noteTimer) say(frameNote);
    }

    function post(path, body) {
      return fetch(base + path, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: body ? JSON.stringify(body) : undefined
      }).then(function (answer) {
        if (answer.ok) return answer.json();
        return answer.json().then(function (data) {
          throw new Error(data && data.detail ? data.detail : 'HTTP ' + answer.status);
        }, function () { throw new Error('HTTP ' + answer.status); });
      });
    }

    // Keys in flight: a key held down sends no more than two at a time, so that the TUI does
    // not go on moving long after it is let go (the server spaces keys out).
    var inFlight = 0;
    function send(name) {
      if (allowed.indexOf(name) < 0 || inFlight >= 2) return;
      inFlight += 1;
      post('/api/tui/key', {key: name}).catch(function (error) {
        flash(error.message);
      }).then(function () { inFlight -= 1; });
    }

    function home() {
      post('/api/tui/home').catch(function (error) { flash(error.message); });
    }

    function onKey(event) {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      var name = event.key === 'Tab' && event.shiftKey ? 'shift-tab' : KEYBOARD[event.key];
      if (!name || allowed.indexOf(name) < 0) return;
      event.preventDefault();
      event.stopPropagation();
      send(name);
    }

    // The large view: the same panel, moved into a box over the overlay element, and back.
    function expand() {
      if (big || !canExpand || !shown || gone) return;
      var host = options.overlay || document.body;
      var veil = el('div', 'ost-veil');
      if (host === document.body) veil.style.position = 'fixed';
      var box = el('div', 'ost-big');
      box.setAttribute('role', 'dialog');
      box.setAttribute('aria-modal', 'true');
      box.setAttribute('aria-label', 'The OpenShell TUI, large');
      var head = el('div', 'ost-head');
      head.appendChild(el('b', null, 'openshell term'));
      head.appendChild(el('span', null, 'the real OpenShell TUI, read only'));
      var close = el('button', 'ost-close', 'Close');
      close.type = 'button';
      close.title = 'Close (Esc)';
      close.addEventListener('click', shut);
      head.appendChild(close);
      box.appendChild(head);
      // The dock keeps its height while its panel is away, so nothing under the veil moves.
      element.style.minHeight = element.offsetHeight + 'px';
      box.appendChild(panel);
      veil.appendChild(box);
      var downOutside = false;
      veil.addEventListener('pointerdown', function (event) {
        downOutside = event.target === veil;
      });
      veil.addEventListener('click', function (event) {
        if (downOutside && event.target === veil) shut();
        downOutside = false;
      });
      host.appendChild(veil);
      big = {veil: veil, box: box};
      grow.hidden = true;
      screen.classList.remove('ost-zoom');
      window.addEventListener('keydown', onBigKey, true);
      fit();
      screen.focus();
    }

    function collapse() {
      if (!big) return;
      window.removeEventListener('keydown', onBigKey, true);
      var veil = big.veil;
      big = null;
      if (!gone) element.appendChild(panel);
      element.style.minHeight = '';
      veil.remove();
      grow.hidden = !canExpand;
      screen.classList.toggle('ost-zoom', canExpand);
      if (!gone) fit();
    }

    // The viewer closes the large view, with Esc, Close or a press outside it: the keyboard goes
    // back to Expand, which opens it. Not to the screen: there Tab and Esc are the TUI's, and a
    // keyboard that came back to it could not get away.
    function shut() {
      collapse();
      grow.focus();
    }

    // Esc closes the large view, before the screen would send it: Back sends it there. Not
    // while another modal is over the view, such as the presenter's menu, which is drawn later
    // in the page: that Esc is the modal's, and goes on to it.
    function onBigKey(event) {
      if (event.key !== 'Escape') return;
      var layers = document.querySelectorAll('[aria-modal="true"]');
      if (layers.length && layers[layers.length - 1] !== big.box) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      shut();
    }

    function listen() {
      if (gone) return;
      stream = new EventSource(base + '/api/tui/screen');
      stream.addEventListener('screen', function (event) {
        draw(JSON.parse(event.data));
      });
      stream.onerror = function () {
        // A stream the server refused, or ended, is closed for good: ask again in a while.
        if (stream && stream.readyState === EventSource.CLOSED) {
          stream = null;
          retry = setTimeout(start, 5000);
        }
      };
    }

    function start() {
      retry = null;
      if (gone) return;
      fetch(base + '/api/tui').then(function (answer) {
        if (!answer.ok) throw new Error('HTTP ' + answer.status);
        return answer.json();
      }).then(function (status) {
        if (gone) return;
        if (!status.available) {
          unavailable(status.reason);
          return;
        }
        allowed = status.keys || [];
        cols = status.cols; rows = status.rows;
        BUTTONS.forEach(function (b) {
          buttons[b[0]].disabled = b[0] !== 'home' && allowed.indexOf(b[0]) < 0;
        });
        screen.title = status.command;
        if (!panel.contains(screen)) {
          panel.textContent = '';
          panel.appendChild(screen);
          if (options.keys !== false) panel.appendChild(bar);
          panel.appendChild(note);
        }
        shown = true;
        screen.classList.toggle('ost-zoom', canExpand && !big);
        fit();
        listen();
      }).catch(function (error) {
        if (gone) return;
        unavailable('The OpenShell TUI could not be asked for: ' + error.message);
        retry = setTimeout(start, 5000);
      });
    }

    screen.addEventListener('keydown', onKey);
    screen.addEventListener('focus', function () { screen.classList.add('ost-focus'); });
    screen.addEventListener('blur', function () { screen.classList.remove('ost-focus'); });
    screen.addEventListener('mousedown', function () { screen.focus(); });
    // A click on the screen in its panel opens the large view.
    screen.addEventListener('click', function () { if (!big) expand(); });
    if (typeof ResizeObserver === 'function') {
      fitter = new ResizeObserver(function () { fit(); });
      fitter.observe(screen);
    }
    loadFonts().then(function () {
      if (gone) return;
      advance = 0;
      fit();
    });
    start();

    return {
      focus: function () { screen.focus(); },
      expand: expand,
      collapse: collapse,
      expanded: function () { return !!big; },
      unmount: function () {
        if (gone) return;
        gone = true;
        collapse();
        if (stream) stream.close();
        stream = null;
        clearTimeout(retry);
        clearTimeout(noteTimer);
        if (fitter) fitter.disconnect();
        element.textContent = '';
        dropStyle();
      }
    };
  }

  root.OpenShellTui = {mount: mount, parseScreen: parseScreen};
})(window);

export var mount = window.OpenShellTui.mount;
export var parseScreen = window.OpenShellTui.parseScreen;
