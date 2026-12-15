// The DOM matchers, such as toBeInTheDocument, on vitest's expect in every test file.
import '@testing-library/jest-dom/vitest';
import { afterEach, beforeEach, expect } from 'vitest';

// jsdom has no canvas, and says so on the console when a context is asked for. Answer as a browser
// without 2D canvas would. (The demo's particle background, which drew on one, is not in this
// client.)
HTMLCanvasElement.prototype.getContext = () => null;

// A test that makes React say "An update to … was not wrapped in act(...)" fails: the page drew
// again where no test was looking, so nobody asserts what a visitor sees then. The console is
// listened to, never silenced: every line prints as before. Not a vi.spyOn, which a file's own
// vi.restoreAllMocks would take off before its teardown is heard, and which the room's tests
// would find on the console.
// The demo let its landing page's tests off here; that page and its tests are not in this
// client, and no other test file is let off.
const UNWATCHED_ALLOWED: string[] = [];
let printed = console.error;
let unwatched: string[] = [];
beforeEach(() => {
  printed = console.error;
  unwatched = [];
  console.error = (...line: unknown[]) => {
    if (String(line[0]).includes('not wrapped in act(...)')) unwatched.push(String(line[1]));
    printed.apply(console, line);
  };
});
afterEach(() => {
  console.error = printed;
  const file = expect.getState().testPath ?? '';
  if (unwatched.length === 0 || UNWATCHED_ALLOWED.some((path) => file.endsWith(path))) return;
  throw new Error(`Drawn outside act(...): ${unwatched.join(', ')}. Wait for it, and assert it.`);
});
