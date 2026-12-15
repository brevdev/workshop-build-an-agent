import { render, screen } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import { modelOf } from '../content/models';
import { config } from '../test/fixtures';
import { ModelBadge } from './ModelBadge';

const FRONTIER_A = modelOf('frontier_a', config)!;
const NEMOTRON_LOCAL = modelOf('nemotron_local', config)!;

// jsdom applies no stylesheet, and vitest hands a test every CSS import as an empty string, so the
// rules are read from the badge's stylesheet, from disk, beside this test.
const fs = await vi.importActual<{ readFileSync(path: string, encoding: 'utf8'): string }>(
  'node:fs',
);

// ModelBadge.css, as written.
function stylesheet(): string {
  const here = expect.getState().testPath ?? '';
  return fs.readFileSync(here.replace(/ModelBadge\.test\.tsx$/, 'ModelBadge.css'), 'utf8');
}

// The declarations of ModelBadge.css's rule for `selector`.
function rule(selector: string): string {
  const sheet = stylesheet();
  const at = sheet.indexOf(`\n${selector} {`);
  if (at === -1) throw new Error(`ModelBadge.css has no rule for ${selector}`);
  return sheet.slice(at, sheet.indexOf('}', at));
}

describe('ModelBadge', () => {
  test('names the model in its color, with its tier in grey', () => {
    const { container } = render(<ModelBadge model={FRONTIER_A} tier="capable" />);
    const badge = container.firstElementChild as HTMLElement;
    // It reads as its words, the name with nothing hidden from a screen reader.
    expect(badge).toHaveTextContent(/^Frontier A · capable$/);
    expect(container.querySelector('[aria-hidden]')).toBeNull();
    // The name in the model's color, which names the model and nothing else.
    expect(badge.style.getPropertyValue('--model-color')).toBe('#D97757');
    const name = screen.getByText('Frontier A');
    expect(name).toHaveClass('model-badge-name');
    expect(rule('.model-badge-name')).toMatch(/\bcolor: var\(--model-color\);/);
    // The tier a grey word after it, never in the model's color.
    const tier = screen.getByText(/· capable/);
    expect(tier).toHaveClass('model-badge-tier');
    expect(rule('.model-badge-tier')).toMatch(/\bcolor: var\(--text-secondary\);/);
  });

  test('with no tier, names the model alone', () => {
    const { container } = render(<ModelBadge model={NEMOTRON_LOCAL} tier={null} />);
    const badge = container.firstElementChild as HTMLElement;
    expect(badge).toHaveTextContent(/^Local$/);
    expect(container.querySelector('.model-badge-tier')).toBeNull();
    expect(badge.style.getPropertyValue('--model-color')).toBe('#76B900');
  });

  test('is a step under the base type, a quiet word that the color makes plain', () => {
    expect(rule('.model-badge')).toMatch(/\bfont-size: var\(--text-sm\);/);
  });

  // The demo's signature wore the maker's mark, cut from the model's color. This client has no
  // makers' marks (makerMark.ts): every signature wears the dot of the model's color that the
  // demo wore for a maker with no mark.
  test("signed, it wears a dot of the model's color before the same words: no maker's mark", () => {
    const { container } = render(<ModelBadge model={FRONTIER_A} tier="capable" signed />);
    const badge = container.firstElementChild as HTMLElement;
    expect(badge).toHaveAttribute('data-signed');
    expect(badge).not.toHaveAttribute('data-live');
    // The mark is for the eye: the badge reads as it did, and the mark is no part of what is read.
    expect(badge).toHaveTextContent(/^Frontier A · capable$/);
    const mark = badge.querySelector<HTMLElement>('.model-badge-mark')!;
    expect(badge.firstElementChild).toBe(mark);
    expect(mark).toHaveAttribute('aria-hidden', 'true');
    expect(mark).toHaveAttribute('data-dot');
    expect(mark.style.maskImage).toBe('');
    expect(rule('.model-badge-mark')).toMatch(/\bbackground: var\(--model-color\);/);
    // The pill is tinted and edged with the model's color, and names no color of its own.
    expect(rule('.model-badge[data-signed]')).toMatch(
      /\bborder: 1px solid color-mix\(in srgb, var\(--model-color\) \d+%, transparent\);/,
    );
    expect(rule('.model-badge[data-signed]')).toMatch(
      /\bbackground: color-mix\(in srgb, var\(--model-color\) \d+%, transparent\);/,
    );
    // No smaller than the badge was: the signature sets no size of its own.
    expect(rule('.model-badge[data-signed]')).not.toMatch(/font-size/);
  });

  test('signed for a maker with no mark in the folder, it wears a dot of the model’s color', () => {
    const other = { ...FRONTIER_A, id: 'other', label: 'Example Small 4', short: 'Example Small' };
    const { container } = render(<ModelBadge model={other} tier={null} signed />);
    const badge = container.firstElementChild as HTMLElement;
    expect(badge).toHaveTextContent(/^Example Small$/);
    const mark = badge.querySelector<HTMLElement>('.model-badge-mark')!;
    expect(mark).toHaveAttribute('data-dot');
    expect(mark).toHaveAttribute('aria-hidden', 'true');
    expect(mark.style.maskImage).toBe('');
    expect(rule('.model-badge-mark[data-dot]')).toMatch(/\bborder-radius: 50%;/);
  });

  test('live, while its model is answering, the signature moves; unsigned, nothing is live', () => {
    const { container, rerender } = render(<ModelBadge model={FRONTIER_A} tier="capable" signed live />);
    const badge = () => container.firstElementChild as HTMLElement;
    expect(badge()).toHaveAttribute('data-live');
    rerender(<ModelBadge model={FRONTIER_A} tier="capable" signed />);
    expect(badge()).not.toHaveAttribute('data-live');
    // The quiet word of a tool's line and of the shell's feed is never live, and wears no mark.
    rerender(<ModelBadge model={FRONTIER_A} tier={null} live />);
    expect(badge()).not.toHaveAttribute('data-live');
    expect(badge()).not.toHaveAttribute('data-signed');
    expect(badge().querySelector('.model-badge-mark')).toBeNull();
    // What moves: the mark breathes and a ring goes out from the pill; neither for a reader who
    // asked for less motion.
    expect(rule('.model-badge[data-live]')).toMatch(/\banimation: model-badge-ring /);
    expect(rule('.model-badge[data-live] .model-badge-mark')).toMatch(
      /\banimation: model-badge-breath /,
    );
    const calm = stylesheet().slice(stylesheet().indexOf('@media (prefers-reduced-motion: reduce)'));
    expect(calm).toMatch(
      /\.model-badge\[data-live\],\s*\.model-badge\[data-live\] \.model-badge-mark \{\s*animation: none;/,
    );
  });
});
