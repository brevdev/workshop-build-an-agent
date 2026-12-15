import { render, screen, within } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import type { Phase } from '../api/types';
import { idleView, runView } from '../test/fixtures';
import { TopBar } from './TopBar';

describe('TopBar', () => {
  test('shows the NVIDIA mark, the title, and the status of the shell', () => {
    // Over the take-home, where the sandbox is sealed.
    const sealed = { ...runView.sandbox, status: 'ready' as const, policy_version: 3 };
    const { unmount } = render(
      <TopBar view={{ ...runView, phase: 'act3.export', sandbox: sealed }} />,
    );
    expect(screen.getByRole('img', { name: 'NVIDIA' })).toBeInTheDocument();
    expect(screen.getByText('OpenShell Building Blocks')).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Sandbox sealed · policy v3');
    unmount();
    // Given a session at idle, where there is no shell to speak of: the mark and the title alone.
    render(<TopBar view={idleView} />);
    expect(screen.getByRole('img', { name: 'NVIDIA' })).toBeInTheDocument();
    expect(screen.getByText('OpenShell Building Blocks')).toBeInTheDocument();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  test('puts what App gives it at the right end, after the status', () => {
    render(
      <TopBar view={runView}>
        <button type="button">Reset demo</button>
      </TopBar>,
    );
    const right = screen.getByRole('status').parentElement!;
    expect(within(right).getAllByRole('button').map((button) => button.textContent)).toEqual([
      'Reset demo',
    ]);
    expect(right.lastElementChild).toHaveTextContent('Reset demo');
  });

  test.each<Phase>([
    'idle',
    'act1.tools',
    'act1.building',
    'act1.unshielded',
    'act2.build',
    'act2.sealing',
    'act2.run',
    'act3.export',
    'reset',
  ])('has nothing of its own to press in %s', (phase) => {
    render(<TopBar view={{ ...runView, phase }} />);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
