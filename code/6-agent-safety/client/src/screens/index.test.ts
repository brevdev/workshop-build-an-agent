import { describe, expect, test } from 'vitest';
import type { Phase } from '../api/types';
import { idleView } from '../test/fixtures';
import { screenFor, screenOf, stageOf, type ScreenId } from '.';

// The phases of the pass itself, from the agent's builder to the last piece of the shell.
const PASS: Phase[] = [
  'act1.tools',
  'act1.building',
  'act1.unshielded',
  'act2.build',
  'act2.sealing',
  'act2.run',
];

describe('screenFor', () => {
  test('screenFor maps every phase from the build to the run to one stage', () => {
    for (const phase of PASS) expect(screenFor(phase), phase).toBe('stage');
    // One key for all of them: App's slide never takes the stage out between two of its phases.
    expect(new Set(PASS.map((phase) => stageOf(screenFor(phase)))).size).toBe(1);
  });

  test.each<[Phase, ScreenId]>([
    ['act3.export', 'takehome'],
    ['reset', 'resetting'],
  ])('%s shows the %s screen', (phase, screen) => {
    expect(screenFor(phase)).toBe(screen);
  });

  test('there is no landing page: a session nobody has started shows the stage, as the build does, and no phase shows another screen than these three', () => {
    expect(screenFor('idle')).toBe('stage');
    // The same stage as the build's: the start, idle to act1.tools, slides nothing out.
    expect(stageOf(screenFor('idle'))).toBe(stageOf(screenFor('act1.tools')));
    const phases: Phase[] = ['idle', ...PASS, 'act3.export', 'reset'];
    expect([...new Set(phases.map(screenFor))].sort()).toEqual(['resetting', 'stage', 'takehome']);
  });

  test('Act 1 has no model screen: the start lands on the stage, and act1.model is no phase', () => {
    // The web app's start goes from idle to act1.tools (shellblocks/server/routes.py).
    expect(screenFor('act1.tools')).toBe('stage');
    // The phase the model screen showed, which the web app no longer has: no screen shows it.
    const gone: string = 'act1.model';
    expect(screenFor(gone as Phase)).toBeUndefined();
  });
});

describe('screenOf', () => {
  test('until the lab under the room is up, every phase shows the setup screen; once it is, the screen for the phase', () => {
    for (const status of ['checking', 'running', 'failed'] as const) {
      for (const phase of [...PASS, 'act3.export', 'reset'] as Phase[]) {
        const view = { ...idleView, phase, setup: { ...idleView.setup, status } };
        expect(screenOf(view), `${status} ${phase}`).toBe('setup');
      }
    }
    expect(screenOf(idleView)).toBe('stage');
    expect(screenOf({ ...idleView, phase: 'act3.export' })).toBe('takehome');
  });
});

describe('stageOf', () => {
  test('every screen has a stage of its own, so that moving between two of them slides', () => {
    const screens: ScreenId[] = ['stage', 'takehome', 'resetting', 'setup'];
    expect(new Set(screens.map(stageOf)).size).toBe(screens.length);
  });
});
