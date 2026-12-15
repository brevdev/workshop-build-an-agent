// The types of tui.js, the real OpenShell TUI's client, which is plain JavaScript: what it draws
// and how is said at its top.

export type TuiOptions = {
  // Where the backend is: '' (the default) for the page's own origin.
  baseUrl?: string;
  // false leaves the row of keys out.
  keys?: boolean;
  // The element the large view covers; the whole page when none is given.
  overlay?: Element;
  // false leaves the large view out.
  expand?: boolean;
  // Where the font's two files are, as the bundler names them.
  fontUrls?: { regular: string; bold: string };
};

export type TuiHandle = {
  focus: () => void;
  // The large view: open it, put the screen back, and whether it is open.
  expand: () => void;
  collapse: () => void;
  expanded: () => boolean;
  // Takes away all that mount brought.
  unmount: () => void;
};

// Fills `element` with the TUI's screen and its row of keys.
export function mount(element: HTMLElement, options?: TuiOptions): TuiHandle;

// The screen's lines as runs of [style, text]: the inline CSS of a run, '' for the screen's own
// colors, and its text without the escape codes.
export function parseScreen(lines: string[]): [style: string, text: string][][];
