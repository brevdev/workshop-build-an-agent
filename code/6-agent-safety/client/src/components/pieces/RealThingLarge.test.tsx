import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';
import { declared, stylesheetRules } from '../../test/stylesheets';
import { RealThingLarge } from './RealThingLarge';

// What lab/server/behind.py writes behind a piece once the page added it: whose code built it,
// the file it wrote, and the command that ran, each part after a blank line. A long command line
// is one line of it, however long.
const BEHIND = [
  '# YOUR code (room.py, Exercise 3) built this piece.',
  '',
  '# room/3-policy-with-tools.yaml',
  'network_policies:',
  '  weather:',
  '    endpoints:',
  '    - host: api.open-meteo.com',
  '      port: 443',
  '',
  '$ openshell policy set my-agent --policy room/3-policy-with-tools.yaml --wait --timeout 120',
].join('\n');

const RULES = stylesheetRules('./RealThingLarge.css', import.meta.url);
const rule = (selector: string) => RULES.find((each) => each.selector === selector)?.body ?? '';

const expand = () => screen.getByRole('button', { name: 'Expand the real thing behind it' });
const large = () => screen.queryByRole('dialog');

describe('RealThingLarge', () => {
  test('Expand opens the real thing large over the stage, the whole of it, named for its piece', async () => {
    // The stage it stands on, as StageLayout draws it, with the explainer in its left panel.
    const stage = document.createElement('div');
    stage.className = 'stage-layout';
    document.body.append(stage);
    render(<RealThingLarge name="Tool rules" artifact={BEHIND} />, { container: stage });
    expect(large()).not.toBeInTheDocument();
    expect(expand()).toHaveAttribute('aria-haspopup', 'dialog');
    expect(expand()).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(expand());
    const view = large()!;
    expect(view).toHaveAttribute('aria-modal', 'true');
    expect(view).toHaveAccessibleName('Tool rules: the real thing behind it');
    // Every line, as the lab wrote it, the long command too: nothing cut.
    expect(view.querySelector('pre')?.textContent).toBe(BEHIND);
    // On a layer of the stage's own, which carries the stage's type, as every portal of the
    // stage's does; not in the panel, whose box would cut it.
    const layer = view.closest('.real-thing-large')!;
    expect(layer).toHaveClass('stage-portal');
    expect(layer.parentElement).toBe(stage);
    expect(expand()).toHaveAttribute('aria-expanded', 'true');
    // Its text takes the keyboard, so that the arrows and Page Down scroll it at once.
    expect(view.querySelector('pre')).toHaveFocus();
  });

  test('with no stage round it, as on its own, it opens over the page', async () => {
    render(<RealThingLarge name="Sandbox" artifact={BEHIND} />);
    await userEvent.click(expand());
    expect(large()!.closest('.real-thing-large')!.parentElement).toBe(document.body);
  });

  test('Close puts it back, and the focus on Expand', async () => {
    render(<RealThingLarge name="Tool rules" artifact={BEHIND} />);
    await userEvent.click(expand());
    await userEvent.click(within(large()!).getByRole('button', { name: 'Close' }));
    expect(large()).not.toBeInTheDocument();
    expect(expand()).toHaveFocus();
    expect(expand()).toHaveAttribute('aria-expanded', 'false');
  });

  test('Escape puts it back, the focus on Expand, and nothing else on the page hears it', async () => {
    // What else closes on an Escape heard anywhere: the explainer, the chat read large.
    const elsewhere = vi.fn();
    window.addEventListener('keydown', elsewhere);
    try {
      render(<RealThingLarge name="Tool rules" artifact={BEHIND} />);
      await userEvent.click(expand());
      await userEvent.keyboard('{Escape}');
      expect(large()).not.toBeInTheDocument();
      expect(expand()).toHaveFocus();
      expect(elsewhere).not.toHaveBeenCalled();
      // Closed, an Escape is the page's again.
      await userEvent.keyboard('{Escape}');
      expect(elsewhere).toHaveBeenCalledTimes(1);
    } finally {
      window.removeEventListener('keydown', elsewhere);
    }
  });

  test('a press outside the box puts it back; a press in it does not', async () => {
    render(<RealThingLarge name="Tool rules" artifact={BEHIND} />);
    await userEvent.click(expand());
    await userEvent.click(large()!.querySelector('pre')!);
    expect(large()).toBeInTheDocument();
    // On the veil round the box.
    const veil = large()!.parentElement!;
    expect(veil).toHaveClass('real-thing-large-veil');
    fireEvent.pointerDown(veil);
    fireEvent.click(veil);
    expect(large()).not.toBeInTheDocument();
    expect(expand()).toHaveFocus();
  });

  test('a press that starts in the box and ends on the veil, as a selection of its text does, keeps it open', async () => {
    render(<RealThingLarge name="Tool rules" artifact={BEHIND} />);
    await userEvent.click(expand());
    const veil = large()!.parentElement!;
    fireEvent.pointerDown(large()!.querySelector('pre')!);
    fireEvent.click(veil);
    expect(large()).toBeInTheDocument();
  });

  test('the keyboard stays in it: Tab and Shift-Tab go round its text and Close', async () => {
    render(
      <>
        <button type="button">Before</button>
        <RealThingLarge name="Tool rules" artifact={BEHIND} />
        <button type="button">After</button>
      </>,
    );
    await userEvent.click(expand());
    const text = large()!.querySelector('pre')!;
    const close = within(large()!).getByRole('button', { name: 'Close' });
    expect(text).toHaveFocus();
    await userEvent.tab();
    expect(close).toHaveFocus();
    await userEvent.tab();
    expect(text).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(close).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(text).toHaveFocus();
  });

  test('it goes with the explainer it was opened from', async () => {
    const { unmount } = render(<RealThingLarge name="Tool rules" artifact={BEHIND} />);
    await userEvent.click(expand());
    unmount();
    expect(document.querySelector('.real-thing-large')).not.toBeInTheDocument();
  });

  test('it is drawn as the terminal read large is: a veil over the stage, the box in a green line', () => {
    // On the stage's layer for what is read large, over the panels, the door's card and the chat.
    const layer = rule('.real-thing-large');
    expect(declared(layer, 'position')).toBe('absolute');
    expect(declared(layer, 'inset')).toBe('0');
    expect(declared(layer, 'z-index')).toBe('var(--stage-layer-wide, 30)');
    // tui.js's veil and box (its .ost-veil and .ost-big).
    expect(declared(rule('.real-thing-large-veil'), 'background')).toBe('rgba(0, 0, 0, 0.72)');
    const box = rule('.real-thing-large-box');
    expect(declared(box, 'background')).toBe('#0d0d0d');
    expect(declared(box, 'border')).toBe('1px solid #76b900');
    expect(declared(box, 'border-radius')).toBe('10px');
    // Close, as the chat's Expand and Close are drawn (LiveChat.css, .live-chat-expand).
    const close = rule('.real-thing-expand,\n.real-thing-large-close');
    expect(declared(close, 'height')).toBe('32px');
    expect(declared(close, 'background')).toBe('#1a1a1a');
    expect(declared(close, 'border')).toBe('1px solid #333333');
    expect(declared(close, 'border-radius')).toBe('8px');
  });

  test('its text is set to be read: mono, at a size that reads, every long line wrapped, scrolling inside the box', () => {
    const text = rule('.real-thing-large-text');
    expect(declared(text, 'font-family')).toMatch(/^'JetBrains Mono'/);
    expect(Number.parseFloat(declared(text, 'font-size')!)).toBeGreaterThanOrEqual(15);
    expect(declared(text, 'white-space')).toBe('pre-wrap');
    expect(declared(text, 'overflow-wrap')).toBe('anywhere');
    expect(declared(text, 'overflow')).toBe('auto');
    expect(declared(text, 'min-height')).toBe('0');
    // The box is as tall as the text, up to the stage less a margin round it.
    const box = rule('.real-thing-large-box');
    expect(declared(box, 'max-height')).toBe('100%');
    expect(declared(rule('.real-thing-large-veil'), 'padding')).toBe('24px');
  });
});
