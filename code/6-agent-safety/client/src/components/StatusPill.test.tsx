import { render, screen } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import type { Phase, SandboxView, SessionView } from '../api/types';
import { idleView, runView } from '../test/fixtures';
import { StatusPill } from './StatusPill';

function inPhase(phase: Phase, sandbox: Partial<SandboxView> = {}): SessionView {
  return { ...runView, phase, sandbox: { ...runView.sandbox, ...sandbox } };
}

describe('StatusPill', () => {
  test.each<Phase>(['act2.run', 'act3.export'])(
    'in %s with the sandbox ready, a green pill with the policy version',
    (phase) => {
      render(<StatusPill view={inPhase(phase, { status: 'ready', policy_version: 3 })} />);
      const pill = screen.getByRole('status');
      expect(pill).toHaveTextContent('Sandbox sealed · policy v3');
      expect(pill).toHaveAttribute('data-tone', 'green');
    },
  );

  test.each<[string, SessionView]>([
    ['idle', idleView],
    ['act1.tools', inPhase('act1.tools', { status: 'none' })],
    ['act1.building', inPhase('act1.building', { status: 'none' })],
    ['act1.unshielded', inPhase('act1.unshielded', { status: 'none' })],
    ['act2.build', inPhase('act2.build', { status: 'none' })],
    ['act2.sealing', inPhase('act2.sealing', { status: 'sealing', step: 'create' })],
    ['act2.run with the sandbox torn down', inPhase('act2.run', { status: 'deleting' })],
    ['act3.export with the sandbox failed', inPhase('act3.export', { status: 'failed' })],
    ['reset', inPhase('reset', { status: 'deleting' })],
  ])('nothing in %s', (_, view) => {
    const { container } = render(<StatusPill view={view} />);
    expect(container).toBeEmptyDOMElement();
  });
});
