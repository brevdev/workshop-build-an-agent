import { cleanup, render } from '@testing-library/react';
import { describe, expect, test } from 'vitest';
import type { ConfigResponse, SessionView } from '../../api/types';
import type { BoothRoomState } from '../../scene/commands';
import { FAKE_ANCHORS } from '../../test/fakeWorld';
import { config, glmModel, idleView } from '../../test/fixtures';
import { BoothWords } from './BoothWords';

// The room's badges with no maker's mark. The demo tested them with marks taken out of its
// builder's folder of makers' logos; this client carries no such folder (no third-party marks
// in this repository), so every badge is so: the maker's name in words.

// The menu with a GLM model after its seven.
const MENU: ConfigResponse = { ...config, models: [...config.models, glmModel] };

const at = (x: number, y: number) => ({ x, y, visible: true });

// The room with the inference policy in, and the models' homes in sight.
const STATE: BoothRoomState = {
  built: true,
  tools: [],
  homes: { spark: true, cloud: true },
  switchyard: true,
  pieces: ['sandbox', 'inference'],
  plates: [],
  lamp: 'off',
  notesInside: true,
  dropBox: 'absent',
  sandboxName: 'booth-7f3a',
};
const ANCHORS = {
  ...FAKE_ANCHORS,
  objects: { ...FAKE_ANCHORS.objects, spark: at(1037, 645), cloud: at(1146, 300) },
};

// The session of that room, with these two models in its seats.
const seated = (efficient: string, capable: string): SessionView => ({
  ...idleView,
  flow: 'asyougo',
  phase: 'act2.run',
  selection: { seats: { efficient, capable }, tools: [] },
  sandbox: { ...idleView.sandbox, name: 'booth-7f3a', status: 'ready', pieces: STATE.pieces },
});

function badges(view: SessionView): HTMLElement[] {
  const { container } = render(
    <BoothWords
      label="Your agent's room"
      state={STATE}
      view={view}
      config={MENU}
      anchors={ANCHORS}
      pointed={null}
      room={{ w: 1600, h: 900 }}
      insets={{ left: 432, right: 400, top: 132, bottom: 72 }}
      bubble={null}
    >
      <canvas />
    </BoothWords>,
  );
  return [...container.querySelectorAll<HTMLElement>('.booth-badge')];
}

describe("the room's model badges with no maker's mark", () => {
  test("with no NVIDIA mark the word comes back, in NVIDIA's green, and the page is whole", () => {
    const [lightning, opus] = badges(seated('lightning', 'claude_opus'));
    const maker = lightning.querySelector<HTMLElement>('.booth-badge-maker')!;
    expect(maker.querySelector('[role="img"]')).toBeNull();
    expect(maker).toHaveTextContent(/^NVIDIA$/);
    expect(maker).not.toHaveClass('marked');
    // The word in green, as it was: another maker's word is white (BoothWords.css, .other).
    expect(maker).not.toHaveClass('other');
    expect(lightning).toHaveTextContent('Nemotron 3.5 Lightning');
    // Claude Opus, whose mark the demo drew, says its maker in words too, in white.
    const claude = opus.querySelector<HTMLElement>('.booth-badge-maker')!;
    expect(claude.querySelector('[role="img"]')).toBeNull();
    expect(claude).toHaveTextContent(/^ANTHROPIC$/);
    expect(claude).toHaveClass('other');
  });

  test("a maker's word, its file gone, is said in words as any maker with no mark here", () => {
    const [, gpt] = badges(seated('lightning', 'gpt'));
    const maker = gpt.querySelector<HTMLElement>('.booth-badge-maker')!;
    expect(maker.querySelector('[role="img"]')).toBeNull();
    expect(maker).toHaveTextContent(/^OPENAI$/);
    expect(maker).toHaveClass('other');
  });

  test("a GLM model's badge, Z.ai's file gone, says Z.AI in words: its maker, which its name does not say", () => {
    const [, glm] = badges(seated('lightning', 'glm'));
    const maker = glm.querySelector<HTMLElement>('.booth-badge-maker')!;
    expect(maker.querySelector('[role="img"]')).toBeNull();
    expect(maker).toHaveTextContent(/^Z\.AI$/);
    expect(maker).not.toHaveClass('marked');
    // In white, as any maker's word but NVIDIA's.
    expect(maker).toHaveClass('other');
    expect(glm.querySelector('.booth-badge-name')).toHaveTextContent(/^GLM 5\.2$/);
    expect(glm.querySelector('.booth-badge-line')).toHaveTextContent(/^Remote$/);
  });

  test("DeepSeek's and Qwen's badges, their files gone, say the makers' names in words, as before they had marks", () => {
    for (const [id, word, name] of [
      ['deepseek_flash', 'DEEPSEEK', 'DeepSeek V4.1 Flash'],
      ['qwen_flash', 'QWEN', 'Qwen 3.8 Flash Next'],
      ['qwen_27b', 'QWEN', 'Qwen 3.8 27B'],
    ] as const) {
      const [, badge] = badges(seated('lightning', id));
      const maker = badge.querySelector<HTMLElement>('.booth-badge-maker')!;
      expect(maker.querySelector('[role="img"]'), id).toBeNull();
      expect(maker.textContent, id).toBe(word);
      expect(maker, id).not.toHaveClass('marked');
      expect(maker, id).toHaveClass('other');
      expect(badge.querySelector('.booth-badge-name')!.textContent, id).toBe(name);
      cleanup();
    }
  });
});
