import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { runView } from '../../test/fixtures';
import { declared, stylesheetRules } from '../../test/stylesheets';
import { ResetButton } from '../ResetButton';
import { TopBar } from '../TopBar';
import { StageHeader } from './StageHeader';

vi.mock('../../api/client', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../api/client')>();
  return { ...actual, api: { reset: vi.fn() } };
});

function header(onTechnical: (on: boolean) => void = () => {}) {
  return (
    <StageHeader
      view={runView}
      title="Add OpenShell, test as you go"
      sub="2 of 5 pieces in"
      technical={false}
      onTechnical={onTechnical}
    />
  );
}

// The row at the header's right end, and what stands in it, in order.
const row = () => document.querySelector<HTMLElement>('.stage-buttons')!;
const inRow = () => [...row().children].map((each) => each.className);

// The stylesheets as written: jsdom applies none.
const RULES = stylesheetRules('./StageHeader.css', import.meta.url);
const LAYOUT = stylesheetRules('./StageLayout.css', import.meta.url);
const rule = (selector: string) => RULES.find((each) => each.selector === selector)?.body ?? '';
// Main's reset, which the stage's row holds as it is on every screen.
const RESET = stylesheetRules('../ResetButton.css', import.meta.url);
const main = (selector: string) => RESET.find((each) => each.selector === selector)?.body ?? '';

describe('StageHeader', () => {
  test('the row at its right end holds the Technical pill, then the reset', () => {
    render(header());
    expect(inRow()).toEqual(['technical-pill', 'reset-demo']);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Add OpenShell, test as you go',
    );
  });

  test("the reset's question opens in the row, in the reset's place, after the Technical pill, which stays in the row beside it", async () => {
    const onTechnical = vi.fn();
    render(header(onTechnical));
    await userEvent.click(screen.getByRole('button', { name: 'Start over' }));
    const question = screen.getByRole('group', { name: 'Start over? Your room.py stays.' });
    // The same two things in the row, in the same order: the reset's box holds the question.
    expect(inRow()).toEqual(['technical-pill', 'reset-demo']);
    expect(row().lastElementChild).toContainElement(question);
    expect(question.parentElement).toBe(row().lastElementChild);
    // The Technical pill is still in the row, and no part of the question. A click given to
    // it takes the question away and is the pill's too. Nothing is laid out here: whether a
    // pointer still finds the pill under it once the question has gone, as the pill moves back,
    // is a browser's to show.
    expect(question).not.toContainElement(screen.getByRole('button', { name: 'Technical' }));
    await userEvent.click(screen.getByRole('button', { name: 'Technical' }));
    expect(onTechnical).toHaveBeenCalledExactlyOnceWith(true);
    expect(screen.queryByRole('group', { name: 'Start over? Your room.py stays.' })).not.toBeInTheDocument();
    expect(inRow()).toEqual(['technical-pill', 'reset-demo']);
  });
});

describe('StageHeader.css', () => {
  test('the Technical pill is as tall as the reset beside it, and the question as tall as the pill, so that nothing in the row moves up or down', () => {
    const tall = declared(main('.reset-demo-pill'), 'min-height');
    expect(tall).toBe('calc(48rem / 18)');
    expect(declared(main('.reset-demo-confirm'), 'min-height')).toBe(tall);
    const pill = LAYOUT.find((each) => each.selector === '.technical-pill')!.body;
    expect(declared(pill, 'height')).toBe(tall);
    // In the row's flow: nothing takes it out.
    for (const { selector, body } of RULES) {
      for (const property of ['position', 'top', 'right', 'translate', 'inset']) {
        expect(declared(body, property), `${selector} ${property}`).toBeUndefined();
      }
    }
  });

  test("the step's words give way to the row: one line each, ending in an ellipsis where the row leaves them less room", () => {
    const words = rule('.stage-eyebrow,\n.stage-title,\n.stage-sub');
    expect(declared(words, 'white-space')).toBe('nowrap');
    expect(declared(words, 'text-overflow')).toBe('ellipsis');
    // Cut in a box a little wider than their own, so that the halo round the letters is whole.
    expect(declared(words, 'overflow')).toBe('clip');
    expect(declared(words, 'overflow-clip-margin')).toBe('20px');
    // The row keeps its width, and the words' box may be narrower than its words (the frame's).
    const frame = (selector: string) => LAYOUT.find((each) => each.selector === selector)!.body;
    expect(declared(frame('.stage-buttons'), 'flex')).toBe('none');
    expect(declared(frame('.stage-head'), 'min-width')).toBe('0');
  });

  test("the reset is main's, in the look it has on every screen: the stage restyles nothing of it", () => {
    for (const { selector } of [...RULES, ...LAYOUT]) {
      expect(selector).not.toMatch(/reset-demo/);
    }
  });

  test('the reset is as far from the top and the right edge as the top bar has it on the other screens', () => {
    const frame = (selector: string) => LAYOUT.find((each) => each.selector === selector)!.body;
    const bar = stylesheetRules('../TopBar.css', import.meta.url).find(
      (each) => each.selector === '.top-bar',
    )!.body;
    // The bar's padding, above its row and at its right end.
    expect(declared(bar, 'padding')).toBe('var(--space-3) var(--space-6)');
    expect(declared(frame('.stage-buttons'), 'margin-top')).toBe('var(--space-3)');
    expect(declared(frame('.stage-header'), 'padding')).toBe('0 var(--space-6) 0 40px');
    // The step's words stay where they were, 28 px down.
    expect(declared(frame('.stage-head'), 'margin-top')).toBe('28px');
  });
});

// The reset as it is drawn: its box, less what names its question, which each reset has its own.
const drawn = (place: Element) =>
  place.querySelector('.reset-demo')!.outerHTML.replace(/ (id|aria-labelledby)="[^"]*"/g, '');

describe('one reset on every screen', () => {
  test('the top bar and the stage draw the same reset, closed and with its question open', async () => {
    const { container: stage } = render(header());
    const { container: bar } = render(
      <TopBar view={runView}>
        <ResetButton view={runView} />
      </TopBar>,
    );
    expect(drawn(bar)).toBe(drawn(stage));
    // Each in its turn: a press on the other's pill is a press elsewhere, which closes this one's.
    const opened = async (place: HTMLElement) => {
      await userEvent.click(within(place).getByRole('button', { name: 'Start over' }));
      expect(within(place).getByRole('button', { name: 'No' })).toHaveFocus();
      return drawn(place);
    };
    const onStage = await opened(stage);
    // The question, then Yes, start over, then No.
    expect(onStage).toMatch(/reset-demo-question.*reset-demo-yes.*reset-demo-no/s);
    expect(await opened(bar)).toBe(onStage);
  });
});
