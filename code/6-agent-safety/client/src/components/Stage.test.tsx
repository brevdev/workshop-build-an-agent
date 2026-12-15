import { render, screen, waitFor } from '@testing-library/react';
import { AnimatePresence } from 'framer-motion';
import { describe, expect, test } from 'vitest';
import { useLeaving } from '../hooks/useLeaving';
import { Stage } from './Stage';

// A screen that says whether its hooks are told it is on its way out (useLeaving). The demo
// watched that through its useEnterKey, which stopped taking Enter then; that hook is not in
// this client, and the hooks that read useLeaving here are others.
function LeavingScreen() {
  return <p>{useLeaving() ? 'Leaving the stage' : 'On stage'}</p>;
}

// App's stage as AnimatePresence holds it: shown, then taken away, as a phase change takes it.
function OnStage({ shown }: { shown: boolean }) {
  return (
    <AnimatePresence>
      {shown && (
        <Stage key="screen">
          <LeavingScreen />
        </Stage>
      )}
    </AnimatePresence>
  );
}

describe('Stage', () => {
  test('while the screen is on stage, it is not inert, and its hooks are not told it leaves', () => {
    render(<OnStage shown />);
    expect(screen.getByText('On stage').closest('[inert]')).toBeNull();
  });

  test('while the screen slides out, it is inert, and its hooks are told it leaves', async () => {
    const { rerender } = render(<OnStage shown />);
    const shown = screen.getByText('On stage');
    rerender(<OnStage shown={false} />);
    // Still there for its 0.3 s exit, but nothing on it can be used.
    expect(shown).toBeInTheDocument();
    expect(shown.closest('[inert]')).not.toBeNull();
    expect(shown).toHaveTextContent('Leaving the stage');
    await waitFor(() => expect(shown).not.toBeInTheDocument());
  });
});
