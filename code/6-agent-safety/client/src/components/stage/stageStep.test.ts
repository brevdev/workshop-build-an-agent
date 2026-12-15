import { describe, expect, test } from 'vitest';
import type { Phase } from '../../api/types';
import { idleView } from '../../test/fixtures';
import { stageStep, type StageStep } from './stageStep';

describe('stageStep', () => {
  test.each<[Phase, boolean, StageStep]>([
    ['act1.tools', false, 'build'],
    // The builder stays while the agent starts.
    ['act1.building', false, 'build'],
    // Before the sandbox, from the moment the agent is built: by the phase, whatever the session
    // says of having opened the step.
    ['act1.unshielded', false, 'risks'],
    ['act1.unshielded', true, 'risks'],
    ['act2.build', true, 'pieces'],
    ['act2.sealing', true, 'pieces'],
    ['act2.run', true, 'pieces'],
    // A session that a presenter skipped past What can go wrong.
    ['act2.run', false, 'pieces'],
  ])('stageStep by phase: %s, risks %s, is %s', (phase, risks, step) => {
    expect(stageStep({ ...idleView, phase, risks })).toBe(step);
  });

  test('the take-home, which no stage shows, counts as the pieces: they are all in', () => {
    expect(stageStep({ ...idleView, phase: 'act3.export', risks: true })).toBe('pieces');
  });

  test('risks said before the agent is built does not skip the builder', () => {
    expect(stageStep({ ...idleView, phase: 'act1.tools', risks: true })).toBe('build');
    expect(stageStep({ ...idleView, phase: 'act1.building', risks: true })).toBe('build');
  });
});
