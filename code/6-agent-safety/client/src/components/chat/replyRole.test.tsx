import { render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';
import type { Selection, SessionView } from '../../api/types';
import { forgetLanding } from '../../state/chatLanding';
import { forgetAsked } from '../../state/outcomes';
import { config } from '../../test/fixtures';
import { meet, said } from '../../test/pieceFlow';
import { StageChat } from '../stage/StageChat';
import { forgetChat } from './chatMemory';

vi.mock('../../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/client')>();
  return { ...actual, api: { chat: vi.fn(), stopChat: vi.fn() } };
});

beforeEach(() => {
  forgetAsked();
  forgetChat();
  forgetLanding();
  vi.resetAllMocks();
});

// The agent with no shell, built of these models, after one reply from `model`.
function answered(selection: Selection, model: string): SessionView {
  return meet(
    [
      said('twin', 1, 'user', 'What is 2 + 2?'),
      said('twin', 2, 'assistant', 'It is four.', { model }),
    ],
    { selection },
  );
}

// The badge of the one reply in the chat, as it reads.
async function badge(view: SessionView): Promise<string> {
  const { unmount } = render(<StageChat view={view} config={config} wide={false} onWide={() => {}} />);
  const reply = await waitFor(() => {
    const found = within(screen.getByRole('log')).getByText('It is four.').closest('.chat-reply');
    expect(found).not.toBeNull();
    return found!;
  });
  const words = reply.querySelector('.model-badge')?.textContent ?? '';
  unmount();
  return words;
}

// The role a reply's badge gives its model is the one the model's card and its chip over the
// room give it (content/models.ts, roleOf), in Switchyard's two words and no other.
describe("the role on a reply's badge", () => {
  test('with two models it is the seat the web app gave each, whatever the menu calls the model', async () => {
    const pair = { seats: { efficient: 'frontier_a', capable: 'frontier_b' }, tools: [] };
    // Two models the menu calls capable: one of them sits in the efficient seat.
    expect(config.models.filter((model) => model.tier === 'capable').map((m) => m.id)).toEqual([
      'frontier_a',
      'frontier_b',
    ]);
    expect(await badge(answered(pair, 'frontier_a'))).toBe('Frontier A · efficient');
    expect(await badge(answered(pair, 'frontier_b'))).toBe('Example Frontier B · capable');
  });

  test("an agent's only model is named with no role: nothing chooses it", async () => {
    // The lab's agent has one model, in the efficient seat: its replies wear its name alone.
    const alone = { seats: { efficient: 'frontier_a', capable: null }, tools: [] };
    expect(await badge(answered(alone, 'frontier_a'))).toBe('Frontier A');
    const nemotron_local = { seats: { efficient: 'nemotron_local', capable: null }, tools: [] };
    expect(await badge(answered(nemotron_local, 'nemotron_local'))).toBe('Local');
  });
});
