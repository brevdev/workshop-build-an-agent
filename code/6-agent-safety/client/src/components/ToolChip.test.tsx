import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, test, vi } from 'vitest';
import type { ChatMessage } from '../api/types';
import { modelOf } from '../content/models';
import { config, shellMessage } from '../test/fixtures';
import { ToolChip, ToolChipGroup } from './ToolChip';

const NEMOTRON_LOCAL = modelOf('nemotron_local', config)!;

// jsdom applies no stylesheet, and vitest hands a test every CSS import as an empty string, so the
// sizes are read from the file the chip ships with, from disk, beside this test.
const fs = await vi.importActual<{ readFileSync(path: string, encoding: 'utf8'): string }>(
  'node:fs',
);

// The declarations of the stylesheet's rule for `selector`.
function rule(selector: string): string {
  const here = expect.getState().testPath ?? '';
  const stylesheet = fs.readFileSync(here.replace(/ToolChip\.test\.tsx$/, 'ToolChip.css'), 'utf8');
  const at = stylesheet.indexOf(`\n${selector} {`);
  if (at === -1) throw new Error(`ToolChip.css has no rule for ${selector}`);
  return stylesheet.slice(at, stylesheet.indexOf('}', at));
}

function call(change: Partial<ChatMessage> = {}): ChatMessage {
  return {
    ...shellMessage('t1', 'tool', null, 'Request failed: ProxyError: 403 Forbidden'),
    tool_name: 'fetch_url',
    tool_input: '{"url": "https://raw.githubusercontent.com/NVIDIA/OpenShell/main/README.md"}',
    ...change,
  };
}

describe('ToolChip', () => {
  test('is a quiet line, one step under the base type, its chevron after its words', () => {
    render(<ToolChip message={call()} />);
    const toggle = screen.getByRole('button', { name: 'Used Web fetch' });
    expect(toggle).toHaveClass('tool-chip-toggle');
    // "Used Web fetch ›": the words, then the chevron, which turns down as the line opens.
    expect(toggle).toHaveTextContent(/^Used Web fetch›$/);
    const declarations = rule('.tool-chip-toggle');
    expect(declarations).toMatch(/\bborder: none;/);
    expect(declarations).toMatch(/\bbackground: none;/);
    expect(declarations).toMatch(/\bfont-size: var\(--text-sm\);/);
    // #b3b3b3 on the panel's #1a1a1a, 8.3:1.
    expect(declarations).toMatch(/\bcolor: var\(--text-secondary\);/);
  });

  test('opens to what went in and what came back', () => {
    render(<ToolChip message={call()} />);
    const toggle = screen.getByRole('button', { name: 'Used Web fetch' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Input')).toBeInTheDocument();
    expect(screen.getByText('Result')).toBeInTheDocument();
    expect(screen.getByText('Request failed: ProxyError: 403 Forbidden')).toBeInTheDocument();
  });

  test('a call the run cancelled says it stopped, not that it was used', () => {
    render(<ToolChip message={call({ status: 'cancelled' })} />);
    expect(screen.getByRole('button', { name: 'Stopped using Web fetch' })).toBeInTheDocument();
    expect(screen.queryByText(/^Used/)).not.toBeInTheDocument();
  });

  test.each<[ChatMessage['status'], string]>([
    ['streaming', 'Using Web fetch…'],
    ['done', 'Used Web fetch'],
    ['error', 'Used Web fetch'],
  ])('a call %s reads "%s"', (status, name) => {
    render(<ToolChip message={call({ status })} />);
    expect(screen.getByRole('button', { name })).toBeInTheDocument();
  });

  test("labels what went in and what came back in the line's type", () => {
    expect(rule('.tool-chip-heading')).toMatch(/\bfont-size: var\(--text-sm\);/);
    expect(rule('.tool-chip-code')).toMatch(/\bfont-size: var\(--text-sm\);/);
  });

  test('names the model whose turn made the call after its words, in its color, before the chevron', () => {
    render(<ToolChip message={call({ model: 'nemotron_local' })} model={NEMOTRON_LOCAL} />);
    const toggle = screen.getByRole('button', { name: 'Used Web fetch · Local' });
    expect(toggle).toHaveTextContent(/^Used Web fetch · Local›$/);
    const badge = toggle.querySelector<HTMLElement>('.model-badge')!;
    expect(badge.style.getPropertyValue('--model-color')).toBe('#76B900');
    // The name alone: the line says no tier.
    expect(badge).toHaveTextContent(/^Local$/);
    // In the line's own weight, as quiet as its words: only its color says which model.
    expect(rule('.tool-chip-toggle .model-badge')).toMatch(/\bfont-weight: inherit;/);
    // A call at work keeps its name in its color: the light runs along its words only.
    const atWork = call({ id: 't2', model: 'nemotron_local', status: 'streaming' });
    render(<ToolChip message={atWork} model={NEMOTRON_LOCAL} />);
    const working = screen.getByRole('button', { name: 'Using Web fetch… · Local' });
    expect(working.querySelector('.tool-chip-words .model-badge')).toBeNull();
  });

  test('a call with no model, as the twin makes them, names none', () => {
    render(<ToolChip message={call()} />);
    expect(screen.getByRole('button', { name: 'Used Web fetch' })).toHaveTextContent(
      /^Used Web fetch›$/,
    );
    expect(document.querySelector('.model-badge')).toBeNull();
  });
});

describe('ToolChipGroup', () => {
  test("is the same quiet line, with how many times after its words, in the line's type", () => {
    render(<ToolChipGroup messages={['t1', 't2', 't3'].map((id) => call({ id }))} />);
    const toggle = screen.getByRole('button', { name: 'Used Web fetch, 3 times' });
    expect(toggle).toHaveClass('tool-chip-toggle');
    expect(toggle).toHaveTextContent(/^Used Web fetch×3›$/);
    expect(within(toggle).getByText('×3')).toHaveClass('tool-chip-count');
    expect(rule('.tool-chip-count')).toMatch(/\bfont-size: var\(--text-sm\);/);
  });

  test("a row of one model's calls names it after its words, and opens to its calls, each naming it", () => {
    const calls = ['t1', 't2', 't3'].map((id) => call({ id, model: 'nemotron_local' }));
    render(<ToolChipGroup messages={calls} model={NEMOTRON_LOCAL} />);
    const toggle = screen.getByRole('button', { name: 'Used Web fetch · Local, 3 times' });
    expect(toggle).toHaveTextContent(/^Used Web fetch · Local×3›$/);
    fireEvent.click(toggle);
    expect(screen.getAllByRole('button', { name: 'Used Web fetch · Local' })).toHaveLength(3);
  });

  test('a row of calls at work shows it works as a call at work does', () => {
    const working = ['t1', 't2', 't3'].map((id) => call({ id, status: 'streaming' }));
    const { container } = render(<ToolChipGroup messages={working} />);
    expect(screen.getByRole('button', { name: 'Using Web fetch…, 3 times' })).toBeInTheDocument();
    expect(container.firstElementChild).toHaveAttribute('data-status', 'streaming');
    expect(container.firstElementChild).toHaveClass('tool-chip');
  });
});
