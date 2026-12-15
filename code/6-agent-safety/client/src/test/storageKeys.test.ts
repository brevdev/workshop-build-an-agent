/// <reference types="node" />
// The browser's storage the page writes to is JupyterLab's too: the launcher's frame is on
// JupyterLab's origin, as is every other tab of it. So every key of the page's begins m6lab.,
// the lab's own, and takes no name of JupyterLab's or of another tile's.
import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, describe, expect, test } from 'vitest';
import {
  qualityOverride,
  rememberFallback,
  rememberStep,
  roomOverride,
} from '../components/Room3D/override';
import { setCalmMotion } from '../hooks/useCalmMotion';
import { setKept } from '../hooks/useKeptSwitch';
import { withoutComments } from './importGraph';

// The modules that use the browser's storage, by their path from src/: each writes its own keys.
const WRITERS = [
  'components/Room3D/override.ts',
  'hooks/useCalmMotion.ts',
  'hooks/useKeptSwitch.ts',
];

const SESSION = '4d7cd626b796458198e7938ec8be5adb';

afterEach(() => {
  setCalmMotion(false);
  localStorage.clear();
  sessionStorage.clear();
  history.replaceState(null, '', '/');
});

describe("the page's keys in the browser's storage", () => {
  test('every key each of them writes begins m6lab.', () => {
    history.replaceState(null, '', '/?room=3d&quality=2');
    setCalmMotion(true);
    for (const what of ['technical', 'arrived', 'switchyard'] as const) {
      setKept(what, SESSION, true);
    }
    roomOverride();
    qualityOverride();
    rememberStep(SESSION, 2);
    rememberFallback(SESSION, 'too slow, under 24 fps');
    expect([...Object.keys(localStorage), ...Object.keys(sessionStorage)].sort()).toEqual([
      `m6lab.arrived.${SESSION}`,
      'm6lab.calm',
      'm6lab.quality',
      'm6lab.room',
      'm6lab.room-memory',
      `m6lab.switchyard.${SESSION}`,
      `m6lab.technical.${SESSION}`,
    ]);
  });

  test('no module but those uses the storage', () => {
    // In a variable: Vite turns new URL() of a literal into an asset's address.
    const SRC = '../';
    const src = new URL(SRC, import.meta.url);
    const users = readdirSync(src, { recursive: true, encoding: 'utf8' })
      .map((name) => name.replaceAll('\\', '/'))
      .filter((name) => /\.(?:ts|tsx|js)$/.test(name) && !/\.test\.tsx?$/.test(name))
      .filter((name) => !name.startsWith('test/'))
      .filter((name) => {
        const code = withoutComments(readFileSync(new URL(name, src), 'utf8'));
        return /\b(?:localStorage|sessionStorage)\b/.test(code);
      })
      .sort();
    expect(users).toEqual(WRITERS);
  });
});
