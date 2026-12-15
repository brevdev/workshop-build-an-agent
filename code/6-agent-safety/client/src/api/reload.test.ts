import { afterEach, describe, expect, test, vi } from 'vitest';
import { handedFrom, reloadPage } from './reload';

// The page as the launcher's proxy serves it, and the stand-in that a second opening of the lab
// started, on a port of its own behind the same proxy, which handed its tab to this page's
// server (lab/server/handover.py).
const HERE = 'https://lab.example/user/me/proxy/8791/';
const STAND_IN = 'https://lab.example/user/me/proxy/8792/';

describe('handedFrom', () => {
  test("a tab that a stand-in handed over has the stand-in's address after the prefix", () => {
    expect(handedFrom(`m6lab:${STAND_IN}`, HERE)).toBe(STAND_IN);
    // Its query and fragment with it.
    expect(handedFrom(`m6lab:${STAND_IN}?token=t#top`, HERE)).toBe(`${STAND_IN}?token=t#top`);
  });

  // A tab's name may be anything another page gave it: only the stand-in's own is taken.
  test.each([
    ['no name', ''],
    ["another page's name", 'some-other-app:{"tab":1}'],
    ['the prefix in other letters', `M6LAB:${STAND_IN}`],
    ['the prefix not first', ` m6lab:${STAND_IN}`],
    ['the prefix alone', 'm6lab:'],
    ['words after it', 'm6lab:not an address'],
    ['a path with no origin', 'm6lab:/user/me/proxy/8792/'],
    ['another host', 'm6lab:https://elsewhere.example/user/me/proxy/8792/'],
    ['another scheme', 'm6lab:http://lab.example/user/me/proxy/8792/'],
    ['another port', 'm6lab:https://lab.example:8443/user/me/proxy/8792/'],
    ['a script', 'm6lab:javascript:alert(1)'],
    ['a file', 'm6lab:file:///etc/hosts'],
  ])('ignores %s', (_, name) => {
    expect(handedFrom(name, HERE)).toBeNull();
  });
});

describe('reloadPage', () => {
  // The page's location, which reloadPage reads and moves: jsdom moves no page.
  const page = { href: HERE, search: '', reload: vi.fn(), replace: vi.fn() };

  afterEach(() => {
    vi.unstubAllGlobals();
    window.name = '';
    vi.clearAllMocks();
  });

  test('goes to the stand-in that handed the tab over, in place of this page', () => {
    vi.stubGlobal('location', page);
    window.name = `m6lab:${STAND_IN}`;
    reloadPage();
    expect(page.replace).toHaveBeenCalledExactlyOnceWith(STAND_IN);
    expect(page.reload).not.toHaveBeenCalled();
  });

  test('reloads the page where it is, with no stand-in or with one on another origin', () => {
    vi.stubGlobal('location', page);
    for (const name of ['', 'something else', 'm6lab:https://elsewhere.example/proxy/8792/']) {
      window.name = name;
      reloadPage();
    }
    expect(page.reload).toHaveBeenCalledTimes(3);
    expect(page.replace).not.toHaveBeenCalled();
  });
});
